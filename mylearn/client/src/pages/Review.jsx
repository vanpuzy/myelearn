import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import ResultCard from '../components/ResultCard.jsx';
import { ErrorBox, Footer, ScrollTopButton, Spinner } from '../components/ui.jsx';
import { useApi } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { QTYPE, fmtScore } from '../lib/format.js';

/** Danh sách câu hỏi kèm đáp án đúng/sai và giải thích */
export function AnswerReview({ questions }) {
  return questions.map((q, i) => {
    const sel = q.selected_option_ids || [];
    return (
      <section key={q.id} className={`qcard ${q.is_correct ? 'qcard-correct' : 'qcard-wrong'}`} id={`q-${i}`}>
        <div className="qhead">
          <h4>Câu hỏi {i + 1}</h4>
          <span className={`badge ${q.is_correct ? 'badge-green' : 'badge-red'}`}>{q.is_correct ? 'Đúng' : 'Sai'}</span>
          <span className="muted small">{fmtScore(q.points_awarded ?? 0)}/{fmtScore(q.points)} điểm · {QTYPE[q.type]}</span>
        </div>
        <div className="qtext">{q.content}</div>
        {q.type === 'short_text' ? (
          <div className="text-answer">
            <div className={`answer-line ${q.is_correct ? 'is-correct' : 'is-wrong'}`}>Bạn trả lời: <b>{q.text_answer || '(bỏ trống)'}</b></div>
            {!q.is_correct && <div className="answer-line is-correct">Đáp án đúng: <b>{q.accepted_answers.join(' / ')}</b></div>}
          </div>
        ) : (
          <div className="options">
            {q.options.map((o) => {
              const picked = sel.includes(o.id);
              const cls = o.is_correct ? 'is-correct' : picked ? 'is-wrong' : '';
              return (
                <div key={o.id} className={`opt readonly ${cls}`}>
                  <input type={q.type === 'multiple' ? 'checkbox' : 'radio'} checked={picked} readOnly disabled />
                  <span>{o.content}</span>
                  {o.is_correct && <Icon name="check" size={18} className="text-green opt-mark" />}
                  {!o.is_correct && picked && <Icon name="x" size={18} className="text-red opt-mark" />}
                </div>
              );
            })}
          </div>
        )}
        {q.explanation && <div className="explain"><b>Giải thích:</b> {q.explanation}</div>}
      </section>
    );
  });
}

export default function Review() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: r, loading, error, reload } = useApi(`/attempts/${id}/review`);
  const [showDetail, setShowDetail] = useState(false);

  if (loading) return <Spinner />;
  if (error) return <div className="container"><ErrorBox message={error} onRetry={reload} /></div>;

  const back = () => navigate(r.exam.course_id ? `/learn/${r.exam.course_id}` : `/exams/${r.exam.id}`);
  const toggleDetail = () => {
    setShowDetail(!showDetail);
    if (!showDetail) setTimeout(() => document.getElementById('answer-detail')?.scrollIntoView({ behavior: 'smooth' }), 50);
  };

  return (
    <div className="exam-page">
      <header className="topbar exam-top">
        <button className="icon-btn" aria-label="Menu" onClick={back}><Icon name="menu" size={22} /></button>
        <span className="divider-v" />
        <button className="icon-btn round" onClick={back} aria-label="Quay lại"><Icon name="left" size={18} /></button>
        <h1 className="exam-title">{r.exam.title}</h1>
        {r.show_answers && (
          <button className="btn btn-review" onClick={toggleDetail}>{showDetail ? 'Ẩn đáp án' : 'Xem lại bài thi'}</button>
        )}
      </header>

      <main className="result-page">
        <ResultCard r={r} user={user} />

        {!r.show_answers && (
          <div className="notice result-note">
            <Icon name="info" />
            {r.exam.show_review === 'after_close'
              ? 'Đáp án chi tiết sẽ được công bố sau khi kỳ thi kết thúc.'
              : 'Bài thi này chỉ hiển thị điểm, không công bố đáp án.'}
          </div>
        )}

        {showDetail && r.show_answers && (
          <div id="answer-detail" className="result-detail">
            <AnswerReview questions={r.questions} />
          </div>
        )}
      </main>
      <Footer />
      <ScrollTopButton />
    </div>
  );
}
