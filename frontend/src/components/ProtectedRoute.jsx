// Bọc các trang cần đăng nhập. Chưa đăng nhập -> trang đăng nhập; sai vai trò -> trang phù hợp.
// Đây chỉ là tiện ích giao diện: quyền thật được backend kiểm tra ở từng API.
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Loading from './Loading';

export default function ProtectedRoute({ role, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  if (role && user.role !== role) return <Navigate to={user.role === 'staff' ? '/admin' : '/'} replace />;
  return children;
}
