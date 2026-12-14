// /api/orders — đặt hàng, xem đơn, hủy đơn, cập nhật trạng thái
const router = require('express').Router();
const { requireLogin, requireRole } = require('../middleware/auth');
const order = require('../controllers/order.controller');

router.use(requireLogin); // mọi API đơn hàng đều cần đăng nhập

router.post('/preview', requireRole('customer'), order.previewOrder); // xem trước tiền hàng, phí ship, giảm giá
router.post('/', requireRole('customer'), order.placeOrder);
router.get('/', order.list);          // khách: đơn của mình | nhân viên: tất cả, có bộ lọc
router.get('/:id', order.getDetail);  // khách chỉ xem được đơn của mình
router.patch('/:id/cancel', order.cancel);  // khách: đơn của mình khi chờ xác nhận | nhân viên: kèm lý do
router.patch('/:id/status', requireRole('staff'), order.updateStatus);

module.exports = router;
