// Hộp thoại thêm/sửa địa chỉ giao hàng. Dùng ở trang Tài khoản và trang Đặt hàng.
// address = null: thêm mới; có address: sửa địa chỉ đó.
// Địa chỉ gồm: Tỉnh/thành (chọn) → Phường/xã (chọn, theo tỉnh) → Số nhà, tên đường (nhập).
import { useEffect, useState } from 'react';
import api, { getErrorMessage, getFieldErrors } from '../services/api';
import { validateAddress } from '../utils/validators';
import { useToast } from '../context/ToastContext';
import Modal from './Modal';
import Field from './Field';

export default function AddressFormModal({ address, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({
    recipient_name: address?.recipient_name || '',
    phone: address?.phone || '',
    province_code: address?.province_code || '',
    ward_code: address?.ward_code || '',
    street: address?.street || '',
    is_default: false,
  });
  const [provinces, setProvinces] = useState([]);
  const [wards, setWards] = useState([]);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/locations/provinces').then((res) => setProvinces(res.data.data)).catch((err) => toast.error(getErrorMessage(err)));
  }, []);

  // Đổi tỉnh thì tải danh sách phường/xã của tỉnh đó
  useEffect(() => {
    setWards([]);
    if (!form.province_code) return;
    api.get(`/locations/provinces/${form.province_code}/wards`)
      .then((res) => setWards(res.data.data))
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [form.province_code]);

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    const next = { ...form, [name]: type === 'checkbox' ? checked : value };
    if (name === 'province_code') next.ward_code = ''; // phường/xã cũ không thuộc tỉnh mới
    setForm(next);
    setErrors({ ...errors, [name]: undefined }); // gõ lại thì ẩn lỗi của ô đó
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const clientErrors = validateAddress(form);
    if (Object.keys(clientErrors).length > 0) return setErrors(clientErrors);

    setSaving(true);
    try {
      if (address) await api.put(`/addresses/${address.id}`, form);
      else await api.post('/addresses', form);
      toast.success(address ? 'Đã cập nhật địa chỉ' : 'Đã thêm địa chỉ');
      onSaved();
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title={address ? 'Sửa địa chỉ' : 'Thêm địa chỉ mới'} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        <div className="form-grid">
          <Field label="Người nhận" error={errors.recipient_name}>
            <input className="input" name="recipient_name" value={form.recipient_name} onChange={handleChange} maxLength={100} autoFocus />
          </Field>
          <Field label="Số điện thoại" error={errors.phone}>
            <input className="input" name="phone" value={form.phone} onChange={handleChange} inputMode="tel" />
          </Field>
        </div>
        <div className="form-grid">
          <Field label="Tỉnh/Thành phố" error={errors.province_code}>
            <select className="input" name="province_code" value={form.province_code} onChange={handleChange}>
              <option value="">Chọn tỉnh/thành phố</option>
              {provinces.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
            </select>
          </Field>
          <Field label="Phường/Xã" error={errors.ward_code}>
            <select className="input" name="ward_code" value={form.ward_code} onChange={handleChange} disabled={!form.province_code}>
              <option value="">{form.province_code ? 'Chọn phường/xã' : 'Chọn tỉnh/thành trước'}</option>
              {wards.map((w) => <option key={w.code} value={w.code}>{w.name}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Số nhà, tên đường" error={errors.street}>
          <input className="input" name="street" value={form.street} onChange={handleChange} maxLength={255} placeholder="VD: 12 Nguyễn Trãi" />
        </Field>
        {!address && (
          <label className="checkbox">
            <input type="checkbox" name="is_default" checked={form.is_default} onChange={handleChange} />
            Đặt làm địa chỉ mặc định
          </label>
        )}
        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Hủy</button>
          <button className="btn btn-primary" disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu địa chỉ'}</button>
        </div>
      </form>
    </Modal>
  );
}
