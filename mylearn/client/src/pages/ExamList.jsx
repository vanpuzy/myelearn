import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { CountBadge, EmptyState, ErrorBox, Spinner } from '../components/ui.jsx';
import { useApi } from '../lib/api.js';
import { fmtDate, fmtDateTime, fmtScore } from '../lib/format.js';

const TITLES = { required: 'Bài thi bắt buộc', practice: 'Thi thử' };

function ExamCard({ exam }) {
  const status = exam.active_attempt_id
    ? ['Đang làm', 'badge-orange']
    : exam.finished_count
      ? [exam.passed ? 'Đạt' : 'Chưa đạt', exam.passed ? 'badge-green' : 'badge-red']
      : exam.window === 'upcoming' ? ['Sắp diễn ra', 'badge-white'] : ['Chưa làm', 'badge-white'];
  return (
    <Link to={`/exams/${exam.id}`} className="exam-card">
      <div className="exam-card-top">
        <span className="exam-tag">{exam.tag || TITLES[exam.kind]}</span>
        <span className={`badge ${status[1]}`}>{status[0]}</span>
      </div>
      <h3 className="clamp-2">{exam.title}</h3>
      <ul className="exam-facts">
        <li><Icon name="calendar" size={16} /> {exam.close_at ? `Hạn: ${fmtDateTime(exam.close_at)}` : 'Không giới hạn thời gian'}</li>
        <li><Icon name="clock" size={16} /> {exam.duration_minutes} phút · {exam.question_count} câu</li>
        <li><Icon name="refresh" size={16} /> Đã làm {exam.attempts_used}{exam.max_attempts < 999 ? `/${exam.max_attempts}` : ''} lần</li>
        {exam.final_score !== null && <li><Icon name="target" size={16} /> Điểm: <b>{fmtScore(exam.final_score)}/{fmtScore(exam.max_score)}</b></li>}
      </ul>
      <span className="exam-card-cta">{exam.active_attempt_id ? 'Tiếp tục làm bài' : exam.finished_count ? 'Xem chi tiết' : 'Vào thi'} <Icon name="arrowRight" size={16} /></span>
    </Link>
  );
}

export default function ExamList({ kind }) {
  const { data, loading, error, reload } = useApi(`/exams?kind=${kind}`);
  const [tag, setTag] = useState('');
  const [filters, setFilters] = useState({ from: '', to: '', result: '', sort: 'newest' });
  const [view, setView] = useState('card');

  const tags = useMemo(() => [...new Set((data || []).map((e) => e.tag).filter(Boolean))], [data]);
  const all = (data || []).filter((e) => !tag || e.tag === tag);

  // "Đang diễn ra" = còn mở và chưa hoàn thành (hoặc đang làm dở). Thi thử luôn hiện ở đây.
  const ongoing = all.filter((e) => e.active_attempt_id || (e.window !== 'closed' && (kind === 'practice' || !e.finished_count)));

  const completed = useMemo(() => {
    let rows = all.filter((e) => e.finished_count > 0);
    if (filters.from) rows = rows.filter((e) => new Date(e.last_submitted_at) >= new Date(filters.from));
    if (filters.to) rows = rows.filter((e) => new Date(e.last_submitted_at) <= new Date(filters.to + 'T23:59:59'));
    if (filters.result) rows = rows.filter((e) => (filters.result === 'pass' ? e.passed : !e.passed));
    const s = {
      newest: (a, b) => new Date(b.last_submitted_at) - new Date(a.last_submitted_at),
      oldest: (a, b) => new Date(a.last_submitted_at) - new Date(b.last_submitted_at),
      score: (a, b) => b.final_score - a.final_score,
    }[filters.sort];
    return [...rows].sort(s);
  }, [all, filters]);

  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  return (
    <div className="container">
      <h1 className="page-title">{TITLES[kind]}</h1>

      {tags.length > 1 && (
        <div className="tag-chips">
          <button className={!tag ? 'on' : ''} onClick={() => setTag('')}>Tất cả</button>
          {tags.map((t) => <button key={t} className={tag === t ? 'on' : ''} onClick={() => setTag(t)}>{t}</button>)}
        </div>
      )}

      <h2 className="section-title">{kind === 'practice' ? 'Đề thi thử' : 'Bài thi đang diễn ra'} <CountBadge value={ongoing.length} /></h2>
      {ongoing.length ? (
        <div className="exam-grid">{ongoing.map((e) => <ExamCard key={e.id} exam={e} />)}</div>
      ) : <EmptyState text="Không có bài thi nào" />}

      <h2 className="section-title">Bài thi đã hoàn thành <CountBadge value={completed.length} /></h2>
      <div className="filter-bar">
        <label className="date-input"><span>Từ ngày</span><input type="date" value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value })} /></label>
        <label className="date-input"><span>Đến ngày</span><input type="date" value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value })} /></label>
        <select value={filters.result} onChange={(e) => setFilters({ ...filters, result: e.target.value })}>
          <option value="">Kết quả</option>
          <option value="pass">Đạt</option>
          <option value="fail">Chưa đạt</option>
        </select>
        <button className="btn-icon-soft" onClick={() => setFilters({ from: '', to: '', result: '', sort: 'newest' })} title="Xoá bộ lọc"><Icon name="refresh" /></button>
        <div className="filter-right">
          <select value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value })}>
            <option value="newest">Mới nhất</option>
            <option value="oldest">Cũ nhất</option>
            <option value="score">Điểm cao nhất</option>
          </select>
          <button className={`view-btn ${view === 'card' ? 'on' : ''}`} onClick={() => setView('card')} aria-label="Dạng thẻ"><Icon name="grid" /></button>
          <button className={`view-btn ${view === 'table' ? 'on' : ''}`} onClick={() => setView('table')} aria-label="Dạng bảng"><Icon name="table" /></button>
        </div>
      </div>

      {completed.length === 0 ? <EmptyState text="Không có dữ liệu" /> : view === 'card' ? (
        <div className="exam-grid">{completed.map((e) => <ExamCard key={e.id} exam={e} />)}</div>
      ) : (
        <div className="table-wrap card">
          <table className="table">
            <thead><tr><th className="left">Tên bài thi</th><th>Số lần làm</th><th>Điểm</th><th>Kết quả</th><th>Nộp gần nhất</th><th /></tr></thead>
            <tbody>
              {completed.map((e) => (
                <tr key={e.id}>
                  <td className="left">{e.title}</td>
                  <td>{e.finished_count}</td>
                  <td><b>{fmtScore(e.final_score)}</b>/{fmtScore(e.max_score)}</td>
                  <td><span className={`badge ${e.passed ? 'badge-green' : 'badge-red'}`}>{e.passed ? 'Đạt' : 'Chưa đạt'}</span></td>
                  <td>{fmtDate(e.last_submitted_at)}</td>
                  <td><Link className="link" to={`/exams/${e.id}`}>Chi tiết</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
