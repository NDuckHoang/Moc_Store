// Trang sản phẩm: danh sách sản phẩm đang kinh doanh, lọc theo danh mục / khoảng giá / còn hàng,
// sắp xếp và phân trang (12 sản phẩm mỗi trang).
// Từ khóa tìm kiếm (q) đến từ ô tìm kiếm trên header. Mọi bộ lọc nằm trên URL nên tải lại trang vẫn giữ.
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PackageSearch, ChevronLeft, ChevronRight } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import ProductCard from '../components/ProductCard';
import EmptyState from '../components/EmptyState';
import Loading from '../components/Loading';

const PAGE_SIZE = 12;

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') || '';
  const categoryId = searchParams.get('category_id') || '';
  const sort = searchParams.get('sort') || 'newest';
  const minPrice = searchParams.get('min_price') || '';
  const maxPrice = searchParams.get('max_price') || '';
  const inStock = searchParams.get('in_stock') === '1';
  const page = Number(searchParams.get('page')) || 1;

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // Ô nhập giá: chỉ áp dụng khi bấm "Lọc" (không gọi API sau mỗi phím gõ)
  const [priceForm, setPriceForm] = useState({ min: minPrice, max: maxPrice });
  const [priceError, setPriceError] = useState('');

  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data.data));
  }, []);

  // URL đổi (vd bấm "Xóa bộ lọc") thì ô nhập giá cũng đổi theo
  useEffect(() => {
    setPriceForm({ min: minPrice, max: maxPrice });
  }, [minPrice, maxPrice]);

  // Gọi lại API mỗi khi bộ lọc trên URL thay đổi
  useEffect(() => {
    setLoading(true);
    const params = { q, category_id: categoryId, sort, min_price: minPrice, max_price: maxPrice, page, limit: PAGE_SIZE };
    if (inStock) params.in_stock = 1;
    api.get('/products', { params })
      .then((res) => {
        setProducts(res.data.data);
        setPagination(res.data.pagination);
        setError('');
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [q, categoryId, sort, minPrice, maxPrice, inStock, page]);

  // Đổi tham số trên URL, giữ nguyên các tham số khác. Đổi bộ lọc thì quay về trang 1.
  function updateParams(changes) {
    const next = new URLSearchParams(searchParams);
    for (const [name, value] of Object.entries(changes)) {
      if (value) next.set(name, value);
      else next.delete(name);
    }
    if (!('page' in changes)) next.delete('page');
    setSearchParams(next);
  }

  function goToPage(n) {
    updateParams({ page: n > 1 ? String(n) : '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function applyPrice(e) {
    e.preventDefault();
    const min = priceForm.min.trim();
    const max = priceForm.max.trim();
    const isValid = (v) => v === '' || /^\d+$/.test(v);
    if (!isValid(min) || !isValid(max)) return setPriceError('Giá phải là số nguyên không âm');
    if (min !== '' && max !== '' && Number(min) > Number(max)) return setPriceError('Giá từ phải nhỏ hơn hoặc bằng giá đến');
    setPriceError('');
    updateParams({ min_price: min, max_price: max });
  }

  const activeCategory = categories.find((c) => String(c.id) === categoryId);
  const title = q ? `Kết quả cho “${q}”` : activeCategory ? activeCategory.name : 'Tất cả sản phẩm';
  const hasExtraFilters = minPrice || maxPrice || inStock;

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <h1>{title}</h1>
          {!loading && pagination && <p className="text-muted">{pagination.total} sản phẩm</p>}
        </div>
        <label className="sort-select">
          <span className="text-muted">Sắp xếp</span>
          <select className="input" value={sort} onChange={(e) => updateParams({ sort: e.target.value === 'newest' ? '' : e.target.value })}>
            <option value="newest">Mới nhất</option>
            <option value="best_selling">Bán chạy</option>
            <option value="price_asc">Giá tăng dần</option>
            <option value="price_desc">Giá giảm dần</option>
          </select>
        </label>
      </div>

      <div className="chip-row" role="tablist" aria-label="Danh mục">
        <button className={`chip ${!categoryId ? 'active' : ''}`} onClick={() => updateParams({ category_id: '' })}>Tất cả</button>
        {categories.map((c) => (
          <button
            key={c.id}
            className={`chip ${String(c.id) === categoryId ? 'active' : ''}`}
            onClick={() => updateParams({ category_id: String(c.id) })}
          >
            {c.name}
          </button>
        ))}
      </div>

      <div className="filter-bar">
        <form className="price-filter" onSubmit={applyPrice} noValidate>
          <span className="filter-label">Khoảng giá</span>
          <input
            className="input" inputMode="numeric" placeholder="Từ" aria-label="Giá từ"
            value={priceForm.min} onChange={(e) => setPriceForm({ ...priceForm, min: e.target.value })}
          />
          <span className="text-muted">–</span>
          <input
            className="input" inputMode="numeric" placeholder="Đến" aria-label="Giá đến"
            value={priceForm.max} onChange={(e) => setPriceForm({ ...priceForm, max: e.target.value })}
          />
          <button className="btn btn-secondary btn-sm">Lọc</button>
        </form>
        <label className="checkbox">
          <input type="checkbox" checked={inStock} onChange={(e) => updateParams({ in_stock: e.target.checked ? '1' : '' })} />
          Chỉ hiện sản phẩm còn hàng
        </label>
        {hasExtraFilters && (
          <button className="btn btn-ghost btn-sm" onClick={() => { setPriceError(''); updateParams({ min_price: '', max_price: '', in_stock: '' }); }}>
            Xóa bộ lọc
          </button>
        )}
      </div>
      {priceError && <p className="field-error mb-20">{priceError}</p>}

      {loading ? (
        <Loading text="Đang tải sản phẩm…" />
      ) : error ? (
        <EmptyState title="Không tải được sản phẩm" description={error} />
      ) : products.length === 0 ? (
        <EmptyState
          icon={PackageSearch}
          title="Không tìm thấy sản phẩm phù hợp"
          description="Thử từ khóa khác, đổi khoảng giá hoặc chọn danh mục khác."
          action={<Link to="/products" className="btn btn-secondary">Xem tất cả sản phẩm</Link>}
        />
      ) : (
        <>
          <div className="product-grid">
            {products.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
          {pagination.total_pages > 1 && (
            <nav className="pagination" aria-label="Phân trang">
              <button className="icon-btn" onClick={() => goToPage(page - 1)} disabled={page <= 1} aria-label="Trang trước">
                <ChevronLeft size={18} />
              </button>
              {Array.from({ length: pagination.total_pages }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  className={`page-btn ${n === page ? 'active' : ''}`}
                  onClick={() => goToPage(n)}
                  aria-current={n === page ? 'page' : undefined}
                >
                  {n}
                </button>
              ))}
              <button className="icon-btn" onClick={() => goToPage(page + 1)} disabled={page >= pagination.total_pages} aria-label="Trang sau">
                <ChevronRight size={18} />
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
