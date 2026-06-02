'use strict';
const express = require('express');
const adminReportController = require('../controllers/adminReportController');
const { authenticate, requireAdmin } = require('../middlewares/auth');

const router = express.Router();

// GET /api/admin/reports/sales?from=&to=&format=csv
router.get('/sales', authenticate, requireAdmin, adminReportController.salesReport);

// GET /api/admin/reports/low-stock
router.get('/low-stock', authenticate, requireAdmin, adminReportController.lowStock);

module.exports = router;
