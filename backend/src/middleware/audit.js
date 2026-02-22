/**
 * Audit Logging Middleware
 * Automatically logs significant actions to the audit_logs table
 */

const { query } = require('../config/database');
const logger = require('../config/logger');

const AUDITABLE_ACTIONS = {
    POST: 'CREATE',
    PUT: 'UPDATE',
    PATCH: 'UPDATE',
    DELETE: 'DELETE'
};

const auditLog = (entityType) => async (req, res, next) => {
    const originalJson = res.json.bind(res);

    res.json = async (data) => {
        // Only log successful mutations
        if (res.statusCode < 300 && AUDITABLE_ACTIONS[req.method] && req.user) {
            try {
                const entityId = data?.data?.id || req.params?.id || null;
                await query(
                    `INSERT INTO audit_logs (store_id, user_id, action, entity_type, entity_id, new_data, ip_address, user_agent)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
                    [
                        req.user.storeId,
                        req.user.id,
                        `${AUDITABLE_ACTIONS[req.method]}_${entityType.toUpperCase()}`,
                        entityType,
                        entityId,
                        JSON.stringify(req.body),
                        req.ip,
                        req.get('user-agent')
                    ]
                );
            } catch (err) {
                logger.error('Audit log error:', err);
            }
        }
        return originalJson(data);
    };

    next();
};

module.exports = { auditLog };
