'use strict';
const {
  AppError, ValidationError, BadRequestError,
  AuthError, NotFoundError, ConflictError, RateLimitError,
  ServiceUnavailableError,
} = require('../utils/errors');

/**
 * 404 handler — last route, catches anything no route matched.
 * Express auto-passes to the error handler below by calling next(err).
 */
function notFoundHandler(req, _res, next) {
  next(new NotFoundError(`Route not found: ${req.method} ${req.originalUrl}`, 'ROUTE_NOT_FOUND'));
}

/**
 * Translate well-known third-party errors into our typed AppErrors so the
 * client always receives a consistent envelope. Anything we don't recognise
 * falls through as a generic 500.
 */
function normalize(err) {
  if (err instanceof AppError) return err;

  // express.json — invalid JSON body
  if (err.type === 'entity.parse.failed' || err instanceof SyntaxError && 'body' in err) {
    return new BadRequestError('Invalid JSON body.', 'INVALID_JSON');
  }

  // express.json — body too large
  if (err.type === 'entity.too.large') {
    return new BadRequestError('Request body is too large.', 'PAYLOAD_TOO_LARGE');
  }

  // express-rate-limit
  if (err.statusCode === 429 || err.name === 'RateLimitError') {
    return new RateLimitError(err.message);
  }

  // jsonwebtoken
  if (err.name === 'TokenExpiredError') {
    return new AuthError('Session expired. Please log in again.', 'TOKEN_EXPIRED');
  }
  if (err.name === 'JsonWebTokenError') {
    return new AuthError('Invalid authentication token.', 'INVALID_TOKEN');
  }

  // multer (file uploads)
  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE')        return new BadRequestError('File is too large.', 'FILE_TOO_LARGE');
    if (err.code === 'LIMIT_UNEXPECTED_FILE')  return new BadRequestError('Unexpected file field.', 'UNEXPECTED_FILE');
    if (err.code === 'LIMIT_FILE_COUNT')       return new BadRequestError('Too many files uploaded.', 'TOO_MANY_FILES');
    return new BadRequestError(err.message || 'File upload failed.', 'UPLOAD_ERROR');
  }

  // mysql2
  if (err.code && typeof err.code === 'string' && err.code.startsWith('ER_')) {
    switch (err.code) {
      case 'ER_DUP_ENTRY':
        return new ConflictError('That value is already in use.', 'DUPLICATE_ENTRY');
      case 'ER_NO_REFERENCED_ROW':
      case 'ER_NO_REFERENCED_ROW_2':
        return new BadRequestError('Referenced record does not exist.', 'FOREIGN_KEY_INVALID');
      case 'ER_ROW_IS_REFERENCED':
      case 'ER_ROW_IS_REFERENCED_2':
        return new ConflictError('Cannot delete: this record is referenced elsewhere.', 'FOREIGN_KEY_REFERENCED');
      case 'ER_DATA_TOO_LONG':
        return new BadRequestError('One of the fields is too long.', 'DATA_TOO_LONG');
      case 'ER_BAD_NULL_ERROR':
        return new BadRequestError('Required field missing.', 'NULL_NOT_ALLOWED');
      case 'ER_ACCESS_DENIED_ERROR':
      case 'ER_DBACCESS_DENIED_ERROR':
        return new ServiceUnavailableError('Database access denied.', 'DB_ACCESS_DENIED');
      case 'ER_BAD_DB_ERROR':
        return new ServiceUnavailableError('Database not found.', 'DB_NOT_FOUND');
      default:
        // Other MySQL errors → mask as 500 (unknown DB problem)
        return new AppError('Database error.', 500, { code: err.code });
    }
  }

  // Network — can't reach DB / external service
  if (err.code === 'ECONNREFUSED' || err.code === 'ETIMEDOUT' || err.code === 'ENOTFOUND') {
    return new ServiceUnavailableError('Cannot reach a required service.', err.code);
  }

  // Fallback: unknown error
  const wrapped = new AppError(err.message || 'Internal Server Error', err.statusCode || 500);
  // Preserve original error code for logs (e.g. EAI_AGAIN, EAGAIN…)
  if (err.code) wrapped.code = err.code;
  return wrapped;
}

/**
 * Global error handler — last middleware mounted on the app.
 * MUST keep the (err, req, res, next) 4-arg signature for Express to detect it.
 */
function errorHandler(err, req, res, _next) {
  const isProd = process.env.NODE_ENV === 'production';
  const e = normalize(err);
  const status = e.statusCode || 500;

  // Structured log — request id makes it trivial to grep when a user reports an error.
  // We log the ORIGINAL error so the stack trace points at the real source, not our wrapper.
  const requestId = req.id || '-';
  const userId = req.userId || req.user?.id || '-';
  const logLine = `[err] id=${requestId} user=${userId} ${req.method} ${req.originalUrl} → ${status} ${e.code || e.name}`;
  if (status >= 500) {
 console.error(logLine);
 console.error(err.stack || err);
  } else {
 console.warn(`${logLine} message="${e.message}"`);
  }

  // Build the response envelope.
  const body = {
    success: false,
    error: e.expose ? e.message : 'Internal Server Error',
    requestId,
  };
  if (e.code)    body.code    = e.code;
  if (e.details) body.details = e.details;

  // Legacy: a few controllers attach `missing` directly on the error (profile gate).
  // Keep surfacing it so the existing frontend code keeps working.
  if (Array.isArray(err.missing)) body.missing = err.missing;

  // Stack only in dev, and only for unexpected errors.
  if (!isProd && status >= 500 && err.stack) {
    body.stack = err.stack.split('\n').slice(0, 10);
  }

  res.status(status).json(body);
}

module.exports = { errorHandler, notFoundHandler };
