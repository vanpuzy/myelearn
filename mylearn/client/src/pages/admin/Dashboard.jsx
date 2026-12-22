import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ErrorBox, Spinner } from '../../components/ui.jsx';
import { AdminPage } from '../../components/admin/shared.jsx';
import { useApi } from '../../lib/api.js';
import { fmtDateTime, fmtNumber, fmtScore } from '../../lib/format.js';

function StatTile({ label, value, sub }) {
  return (
    <div className="stat-tile">
      <span className="stat-label">{label}</span>
      <b className="stat-value">{value}</b>
      {sub && <span className="stat-sub">{sub}</span>}
    </div>
  );
}

/** Biểu đồ cột 1 chuỗi: số lượt thi theo ngày (hover hiện tooltip, có bảng thay thế) */
function AttemptsChart({ data }) {
  const [hover, setHover] = useState(null);
  const [showTable, setShowTable] = useState(false);
  const max = Math.max(1, ...data.map((d) => d.attempts));
  const nice = Math.ceil(max / 5) * 5 || 5;
  const label = (day) => { const [, m, d] = day.split('-'); return `${d}/${m}`; };

  return (
    <section className="card pad">
      <div className="chart-head">
        <h3>Lượt thi 14 ngày gần đây</h3>
        <button className="link small" onClick={() => setShowTable(!showTable)}>{showTable ? 'Xem biểu đồ' : 'Xem dạng bảng'}</button>
      </div>
      {showTable ? (
        <table className="table compact">
          <thead><tr><th className="left">Ngày</th><th>Lượt thi</th></tr></thead>
          <tbody>{data.map((d) => <tr key={d.day}><td className="left">{label(d.day)}</td><td>{d.attempts}</td></tr>)}</tbody>
        </table>
      ) : (
        <div className="bar-chart" role="img" aria-label="Biểu đồ số lượt thi theo ngày">
          <div className="bar-grid">
            {[nice, nice / 2, 0].map((v) => <div key={v} className="grid-line"><span>{v}</span></div>)}
          </div>
          <div className="bars">
            {data.map((d, i) => (
              <div key={d.day} className="bar-slot" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                {hover === i && <div className="bar-tip" style={{ bottom: `calc(${(d.attempts / nice) * 100}% + 6px)` }}><b>{d.attempts}</b> lượt<br /><span>{label(d.day)}</span></div>}
                <div className={`bar ${hover !== null && hover !== i ? 'dim' : ''}`} style={{ height: `${(d.attempts / nice) * 100}%` }} />
                <span className="bar-x">{i % 2 === 1 || i === data.length - 1 ? label(d.day) : ''}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export default function AdminDashboard() {
  const { data, loading, error, reload } = useApi('/admin/stats');
  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const t = data.totals;

  return (
    <AdminPage title="Tổng quan quản trị">
      <div className="stat-row">
        <StatTile label="Học viên" value={fmtNumber(t.students)} sub={`${fmtNumber(t.active_7d)} hoạt động 7 ngày qua`} />
        <StatTile label="Khoá học đang mở" value={fmtNumber(t.courses)} sub={`${fmtNumber(t.enrollments)} lượt ghi danh`} />
        <StatTile label="Lượt thi 7 ngày" value={fmtNumber(t.attempts_7d)} sub={`${t.attempts_live} người đang thi`} />
        <StatTile label="Tỷ lệ đạt 30 ngày" value={t.pass_rate_30d === null ? '–' : `${String(t.pass_rate_30d).replace('.', ',')}%`} sub={`${fmtNumber(t.certificates)} chứng chỉ đã cấp`} />
      </div>

      <div className="admin-grid">
        <AttemptsChart data={data.per_day} />
        <section className="card pad">
          <div className="chart-head"><h3>Khoá học nhiều học viên</h3><Link className="link small" to="/admin/courses">Tất cả</Link></div>
          <table className="table compact">
            <thead><tr><th className="left">Khoá học</th><th>Học viên</th><th>Hoàn thành</th></tr></thead>
            <tbody>
              {data.top_courses.map((c) => (
                <tr key={c.id}>
                  <td className="left"><Link className="link-plain" to={`/admin/courses/${c.id}`}>{c.title}</Link></td>
                  <td>{c.learner_count}</td>
                  <td>{c.learner_count ? Math.round((c.completed / c.learner_count) * 100) : 0}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      <section className="card pad">
        <div className="chart-head"><h3>Lượt thi gần đây</h3></div>
        <div className="table-wrap flat">
          <table className="table">
            <thead><tr><th className="left">Học viên</th><th className="left">Bài thi</th><th>Bắt đầu</th><th>Điểm</th><th>Kết quả</th></tr></thead>
            <tbody>
              {data.recent_attempts.map((a) => (
                <tr key={a.id}>
                  <td className="left"><b>{a.full_name}</b><br /><small className="muted">{a.department}</small></td>
                  <td className="left">{a.exam_title}</td>
                  <td>{fmtDateTime(a.started_at)}</td>
                  <td>{fmtScore(a.score)}{a.score !== null && `/${fmtScore(a.max_score)}`}</td>
                  <td>{a.status === 'in_progress' ? <span className="badge badge-orange">Đang làm</span>
                    : <span className={`badge ${a.passed ? 'badge-green' : 'badge-red'}`}>{a.passed ? 'Đạt' : 'Không đạt'}</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AdminPage>
  );
}
