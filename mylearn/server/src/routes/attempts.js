import { Router } from 'express';
import { db } from '../db/index.js';
import { httpError } from '../middleware/auth.js';
import { examWindow, expireIfNeeded, gradeAttempt } from '../services/grading.js';

const r = Router();

async function loadOwned(id, userId) {
  const att = await db.get(`SELECT * FROM exam_attempts WHERE id = $1`, parseInt(id, 10) || 0);
  if (!att) throw httpError(404, 'Không tìm thấy lượt thi');
  if (att.user_id !== userId) throw httpError(403, 'Đây không phải bài thi của bạn');
  return att;
}

// Đề thi của lượt đang làm (KHÔNG gửi đáp án đúng về client)
r.get('/attempts/:id', async (req, res) => {
  const att = await expireIfNeeded(await loadOwned(req.params.id, req.user.id));
  if (att.status !== 'in_progress') return res.json({ id: att.id, status: att.status, finished: true });

  const exam = await db.get(
    `SELECT id, title, kind, course_id, duration_minutes, max_score FROM exams WHERE id = $1`, att.exam_id,
  );
  const user = await db.get(`SELECT full_name, avatar_url FROM users WHERE id = $1`, req.user.id);
  const questions = await db.all(
    `SELECT q.id, q.type, q.content, q.points, aa.position,
            aa.selected_option_ids, aa.text_answer, aa.is_flagged,
            (SELECT COUNT(*) FROM question_options o WHERE o.question_id = q.id AND o.is_correct) AS correct_count
       FROM attempt_answers aa JOIN questions q ON q.id = aa.question_id
      WHERE aa.attempt_id = $1
      ORDER BY aa.position`,
    att.id,
  );
  const choiceIds = questions.filter((x) => x.type !== 'short_text').map((x) => x.id);
  const options = choiceIds.length
    ? await db.all(
        `SELECT id, question_id, content FROM question_options
          WHERE question_id = ANY($1::int[]) ORDER BY position, id`,
        choiceIds,
      )
    : [];

  res.json({
    id: att.id,
    status: att.status,
    attempt_no: att.attempt_no,
    started_at: att.started_at,
    deadline_at: att.deadline_at,
    server_time: new Date(),
    violations: att.violations,
    exam,
    user,
    questions: questions.map((x) => ({
      id: x.id,
      type: x.type,
      content: x.content,
      points: x.points,
      correct_count: x.type === 'multiple' ? x.correct_count : undefined,
      options: options.filter((o) => o.question_id === x.id).map(({ id, content }) => ({ id, content })),
      answer: { selected_option_ids: x.selected_option_ids, text_answer: x.text_answer, is_flagged: x.is_flagged },
    })),
  });
});

// Lưu đáp án từng câu (autosave). Body có thể chỉ gồm 1 trong các trường.
r.put('/attempts/:id/answers/:questionId', async (req, res) => {
  const att = await loadOwned(req.params.id, req.user.id);
  const qid = parseInt(req.params.questionId, 10) || 0;
  const { selected_option_ids, text_answer, is_flagged } = req.body || {};

  const question = await db.get(
    `SELECT q.id, q.type FROM questions q
       JOIN attempt_answers aa ON aa.question_id = q.id AND aa.attempt_id = $1
      WHERE q.id = $2`,
    att.id, qid,
  );
  if (!question) throw httpError(404, 'Câu hỏi không thuộc bài thi này');

  let selected = null;
  if (selected_option_ids !== undefined) {
    if (!Array.isArray(selected_option_ids)) throw httpError(400, 'selected_option_ids phải là mảng');
    selected = [...new Set(selected_option_ids.map(Number))];
    if (question.type !== 'multiple' && selected.length > 1) throw httpError(400, 'Câu hỏi này chỉ chọn 1 đáp án');
    if (selected.length) {
      const valid = await db.all(
        `SELECT id FROM question_options WHERE question_id = $1 AND id = ANY($2::int[])`, qid, selected,
      );
      if (valid.length !== selected.length) throw httpError(400, 'Phương án không hợp lệ');
    }
  }
  const text = text_answer === undefined ? null : String(text_answer).slice(0, 1000);
  const flag = is_flagged === undefined ? null : !!is_flagged;

  const updated = await db.get(
    `UPDATE attempt_answers aa
        SET selected_option_ids = COALESCE($3::int[], aa.selected_option_ids),
            text_answer         = COALESCE($4, aa.text_answer),
            is_flagged          = COALESCE($5, aa.is_flagged),
            updated_at          = now()
       FROM exam_attempts ea
      WHERE aa.attempt_id = ea.id AND ea.id = $1 AND aa.question_id = $2
        AND ea.status = 'in_progress' AND ea.deadline_at + interval '15 seconds' > now()
      RETURNING aa.id`,
    att.id, qid, selected, text, flag,
  );
  if (!updated) throw httpError(409, 'Bài thi đã kết thúc, không thể lưu đáp án');
  res.json({ ok: true });
});

r.post('/attempts/:id/violations', async (req, res) => {
  const att = await loadOwned(req.params.id, req.user.id);
  const row = await db.get(
    `UPDATE exam_attempts SET violations = violations + 1
      WHERE id = $1 AND status = 'in_progress' RETURNING violations`,
    att.id,
  );
  res.json({ violations: row?.violations ?? att.violations });
});

r.post('/attempts/:id/submit', async (req, res) => {
  const att = await loadOwned(req.params.id, req.user.id);
  const done = await gradeAttempt(att.id, 'submitted');
  res.json({ id: done.id, status: done.status, score: done.score, passed: done.passed });
});

// Xem lại bài (đáp án đúng chỉ hiện nếu chính sách bài thi cho phép)
r.get('/attempts/:id/review', async (req, res) => {
  const att = await expireIfNeeded(await loadOwned(req.params.id, req.user.id));
  if (att.status === 'in_progress') throw httpError(409, 'Bài thi chưa nộp');

  const exam = await db.get(`SELECT * FROM exams WHERE id = $1`, att.exam_id);
  const showAnswers =
    exam.show_review === 'after_submit' || (exam.show_review === 'after_close' && examWindow(exam) === 'closed');

  const base = {
    id: att.id,
    attempt_no: att.attempt_no,
    status: att.status,
    started_at: att.started_at,
    submitted_at: att.submitted_at,
    score: att.score,
    passed: att.passed,
    violations: att.violations,
    exam: {
      id: exam.id, title: exam.title, kind: exam.kind, course_id: exam.course_id,
      pass_score: exam.pass_score, max_score: exam.max_score, show_review: exam.show_review,
    },
    show_answers: showAnswers,
  };

  const rows = await db.all(
    `SELECT q.id, q.type, q.content, q.points, q.explanation,
            aa.selected_option_ids, aa.text_answer, aa.is_correct, aa.points_awarded
       FROM attempt_answers aa JOIN questions q ON q.id = aa.question_id
      WHERE aa.attempt_id = $1 ORDER BY aa.position`,
    att.id,
  );
  base.correct_count = rows.filter((x) => x.is_correct).length;
  base.answered_count = rows.filter((x) => (x.selected_option_ids?.length || 0) > 0 || !!(x.text_answer || '').trim()).length;
  base.question_count = rows.length;
  if (!showAnswers) return res.json({ ...base, questions: [] });

  const options = await db.all(
    `SELECT id, question_id, content, is_correct FROM question_options
      WHERE question_id = ANY($1::int[]) ORDER BY position, id`,
    rows.map((x) => x.id),
  );
  res.json({
    ...base,
    questions: rows.map((x) => {
      const opts = options.filter((o) => o.question_id === x.id);
      return {
        ...x,
        options: x.type === 'short_text' ? [] : opts.map(({ id, content, is_correct }) => ({ id, content, is_correct })),
        accepted_answers: x.type === 'short_text' ? opts.filter((o) => o.is_correct).map((o) => o.content) : undefined,
      };
    }),
  });
});

export default r;
