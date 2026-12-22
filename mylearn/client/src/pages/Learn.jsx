import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import ExamInfoPanel from '../components/ExamInfoPanel.jsx';
import LessonPractice from '../components/LessonPractice.jsx';
import LessonTest from '../components/LessonTest.jsx';
import ReviewSection from '../components/ReviewSection.jsx';
import { ErrorBox, Footer, ProgressBar, ScrollTopButton, Spinner, Tabs } from '../components/ui.jsx';
import { api, useApi } from '../lib/api.js';
import { toast } from '../lib/toast.js';

function LessonContent({ lessonId, onCompleted }) {
  const { data: l, loading, error, reload } = useApi(`/lessons/${lessonId}`);
  const startedAt = useRef(Date.now());
  const [busy, setBusy] = useState(false);

  useEffect(() => { startedAt.current = Date.now(); }, [lessonId]);

  if (loading && !l) return <Spinner />;
  if (error && !l) return <ErrorBox message={error} onRetry={reload} />;

  const complete = async () => {
    setBusy(true);
    try {
      const seconds = Math.round((Date.now() - startedAt.current) / 1000);
      await api(`/lessons/${l.id}/complete`, { method: 'POST', body: { seconds } });
      toast('Đã hoàn thành bài học', 'success');
      onCompleted();
      reload();
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  if (l.type === 'quiz') return <ExamInfoPanel examId={l.exam_id} heading={l.title} />;

  return (
    <div className="lesson">
      <h1 className="page-title">{l.title}</h1>
      {l.type === 'video' && l.video_url && (
        <video className="lesson-video" src={l.video_url} controls onEnded={() => !l.exam_id && l.my_status !== 'completed' && complete()} />
      )}
      <div className="rich" dangerouslySetInnerHTML={{ __html: l.content || '' }} />
      <div className="lesson-actions">
        {l.my_status === 'completed'
          ? <span className="badge badge-green big"><Icon name="check" size={16} /> Đã hoàn thành</span>
          : l.exam_id
            ? <span className="muted"><Icon name="info" size={16} /> Làm bài kiểm tra cuối bài đạt yêu cầu để hoàn thành bài học.</span>
            : <button className="btn btn-primary" onClick={complete} disabled={busy}>Đánh dấu hoàn thành</button>}
      </div>
      {l.review_exam_id && l.review_question_count > 0 && <LessonPractice lessonId={l.id} />}
      {l.exam_id && <LessonTest examId={l.exam_id} onFinished={() => { onCompleted(); reload(); }} />}
    </div>
  );
}

export default function Learn() {
  const { courseId, lessonId } = useParams();
  const navigate = useNavigate();
  const { data: c, loading, error, reload } = useApi(`/courses/${courseId}`);
  const [drawer, setDrawer] = useState(window.innerWidth > 1100);
  const [collapsed, setCollapsed] = useState({});
  const [tab, setTab] = useState('overview');

  if (loading && !c) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  const lessons = c.sections.flatMap((s) => s.lessons);
  if (!lessonId) {
    const target = c.enrollment?.last_lesson_id || lessons.find((l) => l.my_status !== 'completed')?.id || lessons[0]?.id;
    return target ? <Navigate to={`/learn/${c.id}/${target}`} replace /> : <ErrorBox message="Khoá học chưa có bài học" />;
  }
  const idx = lessons.findIndex((l) => String(l.id) === lessonId);
  const prev = lessons[idx - 1];
  const next = lessons[idx + 1];
  const progress = c.enrollment?.progress_percent || 0;

  const go = (l) => {
    navigate(`/learn/${c.id}/${l.id}`);
    if (window.innerWidth <= 1100) setDrawer(false);
    window.scrollTo(0, 0);
  };

  return (
    <div className="learn">
      <header className="topbar learn-top">
        <button className="icon-btn" onClick={() => setDrawer(!drawer)} aria-label="Nội dung khoá học"><Icon name="menu" size={22} /></button>
        <span className="divider-v" />
        <button className="icon-btn round" onClick={() => navigate(`/courses/${c.slug}`)} aria-label="Quay lại"><Icon name="left" size={18} /></button>
        <div className="learn-title">
          <h1>{c.title}</h1>
          <div className="learn-progress"><ProgressBar value={progress} color="#1e7bf2" /><span>{progress}%</span></div>
        </div>
        <button className="btn btn-soft" onClick={() => { navigator.clipboard?.writeText(window.location.href); toast('Đã sao chép liên kết'); }}>
          <span className="hide-sm">Chia sẻ</span> <Icon name="share" />
        </button>
      </header>

      <div className="learn-body">
        <aside className={`drawer ${drawer ? 'open' : ''}`}>
          <div className="drawer-head">
            <h2>Nội dung khoá học</h2>
            <button className="icon-btn round" onClick={() => setDrawer(false)} aria-label="Đóng"><Icon name="x" size={18} /></button>
          </div>
          <div className="drawer-line" />
          {c.sections.map((s) => (
            <div key={s.id} className={`accordion ${collapsed[s.id] ? 'collapsed' : ''}`}>
              <button className="accordion-head" onClick={() => setCollapsed({ ...collapsed, [s.id]: !collapsed[s.id] })}>
                <Icon name="up" size={16} strokeWidth={2.6} /> {s.title}
              </button>
              <div className="accordion-body">
                {s.lessons.map((l) => (
                  <button key={l.id} className={`lesson-item ${String(l.id) === lessonId ? 'active' : ''}`} onClick={() => go(l)}>
                    <span className={`status-dot ${l.my_status === 'completed' ? 'done' : ''}`} />
                    <span className="lesson-item-title">{l.title}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </aside>
        {drawer && <div className="drawer-overlay" onClick={() => setDrawer(false)} />}

        <main className="learn-main">
          <LessonContent key={lessonId} lessonId={lessonId} onCompleted={reload} />

          <div className="lesson-nav">
            <button className="btn btn-outline" disabled={!prev} onClick={() => go(prev)}><Icon name="left" size={16} /> Bài trước</button>
            <button className="btn btn-outline" disabled={!next} onClick={() => go(next)}>Bài tiếp theo <Icon name="right" size={16} /></button>
          </div>

          <Tabs value={tab} onChange={setTab} tabs={[
            { value: 'overview', label: 'Tổng quan' },
            { value: 'reviews', label: 'Đánh giá' },
          ]} />
          <div className="tab-panel">
            {tab === 'overview'
              ? <div className="rich" dangerouslySetInnerHTML={{ __html: c.description || '' }} />
              : <ReviewSection course={c} onSaved={reload} />}
          </div>
        </main>
      </div>
      <Footer />
      <ScrollTopButton />
    </div>
  );
}
