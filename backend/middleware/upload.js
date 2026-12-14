// Cấu hình upload ảnh sản phẩm bằng multer: lưu vào backend/uploads/, tối đa 2MB, chỉ nhận ảnh.
const path = require('path');
const multer = require('multer');
const { httpError } = require('../utils/helpers');

const upload = multer({
  storage: multer.diskStorage({
    destination: path.join(__dirname, '..', 'uploads'),
    // Đặt tên mới theo thời gian + số ngẫu nhiên để không trùng tên và không phụ thuộc tên file người dùng gửi
    filename: (req, file, cb) => {
      cb(null, Date.now() + '-' + Math.round(Math.random() * 1e6) + path.extname(file.originalname).toLowerCase());
    },
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype);
    cb(ok ? null : httpError(400, 'Chỉ chấp nhận ảnh JPG, PNG hoặc WEBP'), ok);
  },
});

module.exports = upload;
