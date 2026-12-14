// Thông báo nhỏ góc màn hình (toast). Dùng: const toast = useToast(); toast.success('...'); toast.error('...')
import { createContext, useContext, useState } from 'react';
import { CircleCheck, CircleAlert } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  function show(message, type) {
    const id = Date.now() + Math.random();
    setToasts((list) => [...list, { id, message, type }]);
    // Tự ẩn sau 4 giây
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 4000);
  }

  const toast = {
    success: (message) => show(message, 'success'),
    error: (message) => show(message, 'error'),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toast-container" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.type}`}>
            {t.type === 'success' ? <CircleCheck size={18} /> : <CircleAlert size={18} />}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
