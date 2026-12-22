import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import Icon from './Icon.jsx';
import { Avatar, Footer, Logo, ScrollTopButton } from './ui.jsx';
import { useAuth } from '../lib/auth.jsx';
import { api } from '../lib/api.js';
import { fmtDateTime } from '../lib/format.js';

const NAV = [
  { to: '/', icon: 'home', label: 'Trang chủ', end: true },
  { to: '/my-learning', icon: 'book', label: 'Học tập của tôi' },
  { to: '/required-exams', icon: 'exam', label: 'Bài thi bắt buộc' },
  { to: '/courses', icon: 'library', label: 'Thư viện khoá học' },
  { to: '/practice-exams', icon: 'practice', label: 'Thi thử' },
  { to: '/leaderboard', icon: 'trophy', label: 'Bảng xếp hạng' },
  { to: '/profile?tab=certificates', icon: 'award', label: 'Chứng chỉ' },
];

function useClickOutside(ref, onOut) {
  useEffect(() => {
    const h = (e) => ref.current && !ref.current.contains(e.target) && onOut();
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [ref, onOut]);
}

function Notifications() {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState({ items: [], unread: 0 });
  const ref = useRef(null);
  const navigate = useNavigate();
  useClickOutside(ref, () => setOpen(false));

  const load = () => api('/me/notifications').then(setData).catch(() => {});
  useEffect(() => {
    load();
    const t = setInterval(load, 60_000); // poll mỗi phút (có thể thay bằng WebSocket/SSE)
    return () => clearInterval(t);
  }, []);

  const toggle = async () => {
    setOpen(!open);
    if (!open && data.unread) {
      await api('/me/notifications/read-all', { method: 'POST' }).catch(() => {});
      setData((d) => ({ ...d, unread: 0 }));
    }
  };

  return (
    <div className="dropdown" ref={ref}>
      <button className="icon-btn" onClick={toggle} aria-label="Thông báo">
        <Icon name="bell" size={22} />
        {data.unread > 0 && <span className="noti-dot">{data.unread}</span>}
      </button>
      {open && (
        <div className="dropdown-menu noti-menu">
          <div className="dropdown-head">Thông báo</div>
          {data.items.length === 0 && <p className="muted" style={{ padding: 16 }}>Chưa có thông báo</p>}
          {data.items.map((n) => (
            <button key={n.id} className={`noti-item ${n.is_read ? '' : 'unread'}`}
              onClick={() => { setOpen(false); n.link && navigate(n.link); }}>
              <b>{n.title}</b>
              {n.body && <span>{n.body}</span>}
              <small>{fmtDateTime(n.created_at)}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function UserMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();
  useClickOutside(ref, () => setOpen(false));
  return (
    <div className="dropdown" ref={ref}>
      <button className="avatar-btn" onClick={() => setOpen(!open)} aria-label="Tài khoản">
        <Avatar name={user.full_name} url={user.avatar_url} size={42} />
      </button>
      {open && (
        <div className="dropdown-menu user-menu">
          <div className="dropdown-head">
            <b>{user.full_name}</b>
            <small className="muted">{user.department || user.email}</small>
          </div>
          <Link to="/profile" onClick={() => setOpen(false)}><Icon name="user" /> Hồ sơ cá nhân</Link>
          <Link to="/profile?tab=certificates" onClick={() => setOpen(false)}><Icon name="award" /> Chứng chỉ</Link>
          <button onClick={() => { logout(); navigate('/login'); }}><Icon name="logout" /> Đăng xuất</button>
        </div>
      )}
    </div>
  );
}

export default function AppLayout() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const loc = useLocation();
  const [q, setQ] = useState('');
  const [theme, setTheme] = useState(document.documentElement.dataset.theme);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [loc.pathname]);

  const toggleTheme = () => {
    const t = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = t;
    localStorage.setItem('mylearn_theme', t);
    setTheme(t);
  };

  return (
    <div className={`app ${expanded ? 'sidebar-expanded' : ''}`}>
      <aside className="sidebar">
        <div className="sidebar-logo">
          <Link to="/"><Logo /></Link>
          <button className="expand-btn" onClick={() => setExpanded(!expanded)} aria-label="Mở rộng menu">
            <Icon name={expanded ? 'left' : 'right'} size={14} />
          </button>
        </div>
        <nav>
          {[...NAV, ...(user.role === 'admin' ? [{ to: '/admin', icon: 'settings', label: 'Quản trị' }] : [])].map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className="side-link" data-tip={n.label}>
              <Icon name={n.icon} size={22} />
              <span className="side-label">{n.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <a className="side-link" href="#" data-tip="Giới thiệu"><Icon name="info" size={22} /><span className="side-label">Giới thiệu</span></a>
        </div>
      </aside>

      <div className="main-col">
        <header className="topbar">
          <form className="search" onSubmit={(e) => { e.preventDefault(); navigate(`/courses?q=${encodeURIComponent(q)}`); }}>
            <Icon name="search" size={22} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm kiếm khoá học" />
          </form>
          <div className="topbar-right">
            <Notifications />
            <button className="icon-btn" onClick={toggleTheme} aria-label="Đổi giao diện sáng/tối">
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={22} />
            </button>
            <span className="divider-v" />
            <UserMenu />
          </div>
        </header>
        <main className="page">
          <Outlet />
        </main>
        <Footer />
      </div>
      <ScrollTopButton />
    </div>
  );
}
