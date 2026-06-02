'use strict';
const express = require('express');
const { body } = require('express-validator');
const userController = require('../controllers/userController');
const uploadController = require('../controllers/uploadController');
const { authenticate } = require('../middlewares/auth');
const { avatarUpload } = require('../middlewares/upload');
const validate = require('../middlewares/validate');

const router = express.Router();

// PUT /api/users/profile
router.put(
  '/profile',
  authenticate,
  [
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
    body('phone_number').optional().trim(),
    body('passport_number').optional().trim(),
    body('nationality').optional().trim(),
    body('date_of_birth').optional().isISO8601().withMessage('Invalid date format'),
    body('preferred_language').optional().isIn(['en', 'fr', 'ar']).withMessage('Invalid language'),
  ],
  validate,
  userController.updateProfile
);

// PUT /api/users/password
router.put(
  '/password',
  authenticate,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters'),
  ],
  validate,
  userController.changePassword
);

// POST /api/users/me/avatar — upload or replace profile picture
router.post(
  '/me/avatar',
  authenticate,
  avatarUpload.single('avatar'),
  uploadController.uploadAvatar
);

// DELETE /api/users/me/avatar — remove profile picture
router.delete('/me/avatar', authenticate, uploadController.deleteAvatar);

module.exports = router;
