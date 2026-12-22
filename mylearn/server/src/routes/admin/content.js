import { Router } from 'express';
import { db, tx } from '../../db/index.js';
import { httpError } from '../../middleware/auth.js';
import { invalidate } from '../../utils/cache.js';
import { buildUpdate, pick, slugify } from '../../utils/slug.js';

const r = Router();
const int = (v) => parseInt(v, 10) || 0;

/** Sau khi thêm/xoá bài học: cập nhật tổng thời lượng + % tiến độ của học viên đang học */
async function syncCourse(q, courseId) {
  await q.run(
    `UPDATE courses SET updated_at = now(), duration_minutes = COALESCE((
        SELECT SUM(l.duration_minutes) FROM lessons l JOIN course_sections s ON s.id = l.section_id WHERE s.course_id = $1), 0)
      WHERE id = $1`,
    courseId,
  );
  await q.run(
    `UPDATE enrollments e SET progress_percent = COALESCE((
        SELECT ROUND(COUNT(*) * 100.0 / NULLIF((
                 SELECT COUNT(*) FROM lessons l JOIN course_sections s ON s.id = l.section_id WHERE s.course_id = $1), 0))
          FROM lesson_progress lp JOIN lessons l ON l.id = lp.lesson_id JOIN course_sections s ON s.id = l.section_id
         WHERE s.course_id = $1 AND lp.user_id = e.user_id AND lp.status = 'completed'), 0)
      WHERE e.course_id = $1 AND e.status = 'in_progress'`,
    courseId,
  );
}

/** Đổi chỗ với phần tử kề trên/dưới (dir = -1 | 1) trong cùng nhóm cha */
async function move(q, table, parentCol, id, dir) {
  const row = await q.get(`SELECT id, ${parentCol} AS parent, position FROM ${table} WHERE id = $1`, id);
  if (!row) throw httpError(404, 'Không tìm thấy');
  const siblings = await q.all(`SELECT id FROM ${table} WHERE ${parentCol} = $1 ORDER BY position, id`, row.parent);
  const ids = siblings.map((s) => s.id);
  const i = ids.indexOf(row.id);
  const j = i + (dir < 0 ? -1 : 1);
  if (j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  for (const [pos, sid] of ids.entries()) await q.run(`UPDATE ${table} SET position = $2 WHERE id = $1`, sid, pos);
}

// ======================= LĨNH VỰC =======================
r.get('/categories', async (req, res) => {
  res.json(await db.all(
    `SELECT c.*, (SELECT COUNT(*) FROM courses WHERE category_id = c.id) AS course_count FROM categories c ORDER BY name`,
  ));
});

r.post('/categories', async (req, res) => {
  const name = String(req.body?.name || '').trim();
  if (!name) throw httpError(400, 'Nhập tên lĩnh vực');
  const row = await db.get(
    `INSERT INTO categories (name, slug) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING *`, name, slugify(name),
  );
  if (!row) throw httpError(409, 'Lĩnh vực đã tồn tại');
  invalidate('categories');
  res.status(201).json(row);
});

r.put('/categories/:id', async (req, res) => {
  const name = String(req.body?.name || '').trim();
  if (!name) throw httpError(400, 'Nhập tên lĩnh vực');
  const row = await db.get(`UPDATE categories SET name = $2, slug = $3 WHERE id = $1 RETURNING *`, int(req.params.id), name, slugify(name));
  if (!row) throw httpError(404, 'Không tìm thấy');
  invalidate('categories');
  res.json(row);
});

r.delete('/categories/:id', async (req, res) => {
  await db.run(`DELETE FROM categories WHERE id = $1`, int(req.params.id));
  invalidate('categories');
  res.json({ ok: true });
});

// ======================= KHOÁ HỌC =======================
const COURSE_FIELDS = ['code', 'title', 'slug', 'summary', 'description', 'thumbnail_url', 'theme_color',
  'category_id', 'level', 'is_required', 'status'];

function cleanCourse(body, creating) {
  const d = pick(body, COURSE_FIELDS);
  if (creating || d.title !== undefined) {
    d.title = String(d.title || '').trim();
    if (!d.title) throw httpError(400, 'Nhập tên khoá học');
  }
  if (creating || d.code !== undefined) {
    d.code = String(d.code || '').trim().toUpperCase();
    if (!/^[A-Z0-9_-]{2,30}$/.test(d.code)) throw httpError(400, 'Mã khoá học 2–30 ký tự: chữ, số, - hoặc _');
  }
  if (d.slug !== undefined || creating) d.slug = slugify(d.slug || d.title);
  if (d.category_id === '' ) d.category_id = null;
  if (d.is_required !== undefined) d.is_required = !!d.is_required;
  if (d.theme_color && !/^#[0-9a-fA-F]{6}$/.test(d.theme_color)) throw httpError(400, 'Màu không hợp lệ');
  return d;
}

const uniqueError = (e) => {
  if (e.code === '23505') throw httpError(409, 'Mã hoặc đường dẫn (slug) đã tồn tại');
  throw e;
};

r.get('/courses', async (req, res) => {
  const params = [];
  const where = [];
  if (req.query.q) { params.push(`%${req.query.q}%`); where.push(`(c.title ILIKE $${params.length} OR c.code ILIKE $${params.length})`); }
  if (req.query.status) { params.push(req.query.status); where.push(`c.status = $${params.length}`); }
  res.json(await db.all(
    `SELECT c.id, c.code, c.slug, c.title, c.status, c.is_required, c.theme_color, c.learner_count, c.rating_avg,
            c.duration_minutes, c.updated_at, cat.name AS category_name,
            (SELECT COUNT(*) FROM lessons l JOIN course_sections s ON s.id = l.section_id WHERE s.course_id = c.id) AS lesson_count,
            (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id AND e.status = 'completed') AS completed_count
       FROM courses c LEFT JOIN categories cat ON cat.id = c.category_id
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
      ORDER BY c.updated_at DESC`,
    ...params,
  ));
});

r.post('/courses', async (req, res) => {
  const d = cleanCourse(req.body, true);
  d.created_by = req.user.id;
  const keys = Object.keys(d);
  const row = await db.get(
    `INSERT INTO courses (${keys.join(', ')}) VALUES (${keys.map((_, i) => `$${i + 1}`).join(', ')}) RETURNING id`,
    ...keys.map((k) => d[k]),
  ).catch(uniqueError);
  res.status(201).json(row);
});

r.get('/courses/:id', async (req, res) => {
  const id = int(req.params.id);
  const course = await db.get(`SELECT * FROM courses WHERE id = $1`, id);
  if (!course) throw httpError(404, 'Không tìm thấy khoá học');
  const [sections, lessons] = await Promise.all([
    db.all(`SELECT * FROM course_sections WHERE course_id = $1 ORDER BY position, id`, id),
    db.all(
      `SELECT l.*, e.title AS exam_title, (SELECT COUNT(*) FROM questions q WHERE q.exam_id = l.exam_id) AS question_count,
              (SELECT COUNT(*) FROM questions q WHERE q.exam_id = l.review_exam_id) AS review_question_count
         FROM lessons l JOIN course_sections s ON s.id = l.section_id LEFT JOIN exams e ON e.id = l.exam_id
        WHERE s.course_id = $1 ORDER BY l.position, l.id`,
      id,
    ),
  ]);
  res.json({ ...course, sections: sections.map((s) => ({ ...s, lessons: lessons.filter((l) => l.section_id === s.id) })) });
});

r.put('/courses/:id', async (req, res) => {
  const u = buildUpdate('courses', int(req.params.id), cleanCourse(req.body, false), ', updated_at = now()');
  if (!u) throw httpError(400, 'Không có gì để cập nhật');
  const row = await db.get(u.sql, ...u.params).catch(uniqueError);
  if (!row) throw httpError(404, 'Không tìm thấy khoá học');
  res.json(row);
});

r.delete('/courses/:id', async (req, res) => {
  const id = int(req.params.id);
  const c = await db.get(`SELECT learner_count FROM courses WHERE id = $1`, id);
  if (!c) throw httpError(404, 'Không tìm thấy khoá học');
  if (c.learner_count > 0 && req.query.force !== '1') {
    throw httpError(409, `Khoá học đã có ${c.learner_count} học viên. Nên chuyển sang "Lưu trữ" thay vì xoá.`);
  }
  await tx(async (q) => {
    // lessons quiz trỏ tới exam của khoá: xoá lesson trước để không vi phạm CHECK khi exam bị xoá
    await q.run(`DELETE FROM lessons WHERE section_id IN (SELECT id FROM course_sections WHERE course_id = $1)`, id);
    await q.run(`DELETE FROM courses WHERE id = $1`, id);
  });
  res.json({ ok: true });
});

r.get('/courses/:id/learners', async (req, res) => {
  res.json(await db.all(
    `SELECT u.id, u.full_name, u.username, u.department, e.status, e.progress_percent, e.enrolled_at, e.completed_at,
            (SELECT MAX(a.score) FROM exam_attempts a JOIN exams ex ON ex.id = a.exam_id
              WHERE ex.course_id = e.course_id AND a.user_id = u.id AND a.status <> 'in_progress') AS best_score
       FROM enrollments e JOIN users u ON u.id = e.user_id
      WHERE e.course_id = $1 ORDER BY e.enrolled_at DESC LIMIT 1000`,
    int(req.params.id),
  ));
});

// ======================= CHƯƠNG =======================
r.post('/courses/:id/sections', async (req, res) => {
  const title = String(req.body?.title || '').trim();
  if (!title) throw httpError(400, 'Nhập tên chương');
  const id = int(req.params.id);
  const row = await db.get(
    `INSERT INTO course_sections (course_id, title, position)
     VALUES ($1, $2, COALESCE((SELECT MAX(position) + 1 FROM course_sections WHERE course_id = $1), 0)) RETURNING *`,
    id, title,
  );
  res.status(201).json(row);
});

r.put('/sections/:id', async (req, res) => {
  const title = String(req.body?.title || '').trim();
  if (!title) throw httpError(400, 'Nhập tên chương');
  res.json(await db.get(`UPDATE course_sections SET title = $2 WHERE id = $1 RETURNING *`, int(req.params.id), title));
});

r.delete('/sections/:id', async (req, res) => {
  await tx(async (q) => {
    const s = await q.get(`DELETE FROM course_sections WHERE id = $1 RETURNING course_id`, int(req.params.id));
    if (s) await syncCourse(q, s.course_id);
  });
  res.json({ ok: true });
});

r.post('/sections/:id/move', async (req, res) => {
  await tx((q) => move(q, 'course_sections', 'course_id', int(req.params.id), req.body?.dir));
  res.json({ ok: true });
});

// ======================= BÀI HỌC =======================
const LESSON_FIELDS = ['title', 'type', 'content', 'video_url', 'duration_minutes', 'exam_id'];

function cleanLesson(body, creating) {
  const d = pick(body, LESSON_FIELDS);
  if (creating || d.title !== undefined) {
    d.title = String(d.title || '').trim();
    if (!d.title) throw httpError(400, 'Nhập tên bài học');
  }
  if (creating && !['video', 'document', 'quiz'].includes(d.type)) throw httpError(400, 'Loại bài học không hợp lệ');
  if (d.duration_minutes !== undefined) d.duration_minutes = Math.max(0, int(d.duration_minutes));
  if (d.exam_id === '' || d.exam_id === 0) d.exam_id = null;
  return d;
}

// Bài kiểm tra cuối bài (nộp bài, chỉ xem điểm) hoặc bộ câu ôn tập (xem đáp án từng câu) gắn với bài học
async function createLessonExam(q, courseId, title, kind) {
  const ex = kind === 'lesson_review'
    ? await q.get(
      `INSERT INTO exams (course_id, title, kind, duration_minutes, max_attempts, pass_score, show_review, status)
       VALUES ($1, $2, 'lesson_review', 60, 1, 0, 'after_submit', 'published') RETURNING id`,
      courseId, `Ôn tập: ${title}`,
    )
    : await q.get(
      `INSERT INTO exams (course_id, title, kind, duration_minutes, max_attempts, pass_score, show_review, status)
       VALUES ($1, $2, 'course_quiz', 10, 5, 6, 'never', 'published') RETURNING id`,
      courseId, `Kiểm tra: ${title}`,
    );
  return ex.id;
}

// Xoá bài thi gắn với bài học nếu chưa có ai làm; trả về false nếu phải giữ lại
async function dropLessonExam(q, examId) {
  if (!examId) return true;
  const { n } = await q.get(`SELECT COUNT(*) AS n FROM exam_attempts WHERE exam_id = $1`, examId);
  if (n > 0) return false;
  await q.run(`DELETE FROM exams WHERE id = $1`, examId);
  return true;
}

r.post('/sections/:id/lessons', async (req, res) => {
  const sectionId = int(req.params.id);
  const d = cleanLesson(req.body, true);
  const row = await tx(async (q) => {
    const sec = await q.get(`SELECT course_id FROM course_sections WHERE id = $1`, sectionId);
    if (!sec) throw httpError(404, 'Không tìm thấy chương');
    let examId = null;
    if (d.type === 'quiz') {
      // tự tạo bài kiểm tra trống cho khoá học, admin soạn câu hỏi sau
      examId = d.exam_id || (await q.get(
        `INSERT INTO exams (course_id, title, kind, duration_minutes, max_attempts, pass_score, status)
         VALUES ($1, $2, 'course_quiz', $3, 3, 7, 'published') RETURNING id`,
        sec.course_id, d.title, d.duration_minutes || 15,
      )).id;
    } else if (req.body?.with_quiz) {
      examId = await createLessonExam(q, sec.course_id, d.title, 'course_quiz');
    }
    const reviewId = d.type !== 'quiz' && req.body?.with_review
      ? await createLessonExam(q, sec.course_id, d.title, 'lesson_review') : null;
    const lesson = await q.get(
      `INSERT INTO lessons (section_id, title, type, content, video_url, exam_id, review_exam_id, duration_minutes, position)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, COALESCE((SELECT MAX(position) + 1 FROM lessons WHERE section_id = $1), 0))
       RETURNING *`,
      sectionId, d.title, d.type, d.content || null, d.video_url || null, examId, reviewId, d.duration_minutes || 0,
    );
    await syncCourse(q, sec.course_id);
    return lesson;
  });
  res.status(201).json(row);
});

r.put('/lessons/:id', async (req, res) => {
  const d = cleanLesson(req.body, false);
  delete d.type; // không đổi loại bài học sau khi tạo (tránh mất liên kết bài thi)
  delete d.exam_id; // bài kiểm tra cuối bài bật/tắt qua with_quiz
  const id = int(req.params.id);
  const row = await tx(async (q) => {
    const cur = await q.get(
      `SELECT l.*, s.course_id FROM lessons l JOIN course_sections s ON s.id = l.section_id WHERE l.id = $1`, id,
    );
    if (!cur) throw httpError(404, 'Không tìm thấy bài học');
    const title = d.title || cur.title;
    if (cur.type !== 'quiz') {
      const wq = req.body?.with_quiz;
      if (wq === true && !cur.exam_id) d.exam_id = await createLessonExam(q, cur.course_id, title, 'course_quiz');
      if (wq === false && cur.exam_id) {
        await q.run(`UPDATE lessons SET exam_id = NULL WHERE id = $1`, id);
        if (!(await dropLessonExam(q, cur.exam_id))) {
          throw httpError(409, 'Bài kiểm tra đã có học viên làm, không thể bỏ. Bạn có thể sửa câu hỏi thay vì xoá.');
        }
      }
      const wr = req.body?.with_review;
      if (wr === true && !cur.review_exam_id) d.review_exam_id = await createLessonExam(q, cur.course_id, title, 'lesson_review');
      if (wr === false && cur.review_exam_id) {
        await q.run(`UPDATE lessons SET review_exam_id = NULL WHERE id = $1`, id);
        await q.run(`DELETE FROM exams WHERE id = $1`, cur.review_exam_id);
      }
    }
    const u = buildUpdate('lessons', id, d);
    const l = u ? await q.get(u.sql, ...u.params) : await q.get(`SELECT * FROM lessons WHERE id = $1`, id);
    await syncCourse(q, cur.course_id);
    return l;
  });
  res.json(row);
});

r.delete('/lessons/:id', async (req, res) => {
  await tx(async (q) => {
    const l = await q.get(
      `DELETE FROM lessons l USING course_sections s WHERE l.id = $1 AND s.id = l.section_id
       RETURNING s.course_id, l.type, l.exam_id, l.review_exam_id`,
      int(req.params.id),
    );
    if (!l) return;
    if (l.review_exam_id) await q.run(`DELETE FROM exams WHERE id = $1`, l.review_exam_id);
    // bài kiểm tra đã có người làm thì giữ lại để không mất kết quả
    if (l.exam_id) await dropLessonExam(q, l.exam_id);
    await syncCourse(q, l.course_id);
  });
  res.json({ ok: true });
});
r.post('/lessons/:id/move', async (req, res) => {
  await tx((q) => move(q, 'lessons', 'section_id', int(req.params.id), req.body?.dir));
  res.json({ ok: true });
});

export default r;
