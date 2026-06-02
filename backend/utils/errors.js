'use strict';

/**
 * Typed application errors.
 *
 * All errors thrown from controllers/services should be (or extend) AppError —
 * the global error handler relies on `statusCode`, `code` and `details` being
 * present to build a consistent JSON envelope. Subclasses just bake in the
 * right status + a default machine-readable code so call sites read naturally:
 *
 *   throw new NotFoundError('Reservation not found.');
 *   throw new ConflictError('Email already registered.', 'EMAIL_TAKEN');
 *   throw new ValidationError('Bad payload', [{ field: 'email', message: '…' }]);
 */
class AppError extends Error {
  /**
   * @param {string}  message    Human-readable message (sent to the client).
   * @param {number}  statusCode HTTP status code.
   * @param {object} [options]
   * @param {string}  [options.code]    Machine-readable code (e.g. EMAIL_NOT_VERIFIED).
   * @param {any}     [options.details] Extra structured payload (validation errors, missing fields…).
   */
  constructor(message, statusCode = 500, { code, details } = {}) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    if (code)    this.code = code;
    if (details) this.details = details;
    // Errors that intentionally surface their message to the client.
    // 4xx = exposed, 5xx = internal (we mask the real message in prod).
    this.expose = statusCode < 500;
    Error.captureStackTrace?.(this, this.constructor);
  }
}

class ValidationError extends AppError {
  constructor(message = 'Validation failed.', details, code = 'VALIDATION_ERROR') {
    super(message, 400, { code, details });
  }
}

class BadRequestError extends AppError {
  constructor(message = 'Bad request.', code = 'BAD_REQUEST') {
    super(message, 400, { code });
  }
}

class AuthError extends AppError {
  constructor(message = 'Authentication required.', code = 'UNAUTHORIZED') {
    super(message, 401, { code });
  }
}

class ForbiddenError extends AppError {
  constructor(message = 'Access denied.', code = 'FORBIDDEN') {
    super(message, 403, { code });
  }
}

class NotFoundError extends AppError {
  constructor(message = 'Resource not found.', code = 'NOT_FOUND') {
    super(message, 404, { code });
  }
}

class ConflictError extends AppError {
  constructor(message = 'Conflict.', code = 'CONFLICT') {
    super(message, 409, { code });
  }
}

class RateLimitError extends AppError {
  constructor(message = 'Too many requests.', code = 'RATE_LIMITED') {
    super(message, 429, { code });
  }
}

/** Upstream service (OACA, SMTP, payment provider…) failed or is unreachable. */
class ExternalServiceError extends AppError {
  constructor(message = 'Upstream service unavailable.', code = 'EXTERNAL_SERVICE_ERROR') {
    super(message, 502, { code });
  }
}

/** Wraps DB connection failures, ECONNREFUSED, etc. */
class ServiceUnavailableError extends AppError {
  constructor(message = 'Service temporarily unavailable.', code = 'SERVICE_UNAVAILABLE') {
    super(message, 503, { code });
  }
}

module.exports = {
  AppError,
  ValidationError,
  BadRequestError,
  AuthError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  RateLimitError,
  ExternalServiceError,
  ServiceUnavailableError,
};
