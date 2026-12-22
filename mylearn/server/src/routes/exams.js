import { Router } from 'express';
import { db, tx } from '../db/index.js';
import { httpError } from '../middleware/auth.js';
import { examWindow, expireUserAttempts, finalScore } from '../services/grading.js';

const r = Router();

const EXAM_FIELDS = `e.id, e.course_id, e.title, e.kind, e.tag, e.description, e.open_at, e.close_at,
  e.duration_minutes, e.max_attempts, e.pass_score, e.max_score, e.grading_method, e.show_review,
  (SELECT COUNT(*) FROM questions qq WHERE qq.exam_id = e.id) AS question_count`;

function summarize(exam, attempts) {
  const finished = attempts.filter((a) => a.status !== 'in_progress');
  const active = attempts.find((a) => a.status === 'in_progress');
  const score = finalScore(exam, attempts);
  const window = examWindow(exam);
  let can_start = true;
  let reason = null;
  if (window === 'upcoming') { can_start = false; reason = 'Bài thi chưa mở'; }
  else if (window === 'closed') { can_start = false; reason = 'Bài thi đã kết thúc'; }
  else if (!active && attempts.length >= exam.max_attempts) { can_start = false; reason = 'Bạn đã hết lượt làm bài'; }
  return {
    attempts_used: attempts.length,
    finished_count: finished.length,
    final_score: score,
    passed: score === null ? null : score >= exam.pass_score,
    active_attempt_id: active?.id || null,
    last_submitted_at: finished.length ? finished[finished.length - 1].submitted_at : null,
    window,
    can_start: can_start || !!active,
    reason: active ? null : reason,
  };
}

// Danh sách bài thi bắt buộc / thi thử kèm trạng thái của người dùng
r.get('/exams', async (req, res) => {
  const kind = req.query.kind;
  if (!['required', 'practice'].includes(kind)) throw httpError(400, 'kind phải là required hoặc practice');
  await expireUserAttempts(req.user.id);

  const exams = await db.all(
    `SELECT ${EXAM_FIELDS} FROM exams e
      WHERE e.kind = $1 AND e.status = 'published'
      ORDER BY e.close_at ASC NULLS LAST, e.id`,
    kind,
  );
  const attempts = exams.length
    ? await db.all(
        `SELECT id, exam_id, attempt_no, status, started_at, submitted_at, score, passed
           FROM exam_attempts WHERE user_id = $1 AND exam_id = ANY($2::int[])
          ORDER BY attempt_no`,
        req.user.id, exams.map((e) => e.id),
      )
    : [];
  res.json(exams.map((e) => ({ ...e, ...summarize(e, attempts.filter((a) => a.exam_id === e.id)) })));
});

r.get('/exams/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const exam = await db.get(`SELECT ${EXAM_FIELDS} FROM exams e WHERE e.id = $1 AND e.status = 'published' AND e.kind <> 'lesson_review'`, id || 0);
  if (!exam) throw httpError(404, 'Không tìm thấy bài thi');
  await expireUserAttempts(req.user.id);

  const attempts = await db.all(
    `SELECT id, attempt_no, status, started_at, deadline_at, submitted_at, score, passed, violations
       FROM exam_attempts WHERE exam_id = $1 AND user_id = $2 ORDER BY attempt_no`,
    exam.id, req.user.id,
  );
  const course = exam.course_id
    ? await db.get(`SELECT id, title, slug FROM courses WHERE id = $1`, exam.course_id)
    : null;
  res.json({ ...exam, course, attempts, ...summarize(exam, attempts) });
});

// Bắt đầu lượt thi mới (hoặc trả về lượt đang làm dở)
r.post('/exams/:id/attempts', async (req, res) => {
  const uid = req.user.id;
  const id = parseInt(req.params.id, 10) || 0;
  await expireUserAttempts(uid);

  try {
    const attempt = await tx(async (q) => {
      // khoá bài thi theo người dùng để không tạo 2 lượt cùng lúc khi bấm liên tục
      await q.run(`SELECT pg_advisory_xact_lock($1, $2)`, id, uid);
      const exam = await q.get(`SELECT * FROM exams WHERE id = $1 AND status = 'published' AND kind <> 'lesson_review'`, id);
      if (!exam) throw httpError(404, 'Không tìm thấy bài thi');

      const active = await q.get(
        `SELECT id FROM exam_attempts WHERE exam_id = $1 AND user_id = $2 AND status = 'in_progress'`,
        id, uid,
      );
      if (active) return active;

      const w = examWindow(exam);
      if (w === 'upcoming') throw httpError(409, 'Bài thi chưa mở');
      if (w === 'closed') throw httpError(409, 'Bài thi đã kết thúc');
      const { n } = await q.get(`SELECT COUNT(*) AS n FROM exam_attempts WHERE exam_id = $1 AND user_id = $2`, id, uid);
      if (n >= exam.max_attempts) throw httpError(409, 'Bạn đã hết lượt làm bài');

      const qs = await q.all(`SELECT id FROM questions WHERE exam_id = $1 ORDER BY position, id`, id);
      if (!qs.length) throw httpError(409, 'Bài thi chưa có câu hỏi');
      const order = qs.map((x) => x.id);
      if (exam.shuffle_questions) {
        for (let i = order.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [order[i], order[j]] = [order[j], order[i]];
        }
      }

      let deadline = Date.now() + exam.duration_minutes * 60_000;
      if (exam.close_at) deadline = Math.min(deadline, new Date(exam.close_at).getTime());

      const att = await q.get(
        `INSERT INTO exam_attempts (exam_id, user_id, attempt_no, deadline_at)
         VALUES ($1, $2, $3, $4) RETURNING id`,
        id, uid, n + 1, new Date(deadline),
      );
      await q.run(
        `INSERT INTO attempt_answers (attempt_id, question_id, position)
         SELECT $1, qid, ord FROM unnest($2::int[]) WITH ORDINALITY AS t(qid, ord)`,
        att.id, order,
      );
      return att;
    });
    res.status(201).json({ attempt_id: attempt.id });
  } catch (e) {
    if (e.code === '23505') {
      // trùng unique index lượt đang làm -> trả về lượt hiện có
      const active = await db.get(
        `SELECT id FROM exam_attempts WHERE exam_id = $1 AND user_id = $2 AND status = 'in_progress'`, id, uid,
      );
      if (active) return res.status(201).json({ attempt_id: active.id });
    }
    throw e;
  }
});

export default r;
