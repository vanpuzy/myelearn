import { useState } from 'react';
import Icon from './Icon.jsx';
import { Avatar, Stars } from './ui.jsx';
import { api } from '../lib/api.js';
import { fmtDate } from '../lib/format.js';
import { toast } from '../lib/toast.js';

export default function ReviewSection({ course, onSaved }) {
  const [rating, setRating] = useState(course.my_review?.rating || 0);
  const [comment, setComment] = useState(course.my_review?.comment || '');
  const [busy, setBusy] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    if (!rating) return toast('Vui lòng chọn số sao', 'error');
    setBusy(true);
    try {
      await api(`/courses/${course.id}/reviews`, { method: 'POST', body: { rating, comment } });
      toast('Cảm ơn bạn đã đánh giá!', 'success');
      onSaved?.();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="review-box">
      <h3>Đánh giá của học viên</h3>
      <div className="review-score">
        <b>{course.rating_avg || '–'}</b>
        <div><Stars value={course.rating_avg} size={18} /><small className="muted">{course.rating_count} đánh giá</small></div>
      </div>

      {course.enrollment && (
        <form className="review-form" onSubmit={save}>
          <div className="star-input">
            {[1, 2, 3, 4, 5].map((i) => (
              <button type="button" key={i} onClick={() => setRating(i)} className={i <= rating ? 'on' : ''} aria-label={`${i} sao`}>
                <Icon name="star" size={24} fill={i <= rating ? 'currentColor' : 'none'} />
              </button>
            ))}
          </div>
          <textarea rows={3} placeholder="Chia sẻ cảm nhận của bạn..." value={comment} onChange={(e) => setComment(e.target.value)} />
          <button className="btn btn-primary" disabled={busy}>{course.my_review ? 'Cập nhật đánh giá' : 'Gửi đánh giá'}</button>
        </form>
      )}

      <div className="review-list">
        {course.reviews.map((r) => (
          <div key={r.id} className="review-item">
            <Avatar name={r.full_name} url={r.avatar_url} size={36} />
            <div>
              <b>{r.full_name}</b> <Stars value={r.rating} size={13} />
              {r.comment && <p>{r.comment}</p>}
              <small className="muted">{fmtDate(r.created_at)}</small>
            </div>
          </div>
        ))}
        {course.reviews.length === 0 && <p className="muted">Chưa có đánh giá nào.</p>}
      </div>
    </div>
  );
}
