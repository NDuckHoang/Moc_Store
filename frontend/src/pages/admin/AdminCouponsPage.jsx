// Quản lý mã giảm giá: danh sách (kèm số lượt đã dùng, trạng thái), thêm/sửa qua hộp thoại, bật/tắt.
// Không có nút xóa: mã đã dùng trong đơn cũ chỉ được tắt.
import { useEffect, useState } from 'react';
import { Plus, Pencil, TicketPercent } from 'lucide-react';
import api, { getErrorMessage, getFieldErrors } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Modal from '../../components/Modal';
import Field from '../../components/Field';
import EmptyState from '../../components/EmptyState';
import Loading from '../../components/Loading';
import { formatMoney, formatDate } from '../../utils/format';

const EMPTY_FORM = {
  code: '', description: '', discount_type: 'fixed', discount_value: '', max_discount: '',
  min_order_value: '0', usage_limit: '', starts_at: '', expires_at: '', is_active: true,
};
const STATE_BADGE = {
  'Đang áp dụng': 'badge-done', 'Chưa bắt đầu': 'badge-confirmed', 'Hết lượt': 'badge-pending',
  'Hết hạn': 'badge-cancelled', 'Tạm ngưng': 'badge-off',
};

// "Giảm 10% (tối đa 50.000 ₫)" hoặc "Giảm 20.000 ₫"
function describeDiscount(c) {
  if (c.discount_type === 'fixed') return `Giảm ${formatMoney(c.discount_value)}`;
  return `Giảm ${c.discount_value}%` + (c.max_discount ? ` (tối đa ${formatMoney(c.max_discount)})` : '');
}

export default function AdminCouponsPage() {
  const toast = useToast();
  const [coupons, setCoupons] = useState(null);
  const [editing, setEditing] = useState(undefined); // undefined: đóng | null: thêm mới | object: đang sửa
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  async function loadCoupons() {
    const res = await api.get('/coupons');
    setCoupons(res.data.data);
  }

  useEffect(() => {
    loadCoupons().catch((err) => toast.error(getErrorMessage(err)));
  }, []);

  function openForm(coupon) {
    setEditing(coupon);
    setErrors({});
    setForm(coupon
      ? {
          code: coupon.code, description: coupon.description || '', discount_type: coupon.discount_type,
          discount_value: String(coupon.discount_value), max_discount: coupon.max_discount ? String(coupon.max_discount) : '',
          min_order_value: String(coupon.min_order_value), usage_limit: coupon.usage_limit ? String(coupon.usage_limit) : '',
          starts_at: coupon.starts_at ? coupon.starts_at.slice(0, 10) : '', expires_at: coupon.expires_at ? coupon.expires_at.slice(0, 10) : '',
          is_active: coupon.is_active === 1,
        }
      : EMPTY_FORM);
  }

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
    setErrors({ ...errors, [name]: undefined });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    // Kiểm tra nhanh ở trình duyệt; backend kiểm tra đầy đủ và trả lỗi theo từng ô
    const clientErrors = {};
    if (!/^[A-Za-z0-9_-]{3,30}$/.test(form.code.trim())) clientErrors.code = 'Mã gồm 3–30 ký tự chữ, số, "-" hoặc "_"';
    if (!(Number(form.discount_value) > 0)) clientErrors.discount_value = 'Vui lòng nhập giá trị giảm';
    if (Object.keys(clientErrors).length > 0) return setErrors(clientErrors);

    setSaving(true);
    try {
      if (editing) await api.put(`/coupons/${editing.id}`, form);
      else await api.post('/coupons', form);
      toast.success(editing ? 'Đã cập nhật mã giảm giá' : 'Đã tạo mã giảm giá');
      setEditing(undefined);
      loadCoupons();
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(coupon) {
    try {
      await api.patch(`/coupons/${coupon.id}/status`, { is_active: coupon.is_active !== 1 });
      toast.success(coupon.is_active ? `Đã tạm ngưng mã ${coupon.code}` : `Đã bật lại mã ${coupon.code}`);
      loadCoupons();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  const isPercent = form.discount_type === 'percent';

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Mã giảm giá</h1>
          <p className="text-muted">{coupons ? `${coupons.length} mã` : ' '}</p>
        </div>
        <button className="btn btn-primary" onClick={() => openForm(null)}><Plus size={16} />Tạo mã</button>
      </div>

      <section className="card card-flush">
        {!coupons ? (
          <Loading />
        ) : coupons.length === 0 ? (
          <EmptyState icon={TicketPercent} title="Chưa có mã giảm giá nào" />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Mã</th><th>Ưu đãi</th><th className="num">Đơn tối thiểu</th><th className="num">Đã dùng</th>
                  <th>Thời hạn</th><th>Trạng thái</th><th className="num">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {coupons.map((c) => (
                  <tr key={c.id} className={c.is_active ? '' : 'row-muted'}>
                    <td>
                      <div className="strong">{c.code}</div>
                      {c.description && <div className="text-muted text-small">{c.description}</div>}
                    </td>
                    <td>{describeDiscount(c)}</td>
                    <td className="num">{c.min_order_value ? formatMoney(c.min_order_value) : '—'}</td>
                    <td className="num">{c.used_count}{c.usage_limit ? ` / ${c.usage_limit}` : ''}</td>
                    <td className="text-small">
                      {c.starts_at || c.expires_at
                        ? `${c.starts_at ? formatDate(c.starts_at) : '…'} – ${c.expires_at ? formatDate(c.expires_at) : '…'}`
                        : 'Không giới hạn'}
                    </td>
                    <td><span className={`badge ${STATE_BADGE[c.state]}`}>{c.state}</span></td>
                    <td>
                      <div className="row-actions">
                        <button className="btn btn-ghost btn-sm" onClick={() => toggleStatus(c)}>{c.is_active ? 'Tạm ngưng' : 'Bật lại'}</button>
                        <button className="icon-btn" onClick={() => openForm(c)} title="Sửa" aria-label={`Sửa mã ${c.code}`}><Pencil size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {editing !== undefined && (
        <Modal title={editing ? `Sửa mã ${editing.code}` : 'Tạo mã giảm giá'} onClose={() => setEditing(undefined)}>
          <form onSubmit={handleSubmit} noValidate>
            <div className="form-grid">
              <Field label="Mã" error={errors.code} hint="Khách nhập mã này khi đặt hàng">
                <input className="input input-upper" name="code" value={form.code} onChange={handleChange} maxLength={30} autoFocus />
              </Field>
              <Field label="Loại giảm giá" error={errors.discount_type}>
                <select className="input" name="discount_type" value={form.discount_type} onChange={handleChange}>
                  <option value="fixed">Số tiền cố định (₫)</option>
                  <option value="percent">Phần trăm (%)</option>
                </select>
              </Field>
            </div>
            <div className="form-grid">
              <Field label={isPercent ? 'Giảm (%)' : 'Giảm (₫)'} error={errors.discount_value}>
                <input className="input" name="discount_value" type="number" min="1" max={isPercent ? 100 : undefined} value={form.discount_value} onChange={handleChange} />
              </Field>
              {isPercent ? (
                <Field label="Giảm tối đa (₫)" error={errors.max_discount} hint="Để trống nếu không giới hạn">
                  <input className="input" name="max_discount" type="number" min="1" value={form.max_discount} onChange={handleChange} />
                </Field>
              ) : <div />}
            </div>
            <div className="form-grid">
              <Field label="Đơn tối thiểu (₫)" error={errors.min_order_value}>
                <input className="input" name="min_order_value" type="number" min="0" value={form.min_order_value} onChange={handleChange} />
              </Field>
              <Field label="Tổng số lượt" error={errors.usage_limit} hint="Để trống nếu không giới hạn">
                <input className="input" name="usage_limit" type="number" min="1" value={form.usage_limit} onChange={handleChange} />
              </Field>
            </div>
            <div className="form-grid">
              <Field label="Ngày bắt đầu" error={errors.starts_at}>
                <input className="input" name="starts_at" type="date" value={form.starts_at} onChange={handleChange} />
              </Field>
              <Field label="Ngày hết hạn" error={errors.expires_at}>
                <input className="input" name="expires_at" type="date" value={form.expires_at} onChange={handleChange} />
              </Field>
            </div>
            <Field label="Mô tả" error={errors.description} hint="Hiện cho khách khi áp dụng mã">
              <input className="input" name="description" value={form.description} onChange={handleChange} maxLength={255} />
            </Field>
            <label className="checkbox">
              <input type="checkbox" name="is_active" checked={form.is_active} onChange={handleChange} />
              Đang áp dụng
            </label>
            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setEditing(undefined)}>Hủy</button>
              <button className="btn btn-primary" disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu mã'}</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
