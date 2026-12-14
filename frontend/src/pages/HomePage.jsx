// Trang chủ: giới thiệu cửa hàng, danh mục, sản phẩm bán chạy và hàng mới về.
// Mọi số liệu và sản phẩm đều lấy từ API (không có dữ liệu giả).
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Truck, Banknote, PackageCheck, RotateCcw } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import ProductCard from '../components/ProductCard';
import Loading from '../components/Loading';
import EmptyState from '../components/EmptyState';
import { productImage } from '../utils/format';

// Các cam kết này đúng với nghiệp vụ đang có: phí ship 0đ, thanh toán khi nhận, hủy khi chờ xác nhận
const SERVICES = [
  { icon: Truck, title: 'Miễn phí vận chuyển', text: 'Áp dụng cho mọi đơn hàng' },
  { icon: Banknote, title: 'Thanh toán khi nhận hàng', text: 'Kiểm tra hàng rồi mới trả tiền' },
  { icon: PackageCheck, title: 'Theo dõi đơn hàng', text: 'Cập nhật từng bước xử lý' },
  { icon: RotateCcw, title: 'Hủy đơn dễ dàng', text: 'Khi đơn còn chờ xác nhận' },
];

// Lấy sản phẩm đầu tiên của mỗi danh mục trong một danh sách đã sắp xếp
function firstOfEachCategory(products) {
  const seen = new Set();
  return products.filter((p) => !seen.has(p.category_id) && seen.add(p.category_id));
}

function SectionHeader({ title, subtitle, link, linkText }) {
  return (
    <div className="section-header">
      <div>
        <h2>{title}</h2>
        {subtitle && <p className="text-muted">{subtitle}</p>}
      </div>
      {link && <Link to={link} className="link-arrow">{linkText}<ArrowRight size={16} /></Link>}
    </div>
  );
}

export default function HomePage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/categories'),
      api.get('/products', { params: { sort: 'best_selling' } }),
      api.get('/products', { params: { sort: 'newest' } }),
    ])
      .then(([categories, bestSelling, newest]) => setData({
        categories: categories.data.data.filter((c) => c.product_count > 0),
        bestSelling: bestSelling.data.data,
        newest: newest.data.data,
      }))
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  if (error) return <div className="container page"><EmptyState title="Không tải được dữ liệu" description={error} /></div>;
  if (!data) return <Loading />;

  const { categories, bestSelling, newest } = data;
  const categoryCovers = firstOfEachCategory(bestSelling);       // món bán chạy nhất của từng danh mục

  return (
    <>
      {/* Phần mở đầu */}
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-text">
            <span className="hero-eyebrow">Đồ dùng hằng ngày</span>
            <h1>Đơn giản, bền bỉ và dễ dùng cho mỗi ngày</h1>
            <p>
              Quần áo, phụ kiện, đồ gia dụng và văn phòng phẩm được chọn lọc kỹ.
              Đặt hàng nhanh, theo dõi đơn rõ ràng, thanh toán khi nhận hàng.
            </p>
            <div className="hero-actions">
              <Link to="/products" className="btn btn-primary btn-lg">Mua sắm ngay<ArrowRight size={18} /></Link>
              <Link to="/products?sort=best_selling" className="btn btn-secondary btn-lg">Xem hàng bán chạy</Link>
            </div>
          </div>
          {/* Ảnh banner: ảnh chụp thật, giấy phép CC0 (nguồn ghi trong README) */}
          <img className="hero-banner" src="/banner.webp" alt="Giá treo quần áo với áo sơ mi, áo len tông màu trung tính" />
        </div>
      </section>

      <section className="service-strip">
        <div className="container service-grid">
          {SERVICES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="service-item">
              <Icon size={22} strokeWidth={1.75} />
              <div>
                <div className="strong">{title}</div>
                <div className="text-muted text-small">{text}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="container home-sections">
        {/* Danh mục: ảnh đại diện là sản phẩm bán chạy nhất của danh mục đó */}
        <section>
          <SectionHeader title="Danh mục" subtitle="Tìm nhanh theo nhóm sản phẩm" />
          <div className="category-grid">
            {categories.map((c) => {
              const cover = categoryCovers.find((p) => p.category_id === c.id);
              return (
                <Link key={c.id} to={`/products?category_id=${c.id}`} className="category-tile">
                  <div className="category-tile-image"><img src={productImage(cover?.image_url)} alt="" /></div>
                  <div className="category-tile-body">
                    <span className="strong">{c.name}</span>
                    <span className="text-muted text-small">{c.product_count} sản phẩm</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <section>
          <SectionHeader title="Bán chạy nhất" subtitle="Tính theo số lượng đã bán trong các đơn hoàn thành"
            link="/products?sort=best_selling" linkText="Xem tất cả" />
          <div className="product-grid">
            {bestSelling.slice(0, 4).map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>

        <section>
          <SectionHeader title="Hàng mới về" link="/products" linkText="Xem tất cả sản phẩm" />
          <div className="product-grid">
            {newest.slice(0, 8).map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      </div>
    </>
  );
}
