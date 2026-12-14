// Đăng ký, đăng nhập, hồ sơ cá nhân, đổi mật khẩu và quên mật khẩu.
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { sendValidationErrors, transaction, httpError, EMAIL_REGEX, PHONE_REGEX } = require('../utils/helpers');
const { sendMailInBackground } = require('../utils/mailer');
const { passwordResetEmail, passwordChangedEmail } = require('../utils/emails');

const RESET_TOKEN_MINUTES = 30;
const MIN_PASSWORD = 6;

// Token chỉ chứa id và role (không chứa thông tin nhạy cảm), hết hạn sau JWT_EXPIRES_IN
function signToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
}

// Chỉ lưu mã băm SHA-256 của token đặt lại mật khẩu: lộ CSDL cũng không dùng được link
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

// Kiểm tra họ tên + số điện thoại (dùng chung cho đăng ký và sửa hồ sơ)
function validateProfile(body, errors) {
  const fullName = String(body.full_name || '').trim();
  const phone = String(body.phone || '').trim();
  if (!fullName) errors.full_name = 'Vui lòng nhập họ tên';
  else if (fullName.length > 100) errors.full_name = 'Họ tên tối đa 100 ký tự';
  if (!PHONE_REGEX.test(phone)) errors.phone = 'Số điện thoại phải gồm 10 chữ số, bắt đầu bằng 0';
  return { fullName, phone };
}

// Thông tin người dùng trả về cho front-end (không bao giờ trả password_hash)
async function findUserById(id) {
  const [rows] = await pool.query('SELECT id, email, full_name, phone, role FROM users WHERE id = ?', [id]);
  return rows[0];
}

// POST /api/auth/register
// Luôn tạo vai trò 'customer' và bỏ qua mọi trường role client gửi lên,
// để không ai tự đăng ký thành nhân viên.
async function register(req, res) {
  const errors = {};
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const { fullName, phone } = validateProfile(req.body, errors);
  if (!EMAIL_REGEX.test(email) || email.length > 100) errors.email = 'Email không hợp lệ';
  if (password.length < MIN_PASSWORD) errors.password = 'Mật khẩu tối thiểu 6 ký tự';
  if (sendValidationErrors(res, errors)) return;

  const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
  if (existing.length > 0) {
    return res.status(409).json({ message: 'Email đã được sử dụng', errors: { email: 'Email đã được sử dụng' } });
  }

  // Băm mật khẩu với cost = 10 (bcrypt tự sinh salt ngẫu nhiên)
  const passwordHash = await bcrypt.hash(password, 10);
  const [result] = await pool.query(
    "INSERT INTO users (email, password_hash, full_name, phone, role) VALUES (?, ?, ?, ?, 'customer')",
    [email, passwordHash, fullName, phone]
  );
  res.status(201).json({ data: { id: result.insertId } });
}

// POST /api/auth/login — đúng email + mật khẩu thì cấp JWT
async function login(req, res) {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!email || !password) {
    return res.status(400).json({ message: 'Vui lòng nhập email và mật khẩu' });
  }

  const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
  const user = rows[0];
  // Cùng một thông báo cho sai email và sai mật khẩu để không lộ email nào đã đăng ký
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ message: 'Email hoặc mật khẩu không đúng' });
  }
  if (!user.is_active) {
    return res.status(403).json({ message: 'Tài khoản đã bị khóa, vui lòng liên hệ cửa hàng' });
  }

  res.json({ data: { token: signToken(user), user: await findUserById(user.id) } });
}

// GET /api/auth/me — front-end gọi khi tải trang để lấy thông tin người đang đăng nhập
async function getMe(req, res) {
  const user = await findUserById(req.user.id);
  if (!user) return res.status(401).json({ message: 'Tài khoản không còn tồn tại' });
  res.json({ data: user });
}

// PUT /api/auth/me — sửa họ tên, số điện thoại
async function updateMe(req, res) {
  const errors = {};
  const { fullName, phone } = validateProfile(req.body, errors);
  if (sendValidationErrors(res, errors)) return;

  await pool.query('UPDATE users SET full_name = ?, phone = ? WHERE id = ?', [fullName, phone, req.user.id]);
  res.json({ data: await findUserById(req.user.id) });
}

// PUT /api/auth/password { current_password, new_password } — đổi mật khẩu khi đang đăng nhập
async function changePassword(req, res) {
  const currentPassword = String(req.body.current_password || '');
  const newPassword = String(req.body.new_password || '');
  const errors = {};
  if (!currentPassword) errors.current_password = 'Vui lòng nhập mật khẩu hiện tại';
  if (newPassword.length < MIN_PASSWORD) errors.new_password = 'Mật khẩu mới tối thiểu 6 ký tự';
  else if (newPassword === currentPassword) errors.new_password = 'Mật khẩu mới phải khác mật khẩu hiện tại';
  if (sendValidationErrors(res, errors)) return;

  const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.user.id]);
  const user = rows[0];
  if (!(await bcrypt.compare(currentPassword, user.password_hash))) {
    return res.status(400).json({ message: 'Mật khẩu hiện tại không đúng', errors: { current_password: 'Mật khẩu hiện tại không đúng' } });
  }

  // password_changed_at = NOW() làm mọi token cũ hết hiệu lực (xem middleware/auth.js)
  await pool.query('UPDATE users SET password_hash = ?, password_changed_at = NOW() WHERE id = ?',
    [await bcrypt.hash(newPassword, 10), user.id]);
  sendMailInBackground({ to: user.email, ...passwordChangedEmail(user.full_name) });
  // Cấp token mới để chính thiết bị này vẫn đăng nhập
  res.json({ data: { token: signToken(user) } });
}

// POST /api/auth/forgot-password { email } — gửi link đặt lại mật khẩu qua email.
// Luôn trả CÙNG một thông báo dù email có tồn tại hay không, để không lộ email nào đã đăng ký.
async function forgotPassword(req, res) {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!EMAIL_REGEX.test(email)) {
    return res.status(400).json({ message: 'Email không hợp lệ', errors: { email: 'Email không hợp lệ' } });
  }
  const message = 'Nếu email đã đăng ký, chúng tôi đã gửi link đặt lại mật khẩu. Vui lòng kiểm tra hộp thư.';

  const [users] = await pool.query('SELECT id, full_name FROM users WHERE email = ? AND is_active = 1', [email]);
  const user = users[0];
  if (user) {
    // Chống gửi dồn dập: mỗi tài khoản tối đa 1 email / phút
    const [recent] = await pool.query(
      'SELECT id FROM password_resets WHERE user_id = ? AND created_at > NOW() - INTERVAL 1 MINUTE', [user.id]);
    if (recent.length === 0) {
      const token = crypto.randomBytes(32).toString('hex'); // 64 ký tự ngẫu nhiên, không đoán được
      await pool.query(
        'INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, NOW() + INTERVAL ? MINUTE)',
        [user.id, hashToken(token), RESET_TOKEN_MINUTES]);
      sendMailInBackground({ to: email, ...passwordResetEmail(user.full_name, token, RESET_TOKEN_MINUTES) });
    }
  }
  res.json({ message });
}

// POST /api/auth/reset-password { token, password } — đặt mật khẩu mới bằng link trong email
async function resetPassword(req, res) {
  const token = String(req.body.token || '');
  const password = String(req.body.password || '');
  if (password.length < MIN_PASSWORD) {
    return res.status(400).json({ message: 'Mật khẩu mới tối thiểu 6 ký tự', errors: { password: 'Mật khẩu mới tối thiểu 6 ký tự' } });
  }
  const passwordHash = await bcrypt.hash(password, 10);

  const user = await transaction(async (conn) => {
    // Token phải: đúng, chưa dùng, chưa hết hạn. FOR UPDATE để 2 request cùng lúc không dùng chung 1 token.
    const [rows] = await conn.query(
      `SELECT r.id, r.user_id, u.email, u.full_name FROM password_resets r JOIN users u ON u.id = r.user_id
       WHERE r.token_hash = ? AND r.used_at IS NULL AND r.expires_at > NOW() FOR UPDATE`,
      [hashToken(token)]);
    if (rows.length === 0) throw httpError(400, 'Link đặt lại mật khẩu không hợp lệ hoặc đã hết hạn');
    const reset = rows[0];

    await conn.query('UPDATE users SET password_hash = ?, password_changed_at = NOW() WHERE id = ?', [passwordHash, reset.user_id]);
    // Đánh dấu đã dùng token này VÀ mọi token còn lại của tài khoản: mỗi link chỉ dùng 1 lần
    await conn.query('UPDATE password_resets SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL', [reset.user_id]);
    return reset;
  });

  sendMailInBackground({ to: user.email, ...passwordChangedEmail(user.full_name) });
  res.json({ message: 'Đặt lại mật khẩu thành công, vui lòng đăng nhập bằng mật khẩu mới' });
}

module.exports = { register, login, getMe, updateMe, changePassword, forgotPassword, resetPassword, validateProfile };
