'use strict';
const express = require('express');
const { param } = require('express-validator');
const Reservation = require('../models/Reservation');
const User = require('../models/User');
const { authenticate, requireRole } = require('../middlewares/auth');
const { auditAction } = require('../middlewares/auditLog');
const { NotFoundError, BadRequestError } = require('../utils/errors');
const { sendStatusUpdate } = require('../services/emailService');
const validate = require('../middlewares/validate');

const router = express.Router();
router.use(authenticate, requireRole('admin', 'staff'));

/**
 * Fire a status-update email to the reservation owner. Best-effort: failures
 * are logged but never rolled back into the HTTP response, because the
 * database state change has already been committed by the time we get here.
 */
async function notifyStatusChange(reservation, newStatus) {
  try {
    const user = await User.findById(reservation.user_id);
    if (!user) {
 console.warn(`[Email] No user found for reservation ${reservation.id} — cannot send ${newStatus} notice`);
      return;
    }
    if (!user.email) {
 console.warn(`[Email] User ${user.id} has no email — cannot send ${newStatus} notice for reservation ${reservation.id}`);
      return;
    }
 console.log(`[Email] Dispatching status=${newStatus} for reservation ${reservation.id} → ${user.email}`);
    await sendStatusUpdate(reservation, user, newStatus);
  } catch (err) {
 console.error(`[Email] sendStatusUpdate failed for reservation ${reservation.id} → ${newStatus}:`, err.message);
  }
}

// List reservations for counter staff
router.get('/reservations', async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = Math.min(parseInt(req.query.limit, 10) || 20, 50);
    const status = req.query.status || null;
    const result = await Reservation.findAll({ status, page, limit, adminView: true });
    res.json({ success: true, ...result });
  } catch (err) { next(err); }
});

// QR scan lookup
router.get('/reservations/qr/:token', async (req, res, next) => {
  try {
    const reservation = await Reservation.findByQrToken(req.params.token);
    if (!reservation) throw new NotFoundError('Reservation not found for this QR code.', 'QR_NOT_FOUND');
    res.json({ success: true, reservation });
  } catch (err) { next(err); }
});

// Mark as packed
router.patch('/reservations/:id/pack',
  [param('id').isInt({ min: 1 })], validate,
  auditAction('mark_packed', 'reservation'),
  async (req, res, next) => {
    try {
      const reservation = await Reservation.findById(req.params.id);
      if (!reservation) throw new NotFoundError('Reservation not found.', 'RESERVATION_NOT_FOUND');
      if (reservation.status !== 'confirmed') throw new BadRequestError('Can only pack a confirmed reservation.', 'INVALID_STATUS_TRANSITION');
      const updated = await Reservation.updateStatus(req.params.id, 'packed', { staffId: req.userId });
      await notifyStatusChange(updated, 'packed');
      res.json({ success: true, reservation: updated });
    } catch (err) { next(err); }
  }
);

// Mark as ready
router.patch('/reservations/:id/ready',
  [param('id').isInt({ min: 1 })], validate,
  auditAction('mark_ready', 'reservation'),
  async (req, res, next) => {
    try {
      const reservation = await Reservation.findById(req.params.id);
      if (!reservation) throw new NotFoundError('Reservation not found.', 'RESERVATION_NOT_FOUND');
      if (reservation.status !== 'packed') throw new BadRequestError('Can only mark ready a packed reservation.', 'INVALID_STATUS_TRANSITION');
      const updated = await Reservation.updateStatus(req.params.id, 'ready', { staffId: req.userId });
      await notifyStatusChange(updated, 'ready');
      res.json({ success: true, reservation: updated });
    } catch (err) { next(err); }
  }
);

// Mark as collected
router.patch('/reservations/:id/collect',
  [param('id').isInt({ min: 1 })], validate,
  auditAction('mark_collected', 'reservation'),
  async (req, res, next) => {
    try {
      const reservation = await Reservation.findById(req.params.id);
      if (!reservation) throw new NotFoundError('Reservation not found.', 'RESERVATION_NOT_FOUND');
      if (reservation.status !== 'ready') throw new BadRequestError('Can only collect a ready reservation.', 'INVALID_STATUS_TRANSITION');
      const updated = await Reservation.updateStatus(req.params.id, 'collected', { staffId: req.userId });
      await notifyStatusChange(updated, 'collected');
      res.json({ success: true, reservation: updated });
    } catch (err) { next(err); }
  }
);

module.exports = router;
