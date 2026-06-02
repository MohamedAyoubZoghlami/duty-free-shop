'use strict';
const express = require('express');
const { param, body } = require('express-validator');
const reviewController = require('../controllers/reviewController');
const { authenticate, requireRole } = require('../middlewares/auth');
const validate = require('../middlewares/validate');

const router = express.Router();

// GET /api/reviews/product/:productId — public
router.get(
  '/product/:productId',
  [param('productId').isInt({ min: 1 }).withMessage('Valid product ID required')],
  validate,
  reviewController.getForProduct
);

// POST /api/reviews/product/:productId — authenticated traveler
router.post(
  '/product/:productId',
  authenticate,
  [
    param('productId').isInt({ min: 1 }).withMessage('Valid product ID required'),
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
    body('comment').optional().trim().isLength({ max: 1000 }).withMessage('Comment too long'),
  ],
  validate,
  reviewController.create
);

// DELETE /api/reviews/:id — authenticated (own review or admin)
router.delete(
  '/:id',
  authenticate,
  [param('id').isInt({ min: 1 }).withMessage('Valid review ID required')],
  validate,
  reviewController.remove
);

module.exports = router;
