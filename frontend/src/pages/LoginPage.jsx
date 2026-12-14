// Đăng nhập. Thành công: nhân viên vào trang quản lý, khách quay lại trang đang xem dở hoặc trang chủ.
import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import Field from '../components/Field';

export default function LoginPage() {
  const { user, login } = useAuth();
  const { mergeGuestCart } = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(
    searchParams.get('locked') ? 'Tài khoản đã bị khóa, vui lòng liên hệ cửa hàng.'
      : searchParams.get('expired') ? 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.' : ''
  );
  const [submitting, setSubmitting] = useState(false);

  // Đã đăng nhập rồi thì không cần ở trang này (trừ lúc đang xử lý đăng nhập: handleSubmit tự chuyển trang)
  if (user && !submitting) return <Navigate to={user.role === 'staff' ? '/admin' : '/'} replace />;

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: undefined });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const clientErrors = {};
    if (!form.email.trim()) clientErrors.email = 'Vui lòng nhập email';
    if (!form.password) clientErrors.password = 'Vui lòng nhập mật khẩu';
    if (Object.keys(clientErrors).length > 0) return setErrors(clientErrors);

    setSubmitting(true);
    setMessage('');
    try {
      const loggedIn = await login(form.email, form.password);
      const from = location.state?.from;
      if (loggedIn.role === 'staff') return navigate('/admin', { replace: true });
      // Gộp giỏ hàng đã chọn lúc chưa đăng nhập vào giỏ của tài khoản
      const skipped = await mergeGuestCart();
      if (skipped > 0) toast.error(`${skipped} sản phẩm trong giỏ tạm không thêm được (hết hàng hoặc ngừng kinh doanh)`);
      navigate(from && !from.startsWith('/admin') ? from : '/', { replace: true });
    } catch (err) {
      setMessage(getErrorMessage(err)); // vd: "Email hoặc mật khẩu không đúng"
      setSubmitting(false);
    }
  }

  return (
    <>
      <h1>Đăng nhập</h1>
      <p className="text-muted mb-20">Chào mừng bạn quay lại.</p>
      {location.state?.registered && <div className="alert alert-success">Đăng ký thành công, mời bạn đăng nhập.</div>}
      {location.state?.passwordReset && <div className="alert alert-success">Đặt lại mật khẩu thành công, mời bạn đăng nhập bằng mật khẩu mới.</div>}
      {message && <div className="alert alert-error">{message}</div>}
      <form onSubmit={handleSubmit} noValidate>
        <Field label="Email" error={errors.email}>
          <input className="input" type="email" name="email" value={form.email} onChange={handleChange} autoComplete="email" autoFocus />
        </Field>
        <Field label="Mật khẩu" error={errors.password}>
          <input className="input" type="password" name="password" value={form.password} onChange={handleChange} autoComplete="current-password" />
        </Field>
        <div className="forgot-row"><Link to="/forgot-password" className="link text-small">Quên mật khẩu?</Link></div>
        <button className="btn btn-primary btn-block btn-lg" disabled={submitting}>
          {submitting ? 'Đang đăng nhập…' : 'Đăng nhập'}
        </button>
      </form>
      <p className="auth-footer">Chưa có tài khoản? <Link to="/register" className="link">Đăng ký</Link></p>
    </>
  );
}
