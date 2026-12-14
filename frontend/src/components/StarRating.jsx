// Hiển thị số sao (chỉ xem), hoặc cho chọn sao khi truyền onChange (form đánh giá).
import { Star } from 'lucide-react';

export default function StarRating({ value = 0, size = 14, onChange }) {
  const stars = [1, 2, 3, 4, 5];
  if (onChange) {
    return (
      <div className="star-rating star-input" role="radiogroup" aria-label="Chọn số sao">
        {stars.map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} sao`}
            className={n <= value ? 'is-on' : ''}
            onClick={() => onChange(n)}
          >
            <Star size={size} fill="currentColor" />
          </button>
        ))}
      </div>
    );
  }
  // Tô theo số sao làm tròn; điểm chính xác (vd 4.7) được in kèm bên cạnh
  const rounded = Math.round(value);
  return (
    <span className="star-rating" aria-label={`${value} trên 5 sao`}>
      {stars.map((n) => (
        <Star key={n} size={size} fill="currentColor" className={n <= rounded ? 'is-on' : ''} />
      ))}
    </span>
  );
}
