const express = require('express');
const db = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticate, (req, res) => {
  const items = db.data.notifications
    .filter((n) => n.userId === req.user.id)
    .sort((a, b) => b.createdAt - a.createdAt);
  return res.json({
    items,
    unreadCount: items.filter((i) => !i.read).length,
    preferences: req.user.notificationPrefs,
  });
});

router.post('/read-all', authenticate, (req, res) => {
  db.data.notifications.forEach((n) => {
    if (n.userId === req.user.id) n.read = true;
  });
  db.save();
  return res.json({ unreadCount: 0 });
});

router.patch('/preferences', authenticate, (req, res) => {
  req.user.notificationPrefs = {
    ...(req.user.notificationPrefs || {}),
    ...(req.body || {}),
  };
  db.save();
  return res.json({ preferences: req.user.notificationPrefs });
});

module.exports = router;
