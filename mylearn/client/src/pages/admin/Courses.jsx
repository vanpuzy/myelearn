import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import { EmptyState, ErrorBox, Modal, Spinner, Tabs } from '../../components/ui.jsx';
import { AdminPage, IconButton, StatusBadge, mutate } from '../../components/admin/shared.jsx';
import { useApi } from '../../lib/api.js';
import { fmtDate, fmtMinutes } from '../../lib/format.js';

function NewCourseModal({ open, onClose, categories }) {
  const navigate = useNavigate();
  const [f, setF] = useState({ code: '', title: '', category_id: '', is_required: false });
  const submit = async (e) => {
    e.preventDefault();
    const r = await mutate('/admin/courses', 'POST', { ...f, status: 'draft' }, 'Đã tạo khoá học');
    if (r) navigate(`/admin/courses/${r.id}`);
  };
  return (
    <Modal open={open} onClose={onClose} title="Tạo khoá học mới">
      <form className="form" onSubmit={submit} id="new-course">
        <label>Tên khoá học<input autoFocus required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
        <div className="form-row">
          <label>Mã khoá học<input required placeholder="VD: PM-101" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} /></label>
          <label>Lĩnh vực
            <select value={f.category_id} onChange={(e) => setF({ ...f, category_id: e.target.value })}>
              <option value="">— Chọn —</option>
              {categories?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
        </div>
        <label className="check"><input type="checkbox" checked={f.is_required} onChange={(e) => setF({ ...f, is_required: e.target.checked })} /> Khoá học bắt buộc</label>
        <div className="modal-actions">
          <button type="button" className="btn btn-outline" onClick={onClose}>Huỷ</button>
          <button className="btn btn-primary">Tạo và soạn nội dung</button>
        </div>
      </form>
    </Modal>
  );
}

function CategoriesTab() {
  const { data, loading, reload } = useApi('/admin/categories');
  const [name, setName] = useState('');
  if (loading) return <Spinner />;
  const add = async (e) => {
    e.preventDefault();
    if (await mutate('/admin/categories', 'POST', { name }, 'Đã thêm lĩnh vực')) { setName(''); reload(); }
  };
  const rename = async (c) => {
    const n = window.prompt('Tên mới', c.name);
    if (n && n !== c.name && (await mutate(`/admin/categories/${c.id}`, 'PUT', { name: n }, 'Đã đổi tên'))) reload();
  };
  const remove = async (c) => {
    if (window.confirm(`Xoá lĩnh vực "${c.name}"? ${c.course_count} khoá học sẽ không còn lĩnh vực.`)
      && (await mutate(`/admin/categories/${c.id}`, 'DELETE', undefined, 'Đã xoá'))) reload();
  };
  return (
    <div className="narrow-form">
      <form className="inline-form" onSubmit={add}>
        <input placeholder="Tên lĩnh vực mới" value={name} onChange={(e) => setName(e.target.value)} required />
        <button className="btn btn-primary"><Icon name="plus" size={18} /> Thêm</button>
      </form>
      <div className="table-wrap card">
        <table className="table">
          <thead><tr><th className="left">Lĩnh vực</th><th>Số khoá học</th><th /></tr></thead>
          <tbody>
            {data.map((c) => (
              <tr key={c.id}>
                <td className="left">{c.name}</td>
                <td>{c.course_count}</td>
                <td className="row-actions">
                  <IconButton icon="edit" title="Đổi tên" onClick={() => rename(c)} />
                  <IconButton icon="trash" title="Xoá" danger onClick={() => remove(c)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function AdminCourses() {
  const [tab, setTab] = useState('courses');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [creating, setCreating] = useState(false);
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (status) params.set('status', status);
  const { data, loading, error, reload } = useApi(`/admin/courses?${params}`);
  const cats = useApi('/admin/categories');

  return (
    <AdminPage title="Quản lý khoá học" actions={
      <button className="btn btn-primary" onClick={() => setCreating(true)}><Icon name="plus" size={18} /> Tạo khoá học</button>
    }>
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'courses', label: 'Khoá học' }, { value: 'categories', label: 'Lĩnh vực đào tạo' }]} />
      <div className="tab-panel">
        {tab === 'categories' ? <CategoriesTab /> : (
          <>
            <div className="filter-bar">
              <div className="search-input"><Icon name="search" size={18} /><input placeholder="Tìm theo tên hoặc mã" value={q} onChange={(e) => setQ(e.target.value)} /></div>
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="">Tất cả trạng thái</option>
                <option value="published">Đang mở</option>
                <option value="draft">Nháp</option>
                <option value="archived">Lưu trữ</option>
              </select>
            </div>
            {loading ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : data.length === 0 ? <EmptyState text="Chưa có khoá học" /> : (
              <div className="table-wrap card">
                <table className="table">
                  <thead><tr><th className="left">Khoá học</th><th>Lĩnh vực</th><th>Bài học</th><th>Học viên</th><th>Hoàn thành</th><th>Trạng thái</th><th>Cập nhật</th><th /></tr></thead>
                  <tbody>
                    {data.map((c) => (
                      <tr key={c.id}>
                        <td className="left">
                          <div className="course-cell">
                            <span className="color-dot" style={{ background: c.theme_color }} />
                            <div>
                              <Link className="link-plain" to={`/admin/courses/${c.id}`}><b>{c.title}</b></Link>
                              <small className="muted">{c.code} · {fmtMinutes(c.duration_minutes)}{c.is_required ? ' · Bắt buộc' : ''}</small>
                            </div>
                          </div>
                        </td>
                        <td>{c.category_name || '–'}</td>
                        <td>{c.lesson_count}</td>
                        <td>{c.learner_count}</td>
                        <td>{c.completed_count}</td>
                        <td><StatusBadge value={c.status} /></td>
                        <td>{fmtDate(c.updated_at)}</td>
                        <td className="row-actions">
                          <Link className="icon-action" to={`/admin/courses/${c.id}`} title="Soạn"><Icon name="edit" size={17} /></Link>
                          <Link className="icon-action" to={`/courses/${c.slug}`} title="Xem như học viên"><Icon name="eye" size={17} /></Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
      <NewCourseModal open={creating} onClose={() => setCreating(false)} categories={cats.data} />
    </AdminPage>
  );
}
