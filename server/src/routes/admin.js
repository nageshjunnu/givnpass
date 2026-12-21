const express = require('express');
const db = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.post('/grievances', authenticate, (req, res) => {
  const { subject, description } = req.body || {};
  if (!subject || !description) {
    return res.status(400).json({ message: 'Subject and description are required' });
  }
  const item = {
    id: `grv-${Date.now()}`,
    userId: req.user.id,
    subject: String(subject).trim(),
    description: String(description).trim(),
    status: 'received',
    officer: 'Grievance Officer (Hyderabad)',
    createdAt: Date.now(),
  };
  db.data.grievances.unshift(item);
  db.save();
  return res.status(201).json({ grievance: item });
});

router.get('/dashboard', authenticate, requireRole('admin', 'moderator'), (_req, res) => {
  const now = Date.now();
  const activeSignals = db.data.signals.filter((s) => s.expiresAt > now);
  const openReports = db.data.reports.filter((r) => r.status === 'open');
  return res.json({
    kpis: {
      totalUsers: db.data.users.length,
      onlineNeighbors: db.data.users.filter((u) => u.online).length,
      activeSignals: activeSignals.length,
      openReports: openReports.length,
      openGrievances: db.data.grievances.filter((g) => g.status === 'received').length,
      medianActionMinutes: 18,
    },
    reports: db.data.reports,
    grievances: db.data.grievances,
    localities: db.data.localities,
  });
});

router.post('/reports/:id/action', authenticate, requireRole('admin', 'moderator'), (req, res) => {
  const report = db.data.reports.find((r) => r.id === req.params.id);
  if (!report) return res.status(404).json({ message: 'Report not found' });
  const { decision = 'dismiss', warnAuthor = false } = req.body || {};
  report.status = 'actioned';
  report.decision = decision;
  report.actionedAt = Date.now();

  if (decision === 'takedown') {
    const sig = db.data.signals.find((s) => s.id === report.signalId);
    if (sig) {
      sig.moderationStatus = 'rejected';
      if (warnAuthor) {
        const author = db.data.users.find((u) => u.id === sig.authorId);
        if (author) {
          author.warnings = (author.warnings || 0) + 1;
          if (author.warnings >= 3) author.status = 'banned';
        }
      }
    }
  }
  db.save();
  return res.json({ report });
});

router.post('/localities', authenticate, requireRole('admin'), (req, res) => {
  const { name, lat, lng } = req.body || {};
  if (!name || typeof lat !== 'number' || typeof lng !== 'number') {
    return res.status(400).json({ message: 'Locality name, lat, and lng required' });
  }
  const loc = {
    id: name.toLowerCase().replace(/\s+/g, '-'),
    name: String(name).trim(),
    lat,
    lng,
    active: true,
  };
  db.data.localities.push(loc);
  db.save();
  return res.status(201).json({ locality: loc });
});

module.exports = router;
