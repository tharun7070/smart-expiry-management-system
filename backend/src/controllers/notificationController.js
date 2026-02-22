/**
 * Notifications Controller
 */

const { query } = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');

const getNotifications = asyncHandler(async (req, res) => {
    const { page = 1, limit = 20, unread_only } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let where = ['n.store_id = $1'];
    if (req.user.role === 'staff') where.push(`(n.user_id = '${req.user.id}' OR n.user_id IS NULL)`);
    if (unread_only === 'true') where.push('n.is_read = false');

    const result = await query(`
    SELECT n.*, ib.batch_number, p.name as product_name
    FROM notifications n
    LEFT JOIN inventory_batches ib ON n.batch_id = ib.id
    LEFT JOIN products p ON ib.product_id = p.id
    WHERE ${where.join(' AND ')}
    ORDER BY n.created_at DESC
    LIMIT $2 OFFSET $3
  `, [req.user.storeId, parseInt(limit), offset]);

    const unreadCount = await query(
        'SELECT COUNT(*) FROM notifications WHERE store_id = $1 AND is_read = false',
        [req.user.storeId]
    );

    res.json({
        success: true,
        data: result.rows,
        unread_count: parseInt(unreadCount.rows[0].count)
    });
});

const markRead = asyncHandler(async (req, res) => {
    const { ids } = req.body; // Array of IDs or 'all'

    if (ids === 'all') {
        await query('UPDATE notifications SET is_read = true, read_at = NOW() WHERE store_id = $1', [req.user.storeId]);
    } else if (Array.isArray(ids)) {
        await query(
            'UPDATE notifications SET is_read = true, read_at = NOW() WHERE id = ANY($1) AND store_id = $2',
            [ids, req.user.storeId]
        );
    }

    res.json({ success: true, message: 'Notifications marked as read' });
});

const getDiscountSuggestions = asyncHandler(async (req, res) => {
    const result = await query(`
    SELECT ds.*, ib.batch_number, ib.expiry_date, ib.quantity,
           ib.expiry_date - CURRENT_DATE as days_to_expiry,
           p.name as product_name, p.selling_price, p.mrp,
           (p.selling_price * (1 - ds.suggested_discount / 100)) as discounted_price
    FROM discount_suggestions ds
    JOIN inventory_batches ib ON ds.batch_id = ib.id
    JOIN products p ON ib.product_id = p.id
    WHERE ds.store_id = $1 AND ds.status = 'pending'
    ORDER BY ib.expiry_date ASC
  `, [req.user.storeId]);

    res.json({ success: true, data: result.rows });
});

const applyDiscount = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { action } = req.body; // 'applied' or 'rejected'

    if (!['applied', 'rejected'].includes(action)) {
        return res.status(400).json({ error: 'action must be "applied" or "rejected"' });
    }

    const ds = await query(
        'SELECT * FROM discount_suggestions WHERE id = $1 AND store_id = $2',
        [id, req.user.storeId]
    );
    if (ds.rows.length === 0) return res.status(404).json({ error: 'Suggestion not found' });

    await query(
        'UPDATE discount_suggestions SET status = $1, applied_by = $2, updated_at = NOW() WHERE id = $3',
        [action, req.user.id, id]
    );

    if (action === 'applied') {
        await query(
            'UPDATE inventory_batches SET discount_percentage = $1 WHERE id = $2',
            [ds.rows[0].suggested_discount, ds.rows[0].batch_id]
        );
    }

    res.json({ success: true, message: `Discount suggestion ${action}` });
});

module.exports = { getNotifications, markRead, getDiscountSuggestions, applyDiscount };
