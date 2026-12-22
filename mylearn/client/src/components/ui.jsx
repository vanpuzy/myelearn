import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';
import { fmtMinutes, fmtNumber, initials } from '../lib/format.js';

export function Logo({ size = 36 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-label="MyLearn">
      <rect width="32" height="32" rx="8" fill="var(--primary)" />
      <path d="M8 22V10l8 6 8-6v12" stroke="#fff" strokeWidth="3" fill="none" strokeLinejoin="round" />
    </svg>
  );
}

export function Avatar({ name, url, size = 40 }) {
  if (url) return <img className="avatar" src={url} alt={name} style={{ width: size, height: size }} />;
  const hue = [...(name || '')].reduce((h, c) => h + c.charCodeAt(0), 0) % 360;
  return (
    <span
      className="avatar"
      style={{ width: size, height: size, fontSize: size * 0.38, background: `hsl(${hue} 70% 92%)`, color: `hsl(${hue} 55% 35%)` }}
    >
      {initials(name)}
    </span>
  );
}

export function Spinner() {
  return <div className="page-loading"><div className="spinner" /></div>;
}

export function ErrorBox({ message, onRetry }) {
  return (
    <div className="error-box">
      <p>{message}</p>
      {onRetry && <button className="btn btn-outline" onClick={onRetry}>Thử lại</button>}
    </div>
  );
}

export function EmptyState({ text = 'Không có dữ liệu', variant = 'search' }) {
  return (
    <div className="empty">
      <svg width="110" height="110" viewBox="0 0 110 110" fill="none">
        <circle cx="55" cy="58" r="48" fill="var(--bg-soft)" />
        <rect x="30" y="20" width="48" height="62" rx="6" fill="var(--bg)" stroke="var(--border)" />
        {variant === 'qa' ? (
          <>
            <rect x="40" y="32" width="16" height="13" rx="3" stroke="var(--primary)" strokeWidth="2.5" />
            <rect x="50" y="39" width="16" height="13" rx="3" fill="var(--bg)" stroke="var(--primary)" strokeWidth="2.5" />
            <rect x="39" y="64" width="30" height="3" rx="1.5" fill="var(--border)" />
            <rect x="39" y="71" width="20" height="3" rx="1.5" fill="var(--primary)" />
          </>
        ) : (
          <>
            <rect x="39" y="32" width="26" height="3" rx="1.5" fill="var(--border)" />
            <rect x="39" y="40" width="20" height="3" rx="1.5" fill="var(--border)" />
            <rect x="39" y="48" width="14" height="3" rx="1.5" fill="var(--primary)" />
            <rect x="39" y="56" width="10" height="3" rx="1.5" fill="var(--border)" />
            <circle cx="68" cy="66" r="9" stroke="var(--primary)" strokeWidth="3" fill="var(--bg)" />
            <path d="M74.5 72.5l7 7" stroke="var(--primary)" strokeWidth="3" strokeLinecap="round" />
          </>
        )}
      </svg>
      <span>{text}</span>
    </div>
  );
}

export function CountBadge({ value }) {
  return <span className="count-badge">{value}</span>;
}

export function Stars({ value = 0, size = 16 }) {
  return (
    <span className="stars" title={`${value}/5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Icon key={i} name="star" size={size} fill={i <= Math.round(value) ? 'currentColor' : 'none'} />
      ))}
    </span>
  );
}

export function ProgressBar({ value, color }) {
  return (
    <div className="progress-track">
      <div className="progress-fill" style={{ width: `${value || 0}%`, background: color }} />
    </div>
  );
}

/** Ảnh bìa khoá học: dùng thumbnail_url nếu có, không thì vẽ gradient theo theme_color */
export function Thumb({ course, className = '' }) {
  if (course.thumbnail_url) return <img className={`thumb ${className}`} src={course.thumbnail_url} alt="" />;
  return (
    <div className={`thumb thumb-gen ${className}`} style={{ '--c': course.theme_color || '#e5173f' }}>
      <span className="thumb-code">{course.code}</span>
      <span className="thumb-title">{course.title}</span>
      <i className="thumb-c1" />
      <i className="thumb-c2" />
    </div>
  );
}

const STATUS_BADGE = {
  in_progress: ['Đang học', 'badge-orange'],
  completed: ['Hoàn thành', 'badge-green'],
};

export function CourseCard({ course, layout = 'grid' }) {
  const [label, cls] = STATUS_BADGE[course.my_status] || ['Chưa tham gia', 'badge-white'];
  return (
    <Link to={`/courses/${course.slug}`} className={`course-card ${layout}`}>
      <div className="course-card-media">
        <Thumb course={course} />
        <span className={`badge ${cls}`}>{label}</span>
        {course.duration_minutes > 0 && <span className="duration-strip">{fmtMinutes(course.duration_minutes)}</span>}
      </div>
      <div className="course-card-body">
        <div className="chips">
          {course.category_name && <span className="chip">{course.category_name}</span>}
          {course.is_required && <span className="chip chip-red">Bắt buộc</span>}
        </div>
        <h3 className="clamp-2">{course.title}</h3>
        {layout === 'list' && <p className="muted clamp-2">{course.summary}</p>}
        {course.my_status === 'in_progress' && (
          <div className="card-progress"><ProgressBar value={course.my_progress} /><span>{course.my_progress}%</span></div>
        )}
        <div className="course-meta">
          {course.rating_count > 0 && (
            <span className="rating"><Icon name="star" size={16} fill="currentColor" /> {course.rating_avg}({course.rating_count})</span>
          )}
          {course.rating_count > 0 && <span className="dot-sep">•</span>}
          <span><Icon name="users" size={16} /> {fmtNumber(course.learner_count)}</span>
        </div>
      </div>
    </Link>
  );
}

export function Modal({ open, title, children, onClose, actions, wide }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true">
        {title && <h3 className="modal-title">{title}</h3>}
        <div className="modal-body">{children}</div>
        {actions && <div className="modal-actions">{actions}</div>}
      </div>
    </div>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((t) => (
        <button key={t.value} role="tab" className={value === t.value ? 'active' : ''} onClick={() => onChange(t.value)}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function ScrollTopButton() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > 400);
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  if (!show) return null;
  return (
    <button className="scroll-top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Lên đầu trang">
      <Icon name="up" size={22} strokeWidth={2.4} />
    </button>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <nav>
        <a href="#"><Icon name="file" /> Tài liệu hướng dẫn</a>
        <a href="#"><Icon name="phone" /> Hỗ trợ: 1900 xxxx</a>
        <a href="#"><Icon name="facebook" /> Facebook</a>
        <a href="#"><Icon name="linkedin" /> LinkedIn</a>
        <a href="#"><Icon name="youtube" /> YouTube</a>
        <a href="#"><Icon name="instagram" /> Instagram</a>
      </nav>
      <p>© {new Date().getFullYear()} MyLearn – Nền tảng học tập trực tuyến</p>
    </footer>
  );
}
