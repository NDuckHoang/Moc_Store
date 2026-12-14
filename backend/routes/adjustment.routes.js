// /api/adjustments — phiếu điều chỉnh kho (chỉ nhân viên)
const router = require('express').Router();
const { requireLogin, requireRole } = require('../middleware/auth');
const adjustment = require('../controllers/adjustment.controller');

router.use(requireLogin, requireRole('staff'));

router.get('/', adjustment.list);
router.post('/', adjustment.create);

module.exports = router;
