// /api/cart — giỏ hàng của khách (lưu trong MySQL)
const router = require('express').Router();
const { requireLogin, requireRole } = require('../middleware/auth');
const cart = require('../controllers/cart.controller');

router.use(requireLogin, requireRole('customer'));

router.get('/', cart.getCart);
router.post('/', cart.addItem);
router.put('/:productId', cart.updateQuantity);
router.delete('/:productId', cart.removeItem);
router.delete('/', cart.clearCart);

module.exports = router;
