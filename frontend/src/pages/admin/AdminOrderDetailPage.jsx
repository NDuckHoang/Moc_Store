// Chi tiết đơn cho nhân viên + nút chuyển sang trạng thái kế tiếp.
// Nút chỉ hiện đúng bước kế tiếp mà backend trả về (next_status); backend vẫn kiểm tra lại khi cập nhật.
// Nhân viên hủy được đơn chưa hoàn thành, bắt buộc nhập lý do (khách xem được lý do này).
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import api, { getErrorMessage, getFieldErrors } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import OrderDetail from '../../components/OrderDetail';
import Modal from '../../components/Modal';
import Field from '../../components/Field';
import EmptyState from '../../components/EmptyState';
import Loading from '../../components/Loading';

export default function AdminOrderDetailPage() {
  const { id } = useParams();
  const toast = useToast();
  const confirm = useConfirm();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');

  async function loadOrder() {
    try {
      const res = await api.get(`/orders/${id}`);
      setOrder(res.data.data);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  useEffect(() => {
    loadOrder();
  }, [id]);

  async function moveToNextStatus() {
    const next = order.next_status;
    const ok = await confirm({
      title: `Chuyển đơn sang "${next}"?`,
      message: 'Trạng thái đơn chỉ đi một chiều, không thể quay lại bước trước.',
      confirmText: 'Xác nhận',
    });
    if (!ok) return;
    setUpdating(true);
    try {
      await api.patch(`/orders/${id}/status`, { status: next });
      toast.success(`Đơn ${order.code} đã chuyển sang "${next}"`);
    } catch (err) {
      toast.error(getErrorMessage(err)); // vd: khách vừa hủy đơn
    }
    setUpdating(false);
    loadOrder();
  }

  async function handleCancel(e) {
    e.preventDefault();
    if (!reason.trim()) return setReasonError('Vui lòng nhập lý do hủy đơn');
    setUpdating(true);
    try {
      await api.patch(`/orders/${id}/cancel`, { reason });
      toast.success(`Đã hủy đơn ${order.code}, hàng đã được hoàn kho`);
      setCancelOpen(false);
    } catch (err) {
      setReasonError(getFieldErrors(err).reason || '');
      toast.error(getErrorMessage(err));
    }
    setUpdating(false);
    loadOrder();
  }

  if (error) {
    return <EmptyState title={error} action={<Link to="/admin/orders" className="btn btn-secondary">Về danh sách đơn</Link>} />;
  }
  if (!order) return <Loading />;

  return (
    <>
      <nav className="breadcrumb"><Link to="/admin/orders">Đơn hàng</Link><span>/</span><span>{order.code}</span></nav>
      <h1 className="mb-20">Đơn hàng {order.code}</h1>
      <OrderDetail
        order={order}
        showCustomer
        actions={
          order.next_status ? (
            <>
              <button className="btn btn-primary btn-block" onClick={moveToNextStatus} disabled={updating}>
                {updating ? 'Đang cập nhật…' : <>Chuyển sang “{order.next_status}” <ArrowRight size={16} /></>}
              </button>
              {order.can_staff_cancel && (
                <button className="btn btn-danger-text btn-block mt-8" onClick={() => { setReason(''); setReasonError(''); setCancelOpen(true); }} disabled={updating}>
                  Hủy đơn hàng
                </button>
              )}
            </>
          ) : (
            <p className="text-muted text-small">
              {order.status === 'Đã hủy' ? 'Đơn đã bị hủy.' : 'Đơn đã hoàn thành, không còn bước xử lý nào.'}
            </p>
          )
        }
      />

      {cancelOpen && (
        <Modal title={`Hủy đơn ${order.code}?`} size="small" onClose={() => setCancelOpen(false)}>
          <form onSubmit={handleCancel} noValidate>
            <p className="text-muted mb-12">Đơn chuyển sang "Đã hủy", sản phẩm được hoàn lại kho. Khách hàng sẽ thấy lý do và nhận email thông báo.</p>
            <Field label="Lý do hủy" error={reasonError}>
              <textarea className="input" rows={3} maxLength={255} value={reason} autoFocus name="reason"
                placeholder="VD: Gọi xác nhận nhiều lần không liên lạc được"
                onChange={(e) => { setReason(e.target.value); setReasonError(''); }} />
            </Field>
            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setCancelOpen(false)}>Đóng</button>
              <button className="btn btn-danger" disabled={updating}>{updating ? 'Đang hủy…' : 'Hủy đơn hàng'}</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
