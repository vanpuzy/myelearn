import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import { EmptyState, ErrorBox, Modal, Spinner } from '../../components/ui.jsx';
import { AdminPage, EXAM_KIND, StatusBadge, mutate } from '../../components/admin/shared.jsx';
import { useApi } from '../../lib/api.js';
import { fmtDateTime, fmtScore } from '../../lib/format.js';

function NewExamModal({ open, onClose }) {
  const navigate = useNavigate();
  const [f, setF] = useState({ title: '', kind: 'practice', duration_minutes: 30, max_attempts: 3, tag: '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    const r = await mutate('/admin/exams', 'POST', { ...f, status: 'draft' }, 'Đã tạo bài thi');
    if (r) navigate(`/admin/exams/${r.id}?tab=questions`);
  };
  return (
    <Modal open={open} onClose={onClose} title="Tạo bài thi mới">
      <form className="form" onSubmit={submit}>
        <label>Tên bài thi<input autoFocus required value={f.title} onChange={set('title')} /></label>
        <div className="form-row">
          <label>Loại
            <select value={f.kind} onChange={set('kind')}>
              <option value="practice">Thi thử</option>
              <option value="required">Bắt buộc</option>
            </select>
          </label>
          <label>Nhóm / thẻ<input value={f.tag} onChange={set('tag')} placeholder="VD: Tiếng Anh" /></label>
        </div>
        <div className="form-row">
          <label>Thời gian làm bài (phút)<input type="number" min={1} required value={f.duration_minutes} onChange={set('duration_minutes')} /></label>
          <label>Số lần làm tối đa<input type="number" min={1} required value={f.max_attempts} onChange={set('max_attempts')} /></label>
        </div>
        <p className="muted small">Bài kiểm tra trong khoá học được tạo từ trang soạn khoá học (thêm bài học loại “Bài kiểm tra”).</p>
        <div className="modal-actions">
          <button type="button" className="btn btn-outline" onClick={onClose}>Huỷ</button>
          <button className="btn btn-primary">Tạo và soạn câu hỏi</button>
        </div>
      </form>
    </Modal>
  );
}

export default function AdminExams() {
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('');
  const [creating, setCreating] = useState(false);
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (kind) params.set('kind', kind);
  const { data, loading, error, reload } = useApi(`/admin/exams?${params}`);

  return (
    <AdminPage title="Quản lý bài thi" actions={
      <button className="btn btn-primary" onClick={() => setCreating(true)}><Icon name="plus" size={18} /> Tạo bài thi</button>
    }>
      <div className="filter-bar">
        <div className="search-input"><Icon name="search" size={18} /><input placeholder="Tìm theo tên bài thi" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="">Tất cả loại</option>
          {Object.entries(EXAM_KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      {loading && !data ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : data.length === 0 ? <EmptyState text="Không có bài thi nào" /> : (
        <div className="table-wrap card">
          <table className="table">
            <thead><tr><th className="left">Bài thi</th><th>Loại</th><th>Câu hỏi</th><th>Thời gian</th><th>Đạt / Tối đa</th><th>Lượt làm</th><th>Đóng lúc</th><th>Trạng thái</th></tr></thead>
            <tbody>
              {data.map((e) => (
                <tr key={e.id}>
                  <td className="left">
                    <Link className="link-plain" to={`/admin/exams/${e.id}`}><b>{e.title}</b></Link>
                    <small className="muted">{e.course_title ? `Khoá: ${e.course_title}` : e.tag || ' '}</small>
                  </td>
                  <td><span className={`kind-tag kind-${e.kind}`}>{EXAM_KIND[e.kind]}</span></td>
                  <td className={e.question_count === 0 ? 'text-red' : ''}>{e.question_count}</td>
                  <td>{e.duration_minutes} phút</td>
                  <td>{fmtScore(e.pass_score)} / {fmtScore(e.max_score)}</td>
                  <td>{e.attempt_count}</td>
                  <td>{e.close_at ? fmtDateTime(e.close_at) : '–'}</td>
                  <td><StatusBadge value={e.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <NewExamModal open={creating} onClose={() => setCreating(false)} />
    </AdminPage>
  );
}
