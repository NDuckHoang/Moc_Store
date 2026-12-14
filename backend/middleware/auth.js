// Middleware xác thực bằng JWT và phân quyền theo vai trò.
//
// Luồng: khi đăng nhập, server ký một token chứa { id, role } bằng JWT_SECRET.
// Front-end gửi lại token ở mỗi request qua header:  Authorization: Bearer <token>
// Server chỉ cần kiểm tra chữ ký là biết token do chính mình cấp và chưa bị sửa.
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const EXPIRED_MESSAGE = 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại';

// Bắt buộc đăng nhập. Hợp lệ thì gắn req.user = { id, role } cho các bước sau dùng.
async function requireLogin(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ message: 'Vui lòng đăng nhập để tiếp tục' });
  }
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    // Token sai chữ ký, bị sửa hoặc đã hết hạn
    return res.status(401).json({ message: EXPIRED_MESSAGE });
  }

  // Token được cấp (iat, tính bằng giây) TRƯỚC lần đổi mật khẩu gần nhất thì không còn hiệu lực.
  // Nhờ vậy đổi/đặt lại mật khẩu sẽ đăng xuất mọi thiết bị đang dùng mật khẩu cũ.
  // Tài khoản bị nhân viên khóa cũng bị từ chối ngay, dù token còn hạn.
  const [rows] = await pool.query(
    'SELECT is_active, UNIX_TIMESTAMP(password_changed_at) AS changed_at FROM users WHERE id = ?', [payload.id]);
  if (rows.length === 0 || (rows[0].changed_at && Number(rows[0].changed_at) > payload.iat)) {
    return res.status(401).json({ message: EXPIRED_MESSAGE });
  }
  if (!rows[0].is_active) return res.status(401).json({ message: 'Tài khoản đã bị khóa' });
  req.user = { id: payload.id, role: payload.role };
  next();
}

// Bắt buộc đúng vai trò. Dùng SAU requireLogin, vd: router.post('/', requireLogin, requireRole('staff'), handler)
// Đã đăng nhập nhưng sai vai trò thì trả 403 (khác 401 là chưa đăng nhập).
function requireRole(role) {
  return (req, res, next) => {
    if (req.user.role !== role) {
      return res.status(403).json({ message: 'Bạn không có quyền thực hiện thao tác này' });
    }
    next();
  };
}

// Không bắt buộc đăng nhập: có token hợp lệ thì gắn req.user, không có (hoặc sai) thì coi là khách vãng lai.
// Dùng cho API công khai nhưng trả thêm thông tin riêng khi đã đăng nhập (vd: "bạn có được đánh giá không").
function optionalLogin(req, res, next) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    try {
      const payload = jwt.verify(header.slice(7), process.env.JWT_SECRET);
      req.user = { id: payload.id, role: payload.role };
    } catch {
      // Token hỏng thì bỏ qua, API vẫn trả dữ liệu công khai
    }
  }
  next();
}

module.exports = { requireLogin, requireRole, optionalLogin };
