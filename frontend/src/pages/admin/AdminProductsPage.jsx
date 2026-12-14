// Quản lý sản phẩm: danh sách (lọc ngay trên trình duyệt), thêm/sửa qua hộp thoại, bật/tắt kinh doanh.
// Không có nút xóa: sản phẩm ngừng bán vẫn phải hiện đầy đủ trong các đơn hàng cũ.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Pencil, PackagePlus, Package, X } from 'lucide-react';
import api, { getErrorMessage, getFieldErrors } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import { validateProduct } from '../../utils/validators';
import Modal from '../../components/Modal';
import Field from '../../components/Field';
import EmptyState from '../../components/EmptyState';
import Loading from '../../components/Loading';
import { formatMoney, productImage } from '../../utils/format';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_EXTRA_IMAGES = 6;
const EMPTY_FORM = { code: '', name: '', category_id: '', price: '', description: '', is_active: '1' };

export default function AdminProductsPage() {
  const toast = useToast();
  const confirm = useConfirm();
  const [products, setProducts] = useState(null);
  const [categories, setCategories] = useState([]);
  const [filter, setFilter] = useState({ q: '', category: '', status: '' });

  // Hộp thoại: editing = undefined (đóng), null (thêm mới) hoặc sản phẩm đang sửa
  const [editing, setEditing] = useState(undefined);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [extraImages, setExtraImages] = useState([]); // ảnh phụ của sản phẩm đang sửa
  const [uploadingExtra, setUploadingExtra] = useState(false);

  async function loadProducts() {
    const res = await api.get('/products/manage');
    setProducts(res.data.data);
  }

  useEffect(() => {
    loadProducts().catch((err) => toast.error(getErrorMessage(err)));
    api.get('/categories/manage').then((res) => setCategories(res.data.data)); // gồm cả danh mục ẩn
  }, []);

  function openForm(product) {
    setEditing(product);
    setForm(product
      ? { code: product.code, name: product.name, category_id: String(product.category_id), price: String(product.price),
          description: product.description || '', is_active: String(product.is_active) }
      : EMPTY_FORM);
    setImageFile(null);
    setErrors({});
    setExtraImages([]);
    if (product) {
      api.get(`/products/manage/${product.id}`)
        .then((res) => setExtraImages(res.data.data.images))
        .catch((err) => toast.error(getErrorMessage(err)));
    }
  }

  // Kiểm tra sớm cho người dùng; backend (multer) vẫn kiểm tra lại
  function checkImageFile(file) {
    if (!IMAGE_TYPES.includes(file.type)) return 'Chỉ nhận ảnh JPG, PNG hoặc WEBP';
    if (file.size > 2 * 1024 * 1024) return 'Ảnh tối đa 2MB';
    return null;
  }

  // Ảnh phụ được lưu NGAY khi chọn (không chờ bấm "Lưu sản phẩm")
  async function handleExtraImage(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const error = checkImageFile(file);
    if (error) return toast.error(error);
    const body = new FormData();
    body.append('image', file);
    setUploadingExtra(true);
    try {
      const res = await api.post(`/products/${editing.id}/images`, body);
      setExtraImages([...extraImages, res.data.data]);
      toast.success('Đã thêm ảnh phụ');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploadingExtra(false);
    }
  }

  async function removeExtraImage(image) {
    const ok = await confirm({ title: 'Xóa ảnh phụ này?', message: 'Ảnh sẽ bị xóa khỏi sản phẩm.', confirmText: 'Xóa ảnh', danger: true });
    if (!ok) return;
    try {
      await api.delete(`/products/${editing.id}/images/${image.id}`);
      setExtraImages(extraImages.filter((i) => i.id !== image.id));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: undefined });
  }

  function handleImageChange(e) {
    const file = e.target.files[0];
    const error = file ? checkImageFile(file) : null;
    if (error) {
      setErrors({ ...errors, image: error });
      e.target.value = '';
      return;
    }
    setImageFile(file || null);
    setErrors({ ...errors, image: undefined });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const clientErrors = validateProduct(form);
    if (Object.keys(clientErrors).length > 0) return setErrors(clientErrors);

    // Có file ảnh nên gửi dạng multipart/form-data
    const body = new FormData();
    Object.entries(form).forEach(([key, value]) => body.append(key, value));
    if (imageFile) body.append('image', imageFile); // không chọn ảnh mới => backend giữ ảnh cũ

    setSaving(true);
    try {
      if (editing) await api.put(`/products/${editing.id}`, body);
      else await api.post('/products', body);
      toast.success(editing ? 'Đã cập nhật sản phẩm' : 'Đã thêm sản phẩm. Vào "Kho hàng" để nhập số lượng.');
      setEditing(undefined);
      loadProducts();
    } catch (err) {
      setErrors(getFieldErrors(err)); // vd: mã sản phẩm đã tồn tại
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(product) {
    const stopping = product.is_active === 1;
    const ok = await confirm({
      title: stopping ? `Ngừng kinh doanh “${product.name}”?` : `Mở bán lại “${product.name}”?`,
      message: stopping
        ? 'Sản phẩm sẽ bị ẩn khỏi trang mua hàng, khách không thể thêm vào giỏ. Các đơn cũ vẫn hiển thị bình thường.'
        : 'Sản phẩm sẽ hiển thị lại trên trang mua hàng.',
      confirmText: stopping ? 'Ngừng kinh doanh' : 'Mở bán',
      danger: stopping,
    });
    if (!ok) return;
    try {
      await api.patch(`/products/${product.id}/status`, { is_active: !stopping });
      toast.success(stopping ? 'Đã ngừng kinh doanh sản phẩm' : 'Đã mở bán lại sản phẩm');
      loadProducts();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  // Lọc trên dữ liệu đã tải (số sản phẩm của cửa hàng nhỏ nên không cần gọi lại server)
  const keyword = filter.q.trim().toLowerCase();
  const visible = (products || []).filter((p) =>
    (!keyword || p.name.toLowerCase().includes(keyword) || p.code.toLowerCase().includes(keyword)) &&
    (!filter.category || String(p.category_id) === filter.category) &&
    (filter.status === '' || String(p.is_active) === filter.status));

  // Xem trước ảnh: ảnh mới chọn, hoặc ảnh hiện tại của sản phẩm
  const previewSrc = imageFile ? URL.createObjectURL(imageFile) : productImage(editing?.image_url);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Sản phẩm</h1>
          <p className="text-muted">{products ? `${visible.length} / ${products.length} sản phẩm` : ' '}</p>
        </div>
        <button className="btn btn-primary" onClick={() => openForm(null)}><Plus size={16} />Thêm sản phẩm</button>
      </div>

      <div className="toolbar">
        <div className="search-input">
          <Search size={16} />
          <input className="input" placeholder="Tìm theo mã hoặc tên" value={filter.q} onChange={(e) => setFilter({ ...filter, q: e.target.value })} />
        </div>
        <select className="input" value={filter.category} onChange={(e) => setFilter({ ...filter, category: e.target.value })} aria-label="Danh mục">
          <option value="">Tất cả danh mục</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}{c.is_active ? '' : ' (đã ẩn)'}</option>)}
        </select>
        <select className="input" value={filter.status} onChange={(e) => setFilter({ ...filter, status: e.target.value })} aria-label="Trạng thái">
          <option value="">Tất cả trạng thái</option>
          <option value="1">Đang kinh doanh</option>
          <option value="0">Ngừng kinh doanh</option>
        </select>
      </div>

      <section className="card card-flush">
        {!products ? (
          <Loading />
        ) : visible.length === 0 ? (
          <EmptyState icon={Package} title="Không có sản phẩm nào" />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Sản phẩm</th><th>Danh mục</th><th className="num">Đơn giá</th><th className="num">Tồn kho</th><th>Trạng thái</th><th className="num">Thao tác</th></tr>
              </thead>
              <tbody>
                {visible.map((p) => (
                  <tr key={p.id} className={p.is_active ? '' : 'row-muted'}>
                    <td>
                      <div className="product-cell">
                        <img className="thumb" src={productImage(p.image_url)} alt="" />
                        <div>
                          <div className="strong">{p.name}</div>
                          <div className="text-muted text-small">{p.code}</div>
                        </div>
                      </div>
                    </td>
                    <td>{p.category_name}</td>
                    <td className="num">{formatMoney(p.price)}</td>
                    <td className={`num ${p.stock === 0 ? 'text-danger' : ''}`}>{p.stock}</td>
                    <td>
                      <button
                        className={`switch ${p.is_active ? 'on' : ''}`}
                        onClick={() => toggleStatus(p)}
                        role="switch"
                        aria-checked={p.is_active === 1}
                        title={p.is_active ? 'Bấm để ngừng kinh doanh' : 'Bấm để mở bán lại'}
                      >
                        <span className="switch-knob" />
                        <span className="switch-label">{p.is_active ? 'Đang bán' : 'Ngừng bán'}</span>
                      </button>
                    </td>
                    <td>
                      <div className="row-actions">
                        <Link to={`/admin/inventory?product=${p.id}`} className="icon-btn" title="Nhập hàng" aria-label="Nhập hàng"><PackagePlus size={16} /></Link>
                        <button className="icon-btn" onClick={() => openForm(p)} title="Sửa" aria-label="Sửa sản phẩm"><Pencil size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {editing !== undefined && (
        <Modal title={editing ? 'Sửa sản phẩm' : 'Thêm sản phẩm'} onClose={() => setEditing(undefined)} size="large">
          <form onSubmit={handleSubmit} noValidate>
            <div className="product-form">
              <div className="image-picker">
                <img src={previewSrc} alt="Ảnh sản phẩm" />
                <label className="btn btn-secondary btn-sm btn-block">
                  {imageFile || editing?.image_url ? 'Đổi ảnh' : 'Chọn ảnh'}
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageChange} hidden />
                </label>
                {errors.image ? <div className="field-error">{errors.image}</div> : <div className="field-hint">JPG, PNG, WEBP · tối đa 2MB</div>}

                {editing && (
                  <div className="extra-images">
                    <span className="field-label">Ảnh phụ ({extraImages.length}/{MAX_EXTRA_IMAGES})</span>
                    <div className="extra-images-grid">
                      {extraImages.map((img) => (
                        <div key={img.id} className="extra-image">
                          <img src={img.image_url} alt="" />
                          <button type="button" className="extra-image-remove" onClick={() => removeExtraImage(img)} aria-label="Xóa ảnh phụ" title="Xóa ảnh">
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                      {extraImages.length < MAX_EXTRA_IMAGES && (
                        <label className={`extra-image-add ${uploadingExtra ? 'is-busy' : ''}`} title="Thêm ảnh phụ">
                          <Plus size={18} />
                          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleExtraImage} disabled={uploadingExtra} hidden />
                        </label>
                      )}
                    </div>
                    <div className="field-hint">Ảnh phụ được lưu ngay khi tải lên.</div>
                  </div>
                )}
              </div>
              <div>
                <div className="form-grid">
                  <Field label="Mã sản phẩm" error={errors.code}>
                    <input className="input" name="code" value={form.code} onChange={handleChange} placeholder="VD: AO-005" />
                  </Field>
                  <Field label="Đơn giá (₫)" error={errors.price}>
                    <input className="input" name="price" type="number" min="1" step="1000" value={form.price} onChange={handleChange} />
                  </Field>
                </div>
                <Field label="Tên sản phẩm" error={errors.name}>
                  <input className="input" name="name" value={form.name} onChange={handleChange} maxLength={150} />
                </Field>
                <div className="form-grid">
                  <Field label="Danh mục" error={errors.category_id}>
                    <select className="input" name="category_id" value={form.category_id} onChange={handleChange}>
                      <option value="">Chọn danh mục</option>
                      {categories.map((c) => <option key={c.id} value={c.id}>{c.name}{c.is_active ? '' : ' (đã ẩn)'}</option>)}
                    </select>
                  </Field>
                  <Field label="Trạng thái kinh doanh">
                    <select className="input" name="is_active" value={form.is_active} onChange={handleChange}>
                      <option value="1">Đang kinh doanh</option>
                      <option value="0">Ngừng kinh doanh</option>
                    </select>
                  </Field>
                </div>
                <Field label="Mô tả" error={errors.description}>
                  <textarea className="input" name="description" rows={4} value={form.description} onChange={handleChange} maxLength={2000} />
                </Field>
              </div>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setEditing(undefined)}>Hủy</button>
              <button className="btn btn-primary" disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu sản phẩm'}</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
