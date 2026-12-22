# MyLearn – Nền tảng học tập và thi trực tuyến

Hệ thống gồm frontend và backend: khoá học (video, tài liệu), bài kiểm tra cuối khoá, kỳ thi bắt buộc, thi thử, chấm điểm tự động, chứng chỉ, bảng xếp hạng và thông báo.

| Phần | Công nghệ |
|---|---|
| Frontend | React 18 + Vite + React Router (SPA) |
| Backend | Node.js 22+ (Express 5), REST API, JWT |
| Database | PostgreSQL ([thiết kế chi tiết](docs/DATABASE.md)) |
| Kiến trúc và scale | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |

## Chạy trên máy dev

Cần **Node.js 22 trở lên**. Không cần cài PostgreSQL, vì project tự tải và chạy PostgreSQL 17 trong thư mục `server/.pgdata`.

```bash
cd mylearn
npm install                       # lần đầu: cài thư viện
cp server/.env.example server/.env   # lần đầu
npm run db:seed                   # lần đầu: tạo bảng + dữ liệu mẫu (XOÁ dữ liệu cũ)

npm run dev                       # chạy PostgreSQL (5433) + API (4000) + web (5173)
```

`npm run db:seed` cần PostgreSQL đang chạy: chạy `npm run db:start` ở một terminal, hoặc chạy khi `npm run dev` đang bật.
Mở http://localhost:5173 và đăng nhập bằng **hocvien / Hocvien@123** (quản trị: admin / Admin@123).

> Nếu đã có PostgreSQL riêng, bỏ qua `db:start` và sửa `DATABASE_URL` trong `server/.env`.

## Cấu trúc thư mục

```
mylearn/
├── client/                  # Frontend React
│   └── src/
│       ├── pages/           # Home, Courses, CourseDetail, Learn, ExamList, ExamDetail,
│       │                    # Attempt (làm bài), Review (xem lại), History, Leaderboard, Profile
│       ├── pages/admin/     # Trang quản trị: Dashboard, Courses, CourseEdit, Exams, ExamEdit, Users
│       ├── components/      # AppLayout (sidebar + topbar), ExamInfoPanel, ui.jsx, Icon
│       ├── lib/             # api.js (fetch + JWT), auth.jsx, format.js, toast.js
│       └── styles.css       # Toàn bộ giao diện (đổi màu thương hiệu ở --primary)
├── server/                  # Backend
│   ├── scripts/dev-db.js    # Chạy PostgreSQL nhúng cho dev
│   └── src/
│       ├── db/schema.sql    # Schema PostgreSQL
│       ├── routes/          # auth, courses, lessons, exams, attempts, me, leaderboard
│       ├── routes/admin/    # API quản trị: stats, content (khoá/chương/bài), exams (đề, câu hỏi, import), users
│       ├── services/        # grading.js (chấm điểm), progress.js (tiến độ, chứng chỉ)
│       ├── seed/            # Dữ liệu mẫu
│       └── index.js
├── docs/                    # DATABASE.md, ARCHITECTURE.md
├── Dockerfile, docker-compose.yml, ecosystem.config.cjs
```

## Danh sách API

Mọi API (trừ `/api/auth/*`) cần header `Authorization: Bearer <token>`.

| Method | Đường dẫn | Mô tả |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | Đăng ký, đăng nhập, trả về `{ token, user }` |
| GET | `/api/auth/me` | Thông tin người đang đăng nhập |
| GET | `/api/categories` | Lĩnh vực đào tạo |
| GET | `/api/courses?q=&category=&type=&status=&sort=&page=` | Danh sách khoá học |
| GET | `/api/courses/:id` hoặc `/api/courses/:slug` | Chi tiết khoá học, chương, bài và tiến độ |
| POST | `/api/courses/:id/enroll`, `/api/courses/:id/reviews` | Ghi danh, đánh giá |
| GET / POST | `/api/lessons/:id`, `/api/lessons/:id/complete` | Xem bài học, đánh dấu hoàn thành |
| GET | `/api/exams?kind=required\|practice` | Danh sách bài thi kèm trạng thái của tôi |
| GET | `/api/exams/:id` | Thông tin bài thi và lịch sử các lần thi |
| POST | `/api/exams/:id/attempts` | Bắt đầu thi, hoặc tiếp tục lượt đang làm |
| GET | `/api/attempts/:id` | Đề thi (không kèm đáp án) |
| PUT | `/api/attempts/:id/answers/:questionId` | Lưu tự động 1 câu |
| POST | `/api/attempts/:id/violations`, `/api/attempts/:id/submit` | Ghi nhận rời tab, nộp bài |
| GET | `/api/attempts/:id/review` | Xem lại bài và đáp án (theo chính sách của bài thi) |
| GET | `/api/me/dashboard`, `/api/me/history`, `/api/me/certificates` | Trang chủ, lịch sử học, chứng chỉ |
| PUT | `/api/me/profile`, `/api/me/password` | Cập nhật hồ sơ, đổi mật khẩu |
| GET / POST | `/api/me/notifications`, `/api/me/notifications/read-all` | Thông báo |
| GET | `/api/leaderboard` | Bảng xếp hạng |

## Trang quản trị

Đăng nhập bằng tài khoản có vai trò `admin`, mục **Quản trị** (biểu tượng bánh răng) hiện trên thanh bên.

| Trang | Chức năng |
|---|---|
| `/admin` | Tổng quan: số học viên, lượt thi, tỉ lệ đạt, biểu đồ lượt thi 14 ngày, khoá học đông học viên, lượt thi gần đây |
| `/admin/courses` | Danh sách khoá học (lọc, tìm), tạo khoá mới, quản lý lĩnh vực đào tạo |
| `/admin/courses/:id` | Soạn nội dung: thêm, sửa, xoá, đổi thứ tự chương và bài học (tài liệu, video, bài kiểm tra); sửa thông tin chung; xem và xuất CSV danh sách học viên |
| `/admin/exams` | Danh sách bài thi, tạo bài thi bắt buộc hoặc thi thử |
| `/admin/exams/:id` | Soạn câu hỏi 4 dạng (một đáp án, nhiều đáp án, đúng/sai, điền từ), **nhập câu hỏi từ Excel/CSV**, cấu hình thời gian, số lần làm, điểm đạt, chính sách xem lại; xem kết quả, tỉ lệ đúng từng câu, xuất CSV |
| `/admin/users` | Tìm kiếm, phân trang, tạo tài khoản, đổi vai trò, đặt lại mật khẩu |

Định dạng nhập câu hỏi (dán thẳng từ Excel, các cột cách nhau bằng Tab):

```
Loại	Câu hỏi	Phương án	Giải thích	Điểm
single	Thủ đô của Việt Nam là?	*Hà Nội|Huế|Đà Nẵng	Giải thích...	1
multiple	Số nào chẵn?	*2|3|*4
tf	Trái Đất quay quanh Mặt Trời.	*Đúng
text	H2O là gì?	nước|water
```

Quy tắc bảo vệ dữ liệu: không xoá được khoá học đã có học viên, bài thi đã có lượt làm, hoặc câu hỏi đã có người trả lời, trừ khi xác nhận xoá cưỡng bức. Bài kiểm tra gắn với một bài học chỉ xoá được bằng cách xoá bài học đó. Mọi API quản trị (`/api/admin/*`) đều kiểm tra lại vai trò trong DB ở mỗi request.

### API quản trị

| Method | Đường dẫn |
|---|---|
| GET | `/api/admin/stats` |
| GET POST / PUT DELETE | `/api/admin/categories`, `/api/admin/categories/:id` |
| GET POST / GET PUT DELETE | `/api/admin/courses`, `/api/admin/courses/:id` (`?force=1` để xoá khoá có học viên) |
| GET | `/api/admin/courses/:id/learners` |
| POST / PUT DELETE / POST | `/api/admin/courses/:id/sections`, `/api/admin/sections/:id`, `/api/admin/sections/:id/move` |
| POST / PUT DELETE / POST | `/api/admin/sections/:id/lessons`, `/api/admin/lessons/:id`, `/api/admin/lessons/:id/move` |
| GET POST / GET PUT DELETE | `/api/admin/exams`, `/api/admin/exams/:id` |
| POST / PUT DELETE / POST | `/api/admin/exams/:id/questions`, `/api/admin/questions/:id`, `/api/admin/questions/:id/move` |
| POST | `/api/admin/exams/:id/import` (`{ text }`) |
| GET | `/api/admin/exams/:id/results` |
| GET POST / PUT / POST | `/api/admin/users`, `/api/admin/users/:id`, `/api/admin/users/:id/reset-password` |

## Build production

```bash
npm run build          # build frontend ra client/dist
NODE_ENV=production JWT_SECRET=... DATABASE_URL=... npm start
```

API sẽ phục vụ luôn `client/dist`. Nên đặt `client/dist` lên CDN hoặc Nginx và chạy nhiều instance API (xem [ARCHITECTURE.md](docs/ARCHITECTURE.md)).
