import { Logo } from './ui.jsx';
import { fmtDateTime, fmtScore, initials } from '../lib/format.js';

/** Thẻ kết quả bài thi: thông tin người làm, thống kê câu trả lời và điểm. `r` là dữ liệu /attempts/:id/review */
export default function ResultCard({ r, user }) {
  const answered = r.answered_count ?? r.correct_count;
  const wrong = Math.max(0, answered - r.correct_count);
  const unanswered = Math.max(0, r.question_count - answered);
  const minutes = Math.max(0, (new Date(r.submitted_at) - new Date(r.started_at)) / 60000);
  const pct = r.exam.max_score ? Math.min(1, Math.max(0, (r.score ?? 0) / r.exam.max_score)) : 0;

  return (
    <div className="result-wrap">
      <div className="result-top">
        <div className="result-brand"><Logo size={44} /><span>MyLearn</span></div>
        <div className="result-tab">
          <span>KẾT QUẢ</span>
          <b>{r.exam.title}</b>
        </div>
      </div>
      <div className={`result-card ${r.passed ? 'pass' : 'fail'}`}>
        <div className="result-photo">
          {user.avatar_url ? <img src={user.avatar_url} alt={user.full_name} /> : <span>{initials(user.full_name)}</span>}
        </div>
        <dl className="result-info">
          <div><dt>Tài khoản</dt><dd>{user.username}</dd></div>
          <div><dt>Họ tên</dt><dd>{user.full_name}</dd></div>
          <div><dt>Thời gian bắt đầu</dt><dd>{fmtDateTime(r.started_at)}</dd></div>
          <div><dt>Thời gian kết thúc</dt><dd>{fmtDateTime(r.submitted_at)}</dd></div>
          <div><dt>Tổng thời gian</dt><dd>{minutes.toFixed(2).replace('.', ',')} phút</dd></div>
          <div><dt>Lần làm</dt><dd>{r.attempt_no}{r.status === 'expired' ? ' · tự nộp khi hết giờ' : ''}</dd></div>
        </dl>
        <div className="result-stats">
          <div><span>Số câu đã trả lời</span><b>{answered}/{r.question_count}</b></div>
          <div><span>Trả lời đúng</span><b>{r.correct_count}</b></div>
          <div><span>Trả lời sai</span><b>{wrong}</b></div>
          <div><span>Chưa trả lời</span><b>{unanswered}</b></div>
        </div>
        <div className="result-score-box">
          <span className="result-score-label">Điểm</span>
          <div className="score-ring" style={{ '--pct': pct }} role="img" aria-label={`Điểm ${fmtScore(r.score)} trên ${fmtScore(r.exam.max_score)}`}>
            <b>{fmtScore(r.score)}</b>
            <small>/{fmtScore(r.exam.max_score)}</small>
          </div>
          <span className={`result-verdict ${r.passed ? 'pass' : 'fail'}`}>
            {r.passed ? 'Đạt' : 'Chưa đạt'} · cần {fmtScore(r.exam.pass_score)}
          </span>
        </div>
      </div>
    </div>
  );
}
