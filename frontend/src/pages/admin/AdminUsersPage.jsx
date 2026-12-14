// Tài khoản: xem khách hàng (số đơn, tổng chi), tạo tài khoản nhân viên, khóa / mở khóa tài khoản.
// Khóa tài khoản: backend từ chối đăng nhập và mọi request của tài khoản đó ngay lập tức.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Plus, Users, Download } from 'lucide-react';
import api, { getErrorMessage, getFieldErrors } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import { validateRegister } from '../../utils/validators';
import { downloadCsv } from '../../utils/csv';
import { formatDate, formatMoney } from '../../utils/format';
import Modal from '../../components/Modal';
import Field from '../../components/Field';
import Loading from '../../components/Loading';
import EmptyState from '../../components/EmptyState';

const TABS = [
  { role: 'customer', label: 'Khách hàng' },
  { role: 'staff', label: 'Nhân viên' },
];
const EMPTY_STAFF = { full_name: '', phone: '', email: '', password: '', confirmPassword: '' };

export default function AdminUsersPage() {
  const { user: me } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const [role, setRole] = useState('customer');
  const [keyword, setKeyword] = useState('');
  const [query, setQuery] = useState(''); // từ khóa đã bấm tìm
  const [users, setUsers] = useState(null);

  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(EMPTY_STAFF);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  async function loadUsers() {
    const res = await api.get('/users', { params: { role, q: query || undefined } });
    setUsers(res.data.data);
  }

  useEffect(() => {
    setUsers(null);
    loadUsers();
  }, [role, query]);

  function changeTab(next) {
    setRole(next);
    setKeyword('');
    setQuery('');
  }

  async function toggleLock(u) {
    if (u.is_active) {
      const ok = await confirm({
        title: `Khóa tài khoản ${u.full_name}?`,
        message: 'Tài khoản sẽ bị đăng xuất ngay và không đăng nhập được nữa. Đơn hàng cũ vẫn giữ nguyên. Có thể mở khóa lại bất cứ lúc nào.',
        confirmText: 'Khóa tài khoản',
        danger: true,
      });
      if (!ok) return;
    }
    try {
      await api.patch(`/users/${u.id}/status`, { is_active: !u.is_active });
      toast.success(u.is_active ? `Đã khóa tài khoản ${u.email}` : `Đã mở khóa tài khoản ${u.email}`);
      loadUsers();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: undefined });
  }

  async function createStaff(e) {
    e.preventDefault();
    const clientErrors = validateRegister(form); // cùng quy tắc với form đăng ký
    if (Object.keys(clientErrors).length > 0) return setErrors(clientErrors);
    setSaving(true);
    try {
      const { confirmPassword, ...body } = form;
      await api.post('/users', body);
      toast.success(`Đã tạo tài khoản nhân viên ${form.email}`);
      setCreating(false);
      setForm(EMPTY_STAFF);
      loadUsers();
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  function exportCsv() {
    downloadCsv(`khach-hang-${new Date().toLocaleDateString('sv-SE')}.csv`, [
      { label: 'Họ tên', value: (u) => u.full_name },
      { label: 'Email', value: (u) => u.email },
      { label: 'Số điện thoại', value: (u) => u.phone },
      { label: 'Ngày đăng ký', value: (u) => u.created_at },
      { label: 'Số đơn', value: (u) => u.order_count },
      { label: 'Tổng chi (đơn hoàn thành)', value: (u) => u.total_spent },
      { label: 'Trạng thái', value: (u) => (u.is_active ? 'Hoạt động' : 'Đã khóa') },
    ], users);
  }

  const isCustomer = role === 'customer';

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Tài khoản</h1>
          <p className="text-muted">{users ? `${users.length} ${isCustomer ? 'khách hàng' : 'nhân viên'}` : ' '}</p>
        </div>
        {isCustomer ? (
          <button className="btn btn-secondary" onClick={exportCsv} disabled={!users || users.length === 0}><Download size={16} />Xuất CSV</button>
        ) : (
          <button className="btn btn-primary" onClick={() => { setForm(EMPTY_STAFF); setErrors({}); setCreating(true); }}><Plus size={16} />Thêm nhân viên</button>
        )}
      </div>

      <div className="chip-row mb-16" role="tablist">
        {TABS.map((t) => (
          <button key={t.role} role="tab" aria-selected={role === t.role} className={`chip ${role === t.role ? 'active' : ''}`} onClick={() => changeTab(t.role)}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="toolbar">
        <form className="search-input" onSubmit={(e) => { e.preventDefault(); setQuery(keyword.trim()); }}>
          <Search size={16} />
          <input className="input" placeholder="Tìm theo tên, email hoặc số điện thoại" value={keyword} onChange={(e) => setKeyword(e.target.value)} />
        </form>
        {query && <button className="btn btn-ghost" onClick={() => { setKeyword(''); setQuery(''); }}>Xóa tìm kiếm</button>}
      </div>

      <section className="card card-flush">
        {!users ? (
          <Loading />
        ) : users.length === 0 ? (
          <EmptyState icon={Users} title="Không có tài khoản nào" />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{isCustomer ? 'Khách hàng' : 'Nhân viên'}</th>
                  <th>Số điện thoại</th>
                  <th>Ngày tạo</th>
                  {isCustomer && <><th className="num">Số đơn</th><th className="num">Tổng chi</th></>}
                  <th>Trạng thái</th>
                  <th className="num">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className={u.is_active ? '' : 'row-muted'}>
                    <td>
                      <div className="strong">{u.full_name}</div>
                      <div className="text-muted text-small">{u.email}</div>
                    </td>
                    <td>{u.phone}</td>
                    <td>{formatDate(u.created_at)}</td>
                    {isCustomer && (
                      <>
                        <td className="num">
                          {u.order_count > 0 ? <Link to={`/admin/orders?user_id=${u.id}`} className="link">{u.order_count} đơn</Link> : 0}
                        </td>
                        <td className="num strong" title="Chỉ tính đơn hoàn thành">{formatMoney(u.total_spent)}</td>
                      </>
                    )}
                    <td>{u.is_active ? <span className="badge badge-done">Hoạt động</span> : <span className="badge badge-off">Đã khóa</span>}</td>
                    <td className="num">
                      {u.id === me.id ? (
                        <span className="text-muted text-small">Tài khoản của bạn</span>
                      ) : (
                        <button className={`btn btn-sm ${u.is_active ? 'btn-ghost btn-danger-text' : 'btn-secondary'}`} onClick={() => toggleLock(u)}>
                          {u.is_active ? 'Khóa' : 'Mở khóa'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {creating && (
        <Modal title="Thêm nhân viên" onClose={() => setCreating(false)}>
          <form onSubmit={createStaff} noValidate>
            <p className="text-muted mb-12">Tài khoản mới có đầy đủ quyền nhân viên: quản lý sản phẩm, kho, đơn hàng và tài khoản.</p>
            <div className="form-grid">
              <Field label="Họ tên" error={errors.full_name}>
                <input className="input" name="full_name" value={form.full_name} onChange={handleChange} maxLength={100} autoFocus />
              </Field>
              <Field label="Số điện thoại" error={errors.phone}>
                <input className="input" name="phone" value={form.phone} onChange={handleChange} inputMode="tel" />
              </Field>
            </div>
            <Field label="Email đăng nhập" error={errors.email}>
              <input className="input" type="email" name="email" value={form.email} onChange={handleChange} autoComplete="off" />
            </Field>
            <div className="form-grid">
              <Field label="Mật khẩu" error={errors.password} hint="Tối thiểu 6 ký tự">
                <input className="input" type="password" name="password" value={form.password} onChange={handleChange} autoComplete="new-password" />
              </Field>
              <Field label="Nhập lại mật khẩu" error={errors.confirmPassword}>
                <input className="input" type="password" name="confirmPassword" value={form.confirmPassword} onChange={handleChange} autoComplete="new-password" />
              </Field>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setCreating(false)}>Hủy</button>
              <button className="btn btn-primary" disabled={saving}>{saving ? 'Đang tạo…' : 'Tạo tài khoản'}</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
