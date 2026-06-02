'use strict';
const express = require('express');
const { authenticate } = require('../middlewares/auth');
const { verifyFlight } = require('../services/flightService');

const router = express.Router();

// Authenticated only — guests don't need flight verification (they can't book).
router.use(authenticate);

/**
 * GET /api/flights/verify?flightNumber=TU628&direction=departure&date=2026-05-16
 *
 * Looks the flight up in OACA's live schedule for Tunis-Carthage.
 * Returns:
 *   { success: true, status: 'verified',    match: {...} }
 *   { success: true, status: 'not_found' }
 *   { success: true, status: 'unavailable' }   ← OACA unreachable; UI may warn but still allow
 */
router.get('/verify', async (req, res, next) => {
  try {
    const { flightNumber, direction, date } = req.query;
    const result = await verifyFlight({ flightNumber, direction, date });
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
