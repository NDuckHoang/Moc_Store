-- =====================================================================
-- CSDL cho "Website bán hàng và quản lý đơn hàng"
-- Chạy: mysql -u root -p --default-character-set=utf8mb4 < database/schema.sql
-- (Script XÓA và tạo lại database shop_db)
-- =====================================================================

DROP DATABASE IF EXISTS shop_db;
CREATE DATABASE shop_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE shop_db;

-- Người dùng. Khách tự đăng ký luôn là 'customer'; 'staff' do nhân viên khác tạo trong trang quản lý (tài khoản đầu tiên có sẵn trong seed).
CREATE TABLE users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  email         VARCHAR(100) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,              -- chuỗi băm bcrypt, không lưu mật khẩu gốc
  full_name     VARCHAR(100) NOT NULL,
  phone         VARCHAR(15),
  role          ENUM('customer', 'staff') NOT NULL DEFAULT 'customer',
  -- Lần đổi mật khẩu gần nhất: JWT cấp TRƯỚC thời điểm này bị coi là hết hiệu lực (đăng xuất mọi thiết bị cũ)
  password_changed_at DATETIME NULL,
  is_active     TINYINT(1) NOT NULL DEFAULT 1,       -- 0 = tài khoản bị khóa: không đăng nhập được, token đang có bị từ chối
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Yêu cầu đặt lại mật khẩu (quên mật khẩu). Chỉ lưu MÃ BĂM SHA-256 của token:
-- lộ CSDL cũng không dùng được link. Token dùng 1 lần (used_at) và hết hạn sau 30 phút.
CREATE TABLE password_resets (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  used_at    DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Sổ địa chỉ: một khách có nhiều địa chỉ, tối đa 1 địa chỉ mặc định (đảm bảo ở backend)
-- Tỉnh/thành và phường/xã lưu theo MÃ hành chính (từ 01/07/2025: 34 tỉnh, 3.321 phường/xã, không còn cấp huyện).
-- Danh mục mã -> tên nằm trong backend/data/vn-units.json; backend kiểm tra mã hợp lệ trước khi lưu.
CREATE TABLE addresses (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  user_id        INT NOT NULL,
  recipient_name VARCHAR(100) NOT NULL,
  phone          VARCHAR(15)  NOT NULL,
  province_code  CHAR(2)      NOT NULL,
  ward_code      CHAR(5)      NOT NULL,
  street         VARCHAR(255) NOT NULL,            -- số nhà, tên đường
  is_default     TINYINT(1)   NOT NULL DEFAULT 0,
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Danh mục. is_active = 0: danh mục bị ẩn (không hiện cho khách, không chọn được khi thêm sản phẩm).
-- Chỉ ẩn được khi không còn sản phẩm đang kinh doanh; chỉ xóa được khi chưa có sản phẩm nào.
CREATE TABLE categories (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(100) NOT NULL UNIQUE,
  is_active  TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Giá lưu bằng INT (đồng) vì tiền Việt không có phần lẻ.
-- stock UNSIGNED: lớp bảo vệ cuối cùng, MySQL báo lỗi nếu có lệnh nào làm âm kho.
-- Không có chức năng xóa sản phẩm: ngừng bán bằng is_active = 0 để giữ lịch sử đơn hàng.
CREATE TABLE products (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  code        VARCHAR(20)  NOT NULL UNIQUE,
  name        VARCHAR(150) NOT NULL,
  category_id INT NOT NULL,
  image_url   VARCHAR(255),
  price       INT UNSIGNED NOT NULL,
  description TEXT,
  is_active   TINYINT(1) NOT NULL DEFAULT 1,      -- 1 = đang kinh doanh, 0 = ngừng kinh doanh
  stock       INT UNSIGNED NOT NULL DEFAULT 0,    -- tồn kho hiện tại
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
);

-- Phiếu nhập kho: mỗi lần nhập là 1 dòng lịch sử, không bao giờ xóa.
-- code (PN000001) được gán ngay sau INSERT trong cùng transaction, vì cần biết id trước.
CREATE TABLE stock_imports (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  code        VARCHAR(20) UNIQUE,
  product_id  INT NOT NULL,
  quantity    INT UNSIGNED NOT NULL CHECK (quantity > 0),
  import_date DATE NOT NULL,
  staff_id    INT NOT NULL,                        -- nhân viên thực hiện
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT,
  FOREIGN KEY (staff_id)   REFERENCES users(id)
);

-- Phiếu điều chỉnh kho: giảm kho khi hàng hỏng/mất, hoặc chỉnh theo kiểm kê thực tế.
-- change_qty có dấu: âm = giảm kho, dương = tăng kho. Bắt buộc ghi lý do. Không bao giờ xóa.
CREATE TABLE stock_adjustments (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  code        VARCHAR(20) UNIQUE,                  -- DC000001, gán sau INSERT giống phiếu nhập
  product_id  INT NOT NULL,
  change_qty  INT NOT NULL CHECK (change_qty <> 0),
  reason      VARCHAR(255) NOT NULL,
  staff_id    INT NOT NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT,
  FOREIGN KEY (staff_id)   REFERENCES users(id)
);

-- Ảnh phụ của sản phẩm (ảnh chính vẫn là products.image_url).
CREATE TABLE product_images (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  image_url  VARCHAR(255) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- Đánh giá sản phẩm: mỗi khách 1 đánh giá cho 1 sản phẩm (viết lại thì cập nhật).
-- Chỉ khách đã mua và nhận hàng (đơn Hoàn thành) mới được đánh giá — kiểm tra ở backend.
CREATE TABLE reviews (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  user_id    INT NOT NULL,
  rating     TINYINT UNSIGNED NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment    VARCHAR(1000),
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE (product_id, user_id),
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE
);

-- Danh sách yêu thích: khóa chính kép nên mỗi sản phẩm chỉ được thích 1 lần.
CREATE TABLE wishlists (
  user_id    INT NOT NULL,
  product_id INT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, product_id),
  FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- Giỏ hàng. UNIQUE(user_id, product_id): thêm lại cùng sản phẩm thì cộng dồn trên 1 dòng.
CREATE TABLE cart_items (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT NOT NULL,
  product_id INT NOT NULL,
  quantity   INT UNSIGNED NOT NULL CHECK (quantity > 0),
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE (user_id, product_id),
  FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- Mã giảm giá. discount_type: 'percent' (giảm %, có thể giới hạn max_discount) hoặc 'fixed' (giảm số tiền cố định).
-- used_count = số đơn CHƯA HỦY đang dùng mã: tăng khi đặt, giảm khi hủy (cùng transaction với đơn).
-- Không có chức năng xóa: mã đã dùng trong đơn cũ chỉ được tắt (is_active = 0).
CREATE TABLE coupons (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  code            VARCHAR(30)  NOT NULL UNIQUE,
  description     VARCHAR(255),
  discount_type   ENUM('percent', 'fixed') NOT NULL,
  discount_value  INT UNSIGNED NOT NULL,            -- % (1–100) hoặc số tiền (đồng)
  max_discount    INT UNSIGNED NULL,                -- chỉ dùng cho 'percent'; NULL = không giới hạn
  min_order_value INT UNSIGNED NOT NULL DEFAULT 0,  -- tạm tính tối thiểu để được dùng mã
  usage_limit     INT UNSIGNED NULL,                -- tổng số lượt; NULL = không giới hạn
  used_count      INT UNSIGNED NOT NULL DEFAULT 0,
  starts_at       DATETIME NULL,
  expires_at      DATETIME NULL,
  is_active       TINYINT(1) NOT NULL DEFAULT 1,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Đơn hàng. Thông tin người nhận được SAO CHÉP từ sổ địa chỉ lúc đặt:
-- khách sửa/xóa địa chỉ sau này không làm thay đổi đơn cũ.
CREATE TABLE orders (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  code           VARCHAR(20) UNIQUE,               -- DH000001, gán trong cùng transaction tạo đơn
  user_id        INT NOT NULL,
  recipient_name VARCHAR(100) NOT NULL,
  phone          VARCHAR(15)  NOT NULL,
  address_line   VARCHAR(400) NOT NULL,            -- địa chỉ đầy đủ (số nhà, phường/xã, tỉnh/thành) lúc đặt
  note           VARCHAR(500) NULL,                -- ghi chú của khách cho đơn hàng
  -- Mọi khoản tiền do backend tự tính, không nhận từ client:
  -- total_amount = subtotal + shipping_fee - discount_amount
  subtotal        INT UNSIGNED NOT NULL DEFAULT 0, -- tổng tiền hàng (theo unit_price)
  shipping_fee    INT UNSIGNED NOT NULL DEFAULT 0,
  discount_amount INT UNSIGNED NOT NULL DEFAULT 0,
  coupon_id       INT NULL,
  coupon_code     VARCHAR(30) NULL,                -- sao chép mã lúc đặt để hiển thị
  total_amount   INT UNSIGNED NOT NULL,
  status         ENUM('Chờ xác nhận', 'Đã xác nhận', 'Đang giao', 'Hoàn thành', 'Đã hủy')
                 NOT NULL DEFAULT 'Chờ xác nhận',
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,   -- ngày đặt
  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  completed_at   DATETIME NULL,                    -- ngày hoàn thành, dùng tính doanh thu
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (coupon_id) REFERENCES coupons(id)
);

-- Chi tiết đơn. unit_price = giá TẠI THỜI ĐIỂM ĐẶT, không đổi khi sản phẩm đổi giá.
-- RESTRICT: sản phẩm đã phát sinh đơn hàng không thể bị xóa cứng.
CREATE TABLE order_details (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  order_id   INT NOT NULL,
  product_id INT NOT NULL,
  quantity   INT UNSIGNED NOT NULL CHECK (quantity > 0),
  unit_price INT UNSIGNED NOT NULL,
  UNIQUE (order_id, product_id),
  FOREIGN KEY (order_id)   REFERENCES orders(id)   ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT
);

-- Lịch sử trạng thái đơn: mỗi lần đơn đổi trạng thái (kể cả lúc tạo) thêm 1 dòng, trong CÙNG transaction với việc đổi.
-- changed_by: người thực hiện (khách hoặc nhân viên). note: lý do hủy đơn.
CREATE TABLE order_status_history (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  order_id   INT NOT NULL,
  status     ENUM('Chờ xác nhận', 'Đã xác nhận', 'Đang giao', 'Hoàn thành', 'Đã hủy') NOT NULL,
  note       VARCHAR(255) NULL,
  changed_by INT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id)   REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (changed_by) REFERENCES users(id)
);
