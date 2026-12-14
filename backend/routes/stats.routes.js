// /api/stats — thống kê cho nhân viên
const router = require('express').Router();
const { requireLogin, requireRole } = require('../middleware/auth');
const stats = require('../controllers/stats.controller');

router.get('/', requireLogin, requireRole('staff'), stats.getStats);

module.exports = router;
