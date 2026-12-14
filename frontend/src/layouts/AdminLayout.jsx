// Khung trang dành cho nhân viên: sidebar bên trái + thanh trên cùng + nội dung.
import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, ReceiptText, Package, Tags, Warehouse, TicketPercent, Users, LogOut, Store, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import ChangePasswordForm from '../components/ChangePasswordForm';

// Thêm một trang quản lý mới: thêm 1 dòng vào mảng này + 1 Route trong App.jsx
const MENU = [
  { to: '/admin', label: 'Tổng quan', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Đơn hàng', icon: ReceiptText },
  { to: '/admin/products', label: 'Sản phẩm', icon: Package },
  { to: '/admin/categories', label: 'Danh mục', icon: Tags },
  { to: '/admin/inventory', label: 'Kho hàng', icon: Warehouse },
  { to: '/admin/coupons', label: 'Mã giảm giá', icon: TicketPercent },
  { to: '/admin/users', label: 'Tài khoản', icon: Users },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [changingPassword, setChangingPassword] = useState(false);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="admin">
      <aside className="admin-sidebar">
        <Link to="/admin" className="logo" aria-label="Mộc – Quản lý"><img src="/logo-mark.png" alt="" className="logo-mark" />Mộc <span className="logo-tag">Quản lý</span></Link>
        <nav className="admin-nav">
          {MENU.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className="admin-nav-link">
              <Icon size={18} strokeWidth={1.75} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="admin-body">
        <header className="admin-topbar">
          <Link to="/" className="header-link"><Store size={16} />Xem cửa hàng</Link>
          <div className="admin-user">
            <span className="avatar">{user.full_name.charAt(0)}</span>
            <div className="hide-mobile">
              <div className="strong">{user.full_name}</div>
              <div className="text-muted text-small">Nhân viên</div>
            </div>
            <button className="icon-btn" onClick={() => setChangingPassword(true)} title="Đổi mật khẩu" aria-label="Đổi mật khẩu">
              <KeyRound size={18} />
            </button>
            <button className="icon-btn" onClick={handleLogout} title="Đăng xuất" aria-label="Đăng xuất">
              <LogOut size={18} />
            </button>
          </div>
        </header>
        <main className="admin-main">
          <Outlet />
        </main>
      </div>

      {changingPassword && (
        <Modal title="Đổi mật khẩu" size="small" onClose={() => setChangingPassword(false)}>
          <ChangePasswordForm onDone={() => setChangingPassword(false)} onCancel={() => setChangingPassword(false)} />
        </Modal>
      )}
    </div>
  );
}
