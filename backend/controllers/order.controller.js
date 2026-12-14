// Đơn hàng: khách đặt/xem/hủy đơn của mình; nhân viên xem, lọc và cập nhật trạng thái mọi đơn.
const pool = require('../config/db');
const { transaction, httpError, DATE_REGEX, isPositiveInt } = require('../utils/helpers');
const { formatAddress } = require('../utils/locations');
const { FREE_SHIPPING_FROM, calcShippingFee, SELECT_COUPON_BY_CODE, calcDiscount } = require('../utils/pricing');
const { sendMailInBackground } = require('../utils/mailer');
const { orderPlacedEmail, orderStatusEmail } = require('../utils/emails');

// Trạng thái chỉ đi một chiều. Đây là "luật" duy nhất về chuyển trạng thái trong hệ thống.
const NEXT_STATUS = {
  'Chờ xác nhận': 'Đã xác nhận',
  'Đã xác nhận': 'Đang giao',
  'Đang giao': 'Hoàn thành',
};
const ALL_STATUSES = ['Chờ xác nhận', 'Đã xác nhận', 'Đang giao', 'Hoàn thành', 'Đã hủy'];
// Khách chỉ hủy được đơn chưa xác nhận. Nhân viên hủy được đơn chưa hoàn thành (vd khách bom hàng khi đang giao).
const CUSTOMER_CANCELLABLE = ['Chờ xác nhận'];
const STAFF_CANCELLABLE = ['Chờ xác nhận', 'Đã xác nhận', 'Đang giao'];

// Ghi 1 dòng lịch sử trạng thái. Luôn gọi bằng conn của transaction đang đổi trạng thái,
// để "đổi trạng thái" và "ghi lịch sử" cùng thành công hoặc cùng rollback.
function addHistory(conn, orderId, status, userId, note = null) {
  return conn.query('INSERT INTO order_status_history (order_id, status, changed_by, note) VALUES (?, ?, ?, ?)',
    [orderId, status, userId, note]);
}

// Chuẩn bị đơn hàng từ giỏ: kiểm tra địa chỉ, sản phẩm, tồn kho, mã giảm giá và TÍNH TIỀN.
// Dùng chung cho xem trước (preview) và đặt hàng thật, nên số tiền khách thấy = số tiền được lưu.
// lock = true (lúc đặt thật): khóa các dòng sản phẩm và mã giảm giá bằng FOR UPDATE đến hết transaction.
async function prepareOrder(conn, userId, body, lock) {
  const forUpdate = lock ? 'FOR UPDATE' : '';

  // Bước 2: địa chỉ phải tồn tại và thuộc về chính khách đang đặt
  if (!isPositiveInt(body.address_id)) throw httpError(400, 'Vui lòng chọn địa chỉ nhận hàng');
  const [addresses] = await conn.query(
    'SELECT recipient_name, phone, province_code, ward_code, street FROM addresses WHERE id = ? AND user_id = ?',
    [body.address_id, userId]
  );
  if (addresses.length === 0) throw httpError(400, 'Địa chỉ nhận hàng không hợp lệ');
  const address = addresses[0];

  const note = String(body.note ?? '').trim();
  if (note.length > 500) throw httpError(400, 'Ghi chú tối đa 500 ký tự', { note: 'Ghi chú tối đa 500 ký tự' });

  // FOR UPDATE khóa các dòng sản phẩm trong giỏ đến khi transaction kết thúc.
  // Người khác đặt cùng sản phẩm phải chờ, nên không thể cùng đọc "còn 1" rồi cùng trừ kho xuống âm.
  const [items] = await conn.query(
    `SELECT c.product_id, c.quantity, p.name, p.price, p.stock, p.is_active
     FROM cart_items c JOIN products p ON p.id = c.product_id
     WHERE c.user_id = ?
     ORDER BY c.product_id
     ${forUpdate}`,
    [userId]
  );
  if (items.length === 0) throw httpError(400, 'Giỏ hàng đang trống');

  // Bước 3 + 5: gom TẤT CẢ sản phẩm có vấn đề để khách điều chỉnh một lần
  const problems = [];
  for (const item of items) {
    if (!item.is_active) {
      problems.push({ product_id: item.product_id, name: item.name, requested: item.quantity, available: 0,
        message: `Sản phẩm "${item.name}" đã ngừng kinh doanh, vui lòng xóa khỏi giỏ` });
    } else if (item.quantity > item.stock) {
      problems.push({ product_id: item.product_id, name: item.name, requested: item.quantity, available: item.stock,
        message: item.stock === 0
          ? `Sản phẩm "${item.name}" đã hết hàng`
          : `Sản phẩm "${item.name}" chỉ còn ${item.stock} trong kho, bạn đang chọn ${item.quantity}` });
    }
  }
  // throw bên trong transaction() => ROLLBACK: không tạo đơn, không trừ kho
  if (problems.length > 0) throw httpError(409, 'Một số sản phẩm trong giỏ cần điều chỉnh', problems);

  // Bước 4: tiền hàng tính từ giá hiện tại trong CSDL; phí ship và giảm giá cũng do backend tính
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shippingFee = calcShippingFee(address.province_code, subtotal);

  let coupon = null;
  let discount = 0;
  const couponCode = String(body.coupon_code ?? '').trim().toUpperCase();
  if (couponCode) {
    const [rows] = await conn.query(`${SELECT_COUPON_BY_CODE} ${forUpdate}`, [couponCode]);
    coupon = rows[0];
    discount = calcDiscount(coupon, subtotal); // mã không hợp lệ => ném lỗi 400
  }

  return {
    address, items, note, coupon,
    subtotal, shippingFee, discount,
    total: subtotal + shippingFee - discount,
  };
}

// Email cho khách SAU KHI transaction đã commit (đơn chắc chắn đã lưu). Chạy nền: không làm chậm
// hay làm hỏng response; lỗi chỉ ghi log. placed = true: email xác nhận đặt hàng, false: email đổi trạng thái.
// note: lý do hủy (nếu có) để ghi vào email.
function notifyCustomer(orderId, placed, note = null) {
  (async () => {
    const [rows] = await pool.query(
      'SELECT o.*, u.email, u.full_name FROM orders o JOIN users u ON u.id = o.user_id WHERE o.id = ?', [orderId]);
    const order = rows[0];
    let mail = orderStatusEmail(order, note);
    if (placed) {
      const [items] = await pool.query(
        'SELECT p.name, od.quantity, od.unit_price FROM order_details od JOIN products p ON p.id = od.product_id WHERE od.order_id = ? ORDER BY od.id',
        [orderId]);
      mail = orderPlacedEmail(order, items);
    }
    sendMailInBackground({ to: order.email, ...mail });
  })().catch((err) => console.error('[Email] Không chuẩn bị được email đơn hàng:', err.message));
}

// POST /api/orders/preview { address_id, coupon_code? } — xem trước số tiền ở trang đặt hàng (không ghi gì vào CSDL)
async function previewOrder(req, res) {
  const order = await transaction((conn) => prepareOrder(conn, req.user.id, req.body, false));
  res.json({
    data: {
      subtotal: order.subtotal,
      shipping_fee: order.shippingFee,
      discount_amount: order.discount,
      total_amount: order.total,
      coupon: order.coupon ? { code: order.coupon.code, description: order.coupon.description } : null,
      free_shipping_from: FREE_SHIPPING_FROM,
    },
  });
}

// POST /api/orders { address_id, coupon_code?, note? } — đặt toàn bộ sản phẩm trong giỏ.
// Client chỉ gửi địa chỉ, mã giảm giá, ghi chú; sản phẩm, số lượng lấy từ giỏ trong CSDL; giá, phí ship, giảm giá do backend tính.
// => Không tin bất kỳ giá tiền hay tổng tiền nào từ front-end.
async function placeOrder(req, res) {
  const userId = req.user.id;

  // Bước 2 -> 10 nằm trong MỘT transaction: lỗi ở bất kỳ bước nào thì rollback toàn bộ
  const order = await transaction(async (conn) => {
    const prepared = await prepareOrder(conn, userId, req.body, true);
    const { address, items, coupon } = prepared;

    // Bước 6: tạo đơn, sao chép thông tin người nhận và địa chỉ đầy đủ tại thời điểm đặt
    const [result] = await conn.query(
      `INSERT INTO orders (user_id, recipient_name, phone, address_line, note,
                           subtotal, shipping_fee, discount_amount, coupon_id, coupon_code, total_amount)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, address.recipient_name, address.phone, formatAddress(address), prepared.note || null,
        prepared.subtotal, prepared.shippingFee, prepared.discount, coupon?.id ?? null, coupon?.code ?? null, prepared.total]
    );
    const orderId = result.insertId;
    const code = 'DH' + String(orderId).padStart(6, '0');
    await conn.query('UPDATE orders SET code = ? WHERE id = ?', [code, orderId]);
    await addHistory(conn, orderId, 'Chờ xác nhận', userId);

    // Bước 7 + 8: lưu chi tiết đơn với unit_price = giá lúc đặt
    // (sau này nhân viên đổi giá thì đơn cũ vẫn giữ đúng số tiền đã đặt)
    await conn.query(
      'INSERT INTO order_details (order_id, product_id, quantity, unit_price) VALUES ?',
      [items.map((item) => [orderId, item.product_id, item.quantity, item.price])]
    );

    // Bước 9: trừ tồn kho từng sản phẩm
    for (const item of items) {
      await conn.query('UPDATE products SET stock = stock - ? WHERE id = ?', [item.quantity, item.product_id]);
    }

    // Dùng mã giảm giá: tăng số lượt đã dùng (dòng mã đã bị khóa FOR UPDATE nên 2 người không cùng lấy lượt cuối)
    if (coupon) await conn.query('UPDATE coupons SET used_count = used_count + 1 WHERE id = ?', [coupon.id]);

    // Đặt thành công thì làm trống giỏ
    await conn.query('DELETE FROM cart_items WHERE user_id = ?', [userId]);
    return { id: orderId, code };
  }); // Bước 10: transaction() tự COMMIT khi không có lỗi

  notifyCustomer(order.id, true);
  res.status(201).json({ data: order });
}

// GET /api/orders
// - Khách: chỉ đơn của mình.
// - Nhân viên: mọi đơn, lọc theo ?status=&code=&from=&to= (from/to là ngày đặt, YYYY-MM-DD)
async function list(req, res) {
  const where = [];
  const params = [];

  if (req.user.role === 'customer') {
    where.push('o.user_id = ?');
    params.push(req.user.id);
  } else {
    const { status, code, from, to, user_id: customerId } = req.query;
    if (customerId) {
      where.push('o.user_id = ?'); // xem đơn của 1 khách (từ trang Khách hàng)
      params.push(customerId);
    }
    if ((from && !DATE_REGEX.test(from)) || (to && !DATE_REGEX.test(to))) {
      return res.status(400).json({ message: 'Ngày lọc không hợp lệ' });
    }
    if (status) {
      where.push('o.status = ?');
      params.push(status);
    }
    if (code) {
      where.push('o.code LIKE ?');
      params.push('%' + code.trim() + '%');
    }
    if (from) {
      where.push('o.created_at >= ?');
      params.push(from);
    }
    if (to) {
      // "đến ngày X" phải gồm cả ngày X, nên so sánh với 0h ngày X+1
      where.push('o.created_at < DATE_ADD(?, INTERVAL 1 DAY)');
      params.push(to);
    }
  }

  const [rows] = await pool.query(
    `SELECT o.id, o.code, o.status, o.total_amount, o.recipient_name, o.created_at, o.completed_at,
            u.full_name AS customer_name,
            (SELECT SUM(quantity) FROM order_details WHERE order_id = o.id) AS item_count
     FROM orders o JOIN users u ON u.id = o.user_id
     ${where.length > 0 ? 'WHERE ' + where.join(' AND ') : ''}
     ORDER BY o.created_at DESC, o.id DESC`,
    params
  );
  res.json({ data: rows });
}

// GET /api/orders/:id — chi tiết đơn.
// Khách xem đơn của người khác => 404 (giống như đơn không tồn tại, không tiết lộ thông tin).
async function getDetail(req, res) {
  const isStaff = req.user.role === 'staff';
  const [orders] = await pool.query(
    `SELECT o.*, u.full_name AS customer_name, u.email AS customer_email
     FROM orders o JOIN users u ON u.id = o.user_id
     WHERE o.id = ? AND (? OR o.user_id = ?)`,
    [req.params.id, isStaff, req.user.id]
  );
  if (orders.length === 0) return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });

  // JOIN products để lấy tên, ảnh. Sản phẩm ngừng kinh doanh vẫn còn trong bảng nên đơn cũ vẫn hiển thị đủ.
  const [items] = await pool.query(
    `SELECT od.product_id, p.code, p.name, p.image_url, p.is_active, od.quantity, od.unit_price,
            od.quantity * od.unit_price AS line_total
     FROM order_details od JOIN products p ON p.id = od.product_id
     WHERE od.order_id = ?
     ORDER BY od.id`,
    [req.params.id]
  );
  // Lịch sử trạng thái. Khách chỉ thấy "Cửa hàng", không thấy tên nhân viên xử lý.
  const [history] = await pool.query(
    `SELECT h.status, h.note, h.created_at, u.role AS changed_by_role,
            IF(? OR u.role = 'customer', u.full_name, NULL) AS changed_by_name
     FROM order_status_history h JOIN users u ON u.id = h.changed_by
     WHERE h.order_id = ?
     ORDER BY h.created_at, h.id`,
    [isStaff, req.params.id]
  );
  const order = orders[0];
  order.items = items;
  order.history = history;
  order.can_staff_cancel = STAFF_CANCELLABLE.includes(order.status);
  order.next_status = NEXT_STATUS[order.status] || null; // giao diện nhân viên dùng để hiện nút bước kế tiếp
  res.json({ data: order });
}

// PATCH /api/orders/:id/cancel { reason? } — hủy đơn và hoàn kho ĐÚNG 1 lần.
// - Khách: chỉ đơn của mình, khi còn "Chờ xác nhận"; không cần lý do.
// - Nhân viên: mọi đơn chưa hoàn thành ("Chờ xác nhận", "Đã xác nhận", "Đang giao"); BẮT BUỘC ghi lý do.
async function cancel(req, res) {
  const isStaff = req.user.role === 'staff';
  const reason = String(req.body?.reason ?? '').trim();
  if (isStaff && !reason) return res.status(400).json({ message: 'Vui lòng nhập lý do hủy đơn', errors: { reason: 'Vui lòng nhập lý do hủy đơn' } });
  if (reason.length > 255) return res.status(400).json({ message: 'Lý do tối đa 255 ký tự', errors: { reason: 'Lý do tối đa 255 ký tự' } });
  const allowed = isStaff ? STAFF_CANCELLABLE : CUSTOMER_CANCELLABLE;

  await transaction(async (conn) => {
    // Cập nhật CÓ ĐIỀU KIỆN trong 1 câu lệnh: vừa kiểm tra vừa đổi trạng thái.
    // Bấm hủy 2 lần (hoặc đơn vừa được chuyển bước) thì lần sau điều kiện status sai => affectedRows = 0
    // => không chạy tới bước hoàn kho. Đây là cách chống hoàn kho nhiều lần.
    // (? OR user_id = ?): nhân viên hủy được mọi đơn, khách chỉ đơn của mình.
    const [result] = await conn.query(
      "UPDATE orders SET status = 'Đã hủy' WHERE id = ? AND (? OR user_id = ?) AND status IN (?)",
      [req.params.id, isStaff, req.user.id, allowed]
    );

    if (result.affectedRows !== 1) {
      const [rows] = await conn.query('SELECT status FROM orders WHERE id = ? AND (? OR user_id = ?)', [req.params.id, isStaff, req.user.id]);
      if (rows.length === 0) throw httpError(404, 'Không tìm thấy đơn hàng');
      throw httpError(409, isStaff
        ? `Không thể hủy đơn đang ở trạng thái "${rows[0].status}".`
        : `Chỉ hủy được đơn đang "Chờ xác nhận". Đơn này đang ở trạng thái "${rows[0].status}".`);
    }

    // Hoàn số lượng của từng sản phẩm trong đơn về kho
    await conn.query(
      `UPDATE products p JOIN order_details od ON od.product_id = p.id
       SET p.stock = p.stock + od.quantity
       WHERE od.order_id = ?`,
      [req.params.id]
    );
    // Đơn có dùng mã giảm giá thì trả lại lượt dùng (cũng chỉ chạy 1 lần nhờ điều kiện ở trên)
    await conn.query(
      'UPDATE coupons c JOIN orders o ON o.coupon_id = c.id SET c.used_count = c.used_count - 1 WHERE o.id = ?',
      [req.params.id]
    );
    await addHistory(conn, req.params.id, 'Đã hủy', req.user.id, reason || null);
  });
  notifyCustomer(req.params.id, false, reason || null);
  res.json({ data: { id: Number(req.params.id), status: 'Đã hủy' } });
}

// PATCH /api/orders/:id/status { status } — nhân viên chuyển sang bước KẾ TIẾP, không nhảy cóc, không lùi
async function updateStatus(req, res) {
  const newStatus = req.body.status;
  if (!ALL_STATUSES.includes(newStatus)) return res.status(400).json({ message: 'Trạng thái không hợp lệ' });

  const [rows] = await pool.query('SELECT status FROM orders WHERE id = ?', [req.params.id]);
  if (rows.length === 0) return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });

  const current = rows[0].status;
  if (NEXT_STATUS[current] !== newStatus) {
    const hint = NEXT_STATUS[current] ? `chỉ có thể chuyển sang "${NEXT_STATUS[current]}"` : 'đơn đã kết thúc';
    return res.status(409).json({ message: `Không thể chuyển từ "${current}" sang "${newStatus}": ${hint}` });
  }

  await transaction(async (conn) => {
    // WHERE status = current: nếu trong lúc này khách vừa hủy đơn thì không ghi đè
    const [result] = await conn.query(
      `UPDATE orders SET status = ?, completed_at = IF(? = 'Hoàn thành', NOW(), completed_at)
       WHERE id = ? AND status = ?`,
      [newStatus, newStatus, req.params.id, current]
    );
    if (result.affectedRows === 0) throw httpError(409, 'Đơn hàng vừa được cập nhật bởi người khác, vui lòng tải lại');
    await addHistory(conn, req.params.id, newStatus, req.user.id);
  });
  notifyCustomer(req.params.id, false);
  res.json({ data: { id: Number(req.params.id), status: newStatus } });
}

module.exports = { previewOrder, placeOrder, list, getDetail, cancel, updateStatus };
