// Đánh giá sản phẩm. Quy tắc: chỉ khách đã nhận hàng (có đơn Hoàn thành chứa sản phẩm) mới được đánh giá.
// Mỗi khách 1 đánh giá / sản phẩm: gửi lại thì cập nhật (UNIQUE(product_id, user_id) trong DB).
const pool = require('../config/db');

// Khách đã mua và nhận sản phẩm này chưa?
async function hasCompletedPurchase(userId, productId) {
  const [rows] = await pool.query(
    `SELECT 1 FROM orders o JOIN order_details od ON od.order_id = o.id
     WHERE o.user_id = ? AND od.product_id = ? AND o.status = 'Hoàn thành' LIMIT 1`,
    [userId, productId]
  );
  return rows.length > 0;
}

// GET /api/products/:id/reviews — công khai; nếu đã đăng nhập là khách thì báo thêm can_review và my_review
async function listReviews(req, res) {
  const productId = req.params.id;
  const [items] = await pool.query(
    `SELECT r.id, r.rating, r.comment, r.created_at, r.updated_at, r.user_id, u.full_name
     FROM reviews r JOIN users u ON u.id = r.user_id
     WHERE r.product_id = ?
     ORDER BY r.updated_at DESC, r.id DESC`,
    [productId]
  );
  const count = items.length;
  const average = count ? Math.round((items.reduce((s, r) => s + r.rating, 0) / count) * 10) / 10 : null;

  let canReview = false;
  let myReview = null;
  if (req.user && req.user.role === 'customer') {
    canReview = await hasCompletedPurchase(req.user.id, productId);
    myReview = items.find((r) => r.user_id === req.user.id) || null;
  }
  // Không trả user_id ra ngoài, chỉ cần tên người đánh giá
  const publicItems = items.map(({ user_id, ...rest }) => rest);
  res.json({ data: { average, count, items: publicItems, can_review: canReview, my_review: myReview } });
}

// POST /api/products/:id/reviews { rating 1–5, comment } — khách viết hoặc sửa đánh giá của mình
async function saveReview(req, res) {
  const rating = Number(req.body.rating);
  const comment = String(req.body.comment ?? '').trim();
  const errors = {};
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) errors.rating = 'Vui lòng chọn từ 1 đến 5 sao';
  if (comment.length > 1000) errors.comment = 'Nhận xét tối đa 1000 ký tự';
  if (Object.keys(errors).length > 0) return res.status(400).json({ message: Object.values(errors)[0], errors });

  const [products] = await pool.query('SELECT id FROM products WHERE id = ?', [req.params.id]);
  if (products.length === 0) return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });

  if (!(await hasCompletedPurchase(req.user.id, req.params.id))) {
    return res.status(403).json({ message: 'Bạn chỉ có thể đánh giá sản phẩm đã mua và nhận hàng thành công' });
  }

  await pool.query(
    `INSERT INTO reviews (product_id, user_id, rating, comment) VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE rating = VALUES(rating), comment = VALUES(comment)`,
    [req.params.id, req.user.id, rating, comment || null]
  );
  res.status(201).json({ message: 'Cảm ơn bạn đã đánh giá' });
}

module.exports = { listReviews, saveReview };
