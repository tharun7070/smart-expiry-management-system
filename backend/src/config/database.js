/**
 * Database Configuration
 * PostgreSQL connection pool using pg library
 */

const { Pool } = require('pg');
const logger = require('./logger');

// Create connection pool
const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 5432,
    database: process.env.DB_NAME || 'expiry_management',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    max: 20,               // Maximum connections in pool
    idleTimeoutMillis: 30000,   // Close idle connections after 30s
    connectionTimeoutMillis: 10000, // Fail if cannot connect in 10s
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// Log pool events
pool.on('connect', () => {
    logger.debug('New database connection established');
});

pool.on('error', (err) => {
    logger.error('Unexpected database pool error:', err);
});

/**
 * Test database connectivity
 */
const connectDB = async () => {
    const client = await pool.connect();
    try {
        const result = await client.query('SELECT NOW() as current_time');
        logger.info(`Database connected at: ${result.rows[0].current_time}`);
    } finally {
        client.release();
    }
};

/**
 * Execute a query with error handling
 * @param {string} text - SQL query string
 * @param {Array} params - Query parameters 
 */
const query = async (text, params) => {
    const start = Date.now();
    try {
        const res = await pool.query(text, params);
        const duration = Date.now() - start;
        logger.debug(`Query executed in ${duration}ms | rows: ${res.rowCount}`);
        return res;
    } catch (error) {
        logger.error('Database query error:', { text, error: error.message });
        throw error;
    }
};

/**
 * Get a client from the pool for transactions
 */
const getClient = async () => {
    const client = await pool.connect();
    const originalRelease = client.release.bind(client);

    // Auto-release after 5 seconds to prevent connection leaks
    const timeout = setTimeout(() => {
        logger.warn('Client has been checked out for more than 5 seconds!');
        client.release();
    }, 5000);

    client.release = () => {
        clearTimeout(timeout);
        originalRelease();
    };

    return client;
};

module.exports = { pool, connectDB, query, getClient };
