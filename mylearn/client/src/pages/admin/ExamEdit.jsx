import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import { EmptyState, ErrorBox, Modal, Spinner, Tabs } from '../../components/ui.jsx';
import QuestionModal from '../../components/admin/QuestionModal.jsx';
import {
  AdminPage, EXAM_KIND, IconButton, StatusBadge, downloadCsv, fromLocalInput, mutate, toLocalInput,
} from '../../components/admin/shared.jsx';
import { api, useApi } from '../../lib/api.js';
import { toast } from '../../lib/toast.js';
import { GRADING, QTYPE, fmtDateTime, fmtScore } from '../../lib/format.js';

const REVIEW = { after_submit: 'Ngay sau khi nộp', after_close: 'Sau khi bài thi đóng', never: 'Không cho xem' };

// ---------------------------------------------------------------- Cấu hình
function ConfigTab({ exam, onSaved }) {
  const navigate = useNavigate();
  const [f, setF] = useState(null);
  useEffect(() => {
    setF({
      title: exam.title, tag: exam.tag || '', description: exam.description || '',
      open_at: toLocalInput(exam.open_at), close_at: toLocalInput(exam.close_at),
      duration_minutes: exam.duration_minutes, max_attempts: exam.max_attempts,
      pass_score: exam.pass_score, max_score: exam.max_score, grading_method: exam.grading_method,
      shuffle_questions: exam.shuffle_questions, show_review: exam.show_review, status: exam.status,
    });
  }, [exam]);
  if (!f) return null;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const save = async (e) => {
    e.preventDefault();
    const body = { ...f, open_at: fromLocalInput(f.open_at), close_at: fromLocalInput(f.close_at) };
    if (await mutate(`/admin/exams/${exam.id}`, 'PUT', body, 'Đã lưu cấu hình')) onSaved();
  };
  const remove = async () => {
    if (!window.confirm(`Xoá bài thi "${exam.title}" và toàn bộ câu hỏi?`)) return;
    let r = await mutate(`/admin/exams/${exam.id}`, 'DELETE');
    if (!r && exam.attempt_count > 0 && !exam.lessons
      && window.confirm(`Bài thi đã có ${exam.attempt_count} lượt làm. Vẫn xoá cùng toàn bộ kết quả?`)) {
      r = await mutate(`/admin/exams/${exam.id}?force=1`, 'DELETE');
    }
    if (r) navigate('/admin/exams');
  };

  return (
    <form className="edit-grid" onSubmit={save}>
      <div className="form card pad">
        <label>Tên bài thi<input required value={f.title} onChange={set('title')} /></label>
        <label>Mô tả / hướng dẫn (HTML)<textarea rows={4} className="mono" value={f.description} onChange={set('description')} /></label>
        <div className="form-row">
          <label>Mở lúc (để trống = mở ngay)<input type="datetime-local" value={f.open_at} onChange={set('open_at')} /></label>
          <label>Đóng lúc (để trống = không giới hạn)<input type="datetime-local" value={f.close_at} onChange={set('close_at')} /></label>
        </div>
        <div className="form-row">
          <label>Thời gian làm bài (phút)<input type="number" min={1} required value={f.duration_minutes} onChange={set('duration_minutes')} /></label>
          <label>Số lần làm tối đa<input type="number" min={1} required value={f.max_attempts} onChange={set('max_attempts')} /></label>
        </div>
        <div className="form-row">
          <label>Điểm đạt<input type="number" min={0} step={0.5} required value={f.pass_score} onChange={set('pass_score')} /></label>
          <label>Thang điểm<input type="number" min={1} step={0.5} required value={f.max_score} onChange={set('max_score')} /></label>
        </div>
        <div className="form-row">
          <label>Cách tính điểm khi làm nhiều lần
            <select value={f.grading_method} onChange={set('grading_method')}>
              {Object.entries(GRADING).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>Cho xem lại đáp án
            <select value={f.show_review} onChange={set('show_review')}>
              {Object.entries(REVIEW).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
        </div>
      </div>
      <aside className="form card pad">
        <div className="kv"><span>Loại</span><b>{EXAM_KIND[exam.kind]}</b></div>
        {exam.course_title && <div className="kv"><span>Khoá học</span><Link to={`/admin/courses/${exam.course_id}`}>{exam.course_title}</Link></div>}
        <div className="kv"><span>Lượt làm</span><b>{exam.attempt_count}</b></div>
        {exam.kind !== 'course_quiz' && <label>Nhóm / thẻ<input value={f.tag} onChange={set('tag')} /></label>}
        <label>Trạng thái
          <select value={f.status} onChange={set('status')}>
            <option value="draft">Nháp (học viên không thấy)</option>
            <option value="published">Đang mở</option>
            <option value="archived">Lưu trữ (ẩn)</option>
          </select>
        </label>
        <label className="check"><input type="checkbox" checked={f.shuffle_questions} onChange={set('shuffle_questions')} /> Xáo trộn thứ tự câu hỏi</label>
        <button className="btn btn-primary btn-block">Lưu cấu hình</button>
        <button type="button" className="btn btn-danger-ghost btn-block" onClick={remove}><Icon name="trash" size={17} /> Xoá bài thi</button>
        {exam.lessons && <p className="muted small">Bài thi đang gắn với bài học “{exam.lessons.map((l) => l.title).join(', ')}”. Xoá bài học đó trong trang khoá học để xoá bài thi.</p>}
      </aside>
    </form>
  );
}

// ---------------------------------------------------------------- Nhập CSV
const TEMPLATE = [
  'Loại\tCâu hỏi\tPhương án\tGiải thích\tĐiểm',
  'single\tThủ đô của Việt Nam là?\t*Hà Nội|Huế|Đà Nẵng|TP.HCM\tHà Nội là thủ đô từ 1945.\t1',
  'multiple\tNhững số nào là số chẵn?\t*2|3|*4|5\t\t1',
  'tf\tTrái Đất quay quanh Mặt Trời.\t*Đúng\t\t1',
  'text\tH2O là công thức của chất gì?\tnước|water\t\t1',
].join('\n');

function ImportModal({ open, onClose, examId, onDone }) {
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setErr(''); } }, [open]);

  const loadFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setText(String(reader.result).replace(/^\uFEFF/, ''));
    reader.readAsText(file, 'utf-8');
  };
  const submit = async () => {
    setBusy(true); setErr('');
    try {
      const r = await api(`/admin/exams/${examId}/import`, { method: 'POST', body: { text } });
      onDone(r.imported); setText(''); onClose();
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title="Nhập câu hỏi từ Excel / CSV" wide>
      <div className="form">
        <p className="muted small">
          Mỗi dòng một câu, các cột cách nhau bằng <b>Tab</b> (dán thẳng từ Excel) hoặc dấu phẩy:
          <b> Loại | Câu hỏi | Phương án | Giải thích | Điểm</b>. Các phương án ngăn bởi “|”, đáp án đúng có dấu <b>*</b> ở đầu.
          Loại: <code>single</code>, <code>multiple</code>, <code>tf</code> (đúng/sai), <code>text</code> (điền từ – mọi phương án đều là đáp án chấp nhận).
        </p>
        <div className="row-gap">
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setText(TEMPLATE)}>Dán dữ liệu mẫu</button>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => downloadCsv('mau-cau-hoi.csv', TEMPLATE.split('\n')[0].split('\t'), TEMPLATE.split('\n').slice(1).map((l) => l.split('\t')))}>
            <Icon name="download" size={16} /> Tải file mẫu
          </button>
          <label className="btn btn-outline btn-sm file-btn"><Icon name="upload" size={16} /> Chọn file CSV<input type="file" accept=".csv,.tsv,.txt" onChange={loadFile} hidden /></label>
        </div>
        <textarea rows={10} className="mono" value={text} onChange={(e) => setText(e.target.value)} placeholder="Dán dữ liệu vào đây..." />
        {err && <pre className="import-error">{err}</pre>}
        <div className="modal-actions">
          <button type="button" className="btn btn-outline" onClick={onClose}>Huỷ</button>
          <button className="btn btn-primary" disabled={!text.trim() || busy} onClick={submit}>{busy ? 'Đang nhập...' : 'Nhập câu hỏi'}</button>
        </div>
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------- Câu hỏi
function QuestionsTab({ exam, reload }) {
  const [editing, setEditing] = useState(null); // null | 'new' | question
  const [importing, setImporting] = useState(false);
  const qs = exam.questions;
  const total = qs.reduce((s, q) => s + Number(q.points), 0);
  const act = async (path, method, body, msg) => { if (await mutate(path, method, body, msg)) reload(); };

  return (
    <>
      <div className="admin-subhead">
        <span className="muted">{qs.length} câu hỏi · tổng {fmtScore(total)} điểm thô (quy đổi về thang {fmtScore(exam.max_score)})</span>
        <span className="row-gap">
          <button className="btn btn-outline" onClick={() => setImporting(true)}><Icon name="upload" size={17} /> Nhập từ Excel</button>
          <button className="btn btn-primary" onClick={() => setEditing('new')}><Icon name="plus" size={18} /> Thêm câu hỏi</button>
        </span>
      </div>
      {exam.attempt_count > 0 && (
        <div className="notice small"><Icon name="info" size={18} /> Đã có {exam.attempt_count} lượt làm. Thay đổi câu hỏi chỉ áp dụng cho các lượt làm mới.</div>
      )}
      {qs.length === 0 ? <EmptyState text="Chưa có câu hỏi. Thêm thủ công hoặc nhập từ Excel." /> : (
        <ol className="q-admin-list">
          {qs.map((q, i) => (
            <li key={q.id} className="card q-admin">
              <div className="q-admin-head">
                <span className="q-num">Câu {i + 1}</span>
                <span className="badge badge-white bordered">{QTYPE[q.type]}</span>
                <span className="muted small">{fmtScore(q.points)} điểm</span>
                <span className="row-actions push">
                  <IconButton icon="up" title="Lên" disabled={i === 0} onClick={() => act(`/admin/questions/${q.id}/move`, 'POST', { dir: -1 })} />
                  <IconButton icon="down" title="Xuống" disabled={i === qs.length - 1} onClick={() => act(`/admin/questions/${q.id}/move`, 'POST', { dir: 1 })} />
                  <IconButton icon="edit" title="Sửa" onClick={() => setEditing(q)} />
                  <IconButton icon="trash" title="Xoá" danger onClick={() => window.confirm(`Xoá câu ${i + 1}?`) && act(`/admin/questions/${q.id}`, 'DELETE', undefined, 'Đã xoá câu hỏi')} />
                </span>
              </div>
              <p className="q-admin-text">{q.content}</p>
              <ul className="q-admin-opts">
                {q.options.map((o) => (
                  <li key={o.id} className={o.is_correct ? 'correct' : ''}>
                    <Icon name={o.is_correct ? 'check' : 'dot'} size={15} /> {o.content}
                  </li>
                ))}
              </ul>
              {q.explanation && <p className="muted small"><b>Giải thích:</b> {q.explanation}</p>}
            </li>
          ))}
        </ol>
      )}
      <QuestionModal
        open={!!editing} onClose={() => setEditing(null)} examId={exam.id}
        question={editing === 'new' ? null : editing} onSaved={reload} locked={exam.attempt_count > 0 && editing !== 'new'}
      />
      <ImportModal open={importing} onClose={() => setImporting(false)} examId={exam.id} onDone={(n) => { toast(`Đã nhập ${n} câu hỏi`, 'success'); reload(); }} />
    </>
  );
}

// ---------------------------------------------------------------- Kết quả
function ResultsTab({ exam }) {
  const { data, loading, error, reload } = useApi(`/admin/exams/${exam.id}/results`);
  const [q, setQ] = useState('');
  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const { summary: s, per_question: pq, attempts } = data;
  const STATUS = { in_progress: 'Đang làm', submitted: 'Đã nộp', expired: 'Hết giờ' };
  const shown = q ? attempts.filter((a) => `${a.full_name} ${a.username} ${a.department || ''}`.toLowerCase().includes(q.toLowerCase())) : attempts;

  const exportCsv = () => downloadCsv(`ket-qua-${exam.id}.csv`,
    ['Họ tên', 'Tên đăng nhập', 'Phòng ban', 'Lần', 'Trạng thái', 'Bắt đầu', 'Nộp bài', 'Điểm', 'Kết quả', 'Vi phạm'],
    attempts.map((a) => [a.full_name, a.username, a.department, a.attempt_no, STATUS[a.status] || a.status, fmtDateTime(a.started_at),
      a.submitted_at ? fmtDateTime(a.submitted_at) : '', a.score ?? '', a.status === 'in_progress' ? '' : a.passed ? 'Đạt' : 'Chưa đạt', a.violations]));

  return (
    <>
      <div className="stat-row">
        <div className="stat-tile"><span className="stat-label">Lượt làm</span><span className="stat-value">{s.attempts}</span><span className="stat-sub">{s.in_progress} đang làm</span></div>
        <div className="stat-tile"><span className="stat-label">Học viên tham gia</span><span className="stat-value">{s.users}</span></div>
        <div className="stat-tile"><span className="stat-label">Điểm trung bình</span><span className="stat-value">{fmtScore(s.avg_score)}</span><span className="stat-sub">thang {fmtScore(exam.max_score)}</span></div>
        <div className="stat-tile"><span className="stat-label">Tỉ lệ đạt</span><span className="stat-value">{s.pass_rate === null ? '–' : `${String(s.pass_rate).replace('.', ',')}%`}</span><span className="stat-sub">theo {GRADING[exam.grading_method].toLowerCase()}</span></div>
      </div>

      {pq.some((x) => x.answered > 0) && (
        <div className="card pad">
          <div className="chart-head"><h3>Tỉ lệ trả lời đúng theo câu</h3><span className="muted small">Câu thấp nổi bật để rà soát đề</span></div>
          <div className="hbar-list">
            {pq.map((x, i) => {
              const rate = x.answered ? Math.round((x.correct / x.answered) * 100) : null;
              return (
                <div key={x.id} className="hbar-row" title={x.content}>
                  <span className="hbar-label">Câu {i + 1}</span>
                  <div className="hbar-track">{rate !== null && <div className={`hbar ${rate < 40 ? 'low' : ''}`} style={{ width: `${Math.max(rate, 1)}%` }} />}</div>
                  <span className="hbar-value">{rate === null ? 'chưa có' : `${rate}%`}<small className="muted"> {x.correct}/{x.answered}</small></span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="admin-subhead">
        <div className="search-input"><Icon name="search" size={18} /><input placeholder="Lọc theo tên, phòng ban" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <button className="btn btn-outline" onClick={exportCsv} disabled={!attempts.length}><Icon name="download" size={17} /> Xuất CSV</button>
      </div>
      {shown.length === 0 ? <EmptyState text="Chưa có lượt làm bài" /> : (
        <div className="table-wrap card">
          <table className="table">
            <thead><tr><th className="left">Học viên</th><th>Lần</th><th>Trạng thái</th><th>Bắt đầu</th><th>Nộp bài</th><th>Điểm</th><th>Kết quả</th><th>Vi phạm</th></tr></thead>
            <tbody>
              {shown.map((a) => (
                <tr key={a.id}>
                  <td className="left"><b>{a.full_name}</b><br /><small className="muted">{a.username}{a.department ? ` · ${a.department}` : ''}</small></td>
                  <td>{a.attempt_no}</td>
                  <td>{STATUS[a.status] || a.status}</td>
                  <td>{fmtDateTime(a.started_at)}</td>
                  <td>{a.submitted_at ? fmtDateTime(a.submitted_at) : '–'}</td>
                  <td><b>{fmtScore(a.score)}</b></td>
                  <td>{a.status === 'in_progress' ? '–' : <span className={a.passed ? 'text-green' : 'text-red'}>{a.passed ? 'Đạt' : 'Chưa đạt'}</span>}</td>
                  <td className={a.violations ? 'text-red' : ''}>{a.violations}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export default function AdminExamEdit() {
  const { id } = useParams();
  const [sp, setSp] = useSearchParams();
  const { data: exam, loading, error, reload } = useApi(`/admin/exams/${id}`);
  if (loading && !exam) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const isReview = exam.kind === 'lesson_review';
  const tab = isReview ? 'questions' : sp.get('tab') || 'questions';

  return (
    <AdminPage title={exam.title} actions={<>
      <StatusBadge value={exam.status} />
      {['required', 'practice'].includes(exam.kind) && <Link className="btn btn-outline" to={`/exams/${exam.id}`}><Icon name="eye" size={17} /> Xem như học viên</Link>}
    </>}>
      <div className="breadcrumb">
        {exam.course_id
          ? <><Link to="/admin/courses">Khoá học</Link><Icon name="right" size={14} /><Link to={`/admin/courses/${exam.course_id}`}>{exam.course_title}</Link></>
          : <Link to="/admin/exams">Bài thi</Link>}
        <Icon name="right" size={14} /><span>{EXAM_KIND[exam.kind]}</span>
      </div>
      {!isReview && <p className="muted">{exam.questions.length} câu · {exam.duration_minutes} phút · tối đa {exam.max_attempts} lần · đạt {fmtScore(exam.pass_score)}/{fmtScore(exam.max_score)}
        {exam.close_at ? ` · đóng ${fmtDateTime(exam.close_at)}` : ''}</p>}
      {isReview && (
        <div className="notice small"><Icon name="info" size={18} /> Bộ câu ôn tập: học viên trả lời từng câu và xem ngay đáp án, giải thích. Không tính điểm, không lưu kết quả. Nhớ điền phần giải thích cho từng câu.</div>
      )}
      <Tabs value={tab} onChange={(t) => setSp({ tab: t }, { replace: true })} tabs={isReview
        ? [{ value: 'questions', label: `Câu hỏi (${exam.questions.length})` }]
        : [
          { value: 'questions', label: `Câu hỏi (${exam.questions.length})` },
          { value: 'config', label: 'Cấu hình' },
          { value: 'results', label: `Kết quả (${exam.attempt_count})` },
        ]} />
      <div className="tab-panel">
        {tab === 'questions' && <QuestionsTab exam={exam} reload={reload} />}
        {tab === 'config' && <ConfigTab exam={exam} onSaved={reload} />}
        {tab === 'results' && <ResultsTab exam={exam} />}
      </div>
    </AdminPage>
  );
}
