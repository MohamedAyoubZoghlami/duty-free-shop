'use strict';
const express = require('express');
const { param, body } = require('express-validator');
const User = require('../models/User');
const Reservation = require('../models/Reservation');
const { authenticate, requireRole } = require('../middlewares/auth');
const { auditAction } = require('../middlewares/auditLog');
const { NotFoundError, BadRequestError } = require('../utils/errors');
const validate = require('../middlewares/validate');

const router = express.Router();
router.use(authenticate, requireRole('admin'));

// List all users (paginated + search)
router.get('/', async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
    const search = req.query.search || '';
    const banned = req.query.banned !== undefined ? req.query.banned === 'true' : null;
    const result = await User.findAll({ page, limit, search, banned });
    res.json({ success: true, ...result });
  } catch (err) { next(err); }
});

// Get user detail with recent reservations
router.get('/:id', [param('id').isInt({ min: 1 })], validate, async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) throw new NotFoundError('User not found.', 'USER_NOT_FOUND');
    const { reservations } = await Reservation.findAll({ userId: req.params.id, page: 1, limit: 10, adminView: true });
    res.json({ success: true, user, reservations });
  } catch (err) { next(err); }
});

// Ban / unban user
router.patch('/:id/ban',
  [param('id').isInt({ min: 1 }), body('banned').isBoolean().withMessage('banned must be boolean')],
  validate,
  auditAction('ban_user', 'user'),
  async (req, res, next) => {
    try {
      const { banned } = req.body;
      const user = await User.findById(req.params.id);
      if (!user) throw new NotFoundError('User not found.', 'USER_NOT_FOUND');
      if (user.role === 'admin') throw new BadRequestError('Cannot ban an admin account.', 'CANNOT_BAN_ADMIN');
      await User.setBanned(req.params.id, banned);
      const updated = await User.findById(req.params.id);
      res.json({ success: true, user: updated });
    } catch (err) { next(err); }
  }
);

module.exports = router;
