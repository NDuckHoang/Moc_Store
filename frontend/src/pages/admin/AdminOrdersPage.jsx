// Danh sách đơn cho nhân viên: tìm theo mã đơn, lọc theo trạng thái và khoảng ngày đặt.
// Bộ lọc nằm trên URL nên quay lại từ trang chi tiết vẫn giữ nguyên.
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Search, ReceiptText, Download } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import StatusBadge, { ORDER_STATUSES } from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import Loading from '../../components/Loading';
import { formatDateTime, formatMoney } from '../../utils/format';
import { downloadCsv } from '../../utils/csv';

// user_id: mở từ trang Khách hàng để xem đơn của 1 khách
const FILTER_KEYS = ['code', 'status', 'from', 'to', 'user_id'];

export default function AdminOrdersPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = Object.fromEntries(FILTER_KEYS.map((k) => [k, searchParams.get(k) || '']));
  const [codeInput, setCodeInput] = useState(filters.code);
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (filters.from && filters.to && filters.from > filters.to) {
      setError('Ngày bắt đầu phải trước hoặc bằng ngày kết thúc');
      return;
    }
    setOrders(null);
    api.get('/orders', { params: filters })
      .then((res) => {
        setOrders(res.data.data);
        setError('');
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, [searchParams]);

  function updateFilter(name, value) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(name, value);
    else next.delete(name);
    setSearchParams(next);
  }

  function handleCodeSearch(e) {
    e.preventDefault();
    updateFilter('code', codeInput.trim());
  }

  const hasFilter = FILTER_KEYS.some((k) => filters[k]);

  // Xuất đúng danh sách đang lọc
  function exportCsv() {
    downloadCsv(`don-hang-${new Date().toLocaleDateString('sv-SE')}.csv`, [
      { label: 'Mã đơn', value: (o) => o.code },
      { label: 'Khách hàng', value: (o) => o.customer_name },
      { label: 'Người nhận', value: (o) => o.recipient_name },
      { label: 'Ngày đặt', value: (o) => o.created_at },
      { label: 'Số lượng', value: (o) => o.item_count },
      { label: 'Tổng tiền', value: (o) => o.total_amount },
      { label: 'Trạng thái', value: (o) => o.status },
      { label: 'Ngày hoàn thành', value: (o) => o.completed_at },
    ], orders);
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Đơn hàng</h1>
          <p className="text-muted">
            {orders ? `${orders.length} đơn hàng` : ' '}
            {filters.user_id && orders?.[0] && ` của khách ${orders[0].customer_name}`}
          </p>
        </div>
        <button className="btn btn-secondary" onClick={exportCsv} disabled={!orders || orders.length === 0}>
          <Download size={16} />Xuất CSV
        </button>
      </div>

      <div className="toolbar">
        <form onSubmit={handleCodeSearch} className="search-input">
          <Search size={16} />
          <input className="input" placeholder="Tìm mã đơn, vd DH000012" value={codeInput} onChange={(e) => setCodeInput(e.target.value)} />
        </form>
        <select className="input" value={filters.status} onChange={(e) => updateFilter('status', e.target.value)} aria-label="Trạng thái">
          <option value="">Tất cả trạng thái</option>
          {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <div className="date-range">
          <input className="input" type="date" value={filters.from} onChange={(e) => updateFilter('from', e.target.value)} aria-label="Đặt từ ngày" title="Đặt từ ngày" />
          <span className="text-muted">–</span>
          <input className="input" type="date" value={filters.to} onChange={(e) => updateFilter('to', e.target.value)} aria-label="Đặt đến ngày" title="Đặt đến ngày" />
        </div>
        {hasFilter && (
          <button className="btn btn-ghost" onClick={() => { setCodeInput(''); setSearchParams({}); }}>Xóa bộ lọc</button>
        )}
      </div>

      <section className="card card-flush">
        {error ? (
          <EmptyState title={error} />
        ) : !orders ? (
          <Loading />
        ) : orders.length === 0 ? (
          <EmptyState icon={ReceiptText} title="Không có đơn hàng nào khớp bộ lọc" />
        ) : (
          <div className="table-wrap">
            <table className="table table-hover">
              <thead>
                <tr><th>Mã đơn</th><th>Khách hàng</th><th>Ngày đặt</th><th className="num">SL</th><th className="num">Tổng tiền</th><th>Trạng thái</th></tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} onClick={() => navigate(`/admin/orders/${o.id}`)}>
                    <td><Link to={`/admin/orders/${o.id}`} className="link strong">{o.code}</Link></td>
                    <td>{o.customer_name}</td>
                    <td>{formatDateTime(o.created_at)}</td>
                    <td className="num">{o.item_count}</td>
                    <td className="num strong">{formatMoney(o.total_amount)}</td>
                    <td><StatusBadge status={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
