// /api/products — sản phẩm: khách xem sản phẩm đang bán, nhân viên quản lý tất cả
const router = require('express').Router();
const { requireLogin, requireRole, optionalLogin } = require('../middleware/auth');
const upload = require('../middleware/upload');
const product = require('../controllers/product.controller');
const review = require('../controllers/review.controller');

const staffOnly = [requireLogin, requireRole('staff')];

router.get('/', product.listActive);
// '/manage' phải khai báo TRƯỚC '/:id', nếu không Express sẽ hiểu 'manage' là một id
router.get('/manage', staffOnly, product.listAll);
router.get('/manage/:id', staffOnly, product.getAny);
router.get('/:id', product.getActive);
// upload.single('image'): đọc form multipart, lưu file ở trường 'image' (nếu có)
router.post('/', staffOnly, upload.single('image'), product.create);
router.put('/:id', staffOnly, upload.single('image'), product.update);
router.patch('/:id/status', staffOnly, product.setStatus);
// Ảnh phụ (thư viện ảnh)
router.post('/:id/images', staffOnly, upload.single('image'), product.addImage);
router.delete('/:id/images/:imageId', staffOnly, product.removeImage);
// Đánh giá: ai cũng xem được; chỉ khách đã nhận hàng mới viết được
router.get('/:id/reviews', optionalLogin, review.listReviews);
router.post('/:id/reviews', requireLogin, requireRole('customer'), review.saveReview);

module.exports = router;
