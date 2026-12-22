import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db/index.js';
import { httpError } from '../middleware/auth.js';
import { publicUser } from './auth.js';
import { expireUserAttempts } from '../services/grading.js';

const r = Router();
const TZ = 'Asia/Ho_Chi_Minh';

const COURSE_CARD = `c.id, c.code, c.slug, c.title, c.summary, c.thumbnail_url, c.theme_color, c.duration_minutes,
  c.is_required, c.rating_avg, c.rating_count, c.learner_count, cat.name AS category_name`;

r.get('/me/dashboard', async (req, res) => {
  const uid = req.user.id;
  const [user, inProgress, required, topRated, activeDays, studySeconds, stats, pendingExams] = await Promise.all([
    db.get(`SELECT * FROM users WHERE id = $1`, uid),
    db.all(
      `SELECT ${COURSE_CARD}, e.progress_percent AS my_progress, e.status AS my_status, e.last_lesson_id
         FROM enrollments e JOIN courses c ON c.id = e.course_id LEFT JOIN categories cat ON cat.id = c.category_id
        WHERE e.user_id = $1 AND e.status = 'in_progress'
        ORDER BY e.enrolled_at DESC LIMIT 6`,
      uid,
    ),
    db.all(
      `SELECT ${COURSE_CARD}, e.progress_percent AS my_progress, e.status AS my_status
         FROM courses c LEFT JOIN categories cat ON cat.id = c.category_id
         LEFT JOIN enrollments e ON e.course_id = c.id AND e.user_id = $1
        WHERE c.status = 'published' AND c.is_required AND (e.id IS NULL OR e.status <> 'completed')
        ORDER BY c.id LIMIT 6`,
      uid,
    ),
    db.all(
      `SELECT ${COURSE_CARD}, e.progress_percent AS my_progress, e.status AS my_status
         FROM courses c LEFT JOIN categories cat ON cat.id = c.category_id
         LEFT JOIN enrollments e ON e.course_id = c.id AND e.user_id = $1
        WHERE c.status = 'published'
        ORDER BY c.rating_avg DESC, c.rating_count DESC LIMIT 8`,
      uid,
    ),
    // các ngày trong tuần hiện tại (giờ VN) có hoạt động học / thi. ISODOW: 1 = Thứ 2 ... 7 = CN
    db.all(
      `WITH wk AS (SELECT (date_trunc('week', now() AT TIME ZONE $2)) AT TIME ZONE $2 AS start)
       SELECT DISTINCT EXTRACT(ISODOW FROM ts AT TIME ZONE $2)::int AS d FROM (
         SELECT completed_at AS ts FROM lesson_progress WHERE user_id = $1 AND completed_at IS NOT NULL
         UNION ALL
         SELECT submitted_at FROM exam_attempts WHERE user_id = $1 AND submitted_at IS NOT NULL
       ) x, wk WHERE ts >= wk.start`,
      uid, TZ,
    ),
    db.get(
      `WITH wk AS (SELECT (date_trunc('week', now() AT TIME ZONE $2)) AT TIME ZONE $2 AS start)
       SELECT COALESCE((SELECT SUM(GREATEST(lp.time_spent_seconds, l.duration_minutes * 60))
                          FROM lesson_progress lp JOIN lessons l ON l.id = lp.lesson_id, wk
                         WHERE lp.user_id = $1 AND lp.completed_at >= wk.start), 0)
            + COALESCE((SELECT SUM(EXTRACT(EPOCH FROM (submitted_at - started_at)))
                          FROM exam_attempts, wk
                         WHERE user_id = $1 AND submitted_at >= wk.start), 0) AS seconds`,
      uid, TZ,
    ),
    db.get(
      `SELECT
         (SELECT COUNT(*) FROM enrollments WHERE user_id = $1 AND status = 'in_progress') AS in_progress,
         (SELECT COUNT(*) FROM enrollments WHERE user_id = $1 AND status = 'completed')   AS completed,
         (SELECT COUNT(*) FROM certificates WHERE user_id = $1)                            AS certificates`,
      uid,
    ),
    db.get(
      `SELECT COUNT(*) AS n FROM exams e
        WHERE e.kind = 'required' AND e.status = 'published'
          AND (e.open_at IS NULL OR e.open_at <= now()) AND (e.close_at IS NULL OR e.close_at > now())
          AND NOT EXISTS (SELECT 1 FROM exam_attempts a WHERE a.exam_id = e.id AND a.user_id = $1 AND a.status <> 'in_progress')`,
      uid,
    ),
  ]);

  res.json({
    user: publicUser(user),
    in_progress: inProgress,
    required_courses: required,
    top_rated: topRated,
    weekly: {
      target_days: user.weekly_target_days,
      active_days: activeDays.map((x) => x.d),
      study_minutes: Math.round((studySeconds?.seconds || 0) / 60),
    },
    stats: { ...stats, pending_required_exams: pendingExams.n },
  });
});

r.get('/me/history', async (req, res) => {
  const uid = req.user.id;
  await expireUserAttempts(uid);
  const [courses, attempts] = await Promise.all([
    db.all(
      `SELECT ${COURSE_CARD}, e.status AS my_status, e.progress_percent AS my_progress, e.enrolled_at, e.completed_at
         FROM enrollments e JOIN courses c ON c.id = e.course_id LEFT JOIN categories cat ON cat.id = c.category_id
        WHERE e.user_id = $1 ORDER BY e.enrolled_at DESC`,
      uid,
    ),
    db.all(
      `SELECT a.id, a.exam_id, a.attempt_no, a.status, a.started_at, a.submitted_at, a.score, a.passed, a.violations,
              ex.title AS exam_title, ex.kind AS exam_kind, ex.max_score, ex.pass_score
         FROM exam_attempts a JOIN exams ex ON ex.id = a.exam_id
        WHERE a.user_id = $1 ORDER BY a.started_at DESC LIMIT 200`,
      uid,
    ),
  ]);
  res.json({ courses, attempts });
});

r.get('/me/certificates', async (req, res) => {
  const rows = await db.all(
    `SELECT ce.id, ce.code, ce.issued_at, c.id AS course_id, c.title AS course_title, c.theme_color, c.duration_minutes
       FROM certificates ce JOIN courses c ON c.id = ce.course_id
      WHERE ce.user_id = $1 ORDER BY ce.issued_at DESC`,
    req.user.id,
  );
  res.json(rows);
});

r.put('/me/profile', async (req, res) => {
  const { full_name, email, department, weekly_target_days, avatar_url } = req.body || {};
  if (full_name !== undefined && !String(full_name).trim()) throw httpError(400, 'Họ tên không được để trống');
  if (email !== undefined && !/^\S+@\S+\.\S+$/.test(email)) throw httpError(400, 'Email không hợp lệ');
  const days = weekly_target_days === undefined ? null : parseInt(weekly_target_days, 10);
  if (days !== null && !(days >= 1 && days <= 7)) throw httpError(400, 'Mục tiêu từ 1 đến 7 ngày');
  if (email) {
    const dup = await db.get(`SELECT 1 FROM users WHERE lower(email) = lower($1) AND id <> $2`, email, req.user.id);
    if (dup) throw httpError(409, 'Email đã được sử dụng');
  }
  const u = await db.get(
    `UPDATE users SET
        full_name = COALESCE($2, full_name),
        email = COALESCE(lower($3), email),
        department = COALESCE($4, department),
        weekly_target_days = COALESCE($5, weekly_target_days),
        avatar_url = COALESCE($6, avatar_url)
      WHERE id = $1 RETURNING *`,
    req.user.id, full_name?.trim() ?? null, email ?? null, department ?? null, days, avatar_url ?? null,
  );
  res.json({ user: publicUser(u) });
});

r.put('/me/password', async (req, res) => {
  const { current_password, new_password } = req.body || {};
  if (!new_password || String(new_password).length < 6) throw httpError(400, 'Mật khẩu mới tối thiểu 6 ký tự');
  const u = await db.get(`SELECT password_hash FROM users WHERE id = $1`, req.user.id);
  if (!(await bcrypt.compare(String(current_password || ''), u.password_hash))) {
    throw httpError(400, 'Mật khẩu hiện tại không đúng');
  }
  await db.run(`UPDATE users SET password_hash = $2 WHERE id = $1`, req.user.id, await bcrypt.hash(new_password, 10));
  res.json({ ok: true });
});

r.get('/me/notifications', async (req, res) => {
  const [items, unread] = await Promise.all([
    db.all(
      `SELECT id, title, body, link, is_read, created_at FROM notifications
        WHERE user_id = $1 ORDER BY created_at DESC LIMIT 20`,
      req.user.id,
    ),
    db.get(`SELECT COUNT(*) AS n FROM notifications WHERE user_id = $1 AND NOT is_read`, req.user.id),
  ]);
  res.json({ items, unread: unread.n });
});

r.post('/me/notifications/read-all', async (req, res) => {
  await db.run(`UPDATE notifications SET is_read = true WHERE user_id = $1 AND NOT is_read`, req.user.id);
  res.json({ ok: true });
});

export default r;
