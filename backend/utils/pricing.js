// Quy tắc tính tiền đơn hàng: phí vận chuyển và mã giảm giá.
// Chỉ backend dùng các hàm này, frontend chỉ hiển thị kết quả (không tự tính để gửi lên).
const { httpError } = require('./helpers');

// ---------- Phí vận chuyển ----------
// Cửa hàng đặt tại Hà Nội. Phí theo vùng của tỉnh/thành nhận hàng; tạm tính từ FREE_SHIPPING_FROM thì miễn phí.
const FREE_SHIPPING_FROM = 500000;
const SHIPPING_FEES = { local: 20000, north: 30000, central: 35000, south: 40000 };
const REGION_BY_PROVINCE = {
  '01': 'local',
  // Miền Bắc
  '04': 'north', '08': 'north', '11': 'north', '12': 'north', '14': 'north', '15': 'north', '19': 'north',
  '20': 'north', '22': 'north', '24': 'north', '25': 'north', '31': 'north', '33': 'north', '37': 'north',
  // Miền Trung & Tây Nguyên
  '38': 'central', '40': 'central', '42': 'central', '44': 'central', '46': 'central', '48': 'central',
  '51': 'central', '52': 'central', '56': 'central', '66': 'central', '68': 'central',
  // Miền Nam
  '75': 'south', '79': 'south', '80': 'south', '82': 'south', '86': 'south', '91': 'south', '92': 'south', '96': 'south',
};

function calcShippingFee(provinceCode, subtotal) {
  if (subtotal >= FREE_SHIPPING_FROM) return 0;
  return SHIPPING_FEES[REGION_BY_PROVINCE[provinceCode]] ?? SHIPPING_FEES.south;
}

// ---------- Mã giảm giá ----------
// Lấy mã theo code. So sánh thời gian làm ngay trong SQL bằng NOW() để không lệch múi giờ giữa MySQL và Node.
const SELECT_COUPON_BY_CODE = `
  SELECT *, (starts_at IS NOT NULL AND starts_at > NOW()) AS not_started,
            (expires_at IS NOT NULL AND expires_at < NOW()) AS expired
  FROM coupons WHERE code = ?`;

// Kiểm tra mã (dòng lấy bằng SELECT_COUPON_BY_CODE) với tạm tính hiện tại. Hợp lệ thì trả số tiền được giảm,
// không hợp lệ thì ném lỗi 400 kèm errors.coupon_code để giao diện hiện ngay dưới ô nhập mã.
function calcDiscount(coupon, subtotal) {
  const fail = (message) => { throw httpError(400, message, { coupon_code: message }); };
  if (!coupon || !coupon.is_active) fail('Mã giảm giá không tồn tại hoặc đã ngừng áp dụng');
  if (coupon.not_started) fail('Mã giảm giá chưa đến thời gian áp dụng');
  if (coupon.expired) fail('Mã giảm giá đã hết hạn');
  if (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) fail('Mã giảm giá đã hết lượt sử dụng');
  if (subtotal < coupon.min_order_value) {
    fail(`Mã ${coupon.code} chỉ áp dụng cho đơn từ ${coupon.min_order_value.toLocaleString('vi-VN')} ₫`);
  }

  let discount = coupon.discount_type === 'percent'
    ? Math.floor((subtotal * coupon.discount_value) / 100)
    : coupon.discount_value;
  if (coupon.max_discount !== null) discount = Math.min(discount, coupon.max_discount);
  return Math.min(discount, subtotal); // không giảm quá tiền hàng
}

module.exports = { FREE_SHIPPING_FROM, calcShippingFee, SELECT_COUPON_BY_CODE, calcDiscount };
