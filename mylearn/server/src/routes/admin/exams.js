import { Router } from 'express';
import { db, tx } from '../../db/index.js';
import { httpError } from '../../middleware/auth.js';
import { buildUpdate, pick } from '../../utils/slug.js';

const r = Router();
const int = (v) => parseInt(v, 10) || 0;

// ======================= BÀI THI =======================
const EXAM_FIELDS = ['title', 'kind', 'course_id', 'tag', 'description', 'open_at', 'close_at', 'duration_minutes',
  'max_attempts', 'pass_score', 'max_score', 'grading_method', 'shuffle_questions', 'show_review', 'status'];

function cleanExam(body, creating) {
  const d = pick(body, EXAM_FIELDS);
  if (creating || d.title !== undefined) {
    d.title = String(d.title || '').trim();
    if (!d.title) throw httpError(400, 'Nhập tên bài thi');
  }
  if (creating && !['course_quiz', 'required', 'practice'].includes(d.kind)) throw httpError(400, 'Loại bài thi không hợp lệ');
  for (const k of ['open_at', 'close_at', 'course_id', 'tag', 'description']) if (d[k] === '') d[k] = null;
  if (d.duration_minutes !== undefined && !(int(d.duration_minutes) > 0)) throw httpError(400, 'Thời gian làm bài phải > 0');
  if (d.max_attempts !== undefined && !(int(d.max_attempts) > 0)) throw httpError(400, 'Số lượt tối đa phải > 0');
  if (d.shuffle_questions !== undefined) d.shuffle_questions = !!d.shuffle_questions;
  for (const k of ['pass_score', 'max_score']) if (d[k] !== undefined) d[k] = Number(d[k]);
  return d;
}

const dbErr = (e) => {
  if (e.code === '23514') throw httpError(400, 'Dữ liệu không hợp lệ (điểm đạt phải ≤ điểm tối đa, giờ đóng phải sau giờ mở)');
  throw e;
};

r.get('/exams', async (req, res) => {
  const params = [];
  const where = [];
  if (req.query.kind) { params.push(req.query.kind); where.push(`e.kind = $${params.length}`); }
  else where.push(`e.kind <> 'lesson_review'`); // bộ câu ôn tập của bài học: soạn từ trang khoá học
  if (req.query.q) { params.push(`%${req.query.q}%`); where.push(`e.title ILIKE $${params.length}`); }
  res.json(await db.all(
    `SELECT e.id, e.title, e.kind, e.tag, e.status, e.open_at, e.close_at, e.duration_minutes, e.max_attempts,
            e.pass_score, e.max_score, c.title AS course_title, c.id AS course_id,
            (SELECT COUNT(*) FROM questions q WHERE q.exam_id = e.id) AS question_count,
            (SELECT COUNT(*) FROM exam_attempts a WHERE a.exam_id = e.id) AS attempt_count
       FROM exams e LEFT JOIN courses c ON c.id = e.course_id
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
      ORDER BY e.created_at DESC`,
    ...params,
  ));
});

r.post('/exams', async (req, res) => {
  const d = cleanExam(req.body, true);
  const keys = Object.keys(d);
  const row = await db.get(
    `INSERT INTO exams (${keys.join(', ')}) VALUES (${keys.map((_, i) => `$${i + 1}`).join(', ')}) RETURNING id`,
    ...keys.map((k) => d[k]),
  ).catch(dbErr);
  res.status(201).json(row);
});

r.get('/exams/:id', async (req, res) => {
  const id = int(req.params.id);
  const exam = await db.get(
    `SELECT e.*, c.title AS course_title,
            (SELECT COUNT(*) FROM exam_attempts a WHERE a.exam_id = e.id) AS attempt_count,
            (SELECT json_agg(json_build_object('id', l.id, 'title', l.title)) FROM lessons l WHERE l.exam_id = e.id OR l.review_exam_id = e.id) AS lessons
       FROM exams e LEFT JOIN courses c ON c.id = e.course_id WHERE e.id = $1`,
    id,
  );
  if (!exam) throw httpError(404, 'Không tìm thấy bài thi');
  const [questions, options] = await Promise.all([
    db.all(`SELECT * FROM questions WHERE exam_id = $1 ORDER BY position, id`, id),
    db.all(
      `SELECT o.* FROM question_options o JOIN questions q ON q.id = o.question_id WHERE q.exam_id = $1 ORDER BY o.position, o.id`, id,
    ),
  ]);
  res.json({ ...exam, questions: questions.map((q) => ({ ...q, options: options.filter((o) => o.question_id === q.id) })) });
});

r.put('/exams/:id', async (req, res) => {
  const d = cleanExam(req.body, false);
  delete d.kind;
  const u = buildUpdate('exams', int(req.params.id), d);
  if (!u) throw httpError(400, 'Không có gì để cập nhật');
  const row = await db.get(u.sql, ...u.params).catch(dbErr);
  if (!row) throw httpError(404, 'Không tìm thấy bài thi');
  res.json(row);
});

r.delete('/exams/:id', async (req, res) => {
  const id = int(req.params.id);
  const info = await db.get(
    `SELECT (SELECT COUNT(*) FROM exam_attempts WHERE exam_id = $1) AS attempts,
            (SELECT COUNT(*) FROM lessons WHERE exam_id = $1 OR review_exam_id = $1) AS lessons`, id,
  );
  if (info.lessons > 0) throw httpError(409, 'Bài thi đang gắn với bài học trong khoá. Hãy xoá bài học đó trước.');
  if (info.attempts > 0 && req.query.force !== '1') {
    throw httpError(409, `Bài thi đã có ${info.attempts} lượt làm. Nên chuyển sang "Lưu trữ" thay vì xoá.`);
  }
  await db.run(`DELETE FROM exams WHERE id = $1`, id);
  res.json({ ok: true });
});

// ======================= CÂU HỎI =======================
const TYPES = ['single', 'multiple', 'true_false', 'short_text'];

/** Chuẩn hoá + kiểm tra 1 câu hỏi. options: [{ id?, content, is_correct }] */
function cleanQuestion(body) {
  const type = body?.type;
  if (!TYPES.includes(type)) throw httpError(400, 'Loại câu hỏi không hợp lệ');
  const content = String(body.content || '').trim();
  if (!content) throw httpError(400, 'Nhập nội dung câu hỏi');
  const points = body.points === undefined || body.points === '' ? 1 : Number(body.points);
  if (!(points > 0)) throw httpError(400, 'Điểm của câu phải > 0');

  let options = (Array.isArray(body.options) ? body.options : [])
    .map((o) => ({ id: o.id ? int(o.id) : null, content: String(o.content || '').trim(), is_correct: !!o.is_correct }))
    .filter((o) => o.content);

  if (type === 'true_false') {
    const correctTrue = options.find((o) => o.is_correct)?.content !== 'Sai';
    const old = Object.fromEntries(options.map((o) => [o.content, o.id]));
    options = [
      { id: old['Đúng'] || null, content: 'Đúng', is_correct: correctTrue },
      { id: old['Sai'] || null, content: 'Sai', is_correct: !correctTrue },
    ];
  }
  if (type === 'short_text') {
    options = options.map((o) => ({ ...o, is_correct: true }));
    if (!options.length) throw httpError(400, 'Nhập ít nhất 1 đáp án được chấp nhận');
  } else {
    const nCorrect = options.filter((o) => o.is_correct).length;
    if (options.length < 2) throw httpError(400, 'Cần ít nhất 2 phương án');
    if (type === 'single' && nCorrect !== 1) throw httpError(400, 'Câu một đáp án phải có đúng 1 phương án đúng');
    if (type === 'multiple' && nCorrect < 1) throw httpError(400, 'Câu nhiều đáp án cần ít nhất 1 phương án đúng');
  }
  return { type, content, explanation: String(body.explanation || '').trim() || null, points, options };
}

async function saveOptions(q, questionId, options) {
  const keep = options.filter((o) => o.id).map((o) => o.id);
  await q.run(`DELETE FROM question_options WHERE question_id = $1 AND NOT (id = ANY($2::int[]))`, questionId, keep);
  for (const [i, o] of options.entries()) {
    if (o.id) {
      await q.run(
        `UPDATE question_options SET content = $3, is_correct = $4, position = $5 WHERE id = $1 AND question_id = $2`,
        o.id, questionId, o.content, o.is_correct, i,
      );
    } else {
      await q.run(
        `INSERT INTO question_options (question_id, content, is_correct, position) VALUES ($1, $2, $3, $4)`,
        questionId, o.content, o.is_correct, i,
      );
    }
  }
}

async function insertQuestion(q, examId, d) {
  const row = await q.get(
    `INSERT INTO questions (exam_id, type, content, explanation, points, position)
     VALUES ($1, $2, $3, $4, $5, COALESCE((SELECT MAX(position) + 1 FROM questions WHERE exam_id = $1), 0)) RETURNING id`,
    examId, d.type, d.content, d.explanation, d.points,
  );
  await saveOptions(q, row.id, d.options.map((o) => ({ ...o, id: null })));
  return row.id;
}

r.post('/exams/:id/questions', async (req, res) => {
  const examId = int(req.params.id);
  const d = cleanQuestion(req.body);
  const id = await tx(async (q) => {
    if (!(await q.get(`SELECT 1 FROM exams WHERE id = $1`, examId))) throw httpError(404, 'Không tìm thấy bài thi');
    return insertQuestion(q, examId, d);
  });
  res.status(201).json({ id });
});

r.put('/questions/:id', async (req, res) => {
  const id = int(req.params.id);
  const d = cleanQuestion(req.body);
  await tx(async (q) => {
    const row = await q.get(
      `UPDATE questions SET type = $2, content = $3, explanation = $4, points = $5 WHERE id = $1 RETURNING id`,
      id, d.type, d.content, d.explanation, d.points,
    );
    if (!row) throw httpError(404, 'Không tìm thấy câu hỏi');
    await saveOptions(q, id, d.options);
  });
  res.json({ ok: true });
});

r.delete('/questions/:id', async (req, res) => {
  const id = int(req.params.id);
  const used = await db.get(`SELECT COUNT(*) AS n FROM attempt_answers WHERE question_id = $1`, id);
  if (used.n > 0) throw httpError(409, 'Câu hỏi đã nằm trong bài làm của học viên, không thể xoá (có thể sửa nội dung).');
  await db.run(`DELETE FROM questions WHERE id = $1`, id);
  res.json({ ok: true });
});

r.post('/questions/:id/move', async (req, res) => {
  await tx(async (q) => {
    const row = await q.get(`SELECT exam_id FROM questions WHERE id = $1`, int(req.params.id));
    if (!row) throw httpError(404, 'Không tìm thấy câu hỏi');
    const ids = (await q.all(`SELECT id FROM questions WHERE exam_id = $1 ORDER BY position, id`, row.exam_id)).map((x) => x.id);
    const i = ids.indexOf(int(req.params.id));
    const j = i + (req.body?.dir < 0 ? -1 : 1);
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    for (const [pos, qid] of ids.entries()) await q.run(`UPDATE questions SET position = $2 WHERE id = $1`, qid, pos);
  });
  res.json({ ok: true });
});

// ---------- Import CSV / dán từ Excel ----------
// Cột: Loại | Câu hỏi | Phương án (cách nhau bởi "|", đáp án đúng có dấu * phía trước) | Giải thích | Điểm
// Loại: single/1, multiple/n, true_false/ds, short_text/text. Với true_false cột phương án ghi "Đúng" hoặc "Sai".
function parseDelimited(text) {
  const firstLine = text.split(/\r?\n/)[0] || '';
  const sep = firstLine.includes('\t') ? '\t' : firstLine.includes(';') && !firstLine.includes(',') ? ';' : ',';
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === '') quoted = true;
    else if (ch === sep) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}

const TYPE_ALIAS = {
  single: 'single', '1': 'single', 'mot': 'single', 'một': 'single',
  multiple: 'multiple', n: 'multiple', 'nhieu': 'multiple', 'nhiều': 'multiple',
  true_false: 'true_false', tf: 'true_false', ds: 'true_false', 'đs': 'true_false', 'dung_sai': 'true_false',
  short_text: 'short_text', text: 'short_text', 'dien': 'short_text', 'điền': 'short_text',
};

r.post('/exams/:id/import', async (req, res) => {
  const examId = int(req.params.id);
  const rows = parseDelimited(String(req.body?.text || ''));
  if (!rows.length) throw httpError(400, 'Không có dữ liệu');
  const start = /lo[aạ]i|type/i.test(rows[0][0] || '') ? 1 : 0; // bỏ dòng tiêu đề nếu có

  const parsed = [];
  const errors = [];
  rows.slice(start).forEach((cols, idx) => {
    const line = idx + start + 1;
    try {
      const type = TYPE_ALIAS[String(cols[0] || '').trim().toLowerCase()];
      if (!type) throw new Error(`loại "${cols[0]}" không hợp lệ`);
      const rawOpts = String(cols[2] || '').split('|').map((s) => s.trim()).filter(Boolean);
      let options;
      if (type === 'true_false') {
        const isTrue = /^(\*?đúng|\*?dung|true|đ|d)$/i.test(rawOpts[0] || '');
        options = [{ content: 'Đúng', is_correct: isTrue }, { content: 'Sai', is_correct: !isTrue }];
      } else {
        options = rawOpts.map((s) => ({ content: s.replace(/^\*/, '').trim(), is_correct: type === 'short_text' || s.startsWith('*') }));
      }
      parsed.push(cleanQuestion({ type, content: cols[1], options, explanation: cols[3], points: cols[4] }));
    } catch (e) {
      errors.push(`Dòng ${line}: ${e.message}`);
    }
  });
  if (errors.length) throw httpError(400, errors.slice(0, 10).join('\n'));

  await tx(async (q) => {
    if (!(await q.get(`SELECT 1 FROM exams WHERE id = $1`, examId))) throw httpError(404, 'Không tìm thấy bài thi');
    for (const d of parsed) await insertQuestion(q, examId, d);
  });
  res.json({ imported: parsed.length });
});

// ======================= KẾT QUẢ =======================
r.get('/exams/:id/results', async (req, res) => {
  const id = int(req.params.id);
  const exam = await db.get(`SELECT id, title, pass_score, max_score, grading_method FROM exams WHERE id = $1`, id);
  if (!exam) throw httpError(404, 'Không tìm thấy bài thi');
  const [attempts, perQuestion] = await Promise.all([
    db.all(
      `SELECT a.id, a.attempt_no, a.status, a.started_at, a.submitted_at, a.score, a.passed, a.violations,
              u.id AS user_id, u.full_name, u.username, u.department
         FROM exam_attempts a JOIN users u ON u.id = a.user_id
        WHERE a.exam_id = $1 ORDER BY a.started_at DESC LIMIT 5000`,
      id,
    ),
    db.all(
      `SELECT q.id, q.content, q.position,
              COUNT(aa.id) FILTER (WHERE aa.is_correct IS NOT NULL) AS answered,
              COUNT(aa.id) FILTER (WHERE aa.is_correct) AS correct
         FROM questions q LEFT JOIN attempt_answers aa ON aa.question_id = q.id
        WHERE q.exam_id = $1 GROUP BY q.id ORDER BY q.position, q.id`,
      id,
    ),
  ]);

  const done = attempts.filter((a) => a.status !== 'in_progress');
  const byUser = new Map();
  for (const a of [...done].reverse()) {
    const arr = byUser.get(a.user_id) || [];
    arr.push(a.score);
    byUser.set(a.user_id, arr);
  }
  const finals = [...byUser.values()].map((s) =>
    exam.grading_method === 'latest' ? s[s.length - 1] : exam.grading_method === 'average' ? s.reduce((x, y) => x + y, 0) / s.length : Math.max(...s));
  const avg = done.length ? done.reduce((s, a) => s + a.score, 0) / done.length : null;

  res.json({
    exam,
    summary: {
      attempts: attempts.length,
      in_progress: attempts.length - done.length,
      users: byUser.size,
      avg_score: avg === null ? null : Math.round(avg * 100) / 100,
      pass_rate: finals.length ? Math.round((finals.filter((s) => s >= exam.pass_score).length / finals.length) * 1000) / 10 : null,
    },
    per_question: perQuestion,
    attempts,
  });
});

export default r;
