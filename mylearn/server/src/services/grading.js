import { db, tx } from '../db/index.js';
import { completeLesson, notify } from './progress.js';

const GRACE_MS = 15_000; // bù độ trễ mạng khi nộp sát giờ

const normText = (s) => String(s ?? '').normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' ');

export function isAnswerCorrect(question, options, answer) {
  if (!answer) return false;
  const correct = options.filter((o) => o.is_correct);
  if (question.type === 'short_text') {
    return !!normText(answer.text_answer) && correct.some((o) => normText(o.content) === normText(answer.text_answer));
  }
  const selected = answer.selected_option_ids || [];
  return selected.length === correct.length && correct.every((o) => selected.includes(o.id));
}

/** Chấm điểm lượt thi (chỉ khi còn in_progress). Trả về attempt sau khi chấm. */
export async function gradeAttempt(attemptId, finalStatus = 'submitted') {
  return tx(async (q) => {
    // khoá dòng để 2 request nộp bài cùng lúc không chấm 2 lần
    const att = await q.get(`SELECT * FROM exam_attempts WHERE id = $1 FOR UPDATE`, attemptId);
    if (!att || att.status !== 'in_progress') return att;

    const exam = await q.get(`SELECT * FROM exams WHERE id = $1`, att.exam_id);
    const questions = await q.all(`SELECT * FROM questions WHERE exam_id = $1`, exam.id);
    const options = await q.all(
      `SELECT o.* FROM question_options o JOIN questions qu ON qu.id = o.question_id WHERE qu.exam_id = $1`,
      exam.id,
    );
    const answers = await q.all(`SELECT * FROM attempt_answers WHERE attempt_id = $1`, attemptId);
    const byQ = new Map(answers.map((a) => [a.question_id, a]));

    let total = 0;
    let earned = 0;
    for (const qu of questions) {
      total += qu.points;
      const a = byQ.get(qu.id);
      const ok = isAnswerCorrect(qu, options.filter((o) => o.question_id === qu.id), a);
      if (ok) earned += qu.points;
      if (a) {
        await q.run(`UPDATE attempt_answers SET is_correct = $2, points_awarded = $3 WHERE id = $1`, a.id, ok, ok ? qu.points : 0);
      }
    }
    const score = total ? Math.round((earned / total) * exam.max_score * 100) / 100 : 0;
    const passed = score >= exam.pass_score;

    const updated = await q.get(
      `UPDATE exam_attempts SET status = $2, submitted_at = now(), score = $3, passed = $4 WHERE id = $1 RETURNING *`,
      attemptId, finalStatus, score, passed,
    );

    // Đạt bài kiểm tra trong khoá -> đánh dấu hoàn thành bài học quiz tương ứng
    if (passed) {
      const lessons = await q.all(`SELECT id FROM lessons WHERE exam_id = $1`, exam.id);
      for (const l of lessons) await completeLesson(q, att.user_id, l.id);
    }
    await notify(
      q, att.user_id,
      `Kết quả: ${exam.title}`,
      `Bạn đạt ${score}/${exam.max_score} điểm – ${passed ? 'Đạt' : 'Chưa đạt'}`,
      `/attempts/${attemptId}/review`,
    );
    return updated;
  });
}

/** Lượt thi quá hạn mà chưa nộp -> tự động chấm với các câu đã lưu. */
export async function expireIfNeeded(att) {
  if (att && att.status === 'in_progress' && Date.now() > new Date(att.deadline_at).getTime() + GRACE_MS) {
    return gradeAttempt(att.id, 'expired');
  }
  return att;
}

export async function expireUserAttempts(userId) {
  const open = await db.all(
    `SELECT * FROM exam_attempts WHERE user_id = $1 AND status = 'in_progress' AND deadline_at < now() - interval '15 seconds'`,
    userId,
  );
  for (const a of open) await gradeAttempt(a.id, 'expired');
}

/** Điểm tổng kết theo cách tính điểm của bài thi. */
export function finalScore(exam, attempts) {
  const done = attempts.filter((a) => a.status !== 'in_progress' && a.score !== null);
  if (!done.length) return null;
  if (exam.grading_method === 'latest') return done[done.length - 1].score;
  if (exam.grading_method === 'average') {
    return Math.round((done.reduce((s, a) => s + a.score, 0) / done.length) * 100) / 100;
  }
  return Math.max(...done.map((a) => a.score));
}

export function examWindow(exam, now = Date.now()) {
  if (exam.open_at && now < new Date(exam.open_at).getTime()) return 'upcoming';
  if (exam.close_at && now > new Date(exam.close_at).getTime()) return 'closed';
  return 'open';
}
