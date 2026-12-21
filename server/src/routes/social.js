const {visibleSignal}=require('../utils/visibility');
const express = require('express');
const db = require('../db');
const { authenticate, optionalAuth, sanitizeUser } = require('../middleware/auth');

const router = express.Router();

router.get('/localities', (_req, res) => {
  return res.json({ localities: db.data.localities.filter((l) => l.active) });
});

router.get('/explore', optionalAuth, (req, res) => {
  const { locality = 'Hyderabad', category = 'All', q = '' } = req.query;
  const now = Date.now();
  const query = String(q).trim().toLowerCase();

  const active = db.data.signals.filter((s) => {
    if (!visibleSignal(s,req.user,now)) return false;
    if (locality !== 'Hyderabad' && s.zone !== locality) return false;
    if (category !== 'All' && s.category !== category) return false;
    if (query) {
      const author = db.data.users.find((u) => u.id === s.authorId);
      const hay = `${s.title} ${s.body} ${s.zone} ${s.category} ${(s.tags || []).join(' ')} ${author ? `${author.name} ${author.username}` : ''}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  const tagFreq = {};
  active.forEach((s) => {
    (s.tags || []).forEach((t) => {
      tagFreq[t] = (tagFreq[t] || 0) + 1;
    });
  });

  const trendingTags = Object.entries(tagFreq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([tag, count]) => ({ tag, count }));

  const grouped = {};
  active.forEach((s) => {
    grouped[s.category] = grouped[s.category] || [];
    const author = db.data.users.find((u) => u.id === s.authorId);
    grouped[s.category].push({
      ...s,
      author: author ? sanitizeUser(author) : null,
    });
  });

  const popularAccounts = db.data.users
    .filter((u) => u.status === 'active' && (!req.user || u.id !== req.user.id))
    .sort((a, b) => (b.followers || []).length - (a.followers || []).length)
    .slice(0, 8)
    .map((u) => ({
      ...sanitizeUser(u),
      isFollowing: req.user ? (req.user.following || []).includes(u.id) : false,
    }));

  return res.json({
    total: active.length,
    grouped,
    trendingTags,
    popularAccounts,
  });
});

router.get('/users/me', authenticate, (req, res) => {
  const mySignals = db.data.signals.filter((s) => s.authorId === req.user.id);
  const bookmarkedSignals = db.data.signals.filter((s) => visibleSignal(s,req.user) && (s.bookmarks || []).includes(req.user.id));
  const totalLikes = mySignals.reduce((sum, s) => sum + (s.likeCount || 0), 0);
  const totalConfirmations = mySignals.reduce((sum, s) => sum + (s.confirmations || []).length, 0);

  return res.json({
    user: sanitizeUser(req.user),
    mySignals,
    bookmarkedSignals,
    analytics: {
      signalsCount: mySignals.length,
      totalLikes,
      totalConfirmations,
      estimatedReach: mySignals.length * 145 + totalLikes * 4,
    },
  });
});

router.patch('/users/me', authenticate, (req, res) => {
  const { name, bio, zone, areas, radiusKm, interests, privateAccount, presenceOptIn, avatar } = req.body || {};
  if (name) req.user.name = String(name).trim();
  if (bio !== undefined) req.user.bio = String(bio).slice(0, 140);
  if (zone) req.user.zone = zone;
  if (Array.isArray(areas) && areas.length) req.user.areas = areas.slice(0, 3);
  if (radiusKm) req.user.radiusKm = Number(radiusKm);
  if (Array.isArray(interests) && interests.length) req.user.interests = interests;
  if (typeof privateAccount === 'boolean') req.user.privateAccount = privateAccount;
  if (typeof presenceOptIn === 'boolean') req.user.presenceOptIn = presenceOptIn;
  if (avatar) req.user.avatar = avatar;
  db.save();
  return res.json({ user: sanitizeUser(req.user) });
});

router.get('/users/me/export', authenticate, (req, res) => {
  const userSignals = db.data.signals.filter((s) => s.authorId === req.user.id);
  const userThreads = db.data.threads.filter((t) => t.participantIds.includes(req.user.id));
  return res.json({
    exportedAt: new Date().toISOString(),
    compliance: 'India DPDP Act 2023 Data Principal Export',
    profile: sanitizeUser(req.user),
    signals: userSignals,
    threadsCount: userThreads.length,
    walletActivity: req.user.walletActivity || [],
  });
});

router.delete('/users/me', authenticate, (req, res) => {
  const uid = req.user.id;
  db.data.users = db.data.users.filter((u) => u.id !== uid);
  db.data.signals = db.data.signals.filter((s) => s.authorId !== uid);
  db.data.stories = db.data.stories.filter((s) => s.authorId !== uid);
  db.data.notifications = db.data.notifications.filter((n) => n.userId !== uid);
  db.save();
  return res.json({ deleted: true });
});

router.get('/users/:id', optionalAuth, (req, res) => {
  const target = db.data.users.find((u) => u.id === req.params.id || u.username === req.params.id);
  if (!target) return res.status(404).json({ message: 'Neighbor not found' });
  const now = Date.now();
  const canSeeSignals =
    !target.privateAccount ||
    (req.user && (req.user.id === target.id || (target.followers || []).includes(req.user.id)));
  const signals = canSeeSignals
    ? db.data.signals.filter((s) => s.authorId === target.id && visibleSignal(s,req.user,now))
    : [];
  return res.json({
    user: {
      ...sanitizeUser(target),
      isFollowing: req.user ? (req.user.following || []).includes(target.id) : false,
    },
    signals,
  });
});

router.post('/users/:id/follow', authenticate, (req, res) => {
  const target = db.data.users.find((u) => u.id === req.params.id);
  if (!target) return res.status(404).json({ message: 'Neighbor not found' });
  if (target.id === req.user.id) return res.status(400).json({ message: 'Cannot follow yourself' });

  req.user.following = req.user.following || [];
  target.followers = target.followers || [];
  const idx = req.user.following.indexOf(target.id);
  if (idx >= 0) {
    req.user.following.splice(idx, 1);
    target.followers = target.followers.filter((id) => id !== req.user.id);
  } else {
    req.user.following.push(target.id);
    if (!target.followers.includes(req.user.id)) target.followers.push(req.user.id);
  }
  db.save();
  return res.json({ isFollowing: idx < 0, followerCount: target.followers.length });
});

router.post('/users/:id/block', authenticate, (req, res) => {
  req.user.blockedIds = req.user.blockedIds || [];
  if (!req.user.blockedIds.includes(req.params.id)) req.user.blockedIds.push(req.params.id);
  db.save();
  return res.json({ blocked: true });
});

router.post('/users/:id/mute', authenticate, (req, res) => {
  req.user.mutedIds = req.user.mutedIds || [];
  if (!req.user.mutedIds.includes(req.params.id)) req.user.mutedIds.push(req.params.id);
  db.save();
  return res.json({ muted: true });
});

module.exports = router;
