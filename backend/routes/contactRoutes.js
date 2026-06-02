'use strict';
const express = require('express');
const { body } = require('express-validator');
const rateLimit = require('express-rate-limit');
const validate = require('../middlewares/validate');
const { sendContactMessage } = require('../services/emailService');
const { ExternalServiceError } = require('../utils/errors');

const router = express.Router();

// 5 submissions / hour / IP — enough for genuine users, blocks spam loops.
const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Too many contact submissions from this IP. Try again later.' },
});

router.post(
  '/',
  contactLimiter,
  [
    body('name').trim()
      .isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters.'),
    body('email').trim()
      .isEmail().withMessage('Valid email is required.')
      .normalizeEmail(),
    body('subject').trim()
      .isLength({ min: 3, max: 200 }).withMessage('Subject must be 3-200 characters.'),
    body('message').trim()
      .isLength({ min: 10, max: 5000 }).withMessage('Message must be 10-5000 characters.'),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { name, email, subject, message } = req.body;
      await sendContactMessage({ name, email, subject, message });
      res.status(202).json({ success: true, message: 'Message sent. Check your inbox for a confirmation.' });
    } catch (err) {
      next(new ExternalServiceError('Could not send your message. Please try again later.', 'EMAIL_DELIVERY_FAILED'));
    }
  }
);

module.exports = router;
