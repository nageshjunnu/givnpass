const { verifyAccessToken } = require('../utils/security');
const db = require('../db');

function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authentication required' });
  }
  const token = header.slice(7);
  try {
    const payload = verifyAccessToken(token);
    const user = db.data.users.find((u) => u.id === payload.sub);
    if (!user) {
      return res.status(401).json({ message: 'Session no longer valid' });
    }
    if (user.status === 'banned') {
      return res.status(403).json({ message: 'Account permanently suspended' });
    }
    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ message: 'Access token expired or invalid' });
  }
}

function optionalAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    try {
      const payload = verifyAccessToken(header.slice(7));
      const user = db.data.users.find((u) => u.id === payload.sub);
      if (user && user.status !== 'banned') req.user = user;
    } catch {
      // Ignore expired token for optional endpoints
    }
  }
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Insufficient permissions' });
    }
    return next();
  };
}

function sanitizeUser(user) {
  const {
    passwordHash: _p,
    devices: _d,
    blockedIds: _b,
    mutedIds: _m,
    ...safe
  } = user;
  return {
    ...safe,
    followerCount: (user.followers || []).length,
    followingCount: (user.following || []).length,
  };
}

module.exports = {
  authenticate,
  optionalAuth,
  requireRole,
  sanitizeUser,
};
