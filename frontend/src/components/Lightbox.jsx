// Xem ảnh phóng to toàn màn hình: nút trước/sau, phím ← → để chuyển ảnh, Esc hoặc bấm nền để đóng.
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

export default function Lightbox({ images, index, onChange, onClose, alt }) {
  const count = images.length;
  const prev = () => onChange((index - 1 + count) % count);
  const next = () => onChange((index + 1) % count);

  useEffect(() => {
    function handleKey(e) {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    }
    window.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden'; // khóa cuộn trang phía sau
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  });

  return createPortal(
    <div className="lightbox" role="dialog" aria-modal="true" aria-label="Xem ảnh sản phẩm" onClick={onClose}>
      <button className="lightbox-close" onClick={onClose} aria-label="Đóng"><X size={22} /></button>
      {count > 1 && (
        <button className="lightbox-nav prev" onClick={(e) => { e.stopPropagation(); prev(); }} aria-label="Ảnh trước">
          <ChevronLeft size={28} />
        </button>
      )}
      <img src={images[index]} alt={`${alt} – ảnh ${index + 1}`} onClick={(e) => e.stopPropagation()} />
      {count > 1 && (
        <button className="lightbox-nav next" onClick={(e) => { e.stopPropagation(); next(); }} aria-label="Ảnh sau">
          <ChevronRight size={28} />
        </button>
      )}
      <span className="lightbox-counter">{index + 1} / {count}</span>
    </div>,
    document.body
  );
}
