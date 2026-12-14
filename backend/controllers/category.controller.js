// Danh mục sản phẩm.
// - Ẩn (is_active = 0): chỉ khi không còn sản phẩm ĐANG KINH DOANH, để không có sản phẩm bán được mà danh mục lại ẩn.
// - Xóa: chỉ khi chưa có sản phẩm nào (kể cả đã ngừng kinh doanh), để sản phẩm/đơn cũ không mất danh mục.
const pool = require('../config/db');

function validateName(body) {
  const name = String(body.name || '').trim();
  if (!name) return { name, error: 'Vui lòng nhập tên danh mục' };
  if (name.length > 100) return { name, error: 'Tên danh mục tối đa 100 ký tự' };
  return { name };
}

// GET /api/categories — danh mục đang hiện (cho khách), kèm số sản phẩm đang bán
async function list(req, res) {
  const [rows] = await pool.query(
    `SELECT c.id, c.name, COUNT(p.id) AS product_count
     FROM categories c LEFT JOIN products p ON p.category_id = c.id AND p.is_active = 1
     WHERE c.is_active = 1
     GROUP BY c.id
     ORDER BY c.name`
  );
  res.json({ data: rows });
}

// GET /api/categories/manage — tất cả danh mục (cả danh mục ẩn) cho nhân viên
async function listAll(req, res) {
  const [rows] = await pool.query(
    `SELECT c.id, c.name, c.is_active,
            COALESCE(SUM(p.is_active = 1), 0) AS product_count,
            COUNT(p.id) AS total_products
     FROM categories c LEFT JOIN products p ON p.category_id = c.id
     GROUP BY c.id
     ORDER BY c.is_active DESC, c.name`
  );
  res.json({ data: rows });
}

// PATCH /api/categories/:id/status { is_active: true|false } — ẩn / hiện danh mục
async function setStatus(req, res) {
  if (typeof req.body.is_active !== 'boolean') {
    return res.status(400).json({ message: 'is_active phải là true hoặc false' });
  }
  const [rows] = await pool.query(
    `SELECT c.id, COALESCE(SUM(p.is_active = 1), 0) AS active_products
     FROM categories c LEFT JOIN products p ON p.category_id = c.id
     WHERE c.id = ? GROUP BY c.id`,
    [req.params.id]
  );
  if (rows.length === 0) return res.status(404).json({ message: 'Không tìm thấy danh mục' });
  if (!req.body.is_active && rows[0].active_products > 0) {
    return res.status(409).json({
      message: `Danh mục còn ${rows[0].active_products} sản phẩm đang kinh doanh. Hãy ngừng kinh doanh hoặc chuyển chúng sang danh mục khác trước khi ẩn.`,
    });
  }
  await pool.query('UPDATE categories SET is_active = ? WHERE id = ?', [req.body.is_active ? 1 : 0, req.params.id]);
  res.json({ data: { id: Number(req.params.id), is_active: req.body.is_active ? 1 : 0 } });
}

// DELETE /api/categories/:id — chỉ xóa được danh mục chưa từng có sản phẩm
async function remove(req, res) {
  const [[{ count }]] = await pool.query('SELECT COUNT(*) AS count FROM products WHERE category_id = ?', [req.params.id]);
  if (count > 0) {
    return res.status(409).json({ message: `Danh mục đang có ${count} sản phẩm nên không thể xóa. Bạn có thể ẩn danh mục thay vì xóa.` });
  }
  const [result] = await pool.query('DELETE FROM categories WHERE id = ?', [req.params.id]);
  if (result.affectedRows === 0) return res.status(404).json({ message: 'Không tìm thấy danh mục' });
  res.json({ data: { id: Number(req.params.id) } });
}

// POST /api/categories { name }
async function create(req, res) {
  const { name, error } = validateName(req.body);
  if (error) return res.status(400).json({ message: error, errors: { name: error } });

  const [dup] = await pool.query('SELECT id FROM categories WHERE name = ?', [name]);
  if (dup.length > 0) {
    return res.status(409).json({ message: `Danh mục "${name}" đã tồn tại`, errors: { name: 'Tên danh mục đã tồn tại' } });
  }
  const [result] = await pool.query('INSERT INTO categories (name) VALUES (?)', [name]);
  res.status(201).json({ data: { id: result.insertId, name } });
}

// PUT /api/categories/:id { name }
async function update(req, res) {
  const { name, error } = validateName(req.body);
  if (error) return res.status(400).json({ message: error, errors: { name: error } });

  // Chỉ lỗi khi trùng tên với danh mục KHÁC; giữ nguyên tên cũ vẫn hợp lệ
  const [dup] = await pool.query('SELECT id FROM categories WHERE name = ? AND id != ?', [name, req.params.id]);
  if (dup.length > 0) {
    return res.status(409).json({ message: `Danh mục "${name}" đã tồn tại`, errors: { name: 'Tên danh mục đã tồn tại' } });
  }
  const [result] = await pool.query('UPDATE categories SET name = ? WHERE id = ?', [name, req.params.id]);
  if (result.affectedRows === 0) return res.status(404).json({ message: 'Không tìm thấy danh mục' });
  res.json({ data: { id: Number(req.params.id), name } });
}

module.exports = { list, listAll, create, update, setStatus, remove };
