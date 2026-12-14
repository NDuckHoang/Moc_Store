// Kiểm tra dữ liệu form phía front-end để báo lỗi ngay, không cần chờ server.
// Server vẫn kiểm tra lại tất cả vì dữ liệu từ trình duyệt có thể bị sửa.
// Mỗi hàm trả về object lỗi { tênÔ: 'thông báo' }; object rỗng = hợp lệ.

const PHONE_REGEX = /^0\d{9}$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateProfile({ full_name, phone }) {
  const errors = {};
  if (!full_name.trim()) errors.full_name = 'Vui lòng nhập họ tên';
  if (!PHONE_REGEX.test(phone.trim())) errors.phone = 'Số điện thoại phải gồm 10 chữ số, bắt đầu bằng 0';
  return errors;
}

export function validateRegister(form) {
  const errors = validateProfile(form);
  if (!EMAIL_REGEX.test(form.email.trim())) errors.email = 'Email không hợp lệ';
  if (form.password.length < 6) errors.password = 'Mật khẩu tối thiểu 6 ký tự';
  if (form.confirmPassword !== form.password) errors.confirmPassword = 'Mật khẩu nhập lại không khớp';
  return errors;
}

export function validateAddress({ recipient_name, phone, province_code, ward_code, street }) {
  const errors = {};
  if (!recipient_name.trim()) errors.recipient_name = 'Vui lòng nhập tên người nhận';
  if (!PHONE_REGEX.test(phone.trim())) errors.phone = 'Số điện thoại phải gồm 10 chữ số, bắt đầu bằng 0';
  if (!province_code) errors.province_code = 'Vui lòng chọn tỉnh/thành phố';
  if (!ward_code) errors.ward_code = 'Vui lòng chọn phường/xã';
  if (!street.trim()) errors.street = 'Vui lòng nhập số nhà, tên đường';
  return errors;
}

export function validateProduct({ code, name, category_id, price }) {
  const errors = {};
  if (!/^[A-Za-z0-9-]{2,20}$/.test(code.trim())) errors.code = 'Mã gồm 2–20 ký tự chữ, số hoặc dấu gạch ngang';
  if (!name.trim()) errors.name = 'Vui lòng nhập tên sản phẩm';
  if (!category_id) errors.category_id = 'Vui lòng chọn danh mục';
  if (!Number.isInteger(Number(price)) || Number(price) <= 0) errors.price = 'Đơn giá phải là số nguyên dương';
  return errors;
}
