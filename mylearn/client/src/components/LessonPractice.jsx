import { useState } from 'react';
import Icon from './Icon.jsx';
import { Spinner } from './ui.jsx';
import { api, useApi } from '../lib/api.js';
import { toast } from '../lib/toast.js';

/** Một câu ôn tập: chọn đáp án → "Kiểm tra" → hiện đúng/sai, đáp án đúng và giải thích ngay */
function PracticeQuestion({ lessonId, index, q, state, onChange }) {
  const { answer = {}, result } = state;
  const multi = q.type === 'multiple';
  const selected = answer.selected_option_ids || [];
  const [busy, setBusy] = useState(false);
  const done = !!result;
  const hasAnswer = q.type === 'short_text' ? !!(answer.text_answer || '').trim() : selected.length > 0;

  const toggle = (id) => {
    if (done) return;
    const ids = multi ? (selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]) : [id];
    onChange({ answer: { ...answer, selected_option_ids: ids } });
  };
  const check = async () => {
    setBusy(true);
    try {
      const r = await api(`/lessons/${lessonId}/practice/${q.id}/check`, { method: 'POST', body: answer });
      onChange({ result: r });
    } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  };

  return (
    <section className={`qcard practice-q ${done ? (result.is_correct ? 'qcard-correct' : 'qcard-wrong') : ''}`}>
      <div className="qhead">
        <h4>Câu {index + 1}</h4>
        {done && <span className={`badge ${result.is_correct ? 'badge-green' : 'badge-red'}`}>{result.is_correct ? 'Đúng' : 'Sai'}</span>}
      </div>
      <div className="qtext">
        {q.content}
        {multi && !/chọn/i.test(q.content) && <span className="muted"> (Chọn {q.correct_count} đáp án)</span>}
      </div>
      {q.type === 'short_text' ? (
        <div className="text-answer">
          <input
            type="text" placeholder="Nhập câu trả lời..." value={answer.text_answer || ''} disabled={done} maxLength={1000}
            onChange={(e) => onChange({ answer: { ...answer, text_answer: e.target.value } })}
            onKeyDown={(e) => e.key === 'Enter' && hasAnswer && !done && check()}
          />
          {done && !result.is_correct && <div className="answer-line is-correct">Đáp án đúng: <b>{result.accepted_answers.join(' / ')}</b></div>}
        </div>
      ) : (
        <div className="options">
          {q.options.map((o) => {
            const picked = selected.includes(o.id);
            const isRight = done && result.correct_option_ids.includes(o.id);
            const cls = !done ? '' : isRight ? 'is-correct' : picked ? 'is-wrong' : '';
            return (
              <label key={o.id} className={`opt ${done ? 'readonly' : ''} ${cls}`}>
                <input type={multi ? 'checkbox' : 'radio'} name={`p${q.id}`} checked={picked} disabled={done} onChange={() => toggle(o.id)} />
                <span>{o.content}</span>
                {isRight && <Icon name="check" size={18} className="text-green opt-mark" />}
                {done && !isRight && picked && <Icon name="x" size={18} className="text-red opt-mark" />}
              </label>
            );
          })}
        </div>
      )}
      {done && result.explanation && <div className="explain"><b>Giải thích:</b> {result.explanation}</div>}
      <div className="practice-actions">
        {done
          ? <button className="btn btn-outline btn-sm" onClick={() => onChange({ answer: {}, result: null })}><Icon name="refresh" size={15} /> Làm lại câu này</button>
          : <button className="btn btn-primary btn-sm" disabled={!hasAnswer || busy} onClick={check}>{busy ? 'Đang kiểm tra...' : 'Kiểm tra'}</button>}
      </div>
    </section>
  );
}

export default function LessonPractice({ lessonId }) {
  const { data, loading, error } = useApi(`/lessons/${lessonId}/practice`);
  const [states, setStates] = useState({});
  if (loading) return <Spinner />;
  if (error || !data.questions.length) return null;

  const qs = data.questions;
  const checked = qs.filter((q) => states[q.id]?.result);
  const correct = checked.filter((q) => states[q.id].result.is_correct).length;

  return (
    <section className="lesson-block">
      <div className="lesson-block-head">
        <div>
          <h2><Icon name="book" size={22} /> Ôn tập</h2>
          <p className="muted">Trả lời từng câu và bấm “Kiểm tra” để xem ngay đáp án, giải thích. Phần này không tính điểm.</p>
        </div>
        <div className="practice-score">
          <b>{correct}/{qs.length}</b>
          <span>câu đúng · đã làm {checked.length}</span>
          {checked.length > 0 && <button className="link small" onClick={() => setStates({})}>Làm lại tất cả</button>}
        </div>
      </div>
      {qs.map((q, i) => (
        <PracticeQuestion
          key={q.id} lessonId={lessonId} index={i} q={q} state={states[q.id] || {}}
          onChange={(patch) => setStates((s) => ({ ...s, [q.id]: { ...s[q.id], ...patch } }))}
        />
      ))}
    </section>
  );
}
