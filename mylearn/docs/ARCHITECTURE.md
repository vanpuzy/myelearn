# Kiến trúc và hướng mở rộng cho khoảng 20.000 người dùng

## Vì sao chọn Node.js (Express) + React thay vì Next.js?

Next.js cũng chạy trên Node.js, nên chọn cái nào thì khả năng chịu tải vẫn do **kiến trúc và database** quyết định. Hệ thống này chọn **API riêng + SPA riêng** vì:

| Tiêu chí | API (Express) + React SPA | Next.js full-stack |
|---|---|---|
| SEO | Không cần, vì toàn bộ web nằm sau đăng nhập | Lợi thế chính của Next.js nhưng không dùng tới |
| Mở rộng | Frontend là file tĩnh đặt trên CDN, gần như không tốn server. Chỉ cần thêm instance cho API | Server vừa render trang vừa xử lý API, tốn tài nguyên hơn |
| Giờ cao điểm (cả công ty thi cùng lúc) | Tăng riêng số instance API | Phải tăng cả phần render |
| App mobile sau này | Dùng lại API ngay | Phải tách API ra |
| Độ phức tạp | Đơn giản, dễ tìm người làm | Phải hiểu thêm RSC, cache và cơ chế render của Next |

## Ước lượng tải

- 20.000 người dùng, thường có 5–10% hoạt động cùng lúc, tức khoảng **1.000–2.000 người online**.
- Trường hợp xấu nhất: **3.000–5.000 người thi cùng lúc** khi có kỳ thi bắt buộc.
  - Mỗi người chọn đáp án tạo 1 request lưu tự động, mỗi câu mất khoảng 10–30 giây.
  - 5.000 người ÷ 15 giây ≈ **330 request ghi mỗi giây**.
  - Mỗi request là 2 truy vấn nhỏ có index, nên một PostgreSQL 4 vCPU xử lý thoải mái.

## Sơ đồ triển khai đề xuất

```
                ┌──────────── CDN (frontend tĩnh: client/dist) ───────────┐
Người dùng ───▶ │                                                         │
                └───────────────┬─────────────────────────────────────────┘
                                │ /api/*
                        ┌───────▼────────┐
                        │ Load Balancer  │  (Nginx / ALB / Cloud LB)
                        └───┬────┬────┬──┘
                  ┌─────────┘    │    └─────────┐
              ┌───▼───┐      ┌───▼───┐      ┌───▼───┐
              │ API 1 │      │ API 2 │      │ API N │   Node.js, stateless (JWT)
              └───┬───┘      └───┬───┘      └───┬───┘   2–4 instance × 1 vCPU
                  └──────┬───────┴──────┬───────┘
                   ┌─────▼─────┐  ┌─────▼─────┐
                   │ PgBouncer │  │  Redis    │  (tuỳ chọn: cache, rate-limit dùng chung)
                   └─────┬─────┘  └───────────┘
                ┌────────▼─────────┐
                │ PostgreSQL chính │──▶ Read replica (báo cáo, bảng xếp hạng)
                └──────────────────┘
Video / tài liệu: Object Storage (S3, MinIO...) + CDN. KHÔNG phục vụ qua API.
```

## Những gì đã làm sẵn trong code để dễ scale

1. **API stateless.** Đăng nhập bằng JWT, không có session trong bộ nhớ, nên chạy bao nhiêu instance sau load balancer cũng được.
2. **Connection pool.** Dùng `pg.Pool`, mỗi instance tối đa `PG_POOL_MAX` kết nối. Cần đảm bảo `số instance × PG_POOL_MAX` nhỏ hơn `max_connections` của PostgreSQL, hoặc đặt PgBouncer phía trước.
3. **Server giữ thời gian và điểm.** Server tính `deadline_at` và tự chấm bài. Client không thể sửa giờ, không xem được đáp án, cũng không gửi được điểm.
4. **Lưu tự động từng câu.** Mỗi request rất nhỏ, chỉ UPDATE 1 dòng. Câu điền từ được gộp lại (debounce) 600ms trước khi gửi. Nếu mất mạng, client giữ lại các câu chưa lưu và gửi lại khi nộp bài.
5. **Chống xử lý trùng:**
   - Bắt đầu thi: `pg_advisory_xact_lock` kết hợp unique index một phần.
   - Nộp bài: `SELECT ... FOR UPDATE`.
6. **Số liệu phi chuẩn hoá và cache.** Trang danh sách khoá học không phải đếm lại mỗi request. Bảng xếp hạng và danh mục được cache trong bộ nhớ.
7. **Migrate an toàn khi chạy nhiều instance.** Dùng advisory lock. Có thể tắt bằng `AUTO_MIGRATE=false` để chạy migrate riêng trong CI/CD.
8. **Bảo mật cơ bản.**
   - `helmet`, `compression` và giới hạn body 100kb.
   - Giới hạn số lần đăng nhập theo **IP + tên đăng nhập**. Chỉ theo IP thì không ổn, vì nhân viên một công ty thường dùng chung 1 IP NAT.
9. **Tắt êm (graceful shutdown).** Khi nhận SIGTERM, server đóng hết kết nối trước khi thoát, nên deploy kiểu rolling không làm rơi request.

## Việc nên làm khi lên production

| Hạng mục | Gợi ý |
|---|---|
| Database | PostgreSQL managed (AWS RDS, Cloud SQL, Azure, Supabase...) 4 vCPU / 16GB, có backup tự động và PITR |
| Chạy API | Docker + Kubernetes/ECS, hoặc PM2 cluster mode (file `ecosystem.config.cjs`) |
| Cache và rate limit dùng chung | Redis: đổi `utils/cache.js` và store của `express-rate-limit` sang Redis |
| Video | Upload lên S3/MinIO, phát qua CDN, nên chuyển sang HLS |
| Theo dõi hệ thống | Log dạng JSON (pino), Prometheus/Grafana hoặc Datadog, cảnh báo khi p95 vượt 500ms |
| Kiểm thử tải | k6 hoặc Artillery, mô phỏng 5.000 người thi cùng lúc trước kỳ thi lớn |
| Đăng nhập doanh nghiệp | Tích hợp SSO (LDAP, Azure AD, Google Workspace) qua OIDC/SAML |
| Trang quản trị | Tạo/sửa khoá học, ngân hàng câu hỏi, import Excel, báo cáo theo phòng ban (chưa có trong bản này) |
