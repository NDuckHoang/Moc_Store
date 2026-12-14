// Kho hàng: xem tồn kho hiện tại, tạo phiếu nhập hoặc phiếu điều chỉnh (hỏng, mất, kiểm kê),
// xem lịch sử nhập + điều chỉnh của từng sản phẩm. Bấm vào một dòng sản phẩm để chọn sản phẩm đó.
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, PackagePlus, History, Download } from 'lucide-react';
import api, { getErrorMessage, getFieldErrors } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Field from '../../components/Field';
import Loading from '../../components/Loading';
import EmptyState from '../../components/EmptyState';
import { formatDate, formatDateTime, productImage, toInputDate } from '../../utils/format';
import { downloadCsv } from '../../utils/csv';

const EMPTY_FORM = { quantity: '', import_date: toInputDate(), direction: '-1', reason: '' };

const LOW_STOCK = 5; // ngưỡng hiển thị cảnh báo "Sắp hết"

export default function AdminInventoryPage() {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedId = searchParams.get('product') || '';

  const [products, setProducts] = useState(null);
  const [keyword, setKeyword] = useState('');
  const [history, setHistory] = useState(null);
  const [mode, setMode] = useState('import'); // 'import' = phiếu nhập, 'adjust' = phiếu điều chỉnh
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  async function loadProducts() {
    const res = await api.get('/products/manage');
    setProducts(res.data.data);
  }

  // Gộp phiếu nhập và phiếu điều chỉnh thành 1 lịch sử, mới nhất lên đầu
  async function loadHistory() {
    const params = { product_id: selectedId || undefined };
    const [imports, adjustments] = await Promise.all([api.get('/imports', { params }), api.get('/adjustments', { params })]);
    const rows = [
      ...imports.data.data.map((h) => ({ ...h, key: 'n' + h.id, change: h.quantity, date: h.import_date, sortAt: h.import_date + h.created_at })),
      ...adjustments.data.data.map((h) => ({ ...h, key: 'd' + h.id, change: h.change_qty, date: h.created_at, sortAt: h.created_at.slice(0, 10) + h.created_at })),
    ];
    setHistory(rows.sort((a, b) => b.sortAt.localeCompare(a.sortAt)));
  }

  useEffect(() => {
    loadProducts();
  }, []);

  useEffect(() => {
    setHistory(null);
    loadHistory();
  }, [selectedId]);

  function selectProduct(id) {
    setSearchParams(id ? { product: String(id) } : {});
    setErrors({});
  }

  function changeMode(next) {
    setMode(next);
    setErrors({});
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const clientErrors = {};
    if (!selectedId) clientErrors.product_id = 'Chọn sản phẩm ở bảng bên trái hoặc trong danh sách';
    if (!Number.isInteger(Number(form.quantity)) || Number(form.quantity) <= 0) clientErrors.quantity = 'Số lượng phải là số nguyên lớn hơn 0';
    if (mode === 'import' && !form.import_date) clientErrors.import_date = 'Vui lòng chọn ngày nhập';
    if (mode === 'adjust' && !form.reason.trim()) clientErrors.reason = 'Vui lòng nhập lý do điều chỉnh';
    if (Object.keys(clientErrors).length > 0) return setErrors(clientErrors);

    setSaving(true);
    try {
      if (mode === 'import') {
        const res = await api.post('/imports', { product_id: Number(selectedId), quantity: Number(form.quantity), import_date: form.import_date });
        toast.success(`Đã tạo phiếu ${res.data.data.code}: nhập ${form.quantity} sản phẩm`);
      } else {
        const changeQty = Number(form.direction) * Number(form.quantity);
        const res = await api.post('/adjustments', { product_id: Number(selectedId), change_qty: changeQty, reason: form.reason });
        toast.success(`Đã tạo phiếu ${res.data.data.code}: ${changeQty > 0 ? 'tăng' : 'giảm'} ${form.quantity} sản phẩm`);
      }
      setForm({ ...form, quantity: '', reason: '' });
      await Promise.all([loadProducts(), loadHistory()]); // tồn kho và lịch sử cập nhật ngay
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (!products) return <Loading />;

  const selected = products.find((p) => String(p.id) === selectedId);
  const search = keyword.trim().toLowerCase();
  const visible = products.filter((p) => !search || p.name.toLowerCase().includes(search) || p.code.toLowerCase().includes(search));
  const totalStock = products.reduce((sum, p) => sum + p.stock, 0);
  const change = mode === 'import' ? Number(form.quantity) : Number(form.direction) * Number(form.quantity);

  function exportCsv() {
    downloadCsv(`ton-kho-${toInputDate()}.csv`, [
      { label: 'Mã SP', value: (p) => p.code },
      { label: 'Tên sản phẩm', value: (p) => p.name },
      { label: 'Danh mục', value: (p) => p.category_name },
      { label: 'Đơn giá', value: (p) => p.price },
      { label: 'Tồn kho', value: (p) => p.stock },
      { label: 'Trạng thái', value: (p) => (p.is_active ? 'Đang kinh doanh' : 'Ngừng kinh doanh') },
    ], products);
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Kho hàng</h1>
          <p className="text-muted">{products.length} sản phẩm · tổng tồn {totalStock.toLocaleString('vi-VN')}</p>
        </div>
        <button className="btn btn-secondary" onClick={exportCsv}><Download size={16} />Xuất CSV tồn kho</button>
      </div>

      <div className="inventory-layout">
        <section className="card card-flush">
          <div className="card-header">
            <h3>Tồn kho hiện tại</h3>
            <div className="search-input search-input-sm">
              <Search size={14} />
              <input className="input input-sm" placeholder="Tìm sản phẩm" value={keyword} onChange={(e) => setKeyword(e.target.value)} />
            </div>
          </div>
          <div className="table-wrap table-scroll">
            <table className="table table-hover">
              <thead><tr><th>Sản phẩm</th><th className="num">Tồn kho</th></tr></thead>
              <tbody>
                {visible.map((p) => (
                  <tr key={p.id} onClick={() => selectProduct(p.id)} className={String(p.id) === selectedId ? 'row-selected' : ''}>
                    <td>
                      <div className="product-cell">
                        <img className="thumb thumb-sm" src={productImage(p.image_url)} alt="" />
                        <div>
                          <div>{p.name}</div>
                          <div className="text-muted text-small">
                            {p.code}
                            {!p.is_active && <span className="badge badge-off ml-6">Ngừng KD</span>}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="num">
                      <span className="strong">{p.stock}</span>
                      {p.stock === 0 ? <div className="text-danger text-small">Hết hàng</div>
                        : p.stock <= LOW_STOCK && <div className="text-warning text-small">Sắp hết</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="stack">
          <form className="card" onSubmit={handleSubmit} noValidate>
            <h3 className="mb-12"><PackagePlus size={18} />Tạo phiếu kho</h3>
            <div className="chip-row mb-16" role="tablist">
              <button type="button" role="tab" aria-selected={mode === 'import'} className={`chip ${mode === 'import' ? 'active' : ''}`} onClick={() => changeMode('import')}>Nhập hàng</button>
              <button type="button" role="tab" aria-selected={mode === 'adjust'} className={`chip ${mode === 'adjust' ? 'active' : ''}`} onClick={() => changeMode('adjust')}>Điều chỉnh (hỏng, mất, kiểm kê)</button>
            </div>
            <Field label="Sản phẩm" error={errors.product_id}>
              <select className="input" value={selectedId} onChange={(e) => selectProduct(e.target.value)}>
                <option value="">Chọn sản phẩm</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.code} · {p.name}</option>)}
              </select>
            </Field>
            <div className="form-grid">
              {mode === 'adjust' && (
                <Field label="Loại điều chỉnh">
                  <select className="input" value={form.direction} onChange={(e) => setForm({ ...form, direction: e.target.value })}>
                    <option value="-1">Giảm kho</option>
                    <option value="1">Tăng kho</option>
                  </select>
                </Field>
              )}
              <Field label={mode === 'import' ? 'Số lượng nhập' : 'Số lượng'} error={errors.quantity || errors.change_qty}>
                <input className="input" type="number" min="1" step="1" value={form.quantity}
                  onChange={(e) => { setForm({ ...form, quantity: e.target.value }); setErrors({ ...errors, quantity: undefined, change_qty: undefined }); }} />
              </Field>
              {mode === 'import' && (
                <Field label="Ngày nhập" error={errors.import_date}>
                  <input className="input" type="date" max={toInputDate()} value={form.import_date}
                    onChange={(e) => setForm({ ...form, import_date: e.target.value })} />
                </Field>
              )}
            </div>
            {mode === 'adjust' && (
              <Field label="Lý do" error={errors.reason}>
                <input className="input" name="reason" maxLength={255} value={form.reason} placeholder="VD: Vỡ khi vận chuyển"
                  onChange={(e) => { setForm({ ...form, reason: e.target.value }); setErrors({ ...errors, reason: undefined }); }} />
              </Field>
            )}
            {selected && (
              <p className="text-muted text-small mb-12">
                Tồn hiện tại: <span className="strong">{selected.stock}</span>
                {Number(form.quantity) > 0 && (
                  <> → sau phiếu này: <span className={`strong ${selected.stock + change < 0 ? 'text-danger' : ''}`}>{selected.stock + change}</span></>
                )}
              </p>
            )}
            <button className="btn btn-primary" disabled={saving}>{saving ? 'Đang lưu…' : mode === 'import' ? 'Nhập kho' : 'Lưu phiếu điều chỉnh'}</button>
          </form>

          <section className="card card-flush">
            <div className="card-header">
              <h3><History size={18} />Lịch sử kho {selected ? `· ${selected.name}` : '· tất cả sản phẩm'}</h3>
              {selected && <button className="link-btn text-small" onClick={() => selectProduct('')}>Xem tất cả</button>}
            </div>
            {!history ? (
              <Loading />
            ) : history.length === 0 ? (
              <EmptyState title="Chưa có phiếu kho nào" />
            ) : (
              <div className="table-wrap table-scroll">
                <table className="table">
                  <thead><tr><th>Mã phiếu</th>{!selected && <th>Sản phẩm</th>}<th className="num">SL</th><th>Ngày</th><th>Nhân viên</th></tr></thead>
                  <tbody>
                    {history.map((h) => (
                      <tr key={h.key}>
                        <td>
                          <div className="strong">{h.code}</div>
                          <div className="text-muted text-small">{h.reason ? `Điều chỉnh: ${h.reason}` : 'Nhập hàng'}</div>
                        </td>
                        {!selected && <td>{h.product_name}</td>}
                        <td className={`num ${h.change > 0 ? 'text-success' : 'text-danger'}`}>{h.change > 0 ? '+' : ''}{h.change}</td>
                        <td title={`Ghi nhận lúc ${formatDateTime(h.created_at)}`}>{formatDate(h.date)}</td>
                        <td>{h.staff_name}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
