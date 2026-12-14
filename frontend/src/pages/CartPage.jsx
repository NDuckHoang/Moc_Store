// Giỏ hàng: tăng/giảm số lượng, xóa từng sản phẩm, xóa toàn bộ, xem tạm tính.
// Dùng được cả khi chưa đăng nhập (giỏ tạm); muốn đặt hàng thì phải đăng nhập.
import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ShoppingBag, Trash2 } from 'lucide-react';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import QuantityInput from '../components/QuantityInput';
import EmptyState from '../components/EmptyState';
import Loading from '../components/Loading';
import { formatMoney, productImage } from '../utils/format';

export default function CartPage() {
  const { user } = useAuth();
  const cartApi = useCart();
  const toast = useToast();
  const confirm = useConfirm();
  const [cart, setCart] = useState(null);
  const [busyId, setBusyId] = useState(null); // id sản phẩm đang được cập nhật (khóa nút để không bấm liên tục)

  async function loadCart() {
    setCart(await cartApi.loadCart()); // loadCart cũng cập nhật số trên biểu tượng giỏ hàng
  }

  // Tải lại khi trạng thái đăng nhập thay đổi (giỏ tạm <-> giỏ của tài khoản)
  useEffect(() => {
    loadCart().catch((err) => toast.error(getErrorMessage(err)));
  }, [user]);

  async function changeQuantity(productId, quantity) {
    setBusyId(productId);
    try {
      await cartApi.setQuantity(productId, quantity);
      await loadCart();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  async function removeItem(item) {
    setBusyId(item.product_id);
    try {
      await cartApi.removeItem(item.product_id);
      await loadCart();
      toast.success(`Đã xóa “${item.name}” khỏi giỏ`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  async function clearCart() {
    const ok = await confirm({ title: 'Xóa toàn bộ giỏ hàng?', message: 'Tất cả sản phẩm sẽ bị bỏ khỏi giỏ.', confirmText: 'Xóa tất cả', danger: true });
    if (!ok) return;
    try {
      await cartApi.clearCart();
      await loadCart();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  if (user?.role === 'staff') return <Navigate to="/admin" replace />;
  if (!cart) return <Loading />;

  if (cart.items.length === 0) {
    return (
      <div className="container page">
        <h1 className="mb-20">Giỏ hàng</h1>
        <div className="card">
          <EmptyState
            icon={ShoppingBag}
            title="Giỏ hàng đang trống"
            description="Hãy chọn vài sản phẩm bạn thích."
            action={<Link to="/products" className="btn btn-primary">Tiếp tục mua sắm</Link>}
          />
        </div>
      </div>
    );
  }

  // Sản phẩm ngừng kinh doanh hoặc vượt tồn kho phải được xử lý trước khi đặt hàng
  const invalidItems = cart.items.filter((i) => !i.is_active || i.quantity > i.stock);

  return (
    <div className="container page">
      <div className="page-header">
        <h1>Giỏ hàng <span className="text-muted title-count">({cart.totalQuantity} sản phẩm)</span></h1>
        <button className="btn btn-ghost btn-danger-text" onClick={clearCart}><Trash2 size={16} />Xóa toàn bộ</button>
      </div>

      <div className="two-column">
        <section className="card card-flush">
          <ul className="cart-list">
            {cart.items.map((item) => {
              const problem = !item.is_active
                ? 'Sản phẩm đã ngừng kinh doanh, vui lòng xóa khỏi giỏ'
                : item.quantity > item.stock
                  ? `Chỉ còn ${item.stock} trong kho, vui lòng giảm số lượng`
                  : null;
              return (
                <li key={item.product_id} className={`cart-item ${problem ? 'has-problem' : ''}`}>
                  <Link to={`/products/${item.product_id}`}>
                    <img className="cart-item-image" src={productImage(item.image_url)} alt={item.name} />
                  </Link>
                  <div className="cart-item-info">
                    <Link to={`/products/${item.product_id}`} className="strong">{item.name}</Link>
                    <span className="text-muted text-small">{formatMoney(item.price)} · Còn {item.stock} trong kho</span>
                    {problem && <span className="field-error">{problem}</span>}
                  </div>
                  <QuantityInput
                    value={item.quantity}
                    max={Math.max(item.stock, item.quantity)}
                    onChange={(q) => changeQuantity(item.product_id, q)}
                    disabled={busyId === item.product_id || !item.is_active}
                  />
                  <div className="cart-item-total">{item.is_active ? formatMoney(item.line_total) : '—'}</div>
                  <button
                    className="icon-btn"
                    onClick={() => removeItem(item)}
                    disabled={busyId === item.product_id}
                    aria-label={`Xóa ${item.name}`}
                    title="Xóa khỏi giỏ"
                  >
                    <Trash2 size={18} />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <aside className="card summary-card">
          <h3>Tóm tắt</h3>
          <div className="summary-row"><span>Tạm tính</span><span>{formatMoney(cart.subtotal)}</span></div>
          <div className="summary-row text-muted"><span>Phí vận chuyển</span><span>Miễn phí</span></div>
          <div className="summary-row summary-total"><span>Tổng cộng</span><span>{formatMoney(cart.subtotal)}</span></div>
          {invalidItems.length > 0 && (
            <p className="field-error">Có {invalidItems.length} sản phẩm cần điều chỉnh trước khi đặt hàng.</p>
          )}
          {invalidItems.length > 0 ? (
            <button className="btn btn-primary btn-block btn-lg" disabled>Tiến hành đặt hàng</button>
          ) : user ? (
            <Link to="/checkout" className="btn btn-primary btn-block btn-lg">Tiến hành đặt hàng</Link>
          ) : (
            <>
              {/* Chưa đăng nhập: đăng nhập xong giỏ tạm được gộp vào tài khoản rồi chuyển thẳng tới đặt hàng */}
              <Link to="/login" state={{ from: '/checkout' }} className="btn btn-primary btn-block btn-lg">Đăng nhập để đặt hàng</Link>
              <p className="text-muted text-small text-center">Giỏ hàng sẽ được giữ nguyên sau khi đăng nhập.</p>
            </>
          )}
          <Link to="/products" className="btn btn-ghost btn-block">Tiếp tục mua sắm</Link>
        </aside>
      </div>
    </div>
  );
}
