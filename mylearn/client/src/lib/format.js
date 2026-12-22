const pad = (n) => String(n).padStart(2, '0');

export function fmtDateTime(v) {
  if (!v) return '-';
  const d = new Date(v);
  return `${pad(d.getHours())}:${pad(d.getMinutes())} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function fmtDate(v) {
  if (!v) return '-';
  const d = new Date(v);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export const fmtScore = (s) => (s === null || s === undefined ? '-' : String(Math.round(s * 100) / 100).replace('.', ','));

export function fmtMinutes(m) {
  if (!m) return '0 phút';
  const h = Math.floor(m / 60);
  const r = m % 60;
  return h ? `${h} giờ${r ? ` ${r} phút` : ''}` : `${r} phút`;
}

export function fmtCountdown(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 3600)}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}

export const fmtNumber = (n) => (n ?? 0).toLocaleString('vi-VN');

export function initials(name = '') {
  const parts = name.trim().split(/\s+/);
  return ((parts.length > 1 ? parts[parts.length - 2][0] : '') + (parts[parts.length - 1]?.[0] || '')).toUpperCase();
}

export const GRADING = { highest: 'Kết quả cao nhất', latest: 'Kết quả lần cuối', average: 'Điểm trung bình' };
export const QTYPE = { single: 'Một đáp án', multiple: 'Nhiều đáp án', true_false: 'Đúng / Sai', short_text: 'Điền từ' };
export const LEVEL = { basic: 'Cơ bản', intermediate: 'Trung cấp', advanced: 'Nâng cao' };
export const ATTEMPT_STATUS = { in_progress: 'Đang làm', submitted: 'Đã nộp', expired: 'Hết giờ' };
