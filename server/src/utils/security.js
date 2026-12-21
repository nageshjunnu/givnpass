const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const config = require('../config');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, keyHex] = stored.split(':');
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function signAccessToken(user) {
  return jwt.sign(
    { sub: user.id, username: user.username, role: user.role || 'user' },
    config.JWT_SECRET,
    { expiresIn: config.ACCESS_TOKEN_TTL },
  );
}

function signRefreshToken(user, deviceId) {
  return jwt.sign(
    { sub: user.id, deviceId, type: 'refresh' },
    config.JWT_REFRESH_SECRET,
    { expiresIn: config.REFRESH_TOKEN_TTL },
  );
}

function verifyAccessToken(token) {
  return jwt.verify(token, config.JWT_SECRET);
}

function verifyRefreshToken(token) {
  return jwt.verify(token, config.JWT_REFRESH_SECRET);
}

/**
 * Fuzzes coordinates by at least 250 meters (250-450m) so precise user
 * coordinates are never exposed to other users on Radar (BRD Business Rule 3).
 */
function fuzzCoordinates(lat, lng, seedStr) {
  let h = 0;
  for (const ch of String(seedStr || 'seed')) {
    h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  }
  const angle = ((h % 360) * Math.PI) / 180;
  const distanceKm = 0.28 + ((h >> 8) % 170) / 1000; // 280m - 450m
  const dLat = (distanceKm * Math.cos(angle)) / 111;
  const dLng = (distanceKm * Math.sin(angle)) / (111 * Math.cos((lat * Math.PI) / 180));
  return {
    lat: Number((lat + dLat).toFixed(5)),
    lng: Number((lng + dLng).toFixed(5)),
  };
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function bearingDeg(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const y = Math.sin(toRad(lng2 - lng1)) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lng2 - lng1));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

const BLOCKED_TERMS = [
  'nude',
  'nudity',
  'naked',
  'erotic',
  'sexual',
  'nsfw',
  'porn',
  'xxx',
  'explicit',
  'scam',
  'bomb',
  'kill',
  'terror',
  'hate speech',
];

function moderateContent({ title = '', body = '', mediaNames = [] }) {
  const combined = `${title} ${body} ${mediaNames.join(' ')}`.toLowerCase();
  const matched = BLOCKED_TERMS.filter((term) => combined.includes(term));
  if (matched.length > 0 || /\bsex\b/i.test(combined)) {
    return {
      safe: false,
      status: 'rejected',
      reason: 'Content violates GivNpass community safety guidelines.',
      suggestedCategory: null,
      suggestedTags: [],
    };
  }

  let suggestedCategory = 'Events';
  if (/chai|coffee|biryani|food|cafe|biscuit|tiffin/i.test(combined)) suggestedCategory = 'Food';
  else if (/metro|orr|traffic|bus|shuttle|cab|road/i.test(combined)) suggestedCategory = 'Transit';
  else if (/help|borrow|pump|blood|lost|found|volunteer/i.test(combined)) suggestedCategory = 'Help';
  else if (/deal|discount|pass|offer|coupon|free/i.test(combined)) suggestedCategory = 'Deals';
  else if (/alert|water|power|rain|flood|safety|outage/i.test(combined)) suggestedCategory = 'Alerts';

  const suggestedTags = ['#Hyderabad', `#${suggestedCategory}`];
  if (/jubilee/i.test(combined)) suggestedTags.push('#JubileeHills');
  if (/gachibowli/i.test(combined)) suggestedTags.push('#Gachibowli');
  if (/hitech|raidurg/i.test(combined)) suggestedTags.push('#HitechCity');
  if (/metro/i.test(combined)) suggestedTags.push('#HYDMetro');

  return {
    safe: true,
    status: 'approved',
    reason: null,
    suggestedCategory,
    suggestedTags: Array.from(new Set(suggestedTags)),
  };
}

module.exports = {
  hashPassword,
  verifyPassword,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  fuzzCoordinates,
  haversineKm,
  bearingDeg,
  moderateContent,
};
