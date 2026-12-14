// Quên mật khẩu: nhập email => backend gửi link đặt lại mật khẩu (hết hạn sau 30 phút, dùng 1 lần).
import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage, getFieldErrors } from '../services/api';
import { EMAIL_REGEX } from '../utils/validators';
import Field from '../components/Field';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sentMessage, setSentMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!EMAIL_REGEX.test(email.trim())) return setError('Email không hợp lệ');
    setSubmitting(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      setSentMessage(res.data.message); // cùng một thông báo dù email có tồn tại hay không
    } catch (err) {
      setError(getFieldErrors(err).email || getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <h1>Quên mật khẩu</h1>
      <p className="text-muted mb-20">Nhập email đã đăng ký, chúng tôi sẽ gửi link để bạn đặt mật khẩu mới.</p>
      {sentMessage ? (
        <div className="alert alert-success">{sentMessage}</div>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <Field label="Email" error={error}>
            <input className="input" type="email" value={email} autoComplete="email" autoFocus
              onChange={(e) => { setEmail(e.target.value); setError(''); }} />
          </Field>
          <button className="btn btn-primary btn-block btn-lg" disabled={submitting}>
            {submitting ? 'Đang gửi…' : 'Gửi link đặt lại mật khẩu'}
          </button>
        </form>
      )}
      <p className="auth-footer"><Link to="/login" className="link">Quay lại đăng nhập</Link></p>
    </>
  );
}
