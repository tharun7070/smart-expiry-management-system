/**
 * Inventory Controller
 * Core CRUD operations for inventory batch management
 */

const { query, getClient } = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');
const logger = require('../config/logger');

/**
 * GET /inventory - List all batches with filters
 */
const getInventory = asyncHandler(async (req, res) => {
    const {
        page = 1,
        limit = 20,
        status,
        expiry_window, // 'expired', '1day', '3days', '7days', '30days', 'safe'
        category_id,
        search,
        sort_by = 'expiry_date',
        sort_order = 'ASC',
        shelf_location_id
    } = req.query;

    const storeId = req.user.storeId;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let whereClauses = ['ib.store_id = $1', 'ib.status != \'disposed\''];
    let params = [storeId];
    let paramIdx = 2;

    // Status filter
    if (status) {
        whereClauses.push(`ib.status = $${paramIdx++}`);
        params.push(status);
    }

    // Expiry window filter
    const today = new Date().toISOString().split('T')[0];
    if (expiry_window) {
        switch (expiry_window) {
            case 'expired':
                whereClauses.push(`ib.expiry_date < '${today}'`);
                break;
            case '1day':
                whereClauses.push(`ib.expiry_date BETWEEN '${today}' AND CURRENT_DATE + INTERVAL '1 day'`);
                break;
            case '3days':
                whereClauses.push(`ib.expiry_date BETWEEN '${today}' AND CURRENT_DATE + INTERVAL '3 days'`);
                break;
            case '7days':
                whereClauses.push(`ib.expiry_date BETWEEN '${today}' AND CURRENT_DATE + INTERVAL '7 days'`);
                break;
            case '30days':
                whereClauses.push(`ib.expiry_date BETWEEN '${today}' AND CURRENT_DATE + INTERVAL '30 days'`);
                break;
            case 'safe':
                whereClauses.push(`ib.expiry_date > CURRENT_DATE + INTERVAL '30 days'`);
                break;
        }
    }

    // Category filter
    if (category_id) {
        whereClauses.push(`p.category_id = $${paramIdx++}`);
        params.push(category_id);
    }

    // Shelf location filter
    if (shelf_location_id) {
        whereClauses.push(`ib.shelf_location_id = $${paramIdx++}`);
        params.push(shelf_location_id);
    }

    // Search filter
    if (search) {
        whereClauses.push(`(p.name ILIKE $${paramIdx} OR p.barcode ILIKE $${paramIdx} OR ib.batch_number ILIKE $${paramIdx} OR p.brand ILIKE $${paramIdx})`);
        params.push(`%${search}%`);
        paramIdx++;
    }

    const whereStr = whereClauses.join(' AND ');
    const validSortColumns = ['expiry_date', 'quantity', 'created_at', 'p.name'];
    const sortCol = validSortColumns.includes(sort_by) ? sort_by : 'expiry_date';
    const sortDir = sort_order.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

    // Main query
    const dataQuery = `
    SELECT 
      ib.*,
      p.name as product_name,
      p.barcode,
      p.brand,
      p.image_url,
      p.unit,
      p.mrp,
      c.name as category_name,
      c.color as category_color,
      c.icon as category_icon,
      sl.aisle, sl.rack, sl.shelf as shelf_name, sl.bin,
      u.name as added_by_name,
      CURRENT_DATE - ib.expiry_date as days_past_expiry,
      ib.expiry_date - CURRENT_DATE as days_to_expiry,
      -- Risk score: higher = more urgent
      CASE 
        WHEN ib.expiry_date < CURRENT_DATE THEN 100
        WHEN ib.expiry_date <= CURRENT_DATE + INTERVAL '1 day' THEN 90
        WHEN ib.expiry_date <= CURRENT_DATE + INTERVAL '3 days' THEN 75
        WHEN ib.expiry_date <= CURRENT_DATE + INTERVAL '7 days' THEN 55
        WHEN ib.expiry_date <= CURRENT_DATE + INTERVAL '30 days' THEN 30
        ELSE 10
      END as risk_score,
      ds.suggested_discount,
      ds.status as discount_status,
      ds.id as discount_id
    FROM inventory_batches ib
    JOIN products p ON ib.product_id = p.id
    LEFT JOIN categories c ON p.category_id = c.id
    LEFT JOIN shelf_locations sl ON ib.shelf_location_id = sl.id
    LEFT JOIN users u ON ib.added_by = u.id
    LEFT JOIN LATERAL (
      SELECT suggested_discount, status, id FROM discount_suggestions 
      WHERE batch_id = ib.id AND status = 'pending' 
      ORDER BY created_at DESC LIMIT 1
    ) ds ON true
    WHERE ${whereStr}
    ORDER BY ${sortCol} ${sortDir}
    LIMIT $${paramIdx} OFFSET $${paramIdx + 1}
  `;
    params.push(parseInt(limit), offset);

    // Count query
    const countQuery = `
    SELECT COUNT(*) as total 
    FROM inventory_batches ib
    JOIN products p ON ib.product_id = p.id
    WHERE ${whereStr}
  `;

    const [dataResult, countResult] = await Promise.all([
        query(dataQuery, params),
        query(countQuery, params.slice(0, -2)) // Remove limit/offset for count
    ]);

    const total = parseInt(countResult.rows[0].total);

    res.json({
        success: true,
        data: dataResult.rows,
        pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total,
            pages: Math.ceil(total / parseInt(limit))
        }
    });
});

/**
 * GET /inventory/:id - Get single batch
 */
const getBatch = asyncHandler(async (req, res) => {
    const result = await query(
        `SELECT ib.*, p.name as product_name, p.barcode, p.brand, p.image_url, p.unit,
            c.name as category_name, c.color as category_color,
            sl.aisle, sl.rack, sl.shelf as shelf_name, sl.bin,
            u.name as added_by_name,
            ib.expiry_date - CURRENT_DATE as days_to_expiry
     FROM inventory_batches ib
     JOIN products p ON ib.product_id = p.id
     LEFT JOIN categories c ON p.category_id = c.id
     LEFT JOIN shelf_locations sl ON ib.shelf_location_id = sl.id
     LEFT JOIN users u ON ib.added_by = u.id
     WHERE ib.id = $1 AND ib.store_id = $2`,
        [req.params.id, req.user.storeId]
    );

    if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Batch not found' });
    }

    res.json({ success: true, data: result.rows[0] });
});

/**
 * POST /inventory - Create new batch
 */
const createBatch = asyncHandler(async (req, res) => {
    const {
        product_id,
        batch_number,
        expiry_date,
        manufacture_date,
        quantity,
        shelf_location_id,
        selling_price,
        purchase_price,
        supplier,
        notes,
        temperature_min,
        temperature_max
    } = req.body;

    if (!product_id || !expiry_date || !quantity) {
        return res.status(400).json({ error: 'product_id, expiry_date, and quantity are required' });
    }

    if (parseInt(quantity) <= 0) {
        return res.status(400).json({ error: 'Quantity must be positive' });
    }

    const result = await query(
        `INSERT INTO inventory_batches 
     (product_id, store_id, batch_number, expiry_date, manufacture_date, quantity, original_quantity,
      shelf_location_id, selling_price, purchase_price, supplier, notes, temperature_min, temperature_max, added_by)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8, $9, $10, $11, $12, $13, $14)
     RETURNING *`,
        [product_id, req.user.storeId, batch_number, expiry_date, manufacture_date, parseInt(quantity),
            shelf_location_id, selling_price, purchase_price, supplier, notes, temperature_min, temperature_max, req.user.id]
    );

    const batch = result.rows[0];

    // Emit real-time notification
    const io = req.app.get('io');
    if (io) {
        io.to(`store-${req.user.storeId}`).emit('batch-created', batch);
    }

    // Auto-suggest discount if expiry is within 7 days
    const daysToExpiry = Math.floor((new Date(expiry_date) - new Date()) / (1000 * 60 * 60 * 24));
    if (daysToExpiry <= 7 && daysToExpiry >= 0) {
        const discount = daysToExpiry <= 1 ? 30 : daysToExpiry <= 3 ? 20 : 15;
        await query(
            `INSERT INTO discount_suggestions (batch_id, store_id, suggested_discount, reason, days_to_expiry, ai_confidence)
       VALUES ($1, $2, $3, $4, $5, $6)`,
            [batch.id, req.user.storeId, discount,
            `Auto-suggested: Item expires in ${daysToExpiry} day(s)`, daysToExpiry, 0.85]
        );
    }

    logger.info(`Batch created: ${batch.id} by user ${req.user.id}`);
    res.status(201).json({ success: true, data: batch });
});

/**
 * PUT /inventory/:id - Update batch
 */
const updateBatch = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { quantity, status, shelf_location_id, selling_price, notes, discount_percentage } = req.body;

    const existing = await query(
        'SELECT * FROM inventory_batches WHERE id = $1 AND store_id = $2',
        [id, req.user.storeId]
    );
    if (existing.rows.length === 0) {
        return res.status(404).json({ error: 'Batch not found' });
    }

    const result = await query(
        `UPDATE inventory_batches SET
     quantity = COALESCE($1, quantity),
     status = COALESCE($2, status),
     shelf_location_id = COALESCE($3, shelf_location_id),
     selling_price = COALESCE($4, selling_price),
     notes = COALESCE($5, notes),
     discount_percentage = COALESCE($6, discount_percentage),
     updated_at = NOW()
     WHERE id = $7 AND store_id = $8
     RETURNING *`,
        [quantity, status, shelf_location_id, selling_price, notes, discount_percentage, id, req.user.storeId]
    );

    res.json({ success: true, data: result.rows[0] });
});

/**
 * DELETE /inventory/:id - Mark batch as disposed
 */
const disposeBatch = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { reason = 'disposed', notes } = req.body;

    const batchResult = await query(
        'SELECT ib.*, p.name as product_name FROM inventory_batches ib JOIN products p ON ib.product_id = p.id WHERE ib.id = $1 AND ib.store_id = $2',
        [id, req.user.storeId]
    );
    if (batchResult.rows.length === 0) {
        return res.status(404).json({ error: 'Batch not found' });
    }

    const batch = batchResult.rows[0];

    // Update status
    await query(
        'UPDATE inventory_batches SET status = $1, notes = COALESCE($2, notes), updated_at = NOW() WHERE id = $3',
        ['disposed', notes, id]
    );

    // Log waste record
    const totalCost = (batch.quantity || 0) * (parseFloat(batch.purchase_price) || 0);
    await query(
        `INSERT INTO waste_records (batch_id, store_id, product_id, quantity, unit_cost, total_cost, reason, disposed_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [id, req.user.storeId, batch.product_id, batch.quantity, batch.purchase_price, totalCost, reason, req.user.id]
    );

    res.json({ success: true, message: 'Batch disposed and waste recorded' });
});

/**
 * GET /inventory/scan/:barcode - Lookup by barcode
 */
const scanBarcode = asyncHandler(async (req, res) => {
    const { barcode } = req.params;

    const result = await query(
        `SELECT p.*, c.name as category_name,
            COUNT(ib.id) as active_batches,
            SUM(CASE WHEN ib.status = 'active' THEN ib.quantity ELSE 0 END) as total_stock
     FROM products p
     LEFT JOIN categories c ON p.category_id = c.id
     LEFT JOIN inventory_batches ib ON ib.product_id = p.id AND ib.store_id = $2
     WHERE p.barcode = $1 AND p.store_id = $2
     GROUP BY p.id, c.name`,
        [barcode, req.user.storeId]
    );

    if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Product not found for this barcode', barcode });
    }

    res.json({ success: true, data: result.rows[0] });
});

/**
 * POST /inventory/bulk-import - CSV bulk import
 */
const bulkImport = asyncHandler(async (req, res) => {
    const { items } = req.body; // Array of batch objects

    if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: 'items array is required' });
    }

    const client = await getClient();
    const results = { success: 0, failed: 0, errors: [] };

    try {
        await client.query('BEGIN');

        for (const item of items) {
            try {
                // Find or create product by barcode/name
                let productId = item.product_id;
                if (!productId && item.barcode) {
                    const prod = await client.query(
                        'SELECT id FROM products WHERE barcode = $1 AND store_id = $2',
                        [item.barcode, req.user.storeId]
                    );
                    if (prod.rows.length > 0) productId = prod.rows[0].id;
                }

                if (!productId) {
                    results.failed++;
                    results.errors.push({ item, error: 'Product not found' });
                    continue;
                }

                await client.query(
                    `INSERT INTO inventory_batches (product_id, store_id, batch_number, expiry_date, quantity, original_quantity, added_by)
           VALUES ($1, $2, $3, $4, $5, $5, $6)`,
                    [productId, req.user.storeId, item.batch_number, item.expiry_date, item.quantity, req.user.id]
                );
                results.success++;
            } catch (err) {
                results.failed++;
                results.errors.push({ item, error: err.message });
            }
        }

        await client.query('COMMIT');
        res.json({ success: true, data: results });
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release();
    }
});

module.exports = { getInventory, getBatch, createBatch, updateBatch, disposeBatch, scanBarcode, bulkImport };
