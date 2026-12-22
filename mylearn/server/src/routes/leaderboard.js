import { Router } from 'express';
import { db } from '../db/index.js';
import { cached } from '../utils/cache.js';

const r = Router();

// Điểm xếp hạng = 100 × số khoá hoàn thành + 10 × tổng điểm cao nhất của mỗi bài thi.
// Truy vấn tổng hợp toàn bộ người dùng -> cache 60 giây.
async function loadRanking() {
  return db.all(
    `WITH best AS (
        SELECT user_id, exam_id, MAX(score) AS s FROM exam_attempts
         WHERE status <> 'in_progress' GROUP BY user_id, exam_id),
      ex AS (SELECT user_id, SUM(s) AS pts, COUNT(*) AS exams FROM best GROUP BY user_id),
      co AS (SELECT user_id, COUNT(*) AS completed FROM enrollments WHERE status = 'completed' GROUP BY user_id),
      scored AS (
        SELECT u.id, u.full_name, u.department, u.avatar_url,
               COALESCE(co.completed, 0) AS completed_courses,
               COALESCE(ex.exams, 0) AS exams_taken,
               (COALESCE(co.completed, 0) * 100 + ROUND(COALESCE(ex.pts, 0) * 10))::int AS points
          FROM users u
          LEFT JOIN ex ON ex.user_id = u.id
          LEFT JOIN co ON co.user_id = u.id
         WHERE u.role = 'student')
     SELECT *, RANK() OVER (ORDER BY points DESC) AS rank FROM scored ORDER BY points DESC, id`,
  );
}

r.get('/leaderboard', async (req, res) => {
  const all = await cached('leaderboard', 60, loadRanking);
  res.json({ top: all.slice(0, 50), me: all.find((x) => x.id === req.user.id) || null, total: all.length });
});

export default r;
