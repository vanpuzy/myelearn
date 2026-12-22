import { Router } from 'express';
import { db, tx } from '../db/index.js';
import { httpError } from '../middleware/auth.js';
import { ensureEnrollment } from '../services/progress.js';
import { cached } from '../utils/cache.js';

const r = Router();

r.get('/categories', async (req, res) => {
  const rows = await cached('categories', 300, () =>
    db.all(`SELECT id, name, slug FROM categories ORDER BY name`));
  res.json(rows);
});

const SORTS = {
  newest: 'c.created_at DESC',
  popular: 'c.learner_count DESC, c.id',
  rating: 'c.rating_avg DESC, c.rating_count DESC, c.id',
  title: 'c.title ASC',
};

r.get('/courses', async (req, res) => {
  const { q, category, type, status, sort = 'newest' } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const pageSize = Math.min(48, Math.max(1, parseInt(req.query.pageSize, 10) || 12));

  const params = [req.user.id];
  const where = [`c.status = 'published'`];
  const p = (v) => { params.push(v); return `$${params.length}`; };

  if (q) where.push(`(c.title ILIKE ${p('%' + q + '%')} OR c.code ILIKE ${p('%' + q + '%')})`);
  if (category) where.push(`cat.slug = ${p(category)}`);
  if (type === 'required') where.push('c.is_required');
  if (type === 'optional') where.push('NOT c.is_required');
  if (status === 'enrolled') where.push(`me.status = 'in_progress'`);
  if (status === 'completed') where.push(`me.status = 'completed'`);
  if (status === 'not_enrolled') where.push('me.id IS NULL');

  const rows = await db.all(
    `SELECT c.id, c.code, c.slug, c.title, c.summary, c.thumbnail_url, c.theme_color, c.level,
            c.duration_minutes, c.is_required, c.rating_avg, c.rating_count, c.learner_count,
            cat.name AS category_name, cat.slug AS category_slug,
            me.status AS my_status, me.progress_percent AS my_progress,
            COUNT(*) OVER () AS total_count
       FROM courses c
       LEFT JOIN categories cat ON cat.id = c.category_id
       LEFT JOIN enrollments me ON me.course_id = c.id AND me.user_id = $1
      WHERE ${where.join(' AND ')}
      ORDER BY ${SORTS[sort] || SORTS.newest}
      LIMIT ${p(pageSize)} OFFSET ${p((page - 1) * pageSize)}`,
    ...params,
  );
  const total = rows[0]?.total_count || 0;
  rows.forEach((x) => delete x.total_count);
  res.json({ items: rows, total, page, pageSize, totalPages: Math.ceil(total / pageSize) });
});

async function findCourse(idOrSlug) {
  const isId = /^\d+$/.test(String(idOrSlug));
  const c = await db.get(
    `SELECT c.*, cat.name AS category_name, cat.slug AS category_slug
       FROM courses c LEFT JOIN categories cat ON cat.id = c.category_id
      WHERE ${isId ? 'c.id = $1' : 'c.slug = $1'} AND c.status = 'published'`,
    isId ? Number(idOrSlug) : idOrSlug,
  );
  if (!c) throw httpError(404, 'Không tìm thấy khoá học');
  return c;
}

r.get('/courses/:id', async (req, res) => {
  const c = await findCourse(req.params.id);
  const uid = req.user.id;

  const [sections, lessons, enrollment, myReview, reviews] = await Promise.all([
    db.all(`SELECT id, title, position FROM course_sections WHERE course_id = $1 ORDER BY position, id`, c.id),
    db.all(
      `SELECT l.id, l.section_id, l.title, l.type, l.duration_minutes, l.exam_id, l.position,
              lp.status AS my_status
         FROM lessons l
         JOIN course_sections s ON s.id = l.section_id
         LEFT JOIN lesson_progress lp ON lp.lesson_id = l.id AND lp.user_id = $2
        WHERE s.course_id = $1
        ORDER BY s.position, l.position, l.id`,
      c.id, uid,
    ),
    db.get(`SELECT * FROM enrollments WHERE user_id = $1 AND course_id = $2`, uid, c.id),
    db.get(`SELECT rating, comment FROM course_reviews WHERE user_id = $1 AND course_id = $2`, uid, c.id),
    db.all(
      `SELECT r.id, r.rating, r.comment, r.created_at, u.full_name, u.avatar_url
         FROM course_reviews r JOIN users u ON u.id = r.user_id
        WHERE r.course_id = $1 ORDER BY r.created_at DESC LIMIT 20`,
      c.id,
    ),
  ]);

  res.json({
    ...c,
    sections: sections.map((s) => ({ ...s, lessons: lessons.filter((l) => l.section_id === s.id) })),
    lesson_count: lessons.length,
    enrollment: enrollment || null,
    my_review: myReview || null,
    reviews,
  });
});

r.post('/courses/:id/enroll', async (req, res) => {
  const c = await findCourse(req.params.id);
  await ensureEnrollment(db, req.user.id, c.id);
  const enrollment = await db.get(`SELECT * FROM enrollments WHERE user_id = $1 AND course_id = $2`, req.user.id, c.id);
  res.json({ enrollment });
});

r.post('/courses/:id/reviews', async (req, res) => {
  const c = await findCourse(req.params.id);
  const rating = parseInt(req.body?.rating, 10);
  const comment = String(req.body?.comment || '').trim().slice(0, 2000) || null;
  if (!(rating >= 1 && rating <= 5)) throw httpError(400, 'Vui lòng chọn số sao từ 1 đến 5');

  const enrolled = await db.get(`SELECT 1 FROM enrollments WHERE user_id = $1 AND course_id = $2`, req.user.id, c.id);
  if (!enrolled) throw httpError(403, 'Bạn cần tham gia khoá học trước khi đánh giá');

  await tx(async (q) => {
    await q.run(
      `INSERT INTO course_reviews (user_id, course_id, rating, comment) VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, course_id) DO UPDATE SET rating = EXCLUDED.rating, comment = EXCLUDED.comment, created_at = now()`,
      req.user.id, c.id, rating, comment,
    );
    // cập nhật số liệu phi chuẩn hoá trên bảng courses
    await q.run(
      `UPDATE courses SET
          rating_avg   = (SELECT ROUND(AVG(rating)::numeric, 1) FROM course_reviews WHERE course_id = $1),
          rating_count = (SELECT COUNT(*) FROM course_reviews WHERE course_id = $1)
        WHERE id = $1`,
      c.id,
    );
  });
  res.json({ ok: true });
});

export default r;
