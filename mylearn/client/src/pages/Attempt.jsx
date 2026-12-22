import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { Avatar, ErrorBox, Footer, Modal, ScrollTopButton, Spinner } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { QTYPE, fmtCountdown, fmtScore } from '../lib/format.js';
import { toast } from '../lib/toast.js';

export function isAnswered(a) {
  return !!a && ((a.selected_option_ids?.length || 0) > 0 || !!(a.text_answer || '').trim());
}

export function QuestionCard({ index, q, answer, onChange, onFlag, idPrefix = 'q' }) {
  const multi = q.type === 'multiple';
  const hint = multi && !/chọn/i.test(q.content) ? ` (Chọn ${q.correct_count} đáp án đúng)` : '';
  const selected = answer.selected_option_ids || [];

  const toggle = (id) => {
    if (multi) onChange({ selected_option_ids: selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id] });
    else onChange({ selected_option_ids: [id] });
  };

  return (
    <section className="qcard" id={`${idPrefix}-${index}`}>
      <div className="qhead">
        <h4>Câu hỏi {index + 1}</h4>
        {onFlag && (
          <button className={`flag-btn ${answer.is_flagged ? 'on' : ''}`} onClick={onFlag} title="Đánh dấu để xem lại">
            <Icon name="flag" size={20} />
          </button>
        )}
        <span className="info-tip" tabIndex={0}>
          <Icon name="info" size={20} />
          <span className="tip">{fmtScore(q.points)} điểm · {QTYPE[q.type]}</span>
        </span>
      </div>
      <div className="qtext">{q.content}{hint && <span className="muted">{hint}</span>}</div>
      {q.type === 'short_text' ? (
        <div className="text-answer">
          <input
            type="text"
            placeholder="Nhập câu trả lời..."
            value={answer.text_answer || ''}
            onChange={(e) => onChange({ text_answer: e.target.value }, true)}
            maxLength={1000}
          />
        </div>
      ) : (
        <div className="options">
          {q.options.map((o) => (
            <label key={o.id} className="opt">
              <input type={multi ? 'checkbox' : 'radio'} name={`q${q.id}`} checked={selected.includes(o.id)} onChange={() => toggle(o.id)} />
              <span>{o.content}</span>
            </label>
          ))}
        </div>
      )}
    </section>
  );
}

export default function Attempt() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [answers, setAnswers] = useState({});
  const [now, setNow] = useState(Date.now());
  const [saveState, setSaveState] = useState('saved'); // saved | saving | error
  const [confirm, setConfirm] = useState(null); // 'submit' | 'leave'
  const [submitting, setSubmitting] = useState(false);

  const offset = useRef(0); // chênh lệch đồng hồ client - server
  const dirty = useRef(new Set()); // câu chưa lưu được lên server
  const timers = useRef({});
  const answersRef = useRef({});
  const submittedRef = useRef(false);
  answersRef.current = answers;

  // ---- tải đề ----
  useEffect(() => {
    api(`/attempts/${id}`)
      .then((d) => {
        if (d.finished) return navigate(`/attempts/${id}/review`, { replace: true });
        offset.current = new Date(d.server_time).getTime() - Date.now();
        setData(d);
        setAnswers(Object.fromEntries(d.questions.map((q) => [q.id, q.answer])));
      })
      .catch((e) => setError(e.message));
  }, [id, navigate]);

  // ---- lưu từng câu ----
  const save = useCallback(async (qid, patch) => {
    setSaveState('saving');
    try {
      await api(`/attempts/${id}/answers/${qid}`, { method: 'PUT', body: patch });
      dirty.current.delete(qid);
      setSaveState(dirty.current.size ? 'error' : 'saved');
    } catch (e) {
      dirty.current.add(qid);
      setSaveState('error');
      if (e.status === 409) toast(e.message, 'error');
    }
  }, [id]);

  const update = (qid, patch, debounce = false) => {
    setAnswers((prev) => ({ ...prev, [qid]: { ...prev[qid], ...patch } }));
    clearTimeout(timers.current[qid]);
    delete timers.current[qid];
    if (debounce) {
      timers.current[qid] = setTimeout(() => {
        delete timers.current[qid];
        save(qid, patch);
      }, 600);
    } else save(qid, patch);
  };

  const flushDirty = async () => {
    Object.values(timers.current).forEach(clearTimeout);
    const pending = new Set([...dirty.current, ...Object.keys(timers.current).map(Number)]);
    timers.current = {};
    for (const qid of pending) {
      const a = answersRef.current[qid];
      if (a) await save(qid, { selected_option_ids: a.selected_option_ids, text_answer: a.text_answer ?? '', is_flagged: a.is_flagged });
    }
  };

  // ---- nộp bài ----
  const submit = useCallback(async (auto = false) => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    setConfirm(null);
    try {
      await flushDirty();
      await api(`/attempts/${id}/submit`, { method: 'POST' });
      if (auto) toast('Hết giờ làm bài – hệ thống đã tự động nộp bài', 'info');
      navigate(`/attempts/${id}/review`, { replace: true });
    } catch (e) {
      submittedRef.current = false;
      setSubmitting(false);
      toast(e.message, 'error');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, navigate]);

  // ---- đồng hồ ----
  const deadline = data ? new Date(data.deadline_at).getTime() : 0;
  const remaining = deadline - (now + offset.current);
  useEffect(() => {
    if (!data) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [data]);
  useEffect(() => {
    if (data && remaining <= 0) submit(true);
  }, [data, remaining, submit]);

  // ---- vi phạm: rời tab khi đang thi ----
  useEffect(() => {
    if (!data) return;
    const onVis = () => {
      if (document.hidden && !submittedRef.current) {
        api(`/attempts/${id}/violations`, { method: 'POST', keepalive: true })
          .then((r) => setTimeout(() => toast(`Cảnh báo: bạn đã rời khỏi màn hình thi (${r.violations} lần)`, 'error'), 300))
          .catch(() => {});
      }
    };
    const onUnload = (e) => {
      if (!submittedRef.current) { e.preventDefault(); e.returnValue = ''; }
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('beforeunload', onUnload);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('beforeunload', onUnload);
    };
  }, [data, id]);

  const stats = useMemo(() => {
    if (!data) return { answered: 0, flagged: 0 };
    return {
      answered: data.questions.filter((q) => isAnswered(answers[q.id])).length,
      flagged: data.questions.filter((q) => answers[q.id]?.is_flagged).length,
    };
  }, [data, answers]);

  if (error) return <div className="container"><ErrorBox message={error} /></div>;
  if (!data) return <Spinner />;
  if (data.finished) return <Navigate to={`/attempts/${id}/review`} replace />;

  const total = data.questions.length;
  const scrollTo = (i) => document.getElementById(`q-${i}`)?.scrollIntoView({ behavior: 'smooth' });
  const lowTime = remaining < 5 * 60_000;

  return (
    <div className="exam-page">
      <header className="topbar exam-top">
        <button className="icon-btn" aria-label="Menu"><Icon name="menu" size={22} /></button>
        <span className="divider-v" />
        <button className="icon-btn round" onClick={() => setConfirm('leave')} aria-label="Quay lại"><Icon name="left" size={18} /></button>
        <h1 className="exam-title">{data.exam.title}</h1>
        <span className={`save-state ${saveState}`}>
          {saveState === 'saving' ? 'Đang lưu...' : saveState === 'error' ? 'Chưa lưu được – sẽ thử lại khi nộp' : 'Đã lưu tự động'}
        </span>
        <div className={`timer ${lowTime ? 'low' : ''}`}>{fmtCountdown(remaining)}</div>
      </header>

      <div className="exam-layout">
        <aside className="nav-card">
          <h3>Điều hướng câu hỏi</h3>
          <div className="nav-profile">
            <Avatar name={data.user.full_name} url={data.user.avatar_url} size={100} />
            <div className="nav-name">{data.user.full_name}</div>
          </div>
          <div className="qgrid">
            {data.questions.map((q, i) => {
              const a = answers[q.id];
              return (
                <button key={q.id} className={`qbtn ${isAnswered(a) ? 'answered' : ''} ${a?.is_flagged ? 'flagged' : ''}`} onClick={() => scrollTo(i)}>
                  {i + 1}
                </button>
              );
            })}
          </div>
          <div className="legend">
            <span><i className="lg-answered" /> Đã làm ({stats.answered}/{total})</span>
            <span><i className="lg-flag" /> Đánh dấu ({stats.flagged})</span>
          </div>
          <button className="btn-submit-soft" onClick={() => setConfirm('submit')} disabled={submitting}>Nộp bài</button>
        </aside>

        <main className="questions">
          {data.questions.map((q, i) => (
            <QuestionCard
              key={q.id}
              index={i}
              q={q}
              answer={answers[q.id] || {}}
              onChange={(patch, debounce) => update(q.id, patch, debounce)}
              onFlag={() => update(q.id, { is_flagged: !answers[q.id]?.is_flagged })}
            />
          ))}
          <button className="btn btn-primary btn-lg" onClick={() => setConfirm('submit')} disabled={submitting}>
            {submitting ? 'Đang nộp bài...' : 'Nộp bài'}
          </button>
        </main>
      </div>
      <Footer />
      <ScrollTopButton />

      <Modal
        open={confirm === 'submit'}
        title="Xác nhận nộp bài"
        onClose={() => setConfirm(null)}
        actions={<>
          <button className="btn btn-outline" onClick={() => setConfirm(null)}>Làm tiếp</button>
          <button className="btn btn-primary" onClick={() => submit(false)}>Nộp bài</button>
        </>}
      >
        <p>Bạn đã trả lời <b>{stats.answered}/{total}</b> câu{stats.flagged ? `, còn ${stats.flagged} câu đang đánh dấu` : ''}.</p>
        {stats.answered < total && <p className="text-red">Còn {total - stats.answered} câu chưa trả lời.</p>}
        <p className="muted">Sau khi nộp bạn sẽ không thể sửa đáp án.</p>
      </Modal>

      <Modal
        open={confirm === 'leave'}
        title="Rời khỏi bài thi?"
        onClose={() => setConfirm(null)}
        actions={<>
          <button className="btn btn-outline" onClick={() => setConfirm(null)}>Ở lại</button>
          <button className="btn btn-primary" onClick={() => { submittedRef.current = true; navigate(-1); }}>Rời đi</button>
        </>}
      >
        <p>Bài làm đã được lưu tự động. Thời gian vẫn tiếp tục chạy, bạn có thể quay lại trước khi hết giờ. Hết giờ hệ thống sẽ tự nộp bài.</p>
      </Modal>
    </div>
  );
}
