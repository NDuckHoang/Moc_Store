// /api/coupons — quản lý mã giảm giá (chỉ nhân viên)
const router = require('express').Router();
const { requireLogin, requireRole } = require('../middleware/auth');
const coupon = require('../controllers/coupon.controller');

router.use(requireLogin, requireRole('staff'));

router.get('/', coupon.list);
router.post('/', coupon.create);
router.put('/:id', coupon.update);
router.patch('/:id/status', coupon.setStatus);

module.exports = router;
