// /api/imports — phiếu nhập kho (chỉ nhân viên)
const router = require('express').Router();
const { requireLogin, requireRole } = require('../middleware/auth');
const stockImport = require('../controllers/import.controller');

router.use(requireLogin, requireRole('staff'));

router.get('/', stockImport.list);
router.post('/', stockImport.create);

module.exports = router;
