// Hộp thoại xác nhận dùng chung, thay cho window.confirm() để giao diện đồng bộ.
// Dùng: const confirm = useConfirm();
//       if (await confirm({ title: 'Hủy đơn?', message: '...', danger: true })) { ... }
import { createContext, useContext, useState } from 'react';
import Modal from '../components/Modal';

const ConfirmContext = createContext(null);

export function ConfirmProvider({ children }) {
  // dialog = null (đang đóng) hoặc { title, message, confirmText, danger, resolve }
  const [dialog, setDialog] = useState(null);

  // Trả về Promise: true nếu người dùng bấm đồng ý, false nếu hủy
  function confirm(options) {
    return new Promise((resolve) => setDialog({ ...options, resolve }));
  }

  function close(result) {
    dialog.resolve(result);
    setDialog(null);
  }

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {dialog && (
        <Modal title={dialog.title} onClose={() => close(false)} size="small">
          <p className="text-muted">{dialog.message}</p>
          <div className="modal-actions">
            <button className="btn btn-secondary" onClick={() => close(false)}>Quay lại</button>
            <button className={`btn ${dialog.danger ? 'btn-danger' : 'btn-primary'}`} onClick={() => close(true)} autoFocus>
              {dialog.confirmText || 'Đồng ý'}
            </button>
          </div>
        </Modal>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  return useContext(ConfirmContext);
}
