'use strict';
require('dotenv').config();

module.exports = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 5000,
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',

  db: {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    name: process.env.DB_NAME || 'duty_free_db',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
  },

  jwt: {
    secret: process.env.JWT_SECRET || (() => {
      if (process.env.NODE_ENV === 'production') throw new Error('FATAL: JWT_SECRET env var is not set.');
      return 'dev-secret-change-in-prod';
    })(),
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
    refreshSecret: process.env.JWT_REFRESH_SECRET || (() => {
      if (process.env.NODE_ENV === 'production') throw new Error('FATAL: JWT_REFRESH_SECRET env var is not set.');
      return 'dev-refresh-secret-change-in-prod';
    })(),
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  },

  email: {
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.EMAIL_PORT, 10) || 587,
    secure: process.env.EMAIL_SECURE === 'true',
    user: process.env.EMAIL_USER || '',
    pass: process.env.EMAIL_PASS || '',
    from: process.env.EMAIL_FROM || 'Tunis-Carthage Duty Free <noreply@dutyfree-tunis.com>',
  },

  airport: {
    name: process.env.AIRPORT_NAME || 'Tunis-Carthage International Airport',
    code: process.env.AIRPORT_CODE || 'TUN',
  },

  reservation: {
    minHoursBeforeFlight: parseInt(process.env.MIN_RESERVATION_HOURS_BEFORE_FLIGHT, 10) || 12,
    expiryHours: parseInt(process.env.RESERVATION_EXPIRY_HOURS, 10) || 48,
    maxAmount: parseFloat(process.env.MAX_RESERVATION_AMOUNT) || 5000,
    // Flight must depart within this many days from now.
    maxDaysAhead: parseInt(process.env.MAX_RESERVATION_DAYS_AHEAD, 10) || 10,
  },

  taxRate: parseFloat(process.env.TAX_RATE) || 0.19,
};
