// Sổ địa chỉ giao hàng. Mọi câu SQL đều có "AND user_id = ?" (lấy từ token)
// để khách chỉ xem/sửa/xóa được địa chỉ của chính mình.
const pool = require('../config/db');
const { transaction, httpError, sendValidationErrors, PHONE_REGEX } = require('../utils/helpers');
const { getProvinceName, getWardName, formatAddress } = require('../utils/locations');

function validateAddress(body) {
  const errors = {};
  const data = {
    recipient_name: String(body.recipient_name || '').trim(),
    phone: String(body.phone || '').trim(),
    province_code: String(body.province_code || ''),
    ward_code: String(body.ward_code || ''),
    street: String(body.street || '').trim(),
  };
  if (!data.recipient_name) errors.recipient_name = 'Vui lòng nhập tên người nhận';
  else if (data.recipient_name.length > 100) errors.recipient_name = 'Tên người nhận tối đa 100 ký tự';
  if (!PHONE_REGEX.test(data.phone)) errors.phone = 'Số điện thoại phải gồm 10 chữ số, bắt đầu bằng 0';
  // Mã tỉnh và phường/xã phải có trong danh mục, và phường/xã phải thuộc đúng tỉnh đã chọn
  if (!getProvinceName(data.province_code)) errors.province_code = 'Vui lòng chọn tỉnh/thành phố';
  else if (!getWardName(data.province_code, data.ward_code)) errors.ward_code = 'Vui lòng chọn phường/xã thuộc tỉnh/thành đã chọn';
  if (!data.street) errors.street = 'Vui lòng nhập số nhà, tên đường';
  else if (data.street.length > 255) errors.street = 'Số nhà, tên đường tối đa 255 ký tự';
  return { data, errors };
}

// GET /api/addresses — địa chỉ mặc định luôn đứng đầu
async function list(req, res) {
  const [rows] = await pool.query(
    `SELECT id, recipient_name, phone, province_code, ward_code, street, is_default
     FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id`,
    [req.user.id]
  );
  // Ghép sẵn địa chỉ đầy đủ để giao diện hiển thị
  res.json({ data: rows.map((row) => ({ ...row, address_line: formatAddress(row) })) });
}

// POST /api/addresses { recipient_name, phone, province_code, ward_code, street, is_default? }
// Địa chỉ đầu tiên tự động là mặc định.
async function create(req, res) {
  const { data, errors } = validateAddress(req.body);
  if (sendValidationErrors(res, errors)) return;

  const id = await transaction(async (conn) => {
    const [[{ count }]] = await conn.query('SELECT COUNT(*) AS count FROM addresses WHERE user_id = ?', [req.user.id]);
    const isDefault = count === 0 || req.body.is_default === true;
    if (isDefault) {
      // Bỏ mặc định của các địa chỉ cũ để luôn chỉ có 1 địa chỉ mặc định
      await conn.query('UPDATE addresses SET is_default = 0 WHERE user_id = ?', [req.user.id]);
    }
    const [result] = await conn.query(
      `INSERT INTO addresses (user_id, recipient_name, phone, province_code, ward_code, street, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, data.recipient_name, data.phone, data.province_code, data.ward_code, data.street, isDefault ? 1 : 0]
    );
    return result.insertId;
  });
  res.status(201).json({ data: { id } });
}

// PUT /api/addresses/:id — sửa nội dung địa chỉ (đơn cũ không bị ảnh hưởng vì đơn lưu bản sao)
async function update(req, res) {
  const { data, errors } = validateAddress(req.body);
  if (sendValidationErrors(res, errors)) return;

  const [result] = await pool.query(
    `UPDATE addresses SET recipient_name = ?, phone = ?, province_code = ?, ward_code = ?, street = ?
     WHERE id = ? AND user_id = ?`,
    [data.recipient_name, data.phone, data.province_code, data.ward_code, data.street, req.params.id, req.user.id]
  );
  // affectedRows = 0: địa chỉ không tồn tại hoặc thuộc người khác => 404, không tiết lộ là của ai
  if (result.affectedRows === 0) return res.status(404).json({ message: 'Không tìm thấy địa chỉ' });
  res.json({ data: { id: Number(req.params.id) } });
}

// DELETE /api/addresses/:id — xóa địa chỉ mặc định thì chọn địa chỉ còn lại đầu tiên làm mặc định
async function remove(req, res) {
  await transaction(async (conn) => {
    const [result] = await conn.query('DELETE FROM addresses WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (result.affectedRows === 0) throw httpError(404, 'Không tìm thấy địa chỉ');

    const [[{ count }]] = await conn.query(
      'SELECT COUNT(*) AS count FROM addresses WHERE user_id = ? AND is_default = 1',
      [req.user.id]
    );
    if (count === 0) {
      await conn.query('UPDATE addresses SET is_default = 1 WHERE user_id = ? ORDER BY id LIMIT 1', [req.user.id]);
    }
  });
  res.json({ data: { ok: true } });
}

// PATCH /api/addresses/:id/default — đặt làm địa chỉ mặc định
async function setDefault(req, res) {
  await transaction(async (conn) => {
    const [rows] = await conn.query('SELECT id FROM addresses WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (rows.length === 0) throw httpError(404, 'Không tìm thấy địa chỉ');
    // Một câu lệnh: địa chỉ được chọn thành 1, mọi địa chỉ khác của khách thành 0
    await conn.query('UPDATE addresses SET is_default = (id = ?) WHERE user_id = ?', [req.params.id, req.user.id]);
  });
  res.json({ data: { id: Number(req.params.id) } });
}

module.exports = { list, create, update, remove, setDefault };
