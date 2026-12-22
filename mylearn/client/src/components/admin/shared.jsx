import { NavLink } from 'react-router-dom';
import Icon from '../Icon.jsx';
import { api } from '../../lib/api.js';
import { toast } from '../../lib/toast.js';

export function AdminNav() {
  const items = [
    ['/admin', 'gauge', 'Tổng quan', true],
    ['/admin/courses', 'library', 'Khoá học'],
    ['/admin/exams', 'exam', 'Bài thi'],
    ['/admin/users', 'users', 'Người dùng'],
  ];
  return (
    <nav className="admin-nav">
      {items.map(([to, icon, label, end]) => (
        <NavLink key={to} to={to} end={end}><Icon name={icon} size={18} /> {label}</NavLink>
      ))}
    </nav>
  );
}

export function AdminPage({ title, actions, children }) {
  return (
    <div className="container wide">
      <AdminNav />
      <div className="admin-head">
        <h1 className="page-title">{title}</h1>
        <div className="admin-actions">{actions}</div>
      </div>
      {children}
    </div>
  );
}

export const STATUS = {
  draft: ['Nháp', 'badge-white'],
  published: ['Đang mở', 'badge-green'],
  archived: ['Lưu trữ', 'badge-red'],
};
export function StatusBadge({ value }) {
  const [label, cls] = STATUS[value] || [value, ''];
  return <span className={`badge ${cls} bordered`}>{label}</span>;
}

export const EXAM_KIND = { course_quiz: 'Kiểm tra khoá học', required: 'Bắt buộc', practice: 'Thi thử', lesson_review: 'Ôn tập bài học' };

/** Gọi API ghi + toast lỗi/thành công. Trả về kết quả hoặc null nếu lỗi. */
export async function mutate(path, method, body, successMsg) {
  try {
    const r = await api(path, { method, body });
    if (successMsg) toast(successMsg, 'success');
    return r ?? {};
  } catch (e) {
    toast(e.message, 'error');
    return null;
  }
}

// ISO <-> giá trị cho <input type="datetime-local"> (giờ địa phương)
export function toLocalInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const off = d.getTimezoneOffset() * 60000;
  return new Date(d - off).toISOString().slice(0, 16);
}
export const fromLocalInput = (v) => (v ? new Date(v).toISOString() : null);

/** Tải CSV (có BOM để Excel đọc đúng tiếng Việt) */
export function downloadCsv(filename, header, rows) {
  const esc = (v) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [header, ...rows].map((r) => r.map(esc).join(',')).join('\r\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function IconButton({ icon, title, onClick, danger, disabled }) {
  return (
    <button type="button" className={`icon-action ${danger ? 'danger' : ''}`} title={title} aria-label={title} onClick={onClick} disabled={disabled}>
      <Icon name={icon} size={17} />
    </button>
  );
}
