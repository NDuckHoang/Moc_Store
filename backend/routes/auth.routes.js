// /api/auth — đăng ký, đăng nhập, hồ sơ cá nhân, mật khẩu
const router = require('express').Router();
const { requireLogin } = require('../middleware/auth');
const auth = require('../controllers/auth.controller');

router.post('/register', auth.register);
router.post('/login', auth.login);
router.get('/me', requireLogin, auth.getMe);
router.put('/me', requireLogin, auth.updateMe);
router.put('/password', requireLogin, auth.changePassword);
router.post('/forgot-password', auth.forgotPassword);
router.post('/reset-password', auth.resetPassword);

module.exports = router;
