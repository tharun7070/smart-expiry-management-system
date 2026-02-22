/**
 * Main API Router
 * Aggregates all v1 API routes
 */

const express = require('express');
const router = express.Router();

const authRoutes = require('./auth');
const inventoryRoutes = require('./inventory');
const productRoutes = require('./products');
const dashboardRoutes = require('./dashboard');
const notificationRoutes = require('./notifications');
const userRoutes = require('./users');
const categoryRoutes = require('./categories');
const storeRoutes = require('./stores');

// Mount all routes
router.use('/auth', authRoutes);
router.use('/inventory', inventoryRoutes);
router.use('/products', productRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/notifications', notificationRoutes);
router.use('/users', userRoutes);
router.use('/categories', categoryRoutes);
router.use('/stores', storeRoutes);

// API info
router.get('/', (req, res) => {
    res.json({
        name: 'Smart Expiry Management API',
        version: '1.0.0',
        endpoints: [
            'POST /api/v1/auth/login',
            'POST /api/v1/auth/refresh',
            'POST /api/v1/auth/logout',
            'GET  /api/v1/auth/me',
            'GET  /api/v1/dashboard/summary',
            'GET  /api/v1/dashboard/heatmap',
            'GET  /api/v1/dashboard/trends',
            'GET  /api/v1/dashboard/risk-board',
            'GET  /api/v1/inventory',
            'POST /api/v1/inventory',
            'GET  /api/v1/inventory/scan/:barcode',
            'GET  /api/v1/products',
            'POST /api/v1/products',
            'GET  /api/v1/notifications',
            'GET  /api/v1/notifications/discounts',
            'GET  /api/v1/users',
            'GET  /api/v1/categories'
        ]
    });
});

module.exports = router;
