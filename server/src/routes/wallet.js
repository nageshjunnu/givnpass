const express = require('express');
const crypto = require('crypto');
const db = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticate, (req, res) => {
  return res.json({
    credits: req.user.walletCredits || 0,
    dailyPointsEarned: req.user.dailyPointsEarned || 0,
    claimedPerks: req.user.claimedPerks || [],
    activity: req.user.walletActivity || [],
    perks: db.data.perks,
  });
});

router.post('/claim', authenticate, (req, res) => {
  const { perkId } = req.body || {};
  const perk = db.data.perks.find((p) => p.id === perkId);
  if (!perk) return res.status(404).json({ message: 'Perk not found' });

  req.user.claimedPerks = req.user.claimedPerks || [];
  if (req.user.claimedPerks.some((c) => c.perkId === perkId)) {
    return res.status(409).json({ message: 'Perk already claimed' });
  }
  if ((req.user.walletCredits || 0) < perk.cost) {
    return res.status(400).json({ message: 'Not enough GivNpass Credits yet' });
  }

  req.user.walletCredits -= perk.cost;
  const voucherCode = `${perk.codePrefix}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const claimed = {
    perkId: perk.id,
    title: perk.title,
    partner: perk.partner,
    voucherCode,
    claimedAt: Date.now(),
  };
  req.user.claimedPerks.unshift(claimed);
  req.user.walletActivity = req.user.walletActivity || [];
  req.user.walletActivity.unshift({
    id: `wa-${Date.now()}`,
    label: `Redeemed: ${perk.title}`,
    delta: -perk.cost,
    createdAt: Date.now(),
  });
  db.save();

  return res.json({
    claimed,
    credits: req.user.walletCredits,
    activity: req.user.walletActivity,
  });
});

module.exports = router;
