// Đăng ký tài khoản khách hàng (không có lựa chọn vai trò: backend luôn tạo 'customer').
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { getErrorMessage, getFieldErrors } from '../services/api';
import { validateRegister } from '../utils/validators';
import Field from '../components/Field';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: '', phone: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: undefined });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const clientErrors = validateRegister(form);
    if (Object.keys(clientErrors).length > 0) return setErrors(clientErrors);

    setSubmitting(true);
    setMessage('');
    try {
      const { confirmPassword, ...body } = form;
      await api.post('/auth/register', body);
      navigate('/login', { state: { registered: true } });
    } catch (err) {
      setErrors(getFieldErrors(err)); // vd: email đã tồn tại -> hiện dưới ô email
      setMessage(getErrorMessage(err));
      setSubmitting(false);
    }
  }

  return (
    <>
      <h1>Tạo tài khoản</h1>
      <p className="text-muted mb-20">Để đặt hàng và theo dõi đơn của bạn.</p>
      {message && <div className="alert alert-error">{message}</div>}
      <form onSubmit={handleSubmit} noValidate>
        <Field label="Họ tên" error={errors.full_name}>
          <input className="input" name="full_name" value={form.full_name} onChange={handleChange} autoComplete="name" maxLength={100} autoFocus />
        </Field>
        <Field label="Số điện thoại" error={errors.phone}>
          <input className="input" name="phone" value={form.phone} onChange={handleChange} autoComplete="tel" inputMode="tel" />
        </Field>
        <Field label="Email" error={errors.email}>
          <input className="input" type="email" name="email" value={form.email} onChange={handleChange} autoComplete="email" maxLength={100} />
        </Field>
        <div className="form-grid">
          <Field label="Mật khẩu" error={errors.password}>
            <input className="input" type="password" name="password" value={form.password} onChange={handleChange} autoComplete="new-password" />
          </Field>
          <Field label="Nhập lại mật khẩu" error={errors.confirmPassword}>
            <input className="input" type="password" name="confirmPassword" value={form.confirmPassword} onChange={handleChange} autoComplete="new-password" />
          </Field>
        </div>
        <button className="btn btn-primary btn-block btn-lg" disabled={submitting}>
          {submitting ? 'Đang tạo tài khoản…' : 'Đăng ký'}
        </button>
      </form>
      <p className="auth-footer">Đã có tài khoản? <Link to="/login" className="link">Đăng nhập</Link></p>
    </>
  );
}
