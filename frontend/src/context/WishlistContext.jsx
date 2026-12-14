// Giữ danh sách id sản phẩm khách đã thích, để mọi nút trái tim biết đang bật hay tắt.
// Dữ liệu thật nằm ở bảng wishlists trong MySQL.
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { user } = useAuth();
  const [likedIds, setLikedIds] = useState(new Set());

  const refreshWishlist = useCallback(async () => {
    if (user?.role !== 'customer') return setLikedIds(new Set());
    try {
      const res = await api.get('/wishlist');
      setLikedIds(new Set(res.data.data.map((p) => p.id)));
    } catch {
      setLikedIds(new Set());
    }
  }, [user]);

  useEffect(() => {
    refreshWishlist();
  }, [refreshWishlist]);

  // Bật/tắt yêu thích. Trả về trạng thái mới (true = vừa thích).
  async function toggleWishlist(productId) {
    const liked = likedIds.has(productId);
    if (liked) await api.delete(`/wishlist/${productId}`);
    else await api.post('/wishlist', { product_id: productId });
    setLikedIds((prev) => {
      const next = new Set(prev);
      if (liked) next.delete(productId);
      else next.add(productId);
      return next;
    });
    return !liked;
  }

  return (
    <WishlistContext.Provider value={{ likedIds, toggleWishlist, refreshWishlist }}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  return useContext(WishlistContext);
}
