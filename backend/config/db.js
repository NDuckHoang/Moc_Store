// Kết nối MySQL dùng chung. Thông tin kết nối đọc từ file .env (không viết cứng trong code).
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  // Trả DATE/DATETIME dạng chuỗi 'YYYY-MM-DD HH:mm:ss' để không bị lệch múi giờ khi đổi sang JSON
  dateStrings: true,
  // SUM()/COUNT() có thể trả về kiểu DECIMAL; bật cờ này để nhận về số thay vì chuỗi
  decimalNumbers: true,
  connectionLimit: 10,
  // MySQL 8 (caching_sha2_password): sau khi MySQL khởi động lại, lần đăng nhập đầu cần lấy public key
  // của server để mã hóa mật khẩu. DB chạy trên chính máy này (localhost) nên cho phép là an toàn.
  allowPublicKeyRetrieval: true,
});

module.exports = pool;
