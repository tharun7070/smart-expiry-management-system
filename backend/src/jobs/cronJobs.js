/**
 * Cron Jobs - Smart Notification Engine
 * Runs scheduled checks for expiry dates and sends multi-channel alerts
 */

const cron = require('node-cron');
const { query } = require('../config/database');
const logger = require('../config/logger');

/**
 * Check for expiring items and create notifications
 */
const checkExpiryNotifications = async (io) => {
    try {
        const today = new Date().toISOString().split('T')[0];

        // Find items for each notification window
        const windows = [
            { days: 0, type: 'EXPIRED', severity: 'expired', label: '🚨 EXPIRED' },
            { days: 1, type: 'EXPIRY_1DAY', severity: 'critical', label: '⛔ Expiring Tomorrow' },
            { days: 3, type: 'EXPIRY_3DAYS', severity: 'critical', label: '⚠️ Expiring in 3 Days' },
            { days: 7, type: 'EXPIRY_7DAYS', severity: 'warning', label: '📢 Expiring This Week' }
        ];

        for (const window of windows) {
            let dateFilter;
            if (window.days === 0) {
                dateFilter = `expiry_date < '${today}'`;
            } else {
                const targetDate = new Date();
                targetDate.setDate(targetDate.getDate() + window.days);
                const targetStr = targetDate.toISOString().split('T')[0];
                if (window.days === 1) {
                    dateFilter = `expiry_date = '${targetStr}'`;
                } else {
                    dateFilter = `expiry_date BETWEEN '${today}' AND '${targetStr}'`;
                }
            }

            const result = await query(`
        SELECT ib.id as batch_id, ib.store_id, ib.batch_number, ib.expiry_date, ib.quantity,
               ib.expiry_date - CURRENT_DATE as days_to_expiry,
               p.name as product_name,
               s.name as store_name
        FROM inventory_batches ib
        JOIN products p ON ib.product_id = p.id
        JOIN stores s ON ib.store_id = s.id
        WHERE ib.status = 'active' AND ${dateFilter}
        AND NOT EXISTS (
          SELECT 1 FROM notifications n 
          WHERE n.batch_id = ib.id AND n.type = $1
          AND n.created_at > NOW() - INTERVAL '23 hours'
        )
      `, [window.type]);

            for (const item of result.rows) {
                // Create in-app notification
                await query(`
          INSERT INTO notifications (store_id, batch_id, type, title, message, severity)
          VALUES ($1, $2, $3, $4, $5, $6)
        `, [
                    item.store_id,
                    item.batch_id,
                    window.type,
                    `${window.label}: ${item.product_name}`,
                    `Batch ${item.batch_number || 'N/A'} has ${item.quantity} units ${window.days === 0 ? 'EXPIRED' : `expiring in ${item.days_to_expiry} day(s)`
                    }. Take immediate action.`,
                    window.severity
                ]);

                // Emit real-time notification via Socket.IO
                if (io) {
                    io.to(`store-${item.store_id}`).emit('notification', {
                        type: window.type,
                        severity: window.severity,
                        product: item.product_name,
                        batch: item.batch_number,
                        quantity: item.quantity,
                        days: item.days_to_expiry
                    });
                }

                // Auto-generate discount suggestions for near-expiry items
                if (window.days > 0 && window.days <= 7) {
                    const discount = window.days <= 1 ? 35 : window.days <= 3 ? 25 : 15;
                    await query(`
            INSERT INTO discount_suggestions (batch_id, store_id, suggested_discount, reason, days_to_expiry, ai_confidence)
            SELECT $1, $2, $3, $4, $5, $6
            WHERE NOT EXISTS (
              SELECT 1 FROM discount_suggestions WHERE batch_id = $1 AND status = 'pending'
            )
          `, [item.batch_id, item.store_id, discount,
                    `AI-generated: Item expiring in ${item.days_to_expiry} day(s). Apply ${discount}% discount to boost sales.`,
                    item.days_to_expiry, Math.round((0.95 - item.days_to_expiry * 0.05) * 100) / 100]);
                }
            }

            if (result.rows.length > 0) {
                logger.info(`[CRON] ${window.type}: ${result.rows.length} notifications created`);
            }
        }
    } catch (error) {
        logger.error('[CRON] Expiry check failed:', error);
    }
};

/**
 * Auto-mark expired batches
 */
const markExpiredBatches = async () => {
    try {
        const result = await query(`
      UPDATE inventory_batches 
      SET status = 'expired'
      WHERE status = 'active' AND expiry_date < CURRENT_DATE
      RETURNING id, batch_number
    `);
        if (result.rowCount > 0) {
            logger.info(`[CRON] Auto-marked ${result.rowCount} batches as expired`);
        }
    } catch (error) {
        logger.error('[CRON] Auto-expire failed:', error);
    }
};

/**
 * Cleanup old refresh tokens
 */
const cleanupTokens = async () => {
    try {
        const result = await query('DELETE FROM refresh_tokens WHERE expires_at < NOW()');
        if (result.rowCount > 0) {
            logger.info(`[CRON] Cleaned up ${result.rowCount} expired refresh tokens`);
        }
    } catch (error) {
        logger.error('[CRON] Token cleanup failed:', error);
    }
};

/**
 * Initialize all cron jobs
 */
const initCronJobs = (io) => {
    // Check expiry notifications every hour
    cron.schedule('0 * * * *', () => {
        logger.info('[CRON] Running hourly expiry check...');
        checkExpiryNotifications(io);
    });

    // Mark expired batches at midnight
    cron.schedule('0 0 * * *', () => {
        logger.info('[CRON] Running midnight expiry batch update...');
        markExpiredBatches();
    });

    // Cleanup tokens daily at 3am
    cron.schedule('0 3 * * *', () => {
        logger.info('[CRON] Running token cleanup...');
        cleanupTokens();
    });

    // Run immediately on startup for dev
    if (process.env.NODE_ENV === 'development') {
        setTimeout(() => {
            checkExpiryNotifications(io);
            markExpiredBatches();
        }, 3000);
    }

    logger.info('[CRON] All jobs scheduled: hourly expiry check, midnight expire, 3am cleanup');
};

module.exports = { initCronJobs, checkExpiryNotifications };
