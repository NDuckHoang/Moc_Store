// Cấu hình axios dùng chung cho toàn bộ front-end.
// Mọi lời gọi API đi qua đối tượng `api` này nên token chỉ cần gắn ở MỘT chỗ.
import axios from 'axios';

const TOKEN_KEY = 'moc_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}
export function saveToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}
export function removeToken() {
  localStorage.removeItem(TOKEN_KEY);
}

const api = axios.create({ baseURL: '/api' });

// Trước khi gửi request: gắn JWT vào header Authorization (nếu đã đăng nhập)
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Khi nhận lỗi 401 mà đang có token => token đã hết hạn/không hợp lệ:
// xóa token và chuyển về trang đăng nhập. (401 khi đang đăng nhập sai mật khẩu thì không có token nên bỏ qua.)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && getToken()) {
      removeToken();
      const locked = error.response.data?.message?.includes('khóa');
      window.location.href = locked ? '/login?locked=1' : '/login?expired=1';
    }
    return Promise.reject(error);
  }
);

// Lấy thông báo lỗi tiếng Việt mà backend trả về ({ message })
export function getErrorMessage(error) {
  if (!error.response) return 'Không kết nối được máy chủ, vui lòng thử lại';
  return error.response.data?.message || 'Đã có lỗi xảy ra';
}

// Lấy lỗi theo từng ô nhập ({ errors: { email: '...' } }) để hiển thị dưới ô tương ứng
export function getFieldErrors(error) {
  const errors = error.response?.data?.errors;
  return errors && !Array.isArray(errors) ? errors : {};
}

export default api;
