const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'givnpass-tests-'));
require('../src/config').DATA_FILE = path.join(tmp, 'db.json');
test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
const { createApp } = require('../src/index');
const db = require('../src/db');
assert.equal(path.dirname(require('../src/config').DATA_FILE), tmp);
const { fuzzCoordinates, haversineKm, moderateContent } = require('../src/utils/security');

test('fuzzCoordinates guarantees >= 250m offset', () => {
  const baseLat = 17.4325;
  const baseLng = 78.407;
  for (const seed of ['u-1', 'u-2', 'u-3', 'u-arjun']) {
    const fuzzed = fuzzCoordinates(baseLat, baseLng, seed);
    const distKm = haversineKm(baseLat, baseLng, fuzzed.lat, fuzzed.lng);
    assert.ok(distKm >= 0.25, `Expected >= 0.25 km, got ${distKm}`);
  }
});

test('moderateContent blocks unsafe terms and tags safe content', () => {
  const bad = moderateContent({ title: 'NSFW explicit', body: 'test' });
  assert.equal(bad.safe, false);

  const good = moderateContent({
    title: 'Fresh Irani Chai on Road No 36',
    body: 'Jubilee Hills meetup near metro',
  });
  assert.equal(good.safe, true);
  assert.equal(good.suggestedCategory, 'Food');
  assert.ok(good.suggestedTags.includes('#JubileeHills'));
});

test('full auth + feed + radar HTTP flow', async () => {
  const { server } = createApp();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const base = `http://127.0.0.1:${port}`;

  try {
    // 1. Check username availability
    let res = await fetch(`${base}/auth/username/admin`);
    let json = await res.json();
    assert.equal(json.available, false);
    assert.ok(json.suggestion);

    // 2. Request OTP
    res = await fetch(`${base}/auth/otp/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Neighbor',
        username: 'test.hyd99',
        mobile: '9876543210',
        accepted: true,
      }),
    });
    assert.equal(res.status, 200);

    // 3. Wrong OTP fails
    res = await fetch(`${base}/auth/otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile: '9876543210', code: '000000' }),
    });
    assert.equal(res.status, 401);

    // 4. Correct OTP succeeds
    res = await fetch(`${base}/auth/otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile: '9876543210', code: '123456' }),
    });
    assert.equal(res.status, 200);

    // 5. Complete registration
    res = await fetch(`${base}/auth/register/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Neighbor',
        username: 'test.hyd99',
        mobile: '9876543210',
        password: 'Strong#Password2026',
        areas: ['Jubilee Hills'],
        radiusKm: 5,
        interests: ['Food', 'Transit'],
      }),
    });
    assert.equal(res.status, 201);
    const reg = await res.json();
    assert.ok(reg.accessToken);
    assert.ok(reg.refreshToken);

    // 6. Create signal
    res = await fetch(`${base}/signals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${reg.accessToken}`,
      },
      body: JSON.stringify({
        title: 'Filter coffee meetup at Jubilee Hills',
        body: 'Join us near Road 36 for 30 mins',
        zone: 'Jubilee Hills',
        category: 'Food',
        expiryHours: 4,
      }),
    });
    assert.equal(res.status, 201);

    // 7. Radar query within 5km vs 10km
    res = await fetch(`${base}/radar?locality=Jubilee%20Hills&rangeKm=10`, {
      headers: { Authorization: `Bearer ${reg.accessToken}` },
    });
    assert.equal(res.status, 200);
    const radar = await res.json();
    assert.ok(radar.signalsCount >= 1);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('uploads persist through database reload and support video seeking', async (t) => {
  const { server } = createApp();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port;
  const author = db.data.users[0];
  const Authorization = 'Bearer ' + require('../src/utils/security').signAccessToken(author);
  const send = (route, body, type = 'application/json') =>
    fetch(base + route, { method: 'POST', headers: { Authorization, 'Content-Type': type }, body });
  const raw = 'application/octet-stream';
  assert.equal((await send('/media', 'invalid', raw)).status, 415);
  assert.equal(
    (await send('/signals', JSON.stringify({ title: 'Test', imageUrls: ['blob:local'] }))).status,
    400,
  );
  const files = [];
  for (const name of ['coffee.jpg', 'bakery.jpg', 'garden.mp4']) {
    const bytes = fs.readFileSync(path.join(__dirname, '../samples', name));
    const form = new FormData();
    form.append(
      'file',
      new Blob([bytes], { type: name.endsWith('mp4') ? 'video/mp4' : 'image/jpeg' }),
      name,
    );
    const upload = await fetch(base + '/media', {
      method: 'POST',
      headers: { Authorization },
      body: form,
    });
    assert.equal(upload.status, 201);
    const { url } = await upload.json();
    files.push(url);
    assert.equal((await fetch(base + url)).status, 404);
    const ticket = await (
      await fetch(base + '/media/access/' + url.split('/').pop(), { headers: { Authorization } })
    ).json();
    const chunk = await fetch(base + ticket.url, { headers: { Range: 'bytes=0-50' } });
    assert.equal(chunk.status, 206);
    const head = Buffer.from(await chunk.arrayBuffer());
    assert.equal(head.length, 51);
    if (name.endsWith('mp4')) assert.equal(head.toString('ascii', 4, 8), 'ftyp');
    else assert.equal(head.readUInt16BE(0), 0xffd8);
  }
  for (const [mediaType, media] of [
    ['image', { imageUrls: files.slice(0, 1) }],
    ['carousel', { imageUrls: files.slice(0, 2) }],
    ['video', { videoUrl: files[2] }],
  ]) {
    const res = await send('/signals', JSON.stringify({ title: 'Test ' + mediaType, ...media }));
    assert.equal(res.status, 201);
    const { signal } = await res.json();
    db.data = db.load();
    const saved = db.data.signals.find((s) => s.id === signal.id);
    assert.equal(saved.mediaType, mediaType);
    assert.deepEqual(saved.imageUrls, media.imageUrls || []);
    assert.equal(saved.videoUrl, media.videoUrl || null);
    const feed = await (await fetch(base + '/signals', { headers: { Authorization } })).json();
    assert.equal(feed.items[0].id, signal.id);
  }
});

test('mixed GIF, movie and photo preserve animation and slide order', async (t) => {
  const { server } = createApp();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port;
  const Authorization =
    'Bearer ' + require('../src/utils/security').signAccessToken(db.data.users[0]);
  // Two 1x1 frames with independent delays and an infinite loop.
  const gif = Buffer.from(
    '47494638396101000100800000000000ffffff' +
      '21ff0b4e45545343415045322e300301000000' +
      '21f904000a0000002c0000000001000100000202440100' +
      '21f904000a0000002c00000000010001000002024c01003b',
    'hex',
  );
  const response = await fetch(base + '/media', {
    method: 'POST',
    headers: { Authorization, 'Content-Type': 'application/octet-stream' },
    body: gif,
  });
  assert.equal(response.status, 201);
  const { url } = await response.json();
  const mediaItems = [
    { type: 'gif', uri: url },
    { type: 'video', uri: '/media/samples/garden.mp4' },
    { type: 'image', uri: '/media/samples/coffee.jpg' },
  ];
  const create = (items) =>
    fetch(base + '/signals', {
      method: 'POST',
      headers: { Authorization, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Garden and coffee', mediaItems: items, shareToStory: true }),
    });
  assert.equal((await create(Array(11).fill(mediaItems[0]))).status, 400);
  assert.equal((await create([{ uri: url, type: 'video' }])).status, 400);
  const result = await create(mediaItems);
  assert.equal(result.status, 201);
  db.data = db.load();
  const saved = db.data.signals[0];
  assert.equal(saved.mediaType, 'carousel');
  assert.deepEqual(saved.mediaItems, mediaItems);
  assert.equal(saved.videoUrl, mediaItems[1].uri);
  assert.deepEqual(
    db.data.stories[0].slides.map((s) => s.imageUrl || s.videoUrl),
    mediaItems.map((s) => s.uri),
  );
  const read = await fetch(base + url);
  assert.equal(read.headers.get('content-type'), 'image/gif');
  db.data.users[0].privateAccount = true;
  assert.equal((await fetch(base + url)).status, 404);
  assert.equal((await fetch(base + url, { headers: { Authorization } })).status, 200);
  db.data.users[0].privateAccount = false;
  const checked = await require('sharp')(Buffer.from(await read.arrayBuffer()), {
    animated: true,
  }).metadata();
  assert.equal(checked.pages, 2);
});

test('media checks fail closed and refuse flagged content, fake images and external references', async (t) => {
  const safety = require('../src/utils/mediaSafety');
  const { server } = createApp();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port;
  const url = '/media/uploads/invalid.mp4';
  const Authorization =
    'Bearer ' + require('../src/utils/security').signAccessToken(db.data.users[1]);
  const send = (route, body, auth = true) =>
    fetch(base + route, {
      method: 'POST',
      headers: {
        ...(auth ? { Authorization } : {}),
        'Content-Type': Buffer.isBuffer(body) ? 'application/octet-stream' : 'application/json',
      },
      body: Buffer.isBuffer(body) ? body : JSON.stringify(body),
    });
  const fake = Buffer.from('GIF89a this is not a gif');
  assert.equal((await send('/media', fake, false)).status, 401);
  assert.equal((await send('/media', fake)).status, 415);
  for (const image of [url, 'https://example.org/photo.png', db.data.signals[0].imageUrls[0]]) {
    assert.equal((await send('/signals', { title: 'test', imageUrls: [image] })).status, 400);
  }
  assert.equal((await send('/signals', { title: 'test', body: 'explicit photos' })).status, 422);
  const scanner = require('../src/utils/scanWorker');
  const original = scanner.scan;
  t.after(() => {
    scanner.scan = original;
  });
  for (const [scores, code] of [
    [[], 503],
    [
      [
        { className: 'Porn', probability: 0.8 },
        { className: 'Sexy', probability: 0.1 },
        { className: 'Hentai', probability: 0.01 },
      ],
      422,
    ],
  ]) {
    scanner.scan = async () => safety.checkScores(scores);
    assert.equal((await send('/media', fake)).status, code);
  }
});
