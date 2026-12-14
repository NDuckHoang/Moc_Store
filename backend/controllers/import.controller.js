// Phiếu nhập kho. Mỗi lần nhập tạo 1 phiếu (lưu lịch sử) và cộng vào tồn kho của sản phẩm.
const pool = require('../config/db');
const { transaction, sendValidationErrors, DATE_REGEX, isPositiveInt } = require('../utils/helpers');

// GET /api/imports?product_id= — lịch sử nhập (của 1 sản phẩm, hoặc tất cả nếu không truyền)
async function list(req, res) {
  const params = [];
  let where = '';
  if (req.query.product_id) {
    where = 'WHERE si.product_id = ?';
    params.push(req.query.product_id);
  }
  const [rows] = await pool.query(
    `SELECT si.id, si.code, si.product_id, p.code AS product_code, p.name AS product_name,
            si.quantity, si.import_date, u.full_name AS staff_name, si.created_at
     FROM stock_imports si
     JOIN products p ON p.id = si.product_id
     JOIN users u ON u.id = si.staff_id
     ${where}
     ORDER BY si.import_date DESC, si.id DESC`,
    params
  );
  res.json({ data: rows });
}

// POST /api/imports { product_id, quantity, import_date }
async function create(req, res) {
  const errors = {};
  const { product_id: productId, quantity, import_date: importDate } = req.body;
  if (!isPositiveInt(productId)) errors.product_id = 'Vui lòng chọn sản phẩm';
  if (!isPositiveInt(quantity)) errors.quantity = 'Số lượng nhập phải là số nguyên lớn hơn 0';
  if (!DATE_REGEX.test(importDate || '') || isNaN(Date.parse(importDate))) {
    errors.import_date = 'Ngày nhập không hợp lệ';
  } else if (importDate > new Date().toLocaleDateString('sv-SE')) {
    errors.import_date = 'Ngày nhập không được ở tương lai';
  }
  if (sendValidationErrors(res, errors)) return;

  const [product] = await pool.query('SELECT id FROM products WHERE id = ?', [productId]);
  if (product.length === 0) return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });

  // Tạo phiếu + cộng kho trong cùng 1 transaction: không bao giờ có phiếu mà kho không tăng (hoặc ngược lại)
  const importRecord = await transaction(async (conn) => {
    const [result] = await conn.query(
      'INSERT INTO stock_imports (product_id, quantity, import_date, staff_id) VALUES (?, ?, ?, ?)',
      [productId, quantity, importDate, req.user.id]
    );
    // Mã phiếu tạo từ id vừa sinh: PN000001, PN000002...
    const code = 'PN' + String(result.insertId).padStart(6, '0');
    await conn.query('UPDATE stock_imports SET code = ? WHERE id = ?', [code, result.insertId]);
    // stock = stock + ?: cộng trên giá trị hiện tại trong CSDL, không đọc ra rồi ghi lại
    // (tránh mất dữ liệu khi 2 nhân viên nhập cùng lúc)
    await conn.query('UPDATE products SET stock = stock + ? WHERE id = ?', [quantity, productId]);
    return { id: result.insertId, code };
  });
  res.status(201).json({ data: importRecord });
}

module.exports = { list, create };
