const express = require('express');
const { body, param } = require('express-validator');
const categoryController = require('../controllers/categoryController');
const { authenticate, requireAdmin } = require('../middlewares/auth');
const validate = require('../middlewares/validate');

const router = express.Router();

router.get('/', categoryController.list);
router.get(
  '/:id',
  [param('id').isInt({ min: 1 })],
  validate,
  categoryController.getById
);

router.post(
  '/',
  authenticate,
  requireAdmin,
  [body('name').trim().notEmpty().withMessage('Name is required')],
  validate,
  categoryController.create
);

router.put(
  '/:id',
  authenticate,
  requireAdmin,
  [
    param('id').isInt({ min: 1 }),
    body('name').trim().notEmpty().withMessage('Name is required'),
  ],
  validate,
  categoryController.update
);

router.delete(
  '/:id',
  authenticate,
  requireAdmin,
  [param('id').isInt({ min: 1 })],
  validate,
  categoryController.remove
);

module.exports = router;
