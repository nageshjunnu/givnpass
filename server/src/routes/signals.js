const { visibleSignal, visibleStory } = require('../utils/visibility');
const express = require('express');
const db = require('../db');
const config = require('../config');
const { authenticate, optionalAuth, sanitizeUser } = require('../middleware/auth');
const { moderateContent } = require('../utils/security');

const { validMedia } = require('./media');
const router = express.Router();

function awardPoints(user, label, amount) {
  const today = new Date().toISOString().slice(0, 10);
  if (user.dailyPointsDate !== today) {
    user.dailyPointsDate = today;
    user.dailyPointsEarned = 0;
  }
  const remaining = Math.max(0, config.DAILY_POINTS_CAP - (user.dailyPointsEarned || 0));
  const granted = Math.min(amount, remaining);
  if (granted > 0) {
    user.walletCredits = (user.walletCredits || 0) + granted;
    user.dailyPointsEarned = (user.dailyPointsEarned || 0) + granted;
    user.walletActivity = user.walletActivity || [];
    user.walletActivity.unshift({
      id: `wa-${Date.now()}`,
      label,
      delta: granted,
      createdAt: Date.now(),
    });
  }
  return granted;
}

function hydrateSignal(signal, viewer) {
  const author = db.data.users.find((u) => u.id === signal.authorId);
  const viewerId = viewer ? viewer.id : null;
  const comments = (signal.comments || []).map((c) => {
    const cAuthor = db.data.users.find((u) => u.id === c.authorId);
    return {
      ...c,
      authorName: cAuthor ? cAuthor.name : 'Neighbor',
      authorUsername: cAuthor ? cAuthor.username : 'neighbor',
      authorAvatar: cAuthor ? cAuthor.avatar : '',
    };
  });

  return {
    ...signal,
    author: author ? sanitizeUser(author) : null,
    isLiked: viewerId ? (signal.likes || []).includes(viewerId) : false,
    isBookmarked: viewerId ? (signal.bookmarks || []).includes(viewerId) : false,
    isConfirmed: viewerId ? (signal.confirmations || []).includes(viewerId) : false,
    isFollowingAuthor: viewerId && author ? (viewer.following || []).includes(author.id) : false,
    comments,
  };
}

router.get('/', optionalAuth, (req, res) => {
  const {
    locality = 'Hyderabad',
    category = 'All',
    mode = 'for-you',
    sort = 'latest',
    q = '',
    page = '1',
    limit = '15',
  } = req.query;

  const now = Date.now();
  const viewer = req.user;
  const mutedIds = viewer ? viewer.mutedIds || [] : [];
  const query = String(q).trim().toLowerCase();

  let list = db.data.signals.filter((s) => {
    if (!visibleSignal(s, viewer, now) || mutedIds.includes(s.authorId)) return false;
    const author = db.data.users.find((u) => u.id === s.authorId);
    if (locality !== 'Hyderabad' && s.zone !== locality) return false;
    if (category !== 'All' && s.category !== category) return false;

    if (mode === 'following' && viewer) {
      if (s.authorId !== viewer.id && !(viewer.following || []).includes(s.authorId)) return false;
    } else if (mode === 'nearby') {
      const targetAreas =
        viewer && viewer.areas && viewer.areas.length
          ? viewer.areas
          : ['Jubilee Hills', 'Hitech City', 'Gachibowli'];
      if (!targetAreas.includes(s.zone)) return false;
    }

    if (query) {
      const hay =
        `${s.title} ${s.body} ${s.zone} ${s.category} ${(s.tags || []).join(' ')} ${author ? `${author.name} ${author.username}` : ''}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  if (sort === 'popular') {
    list = list.slice().sort((a, b) => b.likeCount - a.likeCount);
  } else if (sort === 'expiring') {
    list = list.slice().sort((a, b) => a.expiresAt - b.expiresAt);
  } else if (mode === 'for-you' && viewer) {
    const score = (s) => {
      if (s.authorId === viewer.id && now - s.createdAt < 3600000) return s.createdAt;
      let pts = s.likeCount * 0.5 + s.createdAt / 1e9;
      if ((viewer.areas || []).includes(s.zone)) pts += 80;
      if ((viewer.interests || []).includes(s.category)) pts += 60;
      return pts;
    };
    list = list.slice().sort((a, b) => score(b) - score(a));
  } else {
    list = list.slice().sort((a, b) => b.createdAt - a.createdAt);
  }

  const p = Math.max(1, Number(page) || 1);
  const lim = Math.min(50, Math.max(1, Number(limit) || 15));
  const start = (p - 1) * lim;
  const paged = list.slice(start, start + lim).map((s) => hydrateSignal(s, viewer));

  return res.json({
    items: paged,
    total: list.length,
    page: p,
    hasMore: start + lim < list.length,
  });
});

router.post('/moderate-preview', authenticate, (req, res) => {
  const { title, body, mediaNames } = req.body || {};
  return res.json(moderateContent({ title, body, mediaNames }));
});

router.post('/', authenticate, (req, res) => {
  const {
    title,
    body,
    zone = req.user.zone || 'Jubilee Hills',
    category = 'Food',
    expiryHours = 6,
    ctaLabel = 'Join In',
    imageUrls: legacyImages = [],
    videoUrl: legacyVideo = null,
    mediaItems,
    aspectRatio = '1:1',
    tags = [],
    shareToStory = false,
    scheduledAt = null,
    poll = null,
  } = req.body || {};

  if (!Array.isArray(legacyImages) || legacyImages.length > 10) {
    return res.status(400).json({ message: 'Invalid image list.' });
  }
  const items =
    mediaItems === undefined
      ? [
          ...(legacyVideo === null ? [] : [{ type: 'video', uri: legacyVideo }]),
          ...legacyImages.map((uri) => ({ type: 'image', uri })),
        ]
      : mediaItems;
  if (
    !Array.isArray(items) ||
    items.length > 10 ||
    items.some(
      (item) =>
        !item ||
        !['image', 'video', 'gif'].includes(item.type) ||
        !validMedia(item.uri, item.type === 'video', req.user.id),
    )
  ) {
    return res.status(400).json({ message: 'Choose up to 10 uploaded photos, GIFs or videos.' });
  }
  const attachments = items.map(({ uri, type }) => ({
    uri,
    type: type === 'video' ? 'video' : /\.gif(?:[?#]|$)/i.test(uri) ? 'gif' : 'image',
  }));
  const imageUrls = attachments.filter((item) => item.type !== 'video').map((item) => item.uri);
  const videoUrl = attachments.find((item) => item.type === 'video')?.uri || null;
  if (typeof title !== 'string' || !title.trim() || (body != null && typeof body !== 'string')) {
    return res.status(400).json({ message: 'Please add a post title.' });
  }

  if (!Array.isArray(tags) || tags.some((tag) => typeof tag !== 'string'))
    return res.status(400).json({ message: 'Invalid tags' });
  const mod = moderateContent({
    title,
    body,
    mediaNames: [
      ...tags,
      ctaLabel,
      zone,
      category,
      poll?.question,
      ...(Array.isArray(poll?.options) ? poll.options : []),
    ],
  });
  if (!mod.safe) {
    return res.status(422).json({ message: mod.reason });
  }

  if (category === 'Alerts' && !['trusted', 'admin', 'moderator'].includes(req.user.role)) {
    // Alerts from non-trusted accounts enter pending review (FR-SAF-02)
  }

  const hours = Math.min(24, Math.max(1, Number(expiryHours) || 6));
  const loc = db.data.localities.find((l) => l.name === zone) || db.data.localities[0];
  const createdAt = Date.now();
  const baseTime = scheduledAt && Number(scheduledAt) > createdAt ? Number(scheduledAt) : createdAt;

  const newSignal = {
    id: `sig-${require('node:crypto').randomUUID()}`,
    authorId: req.user.id,
    zone,
    category,
    title: String(title).trim(),
    body: (body || '').trim(),
    tags: tags.length ? tags : mod.suggestedTags,
    mediaType:
      attachments.length > 1
        ? 'carousel'
        : videoUrl
          ? 'video'
          : imageUrls.length
            ? 'image'
            : 'text',
    mediaItems: attachments,
    imageUrls,
    videoUrl: videoUrl || null,
    aspectRatio,
    lat: loc.lat + (Math.random() - 0.5) * 0.006,
    lng: loc.lng + (Math.random() - 0.5) * 0.006,
    expiresAt: baseTime + hours * 3600 * 1000,
    scheduledAt: scheduledAt && Number(scheduledAt) > createdAt ? Number(scheduledAt) : null,
    createdAt,
    likes: [],
    likeCount: 0,
    bookmarks: [],
    confirmations: [],
    ctaLabel,
    poll:
      poll && poll.question && Array.isArray(poll.options)
        ? {
            question: poll.question,
            options: poll.options.map((opt, idx) => ({
              id: `po-${createdAt}-${idx}`,
              label: opt,
              votes: [],
            })),
          }
        : null,
    comments: [],
    moderationStatus:
      category === 'Alerts' && req.user.role === 'user' ? 'pending_review' : 'approved',
  };

  db.data.signals.unshift(newSignal);

  if (shareToStory) {
    db.data.stories.unshift({
      id: `st-${createdAt}`,
      authorId: req.user.id,
      zone,
      signalId: newSignal.id,
      scheduledAt: newSignal.scheduledAt,
      expiresAt: baseTime + 24 * 3600 * 1000,
      seenBy: [],
      reactions: [],
      slides: (attachments.length ? attachments : [null]).map((item, index) => ({
        id: `sl-${createdAt}-${index}`,
        tag: `⚡ ${zone.toUpperCase()} LIVE`,
        timeLabel: 'Just now',
        palette: ['#4F46E5', '#7C3AED', '#06B6D4'],
        caption: newSignal.title,
        ...(item && (item.type === 'video' ? { videoUrl: item.uri } : { imageUrl: item.uri })),
      })),
    });
  }

  const pts =
    newSignal.moderationStatus === 'approved' ? awardPoints(req.user, `Signal in ${zone}`, 25) : 0;
  db.save();

  const hydrated = hydrateSignal(newSignal, req.user);
  const io = req.app.get('io');
  if (io && newSignal.moderationStatus === 'approved' && !newSignal.scheduledAt) {
    io.emit('signal:new', { id: newSignal.id });
    io.emit('radar:update', { type: 'new_signal', zone: newSignal.zone });
  }

  return res.status(201).json({ signal: hydrated, pointsAwarded: pts });
});

router.patch('/:id', authenticate, (req, res) => {
  const signal = db.data.signals.find((s) => s.id === req.params.id);
  if (!signal) return res.status(404).json({ message: 'Signal not found' });
  if (signal.authorId !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'You can only edit your own signals' });
  }
  const { title, body, ctaLabel } = req.body || {};
  const moderation = moderateContent({ title, body, mediaNames: [ctaLabel] });
  if (!moderation.safe) return res.status(422).json({ message: moderation.reason });
  if (title) signal.title = String(title).trim();
  if (body) signal.body = String(body).trim();
  if (ctaLabel) signal.ctaLabel = String(ctaLabel).trim();
  db.save();
  return res.json({ signal: hydrateSignal(signal, req.user) });
});

router.post('/:id/extend', authenticate, (req, res) => {
  const signal = db.data.signals.find((s) => s.id === req.params.id);
  if (!signal) return res.status(404).json({ message: 'Signal not found' });
  if (signal.authorId !== req.user.id) return res.status(403).json({ message: 'Forbidden' });
  const extraHours = Math.min(12, Math.max(1, Number(req.body?.hours) || 3));
  const maxAllowed = signal.createdAt + 24 * 3600 * 1000;
  signal.expiresAt = Math.min(
    maxAllowed,
    Math.max(Date.now(), signal.expiresAt) + extraHours * 3600 * 1000,
  );
  db.save();
  return res.json({ signal: hydrateSignal(signal, req.user) });
});

router.delete('/:id', authenticate, (req, res) => {
  const idx = db.data.signals.findIndex((s) => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ message: 'Signal not found' });
  const sig = db.data.signals[idx];
  if (sig.authorId !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Forbidden' });
  }
  db.data.signals.splice(idx, 1);
  db.save();
  return res.json({ deleted: true });
});

router.post('/:id/like', authenticate, (req, res) => {
  const signal = db.data.signals.find((s) => s.id === req.params.id);
  if (!signal) return res.status(404).json({ message: 'Signal not found' });
  signal.likes = signal.likes || [];
  const idx = signal.likes.indexOf(req.user.id);
  if (idx >= 0) {
    signal.likes.splice(idx, 1);
    signal.likeCount = Math.max(0, signal.likeCount - 1);
  } else {
    signal.likes.push(req.user.id);
    signal.likeCount += 1;
  }
  db.save();
  return res.json({ isLiked: idx < 0, likeCount: signal.likeCount });
});

router.post('/:id/bookmark', authenticate, (req, res) => {
  const signal = db.data.signals.find((s) => s.id === req.params.id);
  if (!signal) return res.status(404).json({ message: 'Signal not found' });
  signal.bookmarks = signal.bookmarks || [];
  const idx = signal.bookmarks.indexOf(req.user.id);
  if (idx >= 0) signal.bookmarks.splice(idx, 1);
  else signal.bookmarks.push(req.user.id);
  db.save();
  return res.json({ isBookmarked: idx < 0 });
});

router.post('/:id/confirm', authenticate, (req, res) => {
  const signal = db.data.signals.find((s) => s.id === req.params.id);
  if (!signal) return res.status(404).json({ message: 'Signal not found' });
  signal.confirmations = signal.confirmations || [];
  const idx = signal.confirmations.indexOf(req.user.id);
  let pointsAwarded = 0;
  if (idx >= 0) {
    signal.confirmations.splice(idx, 1);
  } else {
    signal.confirmations.push(req.user.id);
    pointsAwarded = awardPoints(req.user, `Confirmed: ${signal.title.slice(0, 32)}`, 15);
  }
  db.save();
  return res.json({ isConfirmed: idx < 0, pointsAwarded, walletCredits: req.user.walletCredits });
});

router.post('/:id/poll-vote', authenticate, (req, res) => {
  const signal = db.data.signals.find((s) => s.id === req.params.id);
  if (!signal || !signal.poll) return res.status(404).json({ message: 'Poll not found' });
  const { optionId } = req.body || {};
  signal.poll.options.forEach((opt) => {
    opt.votes = (opt.votes || []).filter((uid) => uid !== req.user.id);
    if (opt.id === optionId) opt.votes.push(req.user.id);
  });
  db.save();
  return res.json({ poll: signal.poll });
});

router.post('/:id/comments', authenticate, (req, res) => {
  const signal = db.data.signals.find((s) => s.id === req.params.id);
  if (!signal) return res.status(404).json({ message: 'Signal not found' });
  const { text, parentId = null } = req.body || {};
  if (!text || !String(text).trim())
    return res.status(400).json({ message: 'Comment text required' });

  const mod = moderateContent({ body: text });
  if (!mod.safe) return res.status(422).json({ message: mod.reason });

  const comment = {
    id: `c-${Date.now()}`,
    authorId: req.user.id,
    text: String(text).trim(),
    parentId,
    createdAt: Date.now(),
  };
  signal.comments = signal.comments || [];
  signal.comments.push(comment);
  const pointsAwarded = awardPoints(req.user, 'Helpful Signal Reply', 10);
  db.save();

  return res.status(201).json({
    comment: {
      ...comment,
      authorName: req.user.name,
      authorUsername: req.user.username,
      authorAvatar: req.user.avatar,
    },
    pointsAwarded,
  });
});

router.post('/:id/report', authenticate, (req, res) => {
  const { reason = 'Misleading information', commentId = null } = req.body || {};
  const report = {
    id: `rep-${Date.now()}`,
    signalId: req.params.id,
    commentId,
    reporterId: req.user.id,
    reason,
    status: 'open',
    createdAt: Date.now(),
    actionedAt: null,
    decision: null,
  };
  db.data.reports.unshift(report);
  db.save();
  return res.status(201).json({ report });
});

router.get('/stories/all', optionalAuth, (req, res) => {
  const now = Date.now();
  const viewerId = req.user ? req.user.id : null;
  const stories = db.data.stories
    .filter((st) => visibleStory(st, req.user, now))
    .map((st) => {
      const author = db.data.users.find((u) => u.id === st.authorId);
      return {
        ...st,
        author: author ? sanitizeUser(author) : null,
        seen: viewerId ? (st.seenBy || []).includes(viewerId) : false,
      };
    });
  return res.json({ stories });
});

router.post('/stories/:id/seen', authenticate, (req, res) => {
  const st = db.data.stories.find((s) => s.id === req.params.id);
  if (!st) return res.status(404).json({ message: 'Story not found' });
  st.seenBy = st.seenBy || [];
  if (!st.seenBy.includes(req.user.id)) st.seenBy.push(req.user.id);
  db.save();
  return res.json({ seen: true });
});

router.post('/stories/:id/react', authenticate, (req, res) => {
  const st = db.data.stories.find((s) => s.id === req.params.id);
  if (!st) return res.status(404).json({ message: 'Story not found' });
  const { emoji = '🔥', replyText = '' } = req.body || {};
  st.reactions = st.reactions || [];
  st.reactions.push({ userId: req.user.id, emoji, createdAt: Date.now() });

  // Deliver story reaction/reply as a DM thread message (FR-STO-02)
  if (st.authorId !== req.user.id) {
    let thread = db.data.threads.find(
      (t) =>
        t.type === 'direct' &&
        t.participantIds.includes(req.user.id) &&
        t.participantIds.includes(st.authorId),
    );
    if (!thread) {
      thread = {
        id: `th-${Date.now()}`,
        type: 'direct',
        title: null,
        participantIds: [req.user.id, st.authorId],
        isRequest: false,
        unreadBy: {},
        messages: [],
      };
      db.data.threads.unshift(thread);
    }
    thread.messages.push({
      id: `m-${Date.now()}`,
      senderId: req.user.id,
      text: replyText ? `Replied to your story: ${replyText}` : `Reacted ${emoji} to your story`,
      mediaUrl: null,
      readBy: [req.user.id],
      createdAt: Date.now(),
    });
    thread.unreadBy = thread.unreadBy || {};
    thread.unreadBy[st.authorId] = (thread.unreadBy[st.authorId] || 0) + 1;
  }

  db.save();
  return res.json({ reacted: true });
});

module.exports = router;
