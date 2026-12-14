// Sản phẩm: khách chỉ thấy sản phẩm đang kinh doanh; nhân viên thấy và quản lý tất cả.
// Không có chức năng xóa: ngừng bán bằng is_active = 0 để sản phẩm vẫn hiện trong đơn cũ.
const fs = require('fs');
const path = require('path');
const pool = require('../config/db');
const { isPositiveInt } = require('../utils/helpers');

// Kèm điểm đánh giá trung bình và số lượt đánh giá (sản phẩm chưa có đánh giá: avg_rating = NULL, review_count = 0)
const SELECT_PRODUCT = `
  SELECT p.id, p.code, p.name, p.category_id, c.name AS category_name, p.image_url,
         p.price, p.description, p.is_active, p.stock, p.created_at, p.updated_at,
         r.avg_rating, COALESCE(r.review_count, 0) AS review_count
  FROM products p
  JOIN categories c ON c.id = p.category_id
  LEFT JOIN (SELECT product_id, ROUND(AVG(rating), 1) AS avg_rating, COUNT(*) AS review_count
             FROM reviews GROUP BY product_id) r ON r.product_id = p.id`;

const MAX_EXTRA_IMAGES = 6;

// Số nguyên >= 0 từ query string, không hợp lệ thì trả null (bỏ qua bộ lọc đó)
function toNonNegativeInt(value) {
  const n = Number(value);
  return value !== undefined && value !== '' && Number.isInteger(n) && n >= 0 ? n : null;
}

// GET /api/products — trang mua hàng. Tham số (đều không bắt buộc):
//   q, category_id, sort=newest|best_selling|price_asc|price_desc,
//   min_price, max_price, in_stock=1 (chỉ còn hàng), ids=1,2,3 (lấy đúng các sản phẩm này — dùng cho giỏ hàng khách vãng lai),
//   page, limit (có limit thì phân trang và trả thêm pagination)
async function listActive(req, res) {
  const where = ['p.is_active = 1'];
  const params = [];
  // Điều kiện được ghép động nhưng giá trị luôn đi qua dấu ? nên vẫn an toàn trước SQL injection
  if (req.query.q) {
    where.push('p.name LIKE ?');
    params.push('%' + req.query.q.trim() + '%');
  }
  if (req.query.category_id) {
    where.push('p.category_id = ?');
    params.push(req.query.category_id);
  }
  const minPrice = toNonNegativeInt(req.query.min_price);
  const maxPrice = toNonNegativeInt(req.query.max_price);
  if (minPrice !== null) {
    where.push('p.price >= ?');
    params.push(minPrice);
  }
  if (maxPrice !== null) {
    where.push('p.price <= ?');
    params.push(maxPrice);
  }
  if (req.query.in_stock === '1') where.push('p.stock > 0');
  if (req.query.ids !== undefined) {
    const ids = String(req.query.ids).split(',').map(Number).filter(isPositiveInt).slice(0, 100);
    if (ids.length === 0) return res.json({ data: [] });
    where.push('p.id IN (?)'); // mysql2 tự mở mảng thành (1, 2, 3)
    params.push(ids);
  }
  // Cột sắp xếp chỉ được chọn từ danh sách cố định (không đưa chuỗi của người dùng vào SQL)
  const ORDER_BY = {
    price_asc: 'p.price ASC, p.id',
    price_desc: 'p.price DESC, p.id',
    newest: 'p.created_at DESC, p.id DESC',
    // Bán chạy: tổng số lượng đã bán trong các đơn Hoàn thành (giống cách tính ở trang thống kê)
    best_selling: `(SELECT COALESCE(SUM(od.quantity), 0) FROM order_details od
                    JOIN orders o ON o.id = od.order_id
                    WHERE od.product_id = p.id AND o.status = 'Hoàn thành') DESC, p.id`,
  };
  const orderBy = ORDER_BY[req.query.sort] || ORDER_BY.newest;

  const sql = `${SELECT_PRODUCT} WHERE ${where.join(' AND ')} ORDER BY ${orderBy}`;

  // Không gửi limit: trả toàn bộ (trang chủ, sản phẩm liên quan...). Có limit: phân trang.
  if (req.query.limit === undefined) {
    const [rows] = await pool.query(sql, params);
    return res.json({ data: rows });
  }
  const limit = Math.min(Math.max(toNonNegativeInt(req.query.limit) || 12, 1), 60);
  const page = Math.max(toNonNegativeInt(req.query.page) || 1, 1);
  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM products p WHERE ${where.join(' AND ')}`, params);
  const [rows] = await pool.query(`${sql} LIMIT ? OFFSET ?`, [...params, limit, (page - 1) * limit]);
  res.json({ data: rows, pagination: { page, limit, total, total_pages: Math.ceil(total / limit) } });
}

// Gắn danh sách ảnh phụ vào sản phẩm
async function attachImages(product) {
  const [images] = await pool.query(
    'SELECT id, image_url FROM product_images WHERE product_id = ? ORDER BY id', [product.id]);
  product.images = images;
  return product;
}

// GET /api/products/:id — chi tiết sản phẩm đang bán
async function getActive(req, res) {
  const [rows] = await pool.query(`${SELECT_PRODUCT} WHERE p.id = ? AND p.is_active = 1`, [req.params.id]);
  if (rows.length === 0) {
    return res.status(404).json({ message: 'Không tìm thấy sản phẩm hoặc sản phẩm đã ngừng kinh doanh' });
  }
  res.json({ data: await attachImages(rows[0]) });
}

// GET /api/products/manage — nhân viên: tất cả sản phẩm, kể cả ngừng kinh doanh, kèm tồn kho
async function listAll(req, res) {
  const [rows] = await pool.query(`${SELECT_PRODUCT} ORDER BY p.code`);
  res.json({ data: rows });
}

// GET /api/products/manage/:id — nhân viên xem 1 sản phẩm bất kỳ
async function getAny(req, res) {
  const [rows] = await pool.query(`${SELECT_PRODUCT} WHERE p.id = ?`, [req.params.id]);
  if (rows.length === 0) return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
  res.json({ data: await attachImages(rows[0]) });
}

// Kiểm tra dữ liệu form sản phẩm. Form gửi dạng multipart nên mọi giá trị đều là chuỗi.
async function validateProduct(body, excludeId = 0) {
  const errors = {};
  const data = {
    code: String(body.code || '').trim().toUpperCase(),
    name: String(body.name || '').trim(),
    category_id: Number(body.category_id),
    price: Number(body.price),
    description: String(body.description || '').trim(),
    is_active: body.is_active === '0' ? 0 : 1,
  };
  if (!/^[A-Z0-9-]{2,20}$/.test(data.code)) errors.code = 'Mã gồm 2–20 ký tự chữ, số hoặc dấu gạch ngang';
  if (!data.name) errors.name = 'Vui lòng nhập tên sản phẩm';
  else if (data.name.length > 150) errors.name = 'Tên sản phẩm tối đa 150 ký tự';
  if (!isPositiveInt(data.price)) errors.price = 'Đơn giá phải là số nguyên dương';
  if (data.description.length > 2000) errors.description = 'Mô tả tối đa 2000 ký tự';

  if (!isPositiveInt(data.category_id)) {
    errors.category_id = 'Vui lòng chọn danh mục';
  } else {
    const [cat] = await pool.query('SELECT is_active FROM categories WHERE id = ?', [data.category_id]);
    if (cat.length === 0) errors.category_id = 'Danh mục không tồn tại';
    // Danh mục ẩn không còn sản phẩm đang kinh doanh (xem category.controller.js)
    else if (!cat[0].is_active && data.is_active) errors.category_id = 'Danh mục đang bị ẩn, hãy hiện lại danh mục trước';
  }

  // Mã sản phẩm là duy nhất: không được trùng với sản phẩm KHÁC
  let duplicate = false;
  if (!errors.code) {
    const [dup] = await pool.query('SELECT id FROM products WHERE code = ? AND id != ?', [data.code, excludeId]);
    if (dup.length > 0) {
      errors.code = `Mã "${data.code}" đã được dùng cho sản phẩm khác`;
      duplicate = true;
    }
  }
  return { data, errors, duplicate };
}

// Trả lỗi validate: trùng mã là xung đột (409), còn lại là dữ liệu sai (400).
// Xóa file ảnh vừa upload vì sản phẩm không được lưu.
function rejectProduct(req, res, errors, duplicate) {
  if (req.file) fs.unlink(req.file.path, () => {});
  res.status(duplicate ? 409 : 400).json({ message: Object.values(errors)[0], errors });
}

// POST /api/products (multipart/form-data, file ảnh ở trường 'image')
// Tồn kho ban đầu = 0, chỉ tăng qua phiếu nhập kho.
async function create(req, res) {
  const { data, errors, duplicate } = await validateProduct(req.body);
  if (Object.keys(errors).length > 0) return rejectProduct(req, res, errors, duplicate);

  const imageUrl = req.file ? '/uploads/' + req.file.filename : null;
  const [result] = await pool.query(
    `INSERT INTO products (code, name, category_id, image_url, price, description, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [data.code, data.name, data.category_id, imageUrl, data.price, data.description, data.is_active]
  );
  res.status(201).json({ data: { id: result.insertId } });
}

// PUT /api/products/:id — không gửi ảnh mới thì giữ ảnh cũ.
// Đổi giá không ảnh hưởng đơn cũ vì đơn đã lưu unit_price riêng.
async function update(req, res) {
  const [existing] = await pool.query('SELECT id, image_url FROM products WHERE id = ?', [req.params.id]);
  if (existing.length === 0) {
    if (req.file) fs.unlink(req.file.path, () => {});
    return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
  }

  const { data, errors, duplicate } = await validateProduct(req.body, req.params.id);
  if (Object.keys(errors).length > 0) return rejectProduct(req, res, errors, duplicate);

  const imageUrl = req.file ? '/uploads/' + req.file.filename : existing[0].image_url;
  await pool.query(
    `UPDATE products SET code = ?, name = ?, category_id = ?, image_url = ?, price = ?, description = ?, is_active = ?
     WHERE id = ?`,
    [data.code, data.name, data.category_id, imageUrl, data.price, data.description, data.is_active, req.params.id]
  );
  res.json({ data: { id: Number(req.params.id) } });
}

// PATCH /api/products/:id/status { is_active: true|false } — bật/tắt kinh doanh nhanh từ bảng sản phẩm
async function setStatus(req, res) {
  if (typeof req.body.is_active !== 'boolean') {
    return res.status(400).json({ message: 'is_active phải là true hoặc false' });
  }
  const [rows] = await pool.query(
    'SELECT c.is_active AS category_active FROM products p JOIN categories c ON c.id = p.category_id WHERE p.id = ?', [req.params.id]);
  if (rows.length === 0) return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
  if (req.body.is_active && !rows[0].category_active) {
    return res.status(409).json({ message: 'Danh mục của sản phẩm đang bị ẩn, hãy hiện lại danh mục trước' });
  }
  await pool.query('UPDATE products SET is_active = ? WHERE id = ?', [req.body.is_active ? 1 : 0, req.params.id]);
  res.json({ data: { id: Number(req.params.id), is_active: req.body.is_active ? 1 : 0 } });
}

// POST /api/products/:id/images (multipart, file ở trường 'image') — thêm 1 ảnh phụ
async function addImage(req, res) {
  if (!req.file) return res.status(400).json({ message: 'Vui lòng chọn ảnh' });
  const [products] = await pool.query('SELECT id FROM products WHERE id = ?', [req.params.id]);
  const [[{ count }]] = await pool.query('SELECT COUNT(*) AS count FROM product_images WHERE product_id = ?', [req.params.id]);
  if (products.length === 0 || count >= MAX_EXTRA_IMAGES) {
    fs.unlink(req.file.path, () => {});
    return products.length === 0
      ? res.status(404).json({ message: 'Không tìm thấy sản phẩm' })
      : res.status(400).json({ message: `Mỗi sản phẩm tối đa ${MAX_EXTRA_IMAGES} ảnh phụ` });
  }
  const imageUrl = '/uploads/' + req.file.filename;
  const [result] = await pool.query('INSERT INTO product_images (product_id, image_url) VALUES (?, ?)', [req.params.id, imageUrl]);
  res.status(201).json({ data: { id: result.insertId, image_url: imageUrl } });
}

// DELETE /api/products/:id/images/:imageId — xóa ảnh phụ (ảnh không phải dữ liệu lịch sử nên xóa hẳn)
async function removeImage(req, res) {
  const [rows] = await pool.query(
    'SELECT image_url FROM product_images WHERE id = ? AND product_id = ?', [req.params.imageId, req.params.id]);
  if (rows.length === 0) return res.status(404).json({ message: 'Không tìm thấy ảnh' });
  await pool.query('DELETE FROM product_images WHERE id = ?', [req.params.imageId]);
  fs.unlink(path.join(__dirname, '..', rows[0].image_url), () => {});
  res.json({ message: 'Đã xóa ảnh' });
}

module.exports = { listActive, getActive, listAll, getAny, create, update, setStatus, addImage, removeImage };
