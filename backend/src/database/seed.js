/**
 * Database Seed Script
 * Populates the database with realistic sample data
 * Run: node src/database/seed.js
 */

require('dotenv').config();
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { pool } = require('../config/database');
const logger = require('../config/logger');

async function seed() {
    const client = await pool.connect();
    try {
        logger.info('🌱 Starting database seed...');

        // ─── Stores ────────────────────────────────────────────────────────────
        const store1Id = uuidv4();
        const store2Id = uuidv4();

        await client.query(`
      INSERT INTO stores (id, name, code, address, city, phone, email) VALUES
      ($1, 'FreshMart Main Branch', 'FM001', '123 MG Road, Indiranagar', 'Bangalore', '+91-9876543210', 'main@freshmart.in'),
      ($2, 'FreshMart City Center', 'FM002', '456 Brigade Road, Central', 'Bangalore', '+91-9876543211', 'city@freshmart.in')
      ON CONFLICT DO NOTHING
    `, [store1Id, store2Id]);

        // ─── Users ─────────────────────────────────────────────────────────────
        const passwordHash = await bcrypt.hash('password123', 12);
        const adminId = uuidv4();
        const managerId = uuidv4();
        const staffId = uuidv4();

        await client.query(`
      INSERT INTO users (id, store_id, name, email, password_hash, role) VALUES
      ($1, $4, 'Admin User', 'admin@freshmart.in', $7, 'admin'),
      ($2, $4, 'Store Manager', 'manager@freshmart.in', $7, 'manager'),
      ($3, $4, 'Staff Member', 'staff@freshmart.in', $7, 'staff'),
      ($5, $6, 'Branch Manager', 'branch@freshmart.in', $7, 'manager')
      ON CONFLICT (email) DO NOTHING
    `, [adminId, managerId, staffId, store1Id, uuidv4(), store2Id, passwordHash]);

        // ─── Categories ────────────────────────────────────────────────────────
        const categories = [
            { name: 'Dairy & Eggs', color: '#f59e0b', icon: 'milk' },
            { name: 'Bakery', color: '#ef4444', icon: 'bread' },
            { name: 'Fruits & Vegetables', color: '#22c55e', icon: 'apple' },
            { name: 'Meat & Poultry', color: '#dc2626', icon: 'beef' },
            { name: 'Beverages', color: '#3b82f6', icon: 'cup' },
            { name: 'Snacks', color: '#8b5cf6', icon: 'cookie' },
            { name: 'Frozen Foods', color: '#67e8f9', icon: 'snowflake' },
            { name: 'Personal Care', color: '#ec4899', icon: 'heart' },
            { name: 'Medicines', color: '#14b8a6', icon: 'pill' },
            { name: 'Condiments', color: '#f97316', icon: 'bottle' }
        ];

        const catIds = {};
        for (const cat of categories) {
            const catId = uuidv4();
            catIds[cat.name] = catId;
            await client.query(`
        INSERT INTO categories (id, store_id, name, color, icon) VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT DO NOTHING
      `, [catId, store1Id, cat.name, cat.color, cat.icon]);
        }

        // ─── Shelf Locations ───────────────────────────────────────────────────
        const shelfIds = [];
        const shelves = [
            { aisle: 'A', rack: '1', shelf: 'Top', bin: 'A-1-T' },
            { aisle: 'A', rack: '1', shelf: 'Middle', bin: 'A-1-M' },
            { aisle: 'A', rack: '2', shelf: 'Bottom', bin: 'A-2-B' },
            { aisle: 'B', rack: '1', shelf: 'Top', bin: 'B-1-T' },
            { aisle: 'B', rack: '3', shelf: 'Middle', bin: 'B-3-M' },
            { aisle: 'C', rack: '2', shelf: 'Bottom', bin: 'C-2-B' },
            { aisle: 'D', rack: '1', shelf: 'Top', bin: 'D-1-T' }
        ];

        for (const shelf of shelves) {
            const id = uuidv4();
            shelfIds.push(id);
            await client.query(`
        INSERT INTO shelf_locations (id, store_id, aisle, rack, shelf, bin) VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT DO NOTHING
      `, [id, store1Id, shelf.aisle, shelf.rack, shelf.shelf, shelf.bin]);
        }

        // ─── Products ──────────────────────────────────────────────────────────
        const products = [
            { name: 'Amul Gold Full Cream Milk 1L', barcode: '8901030874048', brand: 'Amul', category: 'Dairy & Eggs', purchase: 54, selling: 62, mrp: 66 },
            { name: 'Mother Dairy Paneer 200g', barcode: '8901468017282', brand: 'Mother Dairy', category: 'Dairy & Eggs', purchase: 70, selling: 85, mrp: 90 },
            { name: 'Britannia NutriChoice Digestive', barcode: '8901063150621', brand: 'Britannia', category: 'Bakery', purchase: 30, selling: 40, mrp: 45 },
            { name: 'English Oven White Bread 400g', barcode: '8906004720014', brand: 'English Oven', category: 'Bakery', purchase: 42, selling: 50, mrp: 55 },
            { name: 'Tropicana Orange Juice 1L', barcode: '8901030001234', brand: 'Tropicana', category: 'Beverages', purchase: 90, selling: 110, mrp: 120 },
            { name: 'Coca-Cola 2L', barcode: '5449000000996', brand: 'Coca-Cola', category: 'Beverages', purchase: 65, selling: 80, mrp: 90 },
            { name: 'Lays Classic Salted 100g', barcode: '8901110511258', brand: 'Lays', category: 'Snacks', purchase: 20, selling: 30, mrp: 35 },
            { name: 'Nestle KitKat 4F 41.5g', barcode: '8901058850121', brand: 'Nestle', category: 'Snacks', purchase: 35, selling: 45, mrp: 50 },
            { name: 'McCain French Fries 500g', barcode: '8904072500013', brand: 'McCain', category: 'Frozen Foods', purchase: 100, selling: 130, mrp: 145 },
            { name: 'Kwality Wall Mango Dolly', barcode: '8901056003141', brand: 'Kwality Wall', category: 'Frozen Foods', purchase: 15, selling: 22, mrp: 25 },
            { name: 'Colgate MaxFresh 150g', barcode: '8714789816623', brand: 'Colgate', category: 'Personal Care', purchase: 65, selling: 90, mrp: 100 },
            { name: 'Dettol Handwash 250ml', barcode: '6281006491084', brand: 'Dettol', category: 'Personal Care', purchase: 80, selling: 105, mrp: 120 },
            { name: 'Crocin Advance 500mg (15T)', barcode: '8906028020011', brand: 'GSK', category: 'Medicines', purchase: 28, selling: 38, mrp: 42 },
            { name: 'Maggi 2-Minute Noodles 70g', barcode: '8901030027411', brand: 'Nestle', category: 'Snacks', purchase: 12, selling: 16, mrp: 18 },
            { name: 'Heinz Tomato Ketchup 570g', barcode: '0057000020015', brand: 'Heinz', category: 'Condiments', purchase: 145, selling: 180, mrp: 200 }
        ];

        const productIds = {};
        for (const p of products) {
            const id = uuidv4();
            productIds[p.name] = id;
            await client.query(`
        INSERT INTO products (id, store_id, category_id, name, barcode, brand, purchase_price, selling_price, mrp)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        ON CONFLICT DO NOTHING
      `, [id, store1Id, catIds[p.category], p.name, p.barcode, p.brand, p.purchase, p.selling, p.mrp]);
        }

        // ─── Inventory Batches (spanning different expiry windows) ─────────────
        const today = new Date();
        const daysFromNow = (d) => {
            const dt = new Date(today);
            dt.setDate(dt.getDate() + d);
            return dt.toISOString().split('T')[0];
        };

        const batches = [
            // EXPIRED
            { product: 'Amul Gold Full Cream Milk 1L', batch: 'AMK-2024-001', expiry: daysFromNow(-2), qty: 5, status: 'expired', shelf: 0 },
            { product: 'Britannia NutriChoice Digestive', batch: 'BRI-2024-001', expiry: daysFromNow(-1), qty: 3, status: 'expired', shelf: 2 },
            // 1-3 DAYS
            { product: 'Mother Dairy Paneer 200g', batch: 'MDR-2024-002', expiry: daysFromNow(1), qty: 12, status: 'active', shelf: 0 },
            { product: 'English Oven White Bread 400g', batch: 'EO-2024-011', expiry: daysFromNow(2), qty: 8, status: 'active', shelf: 3 },
            { product: 'Kwality Wall Mango Dolly', batch: 'KW-2024-003', expiry: daysFromNow(3), qty: 20, status: 'active', shelf: 1 },
            // 4-7 DAYS
            { product: 'Tropicana Orange Juice 1L', batch: 'TRO-2024-015', expiry: daysFromNow(5), qty: 24, status: 'active', shelf: 4 },
            { product: 'Amul Gold Full Cream Milk 1L', batch: 'AMK-2024-999', expiry: daysFromNow(6), qty: 35, status: 'active', shelf: 0 },
            { product: 'Dettol Handwash 250ml', batch: 'DET-2024-044', expiry: daysFromNow(7), qty: 15, status: 'active', shelf: 5 },
            // 8-30 DAYS
            { product: 'Coca-Cola 2L', batch: 'CC-2024-201', expiry: daysFromNow(14), qty: 48, status: 'active', shelf: 4 },
            { product: 'Lays Classic Salted 100g', batch: 'LAY-2024-100', expiry: daysFromNow(21), qty: 60, status: 'active', shelf: 2 },
            { product: 'Crocin Advance 500mg (15T)', batch: 'CRO-2024-033', expiry: daysFromNow(25), qty: 40, status: 'active', shelf: 6 },
            { product: 'Maggi 2-Minute Noodles 70g', batch: 'MAG-2024-777', expiry: daysFromNow(28), qty: 100, status: 'active', shelf: 3 },
            // LONG EXPIRY (>30 days)
            { product: 'Heinz Tomato Ketchup 570g', batch: 'HNZ-2024-055', expiry: daysFromNow(90), qty: 30, status: 'active', shelf: 5 },
            { product: 'Nestle KitKat 4F 41.5g', batch: 'KIT-2024-322', expiry: daysFromNow(60), qty: 72, status: 'active', shelf: 1 },
            { product: 'Colgate MaxFresh 150g', batch: 'COL-2024-111', expiry: daysFromNow(180), qty: 50, status: 'active', shelf: 6 },
            { product: 'McCain French Fries 500g', batch: 'MCC-2024-088', expiry: daysFromNow(120), qty: 45, status: 'active', shelf: 6 }
        ];

        const batchIds = [];
        for (const b of batches) {
            const id = uuidv4();
            batchIds.push(id);
            await client.query(`
        INSERT INTO inventory_batches 
        (id, product_id, store_id, shelf_location_id, batch_number, expiry_date, quantity, original_quantity, status, added_by)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        ON CONFLICT DO NOTHING
      `, [id, productIds[b.product], store1Id, shelfIds[b.shelf], b.batch, b.expiry, b.qty, b.qty, b.status, adminId]);
        }

        // ─── Discount Suggestions ──────────────────────────────────────────────
        await client.query(`
      INSERT INTO discount_suggestions (id, batch_id, store_id, suggested_discount, reason, days_to_expiry, ai_confidence, status)
      VALUES 
      ($1, $2, $3, 30, 'Product expiring in 1 day - urgent clearance required', 1, 0.92, 'pending'),
      ($4, $5, $3, 20, 'Near expiry: 2 days remaining - recommend markdown', 2, 0.87, 'pending'),
      ($6, $7, $3, 15, 'Fast-moving item expiring in 5 days - moderate discount', 5, 0.75, 'pending')
      ON CONFLICT DO NOTHING
    `, [uuidv4(), batchIds[2], store1Id, uuidv4(), batchIds[3], uuidv4(), batchIds[5]]);

        // ─── Sample Notifications ──────────────────────────────────────────────
        await client.query(`
      INSERT INTO notifications (id, store_id, user_id, type, title, message, severity)
      VALUES 
      ($1, $2, $3, 'expiry_warning', '🚨 Items Expired in Store', '2 batches have expired: Amul Milk AMK-2024-001 (5 units), Britannia NutriChoice BRI-2024-001 (3 units)', 'expired'),
      ($4, $2, $3, 'expiry_warning', '⚠️ Critical: Items Expiring Today/Tomorrow', 'Mother Dairy Paneer (12 qty) expires tomorrow. Take immediate action.', 'critical'),
      ($5, $2, $3, 'discount_suggestion', '💡 AI Discount Recommendation', 'AI suggests 30% discount on Paneer MD-002 to clear 12 units before expiry', 'warning')
      ON CONFLICT DO NOTHING
    `, [uuidv4(), store1Id, adminId, uuidv4(), uuidv4()]);

        // ─── Sample Waste Records ──────────────────────────────────────────────
        await client.query(`
      INSERT INTO waste_records (id, store_id, product_id, quantity, unit_cost, total_cost, reason, disposed_by, disposed_at)
      VALUES 
      ($1, $2, $3, 4, 54, 216, 'expired', $4, NOW() - INTERVAL '2 days'),
      ($5, $2, $6, 2, 30, 60, 'damaged', $4, NOW() - INTERVAL '5 days'),
      ($7, $2, $8, 6, 90, 540, 'expired', $4, NOW() - INTERVAL '10 days')
      ON CONFLICT DO NOTHING
    `, [
            uuidv4(), store1Id, productIds['Amul Gold Full Cream Milk 1L'], adminId,
            uuidv4(), productIds['Britannia NutriChoice Digestive'],
            uuidv4(), productIds['Tropicana Orange Juice 1L']
        ]);

        // ─── Sample Audit Logs ─────────────────────────────────────────────────
        await client.query(`
      INSERT INTO audit_logs (id, store_id, user_id, action, entity_type, new_data)
      VALUES 
      ($1, $2, $3, 'BATCH_CREATED', 'inventory_batches', '{"batch":"AMK-2024-999","qty":35}'),
      ($4, $2, $3, 'LOGIN', 'users', '{"email":"admin@freshmart.in"}'),
      ($5, $2, $6, 'DISCOUNT_APPLIED', 'discount_suggestions', '{"discount":20,"batch":"EO-2024-011"}')
      ON CONFLICT DO NOTHING
    `, [uuidv4(), store1Id, adminId, uuidv4(), uuidv4(), managerId]);

        logger.info('🎉 Seed completed successfully!');
        logger.info('');
        logger.info('📋 Demo Login Credentials:');
        logger.info('  Admin:   admin@freshmart.in   / password123');
        logger.info('  Manager: manager@freshmart.in / password123');
        logger.info('  Staff:   staff@freshmart.in   / password123');
    } catch (error) {
        logger.error('❌ Seed failed:', error);
        throw error;
    } finally {
        client.release();
        await pool.end();
    }
}

seed().catch(() => process.exit(1));
