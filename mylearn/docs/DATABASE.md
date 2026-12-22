# Thiết kế cơ sở dữ liệu – MyLearn

- **CSDL:** PostgreSQL 14+ (dev dùng PostgreSQL 17 nhúng sẵn trong project)
- **File schema:** [`server/src/db/schema.sql`](../server/src/db/schema.sql). Chạy lại nhiều lần không lỗi: `npm run db:migrate`
- **Dữ liệu mẫu:** [`server/src/seed/`](../server/src/seed/), chạy bằng `npm run db:seed` (lệnh này **xoá sạch** dữ liệu cũ)
- **Quy ước:**
  - Khoá chính là `id SERIAL`.
  - Thời gian lưu kiểu `TIMESTAMPTZ` (UTC).
  - Trạng thái dùng `ENUM`.
  - Dữ liệu con bị xoá theo cha (`ON DELETE CASCADE`).

## 1. Sơ đồ quan hệ (ERD)

```mermaid
erDiagram
    users ||--o{ enrollments : "ghi danh"
    users ||--o{ lesson_progress : "tiến độ bài học"
    users ||--o{ exam_attempts : "lượt thi"
    users ||--o{ course_reviews : "đánh giá"
    users ||--o{ certificates : "chứng chỉ"
    users ||--o{ notifications : "thông báo"

    categories ||--o{ courses : "phân loại"
    courses ||--o{ course_sections : "gồm"
    course_sections ||--o{ lessons : "gồm"
    courses ||--o{ enrollments : ""
    courses ||--o{ course_reviews : ""
    courses ||--o{ certificates : ""
    courses ||--o{ exams : "bài kiểm tra khoá học"

    lessons }o--o| exams : "lesson type=quiz trỏ tới exam"
    lessons ||--o{ lesson_progress : ""

    exams ||--o{ questions : "gồm"
    questions ||--o{ question_options : "phương án / đáp án"
    exams ||--o{ exam_attempts : ""
    exam_attempts ||--o{ attempt_answers : "câu trả lời"
    questions ||--o{ attempt_answers : ""

    users {
        int id PK
        varchar username UK
        varchar email UK
        varchar password_hash
        varchar full_name
        varchar department
        user_role role
        smallint weekly_target_days
    }
    courses {
        int id PK
        varchar code UK
        varchar slug UK
        varchar title
        int category_id FK
        bool is_required
        publish_status status
        numeric rating_avg
        int rating_count
        int learner_count
    }
    course_sections {
        int id PK
        int course_id FK
        int position
    }
    lessons {
        int id PK
        int section_id FK
        lesson_type type
        text content
        text video_url
        int exam_id FK
        int review_exam_id FK
        int position
    }
    exams {
        int id PK
        int course_id FK "NULL nếu thi độc lập"
        exam_kind kind
        timestamptz open_at
        timestamptz close_at
        int duration_minutes
        int max_attempts
        numeric pass_score
        grading_method grading_method
        review_policy show_review
    }
    questions {
        int id PK
        int exam_id FK
        question_type type
        text content
        text explanation
        numeric points
    }
    question_options {
        int id PK
        int question_id FK
        text content
        bool is_correct
    }
    enrollments {
        int id PK
        int user_id FK
        int course_id FK
        progress_status status
        smallint progress_percent
        int last_lesson_id FK
    }
    lesson_progress {
        int user_id PK
        int lesson_id PK
        progress_status status
        int time_spent_seconds
    }
    exam_attempts {
        int id PK
        int exam_id FK
        int user_id FK
        int attempt_no
        attempt_status status
        timestamptz deadline_at
        numeric score
        bool passed
        int violations
    }
    attempt_answers {
        int id PK
        int attempt_id FK
        int question_id FK
        int position
        int_array selected_option_ids
        text text_answer
        bool is_flagged
        bool is_correct
    }
```

## 2. Mô tả các bảng

### Nhóm người dùng

| Bảng | Ý nghĩa | Ghi chú |
|---|---|---|
| `users` | Tài khoản học viên và quản trị | `role` nhận `student` hoặc `admin`. Mật khẩu băm bằng bcrypt. `weekly_target_days` là mục tiêu số ngày học mỗi tuần, hiện ở trang chủ |

### Nhóm khoá học

| Bảng | Ý nghĩa | Ghi chú |
|---|---|---|
| `categories` | Lĩnh vực đào tạo | Kỹ năng mềm, An toàn thông tin... |
| `courses` | Khoá học | `is_required` đánh dấu khoá bắt buộc. `status` nhận `draft`, `published` hoặc `archived`. `rating_avg`, `rating_count`, `learner_count` là **số liệu phi chuẩn hoá** (xem mục 4) |
| `course_sections` | Chương hoặc phần của khoá học | Sắp xếp theo `position` |
| `lessons` | Bài học trong chương | `type` nhận `video`, `document` hoặc `quiz`. Bài `quiz` bắt buộc có `exam_id`, được ràng buộc bằng CHECK.<br>Bài `video`/`document` có thể có thêm:<br>• `exam_id`: **bài kiểm tra cuối bài** (`course_quiz`, `show_review = never`), học viên nộp bài và chỉ xem điểm; đạt thì bài học hoàn thành<br>• `review_exam_id`: **bộ câu ôn tập** (`lesson_review`), học viên kiểm tra từng câu và xem ngay đáp án, giải thích; không tính điểm, không lưu lượt làm |

### Nhóm bài thi

| Bảng | Ý nghĩa | Ghi chú |
|---|---|---|
| `exams` | Bài thi | `kind` có 4 giá trị:<br>• `course_quiz`: bài kiểm tra trong khoá học hoặc cuối bài học<br>• `required`: kỳ thi bắt buộc độc lập<br>• `practice`: bài thi thử<br>• `lesson_review`: bộ câu ôn tập của bài học (không mở được như bài thi)<br><br>Các cấu hình khác:<br>• `open_at` và `close_at`: khung thời gian mở bài thi<br>• `max_attempts`: số lượt tối đa (999 coi như không giới hạn)<br>• `grading_method`: tính điểm theo `highest` (cao nhất), `latest` (lần cuối) hoặc `average` (trung bình)<br>• `show_review`: thời điểm cho xem đáp án, gồm `never` (không bao giờ), `after_submit` (sau khi nộp) hoặc `after_close` (sau khi kỳ thi đóng) |
| `questions` | Câu hỏi | `type` gồm `single` (một đáp án), `multiple` (nhiều đáp án), `true_false` (đúng/sai), `short_text` (điền từ). `points` là điểm của câu |
| `question_options` | Phương án trả lời | Câu `short_text` không hiện phương án. Thay vào đó, mỗi dòng có `is_correct = true` là một đáp án được chấp nhận, so sánh không phân biệt hoa thường và khoảng trắng |

### Nhóm quá trình học và làm bài

| Bảng | Ý nghĩa | Ghi chú |
|---|---|---|
| `enrollments` | Ghi danh khoá học | Mỗi người chỉ ghi danh một khoá một lần (`UNIQUE (user_id, course_id)`). `progress_percent` được tính lại mỗi khi hoàn thành một bài học |
| `lesson_progress` | Tiến độ từng bài học | Khoá chính là `(user_id, lesson_id)`. `time_spent_seconds` dùng để tính thời gian học trong tuần |
| `exam_attempts` | Mỗi lượt thi | `deadline_at` do server tính bằng `min(started_at + duration, close_at)`, client không sửa được. `violations` đếm số lần rời tab. Unique index một phần (partial) `uq_attempt_in_progress` đảm bảo **mỗi người chỉ có 1 lượt đang làm** cho mỗi bài thi |
| `attempt_answers` | Câu trả lời trong một lượt thi | Tạo sẵn 1 dòng cho mỗi câu khi bắt đầu thi. `position` lưu thứ tự câu sau khi xáo trộn. `selected_option_ids INT[]` lưu các phương án đã chọn. `is_correct` và `points_awarded` được điền khi chấm |

### Nhóm khác

| Bảng | Ý nghĩa | Ghi chú |
|---|---|---|
| `course_reviews` | Đánh giá khoá học (1–5 sao) | Mỗi người đánh giá một khoá một lần |
| `certificates` | Chứng chỉ | Tự cấp khi tiến độ khoá đạt 100%. `code` là mã tra cứu |
| `notifications` | Thông báo | Hiện ở biểu tượng chuông |

## 3. Luồng dữ liệu chính

**Học bài:** `GET /lessons/:id`
1. Tự ghi danh khoá học (`enrollments`) nếu chưa có.
2. Tạo dòng `lesson_progress` với trạng thái `in_progress`.
3. Cập nhật `enrollments.last_lesson_id`.

Sau đó `POST /lessons/:id/complete`:
1. Chuyển `lesson_progress` sang `completed`.
2. Tính lại `progress_percent`.
3. Nếu đạt 100% thì cấp `certificates` và tạo `notifications`.

**Làm bài thi:**
1. `POST /exams/:id/attempts`: kiểm tra khung giờ và số lượt, khoá bằng `pg_advisory_xact_lock` để không tạo trùng lượt, rồi tạo `exam_attempts` và N dòng `attempt_answers`.
2. `GET /attempts/:id`: trả đề **không kèm** `is_correct`.
3. `PUT /attempts/:id/answers/:qid`: lưu tự động từng câu. Chỉ lưu được khi lượt còn `in_progress` và chưa quá `deadline_at` + 15 giây.
4. `POST /attempts/:id/submit`:
   - Khoá dòng bằng `SELECT ... FOR UPDATE` để nộp 2 lần cũng chỉ chấm 1 lần.
   - Chấm điểm và ghi `score`, `passed`.
   - Nếu đạt bài `course_quiz` thì bài học gắn với nó (bài quiz, hoặc bài video/tài liệu có bài kiểm tra cuối bài) chuyển sang hoàn thành.
5. Quá giờ mà chưa nộp: lần truy cập kế tiếp sẽ tự chấm, trạng thái `expired`.

## 4. Index và tối ưu cho quy mô lớn

- Mọi khoá ngoại hay dùng để lọc đều có index: `idx_lessons_section`, `idx_attempts_user`, `idx_enrollments_course`...
- **Phi chuẩn hoá** `courses.rating_avg`, `rating_count`, `learner_count`. Nhờ vậy trang danh sách khoá học không phải `GROUP BY` toàn bảng mỗi request. Các số này được cập nhật khi có đánh giá hoặc ghi danh mới.
- `attempt_answers` là bảng lớn nhất, khoảng 20.000 người × 10 bài × 30 câu ≈ 6 triệu dòng mỗi năm. Mọi truy vấn đều theo `attempt_id` và đã có index nhờ `UNIQUE (attempt_id, question_id)`. Khi dữ liệu lên tới hàng chục triệu dòng, có thể partition theo thời gian hoặc lưu trữ (archive) các lượt thi cũ.
- Bảng xếp hạng là truy vấn tổng hợp, nên được cache 60 giây. Ở quy mô lớn hơn nên chuyển sang materialized view refresh định kỳ.
