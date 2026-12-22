import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { Avatar, EmptyState, Logo, Modal, Spinner, Tabs } from '../components/ui.jsx';
import { api, useApi } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { fmtDate, fmtMinutes } from '../lib/format.js';
import { toast } from '../lib/toast.js';

function InfoForm() {
  const { user, setUser } = useAuth();
  const [f, setF] = useState({
    full_name: user.full_name, email: user.email, department: user.department || '', weekly_target_days: user.weekly_target_days,
  });
  const [busy, setBusy] = useState(false);
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api('/me/profile', { method: 'PUT', body: f });
      setUser(r.user);
      toast('Đã lưu thông tin', 'success');
    } catch (err) { toast(err.message, 'error'); } finally { setBusy(false); }
  };
  return (
    <form className="form card pad" onSubmit={save}>
      <div className="form-row">
        <label>Họ và tên<input value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} required /></label>
        <label>Tên đăng nhập<input value={user.username} disabled /></label>
      </div>
      <div className="form-row">
        <label>Email<input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required /></label>
        <label>Phòng ban / Đơn vị<input value={f.department} onChange={(e) => setF({ ...f, department: e.target.value })} /></label>
      </div>
      <label>Mục tiêu học tập: {f.weekly_target_days} ngày / tuần
        <input type="range" min={1} max={7} value={f.weekly_target_days} onChange={(e) => setF({ ...f, weekly_target_days: Number(e.target.value) })} />
      </label>
      <div><button className="btn btn-primary" disabled={busy}>Lưu thay đổi</button></div>
    </form>
  );
}

function PasswordForm() {
  const [f, setF] = useState({ current_password: '', new_password: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const save = async (e) => {
    e.preventDefault();
    if (f.new_password !== f.confirm) return toast('Mật khẩu nhập lại không khớp', 'error');
    setBusy(true);
    try {
      await api('/me/password', { method: 'PUT', body: { current_password: f.current_password, new_password: f.new_password } });
      toast('Đã đổi mật khẩu', 'success');
      setF({ current_password: '', new_password: '', confirm: '' });
    } catch (err) { toast(err.message, 'error'); } finally { setBusy(false); }
  };
  return (
    <form className="form card pad narrow-form" onSubmit={save}>
      <label>Mật khẩu hiện tại<input type="password" value={f.current_password} onChange={(e) => setF({ ...f, current_password: e.target.value })} required /></label>
      <label>Mật khẩu mới<input type="password" minLength={6} value={f.new_password} onChange={(e) => setF({ ...f, new_password: e.target.value })} required /></label>
      <label>Nhập lại mật khẩu mới<input type="password" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} required /></label>
      <div><button className="btn btn-primary" disabled={busy}>Đổi mật khẩu</button></div>
    </form>
  );
}

function Certificates() {
  const { user } = useAuth();
  const { data, loading } = useApi('/me/certificates');
  const [view, setView] = useState(null);
  if (loading) return <Spinner />;
  if (!data.length) return <EmptyState text="Hoàn thành khoá học để nhận chứng chỉ" />;
  return (
    <>
      <div className="cert-grid">
        {data.map((c) => (
          <div key={c.id} className="cert-card" style={{ '--c': c.theme_color }}>
            <Icon name="award" size={34} />
            <h3 className="clamp-2">{c.course_title}</h3>
            <small>Cấp ngày {fmtDate(c.issued_at)} · Mã {c.code}</small>
            <button className="btn btn-outline" onClick={() => setView(c)}>Xem chứng chỉ</button>
          </div>
        ))}
      </div>
      <Modal open={!!view} onClose={() => setView(null)} wide
        actions={<>
          <button className="btn btn-outline" onClick={() => setView(null)}>Đóng</button>
          <button className="btn btn-primary" onClick={() => window.print()}><Icon name="printer" size={18} /> In / Lưu PDF</button>
        </>}>
        {view && (
          <div className="certificate printable">
            <div className="cert-logo"><Logo size={40} /> MyLearn</div>
            <p className="cert-kicker">CHỨNG NHẬN HOÀN THÀNH</p>
            <p>Chứng nhận</p>
            <h2>{user.full_name}</h2>
            <p>đã hoàn thành khoá học</p>
            <h3>{view.course_title}</h3>
            <p className="muted">Thời lượng {fmtMinutes(view.duration_minutes)} · Cấp ngày {fmtDate(view.issued_at)}</p>
            <p className="cert-code">Mã chứng chỉ: {view.code}</p>
          </div>
        )}
      </Modal>
    </>
  );
}

export default function Profile() {
  const { user } = useAuth();
  const [sp, setSp] = useSearchParams();
  const tab = sp.get('tab') || 'info';
  return (
    <div className="container narrow">
      <section className="profile-head card">
        <Avatar name={user.full_name} url={user.avatar_url} size={88} />
        <div>
          <h1>{user.full_name}</h1>
          <p className="muted">{user.department || 'Chưa cập nhật phòng ban'} · {user.email}</p>
          <small className="muted">Thành viên từ {fmtDate(user.created_at)}</small>
        </div>
      </section>
      <Tabs value={tab} onChange={(v) => setSp({ tab: v })} tabs={[
        { value: 'info', label: 'Thông tin cá nhân' },
        { value: 'password', label: 'Đổi mật khẩu' },
        { value: 'certificates', label: 'Chứng chỉ' },
      ]} />
      <div className="tab-panel">
        {tab === 'info' && <InfoForm />}
        {tab === 'password' && <PasswordForm />}
        {tab === 'certificates' && <Certificates />}
      </div>
    </div>
  );
}
