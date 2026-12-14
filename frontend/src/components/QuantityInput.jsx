// Bộ chọn số lượng: nút giảm, ô số, nút tăng. Không cho nhỏ hơn min hoặc lớn hơn max.
import { Minus, Plus } from 'lucide-react';

export default function QuantityInput({ value, min = 1, max, onChange, disabled }) {
  function change(next) {
    if (next >= min && next <= max) onChange(next);
  }
  return (
    <div className="qty-input">
      <button type="button" onClick={() => change(value - 1)} disabled={disabled || value <= min} aria-label="Giảm">
        <Minus size={14} />
      </button>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        disabled={disabled}
        aria-label="Số lượng"
        onChange={(e) => change(Number(e.target.value))}
      />
      <button type="button" onClick={() => change(value + 1)} disabled={disabled || value >= max} aria-label="Tăng">
        <Plus size={14} />
      </button>
    </div>
  );
}
