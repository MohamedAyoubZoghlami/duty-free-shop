'use strict';
const express = require('express');
const { body, param } = require('express-validator');
const reservationController = require('../controllers/reservationController');
const { authenticate, requireRole } = require('../middlewares/auth');
const validate = require('../middlewares/validate');

const router = express.Router();

router.use(authenticate, requireRole('admin', 'staff'));

// List all reservations (admin/staff view)
router.get('/', reservationController.adminList);

// Update status
router.patch('/:id/status',
  [
    param('id').isInt({ min: 1 }),
    body('status').isIn(['pending', 'confirmed', 'packed', 'ready', 'collected', 'cancelled']),
  ],
  validate,
  reservationController.updateStatus
);

module.exports = router;
