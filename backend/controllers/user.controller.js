// Quản lý tài khoản (nhân viên): xem khách hàng, tạo tài khoản nhân viên, khóa / mở khóa tài khoản.
const bcrypt = require('bcrypt');
const pool = require('../config/db');
const { sendValidationErrors, EMAIL_REGEX } = require('../utils/helpers');
const { validateProfile } = require('./auth.controller');

// GET /api/users?role=customer|staff&q= — q tìm theo tên, email hoặc số điện thoại.
// Khách hàng kèm số đơn và tổng chi tiêu (chỉ tính đơn Hoàn thành, giống doanh thu).
async function list(req, res) {
  const role = req.query.role === 'staff' ? 'staff' : 'customer';
  const params = [role];
  let search = '';
  const q = String(req.query.q || '').trim();
  if (q) {
    search = 'AND (u.full_name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)';
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  const [rows] = await pool.query(
    `SELECT u.id, u.email, u.full_name, u.phone, u.is_active, u.created_at,
            COUNT(o.id) AS order_count,
            COALESCE(SUM(IF(o.status = 'Hoàn thành', o.total_amount, 0)), 0) AS total_spent,
            MAX(o.created_at) AS last_order_at
     FROM users u LEFT JOIN orders o ON o.user_id = u.id
     WHERE u.role = ? ${search}
     GROUP BY u.id
     ORDER BY u.created_at DESC, u.id DESC`,
    params
  );
  res.json({ data: rows });
}

// POST /api/users { email, password, full_name, phone } — tạo tài khoản NHÂN VIÊN.
// Khách không thể tự có quyền này: đăng ký công khai luôn tạo 'customer', API này chỉ nhân viên gọi được.
async function createStaff(req, res) {
  const errors = {};
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const { fullName, phone } = validateProfile(req.body, errors);
  if (!EMAIL_REGEX.test(email) || email.length > 100) errors.email = 'Email không hợp lệ';
  if (password.length < 6) errors.password = 'Mật khẩu tối thiểu 6 ký tự';
  if (sendValidationErrors(res, errors)) return;

  const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
  if (existing.length > 0) {
    return res.status(409).json({ message: 'Email đã được sử dụng', errors: { email: 'Email đã được sử dụng' } });
  }
  const [result] = await pool.query(
    "INSERT INTO users (email, password_hash, full_name, phone, role) VALUES (?, ?, ?, ?, 'staff')",
    [email, await bcrypt.hash(password, 10), fullName, phone]
  );
  res.status(201).json({ data: { id: result.insertId } });
}

// PATCH /api/users/:id/status { is_active: true|false } — khóa / mở khóa.
// Bị khóa: không đăng nhập được, token đang dùng bị từ chối ngay ở request kế tiếp (middleware/auth.js).
// Đơn hàng, lịch sử của tài khoản vẫn giữ nguyên.
async function setStatus(req, res) {
  if (typeof req.body.is_active !== 'boolean') {
    return res.status(400).json({ message: 'is_active phải là true hoặc false' });
  }
  if (Number(req.params.id) === req.user.id) {
    return res.status(400).json({ message: 'Không thể tự khóa tài khoản của chính mình' });
  }
  const [result] = await pool.query('UPDATE users SET is_active = ? WHERE id = ?', [req.body.is_active ? 1 : 0, req.params.id]);
  if (result.affectedRows === 0) return res.status(404).json({ message: 'Không tìm thấy tài khoản' });
  res.json({ data: { id: Number(req.params.id), is_active: req.body.is_active ? 1 : 0 } });
}

module.exports = { list, createStaff, setStatus };
