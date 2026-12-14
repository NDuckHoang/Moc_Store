// Trang tổng quan cho nhân viên: số liệu tổng, doanh thu theo ngày hoàn thành,
// số đơn theo trạng thái, top 5 sản phẩm bán chạy.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Wallet, ReceiptText, Clock, CircleCheck } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge, { ORDER_STATUSES } from '../../components/StatusBadge';
import Loading from '../../components/Loading';
import { formatDate, formatMoney, formatShortMoney, productImage, toInputDate } from '../../utils/format';

// Tạo đủ mọi ngày trong khoảng (ngày không có doanh thu = 0) để trục thời gian liên tục
function fillDays(from, to, rows) {
  const byDay = Object.fromEntries(rows.map((r) => [r.day, r]));
  const days = [];
  for (let d = new Date(from + 'T00:00:00'); d <= new Date(to + 'T00:00:00'); d.setDate(d.getDate() + 1)) {
    const key = toInputDate(d);
    days.push({
      day: key,
      label: formatDate(key).slice(0, 5), // dd/mm
      revenue: byDay[key]?.revenue || 0,
      orders: byDay[key]?.order_count || 0,
    });
  }
  return days;
}

export default function DashboardPage() {
  const toast = useToast();
  const [range, setRange] = useState({
    from: toInputDate(new Date(Date.now() - 29 * 86400000)),
    to: toInputDate(),
  });
  const [stats, setStats] = useState(null);

  useEffect(() => {
    if (range.from > range.to) return; // khoảng ngày sai thì không gọi API
    api.get('/stats', { params: range })
      .then((res) => setStats(res.data.data))
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [range]);

  if (!stats) return <Loading />;

  const { summary } = stats;
  const chartData = fillDays(stats.from, stats.to, stats.revenueByDay);
  const rangeRevenue = stats.revenueByDay.reduce((sum, d) => sum + d.revenue, 0);
  const statusCount = Object.fromEntries(stats.ordersByStatus.map((s) => [s.status, s.count]));
  const maxStatusCount = Math.max(1, ...stats.ordersByStatus.map((s) => s.count));

  const cards = [
    { label: 'Tổng doanh thu', value: formatMoney(summary.totalRevenue), icon: Wallet, note: 'Từ các đơn đã hoàn thành' },
    { label: 'Tổng số đơn hàng', value: summary.totalOrders, icon: ReceiptText, note: 'Tất cả trạng thái' },
    { label: 'Chờ xác nhận', value: summary.pendingOrders, icon: Clock, note: 'Cần xử lý', link: '/admin/orders?status=Chờ xác nhận' },
    { label: 'Đã hoàn thành', value: summary.completedOrders, icon: CircleCheck, note: 'Đơn giao thành công' },
  ];

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Tổng quan</h1>
          <p className="text-muted">Số liệu bán hàng của cửa hàng</p>
        </div>
      </div>

      <div className="stat-grid">
        {cards.map(({ label, value, icon: Icon, note, link }) => {
          const content = (
            <>
              <div className="stat-card-top"><span>{label}</span><Icon size={18} /></div>
              <div className="stat-card-value">{value}</div>
              <div className="text-muted text-small">{note}</div>
            </>
          );
          return link
            ? <Link key={label} to={link} className="stat-card stat-card-link">{content}</Link>
            : <div key={label} className="stat-card">{content}</div>;
        })}
      </div>

      <section className="card">
        <div className="card-header card-header-wrap">
          <div>
            <h3>Doanh thu theo ngày hoàn thành</h3>
            <p className="text-muted text-small">{formatMoney(rangeRevenue)} trong khoảng đã chọn</p>
          </div>
          <div className="date-range">
            <input className="input input-sm" type="date" value={range.from} max={range.to} onChange={(e) => setRange({ ...range, from: e.target.value })} aria-label="Từ ngày" />
            <span className="text-muted">–</span>
            <input className="input input-sm" type="date" value={range.to} min={range.from} onChange={(e) => setRange({ ...range, to: e.target.value })} aria-label="Đến ngày" />
          </div>
        </div>
        <div className="chart-box">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#ececec" />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#737373' }} tickLine={false} axisLine={{ stroke: '#e5e5e5' }} interval="preserveStartEnd" minTickGap={24} />
              <YAxis tickFormatter={formatShortMoney} tick={{ fontSize: 12, fill: '#737373' }} tickLine={false} axisLine={false} width={56} />
              <Tooltip
                cursor={{ fill: '#f4f4f2' }}
                formatter={(value) => [formatMoney(value), 'Doanh thu']}
                labelFormatter={(label, payload) => {
                  const row = payload?.[0]?.payload;
                  return row ? `${formatDate(row.day)} · ${row.orders} đơn` : label;
                }}
              />
              <Bar dataKey="revenue" fill="#1f5f45" radius={[4, 4, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="dashboard-grid">
        <section className="card">
          <div className="card-header">
            <h3>Đơn hàng theo trạng thái</h3>
            <Link to="/admin/orders" className="link text-small">Xem tất cả</Link>
          </div>
          <ul className="status-bars">
            {ORDER_STATUSES.map((status) => (
              <li key={status}>
                <Link to={`/admin/orders?status=${encodeURIComponent(status)}`} className="status-bar-row">
                  <StatusBadge status={status} />
                  <div className="status-bar-track">
                    <div className="status-bar-fill" style={{ width: `${((statusCount[status] || 0) / maxStatusCount) * 100}%` }} />
                  </div>
                  <span className="strong">{statusCount[status] || 0}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="card card-flush">
          <div className="card-header">
            <h3>Top 5 sản phẩm bán chạy</h3>
            <span className="text-muted text-small">Tính trên đơn đã hoàn thành</span>
          </div>
          {stats.topProducts.length === 0 ? (
            <p className="text-muted card-body">Chưa có đơn hoàn thành.</p>
          ) : (
            <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Sản phẩm</th><th className="num">Đã bán</th><th className="num">Doanh thu</th></tr></thead>
              <tbody>
                {stats.topProducts.map((p, index) => (
                  <tr key={p.id}>
                    <td>
                      <div className="product-cell">
                        <span className="rank">{index + 1}</span>
                        <img className="thumb" src={productImage(p.image_url)} alt="" />
                        <div>
                          <div>{p.name}</div>
                          <div className="text-muted text-small">{p.code}</div>
                        </div>
                      </div>
                    </td>
                    <td className="num">{p.sold}</td>
                    <td className="num strong">{formatMoney(p.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
