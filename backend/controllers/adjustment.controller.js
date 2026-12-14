// Phiếu điều chỉnh kho: giảm kho khi hàng hỏng/mất, hoặc chỉnh lại theo kiểm kê thực tế.
// Giống phiếu nhập: mỗi lần là 1 dòng lịch sử (không xóa), cập nhật tồn kho trong cùng transaction.
const pool = require('../config/db');
const { transaction, httpError, sendValidationErrors, isPositiveInt } = require('../utils/helpers');

// GET /api/adjustments?product_id= — lịch sử điều chỉnh (của 1 sản phẩm, hoặc tất cả)
async function list(req, res) {
  const params = [];
  let where = '';
  if (req.query.product_id) {
    where = 'WHERE a.product_id = ?';
    params.push(req.query.product_id);
  }
  const [rows] = await pool.query(
    `SELECT a.id, a.code, a.product_id, p.code AS product_code, p.name AS product_name,
            a.change_qty, a.reason, u.full_name AS staff_name, a.created_at
     FROM stock_adjustments a
     JOIN products p ON p.id = a.product_id
     JOIN users u ON u.id = a.staff_id
     ${where}
     ORDER BY a.created_at DESC, a.id DESC`,
    params
  );
  res.json({ data: rows });
}

// POST /api/adjustments { product_id, change_qty, reason }
// change_qty âm = giảm kho (hỏng, mất), dương = tăng kho (kiểm kê thấy dư).
async function create(req, res) {
  const errors = {};
  const productId = req.body.product_id;
  const changeQty = Number(req.body.change_qty);
  const reason = String(req.body.reason || '').trim();
  if (!isPositiveInt(productId)) errors.product_id = 'Vui lòng chọn sản phẩm';
  if (!Number.isInteger(changeQty) || changeQty === 0 || Math.abs(changeQty) > 100000) {
    errors.change_qty = 'Số lượng điều chỉnh phải là số nguyên khác 0';
  }
  if (!reason) errors.reason = 'Vui lòng nhập lý do điều chỉnh';
  else if (reason.length > 255) errors.reason = 'Lý do tối đa 255 ký tự';
  if (sendValidationErrors(res, errors)) return;

  const adjustment = await transaction(async (conn) => {
    // Khóa dòng sản phẩm: đọc tồn kho, kiểm tra không âm rồi mới trừ.
    // Trong lúc này khách đặt hàng cùng sản phẩm phải chờ, nên không thể cùng trừ xuống âm.
    const [products] = await conn.query('SELECT stock FROM products WHERE id = ? FOR UPDATE', [productId]);
    if (products.length === 0) throw httpError(404, 'Không tìm thấy sản phẩm');
    const stock = products[0].stock;
    if (stock + changeQty < 0) {
      throw httpError(409, `Tồn kho hiện tại chỉ còn ${stock}, không thể giảm ${-changeQty}`,
        { change_qty: `Tối đa giảm được ${stock}` });
    }

    const [result] = await conn.query(
      'INSERT INTO stock_adjustments (product_id, change_qty, reason, staff_id) VALUES (?, ?, ?, ?)',
      [productId, changeQty, reason, req.user.id]
    );
    const code = 'DC' + String(result.insertId).padStart(6, '0');
    await conn.query('UPDATE stock_adjustments SET code = ? WHERE id = ?', [code, result.insertId]);
    await conn.query('UPDATE products SET stock = ? WHERE id = ?', [stock + changeQty, productId]);
    return { id: result.insertId, code, stock: stock + changeQty };
  });
  res.status(201).json({ data: adjustment });
}

module.exports = { list, create };
