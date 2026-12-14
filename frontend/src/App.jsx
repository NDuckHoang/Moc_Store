// Khai báo toàn bộ đường dẫn (route) của website.
import { Routes, Route } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import CustomerLayout from './layouts/CustomerLayout';
import AdminLayout from './layouts/AdminLayout';
import AuthLayout from './layouts/AuthLayout';

import HomePage from './pages/HomePage';
import ProductsPage from './pages/ProductsPage';
import ProductDetailPage from './pages/ProductDetailPage';
import CartPage from './pages/CartPage';
import WishlistPage from './pages/WishlistPage';
import CheckoutPage from './pages/CheckoutPage';
import OrdersPage from './pages/OrdersPage';
import OrderDetailPage from './pages/OrderDetailPage';
import AccountPage from './pages/AccountPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import NotFoundPage from './pages/NotFoundPage';

import DashboardPage from './pages/admin/DashboardPage';
import AdminOrdersPage from './pages/admin/AdminOrdersPage';
import AdminOrderDetailPage from './pages/admin/AdminOrderDetailPage';
import AdminProductsPage from './pages/admin/AdminProductsPage';
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage';
import AdminInventoryPage from './pages/admin/AdminInventoryPage';
import AdminCouponsPage from './pages/admin/AdminCouponsPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';

// Hàm tiện ích: bọc trang bằng ProtectedRoute yêu cầu vai trò
const customerOnly = (page) => <ProtectedRoute role="customer">{page}</ProtectedRoute>;

export default function App() {
  return (
    <Routes>
      {/* Trang khách hàng */}
      <Route element={<CustomerLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products/:id" element={<ProductDetailPage />} />
        {/* Giỏ hàng mở cho cả khách chưa đăng nhập (giỏ tạm); đặt hàng thì bắt buộc đăng nhập */}
        <Route path="/cart" element={<CartPage />} />
        <Route path="/wishlist" element={customerOnly(<WishlistPage />)} />
        <Route path="/checkout" element={customerOnly(<CheckoutPage />)} />
        <Route path="/orders" element={customerOnly(<OrdersPage />)} />
        <Route path="/orders/:id" element={customerOnly(<OrderDetailPage />)} />
        <Route path="/account" element={customerOnly(<AccountPage />)} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Đăng nhập / đăng ký */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </Route>

      {/* Trang nhân viên: toàn bộ nhánh /admin yêu cầu vai trò staff */}
      <Route path="/admin" element={<ProtectedRoute role="staff"><AdminLayout /></ProtectedRoute>}>
        <Route index element={<DashboardPage />} />
        <Route path="orders" element={<AdminOrdersPage />} />
        <Route path="orders/:id" element={<AdminOrderDetailPage />} />
        <Route path="products" element={<AdminProductsPage />} />
        <Route path="categories" element={<AdminCategoriesPage />} />
        <Route path="inventory" element={<AdminInventoryPage />} />
        <Route path="coupons" element={<AdminCouponsPage />} />
        <Route path="users" element={<AdminUsersPage />} />
      </Route>
    </Routes>
  );
}
