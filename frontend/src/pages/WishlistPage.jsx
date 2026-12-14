// Danh sách yêu thích của khách: xem lại, thêm nhanh vào giỏ, bỏ thích.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';
import EmptyState from '../components/EmptyState';
import Loading from '../components/Loading';
import { formatMoney, productImage } from '../utils/format';

export default function WishlistPage() {
  const { addToCart } = useCart();
  const { toggleWishlist } = useWishlist();
  const toast = useToast();
  const [items, setItems] = useState(null);
  const [busyId, setBusyId] = useState(null);

  async function load() {
    const res = await api.get('/wishlist');
    setItems(res.data.data);
  }

  useEffect(() => {
    load().catch((err) => toast.error(getErrorMessage(err)));
  }, []);

  async function handleAdd(product) {
    setBusyId(product.id);
    try {
      await addToCart(product, 1);
      toast.success(`Đã thêm “${product.name}” vào giỏ hàng`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemove(product) {
    setBusyId(product.id);
    try {
      await toggleWishlist(product.id);
      setItems((prev) => prev.filter((p) => p.id !== product.id));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  if (!items) return <Loading />;

  return (
    <div className="container page">
      <h1 className="mb-20">Sản phẩm yêu thích {items.length > 0 && <span className="text-muted title-count">({items.length})</span>}</h1>
      {items.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Heart}
            title="Chưa có sản phẩm yêu thích"
            description="Bấm biểu tượng trái tim ở sản phẩm để lưu lại xem sau."
            action={<Link to="/products" className="btn btn-primary">Khám phá sản phẩm</Link>}
          />
        </div>
      ) : (
        <section className="card card-flush">
          <ul className="cart-list">
            {items.map((p) => {
              const unavailable = !p.is_active ? 'Đã ngừng kinh doanh' : p.stock === 0 ? 'Hết hàng' : null;
              return (
                <li key={p.id} className="wishlist-item">
                  <img className="cart-item-image" src={productImage(p.image_url)} alt={p.name} />
                  <div className="cart-item-info">
                    <span className="text-muted text-small">{p.category_name}</span>
                    {p.is_active ? <Link to={`/products/${p.id}`} className="strong">{p.name}</Link> : <span className="strong">{p.name}</span>}
                    <span className="strong text-accent">{formatMoney(p.price)}</span>
                    {unavailable && <span className="field-error">{unavailable}</span>}
                  </div>
                  <button className="btn btn-secondary btn-sm" onClick={() => handleAdd(p)} disabled={!!unavailable || busyId === p.id}>
                    <ShoppingBag size={16} /><span className="hide-mobile">Thêm vào giỏ</span>
                  </button>
                  <button className="icon-btn icon-btn-danger" onClick={() => handleRemove(p)} disabled={busyId === p.id} aria-label={`Bỏ thích ${p.name}`} title="Bỏ yêu thích">
                    <Trash2 size={18} />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
