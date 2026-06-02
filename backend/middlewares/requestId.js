'use strict';
const crypto = require('crypto');

/**
 * Attach a short request ID to every request so logs and error responses can
 * be correlated. ID is also echoed back in the `X-Request-Id` response header.
 *
 * If the caller already sent `X-Request-Id` (e.g. proxy, frontend retry) we
 * keep it — useful for end-to-end tracing.
 */
function requestId(req, res, next) {
  const incoming = req.headers['x-request-id'];
  req.id = (typeof incoming === 'string' && incoming.length <= 64)
    ? incoming
    : crypto.randomBytes(6).toString('hex');
  res.setHeader('X-Request-Id', req.id);
  next();
}

module.exports = requestId;
