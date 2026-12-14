// Nội dung các email gửi cho khách. Mỗi hàm trả về { subject, html }.
// Dữ liệu do người dùng nhập (tên, địa chỉ, ghi chú) luôn được escape để không chèn được HTML vào email.

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
const money = (n) => Number(n).toLocaleString('vi-VN') + ' ₫';
const frontendUrl = () => process.env.FRONTEND_URL || 'http://localhost:5173';

// Khung chung: tiêu đề, nội dung, chữ ký
function layout(title, body) {
  return `
  <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#18181b;font-size:14px;line-height:1.6">
    <h2 style="color:#1f5f45;margin:0 0 4px">Mộc</h2>
    <h3 style="margin:16px 0 8px">${title}</h3>
    ${body}
    <p style="margin-top:24px;color:#6b6b73;font-size:12px">Email gửi tự động từ cửa hàng Mộc, vui lòng không trả lời.</p>
  </div>`;
}
const button = (href, text) =>
  `<p><a href="${href}" style="display:inline-block;padding:10px 18px;background:#1f5f45;color:#fff;text-decoration:none;border-radius:6px">${text}</a></p>`;

// order: dòng bảng orders (kèm full_name); items: [{ name, quantity, unit_price }]
function orderPlacedEmail(order, items) {
  const rows = items.map((i) => `
    <tr>
      <td style="padding:6px 0">${escapeHtml(i.name)} × ${i.quantity}</td>
      <td style="padding:6px 0;text-align:right">${money(i.quantity * i.unit_price)}</td>
    </tr>`).join('');
  const line = (label, value) => `<tr><td style="padding:4px 0;color:#6b6b73">${label}</td><td style="text-align:right">${value}</td></tr>`;
  return {
    subject: `Mộc – Xác nhận đơn hàng ${order.code}`,
    html: layout(`Cảm ơn ${escapeHtml(order.full_name)} đã đặt hàng!`, `
      <p>Đơn hàng <b>${order.code}</b> đã được ghi nhận và đang <b>chờ xác nhận</b>.</p>
      <table style="width:100%;border-collapse:collapse;border-top:1px solid #e4e4e7;border-bottom:1px solid #e4e4e7">${rows}</table>
      <table style="width:100%;margin-top:8px">
        ${line('Tạm tính', money(order.subtotal))}
        ${line('Phí vận chuyển', order.shipping_fee ? money(order.shipping_fee) : 'Miễn phí')}
        ${order.discount_amount ? line(`Giảm giá (${escapeHtml(order.coupon_code)})`, '−' + money(order.discount_amount)) : ''}
        <tr><td style="padding-top:8px"><b>Tổng cộng</b></td><td style="text-align:right;padding-top:8px"><b>${money(order.total_amount)}</b></td></tr>
      </table>
      <p><b>Giao đến:</b> ${escapeHtml(order.recipient_name)} · ${escapeHtml(order.phone)}<br>${escapeHtml(order.address_line)}</p>
      ${order.note ? `<p><b>Ghi chú:</b> ${escapeHtml(order.note)}</p>` : ''}
      <p>Thanh toán khi nhận hàng.</p>
      ${button(`${frontendUrl()}/orders/${order.id}`, 'Xem đơn hàng')}`),
  };
}

const STATUS_MESSAGES = {
  'Đã xác nhận': 'Cửa hàng đã xác nhận đơn hàng và đang chuẩn bị hàng.',
  'Đang giao': 'Đơn hàng đã được giao cho đơn vị vận chuyển và đang trên đường đến bạn.',
  'Hoàn thành': 'Đơn hàng đã giao thành công. Cảm ơn bạn đã mua sắm tại Mộc! Bạn có thể đánh giá sản phẩm trong trang đơn hàng.',
  'Đã hủy': 'Đơn hàng đã được hủy.',
};

function orderStatusEmail(order, note) {
  return {
    subject: `Mộc – Đơn hàng ${order.code}: ${order.status}`,
    html: layout(`Đơn hàng ${order.code} đã chuyển sang "${order.status}"`, `
      <p>Chào ${escapeHtml(order.full_name)},</p>
      <p>${STATUS_MESSAGES[order.status] || ''}</p>
      ${note ? `<p><b>Lý do:</b> ${escapeHtml(note)}</p>` : ''}
      ${button(`${frontendUrl()}/orders/${order.id}`, 'Xem đơn hàng')}`),
  };
}

function passwordResetEmail(fullName, token, minutes) {
  return {
    subject: 'Mộc – Đặt lại mật khẩu',
    html: layout('Đặt lại mật khẩu', `
      <p>Chào ${escapeHtml(fullName)},</p>
      <p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn. Bấm nút dưới đây để đặt mật khẩu mới.
         Link chỉ dùng được <b>1 lần</b> và hết hạn sau <b>${minutes} phút</b>.</p>
      ${button(`${frontendUrl()}/reset-password?token=${token}`, 'Đặt lại mật khẩu')}
      <p style="color:#6b6b73">Nếu bạn không yêu cầu, hãy bỏ qua email này, mật khẩu hiện tại vẫn giữ nguyên.</p>`),
  };
}

function passwordChangedEmail(fullName) {
  return {
    subject: 'Mộc – Mật khẩu của bạn vừa được thay đổi',
    html: layout('Mật khẩu đã được thay đổi', `
      <p>Chào ${escapeHtml(fullName)},</p>
      <p>Mật khẩu tài khoản Mộc của bạn vừa được thay đổi. Mọi thiết bị đang đăng nhập bằng mật khẩu cũ đã bị đăng xuất.</p>
      <p>Nếu không phải bạn thực hiện, hãy dùng chức năng <b>Quên mật khẩu</b> để lấy lại tài khoản ngay.</p>`),
  };
}

module.exports = { orderPlacedEmail, orderStatusEmail, passwordResetEmail, passwordChangedEmail };
