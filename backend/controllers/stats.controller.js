// Thống kê cho nhân viên. Doanh thu và sản phẩm bán chạy CHỈ tính đơn "Hoàn thành"
// (đơn đã hủy hay chưa giao xong không được tính).
const pool = require('../config/db');
const { DATE_REGEX } = require('../utils/helpers');

// 'sv-SE' cho định dạng YYYY-MM-DD theo giờ máy chủ (toISOString dùng giờ UTC, lệch 7 tiếng ở Việt Nam)
function toDateString(date) {
  return date.toLocaleDateString('sv-SE');
}

// GET /api/stats?from=YYYY-MM-DD&to=YYYY-MM-DD
// Ô tổng quan, số đơn theo trạng thái, top bán chạy: tính trên toàn bộ thời gian.
// Biểu đồ doanh thu theo ngày: trong khoảng from–to (mặc định 30 ngày gần nhất).
async function getStats(req, res) {
  const from = req.query.from || toDateString(new Date(Date.now() - 29 * 86400000));
  const to = req.query.to || toDateString(new Date());
  if (!DATE_REGEX.test(from) || !DATE_REGEX.test(to) || from > to) {
    return res.status(400).json({ message: 'Khoảng ngày không hợp lệ (từ ngày phải trước hoặc bằng đến ngày)' });
  }

  const [[summary]] = await pool.query(
    `SELECT
       COALESCE(SUM(CASE WHEN status = 'Hoàn thành' THEN total_amount END), 0) AS total_revenue,
       COUNT(*) AS total_orders,
       SUM(status = 'Chờ xác nhận') AS pending_orders,
       SUM(status = 'Hoàn thành') AS completed_orders
     FROM orders`
  );

  // Doanh thu theo NGÀY HOÀN THÀNH (lúc thực sự giao xong), không theo ngày đặt
  const [revenueByDay] = await pool.query(
    `SELECT DATE(completed_at) AS day, COUNT(*) AS order_count, SUM(total_amount) AS revenue
     FROM orders
     WHERE status = 'Hoàn thành' AND completed_at >= ? AND completed_at < DATE_ADD(?, INTERVAL 1 DAY)
     GROUP BY DATE(completed_at)
     ORDER BY day`,
    [from, to]
  );

  const [ordersByStatus] = await pool.query('SELECT status, COUNT(*) AS count FROM orders GROUP BY status');

  // Bán chạy = tổng số lượng trong chi tiết các đơn đã hoàn thành
  const [topProducts] = await pool.query(
    `SELECT p.id, p.code, p.name, p.image_url, SUM(od.quantity) AS sold,
            SUM(od.quantity * od.unit_price) AS revenue
     FROM order_details od
     JOIN orders o ON o.id = od.order_id
     JOIN products p ON p.id = od.product_id
     WHERE o.status = 'Hoàn thành'
     GROUP BY p.id
     ORDER BY sold DESC, revenue DESC
     LIMIT 5`
  );

  res.json({
    data: {
      from,
      to,
      summary: {
        totalRevenue: summary.total_revenue,
        totalOrders: summary.total_orders,
        pendingOrders: summary.pending_orders || 0,
        completedOrders: summary.completed_orders || 0,
      },
      revenueByDay,
      ordersByStatus,
      topProducts,
    },
  });
}

module.exports = { getStats };
