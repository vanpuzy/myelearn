import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import { EmptyState, ErrorBox, Modal, ProgressBar, Spinner, Tabs, Thumb } from '../../components/ui.jsx';
import { AdminPage, IconButton, StatusBadge, downloadCsv, mutate } from '../../components/admin/shared.jsx';
import { LESSON_ICON } from '../CourseDetail.jsx';
import { useApi } from '../../lib/api.js';
import { fmtDate, fmtMinutes, fmtScore } from '../../lib/format.js';

const LESSON_TYPE = { video: 'Video', document: 'Tài liệu', quiz: 'Bài kiểm tra' };

function InfoTab({ course, onSaved }) {
  const cats = useApi('/admin/categories');
  const navigate = useNavigate();
  const [f, setF] = useState(null);
  useEffect(() => {
    setF({
      title: course.title, code: course.code, slug: course.slug, summary: course.summary || '', description: course.description || '',
      category_id: course.category_id || '', level: course.level, theme_color: course.theme_color, thumbnail_url: course.thumbnail_url || '',
      is_required: course.is_required, status: course.status,
    });
  }, [course]);
  if (!f) return null;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const save = async (e) => {
    e.preventDefault();
    if (await mutate(`/admin/courses/${course.id}`, 'PUT', f, 'Đã lưu khoá học')) onSaved();
  };
  const remove = async () => {
    if (!window.confirm(`Xoá vĩnh viễn khoá "${course.title}" cùng toàn bộ bài học, bài kiểm tra và tiến độ học viên?`)) return;
    let r = await mutate(`/admin/courses/${course.id}`, 'DELETE');
    if (!r && window.confirm('Khoá học đã có học viên. Vẫn xoá (mất toàn bộ dữ liệu học tập liên quan)?')) {
      r = await mutate(`/admin/courses/${course.id}?force=1`, 'DELETE');
    }
    if (r) navigate('/admin/courses');
  };

  return (
    <form className="edit-grid" onSubmit={save}>
      <div className="form card pad">
        <label>Tên khoá học<input required value={f.title} onChange={set('title')} /></label>
        <div className="form-row">
          <label>Mã khoá học<input required value={f.code} onChange={set('code')} /></label>
          <label>Đường dẫn (slug)<input value={f.slug} onChange={set('slug')} /></label>
        </div>
        <label>Mô tả ngắn (hiện trên thẻ khoá học)<textarea rows={2} value={f.summary} onChange={set('summary')} /></label>
        <label>Giới thiệu chi tiết (HTML)<textarea rows={8} className="mono" value={f.description} onChange={set('description')} /></label>
        <div className="form-row">
          <label>Lĩnh vực
            <select value={f.category_id} onChange={set('category_id')}>
              <option value="">— Không —</option>
              {cats.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label>Trình độ
            <select value={f.level} onChange={set('level')}>
              <option value="basic">Cơ bản</option><option value="intermediate">Trung cấp</option><option value="advanced">Nâng cao</option>
            </select>
          </label>
        </div>
        <label>Ảnh bìa (URL, để trống sẽ tự tạo theo màu)<input value={f.thumbnail_url} onChange={set('thumbnail_url')} placeholder="https://..." /></label>
      </div>
      <aside className="form card pad">
        <Thumb course={{ ...course, ...f }} />
        <label>Màu chủ đạo<input type="color" value={f.theme_color} onChange={set('theme_color')} /></label>
        <label>Trạng thái
          <select value={f.status} onChange={set('status')}>
            <option value="draft">Nháp (học viên không thấy)</option>
            <option value="published">Đang mở</option>
            <option value="archived">Lưu trữ (ẩn)</option>
          </select>
        </label>
        <label className="check"><input type="checkbox" checked={f.is_required} onChange={set('is_required')} /> Khoá học bắt buộc</label>
        <button className="btn btn-primary btn-block">Lưu thay đổi</button>
        <button type="button" className="btn btn-danger-ghost btn-block" onClick={remove}><Icon name="trash" size={17} /> Xoá khoá học</button>
      </aside>
    </form>
  );
}

function LessonModal({ open, onClose, sectionId, lesson, onSaved }) {
  const [f, setF] = useState({});
  useEffect(() => {
    if (open) setF(lesson
      ? { title: lesson.title, type: lesson.type, duration_minutes: lesson.duration_minutes, video_url: lesson.video_url || '', content: lesson.content || '',
          with_review: !!lesson.review_exam_id, with_quiz: !!lesson.exam_id }
      : { title: '', type: 'document', duration_minutes: 10, video_url: '', content: '', with_review: true, with_quiz: true });
  }, [open, lesson]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async (e) => {
    e.preventDefault();
    const r = lesson
      ? await mutate(`/admin/lessons/${lesson.id}`, 'PUT', f, 'Đã lưu bài học')
      : await mutate(`/admin/sections/${sectionId}/lessons`, 'POST', f, f.type === 'quiz' ? 'Đã tạo bài kiểm tra – hãy soạn câu hỏi' : 'Đã thêm bài học');
    if (r) { onSaved(); onClose(); }
  };
  return (
    <Modal open={open} onClose={onClose} title={lesson ? 'Sửa bài học' : 'Thêm bài học'} wide>
      <form className="form" onSubmit={save}>
        <div className="form-row">
          <label>Tên bài học<input autoFocus required value={f.title || ''} onChange={set('title')} /></label>
          <div className="form-row">
            <label>Loại
              <select value={f.type} onChange={set('type')} disabled={!!lesson}>
                <option value="document">Tài liệu</option><option value="video">Video</option><option value="quiz">Bài kiểm tra</option>
              </select>
            </label>
            <label>Thời lượng (phút)<input type="number" min={0} value={f.duration_minutes ?? 0} onChange={set('duration_minutes')} /></label>
          </div>
        </div>
        {f.type === 'video' && <label>Link video (mp4 / HLS)<input value={f.video_url} onChange={set('video_url')} placeholder="https://..." /></label>}
        {f.type === 'quiz'
          ? <p className="muted">{lesson ? 'Cấu hình và câu hỏi được soạn ở trang bài thi.' : 'Hệ thống sẽ tạo một bài kiểm tra trống gắn với bài học này, bạn soạn câu hỏi ở bước tiếp theo.'}</p>
          : <>
            <label>Nội dung (HTML)<textarea rows={10} className="mono" value={f.content} onChange={set('content')} /></label>
            <div className="check-group">
              <label className="check"><input type="checkbox" checked={!!f.with_review} onChange={(e) => setF({ ...f, with_review: e.target.checked })} />
                <span><b>Phần ôn tập</b> – học viên trả lời từng câu và xem ngay đáp án, giải thích (không tính điểm)</span></label>
              <label className="check"><input type="checkbox" checked={!!f.with_quiz} onChange={(e) => setF({ ...f, with_quiz: e.target.checked })} />
                <span><b>Bài kiểm tra cuối bài</b> – nộp bài, chỉ xem điểm; đạt mới hoàn thành bài học</span></label>
              {lesson && ((lesson.review_exam_id && !f.with_review) || (lesson.exam_id && !f.with_quiz)) && (
                <p className="text-red small">Bỏ tick sẽ xoá bộ câu hỏi tương ứng.</p>
              )}
            </div>
          </>}
        <div className="modal-actions">
          <button type="button" className="btn btn-outline" onClick={onClose}>Huỷ</button>
          <button className="btn btn-primary">Lưu</button>
        </div>
      </form>
    </Modal>
  );
}

function ContentTab({ course, reload }) {
  const [modal, setModal] = useState(null); // { sectionId, lesson }
  const act = async (path, method, body, msg) => { if (await mutate(path, method, body, msg)) reload(); };

  const addSection = () => {
    const title = window.prompt('Tên chương mới');
    if (title) act(`/admin/courses/${course.id}/sections`, 'POST', { title }, 'Đã thêm chương');
  };

  return (
    <div className="content-editor">
      {course.sections.length === 0 && <EmptyState text="Khoá học chưa có nội dung. Hãy thêm chương đầu tiên." />}
      {course.sections.map((s, si) => (
        <div key={s.id} className="ce-section card">
          <div className="ce-section-head">
            <b>Chương {si + 1}: {s.title}</b>
            <span className="row-actions">
              <IconButton icon="up" title="Lên" disabled={si === 0} onClick={() => act(`/admin/sections/${s.id}/move`, 'POST', { dir: -1 })} />
              <IconButton icon="down" title="Xuống" disabled={si === course.sections.length - 1} onClick={() => act(`/admin/sections/${s.id}/move`, 'POST', { dir: 1 })} />
              <IconButton icon="edit" title="Đổi tên" onClick={() => { const t = window.prompt('Tên chương', s.title); if (t) act(`/admin/sections/${s.id}`, 'PUT', { title: t }, 'Đã đổi tên'); }} />
              <IconButton icon="trash" title="Xoá chương" danger onClick={() => window.confirm(`Xoá chương "${s.title}" và ${s.lessons.length} bài học bên trong?`) && act(`/admin/sections/${s.id}`, 'DELETE', undefined, 'Đã xoá chương')} />
            </span>
          </div>
          {s.lessons.map((l, li) => (
            <div key={l.id} className="ce-lesson">
              <Icon name={LESSON_ICON[l.type]} size={18} />
              <div className="ce-lesson-main">
                <span>{l.title}</span>
                <small className="muted">
                  {LESSON_TYPE[l.type]} · {l.duration_minutes} phút
                  {l.type === 'quiz' && ` · ${l.question_count} câu hỏi`}
                </small>
              </div>
              {l.type === 'quiz' && <Link className="btn btn-outline btn-sm" to={`/admin/exams/${l.exam_id}`}>Soạn câu hỏi</Link>}
              {l.type !== 'quiz' && l.review_exam_id && (
                <Link className={`btn btn-outline btn-sm ${l.review_question_count == 0 ? 'warn' : ''}`} to={`/admin/exams/${l.review_exam_id}`}>Ôn tập ({l.review_question_count})</Link>
              )}
              {l.type !== 'quiz' && l.exam_id && (
                <Link className={`btn btn-outline btn-sm ${l.question_count == 0 ? 'warn' : ''}`} to={`/admin/exams/${l.exam_id}`}>Kiểm tra ({l.question_count})</Link>
              )}
              <span className="row-actions">
                <IconButton icon="up" title="Lên" disabled={li === 0} onClick={() => act(`/admin/lessons/${l.id}/move`, 'POST', { dir: -1 })} />
                <IconButton icon="down" title="Xuống" disabled={li === s.lessons.length - 1} onClick={() => act(`/admin/lessons/${l.id}/move`, 'POST', { dir: 1 })} />
                <IconButton icon="edit" title="Sửa" onClick={() => setModal({ sectionId: s.id, lesson: l })} />
                <IconButton icon="trash" title="Xoá" danger onClick={() => window.confirm(`Xoá bài "${l.title}"?`) && act(`/admin/lessons/${l.id}`, 'DELETE', undefined, 'Đã xoá bài học')} />
              </span>
            </div>
          ))}
          <button className="ce-add" onClick={() => setModal({ sectionId: s.id, lesson: null })}><Icon name="plus" size={16} /> Thêm bài học</button>
        </div>
      ))}
      <button className="btn btn-outline" onClick={addSection}><Icon name="plus" size={18} /> Thêm chương</button>
      <LessonModal open={!!modal} onClose={() => setModal(null)} sectionId={modal?.sectionId} lesson={modal?.lesson} onSaved={reload} />
    </div>
  );
}

function LearnersTab({ course }) {
  const { data, loading } = useApi(`/admin/courses/${course.id}/learners`);
  if (loading) return <Spinner />;
  if (!data.length) return <EmptyState text="Chưa có học viên" />;
  const exportCsv = () => downloadCsv(`hoc-vien-${course.code}.csv`,
    ['Họ tên', 'Tên đăng nhập', 'Phòng ban', 'Tiến độ (%)', 'Trạng thái', 'Ngày tham gia', 'Ngày hoàn thành', 'Điểm KT cao nhất'],
    data.map((u) => [u.full_name, u.username, u.department, u.progress_percent, u.status === 'completed' ? 'Hoàn thành' : 'Đang học',
      fmtDate(u.enrolled_at), u.completed_at ? fmtDate(u.completed_at) : '', u.best_score ?? '']));
  return (
    <>
      <div className="admin-subhead">
        <span className="muted">{data.length} học viên · {data.filter((u) => u.status === 'completed').length} đã hoàn thành</span>
        <button className="btn btn-outline" onClick={exportCsv}><Icon name="download" size={17} /> Xuất CSV</button>
      </div>
      <div className="table-wrap card">
        <table className="table">
          <thead><tr><th className="left">Học viên</th><th>Phòng ban</th><th style={{ width: 200 }}>Tiến độ</th><th>Điểm KT</th><th>Tham gia</th><th>Hoàn thành</th></tr></thead>
          <tbody>
            {data.map((u) => (
              <tr key={u.id}>
                <td className="left"><b>{u.full_name}</b><br /><small className="muted">{u.username}</small></td>
                <td>{u.department || '–'}</td>
                <td><div className="card-progress"><ProgressBar value={u.progress_percent} color={u.status === 'completed' ? 'var(--green)' : undefined} /><span>{u.progress_percent}%</span></div></td>
                <td>{fmtScore(u.best_score)}</td>
                <td>{fmtDate(u.enrolled_at)}</td>
                <td>{u.completed_at ? fmtDate(u.completed_at) : '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function AdminCourseEdit() {
  const { id } = useParams();
  const { data: course, loading, error, reload } = useApi(`/admin/courses/${id}`);
  const [tab, setTab] = useState('content');
  if (loading && !course) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const lessons = course.sections.reduce((n, s) => n + s.lessons.length, 0);

  return (
    <AdminPage
      title={course.title}
      actions={<>
        <StatusBadge value={course.status} />
        <Link className="btn btn-outline" to={`/courses/${course.slug}`}><Icon name="eye" size={17} /> Xem như học viên</Link>
      </>}
    >
      <div className="breadcrumb"><Link to="/admin/courses">Khoá học</Link><Icon name="right" size={14} /><span>{course.code}</span></div>
      <p className="muted">{course.sections.length} chương · {lessons} bài học · {fmtMinutes(course.duration_minutes)} · {course.learner_count} học viên</p>
      <Tabs value={tab} onChange={setTab} tabs={[
        { value: 'content', label: 'Nội dung' },
        { value: 'info', label: 'Thông tin chung' },
        { value: 'learners', label: `Học viên (${course.learner_count})` },
      ]} />
      <div className="tab-panel">
        {tab === 'content' && <ContentTab course={course} reload={reload} />}
        {tab === 'info' && <InfoTab course={course} onSaved={reload} />}
        {tab === 'learners' && <LearnersTab course={course} />}
      </div>
    </AdminPage>
  );
}
