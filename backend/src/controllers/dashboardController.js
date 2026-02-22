/**
 * Dashboard Analytics Controller
 * Aggregates KPIs, charts, heatmap, and risk scores
 */

const { query } = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * GET /dashboard/summary - Main KPI summary
 */
const getSummary = asyncHandler(async (req, res) => {
    const storeId = req.user.storeId;

    const [kpis, expiryBreakdown, categoryRisk, recentActivity] = await Promise.all([
        // KPI counts
        query(`
      SELECT 
        COUNT(*) FILTER (WHERE status = 'active') as total_active_batches,
        COUNT(*) FILTER (WHERE expiry_date < CURRENT_DATE AND status != 'disposed') as expired_count,
        COUNT(*) FILTER (WHERE expiry_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '1 day' AND status = 'active') as expiring_today,
        COUNT(*) FILTER (WHERE expiry_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '3 days' AND status = 'active') as expiring_3days,
        COUNT(*) FILTER (WHERE expiry_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '7 days' AND status = 'active') as expiring_7days,
        SUM(CASE WHEN status = 'active' THEN quantity ELSE 0 END) as total_stock_units,
        SUM(CASE WHEN status = 'active' THEN quantity * COALESCE(purchase_price, 0) ELSE 0 END) as total_stock_value,
        SUM(CASE WHEN expiry_date < CURRENT_DATE AND status != 'disposed' THEN quantity * COALESCE(purchase_price, 0) ELSE 0 END) as at_risk_value
      FROM inventory_batches WHERE store_id = $1
    `, [storeId]),

        // Expiry breakdown by window
        query(`
      SELECT 
        SUM(CASE WHEN expiry_date < CURRENT_DATE THEN quantity ELSE 0 END) as expired,
        SUM(CASE WHEN expiry_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '3 days' THEN quantity ELSE 0 END) as critical,
        SUM(CASE WHEN expiry_date BETWEEN CURRENT_DATE + INTERVAL '4 days' AND CURRENT_DATE + INTERVAL '7 days' THEN quantity ELSE 0 END) as warning,
        SUM(CASE WHEN expiry_date BETWEEN CURRENT_DATE + INTERVAL '8 days' AND CURRENT_DATE + INTERVAL '30 days' THEN quantity ELSE 0 END) as near,
        SUM(CASE WHEN expiry_date > CURRENT_DATE + INTERVAL '30 days' THEN quantity ELSE 0 END) as safe
      FROM inventory_batches WHERE store_id = $1 AND status = 'active'
    `, [storeId]),

        // Category-level risk
        query(`
      SELECT 
        c.name as category,
        c.color,
        COUNT(ib.id) as batch_count,
        SUM(ib.quantity) as total_qty,
        COUNT(*) FILTER (WHERE ib.expiry_date <= CURRENT_DATE + INTERVAL '7 days') as at_risk_count,
        ROUND(AVG(
          CASE 
            WHEN ib.expiry_date < CURRENT_DATE THEN 100
            WHEN ib.expiry_date <= CURRENT_DATE + INTERVAL '3 days' THEN 80
            WHEN ib.expiry_date <= CURRENT_DATE + INTERVAL '7 days' THEN 55
            WHEN ib.expiry_date <= CURRENT_DATE + INTERVAL '30 days' THEN 30
            ELSE 10
          END
        ), 1) as avg_risk_score
      FROM inventory_batches ib
      JOIN products p ON ib.product_id = p.id
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE ib.store_id = $1 AND ib.status = 'active'
      GROUP BY c.name, c.color
      ORDER BY avg_risk_score DESC
    `, [storeId]),

        // Recent activity (waste + batches added)
        query(`
      SELECT 'batch_added' as type, ib.created_at as timestamp, 
             p.name as description, ib.quantity, u.name as user_name
      FROM inventory_batches ib
      JOIN products p ON ib.product_id = p.id
      LEFT JOIN users u ON ib.added_by = u.id
      WHERE ib.store_id = $1
      UNION ALL
      SELECT 'waste_disposed' as type, wr.created_at, 
             p.name as description, wr.quantity, u.name as user_name
      FROM waste_records wr
      LEFT JOIN products p ON wr.product_id = p.id
      LEFT JOIN users u ON wr.disposed_by = u.id
      WHERE wr.store_id = $1
      ORDER BY timestamp DESC
      LIMIT 10
    `, [storeId])
    ]);

    // Waste summary for this month
    const wasteResult = await query(`
    SELECT 
      COUNT(*) as total_disposals,
      SUM(quantity) as total_units_wasted,
      SUM(total_cost) as total_value_wasted
    FROM waste_records 
    WHERE store_id = $1 AND disposed_at >= date_trunc('month', CURRENT_DATE)
  `, [storeId]);

    // Sustainability score (100 = zero waste, 0 = all wasted)
    const kpi = kpis.rows[0];
    const waste = wasteResult.rows[0];
    const totalHandled = (parseInt(kpi.total_stock_units) || 0) + (parseInt(waste.total_units_wasted) || 0);
    const sustainabilityScore = totalHandled > 0
        ? Math.max(0, Math.round(100 - (parseInt(waste.total_units_wasted) / totalHandled) * 100))
        : 100;

    res.json({
        success: true,
        data: {
            kpis: {
                ...kpi,
                sustainability_score: sustainabilityScore
            },
            expiry_breakdown: expiryBreakdown.rows[0],
            category_risk: categoryRisk.rows,
            waste_this_month: waste.rows ? waste.rows[0] : wasteResult.rows[0],
            recent_activity: recentActivity.rows
        }
    });
});

/**
 * GET /dashboard/heatmap - Expiry heatmap data
 */
const getHeatmap = asyncHandler(async (req, res) => {
    const storeId = req.user.storeId;
    const { months = 3 } = req.query;

    const result = await query(`
    SELECT 
      expiry_date::date as date,
      COUNT(*) as batch_count,
      SUM(quantity) as total_units,
      MAX(CASE 
        WHEN expiry_date < CURRENT_DATE THEN 4
        WHEN expiry_date <= CURRENT_DATE + INTERVAL '3 days' THEN 3
        WHEN expiry_date <= CURRENT_DATE + INTERVAL '7 days' THEN 2
        WHEN expiry_date <= CURRENT_DATE + INTERVAL '30 days' THEN 1
        ELSE 0
      END) as severity
    FROM inventory_batches
    WHERE store_id = $1 
      AND status = 'active'
      AND expiry_date BETWEEN CURRENT_DATE - INTERVAL '7 days' AND CURRENT_DATE + ($2 || ' months')::INTERVAL
    GROUP BY expiry_date::date
    ORDER BY date ASC
  `, [storeId, parseInt(months)]);

    res.json({ success: true, data: result.rows });
});

/**
 * GET /dashboard/trends - 30-day trends for charts
 */
const getTrends = asyncHandler(async (req, res) => {
    const storeId = req.user.storeId;

    const [batchTrend, wasteTrend] = await Promise.all([
        // Batches added per day (last 30 days)
        query(`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as batches_added,
        SUM(quantity) as units_added
      FROM inventory_batches
      WHERE store_id = $1 AND created_at >= CURRENT_DATE - INTERVAL '30 days'
      GROUP BY DATE(created_at)
      ORDER BY date
    `, [storeId]),

        // Waste per day (last 30 days)
        query(`
      SELECT 
        DATE(disposed_at) as date,
        COUNT(*) as disposals,
        SUM(quantity) as units_wasted,
        SUM(total_cost) as value_wasted
      FROM waste_records
      WHERE store_id = $1 AND disposed_at >= CURRENT_DATE - INTERVAL '30 days'
      GROUP BY DATE(disposed_at)
      ORDER BY date
    `, [storeId])
    ]);

    res.json({
        success: true,
        data: {
            batch_trend: batchTrend.rows,
            waste_trend: wasteTrend.rows
        }
    });
});

/**
 * GET /dashboard/risk-board - Staff priority list
 */
const getRiskBoard = asyncHandler(async (req, res) => {
    const storeId = req.user.storeId;

    const result = await query(`
    SELECT 
      ib.id,
      ib.batch_number,
      ib.expiry_date,
      ib.quantity,
      ib.expiry_date - CURRENT_DATE as days_to_expiry,
      p.name as product_name,
      p.image_url,
      c.name as category_name,
      c.color as category_color,
      sl.aisle, sl.rack, sl.bin,
      CASE 
        WHEN ib.expiry_date < CURRENT_DATE THEN 100
        WHEN ib.expiry_date <= CURRENT_DATE + INTERVAL '1 day' THEN 92
        WHEN ib.expiry_date <= CURRENT_DATE + INTERVAL '3 days' THEN 78
        WHEN ib.expiry_date <= CURRENT_DATE + INTERVAL '7 days' THEN 58
        WHEN ib.expiry_date <= CURRENT_DATE + INTERVAL '30 days' THEN 32
        ELSE 12
      END as risk_score,
      CASE 
        WHEN ib.expiry_date < CURRENT_DATE THEN 'EXPIRED'
        WHEN ib.expiry_date <= CURRENT_DATE + INTERVAL '1 day' THEN 'CRITICAL'
        WHEN ib.expiry_date <= CURRENT_DATE + INTERVAL '3 days' THEN 'HIGH'
        WHEN ib.expiry_date <= CURRENT_DATE + INTERVAL '7 days' THEN 'MEDIUM'
        ELSE 'LOW'
      END as risk_level,
      ds.suggested_discount,
      CASE 
        WHEN ib.expiry_date < CURRENT_DATE THEN 'Remove from shelves immediately. Log as waste.'
        WHEN ib.expiry_date <= CURRENT_DATE + INTERVAL '1 day' THEN 'Apply '|| COALESCE(ds.suggested_discount::text, '30') ||'% discount. Move to clearance section.'
        WHEN ib.expiry_date <= CURRENT_DATE + INTERVAL '3 days' THEN 'Apply '|| COALESCE(ds.suggested_discount::text, '20') ||'% discount. Promote at checkout.'
        WHEN ib.expiry_date <= CURRENT_DATE + INTERVAL '7 days' THEN 'Light discount or bundle promotion recommended.'
        ELSE 'Monitor. No action needed.'
      END as recommended_action
    FROM inventory_batches ib
    JOIN products p ON ib.product_id = p.id
    LEFT JOIN categories c ON p.category_id = c.id
    LEFT JOIN shelf_locations sl ON ib.shelf_location_id = sl.id
    LEFT JOIN LATERAL (
      SELECT suggested_discount FROM discount_suggestions 
      WHERE batch_id = ib.id AND status = 'pending' 
      ORDER BY created_at DESC LIMIT 1
    ) ds ON true
    WHERE ib.store_id = $1 AND ib.status IN ('active', 'expired')
      AND ib.expiry_date <= CURRENT_DATE + INTERVAL '30 days'
    ORDER BY risk_score DESC, ib.expiry_date ASC
    LIMIT 50
  `, [storeId]);

    res.json({ success: true, data: result.rows });
});

/**
 * GET /dashboard/waste-report - Detailed waste report
 */
const getWasteReport = asyncHandler(async (req, res) => {
    const storeId = req.user.storeId;
    const { start_date, end_date } = req.query;

    const from = start_date || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const to = end_date || new Date().toISOString().split('T')[0];

    const result = await query(`
    SELECT 
      wr.*,
      p.name as product_name,
      c.name as category_name,
      u.name as disposed_by_name
    FROM waste_records wr
    LEFT JOIN products p ON wr.product_id = p.id
    LEFT JOIN categories c ON p.category_id = c.id
    LEFT JOIN users u ON wr.disposed_by = u.id
    WHERE wr.store_id = $1 AND DATE(wr.disposed_at) BETWEEN $2 AND $3
    ORDER BY wr.disposed_at DESC
  `, [storeId, from, to]);

    const summary = await query(`
    SELECT 
      SUM(quantity) as total_units,
      SUM(total_cost) as total_value,
      COUNT(*) as total_records,
      SUM(total_cost) as total_cost
    FROM waste_records
    WHERE store_id = $1 AND DATE(disposed_at) BETWEEN $2 AND $3
  `, [storeId, from, to]);

    res.json({
        success: true,
        data: {
            records: result.rows,
            summary: summary.rows[0],
            period: { from, to }
        }
    });
});

module.exports = { getSummary, getHeatmap, getTrends, getRiskBoard, getWasteReport };
