// Quản lý mã giảm giá (nhân viên). Khách không gọi API này: mã được kiểm tra khi xem trước / đặt đơn.
// Không có chức năng xóa: mã đã dùng trong đơn cũ chỉ được tắt (is_active = 0).
const pool = require('../config/db');
const { sendValidationErrors, DATE_REGEX } = require('../utils/helpers');

const CODE_REGEX = /^[A-Z0-9_-]{3,30}$/;

// Số nguyên >= min; ô bỏ trống ('' / null) => null nếu cho phép
function toInt(value, { min = 0, allowEmpty = false } = {}) {
  if (allowEmpty && (value === '' || value === null || value === undefined)) return null;
  const n = Number(value);
  return Number.isInteger(n) && n >= min ? n : undefined; // undefined = không hợp lệ
}

function validateCoupon(body) {
  const errors = {};
  const data = {
    code: String(body.code || '').trim().toUpperCase(),
    description: String(body.description || '').trim(),
    discount_type: body.discount_type,
    discount_value: toInt(body.discount_value, { min: 1 }),
    max_discount: toInt(body.max_discount, { min: 1, allowEmpty: true }),
    min_order_value: toInt(body.min_order_value ?? 0),
    usage_limit: toInt(body.usage_limit, { min: 1, allowEmpty: true }),
    // Ngày dạng YYYY-MM-DD: bắt đầu từ 00:00, hết hạn vào cuối ngày 23:59:59
    starts_at: body.starts_at || null,
    expires_at: body.expires_at || null,
    is_active: body.is_active === false || body.is_active === 0 ? 0 : 1,
  };

  if (!CODE_REGEX.test(data.code)) errors.code = 'Mã gồm 3–30 ký tự chữ in hoa, số, "-" hoặc "_"';
  if (data.description.length > 255) errors.description = 'Mô tả tối đa 255 ký tự';
  if (!['percent', 'fixed'].includes(data.discount_type)) errors.discount_type = 'Vui lòng chọn loại giảm giá';
  if (data.discount_value === undefined) errors.discount_value = 'Giá trị giảm phải là số nguyên dương';
  else if (data.discount_type === 'percent' && data.discount_value > 100) errors.discount_value = 'Giảm theo % chỉ từ 1 đến 100';
  if (data.max_discount === undefined) errors.max_discount = 'Giảm tối đa phải là số nguyên dương hoặc để trống';
  if (data.discount_type === 'fixed') data.max_discount = null; // chỉ có ý nghĩa với giảm %
  if (data.min_order_value === undefined) errors.min_order_value = 'Đơn tối thiểu phải là số nguyên không âm';
  if (data.usage_limit === undefined) errors.usage_limit = 'Số lượt phải là số nguyên dương hoặc để trống';
  if (data.starts_at && !DATE_REGEX.test(data.starts_at)) errors.starts_at = 'Ngày bắt đầu không hợp lệ';
  if (data.expires_at && !DATE_REGEX.test(data.expires_at)) errors.expires_at = 'Ngày hết hạn không hợp lệ';
  if (!errors.starts_at && !errors.expires_at && data.starts_at && data.expires_at && data.starts_at > data.expires_at) {
    errors.expires_at = 'Ngày hết hạn phải sau ngày bắt đầu';
  }
  if (data.starts_at && !errors.starts_at) data.starts_at += ' 00:00:00';
  if (data.expires_at && !errors.expires_at) data.expires_at += ' 23:59:59';
  return { data, errors };
}

// Mã là duy nhất: báo 409 kèm lỗi ở ô mã nếu trùng với mã KHÁC
async function sendDuplicateCode(res, code, excludeId = 0) {
  const [dup] = await pool.query('SELECT id FROM coupons WHERE code = ? AND id != ?', [code, excludeId]);
  if (dup.length === 0) return false;
  const message = `Mã "${code}" đã tồn tại`;
  res.status(409).json({ message, errors: { code: message } });
  return true;
}

// GET /api/coupons — kèm trạng thái tính sẵn bằng SQL (so với NOW() của MySQL)
async function list(req, res) {
  const [rows] = await pool.query(
    `SELECT *,
            CASE WHEN is_active = 0 THEN 'Tạm ngưng'
                 WHEN expires_at IS NOT NULL AND expires_at < NOW() THEN 'Hết hạn'
                 WHEN starts_at IS NOT NULL AND starts_at > NOW() THEN 'Chưa bắt đầu'
                 WHEN usage_limit IS NOT NULL AND used_count >= usage_limit THEN 'Hết lượt'
                 ELSE 'Đang áp dụng' END AS state
     FROM coupons ORDER BY id DESC`
  );
  res.json({ data: rows });
}

const FIELDS = ['code', 'description', 'discount_type', 'discount_value', 'max_discount', 'min_order_value',
  'usage_limit', 'starts_at', 'expires_at', 'is_active'];

// POST /api/coupons
async function create(req, res) {
  const { data, errors } = validateCoupon(req.body);
  if (sendValidationErrors(res, errors) || (await sendDuplicateCode(res, data.code))) return;
  const [result] = await pool.query(
    `INSERT INTO coupons (${FIELDS.join(', ')}) VALUES (${FIELDS.map(() => '?').join(', ')})`,
    FIELDS.map((f) => data[f])
  );
  res.status(201).json({ data: { id: result.insertId } });
}

// PUT /api/coupons/:id — đơn cũ không bị ảnh hưởng vì đơn đã lưu sẵn số tiền giảm
async function update(req, res) {
  const { data, errors } = validateCoupon(req.body);
  if (sendValidationErrors(res, errors) || (await sendDuplicateCode(res, data.code, req.params.id))) return;
  const [result] = await pool.query(
    `UPDATE coupons SET ${FIELDS.map((f) => `${f} = ?`).join(', ')} WHERE id = ?`,
    [...FIELDS.map((f) => data[f]), req.params.id]
  );
  if (result.affectedRows === 0) return res.status(404).json({ message: 'Không tìm thấy mã giảm giá' });
  res.json({ data: { id: Number(req.params.id) } });
}

// PATCH /api/coupons/:id/status { is_active: true|false }
async function setStatus(req, res) {
  if (typeof req.body.is_active !== 'boolean') return res.status(400).json({ message: 'is_active phải là true hoặc false' });
  const [result] = await pool.query('UPDATE coupons SET is_active = ? WHERE id = ?', [req.body.is_active ? 1 : 0, req.params.id]);
  if (result.affectedRows === 0) return res.status(404).json({ message: 'Không tìm thấy mã giảm giá' });
  res.json({ data: { id: Number(req.params.id), is_active: req.body.is_active ? 1 : 0 } });
}

module.exports = { list, create, update, setStatus };
