/**
 * Users Controller (Admin only)
 */

const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { query } = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');

const getUsers = asyncHandler(async (req, res) => {
    const result = await query(
        `SELECT id, name, email, role, phone, language, last_login, is_active, created_at
     FROM users WHERE store_id = $1 ORDER BY role, name`,
        [req.user.storeId]
    );
    res.json({ success: true, data: result.rows });
});

const createUser = asyncHandler(async (req, res) => {
    const { name, email, password, role = 'staff', phone } = req.body;
    if (!name || !email || !password) {
        return res.status(400).json({ error: 'name, email, and password are required' });
    }
    if (!['admin', 'manager', 'staff'].includes(role)) {
        return res.status(400).json({ error: 'Invalid role' });
    }

    const hash = await bcrypt.hash(password, 12);
    const result = await query(
        `INSERT INTO users (store_id, name, email, password_hash, role, phone) VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, name, email, role, phone, created_at`,
        [req.user.storeId, name, email.toLowerCase(), hash, role, phone]
    );
    res.status(201).json({ success: true, data: result.rows[0] });
});

const updateUser = asyncHandler(async (req, res) => {
    const { name, role, phone, is_active } = req.body;
    const result = await query(
        `UPDATE users SET name = COALESCE($1, name), role = COALESCE($2, role), 
     phone = COALESCE($3, phone), is_active = COALESCE($4, is_active), updated_at = NOW()
     WHERE id = $5 AND store_id = $6
     RETURNING id, name, email, role, phone, is_active`,
        [name, role, phone, is_active, req.params.id, req.user.storeId]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'User not found' });
    res.json({ success: true, data: result.rows[0] });
});

const getAuditLogs = asyncHandler(async (req, res) => {
    const { page = 1, limit = 50 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const result = await query(`
    SELECT al.*, u.name as user_name, u.email as user_email
    FROM audit_logs al
    LEFT JOIN users u ON al.user_id = u.id
    WHERE al.store_id = $1
    ORDER BY al.created_at DESC
    LIMIT $2 OFFSET $3
  `, [req.user.storeId, parseInt(limit), offset]);

    res.json({ success: true, data: result.rows });
});

module.exports = { getUsers, createUser, updateUser, getAuditLogs };
