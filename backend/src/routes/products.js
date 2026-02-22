const express = require('express');
const router = express.Router();
const { getProducts, getProduct, createProduct, updateProduct, deleteProduct } = require('../controllers/productController');
const { authenticate, authorize } = require('../middleware/auth');
const { auditLog } = require('../middleware/audit');

router.use(authenticate);

router.get('/', getProducts);
router.get('/:id', getProduct);
router.post('/', auditLog('product'), createProduct);
router.put('/:id', auditLog('product'), updateProduct);
router.delete('/:id', authorize('admin', 'manager'), deleteProduct);

module.exports = router;
