// Khu vực đánh giá ở trang chi tiết: điểm trung bình, danh sách nhận xét, form viết/sửa đánh giá.
// Form hiện khi backend báo can_review = true (khách hàng đã đăng nhập). Khách vãng lai thấy link đăng nhập.
// Đánh giá của người đã nhận hàng có nhãn "Đã mua hàng".
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { MessageSquare, BadgeCheck } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StarRating from './StarRating';
import { formatDate } from '../utils/format';

export default function ProductReviews({ productId, onChanged }) {
  const { user } = useAuth();
  const toast = useToast();
  const location = useLocation();
  const [data, setData] = useState(null);
  const [form, setForm] = useState({ rating: 0, comment: '' });
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    const res = await api.get(`/products/${productId}/reviews`);
    setData(res.data.data);
    const mine = res.data.data.my_review;
    setForm({ rating: mine?.rating || 0, comment: mine?.comment || '' });
  }

  useEffect(() => {
    setEditing(false);
    load().catch((err) => toast.error(getErrorMessage(err)));
  }, [productId, user]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (form.rating < 1) return setError('Vui lòng chọn số sao');
    if (form.comment.length > 1000) return setError('Nhận xét tối đa 1000 ký tự');
    setSaving(true);
    setError('');
    try {
      await api.post(`/products/${productId}/reviews`, form);
      toast.success('Cảm ơn bạn đã đánh giá');
      setEditing(false);
      await load();
      onChanged?.(); // để trang chi tiết cập nhật điểm trung bình ở phần đầu
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (!data) return null;
  const showForm = data.can_review && (!data.my_review || editing);

  return (
    <section className="reviews" id="reviews">
      <div className="reviews-header">
        <h2>Đánh giá sản phẩm</h2>
        {data.count > 0 && (
          <div className="reviews-summary">
            <strong>{data.average}</strong>
            <StarRating value={data.average} size={16} />
            <span className="text-muted">{data.count} đánh giá</span>
          </div>
        )}
      </div>

      {showForm && (
        <form className="review-form card" onSubmit={handleSubmit} noValidate>
          <strong>{data.my_review ? 'Sửa đánh giá của bạn' : 'Viết đánh giá'}</strong>
          <StarRating value={form.rating} size={24} onChange={(rating) => setForm({ ...form, rating })} />
          <textarea
            className="input" rows={3} maxLength={1000} placeholder="Chia sẻ cảm nhận của bạn (không bắt buộc)"
            value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })}
            aria-label="Nhận xét"
          />
          {error && <p className="field-error">{error}</p>}
          <div className="review-form-actions">
            {editing && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(false)}>Hủy</button>}
            <button className="btn btn-primary btn-sm" disabled={saving}>{saving ? 'Đang gửi…' : 'Gửi đánh giá'}</button>
          </div>
        </form>
      )}
      {data.can_review && data.my_review && !editing && (
        <p className="text-muted text-small">
          Bạn đã đánh giá sản phẩm này. <button className="link-btn" onClick={() => setEditing(true)}>Sửa đánh giá</button>
        </p>
      )}
      {!user && (
        <p className="text-muted text-small">
          <Link to="/login" state={{ from: location.pathname }} className="link">Đăng nhập</Link> để viết đánh giá cho sản phẩm này.
        </p>
      )}

      {data.count === 0 ? (
        <div className="reviews-empty text-muted"><MessageSquare size={18} />Chưa có đánh giá nào.</div>
      ) : (
        <ul className="review-list">
          {data.items.map((r) => (
            <li key={r.id} className="review-item">
              <div className="review-meta">
                <strong>{r.full_name}</strong>
                {r.verified === 1 && <span className="review-verified"><BadgeCheck size={14} />Đã mua hàng</span>}
                <StarRating value={r.rating} size={13} />
                <span className="text-muted text-small">{formatDate(r.updated_at)}</span>
              </div>
              {r.comment && <p>{r.comment}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
