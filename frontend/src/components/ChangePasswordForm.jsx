// Form đổi mật khẩu, dùng chung cho khách (trang Tài khoản) và nhân viên (hộp thoại ở thanh trên trang quản lý).
// Backend làm mọi token cũ hết hiệu lực và trả token mới => lưu lại để thiết bị này vẫn đăng nhập.
import { useState } from 'react';
import api, { saveToken, getErrorMessage, getFieldErrors } from '../services/api';
import { useToast } from '../context/ToastContext';
import Field from './Field';

const EMPTY = { current_password: '', new_password: '', confirm_password: '' };

export default function ChangePasswordForm({ onDone, onCancel }) {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: undefined });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const clientErrors = {};
    if (!form.current_password) clientErrors.current_password = 'Vui lòng nhập mật khẩu hiện tại';
    if (form.new_password.length < 6) clientErrors.new_password = 'Mật khẩu mới tối thiểu 6 ký tự';
    if (form.confirm_password !== form.new_password) clientErrors.confirm_password = 'Mật khẩu nhập lại không khớp';
    if (Object.keys(clientErrors).length > 0) return setErrors(clientErrors);

    setSaving(true);
    try {
      const res = await api.put('/auth/password', { current_password: form.current_password, new_password: form.new_password });
      saveToken(res.data.data.token);
      setForm(EMPTY);
      toast.success('Đã đổi mật khẩu. Các thiết bị khác đã bị đăng xuất.');
      onDone?.();
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const submit = <button className="btn btn-primary" disabled={saving}>{saving ? 'Đang lưu…' : 'Đổi mật khẩu'}</button>;
  return (
    <form onSubmit={handleSubmit} noValidate>
      <Field label="Mật khẩu hiện tại" error={errors.current_password}>
        <input className="input" type="password" name="current_password" value={form.current_password} onChange={handleChange} autoComplete="current-password" />
      </Field>
      <Field label="Mật khẩu mới" error={errors.new_password} hint="Tối thiểu 6 ký tự">
        <input className="input" type="password" name="new_password" value={form.new_password} onChange={handleChange} autoComplete="new-password" />
      </Field>
      <Field label="Nhập lại mật khẩu mới" error={errors.confirm_password}>
        <input className="input" type="password" name="confirm_password" value={form.confirm_password} onChange={handleChange} autoComplete="new-password" />
      </Field>
      {onCancel ? (
        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>Hủy</button>
          {submit}
        </div>
      ) : submit}
    </form>
  );
}
