import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { AuthShell } from './Login.jsx';

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: '', username: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) return setError('Mật khẩu nhập lại không khớp');
    setBusy(true);
    setError('');
    try {
      const { confirm, ...payload } = form;
      await register(payload);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Tạo tài khoản" subtitle="Bắt đầu hành trình học tập của bạn">
      <form onSubmit={submit} className="form">
        <label>Họ và tên<input autoFocus value={form.full_name} onChange={set('full_name')} required /></label>
        <label>Tên đăng nhập<input value={form.username} onChange={set('username')} required /></label>
        <label>Email<input type="email" value={form.email} onChange={set('email')} required /></label>
        <div className="form-row">
          <label>Mật khẩu<input type="password" value={form.password} onChange={set('password')} required minLength={6} /></label>
          <label>Nhập lại mật khẩu<input type="password" value={form.confirm} onChange={set('confirm')} required /></label>
        </div>
        {error && <div className="form-error">{error}</div>}
        <button className="btn btn-primary btn-lg btn-block" disabled={busy}>{busy ? 'Đang tạo...' : 'Đăng ký'}</button>
      </form>
      <p className="auth-switch">Đã có tài khoản? <Link to="/login">Đăng nhập</Link></p>
    </AuthShell>
  );
}
