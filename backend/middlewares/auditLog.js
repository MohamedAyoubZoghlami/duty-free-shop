'use strict';
const pool = require('../config/database');

/**
 * Middleware factory — logs admin/staff actions to audit_log after response.
 * Never blocks the request; errors are swallowed silently.
 */
const auditAction = (action, entityType) => async (req, _res, next) => {
  const entityId = req.params?.id ? parseInt(req.params.id, 10) : null;
  const userId = req.user?.id || null;
  const ipAddress = req.ip || req.connection?.remoteAddress || null;
  const userAgent = req.headers?.['user-agent'] || null;

  _res.on('finish', async () => {
    if (_res.statusCode >= 200 && _res.statusCode < 300) {
      try {
        await pool.execute(
          `INSERT INTO audit_log (user_id, action, entity_type, entity_id, ip_address, user_agent)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [userId, action, entityType, entityId, ipAddress, userAgent]
        );
      } catch (err) {
 console.error('[AuditLog] Failed to write entry:', err.message);
      }
    }
  });

  next();
};

module.exports = { auditAction };
