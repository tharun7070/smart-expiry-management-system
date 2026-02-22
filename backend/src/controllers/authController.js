/**
 * Authentication Controller
 * Handles user registration, login, token refresh, and profile management
 */

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { query } = require('../config/database');
const logger = require('../config/logger');

/**
 * Generate JWT tokens
 */
const generateTokens = (userId, role, storeId) => {
    const accessToken = jwt.sign(
        { userId, role, storeId },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
    );

    const refreshToken = jwt.sign(
        { userId },
        process.env.JWT_REFRESH_SECRET,
        { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
    );

    return { accessToken, refreshToken };
};

/**
 * POST /auth/login
 */
const login = async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
    }

    const result = await query(
        `SELECT u.*, s.name as store_name, s.code as store_code, s.currency, s.timezone
     FROM users u 
     LEFT JOIN stores s ON u.store_id = s.id
     WHERE u.email = $1 AND u.is_active = true`,
        [email.toLowerCase().trim()]
    );

    if (result.rows.length === 0) {
        return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = result.rows[0];
    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
        return res.status(401).json({ error: 'Invalid email or password' });
    }

    const { accessToken, refreshToken } = generateTokens(user.id, user.role, user.store_id);

    // Store refresh token
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);
    await query(
        'INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)',
        [user.id, refreshToken, expiresAt]
    );

    // Update last login
    await query('UPDATE users SET last_login = NOW() WHERE id = $1', [user.id]);

    const { password_hash, ...userWithoutPassword } = user;

    logger.info(`User logged in: ${user.email} (${user.role})`);

    res.json({
        success: true,
        data: {
            user: userWithoutPassword,
            accessToken,
            refreshToken
        }
    });
};

/**
 * POST /auth/refresh
 */
const refreshToken = async (req, res) => {
    const { refreshToken: token } = req.body;
    if (!token) return res.status(400).json({ error: 'Refresh token required' });

    try {
        const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);

        const stored = await query(
            'SELECT * FROM refresh_tokens WHERE token = $1 AND expires_at > NOW()',
            [token]
        );
        if (stored.rows.length === 0) {
            return res.status(401).json({ error: 'Invalid or expired refresh token' });
        }

        const userResult = await query(
            'SELECT * FROM users WHERE id = $1 AND is_active = true',
            [decoded.userId]
        );
        if (userResult.rows.length === 0) {
            return res.status(401).json({ error: 'User not found' });
        }

        const user = userResult.rows[0];
        const tokens = generateTokens(user.id, user.role, user.store_id);

        // Rotate refresh token
        await query('DELETE FROM refresh_tokens WHERE token = $1', [token]);
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7);
        await query(
            'INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)',
            [user.id, tokens.refreshToken, expiresAt]
        );

        res.json({ success: true, data: tokens });
    } catch (error) {
        res.status(401).json({ error: 'Invalid refresh token' });
    }
};

/**
 * POST /auth/logout
 */
const logout = async (req, res) => {
    const { refreshToken: token } = req.body;
    if (token) {
        await query('DELETE FROM refresh_tokens WHERE token = $1', [token]);
    }
    res.json({ success: true, message: 'Logged out successfully' });
};

/**
 * GET /auth/me
 */
const getProfile = async (req, res) => {
    const result = await query(
        `SELECT u.id, u.name, u.email, u.role, u.phone, u.language, u.avatar_url, 
            u.last_login, u.notification_preferences, u.created_at,
            s.name as store_name, s.code as store_code, s.currency, s.timezone
     FROM users u 
     LEFT JOIN stores s ON u.store_id = s.id
     WHERE u.id = $1`,
        [req.user.id]
    );
    res.json({ success: true, data: result.rows[0] });
};

/**
 * PUT /auth/me
 */
const updateProfile = async (req, res) => {
    const { name, phone, language, notification_preferences } = req.body;

    const result = await query(
        `UPDATE users SET name = COALESCE($1, name), phone = COALESCE($2, phone), 
     language = COALESCE($3, language), notification_preferences = COALESCE($4, notification_preferences),
     updated_at = NOW()
     WHERE id = $5 RETURNING id, name, email, role, phone, language, notification_preferences`,
        [name, phone, language, notification_preferences ? JSON.stringify(notification_preferences) : null, req.user.id]
    );

    res.json({ success: true, data: result.rows[0] });
};

/**
 * PUT /auth/change-password
 */
const changePassword = async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
        return res.status(400).json({ error: 'Current and new password required' });
    }

    if (newPassword.length < 8) {
        return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    const result = await query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    const valid = await bcrypt.compare(currentPassword, result.rows[0].password_hash);
    if (!valid) {
        return res.status(401).json({ error: 'Current password is incorrect' });
    }

    const newHash = await bcrypt.hash(newPassword, 12);
    await query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [newHash, req.user.id]);

    // Invalidate all refresh tokens
    await query('DELETE FROM refresh_tokens WHERE user_id = $1', [req.user.id]);

    res.json({ success: true, message: 'Password changed successfully. Please login again.' });
};

module.exports = { login, refreshToken, logout, getProfile, updateProfile, changePassword };
