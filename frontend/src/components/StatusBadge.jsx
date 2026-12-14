// Nhãn trạng thái đơn hàng, mỗi trạng thái một màu nhạt riêng.
const STATUS_CLASS = {
  'Chờ xác nhận': 'badge-pending',
  'Đã xác nhận': 'badge-confirmed',
  'Đang giao': 'badge-shipping',
  'Hoàn thành': 'badge-done',
  'Đã hủy': 'badge-cancelled',
};

export const ORDER_STATUSES = Object.keys(STATUS_CLASS);

export default function StatusBadge({ status }) {
  return <span className={`badge ${STATUS_CLASS[status] || ''}`}>{status}</span>;
}
