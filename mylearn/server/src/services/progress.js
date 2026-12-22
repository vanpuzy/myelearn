import crypto from 'node:crypto';

export async function notify(q, userId, title, body, link) {
  await q.run(`INSERT INTO notifications (user_id, title, body, link) VALUES ($1, $2, $3, $4)`, userId, title, body, link);
}

export async function ensureEnrollment(q, userId, courseId) {
  const ins = await q.run(
    `INSERT INTO enrollments (user_id, course_id) VALUES ($1, $2) ON CONFLICT (user_id, course_id) DO NOTHING`,
    userId, courseId,
  );
  if (ins.rowCount) {
    await q.run(`UPDATE courses SET learner_count = learner_count + 1 WHERE id = $1`, courseId);
  }
}

/** Tính lại % hoàn thành khoá học; cấp chứng chỉ khi đạt 100%. */
export async function recomputeProgress(q, userId, courseId) {
  const { total, done } = await q.get(
    `SELECT COUNT(l.id) AS total,
            COUNT(lp.lesson_id) FILTER (WHERE lp.status = 'completed') AS done
       FROM lessons l
       JOIN course_sections s ON s.id = l.section_id
       LEFT JOIN lesson_progress lp ON lp.lesson_id = l.id AND lp.user_id = $2
      WHERE s.course_id = $1`,
    courseId, userId,
  );
  const pct = total ? Math.round((done * 100) / total) : 0;
  const completed = pct === 100;

  const before = await q.get(`SELECT status FROM enrollments WHERE user_id = $1 AND course_id = $2`, userId, courseId);
  await q.run(
    `UPDATE enrollments
        SET progress_percent = $3,
            status = $4::progress_status,
            completed_at = CASE WHEN $5::boolean THEN COALESCE(completed_at, now()) ELSE NULL END
      WHERE user_id = $1 AND course_id = $2`,
    userId, courseId, pct, completed ? 'completed' : 'in_progress', completed,
  );

  if (completed && before?.status !== 'completed') {
    const code = 'ML-' + new Date().getFullYear() + '-' + crypto.randomBytes(4).toString('hex').toUpperCase();
    const ins = await q.run(
      `INSERT INTO certificates (user_id, course_id, code) VALUES ($1, $2, $3)
       ON CONFLICT (user_id, course_id) DO NOTHING`,
      userId, courseId, code,
    );
    if (ins.rowCount) {
      const c = await q.get(`SELECT title FROM courses WHERE id = $1`, courseId);
      await notify(q, userId, 'Bạn đã nhận chứng chỉ mới', `Chúc mừng bạn hoàn thành khoá "${c.title}"`, '/profile?tab=certificates');
    }
  }
  return pct;
}

export async function completeLesson(q, userId, lessonId, seconds = 0) {
  const lesson = await q.get(
    `SELECT l.id, s.course_id FROM lessons l JOIN course_sections s ON s.id = l.section_id WHERE l.id = $1`,
    lessonId,
  );
  if (!lesson) return null;
  await ensureEnrollment(q, userId, lesson.course_id);
  await q.run(
    `INSERT INTO lesson_progress (user_id, lesson_id, status, completed_at, time_spent_seconds)
     VALUES ($1, $2, 'completed', now(), $3)
     ON CONFLICT (user_id, lesson_id) DO UPDATE
        SET status = 'completed',
            completed_at = COALESCE(lesson_progress.completed_at, now()),
            time_spent_seconds = lesson_progress.time_spent_seconds + EXCLUDED.time_spent_seconds`,
    userId, lessonId, Math.max(0, Math.min(Number(seconds) || 0, 4 * 3600)),
  );
  return recomputeProgress(q, userId, lesson.course_id);
}
