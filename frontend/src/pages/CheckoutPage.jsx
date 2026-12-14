// Đặt hàng: chọn địa chỉ nhận hàng, xem lại sản phẩm, nhập mã giảm giá, ghi chú, xem tổng tiền, xác nhận.
// Front-end CHỈ gửi address_id, coupon_code, note; backend tự lấy giỏ, giá, tồn kho, tính phí ship và giảm giá.
// Các con số ở khung "Thanh toán" cũng lấy từ backend (POST /orders/preview), không tự tính ở trình duyệt.
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MapPin, Plus, TicketPercent, X } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import AddressFormModal from '../components/AddressFormModal';
import Loading from '../components/Loading';
import { formatMoney, productImage } from '../utils/format';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { refreshCart } = useCart();
  const toast = useToast();

  const [cart, setCart] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [addressId, setAddressId] = useState(null);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [problems, setProblems] = useState([]); // danh sách sản phẩm thiếu hàng do backend trả về
  const [placing, setPlacing] = useState(false);
  const [totals, setTotals] = useState(null);        // kết quả preview: tạm tính, phí ship, giảm giá, tổng
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(''); // mã đã áp dụng thành công
  const [couponError, setCouponError] = useState('');
  const [checkingCoupon, setCheckingCoupon] = useState(false);
  const [note, setNote] = useState('');

  async function loadAddresses() {
    const res = await api.get('/addresses');
    setAddresses(res.data.data);
    // Chọn sẵn địa chỉ mặc định (backend trả địa chỉ mặc định đứng đầu)
    setAddressId((current) => current ?? res.data.data[0]?.id ?? null);
  }

  useEffect(() => {
    api.get('/cart').then((res) => setCart(res.data.data)).catch((err) => toast.error(getErrorMessage(err)));
    loadAddresses();
  }, []);

  // Hỏi backend số tiền cho địa chỉ + mã hiện tại
  async function fetchTotals(couponCode) {
    const res = await api.post('/orders/preview', { address_id: addressId, coupon_code: couponCode });
    setTotals(res.data.data);
  }

  // Đổi địa chỉ => phí vận chuyển có thể đổi
  useEffect(() => {
    if (!addressId) return setTotals(null);
    fetchTotals(appliedCoupon).catch((err) => {
      if (err.response?.data?.errors?.coupon_code) {
        // Mã không còn dùng được (vd vừa hết lượt): bỏ mã, tính lại không có mã
        setAppliedCoupon('');
        setCouponError(err.response.data.errors.coupon_code);
      } else if (Array.isArray(err.response?.data?.errors)) {
        setProblems(err.response.data.errors);
      } else {
        toast.error(getErrorMessage(err));
      }
    });
  }, [addressId, appliedCoupon]);

  async function applyCoupon(e) {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) return setCouponError('Vui lòng nhập mã giảm giá');
    setCheckingCoupon(true);
    setCouponError('');
    try {
      await fetchTotals(code);
      setAppliedCoupon(code);
      setCouponInput('');
    } catch (err) {
      setCouponError(err.response?.data?.errors?.coupon_code || getErrorMessage(err));
    } finally {
      setCheckingCoupon(false);
    }
  }

  async function placeOrder() {
    setPlacing(true);
    setProblems([]);
    try {
      const res = await api.post('/orders', { address_id: addressId, coupon_code: appliedCoupon, note });
      await refreshCart();
      toast.success(`Đặt hàng thành công. Mã đơn ${res.data.data.code}`);
      navigate(`/orders/${res.data.data.id}`, { replace: true });
    } catch (err) {
      // 409 kèm danh sách: hiện rõ sản phẩm nào cần điều chỉnh
      if (Array.isArray(err.response?.data?.errors)) setProblems(err.response.data.errors);
      if (err.response?.data?.errors?.coupon_code) {
        setAppliedCoupon('');
        setCouponError(err.response.data.errors.coupon_code);
      }
      toast.error(getErrorMessage(err));
      setPlacing(false);
    }
  }

  if (!cart) return <Loading />;

  if (cart.items.length === 0) {
    return (
      <div className="container page">
        <div className="card">
          <div className="empty-state">
            <h3>Giỏ hàng đang trống</h3>
            <Link to="/products" className="btn btn-primary">Tiếp tục mua sắm</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container page">
      <nav className="breadcrumb"><Link to="/cart">Giỏ hàng</Link><span>/</span><span>Đặt hàng</span></nav>
      <h1 className="mb-20">Xác nhận đặt hàng</h1>

      {problems.length > 0 && (
        <div className="alert alert-error">
          <strong>Không thể đặt hàng vì một số sản phẩm cần điều chỉnh:</strong>
          <ul>
            {problems.map((p) => <li key={p.product_id}>{p.message}</li>)}
          </ul>
          <Link to="/cart" className="btn btn-secondary btn-sm">Quay lại giỏ hàng để điều chỉnh</Link>
        </div>
      )}

      <div className="two-column">
        <div className="stack">
          <section className="card">
            <div className="card-header">
              <h3><MapPin size={18} />Địa chỉ nhận hàng</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowAddressForm(true)}><Plus size={16} />Thêm địa chỉ</button>
            </div>
            {addresses.length === 0 ? (
              <p className="text-muted">Bạn chưa có địa chỉ giao hàng. Hãy thêm địa chỉ để tiếp tục.</p>
            ) : (
              <div className="address-options">
                {addresses.map((a) => (
                  <label key={a.id} className={`address-option ${addressId === a.id ? 'selected' : ''}`}>
                    <input type="radio" name="address" checked={addressId === a.id} onChange={() => setAddressId(a.id)} />
                    <div>
                      <div className="strong">
                        {a.recipient_name} · {a.phone}
                        {a.is_default === 1 && <span className="badge badge-neutral ml-6">Mặc định</span>}
                      </div>
                      <div className="text-muted">{a.address_line}</div>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </section>

          <section className="card card-flush">
            <div className="card-header"><h3>Sản phẩm ({cart.totalQuantity})</h3></div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr><th>Sản phẩm</th><th className="num">Đơn giá</th><th className="num">SL</th><th className="num">Thành tiền</th></tr>
                </thead>
                <tbody>
                  {cart.items.map((item) => (
                    <tr key={item.product_id}>
                      <td>
                        <div className="product-cell">
                          <img className="thumb" src={productImage(item.image_url)} alt="" />
                          <span>{item.name}</span>
                        </div>
                      </td>
                      <td className="num">{formatMoney(item.price)}</td>
                      <td className="num">{item.quantity}</td>
                      <td className="num strong">{formatMoney(item.line_total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card">
            <div className="card-header"><h3>Ghi chú cho đơn hàng</h3></div>
            <textarea
              className="input" rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)}
              placeholder="VD: Giao giờ hành chính, gọi trước khi giao (không bắt buộc)" aria-label="Ghi chú cho đơn hàng"
            />
            <div className="field-hint text-right">{note.length}/500</div>
          </section>
        </div>

        <aside className="card summary-card">
          <h3>Thanh toán</h3>
          {appliedCoupon ? (
            <div className="coupon-applied">
              <TicketPercent size={16} />
              <div>
                <strong>{appliedCoupon}</strong>
                {totals?.coupon?.description && <div className="text-muted text-small">{totals.coupon.description}</div>}
              </div>
              <button className="icon-btn" onClick={() => setAppliedCoupon('')} aria-label="Bỏ mã giảm giá" title="Bỏ mã"><X size={16} /></button>
            </div>
          ) : (
            <form className="coupon-form" onSubmit={applyCoupon} noValidate>
              <input
                className="input" placeholder="Mã giảm giá" value={couponInput} aria-label="Mã giảm giá"
                onChange={(e) => { setCouponInput(e.target.value); setCouponError(''); }}
              />
              <button className="btn btn-secondary" disabled={checkingCoupon || !addressId}>Áp dụng</button>
            </form>
          )}
          {couponError && <p className="field-error">{couponError}</p>}

          <div className="summary-row"><span>Tạm tính</span><span>{formatMoney(totals ? totals.subtotal : cart.subtotal)}</span></div>
          <div className="summary-row">
            <span>Phí vận chuyển</span>
            <span>{!totals ? '—' : totals.shipping_fee === 0 ? 'Miễn phí' : formatMoney(totals.shipping_fee)}</span>
          </div>
          {totals?.discount_amount > 0 && (
            <div className="summary-row text-accent"><span>Giảm giá</span><span>−{formatMoney(totals.discount_amount)}</span></div>
          )}
          <div className="summary-row text-muted"><span>Thanh toán</span><span>Khi nhận hàng</span></div>
          <div className="summary-row summary-total"><span>Tổng cộng</span><span>{totals ? formatMoney(totals.total_amount) : '—'}</span></div>
          {totals && totals.shipping_fee > 0 && (
            <p className="text-muted text-small">Miễn phí vận chuyển cho đơn từ {formatMoney(totals.free_shipping_from)}.</p>
          )}
          <button className="btn btn-primary btn-block btn-lg" onClick={placeOrder} disabled={!addressId || !totals || placing}>
            {placing ? 'Đang đặt hàng…' : 'Xác nhận đặt hàng'}
          </button>
          <p className="text-muted text-small">Giá và tồn kho sẽ được kiểm tra lại tại thời điểm đặt hàng.</p>
        </aside>
      </div>

      {showAddressForm && (
        <AddressFormModal
          address={null}
          onClose={() => setShowAddressForm(false)}
          onSaved={() => {
            setShowAddressForm(false);
            setAddressId(null);
            loadAddresses();
          }}
        />
      )}
    </div>
  );
}
