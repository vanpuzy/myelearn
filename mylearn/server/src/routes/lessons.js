import { Router } from 'express';
import { db, tx } from '../db/index.js';
import { httpError } from '../middleware/auth.js';
import { completeLesson, ensureEnrollment } from '../services/progress.js';
import { isAnswerCorrect } from '../services/grading.js';

const r = Router();

async function findLesson(id) {
  const l = await db.get(
    `SELECT l.*, s.course_id, s.title AS section_title,
            (SELECT COUNT(*) FROM questions q WHERE q.exam_id = l.review_exam_id) AS review_question_count
       FROM lessons l
       JOIN course_sections s ON s.id = l.section_id
       JOIN courses c ON c.id = s.course_id AND c.status = 'published'
      WHERE l.id = $1`,
    parseInt(id, 10) || 0,
  );
  if (!l) throw httpError(404, 'Không tìm thấy bài học');
  return l;
}

r.get('/lessons/:id', async (req, res) => {
  const l = await findLesson(req.params.id);
  const uid = req.user.id;
  await tx(async (q) => {
    await ensureEnrollment(q, uid, l.course_id);
    await q.run(
      `INSERT INTO lesson_progress (user_id, lesson_id) VALUES ($1, $2) ON CONFLICT (user_id, lesson_id) DO NOTHING`,
      uid, l.id,
    );
    await q.run(`UPDATE enrollments SET last_lesson_id = $3 WHERE user_id = $1 AND course_id = $2`, uid, l.course_id, l.id);
  });
  const progress = await db.get(`SELECT status FROM lesson_progress WHERE user_id = $1 AND lesson_id = $2`, uid, l.id);
  res.json({ ...l, my_status: progress?.status || 'in_progress' });
});

r.post('/lessons/:id/complete', async (req, res) => {
  const l = await findLesson(req.params.id);
  if (l.exam_id) throw httpError(400, 'Bài học được hoàn thành khi bạn làm bài kiểm tra đạt yêu cầu');
  const progress = await tx((q) => completeLesson(q, req.user.id, l.id, req.body?.seconds));
  res.json({ progress_percent: progress });
});

// ---------- ÔN TẬP: lấy câu hỏi (không kèm đáp án) ----------
r.get('/lessons/:id/practice', async (req, res) => {
  const l = await findLesson(req.params.id);
  if (!l.review_exam_id) return res.json({ questions: [] });
  const questions = await db.all(
    `SELECT id, type, content FROM questions WHERE exam_id = $1 ORDER BY position, id`, l.review_exam_id,
  );
  const options = await db.all(
    `SELECT o.id, o.question_id, o.content, o.is_correct FROM question_options o
       JOIN questions q ON q.id = o.question_id WHERE q.exam_id = $1 ORDER BY o.position, o.id`,
    l.review_exam_id,
  );
  res.json({
    questions: questions.map((q) => {
      const opts = options.filter((o) => o.question_id === q.id);
      return {
        ...q,
        correct_count: opts.filter((o) => o.is_correct).length,
        options: q.type === 'short_text' ? [] : opts.map(({ id, content }) => ({ id, content })),
      };
    }),
  });
});

// ---------- ÔN TẬP: chấm 1 câu, trả về đáp án + giải thích ----------
r.post('/lessons/:id/practice/:questionId/check', async (req, res) => {
  const l = await findLesson(req.params.id);
  const question = await db.get(
    `SELECT id, type, explanation FROM questions WHERE id = $1 AND exam_id = $2`,
    parseInt(req.params.questionId, 10) || 0, l.review_exam_id || 0,
  );
  if (!question) throw httpError(404, 'Không tìm thấy câu hỏi');
  const options = await db.all(`SELECT id, content, is_correct FROM question_options WHERE question_id = $1`, question.id);

  const ids = Array.isArray(req.body?.selected_option_ids) ? req.body.selected_option_ids.map(Number).filter(Number.isInteger) : [];
  const answer = { selected_option_ids: ids, text_answer: String(req.body?.text_answer ?? '').slice(0, 1000) };
  const correct = options.filter((o) => o.is_correct);
  res.json({
    is_correct: isAnswerCorrect(question, options, answer),
    correct_option_ids: question.type === 'short_text' ? [] : correct.map((o) => o.id),
    accepted_answers: question.type === 'short_text' ? correct.map((o) => o.content) : undefined,
    explanation: question.explanation,
  });
});

export default r;
