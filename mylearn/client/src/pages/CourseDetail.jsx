import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { ErrorBox, ProgressBar, Spinner, Stars, Thumb } from '../components/ui.jsx';
import ReviewSection from '../components/ReviewSection.jsx';
import { api, useApi } from '../lib/api.js';
import { LEVEL, fmtMinutes, fmtNumber } from '../lib/format.js';
import { toast } from '../lib/toast.js';

export const LESSON_ICON = { video: 'play', document: 'file', quiz: 'quiz' };

export default function CourseDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: c, loading, error, reload } = useApi(`/courses/${id}`);
  const [busy, setBusy] = useState(false);

  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  const e = c.enrollment;
  const allLessons = c.sections.flatMap((s) => s.lessons);

  const startLearning = async () => {
    setBusy(true);
    try {
      if (!e) await api(`/courses/${c.id}/enroll`, { method: 'POST' });
      navigate(`/learn/${c.id}`);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container">
      <div className="breadcrumb"><Link to="/courses">Thư viện khoá học</Link><Icon name="right" size={14} /><span>{c.title}</span></div>

      <section className="course-hero">
        <Thumb course={c} className="course-hero-thumb" />
        <div className="course-hero-body">
          <div className="chips">
            {c.category_name && <span className="chip">{c.category_name}</span>}
            {c.is_required && <span className="chip chip-red">Bắt buộc</span>}
            <span className="chip">{LEVEL[c.level]}</span>
          </div>
          <h1>{c.title}</h1>
          <p className="muted">{c.summary}</p>
          <div className="course-stats">
            <span className="rating"><b>{c.rating_avg || '–'}</b> <Stars value={c.rating_avg} /> ({c.rating_count} đánh giá)</span>
            <span><Icon name="users" size={18} /> {fmtNumber(c.learner_count)} học viên</span>
            <span><Icon name="clock" size={18} /> {fmtMinutes(c.duration_minutes)}</span>
            <span><Icon name="book" size={18} /> {c.lesson_count} bài học</span>
          </div>
          {e && (
            <div className="hero-progress">
              <ProgressBar value={e.progress_percent} color={e.status === 'completed' ? 'var(--green)' : undefined} />
              <span>{e.status === 'completed' ? 'Đã hoàn thành' : `${e.progress_percent}% hoàn thành`}</span>
            </div>
          )}
          <button className="btn btn-primary btn-lg" onClick={startLearning} disabled={busy}>
            {!e ? 'Đăng ký học' : e.status === 'completed' ? 'Xem lại khoá học' : e.progress_percent > 0 ? 'Tiếp tục học' : 'Bắt đầu học'}
          </button>
        </div>
      </section>

      <div className="two-col">
        <div>
          <h2 className="section-title">Giới thiệu khoá học</h2>
          <div className="rich" dangerouslySetInnerHTML={{ __html: c.description || '' }} />

          <h2 className="section-title">Nội dung khoá học</h2>
          <div className="curriculum">
            {c.sections.map((s, si) => (
              <div key={s.id} className="curr-section">
                <div className="curr-head">Phần {si + 1}: {s.title} <span className="muted">· {s.lessons.length} bài</span></div>
                {s.lessons.map((l) => (
                  <Link key={l.id} to={e ? `/learn/${c.id}/${l.id}` : '#'} onClick={(ev) => { if (!e) { ev.preventDefault(); startLearning(); } }} className="curr-item">
                    <Icon name={LESSON_ICON[l.type]} size={18} />
                    <span>{l.title}</span>
                    <span className="muted">{l.duration_minutes} phút</span>
                    {l.my_status === 'completed' && <Icon name="check" size={18} className="text-green" />}
                  </Link>
                ))}
              </div>
            ))}
          </div>
          <p className="muted small">Tổng cộng {allLessons.length} bài học · {fmtMinutes(c.duration_minutes)}</p>
        </div>
        <aside>
          <ReviewSection course={c} onSaved={reload} />
        </aside>
      </div>
    </div>
  );
}
