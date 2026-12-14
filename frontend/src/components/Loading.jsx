// Trạng thái đang tải dữ liệu.
export default function Loading({ text = 'Đang tải…' }) {
  return (
    <div className="loading">
      <span className="spinner" aria-hidden="true" />
      {text}
    </div>
  );
}
