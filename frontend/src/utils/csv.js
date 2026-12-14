// Xuất dữ liệu đang hiển thị ra file CSV (mở được bằng Excel). Dữ liệu lấy từ API, không phải dữ liệu giả.
// columns: [{ label: 'Mã đơn', value: (row) => row.code }, ...]
export function downloadCsv(filename, columns, rows) {
  // Bọc mọi ô trong dấu nháy kép và nhân đôi nháy kép bên trong, để dấu phẩy/xuống dòng trong dữ liệu không làm vỡ cột
  const cell = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
  const lines = [
    columns.map((c) => cell(c.label)).join(','),
    ...rows.map((row) => columns.map((c) => cell(c.value(row))).join(',')),
  ];
  // \uFEFF (BOM) để Excel đọc đúng tiếng Việt UTF-8
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000); // thu hồi ngay có thể làm trình duyệt hủy tải
}
