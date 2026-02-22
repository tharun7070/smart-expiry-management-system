const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

router.use(authenticate);

// Get store info
router.get('/my-store', asyncHandler(async (req, res) => {
    const result = await query('SELECT * FROM stores WHERE id = $1', [req.user.storeId]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Store not found' });
    res.json({ success: true, data: result.rows[0] });
}));

// Update store settings (admin only)
router.put('/my-store', authorize('admin'), asyncHandler(async (req, res) => {
    const { name, address, city, phone, email, settings } = req.body;
    const result = await query(
        `UPDATE stores SET name = COALESCE($1, name), address = COALESCE($2, address),
     city = COALESCE($3, city), phone = COALESCE($4, phone), email = COALESCE($5, email),
     settings = COALESCE($6, settings), updated_at = NOW()
     WHERE id = $7 RETURNING *`,
        [name, address, city, phone, email, settings ? JSON.stringify(settings) : null, req.user.storeId]
    );
    res.json({ success: true, data: result.rows[0] });
}));

// Get shelf locations
router.get('/shelf-locations', asyncHandler(async (req, res) => {
    const result = await query(
        'SELECT * FROM shelf_locations WHERE store_id = $1 ORDER BY aisle, rack, shelf',
        [req.user.storeId]
    );
    res.json({ success: true, data: result.rows });
}));

// Create shelf location  
router.post('/shelf-locations', authorize('admin', 'manager'), asyncHandler(async (req, res) => {
    const { aisle, rack, shelf, bin, description } = req.body;
    const result = await query(
        'INSERT INTO shelf_locations (store_id, aisle, rack, shelf, bin, description) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
        [req.user.storeId, aisle, rack, shelf, bin, description]
    );
    res.status(201).json({ success: true, data: result.rows[0] });
}));

module.exports = router;
