'use strict';
const rateLimit = require('express-rate-limit');

const createLimiter = (windowMinutes, max, message) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({ success: false, message });
    },
  });

const isDev = process.env.NODE_ENV !== 'production';

const generalLimiter    = createLimiter(15, isDev ? 10000 : 100,  'Too many requests. Please try again later.');
const authLimiter       = createLimiter(15, isDev ? 10000 : 10,   'Too many login attempts. Please try again in 15 minutes.');
const reservationLimiter = createLimiter(15, isDev ? 10000 : 20,  'Too many reservation requests. Please slow down.');

module.exports = { generalLimiter, authLimiter, reservationLimiter };
