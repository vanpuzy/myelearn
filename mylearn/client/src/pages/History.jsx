import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CountBadge, EmptyState, ErrorBox, ProgressBar, Spinner, Tabs, Thumb } from '../components/ui.jsx';
import { useApi } from '../lib/api.js';
import { ATTEMPT_STATUS, fmtDate, fmtDateTime, fmtScore } from '../lib/format.js';

const KIND = { course_quiz: 'Kiểm tra khoá học', required: 'Bắt buộc', practice: 'Thi thử' };

export default function History() {
  const [sp, setSp] = useSearchParams();
  const tab = sp.get('tab') || 'courses';
  const [status, setStatus] = useState('');
  const { data, loading, error, reload } = useApi('/me/history');

  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  const courses = data.courses.filter((c) => !status || c.my_status === status);

  return (
    <div className="container">
      <h1 className="page-title">Học tập của tôi</h1>
      <Tabs value={tab} onChange={(v) => setSp({ tab: v })} tabs={[
        { value: 'courses', label: `Khoá học (${data.courses.length})` },
        { value: 'exams', label: `Lịch sử thi (${data.attempts.length})` },
      ]} />

      {tab === 'courses' ? (
        <>
          <div className="tag-chips">
            {[['', 'Tất cả'], ['in_progress', 'Đang học'], ['completed', 'Đã hoàn thành']].map(([v, l]) => (
              <button key={v} className={status === v ? 'on' : ''} onClick={() => setStatus(v)}>
                {l} <CountBadge value={v ? data.courses.filter((c) => c.my_status === v).length : data.courses.length} />
              </button>
            ))}
          </div>
          {courses.length === 0 ? <EmptyState text="Chưa có khoá học" /> : (
            <div className="history-list">
              {courses.map((c) => (
                <Link key={c.id} to={`/courses/${c.slug}`} className="history-item">
                  <Thumb course={c} />
                  <div className="history-body">
                    <div className="chips">
                      {c.category_name && <span className="chip">{c.category_name}</span>}
                      {c.is_required && <span className="chip chip-red">Bắt buộc</span>}
                    </div>
                    <h3>{c.title}</h3>
                    <div className="card-progress">
                      <ProgressBar value={c.my_progress} color={c.my_status === 'completed' ? 'var(--green)' : undefined} />
                      <span>{c.my_progress}%</span>
                    </div>
                    <small className="muted">
                      Tham gia {fmtDate(c.enrolled_at)}{c.completed_at ? ` · Hoàn thành ${fmtDate(c.completed_at)}` : ''}
                    </small>
                  </div>
                  <span className="btn btn-outline">{c.my_status === 'completed' ? 'Xem lại' : 'Tiếp tục học'}</span>
                </Link>
              ))}
            </div>
          )}
        </>
      ) : data.attempts.length === 0 ? <EmptyState text="Bạn chưa làm bài thi nào" variant="qa" /> : (
        <div className="table-wrap card">
          <table className="table">
            <thead><tr><th className="left">Bài thi</th><th>Loại</th><th>Lần</th><th>Bắt đầu</th><th>Trạng thái</th><th>Điểm</th><th>Kết quả</th><th /></tr></thead>
            <tbody>
              {data.attempts.map((a) => (
                <tr key={a.id}>
                  <td className="left">{a.exam_title}</td>
                  <td>{KIND[a.exam_kind]}</td>
                  <td>{a.attempt_no}</td>
                  <td>{fmtDateTime(a.started_at)}</td>
                  <td>{ATTEMPT_STATUS[a.status]}</td>
                  <td><b>{fmtScore(a.score)}</b></td>
                  <td>{a.status === 'in_progress' ? '-' : <span className={`badge ${a.passed ? 'badge-green' : 'badge-red'}`}>{a.passed ? 'Đạt' : 'Không đạt'}</span>}</td>
                  <td>
                    <Link className="link" to={a.status === 'in_progress' ? `/attempts/${a.id}` : `/attempts/${a.id}/review`}>
                      {a.status === 'in_progress' ? 'Tiếp tục' : 'Xem lại'}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
