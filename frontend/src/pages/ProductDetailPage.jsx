// Chi tiết sản phẩm: thư viện ảnh (bấm để phóng to), giá, tồn kho, điểm đánh giá, mô tả,
// chọn số lượng + thêm vào giỏ, yêu thích, đánh giá và sản phẩm liên quan.
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ShoppingBag, PackageX, ZoomIn } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import QuantityInput from '../components/QuantityInput';
import EmptyState from '../components/EmptyState';
import Loading from '../components/Loading';
import ProductCard from '../components/ProductCard';
import StarRating from '../components/StarRating';
import WishlistButton from '../components/WishlistButton';
import Lightbox from '../components/Lightbox';
import ProductReviews from '../components/ProductReviews';
import { formatMoney, productImage } from '../utils/format';

export default function ProductDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const toast = useToast();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [error, setError] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [imageIndex, setImageIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);

  async function loadProduct() {
    const res = await api.get(`/products/${id}`);
    setProduct(res.data.data);
    return res.data.data;
  }

  useEffect(() => {
    setProduct(null);
    setError('');
    setQuantity(1);
    setImageIndex(0);
    loadProduct()
      // Sản phẩm liên quan: cùng danh mục, bán chạy nhất, bỏ chính sản phẩm đang xem
      .then((p) => api.get('/products', { params: { category_id: p.category_id, sort: 'best_selling', limit: 5 } }))
      .then((res) => setRelated(res.data.data.filter((p) => p.id !== Number(id)).slice(0, 4)))
      .catch((err) => setError(getErrorMessage(err)));
  }, [id]);

  async function handleAddToCart() {
    // Chưa đăng nhập vẫn thêm được: giỏ tạm lưu trên trình duyệt, đăng nhập sẽ gộp vào tài khoản
    setAdding(true);
    try {
      await addToCart(product, quantity);
      toast.success(`Đã thêm ${quantity} “${product.name}” vào giỏ hàng`);
    } catch (err) {
      toast.error(err.response ? getErrorMessage(err) : err.message); // vd: vượt tồn kho
    } finally {
      setAdding(false);
    }
  }

  if (error) {
    return (
      <div className="container page">
        <EmptyState icon={PackageX} title={error} action={<Link to="/products" className="btn btn-secondary">Về trang sản phẩm</Link>} />
      </div>
    );
  }
  if (!product) return <Loading />;

  const soldOut = product.stock === 0;
  const isStaff = user?.role === 'staff';
  // Ảnh chính đứng đầu, sau đó là các ảnh phụ
  const images = [productImage(product.image_url), ...product.images.map((img) => img.image_url)];

  return (
    <div className="container page">
      <nav className="breadcrumb">
        <Link to="/products">Sản phẩm</Link>
        <span>/</span>
        <Link to={`/products?category_id=${product.category_id}`}>{product.category_name}</Link>
        <span>/</span>
        <span>{product.name}</span>
      </nav>

      <div className="product-detail">
        <div className="product-gallery">
          <button className="product-detail-image" onClick={() => setZoomOpen(true)} aria-label="Phóng to ảnh">
            <img src={images[imageIndex]} alt={product.name} />
            <span className="zoom-hint"><ZoomIn size={16} /></span>
          </button>
          {images.length > 1 && (
            <div className="gallery-thumbs">
              {images.map((src, i) => (
                <button
                  key={src}
                  className={`gallery-thumb ${i === imageIndex ? 'active' : ''}`}
                  onClick={() => setImageIndex(i)}
                  aria-label={`Ảnh ${i + 1}`}
                >
                  <img src={src} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="product-detail-info">
          <span className="text-muted text-small">Mã: {product.code}</span>
          <h1>{product.name}</h1>
          {product.review_count > 0 && (
            <a href="#reviews" className="product-detail-rating">
              <StarRating value={product.avg_rating} size={15} />
              <span>{product.avg_rating}</span>
              <span className="text-muted">({product.review_count} đánh giá)</span>
            </a>
          )}
          <div className="product-detail-price">{formatMoney(product.price)}</div>
          <div className={`stock-status ${soldOut ? 'out' : ''}`}>
            {soldOut ? 'Hết hàng' : `Còn ${product.stock} sản phẩm`}
          </div>

          {product.description && <p className="product-detail-desc">{product.description}</p>}

          {isStaff ? (
            <div className="alert alert-muted">Tài khoản nhân viên không thể mua hàng.</div>
          ) : (
            <div className="buy-box">
              <QuantityInput value={quantity} max={Math.max(product.stock, 1)} onChange={setQuantity} disabled={soldOut} />
              <button className="btn btn-primary btn-lg" onClick={handleAddToCart} disabled={soldOut || adding}>
                <ShoppingBag size={18} />
                {adding ? 'Đang thêm…' : 'Thêm vào giỏ'}
              </button>
              <WishlistButton productId={product.id} className="btn btn-secondary btn-lg" withLabel />
            </div>
          )}
        </div>
      </div>

      <ProductReviews productId={product.id} onChanged={() => loadProduct()} />

      {related.length > 0 && (
        <section className="related-products">
          <div className="section-header">
            <h2>Sản phẩm liên quan</h2>
            <Link to={`/products?category_id=${product.category_id}`} className="link">Xem thêm {product.category_name}</Link>
          </div>
          <div className="product-grid">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {zoomOpen && (
        <Lightbox images={images} index={imageIndex} onChange={setImageIndex} onClose={() => setZoomOpen(false)} alt={product.name} />
      )}
    </div>
  );
}
