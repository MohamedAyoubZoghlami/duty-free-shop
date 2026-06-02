const express = require('express');
const { body, param } = require('express-validator');
const productController = require('../controllers/productController');
const { authenticate, authenticateOptional, requireAdmin } = require('../middlewares/auth');
const validate = require('../middlewares/validate');

const router = express.Router();

// Public routes — named routes must come BEFORE /:id to avoid conflicts
router.get('/best-sellers', productController.bestSellers);
router.get('/new-arrivals', productController.newArrivals);
router.get('/search-suggest', productController.searchSuggest);

// Optional auth — anonymous and traveller calls see only active products,
// admin/staff calls also see the inactive ones (so the back-office page
// can still list and re-activate them).
router.get('/', authenticateOptional, productController.list);
router.get(
  '/:id',
  authenticateOptional,
  [param('id').isInt({ min: 1 })],
  validate,
  productController.getById
);

// Admin only
router.post(
  '/',
  authenticate,
  requireAdmin,
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('price').isFloat({ min: 0 }).withMessage('Valid price required'),
    body('category_id').isInt({ min: 1 }).withMessage('Valid category required'),
    body('stock').optional().isInt({ min: 0 }),
    body('description').optional().trim(),
    body('image').optional().trim(),
  ],
  validate,
  productController.create
);

router.put(
  '/:id',
  authenticate,
  requireAdmin,
  [
    param('id').isInt({ min: 1 }),
    body('name').optional().trim().notEmpty(),
    body('price').optional().isFloat({ min: 0 }),
    body('category_id').optional().isInt({ min: 1 }),
    body('stock').optional().isInt({ min: 0 }),
    body('description').optional().trim(),
    body('image').optional().trim(),
  ],
  validate,
  productController.update
);

router.delete(
  '/:id',
  authenticate,
  requireAdmin,
  [param('id').isInt({ min: 1 })],
  validate,
  productController.remove
);

module.exports = router;
