// Điểm khởi động backend: đọc .env, cấu hình Express, gắn các route API và xử lý lỗi tập trung.
require('dotenv').config({ quiet: true }); // nạp biến môi trường từ file .env vào process.env

const path = require('path');
const express = require('express');

if (!process.env.JWT_SECRET) {
  console.error('Thiếu JWT_SECRET trong file .env');
  process.exit(1);
}

const app = express();
app.use(express.json());

// Ảnh sản phẩm: http://localhost:5000/uploads/<tên file>
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Mỗi nhóm chức năng một file route. Thêm chức năng mới = thêm 1 file route + 1 dòng ở đây.
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/addresses', require('./routes/address.routes'));
app.use('/api/categories', require('./routes/category.routes'));
app.use('/api/products', require('./routes/product.routes'));
app.use('/api/imports', require('./routes/import.routes'));
app.use('/api/adjustments', require('./routes/adjustment.routes'));
app.use('/api/users', require('./routes/user.routes'));
app.use('/api/cart', require('./routes/cart.routes'));
app.use('/api/wishlist', require('./routes/wishlist.routes'));
app.use('/api/coupons', require('./routes/coupon.routes'));
app.use('/api/locations', require('./routes/location.routes'));
app.use('/api/orders', require('./routes/order.routes'));
app.use('/api/stats', require('./routes/stats.routes'));

// Không khớp API nào
app.use('/api', (req, res) => {
  res.status(404).json({ message: 'Không tìm thấy API' });
});

// Xử lý lỗi tập trung. Express 5 tự chuyển lỗi của các hàm async về đây.
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Dữ liệu gửi lên không phải JSON hợp lệ' });
  }
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ message: 'Ảnh tối đa 2MB' });
  }
  if (err.status) {
    // Lỗi nghiệp vụ do code ném ra bằng httpError()
    return res.status(err.status).json({ message: err.message, errors: err.errors });
  }
  // Lưới an toàn: controller đã kiểm tra trùng trước, nhưng 2 request đồng thời vẫn có thể bị ràng buộc UNIQUE chặn
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ message: 'Dữ liệu đã tồn tại' });
  }
  console.error(err);
  res.status(500).json({ message: 'Lỗi máy chủ, vui lòng thử lại sau' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, (err) => {
  if (err) throw err; // vd cổng đã bị chiếm: dừng hẳn và báo lỗi
  console.log(`Backend chạy tại http://localhost:${PORT}`);
});
