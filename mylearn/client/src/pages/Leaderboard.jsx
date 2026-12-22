import { Avatar, ErrorBox, Spinner } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { useApi } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { fmtNumber } from '../lib/format.js';

export default function Leaderboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useApi('/leaderboard');
  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  const [first, second, third] = data.top;
  const podium = [second, first, third].filter(Boolean);

  return (
    <div className="container narrow">
      <h1 className="page-title">Bảng xếp hạng</h1>
      <p className="muted">Điểm = 100 × số khoá học hoàn thành + 10 × tổng điểm cao nhất của mỗi bài thi. Cập nhật mỗi phút.</p>

      <div className="podium">
        {podium.map((u) => (
          <div key={u.id} className={`podium-item rank-${u.rank}`}>
            <Avatar name={u.full_name} url={u.avatar_url} size={u.rank === 1 ? 84 : 68} />
            <b>{u.full_name}</b>
            <small className="muted">{u.department}</small>
            <div className="podium-bar"><Icon name="trophy" size={22} /> <span>#{u.rank}</span><b>{fmtNumber(u.points)} điểm</b></div>
          </div>
        ))}
      </div>

      {data.me && (
        <div className="my-rank">
          <span>Hạng của bạn</span><b>#{data.me.rank}</b><span className="muted">/ {data.total}</span>
          <span className="spacer" /><b>{fmtNumber(data.me.points)} điểm</b>
        </div>
      )}

      <div className="table-wrap card">
        <table className="table">
          <thead><tr><th>Hạng</th><th className="left">Học viên</th><th>Khoá hoàn thành</th><th>Bài thi</th><th>Điểm</th></tr></thead>
          <tbody>
            {data.top.map((u) => (
              <tr key={u.id} className={u.id === user.id ? 'row-me' : ''}>
                <td><b>{u.rank}</b></td>
                <td className="left"><div className="user-cell"><Avatar name={u.full_name} url={u.avatar_url} size={34} /><div><b>{u.full_name}</b><small className="muted">{u.department}</small></div></div></td>
                <td>{u.completed_courses}</td>
                <td>{u.exams_taken}</td>
                <td><b>{fmtNumber(u.points)}</b></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
