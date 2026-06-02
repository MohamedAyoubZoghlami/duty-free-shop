'use strict';
const express = require('express');
const { body, param } = require('express-validator');
const reservationController = require('../controllers/reservationController');
const { authenticate, requireRole } = require('../middlewares/auth');
const { reservationLimiter } = require('../middlewares/rateLimiter');
const { auditAction } = require('../middlewares/auditLog');
const validate = require('../middlewares/validate');

const router = express.Router();

// Allow token from ?token= query param (used for <img src> and window.open for QR/receipt)
function allowQueryToken(req, res, next) {
  if (!req.headers.authorization && req.query.token) {
    req.headers.authorization = `Bearer ${req.query.token}`;
  }
  next();
}

// QR and receipt routes accept token from ?token= query param (for <img> tags and window.open)
router.get('/:id/qr',
  allowQueryToken, authenticate,
  [param('id').isInt({ min: 1 })], validate,
  reservationController.getQrCode
);

router.get('/:id/receipt',
  allowQueryToken, authenticate,
  [param('id').isInt({ min: 1 })], validate,
  reservationController.getReceipt
);

// All other routes require the standard Bearer token
router.use(authenticate);

// QR scan route (staff/admin) — must be before /:id
router.get('/qr/:token', requireRole('admin', 'staff'), reservationController.getByQrToken);

router.post('/',
  reservationLimiter,
  [
    body('items').isArray({ min: 1 }).withMessage('At least one item required'),
    body('items.*.productId').isInt({ min: 1 }).withMessage('Valid product ID required'),
    body('items.*.quantity').optional().isInt({ min: 1, max: 99 }),
    body('notes').optional().trim().isLength({ max: 500 }).withMessage('Notes max 500 chars'),
    body('flightNumber').optional().trim().isLength({ max: 20 }),
    body('destination').optional().trim().isLength({ max: 100 }),
  ],
  validate,
  reservationController.create
);

router.get('/', reservationController.list);

router.get('/:id', [param('id').isInt({ min: 1 })], validate, reservationController.getById);

router.patch('/:id/status',
  requireRole('admin', 'staff'),
  auditAction('update_reservation_status', 'reservation'),
  [
    param('id').isInt({ min: 1 }),
    body('status').isIn(['pending', 'confirmed', 'packed', 'ready', 'collected', 'cancelled']).withMessage('Invalid status'),
  ],
  validate,
  reservationController.updateStatus
);

router.post('/:id/cancel',
  [param('id').isInt({ min: 1 })],
  validate,
  reservationController.cancelReservation
);

module.exports = router;
