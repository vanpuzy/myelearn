import { Router } from 'express';
import { db } from '../../db/index.js';

const r = Router();

r.get('/stats', async (req, res) => {
  const [totals, perDay, recent, topCourses] = await Promise.all([
    db.get(`
      SELECT
        (SELECT COUNT(*) FROM users WHERE role = 'student')                                        AS students,
        (SELECT COUNT(*) FROM courses WHERE status = 'published')                                  AS courses,
        (SELECT COUNT(*) FROM exams WHERE status = 'published')                                    AS exams,
        (SELECT COUNT(*) FROM enrollments)                                                         AS enrollments,
        (SELECT COUNT(*) FROM certificates)                                                        AS certificates,
        (SELECT COUNT(*) FROM exam_attempts WHERE started_at >= now() - interval '7 days')         AS attempts_7d,
        (SELECT COUNT(*) FROM exam_attempts WHERE status = 'in_progress')                          AS attempts_live,
        (SELECT COUNT(DISTINCT user_id) FROM (
            SELECT user_id FROM lesson_progress WHERE started_at >= now() - interval '7 days'
            UNION ALL SELECT user_id FROM exam_attempts WHERE started_at >= now() - interval '7 days') x) AS active_7d,
        (SELECT ROUND(100.0 * AVG(CASE WHEN passed THEN 1 ELSE 0 END), 1) FROM exam_attempts
          WHERE status <> 'in_progress' AND submitted_at >= now() - interval '30 days')            AS pass_rate_30d`),
    db.all(`
      SELECT to_char(d, 'YYYY-MM-DD') AS day, COUNT(a.id) AS attempts
        FROM generate_series((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date - 13,
                             (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date, interval '1 day') d
        LEFT JOIN exam_attempts a ON (a.started_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = d::date
       GROUP BY d ORDER BY d`),
    db.all(`
      SELECT a.id, a.status, a.score, a.passed, a.started_at, a.submitted_at,
             u.full_name, u.department, e.title AS exam_title, e.max_score
        FROM exam_attempts a JOIN users u ON u.id = a.user_id JOIN exams e ON e.id = a.exam_id
       ORDER BY a.started_at DESC LIMIT 10`),
    db.all(`
      SELECT id, title, code, learner_count, rating_avg,
             (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id AND e.status = 'completed') AS completed
        FROM courses c WHERE status = 'published' ORDER BY learner_count DESC LIMIT 5`),
  ]);
  res.json({ totals, per_day: perDay, recent_attempts: recent, top_courses: topCourses });
});

export default r;
