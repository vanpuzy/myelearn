import { useEffect, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { Avatar, EmptyState, ErrorBox, Modal, Spinner } from '../../components/ui.jsx';
import { AdminPage, IconButton, mutate } from '../../components/admin/shared.jsx';
import { useApi } from '../../lib/api.js';
import { useAuth } from '../../lib/auth.jsx';
import { fmtDate } from '../../lib/format.js';

function UserModal({ open, onClose, user, onSaved }) {
  const [f, setF] = useState({});
  useEffect(() => {
    if (open) setF(user
      ? { full_name: user.full_name, email: user.email, department: user.department || '', role: user.role }
      : { username: '', full_name: '', email: '', department: '', role: 'student', password: '' });
  }, [open, user]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async (e) => {
    e.preventDefault();
    const r = user
      ? await mutate(`/admin/users/${user.id}`, 'PUT', f, 'Đã lưu người dùng')
      : await mutate('/admin/users', 'POST', f, 'Đã tạo tài khoản');
    if (r) { onSaved(); onClose(); }
  };
  return (
    <Modal open={open} onClose={onClose} title={user ? `Sửa: ${user.username}` : 'Tạo tài khoản'}>
      <form className="form" onSubmit={save}>
        {!user && <label>Tên đăng nhập<input autoFocus required pattern="[a-zA-Z0-9._\-]{3,50}" title="3–50 ký tự: chữ, số, . _ -" value={f.username || ''} onChange={set('username')} /></label>}
        <label>Họ và tên<input required value={f.full_name || ''} onChange={set('full_name')} /></label>
        <label>Email<input type="email" required value={f.email || ''} onChange={set('email')} /></label>
        <div className="form-row">
          <label>Phòng ban<input value={f.department || ''} onChange={set('department')} /></label>
          <label>Vai trò
            <select value={f.role} onChange={set('role')}>
              <option value="student">Học viên</option>
              <option value="admin">Quản trị viên</option>
            </select>
          </label>
        </div>
        {!user && <label>Mật khẩu ban đầu<input type="text" required minLength={6} value={f.password || ''} onChange={set('password')} autoComplete="new-password" /></label>}
        <div className="modal-actions">
          <button type="button" className="btn btn-outline" onClick={onClose}>Huỷ</button>
          <button className="btn btn-primary">Lưu</button>
        </div>
      </form>
    </Modal>
  );
}

export default function AdminUsers() {
  const { user: me } = useAuth();
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null); // null | 'new' | user
  useEffect(() => setPage(1), [q, role]);
  const params = new URLSearchParams({ page });
  if (q) params.set('q', q);
  if (role) params.set('role', role);
  const { data, loading, error, reload } = useApi(`/admin/users?${params}`);

  const resetPassword = async (u) => {
    const pw = window.prompt(`Mật khẩu mới cho ${u.username} (tối thiểu 6 ký tự)`);
    if (!pw) return;
    await mutate(`/admin/users/${u.id}/reset-password`, 'POST', { password: pw }, 'Đã đặt lại mật khẩu');
  };

  return (
    <AdminPage title="Người dùng" actions={
      <button className="btn btn-primary" onClick={() => setModal('new')}><Icon name="plus" size={18} /> Tạo tài khoản</button>
    }>
      <div className="filter-bar">
        <div className="search-input"><Icon name="search" size={18} /><input placeholder="Tìm tên, tài khoản, email, phòng ban" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="">Tất cả vai trò</option>
          <option value="student">Học viên</option>
          <option value="admin">Quản trị viên</option>
        </select>
        {data && <span className="muted">{data.total} người dùng</span>}
      </div>
      {loading && !data ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : data.items.length === 0 ? <EmptyState text="Không tìm thấy người dùng" /> : (
        <>
          <div className="table-wrap card">
            <table className="table">
              <thead><tr><th className="left">Người dùng</th><th>Phòng ban</th><th>Vai trò</th><th>Khoá học</th><th>Hoàn thành</th><th>Lượt thi</th><th>Ngày tạo</th><th /></tr></thead>
              <tbody>
                {data.items.map((u) => (
                  <tr key={u.id}>
                    <td className="left">
                      <div className="course-cell">
                        <Avatar name={u.full_name} size={34} />
                        <div><b>{u.full_name}</b><small className="muted">{u.username} · {u.email}</small></div>
                      </div>
                    </td>
                    <td>{u.department || '–'}</td>
                    <td>{u.role === 'admin' ? <span className="badge badge-blue bordered">Quản trị</span> : 'Học viên'}</td>
                    <td>{u.enrollments}</td>
                    <td>{u.completed}</td>
                    <td>{u.attempts}</td>
                    <td>{fmtDate(u.created_at)}</td>
                    <td className="row-actions">
                      <IconButton icon="edit" title="Sửa" onClick={() => setModal(u)} />
                      <IconButton icon="key" title="Đặt lại mật khẩu" onClick={() => resetPassword(u)} disabled={u.id === me?.id} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.totalPages > 1 && (
            <div className="pager">
              <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}><Icon name="left" size={16} /></button>
              <span>Trang {page} / {data.totalPages}</span>
              <button className="btn btn-outline btn-sm" disabled={page >= data.totalPages} onClick={() => setPage(page + 1)}><Icon name="right" size={16} /></button>
            </div>
          )}
        </>
      )}
      <UserModal open={!!modal} onClose={() => setModal(null)} user={modal === 'new' ? null : modal} onSaved={reload} />
    </AdminPage>
  );
}
