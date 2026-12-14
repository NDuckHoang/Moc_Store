// Lịch sử mua hàng của khách (backend tự lọc theo người đang đăng nhập).
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ReceiptText } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import Loading from '../components/Loading';
import { formatDateTime, formatMoney } from '../utils/format';

export default function OrdersPage() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/orders')
      .then((res) => setOrders(res.data.data))
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  if (error) return <div className="container page"><EmptyState title={error} /></div>;
  if (!orders) return <Loading />;

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <h1>Đơn hàng của tôi</h1>
          <p className="text-muted">{orders.length} đơn hàng</p>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={ReceiptText}
            title="Bạn chưa có đơn hàng nào"
            action={<Link to="/products" className="btn btn-primary">Bắt đầu mua sắm</Link>}
          />
        </div>
      ) : (
        <div className="card card-flush">
          <div className="table-wrap">
            <table className="table table-hover">
              <thead>
                <tr><th>Mã đơn</th><th>Ngày đặt</th><th>Người nhận</th><th className="num">Số lượng</th><th className="num">Tổng tiền</th><th>Trạng thái</th></tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} onClick={() => navigate(`/orders/${o.id}`)}>
                    <td><Link to={`/orders/${o.id}`} className="link strong">{o.code}</Link></td>
                    <td>{formatDateTime(o.created_at)}</td>
                    <td>{o.recipient_name}</td>
                    <td className="num">{o.item_count}</td>
                    <td className="num strong">{formatMoney(o.total_amount)}</td>
                    <td><StatusBadge status={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
