const { query } = require('../models/db');
const logger = require('../utils/logger');

/**
 * Log an audit event to the database
 */
const auditLog = async ({ userId, action, entityType, entityId, oldValues, newValues, ipAddress }) => {
  try {
    await query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, old_values, new_values, ip_address)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [userId, action, entityType, entityId,
       oldValues ? JSON.stringify(oldValues) : null,
       newValues ? JSON.stringify(newValues) : null,
       ipAddress]
    );
  } catch (err) {
    logger.error('Audit log write failed:', err);
    // Non-blocking — don't fail the request
  }
};

/**
 * Express middleware factory for route-level audit logging
 */
const auditMiddleware = (action, entityType) => async (req, res, next) => {
  const originalJson = res.json.bind(res);
  res.json = function (data) {
    if (res.statusCode < 400) {
      auditLog({
        userId: req.user?.id,
        action,
        entityType,
        entityId: req.params?.id || data?.id || data?.data?.id,
        newValues: req.body,
        ipAddress: req.ip,
      });
    }
    return originalJson(data);
  };
  next();
};

module.exports = { auditLog, auditMiddleware };
