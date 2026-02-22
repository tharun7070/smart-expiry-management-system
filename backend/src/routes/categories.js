const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

router.use(authenticate);

router.get('/', asyncHandler(async (req, res) => {
    const result = await query(
        'SELECT * FROM categories WHERE store_id = $1 ORDER BY name',
        [req.user.storeId]
    );
    res.json({ success: true, data: result.rows });
}));

router.post('/', asyncHandler(async (req, res) => {
    const { name, description, color, icon } = req.body;
    if (!name) return res.status(400).json({ error: 'Category name required' });
    const result = await query(
        'INSERT INTO categories (store_id, name, description, color, icon) VALUES ($1, $2, $3, $4, $5) RETURNING *',
        [req.user.storeId, name, description, color || '#6366f1', icon || 'box']
    );
    res.status(201).json({ success: true, data: result.rows[0] });
}));

router.put('/:id', asyncHandler(async (req, res) => {
    const { name, description, color, icon } = req.body;
    const result = await query(
        `UPDATE categories SET name = COALESCE($1, name), description = COALESCE($2, description),
     color = COALESCE($3, color), icon = COALESCE($4, icon) WHERE id = $5 AND store_id = $6 RETURNING *`,
        [name, description, color, icon, req.params.id, req.user.storeId]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Category not found' });
    res.json({ success: true, data: result.rows[0] });
}));

router.delete('/:id', asyncHandler(async (req, res) => {
    await query('DELETE FROM categories WHERE id = $1 AND store_id = $2', [req.params.id, req.user.storeId]);
    res.json({ success: true, message: 'Category deleted' });
}));

module.exports = router;
