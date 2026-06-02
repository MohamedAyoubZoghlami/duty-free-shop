'use strict';
const express = require('express');
const uploadController = require('../controllers/uploadController');
const { authenticate, requireAdmin } = require('../middlewares/auth');
const { productUpload } = require('../middlewares/upload');

const router = express.Router();

// POST /api/admin/uploads/product-image
router.post(
  '/product-image',
  authenticate,
  requireAdmin,
  productUpload.single('image'),
  uploadController.uploadProductImage
);

module.exports = router;
