const { spawn, execFile } = require('node:child_process');
const { promisify } = require('node:util');
const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');
const ffmpeg = require('ffmpeg-static');

const SIDE = 224,
  FRAME_BYTES = SIDE * SIDE * 3;
const MAX_SECONDS = 120;
const MAX_FRAMES = MAX_SECONDS * 24;
const MAX_SIZE = 128 * 1024 * 1024;
class MediaError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const invalid = () =>
  new MediaError(
    415,
    'Cannot decode this file. Choose a valid photo, GIF or video with a supported codec.',
  );
const unavailable = () =>
  new MediaError(503, 'Media safety check unavailable. Nothing was published. Try again later.');
const tooLong = () => new MediaError(413, 'Please choose a clip of up to 2 minutes.');
let ready;
async function init() {
  const tf = require('@tensorflow/tfjs');
  const wasm = require('@tensorflow/tfjs-backend-wasm');
  wasm.setThreadsCount(1);
  if (!(await tf.setBackend('wasm'))) throw unavailable();
  const model = await require('nsfwjs').load('MobileNetV2Mid');
  let reviewModel;
  return async (bytes) => {
    const tensor = tf.tensor3d(new Uint8Array(bytes), [SIDE, SIDE, 3], 'int32');
    try {
      const scores = await model.classify(tensor);
      if (risk(scores) < 0.45) return scores;
      // A flag requires a second local review. Only a confident neutral verdict can clear it.
      reviewModel ??= require('nsfwjs').load('InceptionV3', { size: 299 });
      const review = await (await reviewModel).classify(tensor);
      return risk(review) < 0.02 &&
        review.some((s) => s.className === 'Neutral' && s.probability >= 0.98)
        ? review
        : scores;
    } finally {
      tensor.dispose();
    }
  };
}

function risk(scores) {
  const probabilities = ['Porn', 'Hentai', 'Sexy'].map(
    (label) => scores.find((s) => s.className === label)?.probability,
  );
  if (!probabilities.every((p) => Number.isFinite(p) && p >= 0 && p <= 1)) throw unavailable();
  return probabilities.reduce((a, b) => a + b, 0);
}
function checkScores(scores) {
  if (risk(scores) >= 0.45)
    throw new MediaError(
      422,
      'This attachment was flagged for possible nudity or sexual content. Choose different media.',
    );
}
async function classify(frame) {
  try {
    ready ??= init();
    const predict = await ready;
    checkScores(await predict(frame));
  } catch (error) {
    if (error instanceof MediaError) throw error;
    ready = null;
    throw unavailable();
  }
}

// Use only local files and a specific demuxer. Never accept a user-supplied URL or command.
function inputArgs(file, format) {
  return [
    '-nostdin',
    '-v',
    'error',
    '-xerror',
    '-max_alloc',
    '268435456',
    '-protocol_whitelist',
    'file',
    '-threads',
    '2',
    '-f',
    format,
    '-i',
    file,
  ];
}
async function scanVideo(file) {
  const proc = spawn(
    ffmpeg,
    [
      ...inputArgs(file, 'mov'),
      '-map',
      '0:v:0',
      '-vf',
      'scale=224:224',
      '-fps_mode',
      'passthrough',
      '-pix_fmt',
      'rgb24',
      '-f',
      'rawvideo',
      'pipe:1',
    ],
    { stdio: ['ignore', 'pipe', 'ignore'], timeout: 240000 },
  );
  const exited = new Promise((resolve) => {
    proc.on('error', () => resolve(-1));
    proc.on('close', resolve);
  });
  let carry = Buffer.alloc(0),
    frames = 0;
  try {
    for await (const chunk of proc.stdout) {
      carry = Buffer.concat([carry, chunk]);
      while (carry.length >= FRAME_BYTES) {
        if (++frames > MAX_FRAMES) throw tooLong();
        await classify(carry.subarray(0, FRAME_BYTES));
        carry = carry.subarray(FRAME_BYTES);
      }
    }
    if ((await exited) !== 0 || !frames || carry.length) throw unavailable();
  } finally {
    if (proc.exitCode === null) proc.kill('SIGKILL');
  }
}

async function video(input, dir, format) {
  const file = path.join(dir, 'clean.mp4');
  const args = [
    ...inputArgs(input, format),
    '-map',
    '0:v:0',
    '-map',
    '0:a:0?',
    '-map_metadata',
    '-1',
    '-map_chapters',
    '-1',
    '-vf',
    "scale=w='min(iw,1280)':h='min(ih,1280)':force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1",
    '-fpsmax',
    '24',
    '-t',
    String(MAX_SECONDS + 1),
    '-threads',
    '2',
    '-c:v',
    'libx264',
    '-preset',
    'veryfast',
    '-crf',
    '23',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    '-ac',
    '2',
    '-b:a',
    '128k',
    '-movflags',
    '+faststart',
    '-progress',
    'pipe:1',
    file,
  ];
  let stdout;
  try {
    ({ stdout } = await promisify(execFile)(ffmpeg, args, {
      timeout: 100000,
      maxBuffer: 1024 * 1024,
    }));
  } catch (e) {
    throw e.code === 'ENOENT' || e.killed ? unavailable() : invalid();
  }
  const times = [...stdout.matchAll(/^out_time_us=(\d+)/gm)];
  if (!times.length) throw invalid();
  if (Number(times.at(-1)[1]) > (MAX_SECONDS + 0.1) * 1e6) throw tooLong();
  if ((await fs.stat(file)).size > MAX_SIZE)
    throw new MediaError(413, 'Processed video exceeds 128 MB.');
  await scanVideo(file);
  return file;
}

async function image(input, dir, head) {
  let file, frames;
  try {
    const options = { limitInputPixels: 64000000, failOn: 'error', animated: true };
    let img = sharp(input, options);
    if (/^ftyp(heic|heix|hevc|hevx|mif1|msf1)/.test(head.slice(4))) {
      const images = await require('heic-decode').all({
        buffer: new Uint8Array(await fs.readFile(input)),
      });
      try {
        if (images[0].width * images[0].height > 64000000) throw invalid();
        const decoded = await images[0].decode();
        img = sharp(Buffer.from(decoded.data), {
          raw: { width: decoded.width, height: decoded.height, channels: 4 },
          limitInputPixels: 64000000,
        });
      } finally {
        images.dispose();
      }
    }
    const info = await img.metadata();
    if (!['jpeg', 'png', 'gif', 'webp', 'tiff', 'heif', 'raw'].includes(info.format))
      throw invalid();
    frames = info.pages || 1;
    if (frames > 600 || info.width * info.height > 64000000)
      throw new MediaError(413, 'Please use a smaller image or shorter GIF.');
    const ext = info.format === 'gif' ? 'gif' : frames > 1 ? 'webp' : info.hasAlpha ? 'png' : 'jpg';
    file = path.join(dir, 'clean.' + ext);
    if (frames === 1)
      img
        .autoOrient()
        .resize({ width: 4096, height: 4096, fit: 'inside', withoutEnlargement: true });
    await img.toFile(file);
    // Inspect the exact normalized animation that will be published, including composited frames.
    const { data, info: scaled } = await sharp(file, options)
      .resize(SIDE, SIDE, { fit: 'fill' })
      .flatten({ background: '#eee' })
      .toColourspace('srgb')
      .raw()
      .toBuffer({ resolveWithObject: true });
    if (!data.length || data.length % FRAME_BYTES || scaled.width !== SIDE) throw invalid();
    for (let i = 0; i < data.length; i += FRAME_BYTES)
      await classify(data.subarray(i, i + FRAME_BYTES));
  } catch (e) {
    if (e instanceof MediaError) throw e;
    throw invalid();
  }
  return file;
}

async function inspect(input, dir) {
  const handle = await fs.open(input, 'r');
  const bytes = Buffer.alloc(64);
  try {
    await handle.read(bytes);
  } finally {
    await handle.close();
  }
  const head = bytes.toString('latin1');
  if (head.startsWith('BM')) {
    const png = path.join(dir, 'bitmap.png');
    try {
      await promisify(execFile)(ffmpeg, [...inputArgs(input, 'bmp_pipe'), '-frames:v', '1', png], {
        timeout: 15000,
      });
    } catch {
      throw invalid();
    }
    return image(png, dir, '');
  }
  let format;
  if (/^ftyp(?!avif|avis|heic|heix|hevc|hevx|mif1|msf1)|^(moov|mdat|wide|free)/.test(head.slice(4)))
    format = 'mov';
  else if (bytes.readUInt32BE() === 0x1a45dfa3) format = 'matroska';
  else if (head.startsWith('RIFF') && head.slice(8, 12) === 'AVI ') format = 'avi';
  else if (head.startsWith('FLV')) format = 'flv';
  else if (bytes.readUInt32BE() === 0x3026b275) format = 'asf';
  else if (bytes.readUInt32BE() === 0x000001ba) format = 'mpeg';
  else if (bytes[0] === 0x47 && !head.startsWith('GIF')) format = 'mpegts';
  return format ? video(input, dir, format) : image(input, dir, head);
}
module.exports = { inspect, MediaError, MAX_SIZE, checkScores };
