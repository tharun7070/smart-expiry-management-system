const express = require('express');
const router = express.Router();
const { getNotifications, markRead, getDiscountSuggestions, applyDiscount } = require('../controllers/notificationController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

router.get('/', getNotifications);
router.patch('/mark-read', markRead);
router.get('/discounts', getDiscountSuggestions);
router.patch('/discounts/:id', authorize('admin', 'manager'), applyDiscount);

module.exports = router;
