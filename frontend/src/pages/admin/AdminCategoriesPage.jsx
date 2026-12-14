// Quản lý danh mục: thêm (form phía trên), sửa tên (hộp thoại), ẩn/hiện và xóa.
// Quy tắc ẩn/xóa do backend kiểm tra (category.controller.js); ở đây chỉ hiện thông báo backend trả về.
import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, Eye, EyeOff } from 'lucide-react';
import api, { getErrorMessage, getFieldErrors } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import Modal from '../../components/Modal';
import Field from '../../components/Field';
import Loading from '../../components/Loading';

export default function AdminCategoriesPage() {
  const toast = useToast();
  const confirm = useConfirm();
  const [categories, setCategories] = useState(null);
  const [newName, setNewName] = useState('');
  const [addError, setAddError] = useState('');
  const [adding, setAdding] = useState(false);

  const [editing, setEditing] = useState(null); // danh mục đang sửa
  const [editName, setEditName] = useState('');
  const [editError, setEditError] = useState('');
  const [saving, setSaving] = useState(false);

  async function loadCategories() {
    const res = await api.get('/categories/manage');
    setCategories(res.data.data);
  }

  useEffect(() => {
    loadCategories();
  }, []);

  async function handleAdd(e) {
    e.preventDefault();
    if (!newName.trim()) return setAddError('Vui lòng nhập tên danh mục');
    setAdding(true);
    try {
      await api.post('/categories', { name: newName });
      toast.success(`Đã thêm danh mục “${newName.trim()}”`);
      setNewName('');
      loadCategories();
    } catch (err) {
      setAddError(getFieldErrors(err).name || getErrorMessage(err));
    } finally {
      setAdding(false);
    }
  }

  function openEdit(category) {
    setEditing(category);
    setEditName(category.name);
    setEditError('');
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!editName.trim()) return setEditError('Vui lòng nhập tên danh mục');
    setSaving(true);
    try {
      await api.put(`/categories/${editing.id}`, { name: editName });
      toast.success('Đã cập nhật danh mục');
      setEditing(null);
      loadCategories();
    } catch (err) {
      setEditError(getFieldErrors(err).name || getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function toggleVisible(category) {
    try {
      await api.patch(`/categories/${category.id}/status`, { is_active: !category.is_active });
      toast.success(category.is_active ? `Đã ẩn danh mục “${category.name}”` : `Đã hiện lại danh mục “${category.name}”`);
      loadCategories();
    } catch (err) {
      toast.error(getErrorMessage(err)); // vd: còn sản phẩm đang kinh doanh
    }
  }

  async function removeCategory(category) {
    const ok = await confirm({
      title: `Xóa danh mục “${category.name}”?`,
      message: 'Chỉ xóa được danh mục chưa có sản phẩm nào. Thao tác không thể hoàn tác.',
      confirmText: 'Xóa danh mục',
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/categories/${category.id}`);
      toast.success(`Đã xóa danh mục “${category.name}”`);
      loadCategories();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Danh mục</h1>
          <p className="text-muted">Nhóm sản phẩm hiển thị trên trang mua hàng. Danh mục ẩn không hiện cho khách.</p>
        </div>
      </div>

      <div className="narrow">
        <form className="card inline-form" onSubmit={handleAdd} noValidate>
          <Field label="Tên danh mục mới" error={addError}>
            <input className="input" value={newName} maxLength={100} placeholder="VD: Giày dép"
              onChange={(e) => { setNewName(e.target.value); setAddError(''); }} />
          </Field>
          <button className="btn btn-primary" disabled={adding}><Plus size={16} />{adding ? 'Đang thêm…' : 'Thêm danh mục'}</button>
        </form>

        <section className="card card-flush mt-16">
          {!categories ? (
            <Loading />
          ) : (
            <table className="table">
              <thead><tr><th>Tên danh mục</th><th className="num">Đang bán / tổng SP</th><th>Hiển thị</th><th className="num">Thao tác</th></tr></thead>
              <tbody>
                {categories.map((c) => (
                  <tr key={c.id} className={c.is_active ? '' : 'row-muted'}>
                    <td className="strong">{c.name}</td>
                    <td className="num">{c.product_count} / {c.total_products}</td>
                    <td>{c.is_active ? <span className="badge badge-done">Đang hiện</span> : <span className="badge badge-off">Đã ẩn</span>}</td>
                    <td>
                      <div className="row-actions">
                        <button className="icon-btn" onClick={() => openEdit(c)} title="Sửa" aria-label={`Sửa ${c.name}`}><Pencil size={16} /></button>
                        <button className="icon-btn" onClick={() => toggleVisible(c)}
                          title={c.is_active ? 'Ẩn danh mục' : 'Hiện lại'} aria-label={`${c.is_active ? 'Ẩn' : 'Hiện lại'} ${c.name}`}>
                          {c.is_active ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                        <button className="icon-btn icon-btn-danger" onClick={() => removeCategory(c)} title="Xóa" aria-label={`Xóa ${c.name}`}><Trash2 size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>

      {editing && (
        <Modal title="Sửa danh mục" onClose={() => setEditing(null)} size="small">
          <form onSubmit={handleSave} noValidate>
            <Field label="Tên danh mục" error={editError}>
              <input className="input" value={editName} maxLength={100} autoFocus
                onChange={(e) => { setEditName(e.target.value); setEditError(''); }} />
            </Field>
            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setEditing(null)}>Hủy</button>
              <button className="btn btn-primary" disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu'}</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
