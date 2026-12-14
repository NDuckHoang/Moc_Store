// Nút trái tim "Yêu thích". Chưa đăng nhập thì chuyển sang đăng nhập; nhân viên không thấy nút này.
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';

export default function WishlistButton({ productId, className = '', withLabel = false }) {
  const { user } = useAuth();
  const { likedIds, toggleWishlist } = useWishlist();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [busy, setBusy] = useState(false);

  if (user?.role === 'staff') return null;
  const liked = likedIds.has(productId);
  const label = liked ? 'Bỏ yêu thích' : 'Yêu thích';

  async function handleClick(e) {
    // Phòng khi nút nằm trong vùng có link/form: chỉ xử lý thích/bỏ thích
    e.preventDefault();
    e.stopPropagation();
    if (!user) return navigate('/login', { state: { from: location.pathname + location.search } });
    setBusy(true);
    try {
      const nowLiked = await toggleWishlist(productId);
      toast.success(nowLiked ? 'Đã thêm vào danh sách yêu thích' : 'Đã bỏ khỏi danh sách yêu thích');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      className={`wishlist-btn ${liked ? 'is-liked' : ''} ${className}`}
      onClick={handleClick}
      disabled={busy}
      aria-pressed={liked}
      aria-label={label}
      title={label}
    >
      <Heart size={18} fill={liked ? 'currentColor' : 'none'} />
      {withLabel && <span>{label}</span>}
    </button>
  );
}
