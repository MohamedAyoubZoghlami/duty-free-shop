'use strict';
require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');

const config = require('./config');
const requestId = require('./middlewares/requestId');
const { errorHandler, notFoundHandler } = require('./middlewares/errorHandler');
const { generalLimiter } = require('./middlewares/rateLimiter');
const { startCronJobs } = require('./services/cronService');
const { verifyTransport } = require('./services/emailService');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const productRoutes = require('./routes/productRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const reservationRoutes = require('./routes/reservationRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const staffRoutes = require('./routes/staffRoutes');
const adminUserRoutes = require('./routes/adminUserRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const adminProductRoutes = require('./routes/adminProductRoutes');
const adminReportRoutes = require('./routes/adminReportRoutes');
const adminReservationRoutes = require('./routes/adminReservationRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const flightRoutes = require('./routes/flightRoutes');
const contactRoutes = require('./routes/contactRoutes');

const app = express();

app.set('trust proxy', 1);

// Request ID for tracing — must be first so it covers everything downstream.
app.use(requestId);

// Security & compression
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(compression());

// Logging (dev only)
if (config.env !== 'production') {
  app.use(morgan('dev'));
}

// CORS
app.use(cors({
  origin: config.corsOrigin === '*' ? '*' : config.corsOrigin?.split(',').map((o) => o.trim()),
  credentials: true,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files (product images, avatars). Must be BEFORE the /api
// rate limiter so static asset fetches don't count against API quotas.
app.use(
  '/uploads',
  express.static(path.join(__dirname, 'uploads'), {
    maxAge: '7d',
    immutable: true,
    fallthrough: false,
  })
);

// Rate limiting on all API routes
app.use('/api', generalLimiter);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/admin/dashboard', dashboardRoutes);
app.use('/api/admin/users', adminUserRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/admin/products', adminProductRoutes);
app.use('/api/admin/reports', adminReportRoutes);
app.use('/api/admin/reservations', adminReservationRoutes);
app.use('/api/admin/uploads', uploadRoutes);
app.use('/api/flights', flightRoutes);
app.use('/api/contact', contactRoutes);

const db = require('./config/database');

app.get('/api/health', (_req, res) => {
  res.json({ success: true, message: 'Tunis-Carthage Duty Free API is running', airport: config.airport.name });
});

app.get('/api/health/db', async (_req, res) => {
  try {
    await db.execute('SELECT 1');
    res.json({ success: true, db: 'ok' });
  } catch {
    res.status(500).json({ success: false, error: 'Database unavailable' });
  }
});

// 404 — must be after every route. Hands off to the error handler.
app.use(notFoundHandler);

// Global error handler — MUST be the last middleware mounted.
app.use(errorHandler);

// Only start listening when executed directly (`node server.js`).
// When required from tests, only the configured `app` is exported — no port
// binding, no cron job side-effects.
if (require.main === module) {
  const PORT = config.port;
  app.listen(PORT, () => {
 console.log(`Tunis-Carthage Duty Free API running on port ${PORT} [${config.env}]`);
    startCronJobs();
    // Probe SMTP after boot — output makes auth/connectivity failures obvious.
    verifyTransport().catch(() => {});
  });
}

module.exports = app;
