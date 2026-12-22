// Tạo dữ liệu mẫu. Chạy: npm run db:seed   (CẢNH BÁO: --reset xoá toàn bộ dữ liệu)
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { pool, tx, waitForDb } from '../db/index.js';
import { migrate } from '../migrate.js';
import { categories, courses, standaloneExams, demoReviews } from './data.js';
import { lessonQuizzes } from './lessonQuizzes.js';

if (process.env.NODE_ENV === 'production' && !process.argv.includes('--force')) {
  console.error('Không chạy seed trên production (thêm --force nếu thật sự muốn).');
  process.exit(1);
}

await waitForDb();
if (process.argv.includes('--reset')) {
  await pool.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  console.log('[seed] Đã xoá dữ liệu cũ');
}
await migrate();

const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);
const daysAgo = (n) => new Date(Date.now() - n * 86400000 - rand(0, 36000) * 1000);

async function insertExam(q, courseId, kind, ex) {
  const exam = await q.get(
    `INSERT INTO exams (course_id, title, kind, tag, description, open_at, close_at, duration_minutes,
                        max_attempts, pass_score, max_score, shuffle_questions, show_review)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,10,$11,$12) RETURNING id`,
    courseId, ex.title, kind, ex.tag || null, ex.description || null, ex.open_at || null, ex.close_at || null,
    ex.duration, ex.max_attempts, ex.pass, !!ex.shuffle, ex.show_review || 'after_submit',
  );
  for (const [i, qu] of ex.questions.entries()) {
    const type = { single: 'single', multiple: 'multiple', tf: 'true_false', text: 'short_text' }[qu.t];
    const { id } = await q.get(
      `INSERT INTO questions (exam_id, type, content, explanation, position) VALUES ($1,$2,$3,$4,$5) RETURNING id`,
      exam.id, type, qu.q, qu.e || null, i,
    );
    let opts;
    if (qu.t === 'tf') opts = [{ c: 'Đúng', ok: qu.a === true }, { c: 'Sai', ok: qu.a === false }];
    else if (qu.t === 'text') opts = qu.a.map((c) => ({ c, ok: true }));
    else opts = qu.o.map((c) => ({ c: c.replace(/^\*/, ''), ok: c.startsWith('*') }));
    for (const [j, o] of opts.entries()) {
      await q.run(
        `INSERT INTO question_options (question_id, content, is_correct, position) VALUES ($1,$2,$3,$4)`,
        id, o.c, o.ok, j,
      );
    }
  }
  return exam.id;
}

const FIRST = ['An', 'Bình', 'Chi', 'Dũng', 'Giang', 'Hà', 'Hải', 'Hiếu', 'Hoa', 'Huy', 'Khánh', 'Lan', 'Linh', 'Long', 'Mai', 'Minh', 'Nam', 'Ngọc', 'Phúc', 'Quân', 'Sơn', 'Thảo', 'Trang', 'Tuấn'];
const LAST = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Vũ', 'Đặng', 'Bùi', 'Đỗ', 'Ngô'];
const MID = ['Văn', 'Thị', 'Minh', 'Thanh', 'Quốc', 'Ngọc', 'Đức', 'Thu'];
const DEPTS = ['Phòng Kinh doanh', 'Phòng Kỹ thuật', 'Phòng Nhân sự', 'Phòng Tài chính', 'Phòng Marketing', 'Phòng CSKH'];

await tx(async (q) => {
  // ---------- users ----------
  const adminHash = await bcrypt.hash('Admin@123', 10);
  const userHash = await bcrypt.hash('Hocvien@123', 10);
  const admin = await q.get(
    `INSERT INTO users (username, email, password_hash, full_name, role, department)
     VALUES ('admin', 'admin@mylearn.local', $1, 'Quản trị viên', 'admin', 'Ban Đào tạo') RETURNING id`,
    adminHash,
  );
  const me = await q.get(
    `INSERT INTO users (username, email, password_hash, full_name, department)
     VALUES ('hocvien', 'hocvien@mylearn.local', $1, 'Nguyễn Văn An', 'Phòng Kỹ thuật') RETURNING id`,
    userHash,
  );
  const others = [];
  for (let i = 0; i < 30; i++) {
    const name = `${pick(LAST)} ${pick(MID)} ${FIRST[i % FIRST.length]}`;
    const u = await q.get(
      `INSERT INTO users (username, email, password_hash, full_name, department, created_at)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      `user${i + 1}`, `user${i + 1}@mylearn.local`, userHash, name, pick(DEPTS), daysAgo(rand(30, 300)),
    );
    others.push(u.id);
  }

  // ---------- categories ----------
  const catId = {};
  for (const c of categories) {
    const r = await q.get(`INSERT INTO categories (name, slug) VALUES ($1, $2) RETURNING id`, c.name, c.slug);
    catId[c.slug] = r.id;
  }

  // ---------- courses ----------
  const courseRows = [];
  for (const [ci, c] of courses.entries()) {
    const duration = c.sections.flatMap((s) => s.lessons).reduce((s, l) => s + l.dur, 0);
    const course = await q.get(
      `INSERT INTO courses (code, slug, title, summary, description, theme_color, category_id, duration_minutes,
                            is_required, created_by, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`,
      c.code, c.slug, c.title, c.summary, c.description, c.color, catId[c.category], duration,
      c.required, admin.id, daysAgo(60 - ci * 5),
    );
    const examId = c.exam ? await insertExam(q, course.id, 'course_quiz', c.exam) : null;
    const lessonIds = [];
    for (const [si, s] of c.sections.entries()) {
      const sec = await q.get(
        `INSERT INTO course_sections (course_id, title, position) VALUES ($1,$2,$3) RETURNING id`,
        course.id, s.title, si,
      );
      for (const [li, l] of s.lessons.entries()) {
        // Bài tài liệu/video: bộ câu ÔN TẬP (xem đáp án từng câu) + BÀI KIỂM TRA cuối bài (nộp bài, chỉ xem điểm)
        const lq = l.t !== 'quiz' ? lessonQuizzes[l.title] : null;
        const reviewId = lq?.review
          ? await insertExam(q, course.id, 'lesson_review', {
            title: `Ôn tập: ${l.title}`, duration: 60, max_attempts: 1, pass: 0, questions: lq.review,
          })
          : null;
        const testId = l.t === 'quiz' ? examId : lq?.test
          ? await insertExam(q, course.id, 'course_quiz', {
            title: `Kiểm tra: ${l.title}`, duration: 10, max_attempts: 5, pass: 6, show_review: 'never', questions: lq.test,
          })
          : null;
        const row = await q.get(
          `INSERT INTO lessons (section_id, title, type, content, video_url, exam_id, review_exam_id, duration_minutes, position)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
          sec.id, l.title, l.t, l.content || null, l.video || null, testId, reviewId, l.dur, li,
        );
        lessonIds.push({ id: row.id, type: l.t });
      }
    }
    courseRows.push({ id: course.id, examId, lessonIds, code: c.code });
  }

  // ---------- exams độc lập ----------
  const standaloneIds = [];
  for (const ex of standaloneExams) standaloneIds.push(await insertExam(q, null, ex.kind, ex));

  // ---------- hoạt động giả lập của người dùng khác (để có bảng xếp hạng, đánh giá...) ----------
  const fakeAttempt = async (userId, examId, n, passScore) => {
    for (let k = 1; k <= n; k++) {
      const start = daysAgo(rand(1, 40));
      const score = Math.round((rand(40, 100) / 10) * 2) / 2;
      await q.run(
        `INSERT INTO exam_attempts (exam_id, user_id, attempt_no, status, started_at, deadline_at, submitted_at, score, passed)
         VALUES ($1,$2,$3,'submitted',$4,$5,$6,$7,$8)`,
        examId, userId, k, start, new Date(start.getTime() + 20 * 60000),
        new Date(start.getTime() + rand(5, 18) * 60000), score, score >= passScore,
      );
    }
  };

  for (const uid of others) {
    for (const c of shuffle(courseRows).slice(0, rand(2, 6))) {
      const completeAll = Math.random() < 0.45;
      const doneCount = completeAll ? c.lessonIds.length : rand(0, c.lessonIds.length - 1);
      const enrolledAt = daysAgo(rand(10, 90));
      await q.run(
        `INSERT INTO enrollments (user_id, course_id, status, progress_percent, enrolled_at, completed_at)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        uid, c.id, completeAll ? 'completed' : 'in_progress',
        Math.round((doneCount * 100) / c.lessonIds.length), enrolledAt, completeAll ? daysAgo(rand(0, 9)) : null,
      );
      for (const l of c.lessonIds.slice(0, doneCount)) {
        await q.run(
          `INSERT INTO lesson_progress (user_id, lesson_id, status, completed_at, time_spent_seconds)
           VALUES ($1,$2,'completed',$3,$4)`,
          uid, l.id, daysAgo(rand(0, 20)), rand(200, 900),
        );
      }
      if (completeAll) {
        if (c.examId) await fakeAttempt(uid, c.examId, 1, 0); // điểm giả, coi như đạt
        await q.run(
          `INSERT INTO certificates (user_id, course_id, code, issued_at) VALUES ($1,$2,$3,$4)`,
          uid, c.id, 'ML-2026-' + crypto.randomBytes(4).toString('hex').toUpperCase(), daysAgo(rand(0, 9)),
        );
      }
      if (Math.random() < 0.7) {
        await q.run(
          `INSERT INTO course_reviews (user_id, course_id, rating, comment, created_at) VALUES ($1,$2,$3,$4,$5)`,
          uid, c.id, pick([3, 4, 4, 5, 5, 5]), pick(demoReviews), daysAgo(rand(0, 30)),
        );
      }
    }
    for (const exId of standaloneIds) {
      if (Math.random() < 0.5) await fakeAttempt(uid, exId, rand(1, 2), 7);
    }
  }

  // ---------- trạng thái ban đầu cho tài khoản demo "hocvien" ----------
  const team = courseRows.find((c) => c.code === 'TEAM-101');
  await q.run(`INSERT INTO enrollments (user_id, course_id, progress_percent, last_lesson_id) VALUES ($1,$2,40,$3)`,
    me.id, team.id, team.lessonIds[2].id);
  for (const l of team.lessonIds.slice(0, 2)) {
    await q.run(
      `INSERT INTO lesson_progress (user_id, lesson_id, status, completed_at, time_spent_seconds) VALUES ($1,$2,'completed',now(),600)`,
      me.id, l.id,
    );
  }
  const ai = courseRows.find((c) => c.code === 'AI-101');
  await q.run(`INSERT INTO enrollments (user_id, course_id) VALUES ($1,$2)`, me.id, ai.id);

  await q.run(
    `INSERT INTO notifications (user_id, title, body, link) VALUES
       ($1, 'Chào mừng bạn đến với MyLearn', 'Bắt đầu với các khoá học bắt buộc để hoàn thành mục tiêu đào tạo.', '/courses?type=required'),
       ($1, 'Kỳ thi bắt buộc mới', 'Kiểm tra An toàn thông tin định kỳ 2026 đã mở.', '/required-exams')`,
    me.id,
  );

  // ---------- số liệu phi chuẩn hoá ----------
  await q.run(
    `UPDATE courses c SET
        learner_count = (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id),
        rating_count  = (SELECT COUNT(*) FROM course_reviews r WHERE r.course_id = c.id),
        rating_avg    = COALESCE((SELECT ROUND(AVG(rating)::numeric, 1) FROM course_reviews r WHERE r.course_id = c.id), 0)`,
  );
});

console.log('[seed] Xong. Tài khoản demo: hocvien / Hocvien@123  –  admin / Admin@123');
await pool.end();
