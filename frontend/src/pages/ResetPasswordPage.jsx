// Đặt lại mật khẩu từ link trong email: /reset-password?token=...
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api, { getErrorMessage, getFieldErrors } from '../services/api';
import Field from '../components/Field';

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [form, setForm] = useState({ password: '', confirm_password: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(token ? '' : 'Link đặt lại mật khẩu không hợp lệ.');
  const [submitting, setSubmitting] = useState(false);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: undefined });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const clientErrors = {};
    if (form.password.length < 6) clientErrors.password = 'Mật khẩu mới tối thiểu 6 ký tự';
    if (form.confirm_password !== form.password) clientErrors.confirm_password = 'Mật khẩu nhập lại không khớp';
    if (Object.keys(clientErrors).length > 0) return setErrors(clientErrors);

    setSubmitting(true);
    setMessage('');
    try {
      await api.post('/auth/reset-password', { token, password: form.password });
      navigate('/login', { replace: true, state: { passwordReset: true } });
    } catch (err) {
      setErrors(getFieldErrors(err));
      setMessage(getErrorMessage(err)); // vd: link hết hạn hoặc đã dùng
      setSubmitting(false);
    }
  }

  return (
    <>
      <h1>Đặt lại mật khẩu</h1>
      <p className="text-muted mb-20">Nhập mật khẩu mới cho tài khoản của bạn.</p>
      {message && (
        <div className="alert alert-error">
          {message} <Link to="/forgot-password" className="link">Gửi lại link</Link>
        </div>
      )}
      <form onSubmit={handleSubmit} noValidate>
        <Field label="Mật khẩu mới" error={errors.password} hint="Tối thiểu 6 ký tự">
          <input className="input" type="password" name="password" value={form.password} onChange={handleChange} autoComplete="new-password" autoFocus />
        </Field>
        <Field label="Nhập lại mật khẩu mới" error={errors.confirm_password}>
          <input className="input" type="password" name="confirm_password" value={form.confirm_password} onChange={handleChange} autoComplete="new-password" />
        </Field>
        <button className="btn btn-primary btn-block btn-lg" disabled={submitting || !token}>
          {submitting ? 'Đang lưu…' : 'Đặt mật khẩu mới'}
        </button>
      </form>
      <p className="auth-footer"><Link to="/login" className="link">Quay lại đăng nhập</Link></p>
    </>
  );
}
