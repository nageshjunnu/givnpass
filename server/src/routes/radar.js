const {visibleSignal}=require('../utils/visibility');
const express = require('express');
const db = require('../db');
const { authenticate, optionalAuth, sanitizeUser } = require('../middleware/auth');
const { fuzzCoordinates, haversineKm, bearingDeg } = require('../utils/security');

const router = express.Router();

router.get('/', optionalAuth, (req, res) => {
  const {
    locality = 'Jubilee Hills',
    rangeKm = '10',
    category = 'All',
    includeNeighbors = 'true',
    lat,
    lng,
  } = req.query;

  const fallbackLoc =
    db.data.localities.find((l) => l.name === locality) || db.data.localities[0];
  const centerLat = lat ? Number(lat) : fallbackLoc.lat;
  const centerLng = lng ? Number(lng) : fallbackLoc.lng;
  const maxKm = Math.min(20, Math.max(1, Number(rangeKm) || 10));
  const now = Date.now();
  const viewerId = req.user ? req.user.id : null;

  const signalBlips = db.data.signals
    .filter((s) => visibleSignal(s,req.user,now))
    .filter((s) => category === 'All' || s.category === category)
    .map((s) => {
      const distanceKm = haversineKm(centerLat, centerLng, s.lat, s.lng);
      const bearing = bearingDeg(centerLat, centerLng, s.lat, s.lng);
      const author = db.data.users.find((u) => u.id === s.authorId);
      return {
        id: s.id,
        kind: 'signal',
        category: s.category,
        title: s.title,
        body: s.body,
        zone: s.zone,
        expiresAt: s.expiresAt,
        distanceKm: Number(distanceKm.toFixed(2)),
        bearingDeg: Number(bearing.toFixed(1)),
        authorName: author ? author.name : 'Neighbor',
      };
    })
    .filter((b) => b.distanceKm <= maxKm);

  const neighborBlips =
    includeNeighbors === 'true'
      ? db.data.users
          .filter((u) => u.id !== viewerId && u.online && u.presenceOptIn && u.status === 'active')
          .map((u) => {
            // Never expose exact coordinates — apply >=250m privacy fuzzing
            const fuzzed = fuzzCoordinates(u.lat, u.lng, u.id);
            const distanceKm = haversineKm(centerLat, centerLng, fuzzed.lat, fuzzed.lng);
            const bearing = bearingDeg(centerLat, centerLng, fuzzed.lat, fuzzed.lng);
            return {
              id: `n-${u.id}`,
              userId: u.id,
              kind: 'neighbor',
              user: sanitizeUser(u),
              zone: u.zone,
              distanceKm: Number(distanceKm.toFixed(2)),
              bearingDeg: Number(bearing.toFixed(1)),
            };
          })
          .filter((b) => b.distanceKm <= maxKm)
      : [];

  const combined = [...signalBlips, ...neighborBlips].sort((a, b) => a.distanceKm - b.distanceKm);

  return res.json({
    center: { locality: fallbackLoc.name, lat: centerLat, lng: centerLng },
    rangeKm: maxKm,
    signalsCount: signalBlips.length,
    neighborsCount: neighborBlips.length,
    blips: combined,
  });
});

router.post('/presence', authenticate, (req, res) => {
  const { presenceOptIn, lat, lng, zone } = req.body || {};
  if (typeof presenceOptIn === 'boolean') {
    req.user.presenceOptIn = presenceOptIn;
  }
  if (typeof lat === 'number' && typeof lng === 'number') {
    const fuzzed = fuzzCoordinates(lat, lng, `${req.user.id}-${Date.now()}`);
    req.user.lat = fuzzed.lat;
    req.user.lng = fuzzed.lng;
  }
  if (zone) req.user.zone = zone;
  req.user.online = true;
  db.save();

  const io = req.app.get('io');
  if (io) io.emit('radar:update', { type: 'presence', userId: req.user.id });

  return res.json({ presenceOptIn: req.user.presenceOptIn, zone: req.user.zone });
});

module.exports = router;
