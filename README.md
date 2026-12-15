# Mộc – Website bán hàng và quản lý đơn hàng

Đồ án môn học: website bán hàng có hai phía.

- **Khách hàng:** xem và tìm sản phẩm, quản lý giỏ hàng, đặt hàng, theo dõi và hủy đơn, quản lý tài khoản và địa chỉ nhận hàng.
- **Nhân viên:** quản lý danh mục, sản phẩm, nhập kho và tồn kho, xử lý đơn hàng, xem thống kê doanh thu.

Mọi dữ liệu (tài khoản, sản phẩm, giỏ hàng, đơn hàng, tồn kho) đều được đọc và ghi thật vào MySQL.

---

## 1. Công nghệ sử dụng

| Phần | Công nghệ |
|---|---|
| Frontend | ReactJS 19, Vite, JavaScript, React Router DOM, Axios, CSS thuần, Lucide React (icon), Recharts (biểu đồ) |
| Backend | Node.js, ExpressJS 5, RESTful API, JWT (`jsonwebtoken`), bcrypt, dotenv, multer (upload ảnh) |
| Database | MySQL 8, thư viện `mysql2` (viết SQL thuần, có khóa ngoại và transaction) |

---

## 2. Cấu trúc thư mục

```text
Web ban hang/
├── database/
│   ├── schema.sql            # Tạo database shop_db và 15 bảng
│   └── seed.sql              # Dữ liệu mẫu (tài khoản, sản phẩm, phiếu nhập, đơn hàng, đánh giá)
│
├── backend/
│   ├── server.js             # Khởi tạo Express, gắn các route, xử lý lỗi chung
│   ├── config/db.js          # Pool kết nối MySQL (đọc thông tin từ .env)
│   ├── middleware/
│   │   ├── auth.js           # requireLogin (kiểm tra JWT), requireRole (phân quyền), optionalLogin
│   │   └── upload.js         # Cấu hình upload ảnh sản phẩm
│   ├── routes/               # Khai báo URL API và middleware cho từng nhóm
│   ├── controllers/          # Xử lý nghiệp vụ và câu lệnh SQL cho từng nhóm
│   ├── utils/helpers.js      # Hàm transaction(), httpError(), các regex kiểm tra dữ liệu
│   ├── utils/pricing.js      # Quy tắc phí vận chuyển và mã giảm giá
│   ├── utils/locations.js    # Tra cứu tỉnh/thành, phường/xã theo mã
│   ├── utils/mailer.js       # Gửi email (SMTP thật hoặc hộp thư thử nghiệm Ethereal)
│   ├── utils/emails.js       # Nội dung các email: xác nhận đơn, đổi trạng thái, đặt lại mật khẩu
│   ├── data/vn-units.json    # 34 tỉnh/thành, 3.321 phường/xã (nguồn và giấy phép: data/SOURCE.md)
│   ├── uploads/              # Ảnh sản phẩm (ảnh chụp thật, CC0; nguồn ghi trong CREDITS.md)
│   ├── .env.example          # Mẫu file cấu hình
│   └── package.json
│
├── frontend/
│   ├── index.html
│   ├── vite.config.js        # Proxy /api và /uploads sang backend (cổng 5000)
│   ├── public/               # favicon, ảnh thay thế
│   └── src/
│       ├── main.jsx          # Điểm khởi động React, bọc các Provider
│       ├── App.jsx           # Khai báo toàn bộ route của website
│       ├── styles.css        # Toàn bộ giao diện
│       ├── services/api.js   # Axios dùng chung: tự gắn JWT, xử lý hết phiên đăng nhập
│       ├── context/          # Auth (người dùng), Cart (giỏ MySQL + giỏ tạm), Wishlist, Toast, Confirm
│       ├── layouts/          # Khung trang khách hàng, trang quản lý, trang đăng nhập
│       ├── components/       # Thành phần dùng lại: Modal, ProductCard, QuantityInput, ...
│       ├── pages/            # Các trang khách hàng
│       ├── pages/admin/      # Các trang quản lý của nhân viên
│       └── utils/            # Định dạng tiền/ngày, kiểm tra dữ liệu form, xuất CSV
│
├── .gitignore
└── README.md
```

---

## 3. Cài đặt và chạy

### Yêu cầu

- Node.js **20.19 trở lên** (đã thử với Node 24).
- MySQL **8.0**.

### Bước 1. Tạo database

Mở terminal tại thư mục gốc của project và chạy:

```bash
mysql -u root -p < database/schema.sql
mysql -u root -p shop_db < database/seed.sql
```

Hoặc dùng **MySQL Workbench**: mở và chạy lần lượt `schema.sql`, sau đó `seed.sql`.

> `schema.sql` sẽ **xóa và tạo lại** database `shop_db`. Muốn đưa dữ liệu về trạng thái ban đầu, chỉ cần chạy lại hai file trên.

### Bước 2. Cấu hình file `.env` cho backend

Sao chép file mẫu:

```bash
cd backend
cp .env.example .env        # Windows (cmd): copy .env.example .env
```

Mở `backend/.env` và điền thông tin máy của bạn:

```env
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=mat_khau_mysql_cua_ban
DB_NAME=shop_db
JWT_SECRET=mot_chuoi_dai_ngau_nhien_bat_ky
JWT_EXPIRES_IN=1d
FRONTEND_URL=http://localhost:5173
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
MAIL_FROM=Mộc <no-reply@moc.vn>
```

- `JWT_SECRET` là chuỗi bí mật dùng để ký token đăng nhập. Có thể tạo nhanh bằng lệnh:
  `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
- File `.env` đã nằm trong `.gitignore`, không được đưa lên Git.
- **Email** (các dòng `SMTP_*`, có thể bỏ trống):
  - Để trống `SMTP_HOST`: backend tự tạo một hộp thư thử nghiệm **Ethereal**. Email **không** tới người nhận thật; mỗi lần gửi, terminal backend in ra một dòng `Xem: https://ethereal.email/message/...`, mở link đó để xem email (kể cả link đặt lại mật khẩu). Cần có Internet.
  - Muốn gửi thật bằng Gmail: bật xác minh 2 bước, tạo **mật khẩu ứng dụng**, rồi điền `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_USER=<gmail>`, `SMTP_PASS=<mật khẩu ứng dụng>`.
  - `FRONTEND_URL` dùng để tạo link trong email (mặc định `http://localhost:5173`).

### Bước 3. Cài thư viện

```bash
cd backend
npm install

cd ../frontend
npm install
```

### Bước 4. Chạy backend

```bash
cd backend
npm run dev        # tự khởi động lại khi sửa code (hoặc: npm start)
```

Khi thấy dòng `Backend chạy tại http://localhost:5000` là backend đã sẵn sàng.

### Bước 5. Chạy frontend

Mở **một terminal khác**:

```bash
cd frontend
npm run dev
```

Truy cập website tại **http://localhost:5173**.

Frontend gọi API qua đường dẫn `/api/...`. Vite tự chuyển các request này sang backend ở cổng 5000, nên phải chạy backend trước.

---

## 4. Tài khoản mẫu

Mật khẩu của tất cả tài khoản mẫu: **`123456`**

| Vai trò | Email | Họ tên | Ghi chú |
|---|---|---|---|
| Nhân viên | `nhanvien@moc.vn` | Lê Văn Bình | Đăng nhập xong vào thẳng trang quản lý |
| Khách hàng | `an.nguyen@example.com` | Nguyễn Minh An | Có 2 địa chỉ, giỏ hàng sẵn 2 sản phẩm, 3 sản phẩm yêu thích, nhiều đơn ở các trạng thái; đã nhận "Sổ tay giấy kraft A5" nhưng chưa đánh giá (để thử form đánh giá) |
| Khách hàng | `ha.tran@example.com` | Trần Thu Hà | Có đơn "Đã xác nhận" (dùng để thử: không hủy được), đơn này dùng mã VIP50 |
| Khách hàng | `minh.le@example.com` | Lê Hoàng Minh | |

Tài khoản nhân viên đầu tiên có sẵn trong seed; nhân viên tạo thêm tài khoản nhân viên khác ở trang **Tài khoản**. Người dùng tự đăng ký luôn là khách hàng: backend bỏ qua trường `role` nếu frontend gửi lên.

**Dữ liệu mẫu gồm:**
- 5 danh mục và 68 sản phẩm có ảnh chụp thật. Trong đó:
  - 2 sản phẩm ngừng kinh doanh (AO-004 và GD-004); AO-004 vẫn xuất hiện trong đơn cũ DH000001;
  - VP-013 chưa nhập hàng (hết hàng) và vài sản phẩm tồn thấp, để thử cảnh báo trong trang Kho hàng.
- 69 phiếu nhập kho.
- 5 mã giảm giá để thử đủ trường hợp:

  | Mã | Ưu đãi | Ghi chú |
  |---|---|---|
  | `CHAOMUNG` | Giảm 20.000 ₫, đơn từ 200.000 ₫ | Đang dùng trong đơn DH000012 (chờ xác nhận): hủy đơn sẽ trả lại lượt |
  | `GIAM10` | Giảm 10%, tối đa 50.000 ₫, đơn từ 300.000 ₫ | Không giới hạn lượt |
  | `VIP50` | Giảm 50.000 ₫, đơn từ 500.000 ₫ | Chỉ 1 lượt và đã dùng: báo "hết lượt" |
  | `HE2026` | Giảm 15% | Đã hết hạn |
  | `TAMNGUNG` | Giảm 30.000 ₫ | Nhân viên đã tạm ngưng |
- 12 đánh giá (đều của khách đã nhận hàng nên có nhãn "Đã mua hàng") và ảnh phụ cho 5 sản phẩm (AO-001, QU-002, GD-002, VP-008, VP-011).
- 13 đơn hàng thuộc đủ 5 trạng thái. Sản phẩm QU-003 chỉ còn 1, dùng để thử trường hợp đặt vượt tồn kho.

Ảnh sản phẩm là ảnh chụp thật lấy từ Rawpixel và StockSnap (qua Openverse), giấy phép **CC0**: dùng tự do, không bắt buộc ghi nguồn. Danh sách nguồn từng ảnh nằm trong `backend/uploads/CREDITS.md`. Ảnh banner trang chủ (`frontend/public/banner.webp`) là ảnh "Minimal clothes rack", CC0, nguồn https://www.rawpixel.com/image/3283850. Logo (`frontend/public/logo-mark.png`, `favicon.png`) được cắt từ file logo của nhóm.

---

## 5. Chức năng đã hoàn thành

### Khách hàng
- Trang chủ (`/`): giới thiệu cửa hàng, danh mục, sản phẩm bán chạy nhất (tính từ các đơn hoàn thành) và hàng mới về.
- Đăng ký, đăng nhập, đăng xuất (xác thực bằng JWT).
- Xem và sửa họ tên, số điện thoại.
- **Đổi mật khẩu** (trang Tài khoản): phải nhập đúng mật khẩu hiện tại; đổi xong các thiết bị khác đang đăng nhập bị đăng xuất.
- **Quên mật khẩu**: nhập email → nhận link đặt lại mật khẩu qua email (hết hạn sau 30 phút, chỉ dùng 1 lần).
- **Email thông báo**: khi đặt hàng (xác nhận đơn: sản phẩm, tiền, địa chỉ) và mỗi khi đơn đổi trạng thái (đã xác nhận, đang giao, hoàn thành, đã hủy); email báo khi mật khẩu bị thay đổi.
- Quản lý nhiều địa chỉ giao hàng: thêm, sửa, xóa, chọn địa chỉ mặc định. Địa chỉ chọn **Tỉnh/thành → Phường/xã** từ danh sách theo đơn vị hành chính mới (34 tỉnh, từ 01/07/2025), rồi nhập số nhà, tên đường.
- Trang sản phẩm (`/products`): xem sản phẩm đang kinh doanh; tìm theo tên, lọc theo danh mục, **khoảng giá**, **chỉ hàng còn**; sắp xếp mới nhất, bán chạy, giá tăng hoặc giảm; **phân trang** 12 sản phẩm/trang.
- Chi tiết sản phẩm: **nhiều ảnh**, bấm để **phóng to** (chuyển ảnh bằng phím ← →, Esc để đóng); điểm đánh giá; **sản phẩm liên quan** cùng danh mục.
- **Đánh giá sản phẩm** 1–5 sao kèm nhận xét: mọi khách hàng đã đăng nhập đều đánh giá được; đánh giá của người đã nhận hàng (có đơn Hoàn thành chứa sản phẩm) có nhãn **"Đã mua hàng"**; mỗi khách 1 đánh giá cho mỗi sản phẩm, có thể sửa. Khách chưa đăng nhập thấy link đăng nhập để đánh giá.
- **Danh sách yêu thích**: bấm tim ở thẻ sản phẩm hoặc trang chi tiết; xem lại, thêm nhanh vào giỏ tại `/wishlist`.
- **Giỏ hàng khi chưa đăng nhập**: lưu tạm trên trình duyệt (localStorage); khi đăng nhập được gộp vào giỏ của tài khoản. Muốn đặt hàng vẫn phải đăng nhập.
- Giỏ hàng của tài khoản (lưu trong database):
  - thêm sản phẩm; nếu sản phẩm đã có thì cộng dồn trên cùng một dòng;
  - tăng, giảm số lượng (tối thiểu 1, không vượt tồn kho);
  - xóa từng sản phẩm hoặc xóa toàn bộ;
  - hiển thị tạm tính.
- Đặt hàng: chọn địa chỉ, xem lại sản phẩm, số lượng, đơn giá; nhập **mã giảm giá** và **ghi chú**; xem tạm tính, **phí vận chuyển**, giảm giá, tổng tiền; sau đó xác nhận. Thanh toán khi nhận hàng (COD).
- Phí vận chuyển theo vùng của tỉnh nhận hàng (cửa hàng ở Hà Nội): Hà Nội 20.000 ₫, miền Bắc 30.000 ₫, miền Trung & Tây Nguyên 35.000 ₫, miền Nam 40.000 ₫; **miễn phí** khi tạm tính từ 500.000 ₫.
- Xem lịch sử đơn hàng, chi tiết và tiến trình trạng thái của từng đơn.
- Hủy đơn khi đơn còn ở trạng thái **Chờ xác nhận**; số lượng được hoàn lại kho.
- Xem lịch sử trạng thái của đơn (thời điểm từng bước; đơn bị cửa hàng hủy thì thấy lý do).

### Nhân viên
- Đổi mật khẩu: biểu tượng chìa khóa trên thanh trên cùng của trang quản lý.
- Trang tổng quan:
  - tổng doanh thu, tổng số đơn, số đơn chờ xác nhận, số đơn hoàn thành;
  - biểu đồ doanh thu theo ngày hoàn thành, có chọn khoảng ngày;
  - số đơn theo trạng thái;
  - top 5 sản phẩm bán chạy.
- Quản lý danh mục: thêm, sửa, **ẩn/hiện** (danh mục ẩn không hiện cho khách), **xóa** danh mục chưa có sản phẩm.
- Quản lý sản phẩm: thêm, sửa mã, tên, danh mục, ảnh, đơn giá, mô tả; thêm/xóa tối đa 6 ảnh phụ; bật hoặc tắt trạng thái kinh doanh.
- Mã giảm giá: tạo, sửa (giảm % có mức tối đa hoặc giảm số tiền cố định; đơn tối thiểu; tổng số lượt; ngày bắt đầu/hết hạn), tạm ngưng/bật lại; xem số lượt đã dùng và trạng thái (Đang áp dụng, Chưa bắt đầu, Hết lượt, Hết hạn, Tạm ngưng).
- Kho hàng: xem tồn kho hiện tại (có cảnh báo sắp hết hoặc hết hàng), tạo phiếu nhập, tạo **phiếu điều chỉnh kho** (giảm do hỏng/mất, tăng/giảm theo kiểm kê, bắt buộc ghi lý do), xem lịch sử nhập + điều chỉnh của từng sản phẩm; **xuất CSV** tồn kho.
- Tài khoản:
  - danh sách khách hàng: số đơn, tổng chi (đơn hoàn thành), tìm theo tên/email/số điện thoại, bấm số đơn để xem các đơn của khách; **xuất CSV**;
  - **tạo tài khoản nhân viên**;
  - **khóa / mở khóa** tài khoản (không tự khóa chính mình).
- Quản lý đơn hàng:
  - danh sách đơn; lọc theo trạng thái, tìm theo mã đơn, lọc theo ngày đặt;
  - xem chi tiết đơn;
  - chuyển trạng thái theo đúng thứ tự Chờ xác nhận → Đã xác nhận → Đang giao → Hoàn thành;
  - **hủy đơn kèm lý do** khi đơn chưa hoàn thành (hàng được hoàn kho, khách thấy lý do và nhận email);
  - xem **lịch sử trạng thái**: ai đổi, lúc nào, lý do hủy;
  - **xuất CSV** danh sách đơn đang lọc.

### Phân quyền
- Backend kiểm tra quyền thật bằng middleware:
  - chưa đăng nhập → **401**;
  - sai vai trò → **403**;
  - truy cập đơn hàng hoặc địa chỉ của người khác → **404**;
  - tài khoản bị khóa → không đăng nhập được, token đang dùng bị từ chối ngay ở request kế tiếp.
- Frontend chỉ ẩn những trang không có quyền: khách hàng không vào được `/admin`, nhân viên không mua hàng.

---

## 6. Các nghiệp vụ quan trọng

### Đặt hàng (transaction)
File `backend/controllers/order.controller.js`, hàm `placeOrder`. Toàn bộ các bước dưới đây nằm trong **một transaction**:

1. Kiểm tra đăng nhập (middleware) và địa chỉ có thuộc về khách hàng không.
2. Lấy giỏ hàng kèm thông tin sản phẩm bằng `SELECT ... FOR UPDATE`. Câu lệnh này **khóa các dòng sản phẩm**, nên hai người không thể cùng mua món hàng cuối cùng.
3. Kiểm tra từng sản phẩm còn kinh doanh không và còn đủ tồn kho không. Nếu có lỗi: rollback và trả về **409** kèm danh sách sản phẩm cần điều chỉnh.
4. Lấy **giá hiện tại từ database** để tính tổng tiền. Giá hoặc tổng tiền do frontend gửi lên đều bị bỏ qua.
5. Tạo đơn hàng, lưu **bản sao thông tin người nhận và địa chỉ**. Nhờ vậy khách sửa địa chỉ sau này cũng không làm đổi đơn cũ.
6. Lưu chi tiết đơn kèm **đơn giá tại thời điểm đặt** (`unit_price`).
7. Trừ tồn kho, xóa giỏ hàng, sau đó commit.

Chỉ cần một bước lỗi, toàn bộ thay đổi sẽ bị rollback.

### Hủy đơn và hoàn kho đúng một lần
Hàm `cancel`, cũng nằm trong transaction, dùng chung cho khách và nhân viên:

```sql
UPDATE orders SET status = 'Đã hủy'
WHERE id = ? AND (? OR user_id = ?) AND status IN (?)
```

- Khách: chỉ đơn của mình (`user_id`), trạng thái cho phép chỉ có "Chờ xác nhận".
- Nhân viên: mọi đơn, trạng thái cho phép là "Chờ xác nhận", "Đã xác nhận", "Đang giao"; **bắt buộc có lý do**.

Chỉ khi câu lệnh này đổi được đúng **1 dòng** thì hệ thống mới cộng lại tồn kho và trả lượt mã giảm giá. Lần hủy thứ hai, hoặc hai lệnh hủy gửi cùng lúc, sẽ không còn dòng nào ở trạng thái được phép, nên kho không bị hoàn lần nữa.

### Lịch sử trạng thái đơn
Bảng `order_status_history`: mỗi lần đơn đổi trạng thái (đặt, xác nhận, giao, hoàn thành, hủy) thêm 1 dòng gồm trạng thái, người thực hiện, thời điểm, lý do (nếu hủy). Dòng lịch sử được ghi **trong cùng transaction** với việc đổi trạng thái (hàm `addHistory` trong `order.controller.js`), nên không bao giờ có trạng thái mới mà thiếu lịch sử. Khách xem đơn chỉ thấy "Cửa hàng", không thấy tên nhân viên.

### Điều chỉnh kho
`adjustment.controller.js`: phiếu `DCxxxxxx` có `change_qty` mang dấu (âm = giảm, dương = tăng) và lý do bắt buộc. Trong transaction: khóa dòng sản phẩm bằng `SELECT ... FOR UPDATE`, kiểm tra tồn kho sau điều chỉnh không âm, rồi ghi phiếu và cập nhật tồn kho. Phiếu nhập và phiếu điều chỉnh đều không bị xóa, nên luôn có: **tồn kho = tổng nhập + tổng điều chỉnh − tổng đã bán (đơn chưa hủy)**.

### Khóa tài khoản, ẩn/xóa danh mục
- `users.is_active = 0`: `login` trả 403; `requireLogin` đọc cột này ở mỗi request nên tài khoản đang đăng nhập cũng bị chặn ngay. Đơn hàng cũ vẫn giữ nguyên.
- Danh mục chỉ **ẩn** được khi không còn sản phẩm đang kinh doanh, và chỉ **xóa** được khi chưa có sản phẩm nào (kể cả sản phẩm ngừng kinh doanh). Nhờ vậy không có sản phẩm đang bán nằm trong danh mục ẩn, và sản phẩm/đơn cũ không bị mất danh mục.
- **Xuất CSV** làm ở frontend (`utils/csv.js`) từ chính dữ liệu API vừa trả về, có BOM UTF-8 để Excel hiển thị đúng tiếng Việt.

### Nhập kho
Hàm `create` trong `import.controller.js`. Trong một transaction, hệ thống ghi phiếu nhập (mã `PNxxxxxx`) rồi tăng tồn kho của sản phẩm. Phiếu nhập không bao giờ bị xóa, nên luôn giữ được lịch sử.

### Thống kê
File `stats.controller.js`. Doanh thu và top sản phẩm bán chạy **chỉ tính các đơn "Hoàn thành"**, dựa trên `order_details`. Doanh thu theo ngày được nhóm theo `completed_at` (ngày hoàn thành đơn).

### Phí vận chuyển và mã giảm giá
File `backend/utils/pricing.js` chứa toàn bộ quy tắc tính tiền; `order.controller.js` có hàm `prepareOrder` dùng chung cho:
- `POST /orders/preview`: trang đặt hàng hỏi backend số tiền (không ghi gì vào CSDL), nên khách thấy đúng con số sẽ bị tính;
- `POST /orders`: đặt hàng thật, trong transaction.

Khi đặt hàng thật:
1. Dòng mã giảm giá được khóa bằng `SELECT ... FOR UPDATE` như các dòng sản phẩm. Hai người cùng dùng lượt cuối của một mã thì chỉ một người thành công.
2. Kiểm tra mã: đang bật, đã đến ngày bắt đầu, chưa hết hạn (so sánh bằng `NOW()` của MySQL), còn lượt, tạm tính đủ mức tối thiểu.
3. `total_amount = subtotal + shipping_fee - discount_amount`; cả 4 số và mã được lưu vào đơn, nên sửa mã sau này không đổi đơn cũ.
4. Tăng `coupons.used_count`.

Khi hủy đơn: trong cùng transaction hoàn kho, nếu đơn có mã thì giảm `used_count` (cũng chỉ chạy 1 lần nhờ điều kiện `status = 'Chờ xác nhận'`).

Doanh thu ở trang thống kê = tổng `total_amount` của các đơn hoàn thành, tức số tiền khách thực trả (đã trừ giảm giá, gồm phí vận chuyển).

### Địa chỉ theo đơn vị hành chính
Bảng `addresses` lưu `province_code`, `ward_code`, `street`. Backend kiểm tra mã tỉnh có trong danh mục và phường/xã **thuộc đúng tỉnh đó** (`utils/locations.js`). Khi đặt hàng, địa chỉ được ghép thành chuỗi đầy đủ và sao chép vào đơn.

### Đánh giá, yêu thích, giỏ tạm
- `review.controller.js`: chỉ cần đăng nhập với vai trò khách hàng là đánh giá được (nhân viên không đánh giá). Nhãn "Đã mua hàng" (`verified`) được tính bằng `EXISTS` ngay trong câu SQL đọc đánh giá: người viết có đơn **Hoàn thành** chứa sản phẩm hay không. Bảng `reviews` có UNIQUE(`product_id`, `user_id`) nên gửi lại = cập nhật (`ON DUPLICATE KEY UPDATE`). Điểm trung bình được tính bằng `AVG(rating)` khi đọc, không lưu cột riêng.
- `wishlist.controller.js`: khóa chính (`user_id`, `product_id`) nên mỗi sản phẩm chỉ thích 1 lần; mọi truy vấn lọc theo `user_id` lấy từ token.
- `frontend/src/context/CartContext.jsx`: chưa đăng nhập thì giỏ nằm trong localStorage, chỉ lưu id + số lượng; giá và tồn kho luôn đọc lại từ server (`GET /products?ids=`). Khi đăng nhập, từng dòng được gửi lên `POST /cart` (backend vẫn kiểm tra tồn kho như bình thường), dòng nào không hợp lệ thì bỏ qua và báo cho khách.

### Mật khẩu và email
- **Đổi mật khẩu** (`PUT /auth/password`): kiểm tra mật khẩu hiện tại bằng bcrypt, lưu mật khẩu mới đã băm và `users.password_changed_at = NOW()`.
- **Đăng xuất các thiết bị khác:** JWT không lưu ở server nên không "thu hồi" được trực tiếp. Thay vào đó `middleware/auth.js` so sánh thời điểm cấp token (`iat`) với `password_changed_at`: token cấp **trước** lần đổi mật khẩu bị từ chối (401). Thiết bị vừa đổi mật khẩu nhận token mới nên vẫn đăng nhập.
- **Quên mật khẩu** (`auth.controller.js`):
  1. `POST /auth/forgot-password` luôn trả **cùng một thông báo**, dù email có đăng ký hay không, để không lộ email nào là khách hàng.
  2. Nếu email tồn tại: sinh token ngẫu nhiên 32 byte, chỉ lưu **mã băm SHA-256** vào bảng `password_resets` (lộ database cũng không dùng được link), hạn 30 phút; mỗi tài khoản tối đa 1 email/phút.
  3. `POST /auth/reset-password` chạy trong **transaction**: tìm token chưa dùng, chưa hết hạn (`FOR UPDATE`), đổi mật khẩu, đánh dấu token này **và mọi token khác** của tài khoản là đã dùng.
- **Gửi email** (`utils/mailer.js`): gửi **sau khi** transaction đã commit và chạy nền. Email lỗi (vd mất mạng) chỉ ghi log, **không** làm hỏng việc đặt hàng hay cập nhật trạng thái. Dữ liệu người dùng nhập (tên, địa chỉ, ghi chú) được escape trước khi đưa vào email.

### Không xóa dữ liệu lịch sử
- Không có chức năng xóa sản phẩm. Khóa ngoại `order_details → products` dùng `ON DELETE RESTRICT`; sản phẩm thôi bán thì chuyển sang "ngừng kinh doanh".
- Đơn hàng và phiếu nhập không bao giờ bị xóa.

---

## 7. Thiết kế database

15 bảng:

| Bảng | Nội dung |
|---|---|
| `users` | Tài khoản; email là UNIQUE; `role` là `customer` hoặc `staff`; mật khẩu băm bằng bcrypt; `password_changed_at` (lần đổi mật khẩu gần nhất); `is_active` (khóa tài khoản) |
| `password_resets` | Yêu cầu đặt lại mật khẩu: mã băm của token (UNIQUE), hạn dùng, thời điểm đã dùng |
| `addresses` | Địa chỉ nhận hàng: `province_code`, `ward_code` (mã hành chính), `street`; có cờ `is_default` |
| `categories` | Danh mục; tên là UNIQUE; `is_active` (ẩn/hiện) |
| `products` | Sản phẩm; mã là UNIQUE; có `is_active` (đang/ngừng kinh doanh) và `stock` (tồn kho) |
| `stock_imports` | Lịch sử nhập kho: mã phiếu, sản phẩm, số lượng, ngày nhập, nhân viên |
| `stock_adjustments` | Phiếu điều chỉnh kho: mã phiếu, sản phẩm, số lượng có dấu, lý do, nhân viên |
| `cart_items` | Giỏ hàng; UNIQUE(`user_id`, `product_id`) nên mỗi sản phẩm chỉ có một dòng |
| `product_images` | Ảnh phụ của sản phẩm (ảnh chính vẫn là `products.image_url`) |
| `reviews` | Đánh giá 1–5 sao; UNIQUE(`product_id`, `user_id`) |
| `wishlists` | Sản phẩm yêu thích; khóa chính (`user_id`, `product_id`) |
| `orders` | Đơn hàng: mã đơn, trạng thái, bản sao địa chỉ, ghi chú, `subtotal`, `shipping_fee`, `discount_amount`, `coupon_id`/`coupon_code`, `total_amount`, `completed_at` |
| `coupons` | Mã giảm giá: mã (UNIQUE), loại (%/số tiền), giá trị, giảm tối đa, đơn tối thiểu, số lượt, đã dùng, thời hạn, bật/tắt |
| `order_details` | Chi tiết đơn: sản phẩm, số lượng, `unit_price` (giá lúc đặt) |
| `order_status_history` | Lịch sử trạng thái đơn: trạng thái, người thực hiện, thời điểm, lý do |

Quan hệ chính:
- `users` 1–n `addresses`, `cart_items`, `orders`, `reviews`, `wishlists`, `password_resets`;
- `categories` 1–n `products`;
- `products` 1–n `stock_imports`, `stock_adjustments`, `order_details`, `product_images`, `reviews`, `wishlists`;
- `orders` 1–n `order_details`, `order_status_history`;
- `coupons` 1–n `orders`.

---

## 8. Danh sách API

Mọi API có tiền tố `/api`. API cần đăng nhập phải gửi header `Authorization: Bearer <token>`.

| Phương thức | Đường dẫn | Quyền | Mô tả |
|---|---|---|---|
| POST | `/auth/register` | Công khai | Đăng ký khách hàng |
| POST | `/auth/login` | Công khai | Đăng nhập, trả về token |
| GET / PUT | `/auth/me` | Đã đăng nhập | Xem / sửa thông tin cá nhân |
| PUT | `/auth/password` | Đã đăng nhập | Đổi mật khẩu, trả về token mới |
| POST | `/auth/forgot-password` | Công khai | Gửi email chứa link đặt lại mật khẩu |
| POST | `/auth/reset-password` | Công khai | Đặt mật khẩu mới bằng token trong link |
| GET | `/locations/provinces`, `/locations/provinces/:code/wards` | Công khai | Danh sách tỉnh/thành, phường/xã |
| GET / POST | `/addresses` | Khách hàng | Danh sách / thêm địa chỉ (`province_code`, `ward_code`, `street`) |
| PUT / DELETE | `/addresses/:id` | Khách hàng | Sửa / xóa địa chỉ |
| PATCH | `/addresses/:id/default` | Khách hàng | Đặt làm địa chỉ mặc định |
| GET | `/categories` | Công khai | Danh sách danh mục đang hiện |
| GET | `/categories/manage` | Nhân viên | Tất cả danh mục (cả danh mục ẩn), số sản phẩm |
| POST / PUT | `/categories`, `/categories/:id` | Nhân viên | Thêm / sửa danh mục |
| PATCH / DELETE | `/categories/:id/status`, `/categories/:id` | Nhân viên | Ẩn/hiện / xóa danh mục |
| GET | `/products?q=&category_id=&sort=&min_price=&max_price=&in_stock=1&ids=&page=&limit=` | Công khai | Sản phẩm đang kinh doanh (tìm, lọc; `sort` = `newest`, `best_selling`, `price_asc`, `price_desc`). Có `limit` thì phân trang và trả thêm `pagination` |
| GET | `/products/:id` | Công khai | Chi tiết sản phẩm, kèm `images` (ảnh phụ), `avg_rating`, `review_count` |
| GET | `/products/:id/reviews` | Công khai | Danh sách đánh giá (mỗi đánh giá có `verified` = đã mua hàng); nếu khách đăng nhập thì kèm `can_review`, `my_review` |
| POST | `/products/:id/reviews` | Khách hàng | Viết / sửa đánh giá |
| POST / DELETE | `/products/:id/images`, `/products/:id/images/:imageId` | Nhân viên | Thêm / xóa ảnh phụ |
| GET | `/products/manage`, `/products/manage/:id` | Nhân viên | Tất cả sản phẩm, kể cả ngừng kinh doanh |
| POST / PUT | `/products`, `/products/:id` | Nhân viên | Thêm / sửa sản phẩm (multipart, có ảnh) |
| PATCH | `/products/:id/status` | Nhân viên | Bật / tắt kinh doanh |
| GET / POST | `/imports?product_id=` | Nhân viên | Lịch sử nhập / tạo phiếu nhập |
| GET / POST | `/adjustments?product_id=` | Nhân viên | Lịch sử / tạo phiếu điều chỉnh kho (`change_qty`, `reason`) |
| GET | `/users?role=customer\|staff&q=` | Nhân viên | Danh sách khách hàng (số đơn, tổng chi) hoặc nhân viên |
| POST | `/users` | Nhân viên | Tạo tài khoản nhân viên |
| PATCH | `/users/:id/status` | Nhân viên | Khóa / mở khóa tài khoản |
| GET / POST / DELETE | `/cart` | Khách hàng | Xem / thêm sản phẩm / xóa toàn bộ giỏ |
| PUT / DELETE | `/cart/:productId` | Khách hàng | Đổi số lượng / xóa một sản phẩm |
| GET / POST | `/wishlist` | Khách hàng | Danh sách yêu thích / thích sản phẩm |
| DELETE | `/wishlist/:productId` | Khách hàng | Bỏ thích |
| POST | `/orders/preview` | Khách hàng | Xem trước tạm tính, phí ship, giảm giá, tổng (`address_id`, `coupon_code`) |
| POST | `/orders` | Khách hàng | Đặt hàng (chỉ gửi `address_id`, `coupon_code`, `note`) |
| GET | `/orders?status=&code=&from=&to=&user_id=` | Đã đăng nhập | Khách: đơn của mình. Nhân viên: tất cả đơn, có bộ lọc |
| GET | `/orders/:id` | Đã đăng nhập | Chi tiết đơn kèm lịch sử trạng thái (khách chỉ xem được đơn của mình) |
| PATCH | `/orders/:id/cancel` | Đã đăng nhập | Khách: hủy đơn đang chờ xác nhận. Nhân viên: hủy đơn chưa hoàn thành, bắt buộc `reason` |
| PATCH | `/orders/:id/status` | Nhân viên | Chuyển sang trạng thái tiếp theo |
| GET | `/stats?from=&to=` | Nhân viên | Số liệu thống kê |
| GET / POST | `/coupons` | Nhân viên | Danh sách / tạo mã giảm giá |
| PUT | `/coupons/:id` | Nhân viên | Sửa mã |
| PATCH | `/coupons/:id/status` | Nhân viên | Tạm ngưng / bật lại mã |

---

## 9. Kịch bản demo gợi ý

1. **Đặt vượt tồn kho:** "Quần short vải" (QU-003) chỉ còn 1.
   - Mở hai trình duyệt (hoặc một cửa sổ ẩn danh), đăng nhập `an.nguyen@example.com` và `ha.tran@example.com`, cả hai cùng thêm QU-003 vào giỏ.
   - An mở sẵn trang đặt hàng nhưng chưa bấm. Hà đặt hàng xong thì An mới bấm "Xác nhận đặt hàng": hệ thống báo sản phẩm không đủ hàng (còn 0); đơn của An không được tạo và kho không bị trừ.
   - Nếu lúc này An quay lại giỏ hàng, dòng QU-003 được đánh dấu lỗi và nút đặt hàng bị khóa.
2. **Hủy đơn:** Hà vào đơn vừa đặt và bấm hủy. Đăng nhập nhân viên, mở **Kho hàng**: tồn kho của QU-003 đã được hoàn lại thành 1.
3. Đăng nhập `ha.tran@example.com`, mở đơn DH000011 ("Đã xác nhận"): không có nút hủy.
4. Đăng nhập nhân viên. Ngừng kinh doanh một sản phẩm: sản phẩm biến mất khỏi trang khách, nhưng vẫn hiển thị trong các đơn cũ.
5. Đổi giá một sản phẩm đã từng được đặt: chi tiết đơn cũ vẫn giữ giá lúc đặt.
6. Chuyển một đơn đến "Hoàn thành": doanh thu và top sản phẩm trên trang **Tổng quan** tăng tương ứng.
7. **Giỏ tạm:** chưa đăng nhập, thêm vài sản phẩm vào giỏ → vào giỏ bấm "Đăng nhập để đặt hàng" → đăng nhập xong được đưa thẳng tới trang đặt hàng, giỏ đã được gộp.
8. **Đánh giá:** chưa đăng nhập, mở một sản phẩm: chỉ thấy link "Đăng nhập để viết đánh giá". Đăng nhập Hà, mở "Sổ tay giấy kraft A5" (Hà chưa mua) → viết đánh giá: đánh giá hiện **không** có nhãn "Đã mua hàng". Đăng nhập An (đã nhận sản phẩm này) → đánh giá có nhãn "Đã mua hàng".
9. **Mã giảm giá:** An đặt hàng với `GIAM10` → nhân viên mở **Mã giảm giá** thấy "Đã dùng" tăng 1. An hủy đơn đó → lượt được trả lại. Thử `HE2026`, `VIP50`, `TAMNGUNG` để xem từng thông báo lỗi.
10. **Phí vận chuyển:** ở trang đặt hàng, đổi giữa địa chỉ Hà Nội và một địa chỉ ở tỉnh khác (thêm ngay tại trang), phí vận chuyển đổi theo vùng; thêm hàng cho tạm tính từ 500.000 ₫ thì miễn phí.
11. **Đổi mật khẩu:** mở hai trình duyệt cùng đăng nhập `ha.tran@example.com`. Ở trình duyệt 1 vào **Tài khoản** → đổi mật khẩu. Trình duyệt 2 bấm sang trang khác: bị đưa về trang đăng nhập; trình duyệt 1 vẫn dùng bình thường.
12. **Quên mật khẩu:** đăng xuất → "Quên mật khẩu?" → nhập `minh.le@example.com`. Xem terminal backend, mở link `Xem: https://ethereal.email/...`, bấm "Đặt lại mật khẩu" trong email → đặt mật khẩu mới → đăng nhập. Mở lại link cũ: báo link không hợp lệ.
13. **Email đơn hàng:** đặt một đơn, rồi nhân viên xác nhận đơn đó: terminal backend in link xem email xác nhận đơn và email đổi trạng thái.
14. **Lịch sử và hủy đơn có lý do:** nhân viên mở DH000011 → "Hủy đơn hàng" → nhập lý do. Xem khung **Lịch sử đơn hàng**, mở **Kho hàng** thấy QU-003 được hoàn. Đăng nhập Hà mở đơn đó: thấy "bị hủy bởi cửa hàng" và lý do. DH000007 trong seed là ví dụ có sẵn.
15. **Điều chỉnh kho:** **Kho hàng** → chọn "Cốc sứ trắng 350ml" → tab "Điều chỉnh" → giảm 2, lý do "Vỡ". Thử giảm nhiều hơn tồn kho: bị từ chối.
16. **Khóa tài khoản:** mở 2 trình duyệt, 1 đăng nhập Hà, 1 đăng nhập nhân viên. Nhân viên vào **Tài khoản** → khóa Hà. Bên Hà bấm sang trang khác: bị đưa về trang đăng nhập với thông báo bị khóa. Mở khóa lại.
17. **Danh mục:** "Giày dép" trong seed đang ẩn → khách không thấy. Thử ẩn "Áo" → bị từ chối vì còn sản phẩm đang bán. Hiện lại hoặc xóa "Giày dép".

---

## 10. Xử lý sự cố thường gặp

| Hiện tượng | Cách xử lý |
|---|---|
| Backend báo `Access denied for user` | Sai `DB_USER` hoặc `DB_PASSWORD` trong `backend/.env` |
| Backend báo `Unknown database 'shop_db'` | Chưa chạy `database/schema.sql` |
| Backend báo `EADDRINUSE` | Cổng 5000 đang bị chương trình khác dùng: tắt chương trình đó hoặc đổi `PORT` (nếu đổi thì sửa cả `frontend/vite.config.js`) |
| Website báo lỗi kết nối hoặc không tải được sản phẩm | Backend chưa chạy: chạy `npm run dev` trong thư mục `backend` trước |
| Bị đăng xuất bất ngờ | Token hết hạn sau 1 ngày (`JWT_EXPIRES_IN`), hoặc mật khẩu vừa được đổi ở thiết bị khác: đăng nhập lại |
| Không thấy email / terminal báo `[Email] ... thất bại` | Máy không có Internet (Ethereal cần mạng) hoặc sai `SMTP_*`. Đơn hàng vẫn được tạo bình thường, chỉ là không gửi được email |
