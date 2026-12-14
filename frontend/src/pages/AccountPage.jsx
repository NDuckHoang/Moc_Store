// Tài khoản: sửa họ tên, số điện thoại và quản lý sổ địa chỉ (thêm, sửa, xóa, đặt mặc định).
import { useEffect, useState } from 'react';
import { MapPin, Plus, Pencil, Trash2 } from 'lucide-react';
import api, { getErrorMessage, getFieldErrors } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import { validateProfile } from '../utils/validators';
import Field from '../components/Field';
import AddressFormModal from '../components/AddressFormModal';
import EmptyState from '../components/EmptyState';
import ChangePasswordForm from '../components/ChangePasswordForm';

export default function AccountPage() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();

  const [profile, setProfile] = useState({ full_name: user.full_name, phone: user.phone || '' });
  const [profileErrors, setProfileErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);

  const [addresses, setAddresses] = useState([]);
  // editing = undefined (đóng hộp thoại), null (thêm mới) hoặc 1 địa chỉ (đang sửa)
  const [editing, setEditing] = useState(undefined);

  async function loadAddresses() {
    const res = await api.get('/addresses');
    setAddresses(res.data.data);
  }

  useEffect(() => {
    loadAddresses();
  }, []);

  function handleProfileChange(e) {
    setProfile({ ...profile, [e.target.name]: e.target.value });
    setProfileErrors({ ...profileErrors, [e.target.name]: undefined });
  }

  async function saveProfile(e) {
    e.preventDefault();
    const errors = validateProfile(profile);
    if (Object.keys(errors).length > 0) return setProfileErrors(errors);
    setSavingProfile(true);
    try {
      const res = await api.put('/auth/me', profile);
      setUser(res.data.data); // header hiện tên mới ngay
      toast.success('Đã lưu thông tin cá nhân');
    } catch (err) {
      setProfileErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  }

  async function setDefault(address) {
    try {
      await api.patch(`/addresses/${address.id}/default`);
      toast.success('Đã đặt làm địa chỉ mặc định');
      loadAddresses();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function removeAddress(address) {
    const ok = await confirm({
      title: 'Xóa địa chỉ này?',
      message: `${address.recipient_name} · ${address.address_line}. Các đơn đã đặt không bị ảnh hưởng.`,
      confirmText: 'Xóa địa chỉ',
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/addresses/${address.id}`);
      toast.success('Đã xóa địa chỉ');
      loadAddresses();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <div className="container page">
      <h1 className="mb-20">Tài khoản</h1>
      <div className="account-layout">
        <div className="account-side">
          <section className="card">
            <h3 className="mb-16">Thông tin cá nhân</h3>
            <form onSubmit={saveProfile} noValidate>
              <Field label="Email" hint="Email dùng để đăng nhập, không thể thay đổi">
                <input className="input" value={user.email} disabled />
              </Field>
              <Field label="Họ tên" error={profileErrors.full_name}>
                <input className="input" name="full_name" value={profile.full_name} onChange={handleProfileChange} maxLength={100} />
              </Field>
              <Field label="Số điện thoại" error={profileErrors.phone}>
                <input className="input" name="phone" value={profile.phone} onChange={handleProfileChange} inputMode="tel" />
              </Field>
              <button className="btn btn-primary" disabled={savingProfile}>{savingProfile ? 'Đang lưu…' : 'Lưu thay đổi'}</button>
            </form>
          </section>

          <section className="card">
            <h3 className="mb-16">Đổi mật khẩu</h3>
            <ChangePasswordForm />
          </section>
        </div>

        <section className="card">
          <div className="card-header">
            <h3>Sổ địa chỉ</h3>
            <button className="btn btn-secondary btn-sm" onClick={() => setEditing(null)}><Plus size={16} />Thêm địa chỉ</button>
          </div>
          {addresses.length === 0 ? (
            <EmptyState icon={MapPin} title="Chưa có địa chỉ nào" description="Thêm địa chỉ để có thể đặt hàng." />
          ) : (
            <ul className="address-list">
              {addresses.map((a) => (
                <li key={a.id} className="address-item">
                  <div>
                    <div className="strong">
                      {a.recipient_name} · {a.phone}
                      {a.is_default === 1 && <span className="badge badge-neutral ml-6">Mặc định</span>}
                    </div>
                    <div className="text-muted">{a.address_line}</div>
                    {a.is_default !== 1 && (
                      <button className="link-btn text-small" onClick={() => setDefault(a)}>Đặt làm mặc định</button>
                    )}
                  </div>
                  <div className="row-actions">
                    <button className="icon-btn" onClick={() => setEditing(a)} title="Sửa" aria-label="Sửa địa chỉ"><Pencil size={16} /></button>
                    <button className="icon-btn icon-btn-danger" onClick={() => removeAddress(a)} title="Xóa" aria-label="Xóa địa chỉ"><Trash2 size={16} /></button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {editing !== undefined && (
        <AddressFormModal
          address={editing}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined);
            loadAddresses();
          }}
        />
      )}
    </div>
  );
}
