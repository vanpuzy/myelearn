import { useCallback, useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import ResultCard from './ResultCard.jsx';
import { Modal, Spinner } from './ui.jsx';
import { QuestionCard, isAnswered } from '../pages/Attempt.jsx';
import { api, useApi } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { fmtCountdown, fmtScore } from '../lib/format.js';
import { toast } from '../lib/toast.js';

/** Bài kiểm tra cuối bài học: làm ngay trong trang, nộp bài rồi chỉ xem kết quả (không hiện đáp án) */
export default function LessonTest({ examId, onFinished }) {
  const { user } = useAuth();
  const { data: exam, loading, reload } = useApi(`/exams/${examId}`);
  const [attempt, setAttempt] = useState(null); // đề đang làm
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null); // dữ liệu /review sau khi nộp
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const offset = useRef(0);
  const timers = useRef({});
  const answersRef = useRef({});
  const submitted = useRef(false);
  answersRef.current = answers;

  const open = async (attemptId) => {
    const d = await api(`/attempts/${attemptId}`);
    if (d.finished) return showResult(attemptId);
    offset.current = new Date(d.server_time).getTime() - Date.now();
    submitted.current = false;
    setAnswers(Object.fromEntries(d.questions.map((q) => [q.id, q.answer])));
    setAttempt({ ...d, id: attemptId });
    setResult(null);
  };

  const showResult = async (attemptId) => {
    setResult(await api(`/attempts/${attemptId}/review`));
    setAttempt(null);
  };

  const start = async () => {
    setBusy(true);
    try {
      const { attempt_id: aid } = await api(`/exams/${examId}/attempts`, { method: 'POST' });
      await open(aid);
      setTimeout(() => document.getElementById('lesson-test')?.scrollIntoView({ behavior: 'smooth' }), 50);
    } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  };

  const save = useCallback(async (qid, patch) => {
    try { await api(`/attempts/${attempt.id}/answers/${qid}`, { method: 'PUT', body: patch }); }
    catch (e) { if (e.status === 409) toast(e.message, 'error'); }
  }, [attempt]);

  const update = (qid, patch, debounce = false) => {
    setAnswers((p) => ({ ...p, [qid]: { ...p[qid], ...patch } }));
    clearTimeout(timers.current[qid]);
    if (debounce) timers.current[qid] = setTimeout(() => { delete timers.current[qid]; save(qid, patch); }, 600);
    else save(qid, patch);
  };

  const submit = useCallback(async (auto = false) => {
    if (submitted.current || !attempt) return;
    submitted.current = true;
    setConfirm(false);
    setBusy(true);
    try {
      // lưu nốt các câu điền từ đang chờ
      const pending = Object.keys(timers.current).map(Number);
      Object.values(timers.current).forEach(clearTimeout);
      timers.current = {};
      for (const qid of pending) await save(qid, { text_answer: answersRef.current[qid]?.text_answer ?? '' });
      await api(`/attempts/${attempt.id}/submit`, { method: 'POST' });
      if (auto) toast('Hết giờ – hệ thống đã tự động nộp bài', 'info');
      await showResult(attempt.id);
      reload();
      onFinished?.();
      setTimeout(() => document.getElementById('lesson-test')?.scrollIntoView({ behavior: 'smooth' }), 50);
    } catch (e) {
      submitted.current = false;
      toast(e.message, 'error');
    } finally { setBusy(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, save]);

  // đồng hồ đếm ngược
  const remaining = attempt ? new Date(attempt.deadline_at).getTime() - (now + offset.current) : 0;
  useEffect(() => {
    if (!attempt) return undefined;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [attempt]);
  useEffect(() => { if (attempt && remaining <= 0) submit(true); }, [attempt, remaining, submit]);

  if (loading && !exam) return <Spinner />;
  if (!exam) return null;

  const answered = attempt ? attempt.questions.filter((q) => isAnswered(answers[q.id])).length : 0;
  const total = attempt?.questions.length || 0;
  const lastDone = [...(exam.attempts || [])].reverse().find((a) => a.status !== 'in_progress');

  return (
    <section className="lesson-block" id="lesson-test">
      <div className="lesson-block-head">
        <div>
          <h2><Icon name="exam" size={22} /> Bài kiểm tra</h2>
          <p className="muted">Làm hết rồi nộp bài để xem điểm. Đạt từ {fmtScore(exam.pass_score)}/{fmtScore(exam.max_score)} điểm để hoàn thành bài học.</p>
        </div>
        {attempt && <div className={`timer small-timer ${remaining < 60_000 ? 'low' : ''}`}>{fmtCountdown(remaining)}</div>}
      </div>

      {/* ---- đang làm bài ---- */}
      {attempt && (
        <>
          {attempt.questions.map((q, i) => (
            <QuestionCard key={q.id} idPrefix="lt" index={i} q={q} answer={answers[q.id] || {}} onChange={(p, d) => update(q.id, p, d)} />
          ))}
          <div className="test-submit-bar">
            <span className="muted">Đã trả lời {answered}/{total} câu</span>
            <button className="btn btn-primary" disabled={busy} onClick={() => setConfirm(true)}>{busy ? 'Đang nộp...' : 'Nộp bài'}</button>
          </div>
        </>
      )}

      {/* ---- kết quả ---- */}
      {!attempt && result && (
        <>
          <ResultCard r={result} user={user} />
          <div className="test-after">
            {exam.can_start
              ? <button className="btn btn-outline" disabled={busy} onClick={start}><Icon name="refresh" size={16} /> Làm lại ({exam.attempts_used}/{exam.max_attempts} lần)</button>
              : <span className="muted">{exam.reason}</span>}
          </div>
        </>
      )}

      {/* ---- giới thiệu ---- */}
      {!attempt && !result && (
        <div className="test-intro card">
          <div className="test-facts">
            <div><span>Số câu</span><b>{exam.question_count}</b></div>
            <div><span>Thời gian</span><b>{exam.duration_minutes} phút</b></div>
            <div><span>Điểm đạt</span><b>{fmtScore(exam.pass_score)}/{fmtScore(exam.max_score)}</b></div>
            <div><span>Đã làm</span><b>{exam.attempts_used}/{exam.max_attempts} lần</b></div>
            {exam.final_score !== null && (
              <div><span>Điểm cao nhất</span><b className={exam.passed ? 'text-green' : 'text-red'}>{fmtScore(exam.final_score)}</b></div>
            )}
          </div>
          <div className="test-intro-actions">
            {lastDone && <button className="btn btn-outline" onClick={() => showResult(lastDone.id)}>Xem kết quả lần gần nhất</button>}
            {exam.active_attempt_id
              ? <button className="btn btn-primary" onClick={() => open(exam.active_attempt_id)}>Tiếp tục làm bài</button>
              : exam.can_start
                ? <button className="btn btn-primary" disabled={busy || !exam.question_count} onClick={start}>Làm bài kiểm tra</button>
                : <span className="muted">{exam.reason}</span>}
          </div>
        </div>
      )}

      <Modal
        open={confirm} title="Nộp bài kiểm tra?" onClose={() => setConfirm(false)}
        actions={<>
          <button className="btn btn-outline" onClick={() => setConfirm(false)}>Làm tiếp</button>
          <button className="btn btn-primary" onClick={() => submit(false)}>Nộp bài</button>
        </>}
      >
        <p>Bạn đã trả lời <b>{answered}/{total}</b> câu.</p>
        {answered < total && <p className="text-red">Còn {total - answered} câu chưa trả lời.</p>}
        <p className="muted">Sau khi nộp bạn sẽ chỉ xem được điểm, không xem đáp án.</p>
      </Modal>
    </section>
  );
}
