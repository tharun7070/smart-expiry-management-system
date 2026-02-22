const express = require('express');
const router = express.Router();
const { getUsers, createUser, updateUser, getAuditLogs } = require('../controllers/userController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);
router.use(authorize('admin', 'manager'));

router.get('/', getUsers);
router.post('/', authorize('admin'), createUser);
router.put('/:id', updateUser);
router.get('/audit-logs', getAuditLogs);

module.exports = router;
