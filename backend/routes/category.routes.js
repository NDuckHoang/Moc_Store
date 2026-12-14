// /api/categories — danh mục: ai cũng xem được danh mục đang hiện; nhân viên thêm, sửa, ẩn/hiện, xóa
const router = require('express').Router();
const { requireLogin, requireRole } = require('../middleware/auth');
const category = require('../controllers/category.controller');

const staffOnly = [requireLogin, requireRole('staff')];

router.get('/', category.list);
router.get('/manage', staffOnly, category.listAll);
router.post('/', staffOnly, category.create);
router.put('/:id', staffOnly, category.update);
router.patch('/:id/status', staffOnly, category.setStatus);
router.delete('/:id', staffOnly, category.remove);

module.exports = router;
