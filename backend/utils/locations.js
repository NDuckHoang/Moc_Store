// Danh mục đơn vị hành chính (34 tỉnh/thành, 3.321 phường/xã từ 01/07/2025).
// Dữ liệu đọc một lần từ data/vn-units.json khi server khởi động (nguồn: data/SOURCE.md).
const units = require('../data/vn-units.json');

// Map để tra cứu theo mã nhanh: provinces.get('01') => { code, name, wards: Map('00004' => 'Phường Ba Đình') }
const provinces = new Map(units.map((p) => [p.code, { code: p.code, name: p.name, wards: new Map(p.wards) }]));

function listProvinces() {
  return units.map((p) => ({ code: p.code, name: p.name }));
}

// Danh sách phường/xã của 1 tỉnh, hoặc null nếu mã tỉnh không tồn tại
function listWards(provinceCode) {
  const province = provinces.get(provinceCode);
  return province ? [...province.wards].map(([code, name]) => ({ code, name })) : null;
}

function getProvinceName(provinceCode) {
  return provinces.get(provinceCode)?.name || null;
}

// Tên phường/xã, chỉ khi phường/xã đó THUỘC đúng tỉnh đã chọn
function getWardName(provinceCode, wardCode) {
  return provinces.get(provinceCode)?.wards.get(wardCode) || null;
}

// "12 Nguyễn Trãi, Phường Thanh Xuân, Thành phố Hà Nội"
function formatAddress({ street, ward_code, province_code }) {
  return [street, getWardName(province_code, ward_code), getProvinceName(province_code)].filter(Boolean).join(', ');
}

module.exports = { listProvinces, listWards, getProvinceName, getWardName, formatAddress };
