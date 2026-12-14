// Giỏ hàng cho 2 loại người dùng:
//  - Khách ĐÃ đăng nhập: giỏ lưu trong MySQL (bảng cart_items), gọi API /cart.
//  - Khách CHƯA đăng nhập (vãng lai): giỏ lưu tạm trong localStorage của trình duyệt.
//    Khi đăng nhập, giỏ tạm được gộp vào giỏ MySQL (mergeGuestCart) rồi xóa khỏi localStorage.
// Các trang chỉ gọi hàm ở đây (loadCart, addToCart, setQuantity...) nên không cần biết giỏ đang nằm ở đâu.
// Giá và tồn kho LUÔN đọc lại từ server; localStorage chỉ giữ id + số lượng (+ tên, ảnh để hiển thị khi sp bị ẩn).
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';

const GUEST_CART_KEY = 'moc_guest_cart';
const CartContext = createContext(null);

function readGuestCart() {
  try {
    return JSON.parse(localStorage.getItem(GUEST_CART_KEY)) || [];
  } catch {
    return []; // dữ liệu hỏng thì coi như giỏ trống
  }
}
function writeGuestCart(items) {
  localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
}

// Giỏ vãng lai -> cùng dạng dữ liệu với GET /api/cart: lấy giá, tồn kho hiện tại qua /products?ids=
async function loadGuestCart() {
  const saved = readGuestCart();
  if (saved.length === 0) return { items: [], subtotal: 0, totalQuantity: 0 };
  const res = await api.get('/products', { params: { ids: saved.map((i) => i.product_id).join(',') } });
  const products = new Map(res.data.data.map((p) => [p.id, p]));
  const items = saved.map((i) => {
    const p = products.get(i.product_id);
    // Không còn trong danh sách đang bán => đã ngừng kinh doanh
    return p
      ? { ...i, code: p.code, name: p.name, image_url: p.image_url, price: p.price, stock: p.stock, is_active: 1, line_total: p.price * i.quantity }
      : { ...i, price: 0, stock: 0, is_active: 0, line_total: 0 };
  });
  const subtotal = items.filter((i) => i.is_active).reduce((sum, i) => sum + i.line_total, 0);
  const totalQuantity = items.reduce((sum, i) => sum + i.quantity, 0);
  return { items, subtotal, totalQuantity };
}

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cartCount, setCartCount] = useState(0);
  const isGuest = !user;

  const refreshCart = useCallback(async () => {
    if (!user) {
      setCartCount(readGuestCart().reduce((sum, i) => sum + i.quantity, 0));
      return;
    }
    if (user.role !== 'customer') {
      setCartCount(0);
      return;
    }
    try {
      const res = await api.get('/cart');
      setCartCount(res.data.data.totalQuantity);
    } catch {
      setCartCount(0);
    }
  }, [user]);

  // Đăng nhập/đăng xuất thì tải lại số lượng
  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  // Lấy toàn bộ giỏ: { items, subtotal, totalQuantity }
  async function loadCart() {
    const cart = isGuest ? await loadGuestCart() : (await api.get('/cart')).data.data;
    setCartCount(cart.totalQuantity);
    return cart;
  }

  // Thêm vào giỏ. Lỗi (vượt tồn kho, ngừng bán...) được ném ra để trang hiển thị.
  async function addToCart(product, quantity) {
    if (!isGuest) {
      await api.post('/cart', { product_id: product.id, quantity });
    } else {
      const items = readGuestCart();
      const existing = items.find((i) => i.product_id === product.id);
      const newQuantity = (existing ? existing.quantity : 0) + quantity;
      if (newQuantity > product.stock) {
        throw new Error(`Sản phẩm "${product.name}" chỉ còn ${product.stock} trong kho` +
          (existing ? ` (giỏ của bạn đã có ${existing.quantity})` : ''));
      }
      // Đã có thì cộng dồn trên cùng một dòng, chưa có thì thêm dòng mới
      if (existing) existing.quantity = newQuantity;
      else items.push({ product_id: product.id, quantity, name: product.name, image_url: product.image_url });
      writeGuestCart(items);
    }
    await refreshCart();
  }

  async function setQuantity(productId, quantity) {
    if (!isGuest) return api.put(`/cart/${productId}`, { quantity });
    writeGuestCart(readGuestCart().map((i) => (i.product_id === productId ? { ...i, quantity } : i)));
  }

  async function removeItem(productId) {
    if (!isGuest) return api.delete(`/cart/${productId}`);
    writeGuestCart(readGuestCart().filter((i) => i.product_id !== productId));
  }

  async function clearCart() {
    if (!isGuest) return api.delete('/cart');
    writeGuestCart([]);
  }

  // Gọi ngay sau khi khách đăng nhập: chuyển từng sản phẩm của giỏ tạm vào giỏ MySQL.
  // Xóa localStorage TRƯỚC khi gửi để không bị gộp 2 lần. Trả về số sản phẩm không gộp được (vd vượt tồn kho).
  async function mergeGuestCart() {
    const items = readGuestCart();
    localStorage.removeItem(GUEST_CART_KEY);
    let skipped = 0;
    for (const item of items) {
      try {
        await api.post('/cart', { product_id: item.product_id, quantity: item.quantity });
      } catch {
        skipped++;
      }
    }
    if (items.length > 0) {
      const res = await api.get('/cart'); // gọi thẳng API vì hàm này chạy ngay lúc vừa đăng nhập
      setCartCount(res.data.data.totalQuantity);
    }
    return skipped;
  }

  return (
    <CartContext.Provider value={{ cartCount, refreshCart, loadCart, addToCart, setQuantity, removeItem, clearCart, mergeGuestCart }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
