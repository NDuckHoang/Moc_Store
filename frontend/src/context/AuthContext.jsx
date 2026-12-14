// Lưu thông tin người đang đăng nhập để mọi component đều dùng được (qua useAuth()).
import { createContext, useContext, useEffect, useState } from 'react';
import api, { getToken, saveToken, removeToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // loading = true trong lúc kiểm tra token cũ khi mở trang; tránh "nháy" sang trang đăng nhập
  const [loading, setLoading] = useState(true);

  // Mở trang mà đã có token trong localStorage => hỏi server token còn hợp lệ không
  useEffect(() => {
    if (!getToken()) {
      setLoading(false);
      return;
    }
    api.get('/auth/me')
      .then((res) => setUser(res.data.data))
      .catch(() => removeToken())
      .finally(() => setLoading(false));
  }, []);

  async function login(email, password) {
    const res = await api.post('/auth/login', { email, password });
    saveToken(res.data.data.token);
    setUser(res.data.data.user);
    return res.data.data.user;
  }

  // JWT không lưu ở server, nên đăng xuất = xóa token phía trình duyệt
  function logout() {
    removeToken();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
