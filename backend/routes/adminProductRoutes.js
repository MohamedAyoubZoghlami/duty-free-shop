'use strict';
const express = require('express');
const multer = require('multer');
const adminProductImportController = require('../controllers/adminProductImportController');
const { authenticate, requireAdmin } = require('../middlewares/auth');

const router = express.Router();

// Memory storage — file is available as req.file.buffer
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed.'));
    }
  },
});

// POST /api/admin/products/import — multipart CSV upload
router.post(
  '/import',
  authenticate,
  requireAdmin,
  upload.single('file'),
  adminProductImportController.importCsv
);

// GET /api/admin/products/export — download CSV of current catalog
router.get('/export', authenticate, requireAdmin, adminProductImportController.exportCsv);

// GET /api/admin/products/import-template — download blank CSV with headers + example rows
router.get('/import-template', authenticate, requireAdmin, adminProductImportController.downloadTemplate);

module.exports = router;
