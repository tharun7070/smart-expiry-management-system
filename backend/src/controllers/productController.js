/**
 * Products Controller
 * Product catalog management (separate from batches)
 */

const { query } = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');

const getProducts = asyncHandler(async (req, res) => {
    const { page = 1, limit = 20, search, category_id } = req.query;
    const storeId = req.user.storeId;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let where = ['p.store_id = $1', 'p.is_active = true'];
    let params = [storeId];
    let idx = 2;

    if (search) {
        where.push(`(p.name ILIKE $${idx} OR p.barcode ILIKE $${idx} OR p.brand ILIKE $${idx})`);
        params.push(`%${search}%`);
        idx++;
    }
    if (category_id) {
        where.push(`p.category_id = $${idx++}`);
        params.push(category_id);
    }

    const whereStr = where.join(' AND ');

    const [data, count] = await Promise.all([
        query(`
      SELECT p.*, c.name as category_name, c.color as category_color,
             COUNT(ib.id) as active_batches,
             SUM(CASE WHEN ib.status = 'active' THEN ib.quantity ELSE 0 END) as total_stock
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN inventory_batches ib ON ib.product_id = p.id AND ib.store_id = p.store_id
      WHERE ${whereStr}
      GROUP BY p.id, c.name, c.color
      ORDER BY p.name ASC
      LIMIT $${idx} OFFSET $${idx + 1}
    `, [...params, parseInt(limit), offset]),
        query(`SELECT COUNT(*) FROM products p WHERE ${whereStr}`, params)
    ]);

    res.json({
        success: true,
        data: data.rows,
        pagination: { page: parseInt(page), limit: parseInt(limit), total: parseInt(count.rows[0].count) }
    });
});

const getProduct = asyncHandler(async (req, res) => {
    const result = await query(
        `SELECT p.*, c.name as category_name,
     (SELECT json_agg(ib ORDER BY ib.expiry_date ASC) 
      FROM inventory_batches ib WHERE ib.product_id = p.id AND ib.store_id = $2 AND ib.status = 'active') as batches
     FROM products p
     LEFT JOIN categories c ON p.category_id = c.id
     WHERE p.id = $1 AND p.store_id = $2`,
        [req.params.id, req.user.storeId]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Product not found' });
    res.json({ success: true, data: result.rows[0] });
});

const createProduct = asyncHandler(async (req, res) => {
    const { name, barcode, sku, brand, category_id, unit, purchase_price, selling_price, mrp, description, tags } = req.body;
    if (!name) return res.status(400).json({ error: 'Product name is required' });

    const result = await query(
        `INSERT INTO products (store_id, name, barcode, sku, brand, category_id, unit, purchase_price, selling_price, mrp, description, tags)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING *`,
        [req.user.storeId, name, barcode, sku, brand, category_id, unit || 'piece', purchase_price, selling_price, mrp, description, tags]
    );
    res.status(201).json({ success: true, data: result.rows[0] });
});

const updateProduct = asyncHandler(async (req, res) => {
    const { name, barcode, brand, category_id, unit, purchase_price, selling_price, mrp, description, is_active } = req.body;
    const result = await query(
        `UPDATE products SET 
     name = COALESCE($1, name), barcode = COALESCE($2, barcode), brand = COALESCE($3, brand),
     category_id = COALESCE($4, category_id), unit = COALESCE($5, unit), 
     purchase_price = COALESCE($6, purchase_price), selling_price = COALESCE($7, selling_price),
     mrp = COALESCE($8, mrp), description = COALESCE($9, description),
     is_active = COALESCE($10, is_active), updated_at = NOW()
     WHERE id = $11 AND store_id = $12 RETURNING *`,
        [name, barcode, brand, category_id, unit, purchase_price, selling_price, mrp, description, is_active, req.params.id, req.user.storeId]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Product not found' });
    res.json({ success: true, data: result.rows[0] });
});

const deleteProduct = asyncHandler(async (req, res) => {
    await query('UPDATE products SET is_active = false WHERE id = $1 AND store_id = $2', [req.params.id, req.user.storeId]);
    res.json({ success: true, message: 'Product deactivated' });
});

module.exports = { getProducts, getProduct, createProduct, updateProduct, deleteProduct };
