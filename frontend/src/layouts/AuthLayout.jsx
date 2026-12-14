// Khung trang đăng nhập / đăng ký: một thẻ form ở giữa màn hình.
import { Link, Outlet } from 'react-router-dom';

export default function AuthLayout() {
  return (
    <div className="auth-page">
      <Link to="/" className="logo"><img src="/logo-mark.png" alt="" className="logo-mark" />Mộc</Link>
      <div className="card auth-card">
        <Outlet />
      </div>
    </div>
  );
}
