-- =====================================================================
-- Dữ liệu mẫu. Chạy SAU schema.sql:
--   mysql -u root -p --default-character-set=utf8mb4 < database/seed.sql
-- Mọi ngày tháng tính lùi từ NOW() để trang thống kê luôn có dữ liệu trong 30 ngày gần nhất.
-- Mật khẩu của TẤT CẢ tài khoản: 123456 (chuỗi dưới đây là bản băm bcrypt của "123456").
-- =====================================================================

SET NAMES utf8mb4;
USE shop_db;

-- ---------- Tài khoản: 1 nhân viên + 3 khách hàng ----------
INSERT INTO users (id, email, password_hash, full_name, phone, role) VALUES
(1, 'nhanvien@moc.vn',        '$2b$10$34hO0SdW5WfxVHvsr19JkehOXYjw9CJMYyGc3NpaoPKfVqVCup3me', 'Lê Văn Bình',    '0901234567', 'staff'),
(2, 'an.nguyen@example.com',  '$2b$10$34hO0SdW5WfxVHvsr19JkehOXYjw9CJMYyGc3NpaoPKfVqVCup3me', 'Nguyễn Minh An', '0912345678', 'customer'),
(3, 'ha.tran@example.com',    '$2b$10$34hO0SdW5WfxVHvsr19JkehOXYjw9CJMYyGc3NpaoPKfVqVCup3me', 'Trần Thu Hà',    '0987654321', 'customer'),
(4, 'minh.le@example.com',    '$2b$10$34hO0SdW5WfxVHvsr19JkehOXYjw9CJMYyGc3NpaoPKfVqVCup3me', 'Lê Hoàng Minh',  '0978123456', 'customer');

-- Địa chỉ theo đơn vị hành chính mới (mã trong backend/data/vn-units.json)
INSERT INTO addresses (id, user_id, recipient_name, phone, province_code, ward_code, street, is_default) VALUES
(1, 2, 'Nguyễn Minh An', '0912345678', '01', '00367', '12 Nguyễn Trãi',  1),  -- Phường Thanh Xuân, Hà Nội
(2, 2, 'Nguyễn Thị Lan', '0934567890', '01', '00070', '45 Lê Lợi',       0),  -- Phường Hoàn Kiếm, Hà Nội
(3, 3, 'Trần Thu Hà',    '0987654321', '79', '27139', '88 Võ Văn Tần',   1),  -- Phường Xuân Hoà, TP. Hồ Chí Minh
(4, 4, 'Lê Hoàng Minh',  '0978123456', '48', '20242', '20 Trần Phú',     1);  -- Phường Hải Châu, Đà Nẵng

-- ---------- Mã giảm giá ----------
-- used_count để 0, cuối file tính lại = số đơn chưa hủy dùng mã.
INSERT INTO coupons (id, code, description, discount_type, discount_value, max_discount, min_order_value, usage_limit, starts_at, expires_at, is_active) VALUES
(1, 'CHAOMUNG', 'Giảm 20.000 ₫ cho đơn từ 200.000 ₫',              'fixed',   20000, NULL,  200000, 100,  NOW() - INTERVAL 30 DAY, NOW() + INTERVAL 60 DAY, 1),
(2, 'GIAM10',   'Giảm 10% tối đa 50.000 ₫ cho đơn từ 300.000 ₫',   'percent', 10,    50000, 300000, NULL, NULL,                    NULL,                    1),
(3, 'VIP50',    'Giảm 50.000 ₫ cho đơn từ 500.000 ₫ (chỉ 1 lượt)', 'fixed',   50000, NULL,  500000, 1,    NULL,                    NULL,                    1),
(4, 'HE2026',   'Khuyến mãi hè: giảm 15% (đã hết hạn)',            'percent', 15,    100000, 0,     NULL, NOW() - INTERVAL 120 DAY, NOW() - INTERVAL 30 DAY, 1),
(5, 'TAMNGUNG', 'Mã đang tạm ngưng',                                'fixed',   30000, NULL,  0,      NULL, NULL,                    NULL,                    0);

-- ---------- Danh mục & sản phẩm (68 sản phẩm: 18 dưới đây + 50 bổ sung sau phần phiếu nhập) ----------
-- Ảnh sản phẩm là ảnh chụp thật giấy phép CC0, nguồn ghi trong backend/uploads/CREDITS.md
INSERT INTO categories (id, name) VALUES
(1, 'Áo'), (2, 'Quần'), (3, 'Túi & phụ kiện'), (4, 'Đồ gia dụng'), (5, 'Văn phòng phẩm');
-- Danh mục chưa có sản phẩm, đang ẩn: để demo hiện lại / xóa danh mục
INSERT INTO categories (id, name, is_active) VALUES (6, 'Giày dép', 0);

-- stock để 0, cuối file tính lại = tổng nhập - tổng đã bán (không tính đơn đã hủy).
-- AO-004 và GD-004 ngừng kinh doanh; AO-004 vẫn nằm trong đơn DH000001.
INSERT INTO products (id, code, name, category_id, image_url, price, description, is_active, created_at) VALUES
(1,  'AO-001', 'Áo thun cotton trắng',   1, '/uploads/AO-001.jpg', 149000, 'Vải cotton 100%, dày vừa, cổ tròn. Form suông, mặc hằng ngày.', 1, NOW() - INTERVAL 40 DAY),
(2,  'AO-002', 'Áo thun cotton đen',     1, '/uploads/AO-002.jpg', 149000, 'Vải cotton 100%, dày vừa, cổ tròn. Form suông, mặc hằng ngày.', 1, NOW() - INTERVAL 40 DAY),
(3,  'AO-003', 'Áo sơ mi linen be',      1, '/uploads/AO-003.jpg', 390000, 'Vải linen thoáng mát, tay dài, có thể xắn tay.', 1, NOW() - INTERVAL 39 DAY),
(4,  'AO-004', 'Áo len cổ tròn xám',     1, '/uploads/AO-004.jpg', 450000, 'Len pha cotton, mặc mùa thu đông.', 0, NOW() - INTERVAL 39 DAY),
(5,  'QU-001', 'Quần chino kaki',        2, '/uploads/QU-001.jpg', 420000, 'Kaki co giãn nhẹ, ống đứng, cạp có đỉa.', 1, NOW() - INTERVAL 38 DAY),
(6,  'QU-002', 'Quần jean ống đứng',     2, '/uploads/QU-002.jpg', 490000, 'Denim 12oz, màu xanh đậm, không rách.', 1, NOW() - INTERVAL 38 DAY),
(7,  'QU-003', 'Quần short vải',         2, '/uploads/QU-003.jpg', 250000, 'Vải cotton twill, dài trên gối.', 1, NOW() - INTERVAL 37 DAY),
(8,  'TU-001', 'Túi tote canvas',        3, '/uploads/TU-001.jpg', 129000, 'Canvas dày, quai dài đeo vai, có túi nhỏ bên trong.', 1, NOW() - INTERVAL 37 DAY),
(9,  'TU-002', 'Mũ lưỡi trai trơn',      3, '/uploads/TU-002.jpg', 159000, 'Vải cotton, khóa điều chỉnh phía sau.', 1, NOW() - INTERVAL 36 DAY),
(10, 'TU-003', 'Tất cổ cao (3 đôi)',     3, '/uploads/TU-003.jpg',  89000, 'Cotton pha, cổ cao, bộ 3 đôi cùng màu.', 1, NOW() - INTERVAL 36 DAY),
(11, 'TU-004', 'Ví da gấp đôi',          3, '/uploads/TU-004.jpg', 320000, 'Da bò thật, 6 ngăn thẻ, 1 ngăn tiền.', 1, NOW() - INTERVAL 35 DAY),
(12, 'GD-001', 'Cốc sứ trắng 350ml',     4, '/uploads/GD-001.jpg',  79000, 'Sứ trắng trơn, dùng được trong lò vi sóng.', 1, NOW() - INTERVAL 35 DAY),
(13, 'GD-002', 'Khăn tắm cotton',        4, '/uploads/GD-002.jpg', 199000, 'Kích thước 70 x 140 cm, thấm hút tốt.', 1, NOW() - INTERVAL 34 DAY),
(14, 'GD-003', 'Bình nước thủy tinh 1L', 4, '/uploads/GD-003.jpg', 169000, 'Thủy tinh chịu nhiệt, nắp gỗ.', 1, NOW() - INTERVAL 34 DAY),
(15, 'GD-004', 'Đĩa sứ tròn 25cm',       4, '/uploads/GD-004.jpg',  65000, 'Sứ trắng, viền mỏng.', 0, NOW() - INTERVAL 33 DAY),
(16, 'VP-001', 'Sổ tay giấy kraft A5',   5, '/uploads/VP-001.jpg',  59000, '96 trang kẻ ngang, bìa kraft.', 1, NOW() - INTERVAL 33 DAY),
(17, 'VP-002', 'Bút gel đen (hộp 10)',   5, '/uploads/VP-002.jpg',  45000, 'Ngòi 0.5 mm, mực ra đều.', 1, NOW() - INTERVAL 32 DAY),
(18, 'VP-003', 'Cốc cắm bút',            5, '/uploads/VP-003.jpg', 120000, 'Gốm men mờ, đựng bút và thước gọn gàng trên bàn làm việc.', 1, NOW() - INTERVAL 32 DAY);

-- ---------- Phiếu nhập kho (nhân viên id 1) ----------
INSERT INTO stock_imports (id, code, product_id, quantity, import_date, staff_id) VALUES
(1,  'PN000001', 1,  30, CURDATE() - INTERVAL 30 DAY, 1),
(2,  'PN000002', 2,  25, CURDATE() - INTERVAL 30 DAY, 1),
(3,  'PN000003', 3,  12, CURDATE() - INTERVAL 30 DAY, 1),
(4,  'PN000004', 4,  10, CURDATE() - INTERVAL 30 DAY, 1),
(5,  'PN000005', 5,  15, CURDATE() - INTERVAL 29 DAY, 1),
(6,  'PN000006', 6,  15, CURDATE() - INTERVAL 29 DAY, 1),
(7,  'PN000007', 7,   3, CURDATE() - INTERVAL 29 DAY, 1),
(8,  'PN000008', 8,  40, CURDATE() - INTERVAL 28 DAY, 1),
(9,  'PN000009', 9,  20, CURDATE() - INTERVAL 28 DAY, 1),
(10, 'PN000010', 10, 30, CURDATE() - INTERVAL 28 DAY, 1),
(11, 'PN000011', 11, 10, CURDATE() - INTERVAL 27 DAY, 1),
(12, 'PN000012', 12, 50, CURDATE() - INTERVAL 27 DAY, 1),
(13, 'PN000013', 13, 20, CURDATE() - INTERVAL 27 DAY, 1),
(14, 'PN000014', 14, 15, CURDATE() - INTERVAL 26 DAY, 1),
(15, 'PN000015', 15, 12, CURDATE() - INTERVAL 26 DAY, 1),
(16, 'PN000016', 16, 60, CURDATE() - INTERVAL 26 DAY, 1),
(17, 'PN000017', 17, 40, CURDATE() - INTERVAL 26 DAY, 1),
(18, 'PN000018', 18, 10, CURDATE() - INTERVAL 25 DAY, 1),
(19, 'PN000019', 1,  20, CURDATE() - INTERVAL 10 DAY, 1),
(20, 'PN000020', 6,   5, CURDATE() - INTERVAL 7 DAY,  1);

-- 50 sản phẩm bổ sung (id 19–68)
INSERT INTO products (id, code, name, category_id, image_url, price, description, is_active, created_at) VALUES
(19, 'AO-005', 'Áo thun basic nhiều màu', 1, '/uploads/AO-005.jpg', 169000, 'Cotton 100%, cổ tròn, form suông, nhiều màu để chọn.', 1, NOW() - INTERVAL 31 DAY),
(20, 'AO-006', 'Áo sơ mi oxford trắng', 1, '/uploads/AO-006.jpg', 350000, 'Vải oxford dày dặn, cổ button-down, mặc đi làm hoặc đi chơi.', 1, NOW() - INTERVAL 28 DAY),
(21, 'AO-007', 'Áo hoodie nỉ xám', 1, '/uploads/AO-007.jpg', 420000, 'Nỉ bông mềm, có mũ và túi kangaroo phía trước.', 1, NOW() - INTERVAL 25 DAY),
(22, 'AO-008', 'Áo khoác denim', 1, '/uploads/AO-008.jpg', 590000, 'Denim xanh wash nhạt, khuy kim loại, form cổ điển.', 1, NOW() - INTERVAL 22 DAY),
(23, 'AO-009', 'Áo cardigan len xám', 1, '/uploads/AO-009.jpg', 480000, 'Len dệt kim mềm, cài khuy phía trước, dễ phối đồ.', 1, NOW() - INTERVAL 19 DAY),
(24, 'AO-010', 'Áo thun kẻ sọc', 1, '/uploads/AO-010.jpg', 189000, 'Cotton co giãn, kẻ sọc ngang trắng xanh, cổ tròn.', 1, NOW() - INTERVAL 16 DAY),
(25, 'AO-011', 'Áo sơ mi flannel caro', 1, '/uploads/AO-011.jpg', 360000, 'Vải flannel ấm, họa tiết caro, tay dài.', 1, NOW() - INTERVAL 13 DAY),
(26, 'AO-012', 'Áo khoác gió chống nước', 1, '/uploads/AO-012.jpg', 520000, 'Vải dù nhẹ, chống nước nhẹ, có mũ gấp gọn trong cổ.', 1, NOW() - INTERVAL 10 DAY),
(27, 'AO-013', 'Áo len cổ lọ', 1, '/uploads/AO-013.jpg', 430000, 'Len pha cashmere, cổ lọ cao, giữ ấm tốt.', 1, NOW() - INTERVAL 7 DAY),
(28, 'AO-014', 'Áo blazer xanh navy', 1, '/uploads/AO-014.jpg', 890000, 'Vải tuytsi pha len, 2 khuy, lót trong mỏng.', 1, NOW() - INTERVAL 4 DAY),
(29, 'QU-004', 'Quần jogger nỉ', 2, '/uploads/QU-004.jpg', 320000, 'Nỉ da cá, bo gấu, cạp chun có dây rút.', 1, NOW() - INTERVAL 31 DAY),
(30, 'QU-005', 'Quần tây âu ống đứng', 2, '/uploads/QU-005.jpg', 450000, 'Vải tuytsi ít nhăn, ống đứng, mặc công sở.', 1, NOW() - INTERVAL 28 DAY),
(31, 'QU-006', 'Quần jean slim đen', 2, '/uploads/QU-006.jpg', 520000, 'Denim co giãn, ống ôm vừa, màu đen bền.', 1, NOW() - INTERVAL 25 DAY),
(32, 'QU-007', 'Quần short jean', 2, '/uploads/QU-007.jpg', 280000, 'Denim mềm, gấu cắt, dài trên gối.', 1, NOW() - INTERVAL 22 DAY),
(33, 'QU-008', 'Quần linen ống rộng', 2, '/uploads/QU-008.jpg', 390000, 'Linen mát, cạp chun, ống rộng thoải mái.', 1, NOW() - INTERVAL 19 DAY),
(34, 'QU-009', 'Quần cargo túi hộp', 2, '/uploads/QU-009.jpg', 460000, 'Kaki dày, nhiều túi hộp hai bên, ống suông.', 1, NOW() - INTERVAL 16 DAY),
(35, 'QU-010', 'Quần short thể thao', 2, '/uploads/QU-010.jpg', 190000, 'Vải thun lạnh nhanh khô, có lớp lót trong.', 1, NOW() - INTERVAL 13 DAY),
(36, 'QU-011', 'Quần kaki ống suông be', 2, '/uploads/QU-011.jpg', 410000, 'Kaki cotton, màu be, ống suông dễ mặc.', 1, NOW() - INTERVAL 10 DAY),
(37, 'QU-012', 'Quần nỉ ống đứng', 2, '/uploads/QU-012.jpg', 300000, 'Nỉ bông, ống đứng, mặc ở nhà hoặc tập luyện.', 1, NOW() - INTERVAL 7 DAY),
(38, 'QU-013', 'Bộ jumpsuit kaki', 2, '/uploads/QU-013.jpg', 550000, 'Kaki cotton, liền thân, khóa kéo phía trước, nhiều túi.', 1, NOW() - INTERVAL 4 DAY),
(39, 'TU-005', 'Ba lô vải canvas', 3, '/uploads/TU-005.jpg', 450000, 'Canvas dày, ngăn laptop 15 inch, quai đệm êm.', 1, NOW() - INTERVAL 30 DAY),
(40, 'TU-006', 'Thắt lưng da nâu', 3, '/uploads/TU-006.jpg', 290000, 'Da bò thật, khóa kim loại, bản 3.5 cm.', 1, NOW() - INTERVAL 27 DAY),
(41, 'TU-007', 'Kính mát gọng tròn', 3, '/uploads/TU-007.jpg', 350000, 'Gọng kim loại, tròng chống tia UV400.', 1, NOW() - INTERVAL 24 DAY),
(42, 'TU-008', 'Mũ cói rộng vành', 3, '/uploads/TU-008.jpg', 179000, 'Cói tự nhiên, vành rộng che nắng, có dây buộc bên trong.', 1, NOW() - INTERVAL 21 DAY),
(43, 'TU-009', 'Khăn quàng len', 3, '/uploads/TU-009.jpg', 220000, 'Len mềm, dài 180 cm, giữ ấm mùa đông.', 1, NOW() - INTERVAL 18 DAY),
(44, 'TU-010', 'Túi xách da trắng', 3, '/uploads/TU-010.jpg', 520000, 'Da PU mềm, quai xách tay, ngăn chính có khóa kéo.', 1, NOW() - INTERVAL 15 DAY),
(45, 'TU-011', 'Đồng hồ dây da', 3, '/uploads/TU-011.jpg', 990000, 'Máy quartz, mặt kính khoáng, dây da thật.', 1, NOW() - INTERVAL 12 DAY),
(46, 'TU-012', 'Túi du lịch da', 3, '/uploads/TU-012.jpg', 690000, 'Da PU màu nâu, dung tích 40L, có quai đeo vai.', 1, NOW() - INTERVAL 9 DAY),
(47, 'TU-013', 'Mũ len beanie', 3, '/uploads/TU-013.jpg', 149000, 'Len dệt kim co giãn, gập gấu, nhiều màu.', 1, NOW() - INTERVAL 6 DAY),
(48, 'TU-014', 'Ví đựng thẻ da', 3, '/uploads/TU-014.jpg', 190000, 'Da bò, 4 ngăn thẻ, mỏng gọn bỏ túi.', 1, NOW() - INTERVAL 3 DAY),
(49, 'GD-005', 'Dao bếp Santoku', 4, '/uploads/GD-005.jpg', 290000, 'Lưỡi thép không gỉ dài 18 cm, cán ốp chắc tay.', 1, NOW() - INTERVAL 30 DAY),
(50, 'GD-006', 'Thớt gỗ tự nhiên', 4, '/uploads/GD-006.jpg', 189000, 'Gỗ keo nguyên tấm, 35 x 25 cm, bền và kháng khuẩn.', 1, NOW() - INTERVAL 27 DAY),
(51, 'GD-007', 'Ấm đun nước inox', 4, '/uploads/GD-007.jpg', 450000, 'Inox 304, dung tích 1.7L, tự ngắt khi sôi.', 1, NOW() - INTERVAL 24 DAY),
(52, 'GD-008', 'Chảo chống dính 26cm', 4, '/uploads/GD-008.jpg', 390000, 'Lòng chảo phủ chống dính, dùng được bếp từ.', 1, NOW() - INTERVAL 21 DAY),
(53, 'GD-009', 'Bình giữ nhiệt 500ml', 4, '/uploads/GD-009.jpg', 259000, 'Inox 2 lớp, giữ nóng 12 giờ, giữ lạnh 24 giờ.', 1, NOW() - INTERVAL 18 DAY),
(54, 'GD-010', 'Bộ bát gốm (4 chiếc)', 4, '/uploads/GD-010.jpg', 220000, 'Gốm tráng men, đường kính 12 cm, dùng hằng ngày.', 1, NOW() - INTERVAL 15 DAY),
(55, 'GD-011', 'Gối tựa sofa', 4, '/uploads/GD-011.jpg', 199000, 'Vỏ vải bố, ruột bông, kích thước 45 x 45 cm.', 1, NOW() - INTERVAL 12 DAY),
(56, 'GD-012', 'Nến thơm hũ thủy tinh', 4, '/uploads/GD-012.jpg', 159000, 'Sáp đậu nành, hương gỗ tuyết tùng, cháy 30 giờ.', 1, NOW() - INTERVAL 9 DAY),
(57, 'GD-013', 'Chậu cây gốm nhỏ', 4, '/uploads/GD-013.jpg', 129000, 'Gốm men mờ, có lỗ thoát nước, kèm đĩa lót.', 1, NOW() - INTERVAL 6 DAY),
(58, 'GD-014', 'Ấm trà gốm', 4, '/uploads/GD-014.jpg', 320000, 'Gốm tráng men, dung tích 600 ml, có lưới lọc.', 1, NOW() - INTERVAL 3 DAY),
(59, 'VP-004', 'Bút máy ngòi thép', 5, '/uploads/VP-004.jpg', 290000, 'Ngòi thép cỡ F, thân kim loại, dùng ống mực.', 1, NOW() - INTERVAL 29 DAY),
(60, 'VP-005', 'Bút chì gỗ 2B (hộp 12)', 5, '/uploads/VP-005.jpg', 39000, 'Gỗ tuyết tùng, lõi 2B, dễ gọt.', 1, NOW() - INTERVAL 26 DAY),
(61, 'VP-006', 'Kéo văn phòng', 5, '/uploads/VP-006.jpg', 49000, 'Lưỡi thép không gỉ, tay cầm nhựa êm.', 1, NOW() - INTERVAL 23 DAY),
(62, 'VP-007', 'Bảng kẹp hồ sơ', 5, '/uploads/VP-007.jpg', 59000, 'Khổ A4, kẹp kim loại chắc chắn.', 1, NOW() - INTERVAL 20 DAY),
(63, 'VP-008', 'Giấy note dán (5 xấp)', 5, '/uploads/VP-008.jpg', 45000, '5 màu, mỗi xấp 100 tờ, keo dán chắc.', 1, NOW() - INTERVAL 17 DAY),
(64, 'VP-009', 'Máy tính bỏ túi', 5, '/uploads/VP-009.jpg', 189000, '12 số, màn hình lớn, dùng pin và năng lượng mặt trời.', 1, NOW() - INTERVAL 14 DAY),
(65, 'VP-010', 'Bút dạ quang (bộ 6 màu)', 5, '/uploads/VP-010.jpg', 69000, 'Ngòi vát, mực tươi, không lem.', 1, NOW() - INTERVAL 11 DAY),
(66, 'VP-011', 'Kẹp giấy (hộp 100)', 5, '/uploads/VP-011.jpg', 25000, 'Kim loại mạ, kích thước 28 mm.', 1, NOW() - INTERVAL 8 DAY),
(67, 'VP-012', 'Sổ bìa cứng A5', 5, '/uploads/VP-012.jpg', 189000, 'Bìa cứng bọc vải, 192 trang kẻ ngang, có dây đánh dấu.', 1, NOW() - INTERVAL 5 DAY),
(68, 'VP-013', 'Thước kẻ thép 30cm', 5, '/uploads/VP-013.jpg', 35000, 'Thép không gỉ, vạch khắc rõ, không phai.', 1, NOW() - INTERVAL 2 DAY);

-- Phiếu nhập cho sản phẩm bổ sung (VP-013 chưa nhập hàng nên đang hết hàng)
INSERT INTO stock_imports (id, code, product_id, quantity, import_date, staff_id) VALUES
(21, 'PN000021', 19, 10, CURDATE() - INTERVAL 30 DAY, 1),
(22, 'PN000022', 20, 17, CURDATE() - INTERVAL 27 DAY, 1),
(23, 'PN000023', 21, 24, CURDATE() - INTERVAL 24 DAY, 1),
(24, 'PN000024', 22, 31, CURDATE() - INTERVAL 21 DAY, 1),
(25, 'PN000025', 23, 38, CURDATE() - INTERVAL 18 DAY, 1),
(26, 'PN000026', 24, 45, CURDATE() - INTERVAL 15 DAY, 1),
(27, 'PN000027', 25, 11, CURDATE() - INTERVAL 12 DAY, 1),
(28, 'PN000028', 26, 18, CURDATE() - INTERVAL 9 DAY, 1),
(29, 'PN000029', 27, 25, CURDATE() - INTERVAL 6 DAY, 1),
(30, 'PN000030', 28, 5, CURDATE() - INTERVAL 3 DAY, 1),
(31, 'PN000031', 29, 39, CURDATE() - INTERVAL 30 DAY, 1),
(32, 'PN000032', 30, 46, CURDATE() - INTERVAL 27 DAY, 1),
(33, 'PN000033', 31, 12, CURDATE() - INTERVAL 24 DAY, 1),
(34, 'PN000034', 32, 19, CURDATE() - INTERVAL 21 DAY, 1),
(35, 'PN000035', 33, 26, CURDATE() - INTERVAL 18 DAY, 1),
(36, 'PN000036', 34, 33, CURDATE() - INTERVAL 15 DAY, 1),
(37, 'PN000037', 35, 40, CURDATE() - INTERVAL 12 DAY, 1),
(38, 'PN000038', 36, 47, CURDATE() - INTERVAL 9 DAY, 1),
(39, 'PN000039', 37, 13, CURDATE() - INTERVAL 6 DAY, 1),
(40, 'PN000040', 38, 20, CURDATE() - INTERVAL 3 DAY, 1),
(41, 'PN000041', 39, 27, CURDATE() - INTERVAL 29 DAY, 1),
(42, 'PN000042', 40, 34, CURDATE() - INTERVAL 26 DAY, 1),
(43, 'PN000043', 41, 41, CURDATE() - INTERVAL 23 DAY, 1),
(44, 'PN000044', 42, 48, CURDATE() - INTERVAL 20 DAY, 1),
(45, 'PN000045', 43, 14, CURDATE() - INTERVAL 17 DAY, 1),
(46, 'PN000046', 44, 21, CURDATE() - INTERVAL 14 DAY, 1),
(47, 'PN000047', 45, 3, CURDATE() - INTERVAL 11 DAY, 1),
(48, 'PN000048', 46, 35, CURDATE() - INTERVAL 8 DAY, 1),
(49, 'PN000049', 47, 42, CURDATE() - INTERVAL 5 DAY, 1),
(50, 'PN000050', 48, 49, CURDATE() - INTERVAL 2 DAY, 1),
(51, 'PN000051', 49, 15, CURDATE() - INTERVAL 29 DAY, 1),
(52, 'PN000052', 50, 22, CURDATE() - INTERVAL 26 DAY, 1),
(53, 'PN000053', 51, 29, CURDATE() - INTERVAL 23 DAY, 1),
(54, 'PN000054', 52, 36, CURDATE() - INTERVAL 20 DAY, 1),
(55, 'PN000055', 53, 43, CURDATE() - INTERVAL 17 DAY, 1),
(56, 'PN000056', 54, 50, CURDATE() - INTERVAL 14 DAY, 1),
(57, 'PN000057', 55, 16, CURDATE() - INTERVAL 11 DAY, 1),
(58, 'PN000058', 56, 23, CURDATE() - INTERVAL 8 DAY, 1),
(59, 'PN000059', 57, 30, CURDATE() - INTERVAL 5 DAY, 1),
(60, 'PN000060', 58, 4, CURDATE() - INTERVAL 2 DAY, 1),
(61, 'PN000061', 59, 44, CURDATE() - INTERVAL 28 DAY, 1),
(62, 'PN000062', 60, 10, CURDATE() - INTERVAL 25 DAY, 1),
(63, 'PN000063', 61, 17, CURDATE() - INTERVAL 22 DAY, 1),
(64, 'PN000064', 62, 24, CURDATE() - INTERVAL 19 DAY, 1),
(65, 'PN000065', 63, 31, CURDATE() - INTERVAL 16 DAY, 1),
(66, 'PN000066', 64, 38, CURDATE() - INTERVAL 13 DAY, 1),
(67, 'PN000067', 65, 45, CURDATE() - INTERVAL 10 DAY, 1),
(68, 'PN000068', 66, 11, CURDATE() - INTERVAL 7 DAY, 1),
(69, 'PN000069', 67, 18, CURDATE() - INTERVAL 4 DAY, 1);

-- ---------- Đơn hàng: đủ 5 trạng thái ----------
-- total_amount để 0, cuối file tính lại từ order_details
INSERT INTO orders (id, code, user_id, recipient_name, phone, address_line, total_amount, status, created_at, completed_at) VALUES
(1,  'DH000001', 2, 'Nguyễn Minh An', '0912345678', '12 Nguyễn Trãi, Phường Thanh Xuân, Thành phố Hà Nội',     0, 'Hoàn thành',   NOW() - INTERVAL 25 DAY, NOW() - INTERVAL 22 DAY),
(2,  'DH000002', 3, 'Trần Thu Hà',    '0987654321', '88 Võ Văn Tần, Phường Xuân Hoà, Thành phố Hồ Chí Minh', 0, 'Hoàn thành',   NOW() - INTERVAL 20 DAY, NOW() - INTERVAL 18 DAY),
(3,  'DH000003', 2, 'Nguyễn Thị Lan', '0934567890', '45 Lê Lợi, Phường Hoàn Kiếm, Thành phố Hà Nội',           0, 'Hoàn thành',   NOW() - INTERVAL 15 DAY, NOW() - INTERVAL 13 DAY),
(4,  'DH000004', 3, 'Trần Thu Hà',    '0987654321', '88 Võ Văn Tần, Phường Xuân Hoà, Thành phố Hồ Chí Minh', 0, 'Hoàn thành',   NOW() - INTERVAL 12 DAY, NOW() - INTERVAL 10 DAY),
(5,  'DH000005', 3, 'Trần Thu Hà',    '0987654321', '88 Võ Văn Tần, Phường Xuân Hoà, Thành phố Hồ Chí Minh', 0, 'Đã hủy',       NOW() - INTERVAL 9 DAY,  NULL),
(6,  'DH000006', 2, 'Nguyễn Minh An', '0912345678', '12 Nguyễn Trãi, Phường Thanh Xuân, Thành phố Hà Nội',     0, 'Hoàn thành',   NOW() - INTERVAL 8 DAY,  NOW() - INTERVAL 6 DAY),
(7,  'DH000007', 2, 'Nguyễn Minh An', '0912345678', '12 Nguyễn Trãi, Phường Thanh Xuân, Thành phố Hà Nội',     0, 'Đã hủy',       NOW() - INTERVAL 6 DAY,  NULL),
(8,  'DH000008', 3, 'Trần Thu Hà',    '0987654321', '88 Võ Văn Tần, Phường Xuân Hoà, Thành phố Hồ Chí Minh', 0, 'Hoàn thành',   NOW() - INTERVAL 5 DAY,  NOW() - INTERVAL 3 DAY),
(9,  'DH000009', 4, 'Lê Hoàng Minh',  '0978123456', '20 Trần Phú, Phường Hải Châu, Thành phố Đà Nẵng',         0, 'Hoàn thành',   NOW() - INTERVAL 4 DAY,  NOW() - INTERVAL 2 DAY),
(10, 'DH000010', 2, 'Nguyễn Minh An', '0912345678', '12 Nguyễn Trãi, Phường Thanh Xuân, Thành phố Hà Nội',     0, 'Đang giao',    NOW() - INTERVAL 3 DAY,  NULL),
(11, 'DH000011', 3, 'Trần Thu Hà',    '0987654321', '88 Võ Văn Tần, Phường Xuân Hoà, Thành phố Hồ Chí Minh', 0, 'Đã xác nhận',  NOW() - INTERVAL 2 DAY,  NULL),
(12, 'DH000012', 2, 'Nguyễn Minh An', '0912345678', '12 Nguyễn Trãi, Phường Thanh Xuân, Thành phố Hà Nội',     0, 'Chờ xác nhận', NOW() - INTERVAL 1 DAY,  NULL),
(13, 'DH000013', 3, 'Trần Thu Hà',    '0987654321', '88 Võ Văn Tần, Phường Xuân Hoà, Thành phố Hồ Chí Minh', 0, 'Chờ xác nhận', NOW() - INTERVAL 3 HOUR, NULL);

-- unit_price là giá LÚC ĐẶT. Đơn DH000002 mua AO-001 giá cũ 139.000 (nay đã là 149.000).
INSERT INTO order_details (order_id, product_id, quantity, unit_price) VALUES
(1, 4, 1, 450000), (1, 5, 1, 420000),          -- AO-004 nay đã ngừng kinh doanh
(2, 1, 2, 139000), (2, 8, 1, 129000),
(3, 12, 4, 79000), (3, 16, 2, 59000),
(4, 6, 1, 490000), (4, 1, 1, 149000),
(5, 12, 1, 79000),
(6, 1, 3, 149000), (6, 9, 1, 159000),
(7, 5, 2, 420000),
(8, 13, 2, 199000), (8, 17, 1, 45000),
(9, 11, 1, 320000), (9, 1, 1, 149000),
(10, 3, 1, 390000),
(11, 7, 2, 250000), (11, 10, 1, 89000),
(12, 14, 1, 169000), (12, 18, 1, 120000),
(13, 2, 1, 149000);

-- Giỏ hàng có sẵn của khách An để demo
INSERT INTO cart_items (user_id, product_id, quantity) VALUES
(2, 8, 1), (2, 17, 2);

-- Ảnh phụ (thư viện ảnh ở trang chi tiết)
INSERT INTO product_images (product_id, image_url) VALUES
(1,  '/uploads/AO-001-2.jpg'), (1,  '/uploads/AO-001-3.jpg'),
(6,  '/uploads/QU-002-2.jpg'), (6,  '/uploads/QU-002-3.jpg'),
(13, '/uploads/GD-002-2.jpg'), (13, '/uploads/GD-002-3.jpg'),
(63, '/uploads/VP-008-2.jpg'), (63, '/uploads/VP-008-3.jpg'),
(66, '/uploads/VP-011-2.jpg'), (66, '/uploads/VP-011-3.jpg');

-- Đánh giá: chỉ của khách đã có đơn Hoàn thành chứa sản phẩm đó.
-- Khách An (id 2) đã nhận VP-001 (id 16) nhưng chưa đánh giá, để demo form "Viết đánh giá".
INSERT INTO reviews (product_id, user_id, rating, comment, created_at) VALUES
(1,  2, 5, 'Vải dày, mặc mát, giặt không bị xù.', NOW() - INTERVAL 20 DAY),
(1,  3, 4, 'Form đẹp, hơi rộng so với size thường của mình.', NOW() - INTERVAL 15 DAY),
(1,  4, 5, 'Giá tốt, giao nhanh.', NOW() - INTERVAL 6 DAY),
(4,  2, 4, 'Chất ổn, màu giống ảnh.', NOW() - INTERVAL 19 DAY),
(5,  2, 3, 'Dùng được, đường may chưa thật chắc.', NOW() - INTERVAL 18 DAY),
(9,  2, 5, 'Rất ưng, sẽ mua thêm.', NOW() - INTERVAL 12 DAY),
(12, 2, 4, NULL, NOW() - INTERVAL 10 DAY),
(6,  3, 5, 'Jean dày dặn, ống đứng đúng mô tả.', NOW() - INTERVAL 14 DAY),
(8,  3, 4, 'Đẹp, đóng gói cẩn thận.', NOW() - INTERVAL 13 DAY),
(13, 3, 5, 'Khăn mềm, thấm nước tốt.', NOW() - INTERVAL 11 DAY),
(17, 3, 4, NULL, NOW() - INTERVAL 9 DAY),
(11, 4, 3, 'Tạm ổn so với giá.', NOW() - INTERVAL 5 DAY);
UPDATE reviews SET updated_at = created_at; -- đánh giá mẫu chưa từng được sửa

-- Danh sách yêu thích của khách An
INSERT INTO wishlists (user_id, product_id) VALUES (2, 6), (2, 13), (2, 63);

-- Đơn dùng mã giảm giá: DH000011 dùng VIP50 (hết lượt), DH000012 dùng CHAOMUNG (hủy đơn này sẽ hoàn lượt mã)
UPDATE orders SET coupon_id = 3, coupon_code = 'VIP50',    discount_amount = 50000 WHERE id = 11;
UPDATE orders SET coupon_id = 1, coupon_code = 'CHAOMUNG', discount_amount = 20000 WHERE id = 12;
UPDATE orders SET note = 'Giao giờ hành chính giúp mình' WHERE id IN (10, 13);

-- ---------- Lịch sử trạng thái đơn (ai đổi, lúc nào) ----------
-- Lúc đặt: chính khách; các bước xử lý: nhân viên id 1.
INSERT INTO order_status_history (order_id, status, changed_by, created_at)
SELECT id, 'Chờ xác nhận', user_id, created_at FROM orders;
INSERT INTO order_status_history (order_id, status, changed_by, created_at)
SELECT id, 'Đã xác nhận', 1, created_at + INTERVAL 2 HOUR FROM orders WHERE status IN ('Đã xác nhận', 'Đang giao', 'Hoàn thành');
INSERT INTO order_status_history (order_id, status, changed_by, created_at)
SELECT id, 'Đang giao', 1, created_at + INTERVAL 1 DAY FROM orders WHERE status IN ('Đang giao', 'Hoàn thành');
INSERT INTO order_status_history (order_id, status, changed_by, created_at)
SELECT id, 'Hoàn thành', 1, completed_at FROM orders WHERE status = 'Hoàn thành';
-- DH000005: khách tự hủy; DH000007: nhân viên hủy kèm lý do
INSERT INTO order_status_history (order_id, status, note, changed_by, created_at)
SELECT id, 'Đã hủy', NULL, user_id, created_at + INTERVAL 1 HOUR FROM orders WHERE id = 5;
INSERT INTO order_status_history (order_id, status, note, changed_by, created_at)
SELECT id, 'Đã hủy', 'Gọi xác nhận 3 lần không liên lạc được với khách', 1, created_at + INTERVAL 3 HOUR FROM orders WHERE id = 7;

-- ---------- Phiếu điều chỉnh kho (giảm do hỏng/mất, chỉnh theo kiểm kê) ----------
INSERT INTO stock_adjustments (id, code, product_id, change_qty, reason, staff_id, created_at) VALUES
(1, 'DC000001', 12, -2, 'Vỡ khi vận chuyển từ kho', 1, NOW() - INTERVAL 7 DAY),
(2, 'DC000002', 2,  -1, 'Hàng lỗi đường may, trả nhà cung cấp', 1, NOW() - INTERVAL 4 DAY),
(3, 'DC000003', 17,  1, 'Kiểm kê cuối tháng: thực tế nhiều hơn sổ sách 1 cuốn', 1, NOW() - INTERVAL 2 DAY);

-- ---------- Tính các cột tổng hợp ----------
UPDATE orders o
SET subtotal = (SELECT SUM(quantity * unit_price) FROM order_details WHERE order_id = o.id);
-- Phí vận chuyển giống quy tắc ở backend/utils/shipping.js: miễn phí từ 500.000 ₫,
-- còn lại Hà Nội 20.000, Đà Nẵng (miền Trung) 35.000, TP.HCM (miền Nam) 40.000.
-- (Seed chỉ có 3 tỉnh này nên tính nhanh theo địa chỉ; đơn thật do backend tính.)
UPDATE orders
SET shipping_fee = IF(subtotal >= 500000, 0,
                      CASE WHEN address_line LIKE '%Hà Nội' THEN 20000
                           WHEN address_line LIKE '%Đà Nẵng' THEN 35000
                           ELSE 40000 END);
UPDATE orders SET total_amount = subtotal + shipping_fee - discount_amount;
UPDATE coupons c
SET used_count = (SELECT COUNT(*) FROM orders WHERE coupon_id = c.id AND status <> 'Đã hủy');

-- Tồn kho = tổng đã nhập + tổng điều chỉnh - tổng đã bán trong các đơn chưa hủy (đơn hủy đã được hoàn kho)
UPDATE products p
SET stock = (SELECT COALESCE(SUM(quantity), 0) FROM stock_imports WHERE product_id = p.id)
          + (SELECT COALESCE(SUM(change_qty), 0) FROM stock_adjustments WHERE product_id = p.id)
          - (SELECT COALESCE(SUM(od.quantity), 0)
             FROM order_details od JOIN orders o ON o.id = od.order_id
             WHERE od.product_id = p.id AND o.status <> 'Đã hủy');
