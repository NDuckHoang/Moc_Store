// Chi tiết đơn của khách + hủy đơn (chỉ khi còn "Chờ xác nhận").
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import OrderDetail from '../components/OrderDetail';
import EmptyState from '../components/EmptyState';
import Loading from '../components/Loading';

export default function OrderDetailPage() {
  const { id } = useParams();
  const toast = useToast();
  const confirm = useConfirm();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState(false);

  async function loadOrder() {
    try {
      const res = await api.get(`/orders/${id}`);
      setOrder(res.data.data);
    } catch (err) {
      setError(getErrorMessage(err)); // vd: xem đơn của người khác => "Không tìm thấy đơn hàng"
    }
  }

  useEffect(() => {
    loadOrder();
  }, [id]);

  async function handleCancel() {
    const ok = await confirm({
      title: `Hủy đơn ${order.code}?`,
      message: 'Đơn hàng sẽ chuyển sang trạng thái "Đã hủy" và không thể khôi phục.',
      confirmText: 'Hủy đơn hàng',
      danger: true,
    });
    if (!ok) return;
    setCancelling(true);
    try {
      await api.patch(`/orders/${id}/cancel`);
      toast.success('Đã hủy đơn hàng');
    } catch (err) {
      toast.error(getErrorMessage(err)); // vd: nhân viên vừa xác nhận đơn
    }
    setCancelling(false);
    loadOrder(); // tải lại để thấy trạng thái mới nhất
  }

  if (error) {
    return (
      <div className="container page">
        <EmptyState title={error} action={<Link to="/orders" className="btn btn-secondary">Về danh sách đơn</Link>} />
      </div>
    );
  }
  if (!order) return <Loading />;

  return (
    <div className="container page">
      <nav className="breadcrumb"><Link to="/orders">Đơn hàng của tôi</Link><span>/</span><span>{order.code}</span></nav>
      <h1 className="mb-20">Đơn hàng {order.code}</h1>
      <OrderDetail
        order={order}
        actions={order.status === 'Chờ xác nhận' && (
          <>
            <button className="btn btn-danger-outline btn-block" onClick={handleCancel} disabled={cancelling}>
              {cancelling ? 'Đang hủy…' : 'Hủy đơn hàng'}
            </button>
            <p className="text-muted text-small mt-8">Bạn chỉ có thể hủy khi đơn đang chờ xác nhận.</p>
          </>
        )}
      />
    </div>
  );
}
