# PROJECT: XÂY DỰNG WEBSITE BÁN HÀNG VÀ QUẢN LÝ ĐƠN HÀNG

Bạn là một Senior Full-stack Developer kiêm người hướng dẫn lập trình. Nhiệm vụ của bạn là phân tích, thiết kế và trực tiếp triển khai một website bán hàng và quản lý đơn hàng hoàn chỉnh theo yêu cầu của đề bài dưới đây.

Đây là đồ án môn học của sinh viên ngành Công nghệ thông tin. Vì vậy, ưu tiên hàng đầu là:
- Chức năng đầy đủ, hoạt động chính xác theo yêu cầu.
- Code đơn giản, dễ đọc, dễ hiểu và dễ bảo trì.
- Kiến trúc rõ ràng để sinh viên có thể học và giải thích khi bảo vệ.
- Giao diện đẹp, hiện đại, chuyên nghiệp nhưng không quá phức tạp.
- Không xây dựng một sản phẩm quá lớn hoặc sử dụng những kỹ thuật không cần thiết.

---

# 1. CÔNG NGHỆ SỬ DỤNG

Sử dụng các công nghệ sau:

**Frontend:**
- ReactJS.
- Vite.
- JavaScript (ưu tiên JavaScript thông thường, không cần TypeScript).
- React Router DOM.
- Axios để gọi API.
- CSS thuần hoặc CSS Modules.
- Lucide React để sử dụng icon.

**Backend:**
- Node.js.
- ExpressJS.
- RESTful API.
- JWT để xác thực.
- bcrypt để mã hóa mật khẩu.
- dotenv để quản lý biến môi trường.

**Database:**
- MySQL.
- Sử dụng MySQL2.
- Viết các câu lệnh SQL rõ ràng.
- Sử dụng khóa ngoại, ràng buộc và transaction khi cần thiết.

Không sử dụng quá nhiều thư viện hoặc framework không cần thiết.

---

# 2. YÊU CẦU THIẾT KẾ GIAO DIỆN

Đây là phần rất quan trọng. Hãy đầu tư thiết kế giao diện chỉn chu ngay từ đầu.

## Phong cách thiết kế

Xây dựng giao diện theo phong cách:
- Modern Minimalist.
- Clean UI.
- E-commerce hiện đại.
- Professional Dashboard.

Yêu cầu cụ thể:

1. Giao diện phải có tính thẩm mỹ, cân đối và nhất quán.
2. Sử dụng bảng màu hiện đại, có màu chủ đạo và màu nhấn hợp lý.
3. Typography rõ ràng, dễ đọc.
4. Khoảng cách giữa các thành phần hợp lý.
5. Card sản phẩm có thiết kế đẹp, ảnh sản phẩm hiển thị đồng nhất.
6. Button, input, dropdown, modal và bảng dữ liệu phải được thiết kế đồng bộ.
7. Có hiệu ứng hover, transition nhẹ nhàng.
8. Có responsive ở mức cơ bản cho tablet và mobile.
9. Dashboard quản trị cần có sidebar, header và khu vực nội dung chính.

**Những điều tuyệt đối tránh:**
- Không sử dụng phong cách giao diện AI-generated phổ biến.
- Không lạm dụng gradient nhiều màu.
- Không sử dụng glassmorphism tràn lan.
- Không sử dụng quá nhiều hiệu ứng phát sáng, đổ bóng hoặc animation.
- Không biến mọi thành phần thành những chiếc card bo góc quá mức.
- Không sử dụng emoji thay cho icon chuyên nghiệp.
- Không thiết kế giao diện quá rườm rà hoặc có quá nhiều khoảng trắng.
- Không tạo ra những thành phần trang trí không có ý nghĩa.

Hãy tham khảo tư duy thiết kế của các website thương mại điện tử và dashboard quản trị hiện đại.

Giao diện cần trông giống một sản phẩm thực tế do một nhóm sinh viên có đầu tư thiết kế, không giống một template AI được tạo tự động.

---

# 3. CÁC CHỨC NĂNG NGHIỆP VỤ

## 3.1. Quản lý tài khoản và địa chỉ nhận hàng

### Khách hàng:
- Đăng ký tài khoản.
- Đăng nhập và đăng xuất.
- Xem và chỉnh sửa thông tin cá nhân.
- Quản lý họ tên.
- Quản lý số điện thoại.
- Quản lý nhiều địa chỉ giao hàng.
- Thêm, sửa và xóa địa chỉ.
- Chọn địa chỉ mặc định.

### Nhân viên:
- Đăng nhập vào hệ thống.
- Được phân quyền nhân viên.
- Không được truy cập những chức năng dành riêng cho quản trị viên nếu không được cấp quyền.

## 3.2. Quản lý sản phẩm

Nhân viên có thể:

- Tạo danh mục sản phẩm.
- Chỉnh sửa danh mục.
- Thêm sản phẩm.
- Sửa thông tin sản phẩm.
- Cập nhật hình ảnh sản phẩm.
- Cập nhật mã sản phẩm.
- Cập nhật tên sản phẩm.
- Cập nhật đơn giá.
- Cập nhật mô tả.
- Cập nhật trạng thái kinh doanh.

Mỗi sản phẩm cần có các thuộc tính:

- Mã sản phẩm.
- Tên sản phẩm.
- Danh mục.
- Hình ảnh.
- Đơn giá.
- Mô tả.
- Trạng thái kinh doanh.

Lưu ý:
- Sản phẩm có thể ở trạng thái đang kinh doanh hoặc ngừng kinh doanh.
- Sản phẩm ngừng kinh doanh vẫn phải hiển thị trong những đơn hàng cũ.
- Không xóa cứng sản phẩm đã phát sinh đơn hàng.
- Không cho phép khách hàng đặt mua sản phẩm ngừng kinh doanh.

## 3.3. Nhập hàng và quản lý tồn kho

Nhân viên có thể ghi nhận từng lần nhập hàng.

Mỗi lần nhập hàng cần lưu:
- Mã phiếu nhập.
- Sản phẩm được nhập.
- Số lượng nhập.
- Ngày nhập.
- Nhân viên thực hiện.

Yêu cầu:
- Mỗi lần nhập hàng phải được lưu thành một bản ghi lịch sử riêng.
- Khi nhập hàng thành công, hệ thống tự động tăng số lượng tồn kho.
- Có thể xem lịch sử nhập hàng của từng sản phẩm.
- Có thể xem số lượng tồn kho hiện tại.

## 3.4. Tra cứu và giỏ hàng

### Trang danh sách sản phẩm:
- Hiển thị sản phẩm đang kinh doanh.
- Tìm kiếm theo tên sản phẩm.
- Lọc theo danh mục.
- Sắp xếp theo giá tăng dần.
- Sắp xếp theo giá giảm dần.
- Hiển thị hình ảnh, tên và giá sản phẩm.
- Xem chi tiết sản phẩm.

### Giỏ hàng:
- Thêm sản phẩm vào giỏ.
- Nếu sản phẩm đã tồn tại trong giỏ thì cập nhật số lượng trên cùng một dòng, không tạo dòng trùng.
- Tăng số lượng.
- Giảm số lượng.
- Xóa sản phẩm.
- Hiển thị tổng tiền tạm tính.
- Có thể xóa toàn bộ giỏ hàng.

Lưu ý:
- Không cho phép số lượng nhỏ hơn 1.
- Không cho phép thêm sản phẩm ngừng kinh doanh.
- Cần xử lý trường hợp số lượng yêu cầu vượt quá tồn kho.

## 3.5. Đặt hàng

Khách hàng thực hiện:

1. Xem giỏ hàng.
2. Chọn địa chỉ nhận hàng.
3. Xem lại danh sách sản phẩm.
4. Xem số lượng và đơn giá.
5. Xem tổng tiền.
6. Xác nhận đặt hàng.

Khi khách hàng xác nhận đặt hàng:

Backend phải thực hiện các bước:

1. Kiểm tra tài khoản đăng nhập.
2. Kiểm tra địa chỉ giao hàng.
3. Kiểm tra sản phẩm còn kinh doanh hay không.
4. Kiểm tra lại giá bán hiện tại từ database.
5. Kiểm tra số lượng tồn kho.
6. Tạo đơn hàng.
7. Lưu chi tiết đơn hàng.
8. Lưu đơn giá tại thời điểm đặt hàng vào chi tiết đơn hàng.
9. Trừ số lượng tồn kho.
10. Hoàn tất transaction.

**Rất quan trọng:**

Toàn bộ quá trình tạo đơn hàng và trừ kho phải nằm trong một transaction.

Nếu bất kỳ bước nào thất bại, phải rollback để tránh tình trạng:
- Đã tạo đơn nhưng chưa trừ kho.
- Đã trừ kho nhưng chưa tạo đơn.
- Đơn hàng có dữ liệu không đầy đủ.

Nếu sản phẩm không đủ số lượng:
- Không tạo đơn hàng.
- Không trừ kho.
- Trả về thông báo cụ thể để khách hàng điều chỉnh giỏ hàng.

Không được tin tưởng giá tiền hoặc tổng tiền do frontend gửi lên. Backend phải tự tính toán lại.

## 3.6. Xử lý đơn hàng

Đơn hàng có các trạng thái:

- Chờ xác nhận.
- Đã xác nhận.
- Đang giao.
- Hoàn thành.
- Đã hủy.

### Nhân viên:
- Xem danh sách đơn hàng.
- Xem chi tiết đơn hàng.
- Lọc đơn hàng theo trạng thái.
- Tìm kiếm theo mã đơn.
- Lọc theo ngày đặt.
- Cập nhật trạng thái đơn hàng.

### Khách hàng:
- Xem danh sách đơn hàng của mình.
- Xem chi tiết từng đơn.
- Theo dõi trạng thái đơn hàng.
- Có thể hủy đơn khi đơn hàng còn ở trạng thái Chờ xác nhận.

### Quy tắc hủy đơn:

Khi khách hàng hủy đơn đang chờ xác nhận:
- Cập nhật trạng thái đơn thành Đã hủy.
- Hoàn lại số lượng sản phẩm vào kho.
- Chỉ được hoàn kho đúng một lần.
- Không cho phép hủy đơn đã xác nhận hoặc đang giao.

Việc cập nhật trạng thái và hoàn kho phải được thực hiện an toàn bằng transaction.

Không cho phép:
- Hoàn kho nhiều lần cho cùng một đơn.
- Cập nhật trạng thái không hợp lệ.
- Khách hàng xem hoặc hủy đơn hàng của người khác.

## 3.7. Lịch sử và thống kê

### Khách hàng:
- Xem lịch sử mua hàng.
- Xem danh sách đơn hàng.
- Xem chi tiết đơn hàng.
- Xem trạng thái hiện tại.

### Nhân viên:
Có trang thống kê quản trị gồm:

1. Tổng doanh thu.
2. Tổng số đơn hàng.
3. Số đơn chờ xác nhận.
4. Số đơn hoàn thành.
5. Thống kê doanh thu theo ngày hoàn thành đơn.
6. Thống kê số đơn theo trạng thái.
7. Top 5 hoặc Top 10 sản phẩm bán chạy nhất tính theo các đơn hoàn thành.

Lưu ý:
- Doanh thu chỉ tính các đơn hàng đã hoàn thành.
- Đơn hàng đã hủy không được tính doanh thu.
- Sản phẩm bán chạy phải được thống kê từ chi tiết các đơn hàng hoàn thành.

Có thể sử dụng Chart.js hoặc Recharts để tạo biểu đồ đơn giản, trực quan.

---

# 4. PHÂN QUYỀN HỆ THỐNG

Xây dựng tối thiểu hai vai trò:

### CUSTOMER
- Đăng ký.
- Đăng nhập.
- Quản lý hồ sơ cá nhân.
- Quản lý địa chỉ nhận hàng.
- Xem sản phẩm.
- Tìm kiếm sản phẩm.
- Sử dụng giỏ hàng.
- Đặt hàng.
- Xem lịch sử đơn hàng.
- Hủy đơn khi đang chờ xác nhận.

### STAFF
- Đăng nhập.
- Quản lý danh mục.
- Quản lý sản phẩm.
- Quản lý nhập hàng.
- Xem tồn kho.
- Quản lý đơn hàng.
- Cập nhật trạng thái đơn hàng.
- Xem thống kê.

Sử dụng middleware để kiểm tra đăng nhập và quyền truy cập API.

Không chỉ ẩn nút trên giao diện mà phải kiểm tra quyền thực sự ở backend.

Việc tạo tài khoản STAFF nên thực hiện thông qua tài khoản quản trị được tạo sẵn hoặc script seed database, không cho khách hàng tự đăng ký quyền nhân viên.

---

# 5. THIẾT KẾ DATABASE

Hãy thiết kế database MySQL đầy đủ, có quan hệ hợp lý.

Có thể sử dụng các bảng sau:

1. users
2. addresses
3. categories
4. products
5. stock_imports
6. orders
7. order_details

Có thể bổ sung bảng nếu thực sự cần thiết, nhưng không tạo bảng chỉ để làm kiến trúc phức tạp hơn.

Yêu cầu:

- Có PRIMARY KEY.
- Có FOREIGN KEY.
- Có UNIQUE cho những trường cần thiết như email, mã sản phẩm, mã đơn.
- Có created_at và updated_at khi phù hợp.
- Đơn hàng phải lưu thông tin địa chỉ tại thời điểm đặt hàng để tránh việc khách hàng sửa địa chỉ làm thay đổi thông tin đơn cũ.
- Chi tiết đơn hàng phải lưu đơn giá tại thời điểm đặt hàng.
- Lịch sử nhập hàng phải được giữ lại.
- Không xóa dữ liệu lịch sử quan trọng.

Hãy thiết kế SQL script để tạo toàn bộ database.

Tạo thêm dữ liệu mẫu để dễ kiểm thử:
- 1 tài khoản nhân viên.
- 2-3 tài khoản khách hàng.
- Khoảng 5 danh mục.
- Khoảng 15-20 sản phẩm.
- Dữ liệu tồn kho và một số đơn hàng mẫu.

Thông tin tài khoản mẫu cần được ghi rõ trong README.

---

# 6. CẤU TRÚC SOURCE CODE

Hãy tổ chức source code dễ hiểu, không chia thành quá nhiều tầng hoặc quá nhiều file không cần thiết.

Gợi ý:

```text
ecommerce-project/
│
├── frontend/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── layouts/
│   │   ├── services/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── routes/
│   ├── middleware/
│   ├── services/
│   ├── utils/
│   ├── server.js
│   └── package.json
│
├── database/
│   ├── schema.sql
│   └── seed.sql
│
├── README.md
└── .gitignore
```

Không bắt buộc phải tạo đúng mọi file trong cấu trúc trên nếu không cần thiết.

Ưu tiên:
- Mỗi file đảm nhận một nhiệm vụ rõ ràng.
- Không viết toàn bộ ứng dụng vào một file.
- Không tạo quá nhiều abstraction.
- Không sử dụng những design pattern phức tạp không cần thiết.
- Đặt tên biến, hàm và component dễ hiểu.
- Code có comment ở những đoạn nghiệp vụ quan trọng.

---

# 7. YÊU CẦU VỀ CHẤT LƯỢNG CODE

Đây là đồ án phục vụ việc học và bảo vệ, vì vậy hãy tuân thủ:

1. Code phải đơn giản, dễ đọc.
2. Không over-engineering.
3. Không viết code quá ngắn, khó hiểu.
4. Không sử dụng những kỹ thuật nâng cao nếu không cần thiết.
5. Không lặp lại code quá nhiều.
6. Xử lý lỗi API rõ ràng.
7. Kiểm tra dữ liệu đầu vào ở backend.
8. Không để lộ mật khẩu hoặc JWT secret.
9. Không lưu mật khẩu dạng văn bản thuần.
10. Không hardcode thông tin kết nối database trong source code.
11. Không để các nút bấm chỉ có giao diện nhưng không có chức năng.
12. Không sử dụng dữ liệu giả để thay thế cho chức năng cần kết nối database.

Mọi dữ liệu sản phẩm, đơn hàng, tài khoản và tồn kho phải được đọc và ghi thực sự vào MySQL.

---

# 8. YÊU CẦU KIỂM THỬ

Sau khi hoàn thành, hãy kiểm tra các trường hợp sau:

**Tài khoản:**
- Đăng ký tài khoản thành công.
- Đăng nhập đúng.
- Đăng nhập sai.
- Truy cập API khi chưa đăng nhập.
- Khách hàng cố truy cập API nhân viên.

**Sản phẩm:**
- Thêm sản phẩm.
- Sửa sản phẩm.
- Ngừng kinh doanh sản phẩm.
- Tìm kiếm và lọc sản phẩm.

**Nhập hàng:**
- Nhập hàng thành công.
- Kiểm tra tồn kho sau khi nhập.
- Kiểm tra lịch sử nhập hàng.

**Giỏ hàng:**
- Thêm sản phẩm mới.
- Thêm lại sản phẩm đã tồn tại.
- Thay đổi số lượng.
- Xóa sản phẩm.
- Kiểm tra tổng tiền.

**Đặt hàng:**
- Đặt hàng thành công.
- Đặt hàng vượt tồn kho.
- Đặt hàng với sản phẩm ngừng kinh doanh.
- Kiểm tra giá lưu trong chi tiết đơn.
- Kiểm tra số lượng tồn kho sau khi đặt hàng.

**Hủy đơn:**
- Hủy đơn đang chờ xác nhận.
- Kiểm tra kho được hoàn lại.
- Thử hủy đơn lần thứ hai.
- Thử hủy đơn đã xác nhận.

**Thống kê:**
- Kiểm tra doanh thu.
- Kiểm tra số lượng đơn theo trạng thái.
- Kiểm tra sản phẩm bán chạy.

Sửa tất cả lỗi phát hiện được trước khi kết thúc.

---

# 9. CÁCH THỨC TRIỂN KHAI

Tôi muốn bạn trực tiếp làm việc trong thư mục project hiện tại bằng Claude Code.

Hãy làm theo các giai đoạn:

### Giai đoạn 1: Phân tích và lập kế hoạch
- Kiểm tra thư mục hiện tại.
- Xác định project đã có những gì.
- Phân tích yêu cầu nghiệp vụ.
- Đề xuất cấu trúc database.
- Xác định các trang giao diện cần có.
- Lập danh sách API cần xây dựng.
- Đưa ra kế hoạch triển khai.

Không vội code ngay khi chưa có kế hoạch.

### Giai đoạn 2: Xây dựng Database và Backend
- Tạo database.
- Tạo các bảng.
- Tạo dữ liệu mẫu.
- Xây dựng API.
- Xây dựng xác thực.
- Xây dựng phân quyền.
- Hoàn thiện các nghiệp vụ sản phẩm, kho và đơn hàng.
- Kiểm tra API.

### Giai đoạn 3: Xây dựng Frontend
- Thiết kế giao diện tổng thể.
- Xây dựng các layout.
- Xây dựng trang khách hàng.
- Xây dựng trang nhân viên.
- Kết nối API thực tế.
- Hoàn thiện responsive.

### Giai đoạn 4: Tích hợp và kiểm thử
- Chạy toàn bộ hệ thống.
- Kiểm tra frontend và backend.
- Kiểm tra các nghiệp vụ quan trọng.
- Sửa lỗi.
- Kiểm tra quyền truy cập.
- Kiểm tra dữ liệu MySQL.

### Giai đoạn 5: Hoàn thiện đồ án
Tạo README.md hướng dẫn:
- Giới thiệu dự án.
- Công nghệ sử dụng.
- Cấu trúc thư mục.
- Cách tạo database.
- Cách cấu hình file .env.
- Cách cài đặt thư viện.
- Cách chạy backend.
- Cách chạy frontend.
- Tài khoản đăng nhập mẫu.
- Danh sách chức năng đã hoàn thành.

---

# 10. YÊU CẦU QUAN TRỌNG KHI LÀM VIỆC VỚI TÔI

Tôi là sinh viên và đang thực hiện đồ án để học tập, thuyết trình và bảo vệ trước giảng viên.

Do đó:

- Không chỉ tạo ra sản phẩm chạy được mà phải giúp tôi hiểu cách hoạt động.
- Khi hoàn thành mỗi giai đoạn, hãy giải thích ngắn gọn những gì đã xây dựng.
- Giải thích các nghiệp vụ quan trọng và cách frontend giao tiếp với backend.
- Chỉ ra những file quan trọng mà tôi cần hiểu để có thể giải thích khi bảo vệ.
- Nếu có nhiều cách triển khai, hãy chọn cách đơn giản nhất nhưng vẫn đúng yêu cầu.
- Không tự ý thêm những chức năng lớn không có trong đề bài.
- Không thay đổi công nghệ đã thống nhất.
- Nếu gặp lỗi, hãy tìm nguyên nhân và sửa trực tiếp, không chỉ đưa ra hướng dẫn chung chung.
- Không bỏ qua các chức năng khó như transaction, kiểm tra tồn kho và hoàn kho khi hủy đơn.

**Ưu tiên số 1: Hoàn thành đầy đủ nghiệp vụ cốt lõi.**

**Ưu tiên số 2: Code đơn giản, dễ học và dễ bảo vệ.**

**Ưu tiên số 3: Giao diện hiện đại, chỉn chu và có tính thẩm mỹ.**

---

# 11. BẮT ĐẦU

Trước tiên, hãy thực hiện Giai đoạn 1.

Đọc và phân tích toàn bộ yêu cầu. Sau đó trình bày:
1. Kiến trúc tổng thể của website.
2. Danh sách các trang cần xây dựng.
3. Sơ đồ database và mối quan hệ giữa các bảng.
4. Danh sách RESTful API.
5. Luồng xử lý các nghiệp vụ quan trọng.
6. Kế hoạch triển khai theo từng giai đoạn.

Sau khi trình bày kế hoạch, hãy chờ tôi xác nhận trước khi bắt đầu triển khai code.

Không được bỏ sót bất kỳ yêu cầu nghiệp vụ nào trong đề bài.