import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, useApi } from '../lib/api.js';
import { ATTEMPT_STATUS, GRADING, fmtDateTime, fmtScore } from '../lib/format.js';
import { toast } from '../lib/toast.js';
import { EmptyState, ErrorBox, Spinner } from './ui.jsx';

/** Khung thông tin bài thi + lịch sử các lần thi + nút Làm bài (dùng trong khoá học và trang bài thi) */
export default function ExamInfoPanel({ examId, heading }) {
  const { data: exam, loading, error, reload } = useApi(`/exams/${examId}`);
  const [starting, setStarting] = useState(false);
  const navigate = useNavigate();

  if (loading && !exam) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  const start = async () => {
    setStarting(true);
    try {
      const r = await api(`/exams/${exam.id}/attempts`, { method: 'POST' });
      navigate(`/attempts/${r.attempt_id}`);
    } catch (e) {
      toast(e.message, 'error');
      reload();
    } finally {
      setStarting(false);
    }
  };

  const info = [
    ['Thời gian diễn ra', `${exam.open_at ? fmtDateTime(exam.open_at) : 'Mở ngay'} - ${exam.close_at ? fmtDateTime(exam.close_at) : ''}`],
    ['Ca thi', exam.title],
    ['Tối đa', exam.max_attempts >= 999 ? 'Không giới hạn' : `${exam.max_attempts} lần`],
    ['Thời gian làm bài', `${exam.duration_minutes} phút`],
    ['Điểm đạt', `${fmtScore(exam.pass_score)}/${fmtScore(exam.max_score)}`],
    ['Cách thức lấy điểm', GRADING[exam.grading_method]],
    ['Số câu hỏi', exam.question_count],
    ['Kết quả', exam.passed === null ? '-' : exam.passed ? 'Đạt' : 'Chưa đạt'],
  ];

  return (
    <div className="exam-panel">
      {heading !== false && <h1 className="page-title">{heading || exam.title}</h1>}
      <section className="info-card">
        <div className="info-grid">
          {info.map(([k, v]) => (
            <div className="info-item" key={k}>
              <div className="info-label">{k}</div>
              <div className={`info-value ${k === 'Kết quả' && exam.passed !== null ? (exam.passed ? 'text-green' : 'text-red') : ''}`}>{v}</div>
            </div>
          ))}
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Lần thi</th><th>Trạng thái</th><th>Thời gian bắt đầu</th><th>Thời gian nộp bài</th><th>Vi phạm (lần)</th><th>Điểm</th><th /></tr>
            </thead>
            <tbody>
              {exam.attempts.map((a) => (
                <tr key={a.id}>
                  <td>{a.attempt_no}</td>
                  <td>
                    {a.status === 'in_progress'
                      ? <span className="badge badge-orange">Đang làm</span>
                      : <span className={`badge ${a.passed ? 'badge-green' : 'badge-red'}`}>{a.passed ? 'Đạt' : 'Không đạt'}</span>}
                  </td>
                  <td>{fmtDateTime(a.started_at)}</td>
                  <td>{a.submitted_at ? fmtDateTime(a.submitted_at) : ATTEMPT_STATUS[a.status]}</td>
                  <td>{a.violations}</td>
                  <td><b>{fmtScore(a.score)}</b></td>
                  <td>
                    {a.status === 'in_progress'
                      ? <Link className="link" to={`/attempts/${a.id}`}>Tiếp tục</Link>
                      : <Link className="link" to={`/attempts/${a.id}/review`}>Xem lại</Link>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {exam.attempts.length === 0 && <EmptyState text="Chưa có bài thi." variant="qa" />}
        </div>
        <div className="exam-summary">Kết quả làm bài: {exam.final_score === null ? '-' : `${fmtScore(exam.final_score)}/${fmtScore(exam.max_score)}`}</div>
      </section>

      <div className="exam-actions">
        <button className="btn btn-primary btn-lg" disabled={!exam.can_start || starting} onClick={start}>
          {starting ? 'Đang chuẩn bị đề...' : exam.active_attempt_id ? 'Tiếp tục làm bài' : 'Làm bài'}
        </button>
        {exam.reason && <span className="muted">{exam.reason}</span>}
        {exam.can_start && !exam.active_attempt_id && exam.max_attempts < 999 && (
          <span className="muted">Còn {exam.max_attempts - exam.attempts_used} lượt</span>
        )}
      </div>
    </div>
  );
}
