// Các hàm định dạng hiển thị dùng chung.

// 120000 -> "120.000 ₫"
export function formatMoney(value) {
  return Number(value || 0).toLocaleString('vi-VN') + ' ₫';
}

// Rút gọn tiền cho trục biểu đồ: 1500000 -> "1,5 tr"
export function formatShortMoney(value) {
  if (value >= 1e6) return (value / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' tr';
  if (value >= 1e3) return Math.round(value / 1e3) + 'k';
  return String(value);
}

// Backend trả 'YYYY-MM-DD' hoặc 'YYYY-MM-DD HH:mm:ss' -> 'dd/mm/yyyy'
export function formatDate(value) {
  if (!value) return '';
  const [year, month, day] = value.slice(0, 10).split('-');
  return `${day}/${month}/${year}`;
}

// -> 'dd/mm/yyyy HH:mm'
export function formatDateTime(value) {
  if (!value) return '';
  return `${formatDate(value)} ${value.slice(11, 16)}`;
}

// Ngày theo giờ máy dạng 'YYYY-MM-DD' (dùng cho ô input type="date")
export function toInputDate(date = new Date()) {
  return date.toLocaleDateString('sv-SE');
}

// Sản phẩm chưa có ảnh thì dùng ảnh thay thế
export function productImage(url) {
  return url || '/placeholder.svg';
}
