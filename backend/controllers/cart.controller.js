// Giỏ hàng lưu trong MySQL (bảng cart_items). Mọi truy vấn đều lọc theo user_id lấy từ token.
const pool = require('../config/db');

const MAX_QUANTITY = 1000;

// Số lượng hợp lệ: số nguyên từ 1 đến MAX_QUANTITY (không cho phép nhỏ hơn 1)
function parseQuantity(value) {
  const q = Number(value);
  return Number.isInteger(q) && q >= 1 && q <= MAX_QUANTITY ? q : null;
}

// GET /api/cart — các dòng trong giỏ + tạm tính.
// Giá luôn lấy từ bảng products (giá hiện tại), giỏ chỉ lưu số lượng.
async function getCart(req, res) {
  const [items] = await pool.query(
    `SELECT c.product_id, c.quantity, p.code, p.name, p.image_url, p.price, p.stock, p.is_active,
            c.quantity * p.price AS line_total
     FROM cart_items c JOIN products p ON p.id = c.product_id
     WHERE c.user_id = ?
     ORDER BY c.id`,
    [req.user.id]
  );
  // Sản phẩm đã ngừng kinh doanh vẫn hiện trong giỏ (để khách biết mà xóa) nhưng không tính tiền
  const subtotal = items.filter((i) => i.is_active).reduce((sum, i) => sum + i.line_total, 0);
  const totalQuantity = items.reduce((sum, i) => sum + i.quantity, 0);
  res.json({ data: { items, subtotal, totalQuantity } });
}

// POST /api/cart { product_id, quantity } — thêm sản phẩm đã có thì CỘNG DỒN trên cùng một dòng
async function addItem(req, res) {
  const quantity = parseQuantity(req.body.quantity ?? 1);
  if (!quantity) return res.status(400).json({ message: `Số lượng phải là số nguyên từ 1 đến ${MAX_QUANTITY}` });

  const [products] = await pool.query('SELECT id, name, stock, is_active FROM products WHERE id = ?', [req.body.product_id]);
  const product = products[0];
  if (!product) return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
  if (!product.is_active) {
    return res.status(409).json({ message: `Sản phẩm "${product.name}" đã ngừng kinh doanh` });
  }

  // Báo sớm nếu tổng số lượng trong giỏ vượt tồn kho (lúc đặt hàng sẽ kiểm tra lại lần nữa)
  const [inCart] = await pool.query(
    'SELECT quantity FROM cart_items WHERE user_id = ? AND product_id = ?',
    [req.user.id, product.id]
  );
  const newQuantity = (inCart.length > 0 ? inCart[0].quantity : 0) + quantity;
  if (newQuantity > product.stock) {
    const message = product.stock === 0
      ? `Sản phẩm "${product.name}" đã hết hàng`
      : `Sản phẩm "${product.name}" chỉ còn ${product.stock} trong kho` +
        (inCart.length > 0 ? ` (giỏ của bạn đã có ${inCart[0].quantity})` : '');
    return res.status(409).json({ message });
  }

  // UNIQUE(user_id, product_id) + ON DUPLICATE KEY UPDATE:
  // chưa có dòng thì INSERT dòng mới, đã có thì cộng thêm vào số lượng của dòng đó
  await pool.query(
    `INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE quantity = quantity + ?`,
    [req.user.id, product.id, quantity, quantity]
  );
  res.status(201).json({ data: { product_id: product.id, quantity: newQuantity } });
}

// PUT /api/cart/:productId { quantity } — đặt lại số lượng (dùng cho nút tăng/giảm)
async function updateQuantity(req, res) {
  const quantity = parseQuantity(req.body.quantity);
  if (!quantity) return res.status(400).json({ message: 'Số lượng tối thiểu là 1' });

  const [rows] = await pool.query(
    `SELECT p.name, p.stock FROM cart_items c JOIN products p ON p.id = c.product_id
     WHERE c.user_id = ? AND c.product_id = ?`,
    [req.user.id, req.params.productId]
  );
  if (rows.length === 0) return res.status(404).json({ message: 'Sản phẩm không có trong giỏ' });
  if (quantity > rows[0].stock) {
    return res.status(409).json({ message: `Sản phẩm "${rows[0].name}" chỉ còn ${rows[0].stock} trong kho` });
  }

  await pool.query(
    'UPDATE cart_items SET quantity = ? WHERE user_id = ? AND product_id = ?',
    [quantity, req.user.id, req.params.productId]
  );
  res.json({ data: { product_id: Number(req.params.productId), quantity } });
}

// DELETE /api/cart/:productId — bỏ một sản phẩm khỏi giỏ
async function removeItem(req, res) {
  const [result] = await pool.query(
    'DELETE FROM cart_items WHERE user_id = ? AND product_id = ?',
    [req.user.id, req.params.productId]
  );
  if (result.affectedRows === 0) return res.status(404).json({ message: 'Sản phẩm không có trong giỏ' });
  res.json({ data: { ok: true } });
}

// DELETE /api/cart — xóa toàn bộ giỏ
async function clearCart(req, res) {
  await pool.query('DELETE FROM cart_items WHERE user_id = ?', [req.user.id]);
  res.json({ data: { ok: true } });
}

module.exports = { getCart, addItem, updateQuantity, removeItem, clearCart };
