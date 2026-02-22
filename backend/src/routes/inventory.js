const express = require('express');
const router = express.Router();
const {
    getInventory, getBatch, createBatch, updateBatch, disposeBatch, scanBarcode, bulkImport
} = require('../controllers/inventoryController');
const { authenticate, authorize } = require('../middleware/auth');
const { auditLog } = require('../middleware/audit');

router.use(authenticate);

router.get('/', getInventory);
router.get('/scan/:barcode', scanBarcode);
router.get('/:id', getBatch);
router.post('/', auditLog('inventory'), createBatch);
router.post('/bulk-import', authorize('admin', 'manager'), auditLog('inventory_bulk'), bulkImport);
router.put('/:id', auditLog('inventory'), updateBatch);
router.delete('/:id', authorize('admin', 'manager'), auditLog('inventory_dispose'), disposeBatch);

module.exports = router;
