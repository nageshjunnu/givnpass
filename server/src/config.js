const path = require('path');

const fs = require('node:fs');
const { randomBytes } = require('node:crypto');
const localKeys = new Map();

function signingKey(name) {
  if (process.env[name]) return process.env[name];
  if (process.env.NODE_ENV === 'production')
    throw new Error('Set ' + name + ' before starting the production API');
  const dir = path.dirname(module.exports.DATA_FILE);
  const file = path.join(dir, '.' + name);
  if (!localKeys.has(file)) {
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    if (!fs.existsSync(file)) fs.writeFileSync(file, randomBytes(48), { flag: 'wx', mode: 0o600 });
    localKeys.set(file, fs.readFileSync(file));
  }
  return localKeys.get(file);
}

module.exports = {
  PORT: Number(process.env.PORT || 4000),
  get JWT_SECRET() {
    return signingKey('JWT_SECRET');
  },
  get JWT_REFRESH_SECRET() {
    return signingKey('JWT_REFRESH_SECRET');
  },
  ACCESS_TOKEN_TTL: '15m',
  REFRESH_TOKEN_TTL: '30d',
  DATA_FILE: path.join(__dirname, '..', 'data', 'db.json'),
  DAILY_POINTS_CAP: 200,
  OTP_EXPIRY_MS: 5 * 60 * 1000,
  OTP_MAX_ATTEMPTS: 5,
  LOGIN_MAX_FAILURES: 5,
  LOGIN_LOCKOUT_MS: 5 * 60 * 1000,
  LOCALITIES: [
    { id: 'jubilee-hills', name: 'Jubilee Hills', lat: 17.4325, lng: 78.407, active: true },
    { id: 'banjara-hills', name: 'Banjara Hills', lat: 17.4156, lng: 78.4347, active: true },
    { id: 'gachibowli', name: 'Gachibowli', lat: 17.4401, lng: 78.3489, active: true },
    { id: 'madhapur', name: 'Madhapur', lat: 17.4483, lng: 78.3915, active: true },
    { id: 'kondapur', name: 'Kondapur', lat: 17.46, lng: 78.364, active: true },
    { id: 'hitech-city', name: 'Hitech City', lat: 17.4435, lng: 78.3772, active: true },
  ],
};
