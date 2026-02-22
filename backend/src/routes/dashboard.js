const express = require('express');
const router = express.Router();
const { getSummary, getHeatmap, getTrends, getRiskBoard, getWasteReport } = require('../controllers/dashboardController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

router.get('/summary', getSummary);
router.get('/heatmap', getHeatmap);
router.get('/trends', getTrends);
router.get('/risk-board', getRiskBoard);
router.get('/waste-report', getWasteReport);

module.exports = router;
