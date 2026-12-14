// /api/wishlist — danh sách yêu thích của khách
const router = require('express').Router();
const { requireLogin, requireRole } = require('../middleware/auth');
const wishlist = require('../controllers/wishlist.controller');

router.use(requireLogin, requireRole('customer'));

router.get('/', wishlist.getWishlist);
router.post('/', wishlist.addToWishlist);
router.delete('/:productId', wishlist.removeFromWishlist);

module.exports = router;
