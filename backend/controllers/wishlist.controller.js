// Danh sách yêu thích của khách. Mọi truy vấn lọc theo user_id lấy từ token.
const pool = require('../config/db');

// GET /api/wishlist — các sản phẩm đã thích (kể cả đã ngừng bán, để khách biết mà bỏ)
async function getWishlist(req, res) {
  const [rows] = await pool.query(
    `SELECT p.id, p.code, p.name, p.image_url, p.price, p.stock, p.is_active, c.name AS category_name, w.created_at AS liked_at
     FROM wishlists w
     JOIN products p ON p.id = w.product_id
     JOIN categories c ON c.id = p.category_id
     WHERE w.user_id = ?
     ORDER BY w.created_at DESC, p.id DESC`,
    [req.user.id]
  );
  res.json({ data: rows });
}

// POST /api/wishlist { product_id } — thích lại sản phẩm đã có thì không lỗi (INSERT IGNORE)
async function addToWishlist(req, res) {
  const [products] = await pool.query('SELECT id FROM products WHERE id = ? AND is_active = 1', [req.body.product_id]);
  if (products.length === 0) return res.status(404).json({ message: 'Không tìm thấy sản phẩm hoặc sản phẩm đã ngừng kinh doanh' });
  await pool.query('INSERT IGNORE INTO wishlists (user_id, product_id) VALUES (?, ?)', [req.user.id, products[0].id]);
  res.status(201).json({ data: { product_id: products[0].id } });
}

// DELETE /api/wishlist/:productId
async function removeFromWishlist(req, res) {
  await pool.query('DELETE FROM wishlists WHERE user_id = ? AND product_id = ?', [req.user.id, req.params.productId]);
  res.json({ message: 'Đã bỏ khỏi danh sách yêu thích' });
}

module.exports = { getWishlist, addToWishlist, removeFromWishlist };
