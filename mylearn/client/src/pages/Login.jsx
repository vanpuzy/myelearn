import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { Logo } from '../components/ui.jsx';

export function AuthShell({ title, subtitle, children }) {
  return (
    <div className="auth">
      <div className="auth-art">
        <div className="auth-brand"><Logo size={44} /><span>MyLearn</span></div>
        <h2>Học mỗi ngày,<br />tiến bộ mỗi tuần.</h2>
        <p>Khoá học, bài thi và chứng chỉ – tất cả ở một nơi.</p>
        <div className="auth-shapes"><i /><i /><i /></div>
      </div>
      <div className="auth-form-wrap">
        <div className="auth-form">
          <h1>{title}</h1>
          <p className="muted">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const loc = useLocation();
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={loc.state?.from || '/'} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(form.username.trim(), form.password);
      navigate(loc.state?.from || '/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Đăng nhập" subtitle="Chào mừng bạn quay lại!">
      <form onSubmit={submit} className="form">
        <label>Tên đăng nhập hoặc email
          <input autoFocus value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required />
        </label>
        <label>Mật khẩu
          <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        </label>
        {error && <div className="form-error">{error}</div>}
        <button className="btn btn-primary btn-lg btn-block" disabled={busy}>{busy ? 'Đang đăng nhập...' : 'Đăng nhập'}</button>
      </form>
      <p className="auth-switch">Chưa có tài khoản? <Link to="/register">Đăng ký</Link></p>
      <div className="demo-hint">Tài khoản demo: <b>hocvien</b> / <b>Hocvien@123</b></div>
    </AuthShell>
  );
}
