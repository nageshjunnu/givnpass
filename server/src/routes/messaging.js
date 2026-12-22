const express = require('express');
const db = require('../db');
const { authenticate, sanitizeUser } = require('../middleware/auth');

const router = express.Router();

function hydrateThread(thread, viewerId) {
  const participants = thread.participantIds
    .map((id) => db.data.users.find((u) => u.id === id))
    .filter(Boolean)
    .map(sanitizeUser);
  const lastMessage = thread.messages[thread.messages.length - 1] || null;
  return {
    ...thread,
    participants,
    lastMessage,
    unreadCount: (thread.unreadBy && thread.unreadBy[viewerId]) || 0,
  };
}

router.get('/threads', authenticate, (req, res) => {
  const blocked = req.user.blockedIds || [];
  const list = db.data.threads
    .filter((t) => t.participantIds.includes(req.user.id))
    .filter((t) => !t.participantIds.some((pid) => pid !== req.user.id && blocked.includes(pid)))
    .map((t) => hydrateThread(t, req.user.id))
    .sort((a, b) => (b.lastMessage?.createdAt || 0) - (a.lastMessage?.createdAt || 0));

  return res.json({
    threads: list,
    activeNeighbors: db.data.users
      .filter((u) => u.id !== req.user.id && u.online && !blocked.includes(u.id))
      .map(sanitizeUser),
  });
});

router.post('/threads', authenticate, (req, res) => {
  const { participantIds = [], title = null, type = 'direct' } = req.body || {};
  const uniqueIds = Array.from(new Set([req.user.id, ...participantIds]));
  if (uniqueIds.length < 2) {
    return res.status(400).json({ message: 'Select at least one neighbor' });
  }

  if (type === 'direct' && uniqueIds.length === 2) {
    const existing = db.data.threads.find(
      (t) =>
        t.type === 'direct' &&
        t.participantIds.length === 2 &&
        uniqueIds.every((id) => t.participantIds.includes(id)),
    );
    if (existing) return res.json({ thread: hydrateThread(existing, req.user.id) });
  }

  const otherId = uniqueIds.find((id) => id !== req.user.id);
  const otherUser = db.data.users.find((u) => u.id === otherId);
  const isRequest =
    type === 'direct' &&
    otherUser &&
    otherUser.privateAccount &&
    !(otherUser.followers || []).includes(req.user.id);

  const thread = {
    id: `th-${Date.now()}`,
    type: uniqueIds.length > 2 ? 'group' : type,
    title: uniqueIds.length > 2 ? title || 'Hyderabad Neighbor Group' : null,
    participantIds: uniqueIds,
    isRequest: Boolean(isRequest),
    unreadBy: {},
    messages: [],
  };
  db.data.threads.unshift(thread);
  db.save();

  return res.status(201).json({ thread: hydrateThread(thread, req.user.id) });
});

router.get('/threads/:id/messages', authenticate, (req, res) => {
  const thread = db.data.threads.find((t) => t.id === req.params.id);
  if (!thread || !thread.participantIds.includes(req.user.id)) {
    return res.status(404).json({ message: 'Conversation not found' });
  }
  thread.unreadBy = thread.unreadBy || {};
  thread.unreadBy[req.user.id] = 0;
  thread.messages.forEach((m) => {
    m.readBy = m.readBy || [];
    if (!m.readBy.includes(req.user.id)) m.readBy.push(req.user.id);
  });
  db.save();
  return res.json({ thread: hydrateThread(thread, req.user.id) });
});

router.post('/threads/:id/messages', authenticate, (req, res) => {
  const thread = db.data.threads.find((t) => t.id === req.params.id);
  if (!thread || !thread.participantIds.includes(req.user.id)) {
    return res.status(404).json({ message: 'Conversation not found' });
  }
  const { text = '', mediaUrl = null } = req.body || {};
  if (!String(text).trim() && !mediaUrl) {
    return res.status(400).json({ message: 'Message cannot be empty' });
  }

  const msg = {
    id: `m-${Date.now()}`,
    senderId: req.user.id,
    text: String(text).trim(),
    mediaUrl,
    readBy: [req.user.id],
    createdAt: Date.now(),
  };
  thread.messages.push(msg);
  thread.unreadBy = thread.unreadBy || {};
  thread.participantIds.forEach((pid) => {
    if (pid !== req.user.id) {
      thread.unreadBy[pid] = (thread.unreadBy[pid] || 0) + 1;
    }
  });
  db.save();

  const io = req.app.get('io');
  if (io) {
    io.to(`thread:${thread.id}`).emit('message:new', { threadId: thread.id, message: msg });
    thread.participantIds.forEach((pid) => {
      if (pid !== req.user.id) {
        io.to(`user:${pid}`).emit('thread:updated', { threadId: thread.id, message: msg });
      }
    });
  }

  return res.status(201).json({ message: msg });
});

router.delete('/threads/:id/messages/:messageId', authenticate, (req, res) => {
  const thread = db.data.threads.find((t) => t.id === req.params.id);
  if (!thread || !thread.participantIds.includes(req.user.id)) {
    return res.status(404).json({ message: 'Conversation not found' });
  }
  const idx = thread.messages.findIndex((m) => m.id === req.params.messageId);
  if (idx === -1) {
    return res.status(404).json({ message: 'Message not found' });
  }
  const msg = thread.messages[idx];
  if (msg.senderId !== req.user.id) {
    return res.status(403).json({ message: 'You can only delete your own messages' });
  }
  thread.messages.splice(idx, 1);
  db.save();

  const io = req.app.get('io');
  if (io) {
    io.to(`thread:${thread.id}`).emit('message:deleted', {
      threadId: thread.id,
      messageId: req.params.messageId,
    });
  }

  return res.json({ deleted: true, messageId: req.params.messageId });
});

module.exports = router;
