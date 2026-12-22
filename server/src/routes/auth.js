const express = require('express');
const crypto = require('crypto');
const db = require('../db');
const config = require('../config');
const {
  hashPassword,
  verifyPassword,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} = require('../utils/security');
const { authenticate, sanitizeUser } = require('../middleware/auth');

const router = express.Router();

const RESERVED_USERNAMES = ['admin', 'givnpass', 'hyderabad', 'support', 'official', 'neighbor'];

router.get('/username/:username', (req, res) => {
  const raw = String(req.params.username || '').trim().toLowerCase();
  if (!/^[a-z0-9._]{3,20}$/.test(raw)) {
    return res.status(400).json({ available: false, message: 'Invalid username format' });
  }
  const exists =
    RESERVED_USERNAMES.includes(raw) ||
    db.data.users.some((u) => u.username.toLowerCase() === raw);

  if (!exists) {
    return res.json({ available: true });
  }
  const suffix = Math.floor(10 + Math.random() * 89);
  return res.json({ available: false, suggestion: `${raw}.hyd${suffix}` });
});

async function sendSmsOtp(mobile, code) {
  const fast2smsKey = process.env.FAST2SMS_API_KEY;
  if (fast2smsKey) {
    try {
      const response = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: {
          authorization: fast2smsKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          route: 'otp',
          variables_values: code,
          numbers: String(mobile),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok && data.return === true) return true;
    } catch {
      // Fall back to 123456 when gateway fails or credits are exhausted
    }
  }

  const twilioSid = process.env.TWILIO_ACCOUNT_SID;
  const twilioKeySid = process.env.TWILIO_API_KEY_SID;
  const twilioToken = process.env.TWILIO_AUTH_TOKEN;
  const twilioFrom = process.env.TWILIO_FROM_NUMBER;
  if (twilioSid && twilioToken && twilioFrom) {
    try {
      const authUser = twilioKeySid || twilioSid;
      const auth = Buffer.from(`${authUser}:${twilioToken}`).toString('base64');
      const body = new URLSearchParams({
        To: `+91${mobile}`,
        From: twilioFrom,
        Body: `Your GivNpass verification code is ${code}.`,
      });
      const response = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: body.toString(),
        },
      );
      if (response.ok) return true;
    } catch {
      // Fall back to 123456 when gateway fails or credits are exhausted
    }
  }

  return false;
}

router.post('/otp/request', async (req, res) => {
  const { name, username, mobile, accepted, purpose = 'register' } = req.body || {};
  if (!/^[6-9]\d{9}$/.test(String(mobile || ''))) {
    return res.status(400).json({ message: 'Enter a valid 10-digit Indian mobile number' });
  }
  if (purpose === 'register') {
    if (!accepted) {
      return res.status(400).json({ message: 'Accept the Terms and Privacy Policy' });
    }
    const existingMobile = db.data.users.find((u) => u.mobile === mobile);
    if (existingMobile) {
      return res.status(409).json({ message: 'An account with this mobile number already exists' });
    }
    if (
      username &&
      (RESERVED_USERNAMES.includes(username.toLowerCase()) ||
        db.data.users.some((u) => u.username.toLowerCase() === username.toLowerCase()))
    ) {
      return res.status(409).json({ message: 'Username is already taken' });
    }
  } else if (purpose === 'reset') {
    const user = db.data.users.find((u) => u.mobile === mobile);
    if (!user) {
      return res.status(404).json({ message: 'No account found for this mobile number' });
    }
  }

  const prev = db.data.otps[mobile];
  if (prev && Date.now() - prev.sentAt < 25 * 1000) {
    return res.status(429).json({ message: 'Please wait before requesting another code' });
  }

  const candidateCode = String(crypto.randomInt(100000, 999999));
  const smsSent = await sendSmsOtp(mobile, candidateCode);
  const code = smsSent ? candidateCode : '123456';

  db.data.otps[mobile] = {
    code,
    purpose,
    name: name || '',
    username: username || '',
    attempts: 0,
    sentAt: Date.now(),
    expiresAt: Date.now() + config.OTP_EXPIRY_MS,
  };
  if (accepted) {
    db.data.consentLogs.push({
      id: `con-${Date.now()}`,
      mobile,
      purpose: 'account_terms_privacy',
      grantedAt: new Date().toISOString(),
    });
  }
  db.save();

  return res.json({
    sent: true,
    resendAfterSeconds: 30,
    devOtpHint: smsSent ? undefined : '123456',
  });
});

router.post('/otp/verify', (req, res) => {
  const { mobile, code } = req.body || {};
  const record = db.data.otps[mobile];
  if (!record) {
    return res.status(400).json({ message: 'No verification code requested for this number' });
  }
  if (Date.now() > record.expiresAt) {
    delete db.data.otps[mobile];
    db.save();
    return res.status(400).json({ message: 'Code expired. Request a new one.' });
  }
  if (record.attempts >= config.OTP_MAX_ATTEMPTS) {
    return res.status(429).json({ message: 'Too many failed attempts. Request a new code.' });
  }
  if (String(code) !== String(record.code)) {
    record.attempts += 1;
    db.save();
    return res.status(401).json({ message: 'That code did not match. Try again.' });
  }
  record.verified = true;
  db.save();
  return res.json({ verified: true, verificationToken: `vtok-${mobile}-${record.sentAt}` });
});

router.post('/register/complete', (req, res) => {
  const {
    name,
    username,
    mobile,
    password,
    bio = '',
    avatar = '',
    areas = ['Jubilee Hills'],
    radiusKm = 3,
    interests = ['Food', 'Transit'],
    notificationPrefs = {},
    deviceName = 'Mobile Device',
  } = req.body || {};

  const otp = db.data.otps[mobile];
  if (!otp || !otp.verified) {
    return res.status(403).json({ message: 'Verify your mobile number with OTP first' });
  }
  if (!password || String(password).length < 8) {
    return res.status(400).json({ message: 'Password must be stronger' });
  }
  const cleanUsername = String(username || '').trim().toLowerCase();
  if (db.data.users.some((u) => u.username.toLowerCase() === cleanUsername)) {
    return res.status(409).json({ message: 'Username is already taken' });
  }
  if (db.data.users.some((u) => u.mobile === mobile)) {
    return res.status(409).json({ message: 'Mobile number already registered' });
  }

  const primaryArea = Array.isArray(areas) && areas.length ? areas[0] : 'Jubilee Hills';
  const loc = config.LOCALITIES.find((l) => l.name === primaryArea) || config.LOCALITIES[0];
  const userId = `u-${Date.now()}`;
  const deviceId = `dev-${crypto.randomBytes(6).toString('hex')}`;

  const newUser = {
    id: userId,
    name: String(name || 'Neighbor').trim(),
    username: cleanUsername,
    mobile,
    passwordHash: hashPassword(password),
    role: 'user',
    zone: primaryArea,
    areas: Array.isArray(areas) && areas.length ? areas : [primaryArea],
    radiusKm: Number(radiusKm) || 3,
    interests: Array.isArray(interests) && interests.length ? interests : ['Food', 'Transit'],
    bio: String(bio).slice(0, 140),
    avatar: avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(name || 'G')}&background=4F46E5&color=fff`,
    followers: [],
    following: ['u-pravallika', 'u-annabatula'],
    blockedIds: [],
    mutedIds: [],
    privateAccount: false,
    presenceOptIn: true,
    online: true,
    lat: loc.lat,
    lng: loc.lng,
    walletCredits: 100,
    dailyPointsEarned: 0,
    dailyPointsDate: new Date().toISOString().slice(0, 10),
    claimedPerks: [],
    walletActivity: [{ id: `wa-${Date.now()}`, label: 'Welcome Hyderabad Bonus', delta: 100, createdAt: Date.now() }],
    notificationPrefs: {
      alerts: notificationPrefs.alerts ?? true,
      events: notificationPrefs.events ?? true,
      deals: notificationPrefs.deals ?? true,
      messages: notificationPrefs.messages ?? true,
      digest: notificationPrefs.digest ?? false,
      quietHoursEnabled: false,
      quietStart: '23:00',
      quietEnd: '07:00',
    },
    devices: [],
    status: 'active',
    warnings: 0,
    createdAt: Date.now(),
  };

  const accessToken = signAccessToken(newUser);
  const refreshToken = signRefreshToken(newUser, deviceId);
  newUser.devices.push({ id: deviceId, name: deviceName, refreshToken, lastActiveAt: Date.now() });

  db.data.users.push(newUser);
  delete db.data.otps[mobile];
  db.save();

  return res.status(201).json({
    user: sanitizeUser(newUser),
    accessToken,
    refreshToken,
    deviceId,
  });
});

router.post('/login', (req, res) => {
  const { identifier, password, deviceName = 'Mobile Device' } = req.body || {};
  const idClean = String(identifier || '').trim().toLowerCase();
  if (!idClean || !password) {
    return res.status(400).json({ message: 'Enter your username/mobile and password' });
  }

  const failRec = db.data.loginFailures[idClean];
  if (failRec && failRec.lockedUntil && Date.now() < failRec.lockedUntil) {
    const waitSec = Math.ceil((failRec.lockedUntil - Date.now()) / 1000);
    return res.status(429).json({ message: `Too many failed attempts. Try again in ${waitSec}s.` });
  }

  const user = db.data.users.find(
    (u) => u.username.toLowerCase() === idClean || u.mobile === idClean,
  );
  if (!user || !verifyPassword(password, user.passwordHash)) {
    const count = (failRec ? failRec.count : 0) + 1;
    db.data.loginFailures[idClean] = {
      count,
      lockedUntil: count >= config.LOGIN_MAX_FAILURES ? Date.now() + config.LOGIN_LOCKOUT_MS : null,
    };
    db.save();
    return res.status(401).json({ message: 'Invalid credentials. Check your details and try again.' });
  }

  if (user.status === 'banned') {
    return res.status(403).json({ message: 'Account permanently suspended' });
  }

  delete db.data.loginFailures[idClean];
  const deviceId = `dev-${crypto.randomBytes(6).toString('hex')}`;
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user, deviceId);
  user.devices = user.devices || [];
  user.devices.push({ id: deviceId, name: deviceName, refreshToken, lastActiveAt: Date.now() });
  user.online = true;
  db.save();

  return res.json({
    user: sanitizeUser(user),
    accessToken,
    refreshToken,
    deviceId,
  });
});

router.post('/forgot-password/reset', (req, res) => {
  const { mobile, code, newPassword } = req.body || {};
  const otp = db.data.otps[mobile];
  if (!otp || otp.purpose !== 'reset' || String(otp.code) !== String(code)) {
    return res.status(401).json({ message: 'Invalid or expired reset code' });
  }
  if (!newPassword || String(newPassword).length < 8) {
    return res.status(400).json({ message: 'New password must be at least 8 characters' });
  }
  const user = db.data.users.find((u) => u.mobile === mobile);
  if (!user) {
    return res.status(404).json({ message: 'Account not found' });
  }
  user.passwordHash = hashPassword(newPassword);
  user.devices = [];
  delete db.data.otps[mobile];
  db.save();
  return res.json({ reset: true });
});

router.post('/refresh', (req, res) => {
  const { refreshToken } = req.body || {};
  if (!refreshToken) {
    return res.status(400).json({ message: 'Refresh token required' });
  }
  try {
    const payload = verifyRefreshToken(refreshToken);
    const user = db.data.users.find((u) => u.id === payload.sub);
    if (!user) return res.status(401).json({ message: 'User not found' });

    const dev = (user.devices || []).find((d) => d.id === payload.deviceId && d.refreshToken === refreshToken);
    if (!dev) {
      return res.status(401).json({ message: 'Session revoked. Please log in again.' });
    }

    const newAccessToken = signAccessToken(user);
    const newRefreshToken = signRefreshToken(user, dev.id);
    dev.refreshToken = newRefreshToken;
    dev.lastActiveAt = Date.now();
    db.save();

    return res.json({ accessToken: newAccessToken, refreshToken: newRefreshToken });
  } catch {
    return res.status(401).json({ message: 'Invalid refresh token' });
  }
});

router.get('/devices', authenticate, (req, res) => {
  const devices = (req.user.devices || []).map(({ id, name, lastActiveAt }) => ({
    id,
    name,
    lastActiveAt,
  }));
  return res.json({ devices });
});

router.post('/logout', authenticate, (req, res) => {
  const { refreshToken } = req.body || {};
  req.user.devices = (req.user.devices || []).filter((d) => d.refreshToken !== refreshToken);
  db.save();
  return res.json({ loggedOut: true });
});

router.post('/logout-all', authenticate, (req, res) => {
  req.user.devices = [];
  req.user.online = false;
  db.save();
  return res.json({ loggedOutAll: true });
});

module.exports = router;
