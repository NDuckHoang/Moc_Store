// /api/users — quản lý khách hàng và tài khoản nhân viên (chỉ nhân viên)
const router = require('express').Router();
const { requireLogin, requireRole } = require('../middleware/auth');
const user = require('../controllers/user.controller');

router.use(requireLogin, requireRole('staff'));

router.get('/', user.list);
router.post('/', user.createStaff);
router.patch('/:id/status', user.setStatus);

module.exports = router;
