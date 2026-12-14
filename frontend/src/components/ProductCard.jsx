// Thẻ sản phẩm trong lưới: ảnh vuông, danh mục, tên, điểm đánh giá, giá, nút yêu thích.
// Nút tim đặt CẠNH link (không lồng trong <a>) để bấm tim không mở trang chi tiết.
import { Link } from 'react-router-dom';
import { formatMoney, productImage } from '../utils/format';
import StarRating from './StarRating';
import WishlistButton from './WishlistButton';

export default function ProductCard({ product }) {
  return (
    <div className="product-card">
      <Link to={`/products/${product.id}`} className="product-card-link">
        <div className="product-card-image">
          <img src={productImage(product.image_url)} alt={product.name} loading="lazy" />
          {product.stock === 0 && <span className="product-card-tag">Hết hàng</span>}
        </div>
        <div className="product-card-body">
          <span className="product-card-category">{product.category_name}</span>
          <span className="product-card-name">{product.name}</span>
          {product.review_count > 0 && (
            <span className="product-card-rating">
              <StarRating value={product.avg_rating} size={12} />
              <span>{product.avg_rating} ({product.review_count})</span>
            </span>
          )}
          <span className="product-card-price">{formatMoney(product.price)}</span>
        </div>
      </Link>
      <WishlistButton productId={product.id} className="product-card-wishlist" />
    </div>
  );
}
