const { visibleAuthor } = require('../utils/visibility');
const scanner = require('../utils/scanWorker');
const express = require('express');
const multer = require('multer');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID, randomBytes } = require('node:crypto');
const jwt = require('jsonwebtoken');
const { rateLimit } = require('express-rate-limit');
const { authenticate, optionalAuth } = require('../middleware/auth');
const config = require('../config');
const db = require('../db');
const safety = require('../utils/mediaSafety');

const router = express.Router();
const directory = path.join(path.dirname(config.DATA_FILE), 'uploads');
const samples = path.join(__dirname, '../../samples');
const work = path.join(path.dirname(config.DATA_FILE), 'quarantine');
const ticketKey = randomBytes(32);
const allowedName = /^[0-9a-f-]{36}\.(?:jpg|png|gif|webp|mp4)$/;
const parse = multer({
  storage: multer.diskStorage({ destination: (req, _file, cb) => cb(null, req.staging) }),
  limits: { fileSize: safety.MAX_SIZE, files: 1, fields: 0, parts: 2 },
}).single('file');
const parseRaw = express.raw({
  type: ['application/octet-stream', 'video/*', 'image/*'],
  limit: safety.MAX_SIZE,
  inflate: false,
});
let active = 0;

async function upload(req, res, next) {
  if (active >= 2)
    return res.status(429).json({ message: 'Media checks are busy. Please retry shortly.' });
  active++;
  try {
    await fs.promises.mkdir(work, { recursive: true, mode: 0o700 });
    req.staging = await fs.promises.mkdtemp(path.join(work, 'scan-'));
    const multipart = req.is('multipart/form-data');
    if (!multipart && !req.is(['video/*', 'image/*', 'application/octet-stream']))
      return res.status(415).json({ message: 'Choose an image or a video file.' });
    await new Promise((resolve, reject) =>
      (multipart ? parse : parseRaw)(req, res, (e) => (e ? reject(e) : resolve())),
    );
    const input = req.file?.path || path.join(req.staging, 'original');
    if (!req.file) {
      if (!Buffer.isBuffer(req.body) || !req.body.length)
        return res.status(400).json({ message: 'No media received.' });
      await fs.promises.writeFile(input, req.body, { mode: 0o600 });
      req.body = null;
    }
    const clean = await scanner.scan(input, req.staging);
    if (res.destroyed) return;
    const name = randomUUID() + path.extname(clean);
    await fs.promises.mkdir(directory, { recursive: true, mode: 0o700 });
    await fs.promises.rename(clean, path.join(directory, name));
    // Only the scanner can create this approval record. Never serve the staging directory.
    await fs.promises.writeFile(
      path.join(directory, name + '.json'),
      JSON.stringify({ owner: req.user.id, createdAt: Date.now(), approved: true }),
      { flag: 'wx', mode: 0o600 },
    );
    res
      .status(201)
      .json({
        url: '/media/uploads/' + name,
        type: name.endsWith('.mp4') ? 'video' : name.endsWith('.gif') ? 'gif' : 'image',
      });
  } catch (e) {
    if (e instanceof safety.MediaError) return res.status(e.status).json({ message: e.message });
    if (e instanceof multer.MulterError || e.type === 'entity.too.large') {
      const big = e.code === 'LIMIT_FILE_SIZE' || e.type === 'entity.too.large';
      return res
        .status(big ? 413 : 400)
        .json({ message: big ? 'Choose a file up to 128 MB.' : 'Choose one file per upload.' });
    }
    next(e);
  } finally {
    active--;
    if (req.staging)
      await fs.promises
        .rm(req.staging, { recursive: true, force: true })
        .catch(() => console.error('Media staging cleanup failed'));
  }
}
router.post('/', authenticate, rateLimit({ windowMs: 60000, max: 40 }), upload);

function approval(name) {
  if (!allowedName.test(name)) return null;
  try {
    const record = JSON.parse(fs.readFileSync(path.join(directory, name + '.json'), 'utf8'));
    return record.approved === true && fs.existsSync(path.join(directory, name)) ? record : null;
  } catch {
    return null;
  }
}
function validMedia(url, video, owner) {
  if (typeof url !== 'string') return false;
  const sample = /^\/media\/samples\/([a-z0-9-]+\.(jpg|mp4))$/.exec(url);
  if (sample)
    return video === (sample[2] === 'mp4') && fs.existsSync(path.join(samples, sample[1]));
  if (!url.startsWith('/media/uploads/')) return false;
  const name = url.slice('/media/uploads/'.length);
  const record = approval(name);
  return !!record && record.owner === owner && video === name.endsWith('.mp4');
}
function allowed(name, viewer) {
  const record = approval(name);
  if (!record) return false;
  const author = db.data.users.find((u) => u.id === record.owner);
  if (!visibleAuthor(author, viewer)) return false;
  if (viewer?.id === author.id) return true;
  const url = '/media/uploads/' + name;
  const now = Date.now();
  return db.data.signals.some(
    (s) =>
      s.authorId === author.id &&
      s.moderationStatus === 'approved' &&
      (!s.scheduledAt || s.scheduledAt <= now) &&
      s.mediaItems?.some((item) => item.uri === url) &&
      (s.expiresAt > now ||
        db.data.stories.some((st) => st.signalId === s.id && st.expiresAt > now)),
  );
}
// Scoped, short-lived playback URLs let native video players issue byte-range requests.
router.get('/access/:name', authenticate, (req, res) => {
  const { name } = req.params;
  if (!allowed(name, req.user)) return res.sendStatus(404);
  const ticket = jwt.sign({ sub: req.user.id, name }, ticketKey, { expiresIn: '10m' });
  res
    .set('Cache-Control', 'no-store')
    .json({ url: '/media/uploads/' + name + '?ticket=' + ticket });
});
router.get('/uploads/:name', optionalAuth, (req, res) => {
  const { name } = req.params;
  let viewer = req.user;
  if (req.query.ticket) {
    try {
      const proof = jwt.verify(req.query.ticket, ticketKey, { algorithms: ['HS256'] });
      if (proof.name !== name) return res.sendStatus(404);
      viewer = db.data.users.find((u) => u.id === proof.sub);
      if (!viewer) return res.sendStatus(404);
    } catch {
      return res.sendStatus(404);
    }
  }
  if (!allowed(name, viewer)) return res.sendStatus(404);
  res.set({
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; sandbox",
  });
  return res.sendFile(name, { root: directory, cacheControl: false });
});
router.use('/samples', express.static(samples, { index: false }));
module.exports = { router, validMedia };
