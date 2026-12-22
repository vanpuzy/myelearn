import { useEffect, useState } from 'react';
import Icon from '../Icon.jsx';
import { Modal } from '../ui.jsx';
import { IconButton, mutate } from './shared.jsx';
import { QTYPE } from '../../lib/format.js';

const blank = (type) => {
  if (type === 'true_false') return [{ content: 'Đúng', is_correct: true }, { content: 'Sai', is_correct: false }];
  if (type === 'short_text') return [{ content: '', is_correct: true }];
  return [{ content: '', is_correct: true }, { content: '', is_correct: false }, { content: '', is_correct: false }, { content: '', is_correct: false }];
};

export default function QuestionModal({ open, onClose, examId, question, onSaved, locked }) {
  const [f, setF] = useState(null);

  useEffect(() => {
    if (!open) return;
    setF(question
      ? { type: question.type, content: question.content, explanation: question.explanation || '', points: question.points, options: question.options.map((o) => ({ ...o })) }
      : { type: 'single', content: '', explanation: '', points: 1, options: blank('single') });
  }, [open, question]);

  if (!f) return null;

  const changeType = (type) => {
    const keepChoices = ['single', 'multiple'].includes(type) && ['single', 'multiple'].includes(f.type);
    let options = keepChoices ? f.options : blank(type);
    if (type === 'single' && keepChoices) {
      const first = options.findIndex((o) => o.is_correct);
      options = options.map((o, i) => ({ ...o, is_correct: i === Math.max(0, first) }));
    }
    setF({ ...f, type, options });
  };
  const setOpt = (i, patch) => setF({ ...f, options: f.options.map((o, j) => (j === i ? { ...o, ...patch } : o)) });
  const markCorrect = (i) => {
    if (f.type === 'multiple') setOpt(i, { is_correct: !f.options[i].is_correct });
    else setF({ ...f, options: f.options.map((o, j) => ({ ...o, is_correct: j === i })) });
  };

  const save = async (e) => {
    e.preventDefault();
    const r = question
      ? await mutate(`/admin/questions/${question.id}`, 'PUT', f, 'Đã lưu câu hỏi')
      : await mutate(`/admin/exams/${examId}/questions`, 'POST', f, 'Đã thêm câu hỏi');
    if (r) { onSaved(); onClose(); }
  };

  const choice = f.type === 'single' || f.type === 'multiple';

  return (
    <Modal open={open} onClose={onClose} title={question ? 'Sửa câu hỏi' : 'Thêm câu hỏi'} wide>
      <form className="form" onSubmit={save}>
        {locked && <div className="notice small"><Icon name="info" size={18} /> Câu hỏi đã có học viên làm. Sửa đáp án đúng không chấm lại các bài đã nộp.</div>}
        <div className="qtype-picker">
          {Object.entries(QTYPE).map(([k, v]) => (
            <button type="button" key={k} className={f.type === k ? 'on' : ''} onClick={() => changeType(k)}>{v}</button>
          ))}
        </div>
        <label>Nội dung câu hỏi<textarea autoFocus required rows={3} value={f.content} onChange={(e) => setF({ ...f, content: e.target.value })} /></label>

        <div className="opt-editor">
          <div className="opt-editor-head">
            {f.type === 'short_text' ? 'Các đáp án được chấp nhận (không phân biệt hoa thường)'
              : f.type === 'true_false' ? 'Chọn đáp án đúng'
              : f.type === 'multiple' ? 'Phương án – tích chọn TẤT CẢ đáp án đúng' : 'Phương án – chọn 1 đáp án đúng'}
          </div>
          {f.options.map((o, i) => (
            <div key={i} className={`opt-row ${o.is_correct && f.type !== 'short_text' ? 'correct' : ''}`}>
              {f.type !== 'short_text' && (
                <input type={f.type === 'multiple' ? 'checkbox' : 'radio'} name="correct" checked={o.is_correct} onChange={() => markCorrect(i)} title="Đáp án đúng" />
              )}
              <input
                className="opt-input" value={o.content} disabled={f.type === 'true_false'}
                placeholder={f.type === 'short_text' ? 'Đáp án được chấp nhận' : `Phương án ${String.fromCharCode(65 + i)}`}
                onChange={(e) => setOpt(i, { content: e.target.value })}
              />
              {(choice || f.type === 'short_text') && f.options.length > (choice ? 2 : 1) && (
                <IconButton icon="x" title="Xoá phương án" onClick={() => setF({ ...f, options: f.options.filter((_, j) => j !== i) })} />
              )}
            </div>
          ))}
          {(choice || f.type === 'short_text') && (
            <button type="button" className="ce-add" onClick={() => setF({ ...f, options: [...f.options, { content: '', is_correct: f.type === 'short_text' }] })}>
              <Icon name="plus" size={16} /> {f.type === 'short_text' ? 'Thêm cách viết khác' : 'Thêm phương án'}
            </button>
          )}
        </div>

        <div className="form-row">
          <label>Giải thích (hiện khi xem lại bài)<textarea rows={2} value={f.explanation} onChange={(e) => setF({ ...f, explanation: e.target.value })} /></label>
          <label>Điểm<input type="number" min={0.25} step={0.25} value={f.points} onChange={(e) => setF({ ...f, points: e.target.value })} /></label>
        </div>
        <div className="modal-actions">
          <button type="button" className="btn btn-outline" onClick={onClose}>Huỷ</button>
          <button className="btn btn-primary">Lưu câu hỏi</button>
        </div>
      </form>
    </Modal>
  );
}
