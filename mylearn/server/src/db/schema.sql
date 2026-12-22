-- =====================================================================
--  MyLearn – Database schema (PostgreSQL 14+)
--  Mô tả chi tiết từng bảng + sơ đồ ERD: docs/DATABASE.md
--  Chạy lại nhiều lần được (idempotent): npm run db:migrate
-- =====================================================================

-- ---------------------------------------------------------------------
-- ENUM types
-- ---------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE user_role        AS ENUM ('student', 'admin');
  CREATE TYPE publish_status   AS ENUM ('draft', 'published', 'archived');
  CREATE TYPE course_level     AS ENUM ('basic', 'intermediate', 'advanced');
  CREATE TYPE lesson_type      AS ENUM ('video', 'document', 'quiz');
  CREATE TYPE exam_kind        AS ENUM ('course_quiz', 'required', 'practice', 'lesson_review');
  CREATE TYPE grading_method   AS ENUM ('highest', 'latest', 'average');
  CREATE TYPE review_policy    AS ENUM ('never', 'after_submit', 'after_close');
  CREATE TYPE question_type    AS ENUM ('single', 'multiple', 'true_false', 'short_text');
  CREATE TYPE progress_status  AS ENUM ('in_progress', 'completed');
  CREATE TYPE attempt_status   AS ENUM ('in_progress', 'submitted', 'expired');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
-- nâng cấp DB cũ: bộ câu hỏi ôn tập của bài học
ALTER TYPE exam_kind ADD VALUE IF NOT EXISTS 'lesson_review';

-- ---------------------------------------------------------------------
-- 1. NGƯỜI DÙNG
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id                 SERIAL PRIMARY KEY,
  username           VARCHAR(50)  NOT NULL UNIQUE,
  email              VARCHAR(255) NOT NULL UNIQUE,
  password_hash      VARCHAR(100) NOT NULL,                  -- bcrypt
  full_name          VARCHAR(150) NOT NULL,
  avatar_url         TEXT,
  department         VARCHAR(150),                           -- phòng ban / đơn vị
  role               user_role    NOT NULL DEFAULT 'student',
  weekly_target_days SMALLINT     NOT NULL DEFAULT 5 CHECK (weekly_target_days BETWEEN 1 AND 7),
  created_at         TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- 2. KHOÁ HỌC
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categories (                      -- lĩnh vực đào tạo
  id   SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  slug VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS courses (
  id               SERIAL PRIMARY KEY,
  code             VARCHAR(30)    NOT NULL UNIQUE,           -- mã khoá, vd SEC-101
  slug             VARCHAR(200)   NOT NULL UNIQUE,
  title            VARCHAR(255)   NOT NULL,
  summary          TEXT,                                     -- mô tả ngắn hiển thị trên card
  description      TEXT,                                     -- mô tả đầy đủ (HTML)
  thumbnail_url    TEXT,
  theme_color      VARCHAR(9)     NOT NULL DEFAULT '#e5173f',-- màu ảnh bìa khi chưa có thumbnail
  category_id      INT            REFERENCES categories(id) ON DELETE SET NULL,
  level            course_level   NOT NULL DEFAULT 'basic',
  duration_minutes INT            NOT NULL DEFAULT 0,
  is_required      BOOLEAN        NOT NULL DEFAULT false,    -- khoá học bắt buộc
  status           publish_status NOT NULL DEFAULT 'published',
  -- Số liệu phi chuẩn hoá (denormalized) để trang danh sách không phải GROUP BY mỗi request.
  -- Được cập nhật khi có ghi danh / đánh giá mới.
  rating_avg       NUMERIC(2,1)   NOT NULL DEFAULT 0,
  rating_count     INT            NOT NULL DEFAULT 0,
  learner_count    INT            NOT NULL DEFAULT 0,
  created_by       INT            REFERENCES users(id) ON DELETE SET NULL,
  created_at       TIMESTAMPTZ    NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ    NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_courses_category ON courses(category_id);
CREATE INDEX IF NOT EXISTS idx_courses_status   ON courses(status);
CREATE INDEX IF NOT EXISTS idx_courses_rating   ON courses(rating_avg DESC, rating_count DESC);

CREATE TABLE IF NOT EXISTS course_sections (                 -- chương / phần của khoá học
  id        SERIAL PRIMARY KEY,
  course_id INT          NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title     VARCHAR(255) NOT NULL,
  position  INT          NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_sections_course ON course_sections(course_id, position);

-- ---------------------------------------------------------------------
-- 3. BÀI THI
--   kind: course_quiz = bài kiểm tra trong khoá học (gắn vào lesson type quiz)
--         required    = kỳ thi bắt buộc độc lập
--         practice    = bài thi thử / ôn tập
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS exams (
  id                SERIAL PRIMARY KEY,
  course_id         INT            REFERENCES courses(id) ON DELETE CASCADE, -- NULL nếu thi độc lập
  title             VARCHAR(255)   NOT NULL,
  kind              exam_kind      NOT NULL,
  tag               VARCHAR(50),                             -- nhóm hiển thị, vd 'Tiếng Anh'
  description       TEXT,
  open_at           TIMESTAMPTZ,                             -- NULL = mở ngay
  close_at          TIMESTAMPTZ,                             -- NULL = không giới hạn
  duration_minutes  INT            NOT NULL CHECK (duration_minutes > 0),
  max_attempts      INT            NOT NULL DEFAULT 1 CHECK (max_attempts > 0),
  pass_score        NUMERIC(6,2)   NOT NULL DEFAULT 5,
  max_score         NUMERIC(6,2)   NOT NULL DEFAULT 10,
  grading_method    grading_method NOT NULL DEFAULT 'highest',
  shuffle_questions BOOLEAN        NOT NULL DEFAULT false,
  show_review       review_policy  NOT NULL DEFAULT 'after_submit',
  status            publish_status NOT NULL DEFAULT 'published',
  created_at        TIMESTAMPTZ    NOT NULL DEFAULT now(),
  CHECK (pass_score <= max_score),
  CHECK (close_at IS NULL OR open_at IS NULL OR close_at > open_at)
);
CREATE INDEX IF NOT EXISTS idx_exams_kind   ON exams(kind, status);
CREATE INDEX IF NOT EXISTS idx_exams_course ON exams(course_id);

CREATE TABLE IF NOT EXISTS lessons (                         -- bài học
  id               SERIAL PRIMARY KEY,
  section_id       INT          NOT NULL REFERENCES course_sections(id) ON DELETE CASCADE,
  title            VARCHAR(255) NOT NULL,
  type             lesson_type  NOT NULL,
  content          TEXT,                                     -- nội dung HTML
  video_url        TEXT,                                     -- dùng khi type = video
  exam_id          INT          REFERENCES exams(id) ON DELETE SET NULL, -- quiz: bài kiểm tra; video/document: bài kiểm tra cuối bài (tuỳ chọn)
  review_exam_id   INT          REFERENCES exams(id) ON DELETE SET NULL, -- bộ câu hỏi ôn tập (kind = lesson_review), tuỳ chọn
  duration_minutes INT          NOT NULL DEFAULT 0,
  position         INT          NOT NULL DEFAULT 0,
  CHECK (type <> 'quiz' OR exam_id IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS idx_lessons_section ON lessons(section_id, position);
CREATE INDEX IF NOT EXISTS idx_lessons_exam    ON lessons(exam_id);
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS review_exam_id INT REFERENCES exams(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_lessons_review ON lessons(review_exam_id);

CREATE TABLE IF NOT EXISTS questions (
  id          SERIAL PRIMARY KEY,
  exam_id     INT           NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  type        question_type NOT NULL,
  content     TEXT          NOT NULL,
  explanation TEXT,                                          -- giải thích, hiện khi xem lại bài
  points      NUMERIC(6,2)  NOT NULL DEFAULT 1 CHECK (points > 0),
  position    INT           NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_questions_exam ON questions(exam_id, position);

-- single / multiple / true_false : các phương án, is_correct = đáp án đúng
-- short_text                    : mỗi dòng is_correct = true là 1 đáp án được chấp nhận
CREATE TABLE IF NOT EXISTS question_options (
  id          SERIAL PRIMARY KEY,
  question_id INT     NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  content     TEXT    NOT NULL,
  is_correct  BOOLEAN NOT NULL DEFAULT false,
  position    INT     NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_options_question ON question_options(question_id, position);

-- ---------------------------------------------------------------------
-- 4. QUÁ TRÌNH HỌC
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS enrollments (                     -- ghi danh khoá học
  id               SERIAL PRIMARY KEY,
  user_id          INT             NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id        INT             NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  status           progress_status NOT NULL DEFAULT 'in_progress',
  progress_percent SMALLINT        NOT NULL DEFAULT 0 CHECK (progress_percent BETWEEN 0 AND 100),
  last_lesson_id   INT             REFERENCES lessons(id) ON DELETE SET NULL,
  enrolled_at      TIMESTAMPTZ     NOT NULL DEFAULT now(),
  completed_at     TIMESTAMPTZ,
  UNIQUE (user_id, course_id)
);
CREATE INDEX IF NOT EXISTS idx_enrollments_course ON enrollments(course_id);

CREATE TABLE IF NOT EXISTS lesson_progress (
  user_id            INT             NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id          INT             NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  status             progress_status NOT NULL DEFAULT 'in_progress',
  time_spent_seconds INT             NOT NULL DEFAULT 0,
  started_at         TIMESTAMPTZ     NOT NULL DEFAULT now(),
  completed_at       TIMESTAMPTZ,
  PRIMARY KEY (user_id, lesson_id)
);
CREATE INDEX IF NOT EXISTS idx_lesson_progress_completed ON lesson_progress(user_id, completed_at);

-- ---------------------------------------------------------------------
-- 5. LÀM BÀI THI
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS exam_attempts (                   -- mỗi lượt thi
  id           SERIAL PRIMARY KEY,
  exam_id      INT            NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  user_id      INT            NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  attempt_no   INT            NOT NULL,                      -- lần thi thứ mấy
  status       attempt_status NOT NULL DEFAULT 'in_progress',
  started_at   TIMESTAMPTZ    NOT NULL DEFAULT now(),
  deadline_at  TIMESTAMPTZ    NOT NULL,                      -- do server tính, client không sửa được
  submitted_at TIMESTAMPTZ,
  score        NUMERIC(6,2),
  passed       BOOLEAN,
  violations   INT            NOT NULL DEFAULT 0,            -- số lần rời tab khi đang thi
  UNIQUE (exam_id, user_id, attempt_no)
);
CREATE INDEX IF NOT EXISTS idx_attempts_user ON exam_attempts(user_id, exam_id);
-- mỗi người chỉ có tối đa 1 lượt đang làm cho mỗi bài thi
CREATE UNIQUE INDEX IF NOT EXISTS uq_attempt_in_progress
  ON exam_attempts(exam_id, user_id) WHERE status = 'in_progress';

-- 1 dòng / câu hỏi của lượt thi, tạo sẵn khi bắt đầu (position = thứ tự hiển thị)
CREATE TABLE IF NOT EXISTS attempt_answers (
  id                  SERIAL PRIMARY KEY,
  attempt_id          INT          NOT NULL REFERENCES exam_attempts(id) ON DELETE CASCADE,
  question_id         INT          NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  position            INT          NOT NULL,
  selected_option_ids INT[]        NOT NULL DEFAULT '{}',    -- id các phương án đã chọn
  text_answer         TEXT,                                  -- cho short_text
  is_flagged          BOOLEAN      NOT NULL DEFAULT false,
  is_correct          BOOLEAN,                               -- NULL tới khi chấm
  points_awarded      NUMERIC(6,2),
  updated_at          TIMESTAMPTZ,
  UNIQUE (attempt_id, question_id)
);

-- ---------------------------------------------------------------------
-- 6. KHÁC
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS course_reviews (
  id         SERIAL PRIMARY KEY,
  user_id    INT         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id  INT         NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  rating     SMALLINT    NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment    TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, course_id)
);
CREATE INDEX IF NOT EXISTS idx_reviews_course ON course_reviews(course_id);

CREATE TABLE IF NOT EXISTS certificates (
  id        SERIAL PRIMARY KEY,
  user_id   INT         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id INT         NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  code      VARCHAR(30) NOT NULL UNIQUE,                     -- mã tra cứu chứng chỉ
  issued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, course_id)
);

CREATE TABLE IF NOT EXISTS notifications (
  id         SERIAL PRIMARY KEY,
  user_id    INT          NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title      VARCHAR(255) NOT NULL,
  body       TEXT,
  link       TEXT,
  is_read    BOOLEAN      NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read, created_at DESC);
