// /api/addresses — sổ địa chỉ của khách hàng
const router = require('express').Router();
const { requireLogin, requireRole } = require('../middleware/auth');
const address = require('../controllers/address.controller');

// Mọi API trong file này đều yêu cầu đăng nhập với vai trò khách hàng
router.use(requireLogin, requireRole('customer'));

router.get('/', address.list);
router.post('/', address.create);
router.put('/:id', address.update);
router.delete('/:id', address.remove);
router.patch('/:id/default', address.setDefault);

module.exports = router;
