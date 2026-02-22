/**
 * Database Migration Script
 * Creates all tables for the Smart Expiry Management System
 * Run: node src/database/migrate.js
 */

require('dotenv').config();
const { pool } = require('../config/database');
const logger = require('../config/logger');

const migrations = [
    // ─── Stores ───────────────────────────────────────────────────────────────
    `CREATE TABLE IF NOT EXISTS stores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    code VARCHAR(50) UNIQUE NOT NULL,
    address TEXT,
    city VARCHAR(100),
    country VARCHAR(100) DEFAULT 'India',
    phone VARCHAR(20),
    email VARCHAR(255),
    timezone VARCHAR(50) DEFAULT 'Asia/Kolkata',
    currency VARCHAR(10) DEFAULT 'INR',
    settings JSONB DEFAULT '{}',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
  )`,

    // ─── Users ────────────────────────────────────────────────────────────────
    `CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id UUID REFERENCES stores(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'staff' CHECK (role IN ('admin','manager','staff')),
    phone VARCHAR(20),
    language VARCHAR(10) DEFAULT 'en',
    avatar_url TEXT,
    last_login TIMESTAMPTZ,
    is_active BOOLEAN DEFAULT true,
    email_verified BOOLEAN DEFAULT false,
    notification_preferences JSONB DEFAULT '{"email":true,"push":true,"sms":false}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
  )`,

    // ─── Refresh Tokens ───────────────────────────────────────────────────────
    `CREATE TABLE IF NOT EXISTS refresh_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    token TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
  )`,

    // ─── Categories ───────────────────────────────────────────────────────────
    `CREATE TABLE IF NOT EXISTS categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id UUID REFERENCES stores(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    color VARCHAR(20) DEFAULT '#6366f1',
    icon VARCHAR(50) DEFAULT 'box',
    created_at TIMESTAMPTZ DEFAULT NOW()
  )`,

    // ─── Products ─────────────────────────────────────────────────────────────
    `CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id UUID REFERENCES stores(id) ON DELETE CASCADE,
    category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
    name VARCHAR(500) NOT NULL,
    barcode VARCHAR(100),
    sku VARCHAR(100),
    description TEXT,
    brand VARCHAR(255),
    unit VARCHAR(50) DEFAULT 'piece',
    purchase_price DECIMAL(12,2) DEFAULT 0,
    selling_price DECIMAL(12,2) DEFAULT 0,
    mrp DECIMAL(12,2) DEFAULT 0,
    image_url TEXT,
    tags TEXT[],
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
  )`,

    // ─── Shelf Locations ──────────────────────────────────────────────────────
    `CREATE TABLE IF NOT EXISTS shelf_locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id UUID REFERENCES stores(id) ON DELETE CASCADE,
    aisle VARCHAR(50),
    rack VARCHAR(50),
    shelf VARCHAR(50),
    bin VARCHAR(50),
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
  )`,

    // ─── Inventory Batches ────────────────────────────────────────────────────
    `CREATE TABLE IF NOT EXISTS inventory_batches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID REFERENCES products(id) ON DELETE CASCADE,
    store_id UUID REFERENCES stores(id) ON DELETE CASCADE,
    shelf_location_id UUID REFERENCES shelf_locations(id) ON DELETE SET NULL,
    batch_number VARCHAR(100),
    manufacture_date DATE,
    expiry_date DATE NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 0,
    original_quantity INTEGER NOT NULL DEFAULT 0,
    purchase_price DECIMAL(12,2) DEFAULT 0,
    selling_price DECIMAL(12,2) DEFAULT 0,
    discount_percentage DECIMAL(5,2) DEFAULT 0,
    status VARCHAR(30) DEFAULT 'active' CHECK (status IN ('active','expired','disposed','sold_out','recalled')),
    notes TEXT,
    supplier VARCHAR(255),
    temperature_min DECIMAL(5,2),
    temperature_max DECIMAL(5,2),
    added_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
  )`,

    // ─── Notifications ────────────────────────────────────────────────────────
    `CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id UUID REFERENCES stores(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    batch_id UUID REFERENCES inventory_batches(id) ON DELETE SET NULL,
    type VARCHAR(50) NOT NULL,
    title VARCHAR(500) NOT NULL,
    message TEXT NOT NULL,
    severity VARCHAR(20) DEFAULT 'info' CHECK (severity IN ('info','warning','critical','expired')),
    is_read BOOLEAN DEFAULT false,
    channels TEXT[] DEFAULT '{"in_app"}',
    sent_at TIMESTAMPTZ,
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
  )`,

    // ─── Discount Suggestions ─────────────────────────────────────────────────
    `CREATE TABLE IF NOT EXISTS discount_suggestions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id UUID REFERENCES inventory_batches(id) ON DELETE CASCADE,
    store_id UUID REFERENCES stores(id) ON DELETE CASCADE,
    suggested_discount DECIMAL(5,2) NOT NULL,
    reason TEXT,
    days_to_expiry INTEGER,
    ai_confidence DECIMAL(5,2),
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending','applied','rejected','expired')),
    applied_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
  )`,

    // ─── Waste Records ────────────────────────────────────────────────────────
    `CREATE TABLE IF NOT EXISTS waste_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id UUID REFERENCES inventory_batches(id) ON DELETE SET NULL,
    store_id UUID REFERENCES stores(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id) ON DELETE SET NULL,
    quantity INTEGER NOT NULL,
    unit_cost DECIMAL(12,2) DEFAULT 0,
    total_cost DECIMAL(12,2) DEFAULT 0,
    reason VARCHAR(100),
    disposed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    disposed_at TIMESTAMPTZ DEFAULT NOW(),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
  )`,

    // ─── Audit Logs ───────────────────────────────────────────────────────────
    `CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id UUID REFERENCES stores(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50),
    entity_id UUID,
    old_data JSONB,
    new_data JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
  )`,

    // ─── Temperature Readings (IoT) ───────────────────────────────────────────
    `CREATE TABLE IF NOT EXISTS temperature_readings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id UUID REFERENCES stores(id) ON DELETE CASCADE,
    shelf_location_id UUID REFERENCES shelf_locations(id) ON DELETE SET NULL,
    device_id VARCHAR(100),
    temperature DECIMAL(5,2) NOT NULL,
    humidity DECIMAL(5,2),
    alert_triggered BOOLEAN DEFAULT false,
    recorded_at TIMESTAMPTZ DEFAULT NOW()
  )`,

    // ─── Indexes for performance ──────────────────────────────────────────────
    `CREATE INDEX IF NOT EXISTS idx_inventory_expiry_date ON inventory_batches(expiry_date)`,
    `CREATE INDEX IF NOT EXISTS idx_inventory_store ON inventory_batches(store_id)`,
    `CREATE INDEX IF NOT EXISTS idx_inventory_status ON inventory_batches(status)`,
    `CREATE INDEX IF NOT EXISTS idx_inventory_product ON inventory_batches(product_id)`,
    `CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(barcode)`,
    `CREATE INDEX IF NOT EXISTS idx_products_store ON products(store_id)`,
    `CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id)`,
    `CREATE INDEX IF NOT EXISTS idx_notifications_store ON notifications(store_id)`,
    `CREATE INDEX IF NOT EXISTS idx_audit_store ON audit_logs(store_id)`,
    `CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at)`,

    // ─── Updated_at trigger function ──────────────────────────────────────────
    `CREATE OR REPLACE FUNCTION update_updated_at_column()
   RETURNS TRIGGER AS $$
   BEGIN
     NEW.updated_at = NOW();
     RETURN NEW;
   END;
   $$ language 'plpgsql'`,

    // ─── Apply triggers ───────────────────────────────────────────────────────
    `DROP TRIGGER IF EXISTS update_stores_updated_at ON stores`,
    `CREATE TRIGGER update_stores_updated_at BEFORE UPDATE ON stores 
   FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()`,

    `DROP TRIGGER IF EXISTS update_users_updated_at ON users`,
    `CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users 
   FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()`,

    `DROP TRIGGER IF EXISTS update_products_updated_at ON products`,
    `CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products 
   FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()`,

    `DROP TRIGGER IF EXISTS update_inventory_updated_at ON inventory_batches`,
    `CREATE TRIGGER update_inventory_updated_at BEFORE UPDATE ON inventory_batches 
   FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()`
];

async function migrate() {
    const client = await pool.connect();
    try {
        logger.info('🔄 Starting database migration...');

        for (let i = 0; i < migrations.length; i++) {
            await client.query(migrations[i]);
            logger.info(`✅ Migration ${i + 1}/${migrations.length} completed`);
        }

        logger.info('🎉 All migrations completed successfully!');
    } catch (error) {
        logger.error('❌ Migration failed:', error);
        throw error;
    } finally {
        client.release();
        await pool.end();
    }
}

migrate().catch(() => process.exit(1));
