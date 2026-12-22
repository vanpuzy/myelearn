// Câu hỏi ÔN TẬP (xem đáp án từng câu) và BÀI KIỂM TRA (nộp bài, chỉ xem điểm) cho từng bài học.
// Khoá = tên bài học trong data.js. Định dạng câu hỏi giống data.js.

export const lessonQuizzes = {
  // ===================== TEAM-101 =====================
  'Vì sao làm việc nhóm quan trọng?': {
    review: [
      { t: 'single', q: 'Theo bài học, một nhóm hiệu quả tạo ra kết quả như thế nào so với các cá nhân?', o: ['Bằng tổng các cá nhân', '*Lớn hơn tổng các cá nhân cộng lại', 'Nhỏ hơn vì mất thời gian phối hợp', 'Phụ thuộc hoàn toàn vào trưởng nhóm'], e: 'Sự phối hợp giúp nhóm tạo ra giá trị lớn hơn phép cộng đơn thuần.' },
      { t: 'multiple', q: 'Ba lợi ích chính của làm việc nhóm được nêu trong video là gì?', o: ['*Chia sẻ khối lượng công việc', '*Kết hợp góc nhìn đa dạng', 'Giảm số cuộc họp', '*Hỗ trợ nhau khi gặp khó khăn'], e: 'Chia việc, đa dạng góc nhìn và hỗ trợ lẫn nhau là 3 lợi ích chính.' },
      { t: 'tf', q: 'Góc nhìn đa dạng giúp nhóm phát hiện vấn đề mà một cá nhân dễ bỏ sót.', a: true, e: 'Mỗi người có kinh nghiệm khác nhau nên nhìn ra rủi ro khác nhau.' },
    ],
    test: [
      { t: 'single', q: 'Lợi ích nào KHÔNG phải là lợi ích chính của làm việc nhóm theo bài học?', o: ['Chia sẻ khối lượng công việc', 'Hỗ trợ lẫn nhau', '*Không cần ai chịu trách nhiệm', 'Kết hợp góc nhìn đa dạng'] },
      { t: 'tf', q: 'Làm việc nhóm giúp các thành viên hỗ trợ nhau khi gặp khó khăn.', a: true },
      { t: 'single', q: 'Khi khối lượng công việc lớn, làm việc nhóm giúp gì nhiều nhất?', o: ['*Chia nhỏ và phân bổ công việc', 'Kéo dài thời hạn', 'Giảm chất lượng để kịp tiến độ', 'Dồn việc cho người giỏi nhất'] },
    ],
  },
  'Các vai trò trong một nhóm': {
    review: [
      { t: 'single', q: 'Vai trò nào chịu trách nhiệm làm rõ mục tiêu và phân công công việc?', o: ['Người sáng tạo', '*Người điều phối', 'Người thực thi', 'Người kiểm soát chất lượng'], e: 'Người điều phối định hướng mục tiêu và phân công.' },
      { t: 'single', q: 'Ai thường rà soát chi tiết và phát hiện rủi ro?', o: ['Người điều phối', 'Người sáng tạo', '*Người kiểm soát chất lượng', 'Người thực thi'], e: 'Người kiểm soát chất lượng tập trung vào chi tiết và rủi ro.' },
      { t: 'tf', q: 'Mỗi người trong nhóm chỉ được đảm nhận đúng một vai trò.', a: false, e: 'Một người có thể đảm nhận nhiều vai trò; quan trọng là cả nhóm biết rõ ai chịu trách nhiệm việc gì.' },
    ],
    test: [
      { t: 'single', q: 'Người biến kế hoạch thành hành động cụ thể đóng vai trò gì?', o: ['*Người thực thi', 'Người sáng tạo', 'Người điều phối', 'Người quan sát'] },
      { t: 'single', q: 'Vai trò nào chuyên đưa ra ý tưởng mới?', o: ['Người kiểm soát chất lượng', '*Người sáng tạo', 'Người thực thi', 'Người điều phối'] },
      { t: 'tf', q: 'Điều quan trọng nhất là cả nhóm hiểu rõ ai đang chịu trách nhiệm việc gì.', a: true },
    ],
  },
  'Tổ chức cuộc họp hiệu quả': {
    review: [
      { t: 'single', q: 'Nên gửi agenda và tài liệu họp trước ít nhất bao lâu?', o: ['10 phút', '1 giờ', '*1 ngày', '1 tuần'], e: 'Gửi trước ít nhất 1 ngày để mọi người kịp chuẩn bị.' },
      { t: 'multiple', q: 'Biên bản sau họp cần có những nội dung nào?', o: ['*Các quyết định', '*Người phụ trách', 'Ảnh chụp phòng họp', '*Hạn hoàn thành'], e: 'Quyết định – người phụ trách – hạn hoàn thành giúp việc được theo dõi đến cùng.' },
      { t: 'tf', q: 'Trong cuộc họp nên giới hạn thời gian cho từng mục trong agenda.', a: true, e: 'Giới hạn thời gian giúp cuộc họp không bị lan man.' },
    ],
    test: [
      { t: 'single', q: 'Việc nào nên làm TRONG cuộc họp?', o: ['Gửi biên bản', '*Bám agenda và khuyến khích mọi người phát biểu', 'Soạn agenda lần đầu', 'Mời thêm người không liên quan'] },
      { t: 'tf', q: 'Biên bản họp chỉ cần ghi lại ai đã tham dự.', a: false },
      { t: 'text', q: 'Điền từ: Danh sách các nội dung sẽ thảo luận trong cuộc họp gọi là ______ (từ tiếng Anh).', a: ['agenda'] },
    ],
  },
  'Xử lý xung đột trong nhóm': {
    review: [
      { t: 'tf', q: 'Xung đột trong nhóm lúc nào cũng có hại.', a: false, e: 'Xung đột được quản lý tốt giúp nhóm ra quyết định tốt hơn.' },
      { t: 'single', q: 'Nguyên tắc đầu tiên khi xử lý xung đột là gì?', o: ['Tìm ra ai sai', '*Tách vấn đề khỏi con người', 'Im lặng cho qua', 'Để quản lý quyết định'], e: 'Tập trung vào vấn đề, không công kích cá nhân.' },
      { t: 'single', q: 'Mục tiêu khi giải quyết xung đột là tìm giải pháp như thế nào?', o: ['Có lợi cho người nói to nhất', 'Có lợi cho trưởng nhóm', '*Hai bên đều chấp nhận được', 'Nhanh nhất có thể dù chưa thống nhất'], e: 'Giải pháp cả hai bên chấp nhận được mới bền vững.' },
    ],
    test: [
      { t: 'multiple', q: 'Những việc nên làm khi xử lý xung đột?', o: ['*Lắng nghe để hiểu', '*Tách vấn đề khỏi con người', 'Công kích cá nhân', '*Cùng tìm giải pháp'] },
      { t: 'tf', q: 'Lắng nghe để hiểu quan điểm của đối phương là bước quan trọng khi xử lý xung đột.', a: true },
      { t: 'single', q: 'Cách nào dễ làm xung đột trở nên tệ hơn?', o: ['Đặt câu hỏi làm rõ', '*Chỉ trích tính cách của người kia', 'Tóm tắt lại ý đối phương', 'Đề xuất nhiều phương án'] },
    ],
  },

  // ===================== SEC-101 =====================
  'Mật khẩu mạnh và quản lý mật khẩu': {
    review: [
      { t: 'single', q: 'Mật khẩu mạnh nên có độ dài tối thiểu bao nhiêu ký tự theo bài học?', o: ['6', '8', '*12', '4'], e: 'Từ 12 ký tự trở lên, ưu tiên cụm từ dễ nhớ.' },
      { t: 'tf', q: 'Dùng lại một mật khẩu mạnh cho nhiều dịch vụ là an toàn.', a: false, e: 'Một dịch vụ bị lộ sẽ kéo theo tất cả tài khoản dùng chung mật khẩu.' },
      { t: 'single', q: 'Công cụ nào được khuyên dùng để lưu mật khẩu an toàn?', o: ['File Excel trên desktop', 'Giấy nhớ dán màn hình', '*Trình quản lý mật khẩu', 'Ghi chú trên điện thoại'], e: 'Trình quản lý mật khẩu mã hoá và tạo mật khẩu ngẫu nhiên.' },
    ],
    test: [
      { t: 'single', q: 'Mật khẩu nào an toàn nhất?', o: ['123456789', 'matkhau2026', '*Ca-phe-sang-thu-hai-2026!', 'admin'] },
      { t: 'tf', q: 'Mỗi dịch vụ nên có một mật khẩu riêng.', a: true },
      { t: 'text', q: 'Điền từ: Nên dùng trình quản lý ______ để lưu trữ mật khẩu an toàn.', a: ['mật khẩu', 'mat khau'] },
    ],
  },
  'Xác thực 2 lớp (2FA)': {
    review: [
      { t: 'multiple', q: 'Đâu là yếu tố thứ hai thường dùng trong 2FA?', o: ['*Mã OTP từ ứng dụng', '*Khoá bảo mật vật lý', 'Ngày sinh', '*Vân tay'], e: 'OTP, khoá vật lý và sinh trắc học đều là yếu tố thứ hai.' },
      { t: 'tf', q: 'Có thể đọc mã OTP cho nhân viên ngân hàng gọi điện xác minh.', a: false, e: 'Không bao giờ đọc OTP cho bất kỳ ai qua điện thoại.' },
      { t: 'single', q: 'Lợi ích chính của 2FA là gì?', o: ['Không cần mật khẩu nữa', '*Kẻ xấu khó đăng nhập dù đã biết mật khẩu', 'Đăng nhập nhanh hơn', 'Không bao giờ bị lừa đảo'], e: 'Thiếu yếu tố thứ hai, mật khẩu bị lộ cũng chưa đủ để đăng nhập.' },
    ],
    test: [
      { t: 'single', q: '2FA là viết tắt của gì?', o: ['Two Fast Access', '*Two-Factor Authentication', 'Two File Archive', 'To Find Account'] },
      { t: 'tf', q: 'Bật 2FA giúp tài khoản an toàn hơn ngay cả khi lộ mật khẩu.', a: true },
      { t: 'single', q: 'Có người gọi điện xưng là IT và xin mã OTP của bạn. Bạn nên làm gì?', o: ['Đọc mã vì là người trong công ty', '*Từ chối và báo bộ phận an toàn thông tin', 'Gửi mã qua tin nhắn thay vì đọc', 'Đổi mã khác rồi gửi'] },
    ],
  },
  'Nhận diện email lừa đảo (phishing)': {
    review: [
      { t: 'single', q: 'Tên miền nào là dấu hiệu giả mạo Microsoft?', o: ['microsoft.com', '*rnicrosoft.com', 'outlook.com', 'office.com'], e: '"rn" viết liền trông giống chữ "m" – thủ đoạn giả tên miền phổ biến.' },
      { t: 'multiple', q: 'Dấu hiệu cảnh báo email lừa đảo?', o: ['*Tạo cảm giác khẩn cấp', '*Yêu cầu gửi mật khẩu', 'Có chữ ký đầy đủ của đồng nghiệp quen', '*File đính kèm lạ'], e: 'Khẩn cấp, đòi thông tin nhạy cảm, file lạ là các dấu hiệu điển hình.' },
      { t: 'single', q: 'Nhận email nghi ngờ lừa đảo, việc đầu tiên nên làm?', o: ['Bấm link để kiểm tra', 'Trả lời hỏi lại người gửi', '*Không bấm link, báo bộ phận CNTT/ATTT', 'Chuyển tiếp cho đồng nghiệp xem'], e: 'Không tương tác với email, xác minh qua kênh đã biết và báo cáo.' },
    ],
    test: [
      { t: 'tf', q: 'Email báo "tài khoản sẽ bị khoá trong 2 giờ" là dấu hiệu cần cảnh giác.', a: true },
      { t: 'single', q: 'Cách xác minh yêu cầu đổi thông tin thanh toán từ đối tác?', o: ['Trả lời ngay email đó', '*Gọi lại số điện thoại đã biết trước của đối tác', 'Bấm link trong email', 'Làm theo vì email có logo đúng'] },
      { t: 'text', q: 'Điền từ: Hình thức lừa đảo qua email để đánh cắp thông tin gọi là ______.', a: ['phishing'] },
    ],
  },
  'Bảo vệ dữ liệu cá nhân và dữ liệu khách hàng': {
    review: [
      { t: 'tf', q: 'Nên thu thập càng nhiều dữ liệu khách hàng càng tốt để dùng sau này.', a: false, e: 'Chỉ thu thập dữ liệu thực sự cần thiết.' },
      { t: 'single', q: 'Khi rời khỏi máy tính một lúc, bạn nên làm gì?', o: ['Tắt màn hình', '*Khoá màn hình', 'Để nguyên', 'Nhờ đồng nghiệp trông'], e: 'Khoá màn hình (Windows + L) ngăn người khác truy cập.' },
      { t: 'single', q: 'Dữ liệu nhạy cảm của khách hàng KHÔNG nên lưu ở đâu?', o: ['Hệ thống được công ty phê duyệt', '*Thiết bị cá nhân', 'Kho dữ liệu có phân quyền', 'Ổ mạng nội bộ được mã hoá'], e: 'Thiết bị cá nhân không được kiểm soát bảo mật.' },
    ],
    test: [
      { t: 'multiple', q: 'Những hành vi bảo vệ dữ liệu đúng?', o: ['*Chia sẻ đúng người đúng mục đích', 'Gửi file khách hàng qua Gmail cá nhân', '*Khoá màn hình khi rời máy', '*Chỉ thu thập dữ liệu cần thiết'] },
      { t: 'tf', q: 'Lưu danh sách khách hàng lên USB cá nhân để làm việc ở nhà là chấp nhận được.', a: false },
      { t: 'single', q: 'Phím tắt khoá màn hình nhanh trên Windows là gì?', o: ['Ctrl + C', '*Windows + L', 'Alt + F4', 'Ctrl + Z'] },
    ],
  },

  // ===================== TIME-101 =====================
  'Ma trận Eisenhower': {
    review: [
      { t: 'single', q: 'Việc "Quan trọng & Không khẩn cấp" nên xử lý thế nào?', o: ['Làm ngay', '*Lên lịch', 'Uỷ thác', 'Loại bỏ'], e: 'Đây là nhóm việc tạo giá trị dài hạn – cần chủ động đặt lịch.' },
      { t: 'single', q: 'Việc "Không quan trọng & Khẩn cấp" nên xử lý thế nào?', o: ['Làm ngay', 'Lên lịch', '*Uỷ thác', 'Loại bỏ'], e: 'Giao cho người khác để dành thời gian cho việc quan trọng.' },
      { t: 'multiple', q: 'Hai trục của ma trận Eisenhower là gì?', o: ['*Quan trọng', 'Dễ làm', '*Khẩn cấp', 'Thú vị'], e: 'Ma trận chia theo mức độ Quan trọng và Khẩn cấp.' },
    ],
    test: [
      { t: 'single', q: 'Sự cố hệ thống ảnh hưởng khách hàng ngay lúc này thuộc ô nào?', o: ['*Quan trọng & Khẩn cấp', 'Quan trọng & Không khẩn cấp', 'Không quan trọng & Khẩn cấp', 'Không quan trọng & Không khẩn cấp'] },
      { t: 'tf', q: 'Việc không quan trọng và không khẩn cấp nên được loại bỏ.', a: true },
      { t: 'single', q: 'Học một kỹ năng mới cho công việc năm sau thuộc ô nào?', o: ['Quan trọng & Khẩn cấp', '*Quan trọng & Không khẩn cấp', 'Không quan trọng & Khẩn cấp', 'Không quan trọng & Không khẩn cấp'] },
    ],
  },
  'Kỹ thuật Pomodoro': {
    review: [
      { t: 'single', q: 'Một phiên Pomodoro tiêu chuẩn kéo dài bao lâu?', o: ['15 phút', '*25 phút', '45 phút', '60 phút'], e: '25 phút tập trung, sau đó nghỉ ngắn 5 phút.' },
      { t: 'single', q: 'Sau bao nhiêu phiên thì nghỉ dài?', o: ['2', '3', '*4', '6'], e: 'Sau 4 phiên nghỉ dài 15–30 phút.' },
      { t: 'tf', q: 'Thời gian nghỉ ngắn giữa các phiên là 5 phút.', a: true, e: 'Nghỉ 5 phút giúp não hồi phục trước phiên tiếp theo.' },
    ],
    test: [
      { t: 'single', q: 'Thời gian nghỉ dài sau 4 phiên Pomodoro là bao lâu?', o: ['5 phút', '*15–30 phút', '1 giờ', '2 giờ'] },
      { t: 'tf', q: 'Trong 25 phút Pomodoro nên vừa làm việc vừa trả lời tin nhắn.', a: false },
      { t: 'text', q: 'Điền số: Mỗi phiên Pomodoro tập trung trong ___ phút.', a: ['25'] },
    ],
  },
  'Lập kế hoạch tuần': {
    review: [
      { t: 'single', q: 'Nên dành bao nhiêu thời gian cuối tuần để lập kế hoạch tuần mới?', o: ['5 phút', '*30 phút', '3 giờ', 'Cả ngày'], e: '30 phút là đủ để nhìn lại và đặt mục tiêu.' },
      { t: 'single', q: 'Nên chọn bao nhiêu mục tiêu quan trọng nhất cho tuần tới?', o: ['1', '*3', '10', 'Càng nhiều càng tốt'], e: '3 mục tiêu giúp tập trung mà vẫn khả thi.' },
      { t: 'tf', q: '"Time-block" nghĩa là chặn lịch cố định cho việc quan trọng.', a: true, e: 'Đặt lịch cụ thể biến mục tiêu thành hành động.' },
    ],
    test: [
      { t: 'multiple', q: 'Các bước lập kế hoạch tuần theo bài học?', o: ['*Nhìn lại việc đã làm', '*Chọn 3 mục tiêu quan trọng', 'Xoá hết lịch họp', '*Chặn lịch cho các mục tiêu'] },
      { t: 'tf', q: 'Lập kế hoạch tuần nên làm vào cuối mỗi tuần.', a: true },
      { t: 'single', q: 'Kỹ thuật chặn lịch cho việc quan trọng gọi là gì?', o: ['Pomodoro', '*Time-blocking', 'Kanban', 'Brainstorm'] },
    ],
  },

  // ===================== EXCEL-101 =====================
  'Giao diện và thao tác cơ bản': {
    review: [
      { t: 'single', q: 'Một file Excel được gọi là gì?', o: ['Worksheet', '*Workbook', 'Cell', 'Range'], e: 'Workbook là file, chứa nhiều worksheet (trang tính).' },
      { t: 'single', q: 'Phím tắt bật/tắt bộ lọc (Filter) nhanh?', o: ['Ctrl + F', '*Ctrl + Shift + L', 'Ctrl + L', 'Alt + F'], e: 'Ctrl + Shift + L bật hoặc tắt AutoFilter.' },
      { t: 'tf', q: 'Ctrl + phím mũi tên giúp nhảy nhanh đến cuối vùng dữ liệu.', a: true, e: 'Rất hữu ích với bảng dữ liệu dài.' },
    ],
    test: [
      { t: 'single', q: 'Nhóm nhiều ô liền nhau, ví dụ A1:C10, gọi là gì?', o: ['Cell', '*Range (vùng)', 'Workbook', 'Sheet'] },
      { t: 'tf', q: 'Một workbook có thể chứa nhiều worksheet.', a: true },
      { t: 'single', q: 'Nơi hiển thị và sửa công thức của ô đang chọn là?', o: ['Thanh trạng thái', '*Thanh công thức', 'Ribbon', 'Tab sheet'] },
    ],
  },
  'Các hàm thông dụng': {
    review: [
      { t: 'single', q: 'Hàm nào tính trung bình cộng?', o: ['SUM', '*AVERAGE', 'COUNT', 'MAX'], e: 'AVERAGE trả về giá trị trung bình của vùng.' },
      { t: 'single', q: '=IF(C2>=5,"Đạt","Không đạt") trả về gì khi C2 = 4?', o: ['Đạt', '*Không đạt', '4', 'Lỗi'], e: '4 < 5 nên điều kiện sai, trả về giá trị thứ hai.' },
      { t: 'single', q: 'Tham số FALSE trong VLOOKUP có ý nghĩa gì?', o: ['Tìm gần đúng', '*Tìm chính xác', 'Bỏ qua lỗi', 'Đảo chiều tìm'], e: 'FALSE yêu cầu khớp chính xác giá trị tra cứu.' },
    ],
    test: [
      { t: 'text', q: 'Viết tên hàm tính tổng trong Excel.', a: ['sum', '=sum'] },
      { t: 'single', q: 'Hàm nào dùng để tra cứu giá trị theo mã trong bảng?', o: ['IF', 'SUM', '*VLOOKUP', 'AVERAGE'] },
      { t: 'tf', q: 'Hàm IF trả về một giá trị khi điều kiện đúng và giá trị khác khi điều kiện sai.', a: true },
    ],
  },
  'Định dạng có điều kiện và biểu đồ': {
    review: [
      { t: 'single', q: 'Biểu đồ nào phù hợp thể hiện xu hướng theo thời gian?', o: ['Tròn', '*Đường', 'Cột chồng', 'Phân tán'], e: 'Biểu đồ đường thể hiện xu hướng tốt nhất.' },
      { t: 'single', q: 'Biểu đồ tròn nên dùng tối đa bao nhiêu phần?', o: ['3', '*5', '10', 'Không giới hạn'], e: 'Quá 5 phần, các lát nhỏ rất khó đọc.' },
      { t: 'tf', q: 'Conditional Formatting giúp làm nổi bật giá trị bất thường.', a: true, e: 'Ví dụ tô đỏ các ô dưới chỉ tiêu.' },
    ],
    test: [
      { t: 'single', q: 'So sánh doanh số giữa 4 chi nhánh nên dùng biểu đồ gì?', o: ['*Cột', 'Đường', 'Tròn 12 phần', 'Bản đồ nhiệt'] },
      { t: 'single', q: 'Tính năng tự tô màu ô theo điều kiện gọi là gì?', o: ['Data Validation', '*Conditional Formatting', 'Freeze Panes', 'Pivot Table'] },
      { t: 'tf', q: 'Biểu đồ tròn phù hợp để thể hiện tỷ trọng.', a: true },
    ],
  },

  // ===================== AI-101 =====================
  'AI tạo sinh là gì?': {
    review: [
      { t: 'multiple', q: 'AI tạo sinh có thể tạo ra những gì?', o: ['*Văn bản', '*Hình ảnh', '*Mã nguồn', 'Chỉ số liệu thống kê'], e: 'AI tạo sinh tạo nhiều loại nội dung từ mô tả bằng ngôn ngữ tự nhiên.' },
      { t: 'tf', q: 'Nội dung do AI tạo sinh luôn chính xác.', a: false, e: 'AI có thể "bịa" thông tin – luôn cần kiểm chứng.' },
      { t: 'single', q: 'Người dùng ra lệnh cho AI tạo sinh chủ yếu bằng gì?', o: ['Mã lập trình', '*Ngôn ngữ tự nhiên', 'Bảng tính', 'Giọng nói bắt buộc'], e: 'Chỉ cần mô tả bằng câu chữ thông thường.' },
    ],
    test: [
      { t: 'single', q: 'Rủi ro lớn nhất khi dùng thông tin do AI tạo ra là gì?', o: ['Chạy chậm', '*Có thể sai hoặc bịa thông tin', 'Tốn giấy in', 'Không có tiếng Việt'] },
      { t: 'tf', q: 'Cần kiểm chứng số liệu do AI cung cấp trước khi sử dụng.', a: true },
      { t: 'single', q: 'Đâu là ví dụ của AI tạo sinh?', o: ['Máy tính bỏ túi', '*Công cụ viết email từ mô tả ngắn', 'Ổ cứng', 'Bảng chấm công giấy'] },
    ],
  },
  'Viết prompt hiệu quả': {
    review: [
      { t: 'multiple', q: 'Một prompt tốt gồm những thành phần nào?', o: ['*Bối cảnh', '*Nhiệm vụ', '*Định dạng đầu ra', 'Lời cảm ơn'], e: 'Bối cảnh, nhiệm vụ, định dạng đầu ra và ví dụ.' },
      { t: 'single', q: '"Bạn là chuyên viên nhân sự" trong prompt mẫu thuộc thành phần nào?', o: ['*Bối cảnh / vai trò', 'Định dạng', 'Ví dụ', 'Nhiệm vụ'], e: 'Đặt vai trò giúp AI chọn giọng văn và kiến thức phù hợp.' },
      { t: 'tf', q: '"Dưới 120 từ" là yêu cầu về định dạng đầu ra.', a: true, e: 'Giới hạn độ dài, cấu trúc… đều là định dạng đầu ra.' },
    ],
    test: [
      { t: 'single', q: 'Prompt nào rõ ràng hơn?', o: ['Viết email', '*Viết email mời phỏng vấn, giọng lịch sự, dưới 120 từ, có 3 khung giờ', 'Email gì đó cho ứng viên', 'Làm giúp tôi'] },
      { t: 'tf', q: 'Đưa ví dụ mẫu vào prompt giúp AI hiểu kết quả mong muốn tốt hơn.', a: true },
      { t: 'text', q: 'Điền từ: Câu lệnh/mô tả ta gửi cho AI gọi là ______.', a: ['prompt'] },
    ],
  },
  'Dùng AI có trách nhiệm': {
    review: [
      { t: 'tf', q: 'Được phép dán dữ liệu cá nhân khách hàng vào công cụ AI chưa được công ty phê duyệt.', a: false, e: 'Dữ liệu mật và dữ liệu khách hàng chỉ dùng với công cụ được phê duyệt.' },
      { t: 'single', q: 'Khi AI đưa ra trích dẫn hoặc số liệu, bạn nên?', o: ['Dùng ngay', '*Kiểm chứng nguồn gốc', 'Xoá đi', 'Hỏi lại AI có chắc không là đủ'], e: 'Luôn đối chiếu với nguồn đáng tin cậy.' },
      { t: 'single', q: 'Khi quy định yêu cầu, nội dung có AI hỗ trợ cần?', o: ['Giấu đi', '*Ghi rõ có sự hỗ trợ của AI', 'Đổi font chữ', 'Không cần làm gì'], e: 'Minh bạch về việc dùng AI.' },
    ],
    test: [
      { t: 'multiple', q: 'Hành vi nào là dùng AI có trách nhiệm?', o: ['*Kiểm chứng số liệu', 'Đưa hợp đồng mật vào công cụ công cộng', '*Ghi rõ khi có AI hỗ trợ (nếu yêu cầu)', '*Dùng công cụ đã được phê duyệt'] },
      { t: 'tf', q: 'Chỉ cần AI trả lời tự tin là có thể tin tưởng hoàn toàn.', a: false },
      { t: 'single', q: 'Dữ liệu nào tuyệt đối không đưa vào công cụ AI chưa phê duyệt?', o: ['Câu hỏi về ngữ pháp', '*Thông tin cá nhân khách hàng', 'Ý tưởng tiêu đề bài viết', 'Công thức Excel mẫu'] },
    ],
  },

  // ===================== COMM-201 =====================
  'Cấu trúc thông điệp: Kim tự tháp Minto': {
    review: [
      { t: 'single', q: 'Theo Kim tự tháp Minto, nên nói điều gì trước?', o: ['Bối cảnh lịch sử', '*Kết luận', 'Số liệu chi tiết', 'Câu chuyện mở đầu'], e: 'Kết luận trước giúp người nghe nắm ý chính ngay.' },
      { t: 'single', q: 'Sau kết luận nên đưa bao nhiêu luận điểm hỗ trợ?', o: ['1', '*3', '7', '10'], e: '3 luận điểm vừa đủ thuyết phục và dễ nhớ.' },
      { t: 'tf', q: 'Mỗi luận điểm nên có dữ liệu minh hoạ.', a: true, e: 'Dữ liệu giúp luận điểm đáng tin hơn.' },
    ],
    test: [
      { t: 'single', q: 'Báo cáo cho sếp theo Minto nên mở đầu thế nào?', o: ['Kể quá trình làm việc', '*"Đề xuất của em là..."', 'Liệt kê toàn bộ số liệu', 'Xin lỗi vì báo cáo dài'] },
      { t: 'tf', q: 'Kim tự tháp Minto khuyên trình bày chi tiết trước, kết luận sau cùng.', a: false },
      { t: 'single', q: 'Thành phần hỗ trợ cho mỗi luận điểm là gì?', o: ['*Dữ liệu minh hoạ', 'Hình nền đẹp', 'Câu đùa', 'Danh sách người dự'] },
    ],
  },
  'Ngôn ngữ cơ thể khi thuyết trình': {
    review: [
      { t: 'multiple', q: 'Yếu tố ngôn ngữ cơ thể tích cực khi thuyết trình?', o: ['*Giao tiếp bằng mắt', '*Tư thế mở', 'Khoanh tay', '*Dùng tay minh hoạ'], e: 'Khoanh tay tạo cảm giác phòng thủ, xa cách.' },
      { t: 'tf', q: 'Ngắt nghỉ đúng lúc giúp người nghe tiếp nhận thông điệp tốt hơn.', a: true, e: 'Khoảng lặng nhấn mạnh ý quan trọng.' },
      { t: 'single', q: 'Tư thế nào nên tránh khi thuyết trình?', o: ['Đứng thẳng', '*Quay lưng đọc slide', 'Nhìn khán giả', 'Bước nhẹ trên sân khấu'], e: 'Quay lưng làm mất kết nối với khán giả.' },
    ],
    test: [
      { t: 'tf', q: 'Giao tiếp bằng mắt giúp tạo kết nối với khán giả.', a: true },
      { t: 'single', q: '"Tư thế mở" là gì?', o: ['*Không khoanh tay, vai thả lỏng, hướng về khán giả', 'Đứng sau bục suốt buổi', 'Cho tay vào túi', 'Nhìn xuống sàn'] },
      { t: 'single', q: 'Dùng tay khi thuyết trình nhằm mục đích gì?', o: ['Che slide', '*Minh hoạ ý đang nói', 'Gây chú ý bằng mọi giá', 'Không có tác dụng'] },
    ],
  },

  // ===================== BIZ-101 =====================
  'Bản đồ hành trình khách hàng': {
    review: [
      { t: 'single', q: 'Giai đoạn đầu tiên trong hành trình khách hàng là?', o: ['Mua', '*Nhận biết', 'Sử dụng', 'Trung thành'], e: 'Nhận biết → Cân nhắc → Mua → Sử dụng → Trung thành.' },
      { t: 'single', q: 'Giai đoạn ngay sau "Cân nhắc" là gì?', o: ['Nhận biết', '*Mua', 'Trung thành', 'Sử dụng'], e: 'Khách cân nhắc xong mới ra quyết định mua.' },
      { t: 'tf', q: 'Bản đồ hành trình cần ghi lại cảm xúc của khách ở mỗi điểm chạm.', a: true, e: 'Cảm xúc cho thấy điểm cần cải thiện.' },
    ],
    test: [
      { t: 'single', q: 'Giai đoạn cuối cùng của hành trình khách hàng là?', o: ['Mua', 'Sử dụng', '*Trung thành', 'Cân nhắc'] },
      { t: 'tf', q: 'Hành trình khách hàng kết thúc ngay khi khách thanh toán.', a: false },
      { t: 'text', q: 'Điền từ: Mỗi lần khách hàng tương tác với doanh nghiệp gọi là một điểm ______.', a: ['chạm', 'điểm chạm'] },
    ],
  },
  'Đo lường trải nghiệm: CSAT & NPS': {
    review: [
      { t: 'single', q: 'Câu hỏi NPS dùng thang điểm nào?', o: ['1–5', '*0–10', '0–100', 'Có/Không'], e: 'NPS dùng thang 0–10.' },
      { t: 'single', q: 'Khách chấm 9–10 được gọi là gì?', o: ['Detractors', 'Passives', '*Promoters', 'Neutral'], e: 'Promoters – người sẵn sàng giới thiệu.' },
      { t: 'single', q: 'Có 60% Promoters, 30% Passives, 10% Detractors. NPS bằng bao nhiêu?', o: ['60', '*50', '30', '70'], e: 'NPS = 60 − 10 = 50.' },
    ],
    test: [
      { t: 'single', q: 'Khách chấm 0–6 điểm được xếp vào nhóm nào?', o: ['Promoters', 'Passives', '*Detractors', 'Loyal'] },
      { t: 'single', q: 'Công thức NPS đúng là?', o: ['%Promoters + %Detractors', '*%Promoters − %Detractors', '%Passives − %Detractors', 'Điểm trung bình × 10'] },
      { t: 'tf', q: 'NPS đo mức độ sẵn lòng giới thiệu doanh nghiệp cho người khác.', a: true },
    ],
  },

  // ===================== DATA-101 =====================
  'Quy trình phân tích 5 bước': {
    review: [
      { t: 'single', q: 'Bước đầu tiên của quy trình phân tích dữ liệu là?', o: ['Thu thập', '*Hỏi (xác định câu hỏi)', 'Làm sạch', 'Trình bày'], e: 'Phải biết cần trả lời câu hỏi gì trước khi thu thập dữ liệu.' },
      { t: 'single', q: 'Bước ngay trước "Phân tích" là gì?', o: ['Hỏi', 'Thu thập', '*Làm sạch', 'Trình bày'], e: 'Hỏi → Thu thập → Làm sạch → Phân tích → Trình bày.' },
      { t: 'tf', q: 'Làm sạch dữ liệu có thể bỏ qua nếu dữ liệu nhiều.', a: false, e: 'Dữ liệu bẩn dẫn tới kết luận sai, dù dữ liệu nhiều đến đâu.' },
    ],
    test: [
      { t: 'single', q: 'Bước cuối cùng của quy trình phân tích là gì?', o: ['Phân tích', '*Trình bày', 'Thu thập', 'Làm sạch'] },
      { t: 'tf', q: 'Quy trình phân tích dữ liệu gồm 5 bước.', a: true },
      { t: 'single', q: 'Xoá dòng trùng lặp, sửa định dạng ngày thuộc bước nào?', o: ['Hỏi', 'Thu thập', '*Làm sạch', 'Trình bày'] },
    ],
  },
  'Tương quan không phải nhân quả': {
    review: [
      { t: 'tf', q: 'Hai chỉ số cùng tăng chứng tỏ chỉ số này gây ra chỉ số kia.', a: false, e: 'Tương quan không đồng nghĩa với nhân quả.' },
      { t: 'single', q: 'Doanh số kem và số vụ đuối nước cùng tăng vào mùa hè. Biến ẩn có thể là gì?', o: ['Giá kem', '*Thời tiết nóng', 'Số cửa hàng', 'Quảng cáo'], e: 'Nắng nóng làm cả hai cùng tăng.' },
      { t: 'single', q: 'Cách tốt nhất để kiểm chứng quan hệ nhân quả là?', o: ['Vẽ thêm biểu đồ', '*Làm thí nghiệm có đối chứng', 'Hỏi ý kiến sếp', 'Tăng cỡ mẫu là đủ'], e: 'Thí nghiệm (A/B test) giúp loại trừ biến ẩn.' },
    ],
    test: [
      { t: 'text', q: 'Điền từ: Tương quan không phải là ______ quả.', a: ['nhân'] },
      { t: 'tf', q: 'Nên tìm biến ẩn khi thấy hai chỉ số biến động cùng nhau.', a: true },
      { t: 'single', q: 'A/B test thường được dùng để làm gì?', o: ['Làm đẹp biểu đồ', '*Kiểm chứng tác động của một thay đổi', 'Xoá dữ liệu trùng', 'Tính trung bình'] },
    ],
  },
  'Kể chuyện bằng dữ liệu': {
    review: [
      { t: 'single', q: 'Mỗi biểu đồ nên truyền tải bao nhiêu thông điệp?', o: ['*Một', 'Hai', 'Càng nhiều càng tốt', 'Tuỳ số cột dữ liệu'], e: 'Một biểu đồ – một thông điệp.' },
      { t: 'single', q: 'Tiêu đề biểu đồ nào tốt hơn?', o: ['Doanh số theo tháng', '*Doanh số quý 3 tăng 20% nhờ kênh online', 'Biểu đồ 1', 'Số liệu'], e: 'Tiêu đề nên là kết luận, không chỉ mô tả.' },
      { t: 'tf', q: 'Tiêu đề biểu đồ nên mô tả dữ liệu thay vì nêu kết luận.', a: false, e: 'Nêu kết luận giúp người xem hiểu ngay điều cần chú ý.' },
    ],
    test: [
      { t: 'tf', q: 'Nguyên tắc "một biểu đồ – một thông điệp" giúp người xem dễ hiểu hơn.', a: true },
      { t: 'single', q: 'Tiêu đề biểu đồ nên là gì?', o: ['Tên file dữ liệu', '*Kết luận chính rút ra từ dữ liệu', 'Tên người làm', 'Ngày tạo'] },
      { t: 'single', q: 'Nhồi 8 chỉ số khác nhau vào một biểu đồ thường dẫn đến?', o: ['*Người xem khó nắm thông điệp', 'Biểu đồ thuyết phục hơn', 'Dữ liệu chính xác hơn', 'Không ảnh hưởng gì'] },
    ],
  },
};
