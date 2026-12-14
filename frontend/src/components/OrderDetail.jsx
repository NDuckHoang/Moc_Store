// Phần thân trang chi tiết đơn, dùng chung cho khách hàng và nhân viên.
// `actions`: các nút riêng của từng vai trò (khách: Hủy đơn; nhân viên: Chuyển trạng thái, Hủy đơn).
// showCustomer = true là trang nhân viên: hiện tên nhân viên xử lý; trang khách chỉ hiện "Cửa hàng".
import { Check } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { formatDateTime, formatMoney, productImage } from '../utils/format';

const STEPS = ['Chờ xác nhận', 'Đã xác nhận', 'Đang giao', 'Hoàn thành'];
const lowerFirst = (text) => text.charAt(0).toLowerCase() + text.slice(1); // 'Nhân viên Lê Văn Bình' -> 'nhân viên Lê Văn Bình'

export default function OrderDetail({ order, showCustomer = false, actions }) {
  const currentStep = STEPS.indexOf(order.status);
  const cancelled = order.history.find((h) => h.status === 'Đã hủy');
  const who = (h) => h.changed_by_role === 'staff'
    ? (showCustomer ? `Nhân viên ${h.changed_by_name}` : 'Cửa hàng')
    : (showCustomer ? `Khách ${h.changed_by_name}` : 'Bạn');

  return (
    <>
      {order.status === 'Đã hủy' ? (
        <div className="alert alert-muted">
          Đơn hàng đã bị hủy{cancelled && ` bởi ${lowerFirst(who(cancelled))}`}.
          {cancelled?.note && <> Lý do: <span className="strong">{cancelled.note}</span>.</>}
          {showCustomer && ' Số lượng sản phẩm đã được hoàn lại kho.'}
        </div>
      ) : (
        <ol className="order-steps">
          {STEPS.map((step, index) => (
            <li key={step} className={index <= currentStep ? 'done' : ''}>
              <span className="order-step-dot">{index <= currentStep && <Check size={12} strokeWidth={3} />}</span>
              {step}
            </li>
          ))}
        </ol>
      )}

      <div className="order-layout">
        <section className="card card-flush">
          <div className="card-header"><h3>Sản phẩm</h3></div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Sản phẩm</th>
                  <th className="num">Đơn giá lúc đặt</th>
                  <th className="num">SL</th>
                  <th className="num">Thành tiền</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr key={item.product_id}>
                    <td>
                      <div className="product-cell">
                        <img className="thumb" src={productImage(item.image_url)} alt="" />
                        <div>
                          <div>{item.name}</div>
                          <div className="text-muted text-small">
                            {item.code}
                            {!item.is_active && <span className="badge badge-off ml-6">Ngừng kinh doanh</span>}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="num">{formatMoney(item.unit_price)}</td>
                    <td className="num">{item.quantity}</td>
                    <td className="num strong">{formatMoney(item.line_total)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={3} className="num text-muted">Tạm tính</td>
                  <td className="num">{formatMoney(order.subtotal)}</td>
                </tr>
                <tr>
                  <td colSpan={3} className="num text-muted">Phí vận chuyển</td>
                  <td className="num">{order.shipping_fee === 0 ? 'Miễn phí' : formatMoney(order.shipping_fee)}</td>
                </tr>
                {order.discount_amount > 0 && (
                  <tr>
                    <td colSpan={3} className="num text-muted">Giảm giá ({order.coupon_code})</td>
                    <td className="num text-accent">−{formatMoney(order.discount_amount)}</td>
                  </tr>
                )}
                <tr>
                  <td colSpan={3} className="num">Tổng cộng</td>
                  <td className="num total-amount">{formatMoney(order.total_amount)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        <aside className="card">
          <h3 className="mb-12">Thông tin đơn hàng</h3>
          <dl className="info-list">
            <dt>Mã đơn</dt><dd className="strong">{order.code}</dd>
            <dt>Trạng thái</dt><dd><StatusBadge status={order.status} /></dd>
            <dt>Ngày đặt</dt><dd>{formatDateTime(order.created_at)}</dd>
            {order.completed_at && (<><dt>Hoàn thành</dt><dd>{formatDateTime(order.completed_at)}</dd></>)}
            {showCustomer && (<><dt>Khách hàng</dt><dd>{order.customer_name}<div className="text-muted text-small">{order.customer_email}</div></dd></>)}
          </dl>
          <h3 className="mb-12 mt-20">Giao đến</h3>
          <dl className="info-list">
            <dt>Người nhận</dt><dd>{order.recipient_name}</dd>
            <dt>Điện thoại</dt><dd>{order.phone}</dd>
            <dt>Địa chỉ</dt><dd>{order.address_line}</dd>
            {order.note && (<><dt>Ghi chú</dt><dd className="order-note">{order.note}</dd></>)}
          </dl>
          {actions && <div className="mt-20">{actions}</div>}

          <h3 className="mb-12 mt-20">Lịch sử đơn hàng</h3>
          <ol className="history-list">
            {order.history.map((h, index) => (
              <li key={index}>
                <div><StatusBadge status={h.status} /> <span className="text-muted text-small">{formatDateTime(h.created_at)}</span></div>
                <div className="text-small">{who(h)}</div>
                {h.note && <div className="text-small text-muted">Lý do: {h.note}</div>}
              </li>
            ))}
          </ol>
        </aside>
      </div>
    </>
  );
}
