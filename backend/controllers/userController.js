'use strict';
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { NotFoundError, BadRequestError, ConflictError } = require('../utils/errors');

/**
 * PUT /api/users/profile
 * Update current user profile.
 *
 * Email is never editable here (own endpoint with verification flow).
 * Passport number is treated as a one-time identifier: once set, the user
 * can't change it themselves, and duplicates across accounts are rejected.
 */
async function updateProfile(req, res, next) {
  try {
    const { name, phone_number, passport_number, nationality, date_of_birth, preferred_language } = req.body;

    const current = await User.findById(req.userId);
    if (!current) throw new NotFoundError('User not found.', 'USER_NOT_FOUND');

    const fields = { name, phone_number, nationality, date_of_birth, preferred_language };

    // Passport: allow setting only if not previously set; reject duplicates.
    if (typeof passport_number !== 'undefined') {
      const incoming = passport_number ? String(passport_number).trim() : null;
      if (current.passport_number && incoming && incoming !== current.passport_number) {
        throw new BadRequestError('Passport number is locked. Contact support to change it.', 'PASSPORT_LOCKED');
      }
      if (!current.passport_number && incoming) {
        const taken = await User.passportTaken(incoming, req.userId);
        if (taken) throw new ConflictError('This passport number is already registered to another account.', 'PASSPORT_TAKEN');
        fields.passport_number = incoming;
      }
    }

    const user = await User.updateProfile(req.userId, fields);
    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/users/password
 * Change current user password (requires current password)
 */
async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;

    // Fetch full user row (including hashed password)
    const db = require('../config/database');
    const [[row]] = await db.execute('SELECT * FROM users WHERE id = ?', [req.userId]);
    if (!row) throw new NotFoundError('User not found.', 'USER_NOT_FOUND');

    const valid = await bcrypt.compare(currentPassword, row.password);
    if (!valid) throw new BadRequestError('Current password is incorrect.', 'WRONG_PASSWORD');

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await User.updatePassword(req.userId, passwordHash);

    res.json({ success: true, message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { updateProfile, changePassword };
