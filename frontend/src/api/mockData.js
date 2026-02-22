/**
 * Mock data for demo mode (when backend is not available)
 */

const MOCK_USERS = [
    { id: 'uuid-admin', name: 'Admin User', email: 'admin@freshmart.in', role: 'admin', store_id: 'store-1', store_name: 'FreshMart Main Branch', store_code: 'FM001', currency: 'INR', timezone: 'Asia/Kolkata' },
    { id: 'uuid-manager', name: 'Store Manager', email: 'manager@freshmart.in', role: 'manager', store_id: 'store-1', store_name: 'FreshMart Main Branch', store_code: 'FM001', currency: 'INR', timezone: 'Asia/Kolkata' },
    { id: 'uuid-staff', name: 'Staff Member', email: 'staff@freshmart.in', role: 'staff', store_id: 'store-1', store_name: 'FreshMart Main Branch', store_code: 'FM001', currency: 'INR', timezone: 'Asia/Kolkata' },
];

const today = new Date();
const daysFromNow = (d) => { const dt = new Date(today); dt.setDate(dt.getDate() + d); return dt.toISOString().split('T')[0]; };

export const MOCK_DATA = {
    // Auth
    login: (email) => {
        const user = MOCK_USERS.find(u => u.email === email.toLowerCase().trim());
        if (!user) return null;
        return {
            user,
            accessToken: `mock-access-token-${user.role}`,
            refreshToken: `mock-refresh-token-${user.role}`,
        };
    },
    profile: (email) => MOCK_USERS.find(u => u.email === email) || MOCK_USERS[0],

    // Dashboard summary
    summary: {
        kpis: {
            expired_count: 2,
            expiring_today: 3,
            expiring_7days: 8,
            total_active_batches: 16,
            total_stock_units: 587,
            total_stock_value: 34250.50,
            at_risk_value: 4820.00,
            sustainability_score: 78,
        },
        expiry_breakdown: { expired: 2, critical: 3, warning: 5, near: 12, safe: 22 },
        category_risk: [
            { category: 'Dairy & Eggs', avg_risk_score: 85, at_risk_count: 3, color: '#f59e0b' },
            { category: 'Bakery', avg_risk_score: 72, at_risk_count: 2, color: '#ef4444' },
            { category: 'Beverages', avg_risk_score: 45, at_risk_count: 2, color: '#3b82f6' },
            { category: 'Snacks', avg_risk_score: 38, at_risk_count: 1, color: '#8b5cf6' },
            { category: 'Frozen Foods', avg_risk_score: 60, at_risk_count: 2, color: '#67e8f9' },
            { category: 'Medicines', avg_risk_score: 22, at_risk_count: 0, color: '#14b8a6' },
        ],
        waste_this_month: { total_units: 14, total_value: 816, total_records: 3 },
        recent_activity: [
            { type: 'batch_added', description: 'Amul Gold Full Cream Milk 1L — Batch AMK-2024-999', quantity: 35, user_name: 'Admin User', timestamp: daysFromNow(0) + 'T07:30:00Z' },
            { type: 'disposed', description: 'English Oven White Bread — Batch EO-2024-001', quantity: 4, user_name: 'Store Manager', timestamp: daysFromNow(-1) + 'T15:00:00Z' },
            { type: 'batch_added', description: 'Tropicana Orange Juice 1L — Batch TRO-2024-015', quantity: 24, user_name: 'Staff Member', timestamp: daysFromNow(-2) + 'T09:00:00Z' },
        ]
    },

    // Heatmap (60 days)
    heatmap: Array.from({ length: 60 }, (_, i) => ({
        date: daysFromNow(i),
        batch_count: Math.floor(Math.random() * 4),
        total_units: Math.floor(Math.random() * 50),
        severity: i <= 2 ? 4 : i <= 5 ? 3 : i <= 14 ? 2 : i <= 30 ? 1 : 0,
    })),

    // Trends
    trends: {
        batch_trend: Array.from({ length: 30 }, (_, i) => ({
            date: daysFromNow(i - 29),
            batches_added: Math.floor(Math.random() * 5) + 1,
            units_added: Math.floor(Math.random() * 100) + 20,
        }))
    },

    // Risk board
    riskBoard: [
        { id: '1', product_name: 'Amul Gold Full Cream Milk 1L', batch_number: 'AMK-2024-001', expiry_date: daysFromNow(-2), days_to_expiry: -2, quantity: 5, risk_score: 100, risk_level: 'EXPIRED', recommended_action: 'Remove from shelf immediately. Log as waste and dispose safely.', aisle: 'A', bin: 'A-1-T' },
        { id: '2', product_name: 'Britannia NutriChoice Digestive', batch_number: 'BRI-2024-001', expiry_date: daysFromNow(-1), days_to_expiry: -1, quantity: 3, risk_score: 100, risk_level: 'EXPIRED', recommended_action: 'Immediately dispose. Do not sell under any circumstances.', aisle: 'A', bin: 'A-2-B' },
        { id: '3', product_name: 'Mother Dairy Paneer 200g', batch_number: 'MDR-2024-002', expiry_date: daysFromNow(1), days_to_expiry: 1, quantity: 12, risk_score: 92, risk_level: 'CRITICAL', recommended_action: 'Apply 30% discount immediately. Move to front-of-shelf. Alert staff.', suggested_discount: 30 },
        { id: '4', product_name: 'English Oven White Bread 400g', batch_number: 'EO-2024-011', expiry_date: daysFromNow(2), days_to_expiry: 2, quantity: 8, risk_score: 88, risk_level: 'CRITICAL', recommended_action: 'Mark down price by 20%. Place in clearance section. Check daily.', suggested_discount: 20 },
        { id: '5', product_name: 'Kwality Wall Mango Dolly', batch_number: 'KW-2024-003', expiry_date: daysFromNow(3), days_to_expiry: 3, quantity: 20, risk_score: 78, risk_level: 'HIGH', recommended_action: 'Consider 15% discount promotion. Bundle with other products.', suggested_discount: 15 },
        { id: '6', product_name: 'Tropicana Orange Juice 1L', batch_number: 'TRO-2024-015', expiry_date: daysFromNow(5), days_to_expiry: 5, quantity: 24, risk_score: 65, risk_level: 'HIGH', recommended_action: 'Monitor daily. Prepare discount label if not sold by tomorrow.' },
        { id: '7', product_name: 'Dettol Handwash 250ml', batch_number: 'DET-2024-044', expiry_date: daysFromNow(7), days_to_expiry: 7, quantity: 15, risk_score: 55, risk_level: 'MEDIUM', recommended_action: 'Monitor weekly. Schedule for front placement next rotation.' },
    ],

    // Inventory batches
    inventory: {
        data: [
            { id: '1', product_name: 'Amul Gold Full Cream Milk 1L', batch_number: 'AMK-2024-001', brand: 'Amul', category_name: 'Dairy & Eggs', category_color: '#f59e0b', expiry_date: daysFromNow(-2), days_to_expiry: -2, quantity: 5, unit: 'litre', status: 'expired', risk_score: 100, aisle: 'A', bin: 'A-1-T' },
            { id: '2', product_name: 'Britannia NutriChoice Digestive', batch_number: 'BRI-2024-001', brand: 'Britannia', category_name: 'Bakery', category_color: '#ef4444', expiry_date: daysFromNow(-1), days_to_expiry: -1, quantity: 3, unit: 'pack', status: 'expired', risk_score: 100, aisle: 'A', bin: 'A-2-B' },
            { id: '3', product_name: 'Mother Dairy Paneer 200g', batch_number: 'MDR-2024-002', brand: 'Mother Dairy', category_name: 'Dairy & Eggs', category_color: '#f59e0b', expiry_date: daysFromNow(1), days_to_expiry: 1, quantity: 12, unit: 'pack', status: 'active', risk_score: 92, suggested_discount: 30, aisle: 'A', bin: 'A-1-M' },
            { id: '4', product_name: 'English Oven White Bread 400g', batch_number: 'EO-2024-011', brand: 'English Oven', category_name: 'Bakery', category_color: '#ef4444', expiry_date: daysFromNow(2), days_to_expiry: 2, quantity: 8, unit: 'piece', status: 'active', risk_score: 88, suggested_discount: 20, aisle: 'B', bin: 'B-1-T' },
            { id: '5', product_name: 'Kwality Wall Mango Dolly', batch_number: 'KW-2024-003', brand: 'Kwality Wall', category_name: 'Frozen Foods', category_color: '#67e8f9', expiry_date: daysFromNow(3), days_to_expiry: 3, quantity: 20, unit: 'piece', status: 'active', risk_score: 78, aisle: 'A', bin: 'A-1-M' },
            { id: '6', product_name: 'Tropicana Orange Juice 1L', batch_number: 'TRO-2024-015', brand: 'Tropicana', category_name: 'Beverages', category_color: '#3b82f6', expiry_date: daysFromNow(5), days_to_expiry: 5, quantity: 24, unit: 'litre', status: 'active', risk_score: 65, aisle: 'B', bin: 'B-3-M' },
            { id: '7', product_name: 'Amul Gold Full Cream Milk 1L', batch_number: 'AMK-2024-999', brand: 'Amul', category_name: 'Dairy & Eggs', category_color: '#f59e0b', expiry_date: daysFromNow(6), days_to_expiry: 6, quantity: 35, unit: 'litre', status: 'active', risk_score: 60, aisle: 'A', bin: 'A-1-T' },
            { id: '8', product_name: 'Dettol Handwash 250ml', batch_number: 'DET-2024-044', brand: 'Dettol', category_name: 'Personal Care', category_color: '#ec4899', expiry_date: daysFromNow(7), days_to_expiry: 7, quantity: 15, unit: 'bottle', status: 'active', risk_score: 55, aisle: 'C', bin: 'C-2-B' },
            { id: '9', product_name: 'Coca-Cola 2L', batch_number: 'CC-2024-201', brand: 'Coca-Cola', category_name: 'Beverages', category_color: '#3b82f6', expiry_date: daysFromNow(14), days_to_expiry: 14, quantity: 48, unit: 'bottle', status: 'active', risk_score: 42, aisle: 'B', bin: 'B-3-M' },
            { id: '10', product_name: 'Lays Classic Salted 100g', batch_number: 'LAY-2024-100', brand: 'Lays', category_name: 'Snacks', category_color: '#8b5cf6', expiry_date: daysFromNow(21), days_to_expiry: 21, quantity: 60, unit: 'pack', status: 'active', risk_score: 32, aisle: 'A', bin: 'A-2-B' },
            { id: '11', product_name: 'Crocin Advance 500mg', batch_number: 'CRO-2024-033', brand: 'GSK', category_name: 'Medicines', category_color: '#14b8a6', expiry_date: daysFromNow(25), days_to_expiry: 25, quantity: 40, unit: 'strip', status: 'active', risk_score: 28, aisle: 'D', bin: 'D-1-T' },
            { id: '12', product_name: 'Maggi 2-Minute Noodles 70g', batch_number: 'MAG-2024-777', brand: 'Nestle', category_name: 'Snacks', category_color: '#8b5cf6', expiry_date: daysFromNow(28), days_to_expiry: 28, quantity: 100, unit: 'pack', status: 'active', risk_score: 25, aisle: 'B', bin: 'B-1-T' },
            { id: '13', product_name: 'Heinz Tomato Ketchup 570g', batch_number: 'HNZ-2024-055', brand: 'Heinz', category_name: 'Condiments', category_color: '#f97316', expiry_date: daysFromNow(90), days_to_expiry: 90, quantity: 30, unit: 'bottle', status: 'active', risk_score: 12, aisle: 'C', bin: 'C-2-B' },
            { id: '14', product_name: 'Nestle KitKat 4F 41.5g', batch_number: 'KIT-2024-322', brand: 'Nestle', category_name: 'Snacks', category_color: '#8b5cf6', expiry_date: daysFromNow(60), days_to_expiry: 60, quantity: 72, unit: 'piece', status: 'active', risk_score: 15, aisle: 'A', bin: 'A-1-M' },
            { id: '15', product_name: 'Colgate MaxFresh 150g', batch_number: 'COL-2024-111', brand: 'Colgate', category_name: 'Personal Care', category_color: '#ec4899', expiry_date: daysFromNow(180), days_to_expiry: 180, quantity: 50, unit: 'piece', status: 'active', risk_score: 5, aisle: 'D', bin: 'D-1-T' },
            { id: '16', product_name: 'McCain French Fries 500g', batch_number: 'MCC-2024-088', brand: 'McCain', category_name: 'Frozen Foods', category_color: '#67e8f9', expiry_date: daysFromNow(120), days_to_expiry: 120, quantity: 45, unit: 'pack', status: 'active', risk_score: 8, aisle: 'D', bin: 'D-1-T' },
        ],
        pagination: { page: 1, total: 16, pages: 1 }
    },

    // Products
    products: [
        { id: 'p1', name: 'Amul Gold Full Cream Milk 1L', barcode: '8901030874048', brand: 'Amul', category_name: 'Dairy & Eggs', category_color: '#f59e0b', unit: 'litre', mrp: 66, selling_price: 62, total_stock: 40, active_batches: 2 },
        { id: 'p2', name: 'Mother Dairy Paneer 200g', barcode: '8901468017282', brand: 'Mother Dairy', category_name: 'Dairy & Eggs', category_color: '#f59e0b', unit: 'pack', mrp: 90, selling_price: 85, total_stock: 12, active_batches: 1 },
        { id: 'p3', name: 'Britannia NutriChoice Digestive', barcode: '8901063150621', brand: 'Britannia', category_name: 'Bakery', category_color: '#ef4444', unit: 'pack', mrp: 45, selling_price: 40, total_stock: 3, active_batches: 1 },
        { id: 'p4', name: 'English Oven White Bread 400g', barcode: '8906004720014', brand: 'English Oven', category_name: 'Bakery', category_color: '#ef4444', unit: 'piece', mrp: 55, selling_price: 50, total_stock: 8, active_batches: 1 },
        { id: 'p5', name: 'Tropicana Orange Juice 1L', barcode: '8901030001234', brand: 'Tropicana', category_name: 'Beverages', category_color: '#3b82f6', unit: 'litre', mrp: 120, selling_price: 110, total_stock: 24, active_batches: 1 },
        { id: 'p6', name: 'Coca-Cola 2L', barcode: '5449000000996', brand: 'Coca-Cola', category_name: 'Beverages', category_color: '#3b82f6', unit: 'bottle', mrp: 90, selling_price: 80, total_stock: 48, active_batches: 1 },
        { id: 'p7', name: 'Lays Classic Salted 100g', barcode: '8901110511258', brand: 'Lays', category_name: 'Snacks', category_color: '#8b5cf6', unit: 'pack', mrp: 35, selling_price: 30, total_stock: 60, active_batches: 1 },
        { id: 'p8', name: 'Nestle KitKat 4F 41.5g', barcode: '8901058850121', brand: 'Nestle', category_name: 'Snacks', category_color: '#8b5cf6', unit: 'piece', mrp: 50, selling_price: 45, total_stock: 72, active_batches: 1 },
        { id: 'p9', name: 'McCain French Fries 500g', barcode: '8904072500013', brand: 'McCain', category_name: 'Frozen Foods', category_color: '#67e8f9', unit: 'pack', mrp: 145, selling_price: 130, total_stock: 45, active_batches: 1 },
        { id: 'p10', name: 'Kwality Wall Mango Dolly', barcode: '8901056003141', brand: 'Kwality Wall', category_name: 'Frozen Foods', category_color: '#67e8f9', unit: 'piece', mrp: 25, selling_price: 22, total_stock: 20, active_batches: 1 },
        { id: 'p11', name: 'Colgate MaxFresh 150g', barcode: '8714789816623', brand: 'Colgate', category_name: 'Personal Care', category_color: '#ec4899', unit: 'piece', mrp: 100, selling_price: 90, total_stock: 50, active_batches: 1 },
        { id: 'p12', name: 'Dettol Handwash 250ml', barcode: '6281006491084', brand: 'Dettol', category_name: 'Personal Care', category_color: '#ec4899', unit: 'bottle', mrp: 120, selling_price: 105, total_stock: 15, active_batches: 1 },
        { id: 'p13', name: 'Crocin Advance 500mg (15T)', barcode: '8906028020011', brand: 'GSK', category_name: 'Medicines', category_color: '#14b8a6', unit: 'strip', mrp: 42, selling_price: 38, total_stock: 40, active_batches: 1 },
        { id: 'p14', name: 'Maggi 2-Minute Noodles 70g', barcode: '8901030027411', brand: 'Nestle', category_name: 'Snacks', category_color: '#8b5cf6', unit: 'pack', mrp: 18, selling_price: 16, total_stock: 100, active_batches: 1 },
        { id: 'p15', name: 'Heinz Tomato Ketchup 570g', barcode: '0057000020015', brand: 'Heinz', category_name: 'Condiments', category_color: '#f97316', unit: 'bottle', mrp: 200, selling_price: 180, total_stock: 30, active_batches: 1 },
    ],

    // Categories 
    categories: [
        { id: 'c1', name: 'Dairy & Eggs', color: '#f59e0b', icon: 'milk' },
        { id: 'c2', name: 'Bakery', color: '#ef4444', icon: 'bread' },
        { id: 'c3', name: 'Fruits & Vegetables', color: '#22c55e', icon: 'apple' },
        { id: 'c4', name: 'Beverages', color: '#3b82f6', icon: 'cup' },
        { id: 'c5', name: 'Snacks', color: '#8b5cf6', icon: 'cookie' },
        { id: 'c6', name: 'Frozen Foods', color: '#67e8f9', icon: 'snowflake' },
        { id: 'c7', name: 'Personal Care', color: '#ec4899', icon: 'heart' },
        { id: 'c8', name: 'Medicines', color: '#14b8a6', icon: 'pill' },
        { id: 'c9', name: 'Condiments', color: '#f97316', icon: 'bottle' },
    ],

    // Notifications
    notifications: [
        { id: 'n1', title: '🚨 2 Items Expired in Store', message: 'Amul Milk AMK-2024-001 (5 units) and Britannia NutriChoice BRI-2024-001 (3 units) have expired. Remove from shelves immediately.', severity: 'expired', is_read: false, created_at: new Date().toISOString(), product_name: 'Amul Gold Full Cream Milk 1L' },
        { id: 'n2', title: '⛔ Critical: Paneer Expiring Tomorrow', message: 'Mother Dairy Paneer (12 qty, batch MDR-2024-002) expires tomorrow. Apply 30% discount immediately.', severity: 'critical', is_read: false, created_at: new Date(Date.now() - 3600000).toISOString(), product_name: 'Mother Dairy Paneer 200g' },
        { id: 'n3', title: '💡 AI Discount Recommendation', message: 'AI suggests 30% discount on Paneer MDR-002 to clear 12 units before expiry. Potential revenue recovery: ₹714', severity: 'warning', is_read: false, created_at: new Date(Date.now() - 7200000).toISOString() },
        { id: 'n4', title: '⚠️ Bread Expiring in 2 Days', message: 'English Oven White Bread EO-2024-011 (8 units) expires in 2 days. Consider markdown.', severity: 'warning', is_read: true, created_at: new Date(Date.now() - 86400000).toISOString(), product_name: 'English Oven White Bread 400g' },
        { id: 'n5', title: '📅 Weekly Expiry Alert Generated', message: '8 batches expiring in the next 7 days. Review risk board for prioritized actions.', severity: 'info', is_read: true, created_at: new Date(Date.now() - 172800000).toISOString() },
    ],

    // Discount suggestions
    discounts: [
        { id: 'd1', product_name: 'Mother Dairy Paneer 200g', batch_number: 'MDR-2024-002', suggested_discount: 30, reason: 'Product expiring in 1 day — urgent clearance required', days_to_expiry: 1, expiry_date: daysFromNow(1), quantity: 12, selling_price: 85, discounted_price: 59.50, ai_confidence: 0.92, status: 'pending' },
        { id: 'd2', product_name: 'English Oven White Bread 400g', batch_number: 'EO-2024-011', suggested_discount: 20, reason: 'Near expiry: 2 days remaining — recommend markdown', days_to_expiry: 2, expiry_date: daysFromNow(2), quantity: 8, selling_price: 50, discounted_price: 40.00, ai_confidence: 0.87, status: 'pending' },
        { id: 'd3', product_name: 'Tropicana Orange Juice 1L', batch_number: 'TRO-2024-015', suggested_discount: 15, reason: 'Fast-moving item expiring in 5 days — moderate discount recommended', days_to_expiry: 5, expiry_date: daysFromNow(5), quantity: 24, selling_price: 110, discounted_price: 93.50, ai_confidence: 0.75, status: 'pending' },
    ],

    // Users
    users: MOCK_USERS.map(u => ({ ...u, is_active: true, last_login: new Date().toISOString() })),

    // Audit logs
    auditLogs: [
        { id: 'al1', action: 'BATCH_CREATED', entity_type: 'inventory_batches', user_name: 'Admin User', new_data: { batch: 'AMK-2024-999', qty: 35 }, created_at: new Date().toISOString() },
        { id: 'al2', action: 'LOGIN', entity_type: 'users', user_name: 'Admin User', new_data: { email: 'admin@freshmart.in' }, created_at: new Date(Date.now() - 3600000).toISOString() },
        { id: 'al3', action: 'DISCOUNT_APPLIED', entity_type: 'discount_suggestions', user_name: 'Store Manager', new_data: { discount: 20, batch: 'EO-2024-011' }, created_at: new Date(Date.now() - 86400000).toISOString() },
    ],

    // Waste report
    waste: {
        summary: { total_units: 14, total_value: 816, total_records: 3 },
        records: [
            { id: 'w1', product_name: 'Amul Gold Full Cream Milk 1L', category_name: 'Dairy & Eggs', quantity: 4, unit_cost: 54, total_cost: 216, reason: 'expired', disposed_by_name: 'Admin User', disposed_at: new Date(Date.now() - 2 * 86400000).toISOString() },
            { id: 'w2', product_name: 'Britannia NutriChoice Digestive', category_name: 'Bakery', quantity: 2, unit_cost: 30, total_cost: 60, reason: 'damaged', disposed_by_name: 'Admin User', disposed_at: new Date(Date.now() - 5 * 86400000).toISOString() },
            { id: 'w3', product_name: 'Tropicana Orange Juice 1L', category_name: 'Beverages', quantity: 6, unit_cost: 90, total_cost: 540, reason: 'expired', disposed_by_name: 'Admin User', disposed_at: new Date(Date.now() - 10 * 86400000).toISOString() },
        ]
    },

    // Shelf locations
    shelfLocations: [
        { id: 's1', aisle: 'A', rack: '1', shelf: 'Top', bin: 'A-1-T' },
        { id: 's2', aisle: 'A', rack: '1', shelf: 'Middle', bin: 'A-1-M' },
        { id: 's3', aisle: 'A', rack: '2', shelf: 'Bottom', bin: 'A-2-B' },
        { id: 's4', aisle: 'B', rack: '1', shelf: 'Top', bin: 'B-1-T' },
        { id: 's5', aisle: 'B', rack: '3', shelf: 'Middle', bin: 'B-3-M' },
        { id: 's6', aisle: 'C', rack: '2', shelf: 'Bottom', bin: 'C-2-B' },
        { id: 's7', aisle: 'D', rack: '1', shelf: 'Top', bin: 'D-1-T' },
    ],
};
