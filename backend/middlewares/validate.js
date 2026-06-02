'use strict';
const { validationResult } = require('express-validator');
const { ValidationError } = require('../utils/errors');

/**
 * Runs express-validator's accumulated checks and throws a ValidationError
 * if any failed. The global error handler turns it into the standard envelope:
 *   { success: false, error: 'Validation failed', code: 'VALIDATION_ERROR',
 *     details: [{ field, message }, …], requestId }
 */
function validate(req, _res, next) {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();
  const details = errors.array().map((e) => ({ field: e.path, message: e.msg }));
  next(new ValidationError('Validation failed.', details));
}

module.exports = validate;
