// /api/locations — danh mục tỉnh/thành và phường/xã (công khai, dùng cho form địa chỉ)
const router = require('express').Router();
const { listProvinces, listWards } = require('../utils/locations');

router.get('/provinces', (req, res) => res.json({ data: listProvinces() }));

router.get('/provinces/:code/wards', (req, res) => {
  const wards = listWards(req.params.code);
  if (!wards) return res.status(404).json({ message: 'Không tìm thấy tỉnh/thành phố' });
  res.json({ data: wards });
});

module.exports = router;
