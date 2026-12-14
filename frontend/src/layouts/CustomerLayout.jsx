// Khung trang dành cho khách: header (logo, tìm kiếm, giỏ hàng, tài khoản) + nội dung + footer.
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate, useSearchParams } from 'react-router-dom';
import { Search, ShoppingBag, User, LogOut, LayoutDashboard, Heart } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

// Các cột điều hướng ở footer: chỉ trỏ tới những trang có thật trong App.jsx
const FOOTER_LINKS = [
  {
    title: 'Mua sắm',
    links: [
      { to: '/products', label: 'Tất cả sản phẩm' },
      { to: '/products?sort=best_selling', label: 'Hàng bán chạy' },
      { to: '/products?sort=newest', label: 'Hàng mới về' },
      { to: '/products?in_stock=1', label: 'Còn hàng' },
    ],
  },
  {
    title: 'Tài khoản',
    links: [
      { to: '/account', label: 'Thông tin tài khoản' },
      { to: '/orders', label: 'Đơn hàng của tôi' },
      { to: '/wishlist', label: 'Sản phẩm yêu thích' },
      { to: '/cart', label: 'Giỏ hàng' },
    ],
  },
];

export default function CustomerLayout() {
  const { user, logout } = useAuth();
  const { cartCount } = useCart();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [keyword, setKeyword] = useState(searchParams.get('q') || '');

  // Đồng bộ ô tìm kiếm khi URL thay đổi (vd bấm logo về trang chủ thì ô tìm kiếm trống lại)
  useEffect(() => {
    setKeyword(searchParams.get('q') || '');
  }, [searchParams]);

  function handleSearch(e) {
    e.preventDefault();
    navigate(keyword.trim() ? `/products?q=${encodeURIComponent(keyword.trim())}` : '/products');
  }

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="site">
      <header className="site-header">
        <div className="container site-header-inner">
          <Link to="/" className="logo"><img src="/logo-mark.png" alt="" className="logo-mark" />Mộc</Link>

          <form className="header-search" onSubmit={handleSearch} role="search">
            <Search size={16} />
            <input
              className="input"
              type="search"
              placeholder="Tìm sản phẩm theo tên"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              aria-label="Tìm sản phẩm"
            />
          </form>

          <nav className="header-nav">
            <NavLink to="/products" className="header-link hide-mobile">Sản phẩm</NavLink>
            {user?.role === 'staff' && (
              <Link to="/admin" className="header-link"><LayoutDashboard size={18} /><span className="hide-mobile">Trang quản lý</span></Link>
            )}
            {user?.role === 'customer' && (
              <NavLink to="/orders" className="header-link hide-mobile">Đơn hàng</NavLink>
            )}
            {user?.role === 'customer' && (
              <Link to="/wishlist" className="header-link" aria-label="Sản phẩm yêu thích" title="Yêu thích">
                <Heart size={20} />
              </Link>
            )}
            {user?.role !== 'staff' && (
              <Link to="/cart" className="header-link cart-link" aria-label="Giỏ hàng">
                <ShoppingBag size={20} />
                {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
              </Link>
            )}
            {user ? (
              <>
                {user.role === 'customer' && (
                  <Link to="/account" className="header-link"><User size={18} /><span className="hide-mobile">{user.full_name}</span></Link>
                )}
                <button className="icon-btn" onClick={handleLogout} title="Đăng xuất" aria-label="Đăng xuất">
                  <LogOut size={18} />
                </button>
              </>
            ) : (
              <Link to="/login" className="btn btn-primary btn-sm">Đăng nhập</Link>
            )}
          </nav>
        </div>
      </header>

      <main className="site-main">
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="container site-footer-inner">
          <div className="footer-brand">
            <Link to="/" className="logo logo-small"><img src="/logo-mark.png" alt="" className="logo-mark" />Mộc</Link>
            <div className="footer-tagline">Đồ dùng hằng ngày</div>
            <p className="text-muted">Đơn giản, bền bỉ và dễ dùng cho mỗi ngày</p>
          </div>
          {FOOTER_LINKS.map((group) => (
            <nav key={group.title} className="footer-col" aria-label={group.title}>
              <h4>{group.title}</h4>
              {group.links.map((l) => <Link key={l.to} to={l.to}>{l.label}</Link>)}
            </nav>
          ))}
        </div>
      </footer>
    </div>
  );
}
