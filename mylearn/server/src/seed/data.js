// Dữ liệu mẫu. Định dạng câu hỏi rút gọn:
//   { t: 'single' | 'multiple', q: 'Nội dung', o: ['sai', '*đúng', ...], e: 'giải thích' }  (* = đáp án đúng)
//   { t: 'tf', q: '...', a: true | false, e }
//   { t: 'text', q: '...', a: ['đáp án 1', 'cách viết khác'], e }

const VIDEO = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4';

export const categories = [
  { name: 'Kỹ năng mềm', slug: 'ky-nang-mem' },
  { name: 'An toàn thông tin', slug: 'an-toan-thong-tin' },
  { name: 'Tin học văn phòng', slug: 'tin-hoc-van-phong' },
  { name: 'Công nghệ số', slug: 'cong-nghe-so' },
  { name: 'Kinh doanh', slug: 'kinh-doanh' },
  { name: 'Ngoại ngữ', slug: 'ngoai-ngu' },
];

export const courses = [
  {
    code: 'TEAM-101', slug: 'ky-nang-lam-viec-nhom', category: 'ky-nang-mem', required: true, color: '#e5173f',
    title: 'Kỹ năng làm việc nhóm hiệu quả',
    summary: 'Xây dựng vai trò, giao tiếp và xử lý xung đột để nhóm làm việc trơn tru.',
    description: '<p>Khoá học giúp bạn hiểu cách một nhóm vận hành, nhận diện vai trò của từng thành viên, tổ chức họp hiệu quả và biến xung đột thành động lực.</p><ul><li>Thời lượng: ~60 phút</li><li>Hoàn thành bài kiểm tra cuối khoá với điểm ≥ 7/10 để nhận chứng chỉ</li></ul>',
    sections: [
      {
        title: 'Nền tảng làm việc nhóm',
        lessons: [
          { t: 'video', title: 'Vì sao làm việc nhóm quan trọng?', dur: 8, video: VIDEO,
            content: '<p>Một nhóm hiệu quả tạo ra kết quả lớn hơn tổng các cá nhân cộng lại. Video này giới thiệu 3 lợi ích chính: chia sẻ khối lượng công việc, kết hợp góc nhìn đa dạng và hỗ trợ lẫn nhau khi gặp khó khăn.</p>' },
          { t: 'document', title: 'Các vai trò trong một nhóm', dur: 10,
            content: '<h3>Những vai trò thường gặp</h3><ul><li><b>Người điều phối</b>: làm rõ mục tiêu, phân công công việc.</li><li><b>Người thực thi</b>: biến kế hoạch thành hành động cụ thể.</li><li><b>Người sáng tạo</b>: đưa ra ý tưởng mới.</li><li><b>Người kiểm soát chất lượng</b>: rà soát chi tiết, phát hiện rủi ro.</li></ul><p>Một người có thể đảm nhận nhiều vai trò. Điều quan trọng là cả nhóm hiểu rõ ai đang chịu trách nhiệm việc gì.</p>' },
        ],
      },
      {
        title: 'Thực hành',
        lessons: [
          { t: 'document', title: 'Tổ chức cuộc họp hiệu quả', dur: 10,
            content: '<h3>Trước họp</h3><p>Gửi agenda, mục tiêu và tài liệu ít nhất 1 ngày trước.</p><h3>Trong họp</h3><p>Bám agenda, giới hạn thời gian từng mục, khuyến khích mọi người phát biểu.</p><h3>Sau họp</h3><p>Gửi biên bản gồm: quyết định, người phụ trách, hạn hoàn thành.</p>' },
          { t: 'video', title: 'Xử lý xung đột trong nhóm', dur: 12, video: VIDEO,
            content: '<p>Xung đột không phải lúc nào cũng xấu. Hãy tách vấn đề khỏi con người, lắng nghe để hiểu, và cùng tìm giải pháp hai bên đều chấp nhận được.</p>' },
          { t: 'quiz', title: 'Bài kiểm tra kết thúc khoá học', dur: 20 },
        ],
      },
    ],
    exam: {
      title: 'Bài kiểm tra kết thúc khoá học', duration: 20, max_attempts: 3, pass: 7, shuffle: true,
      questions: [
        { t: 'single', q: 'Một thành viên liên tục trễ hạn công việc. Cách xử lý nào phù hợp nhất?',
          o: ['Báo ngay lên quản lý mà không trao đổi trước', '*Trao đổi riêng để tìm hiểu nguyên nhân và cùng thống nhất mốc thời gian cụ thể', 'Âm thầm làm thay phần việc của bạn ấy', 'Nhắc nhở trước cả nhóm trong buổi họp'],
          e: 'Trao đổi riêng giúp hiểu nguyên nhân gốc rễ và giữ sự tôn trọng.' },
        { t: 'multiple', q: 'Những yếu tố nào giúp cuộc họp nhóm hiệu quả? (Chọn 3 đáp án đúng)',
          o: ['*Có agenda gửi trước', 'Mời càng nhiều người càng tốt', '*Chốt người phụ trách và hạn cho từng việc', '*Giới hạn thời gian rõ ràng'],
          e: 'Agenda, phân công rõ ràng và giới hạn thời gian là 3 yếu tố cốt lõi.' },
        { t: 'tf', q: 'Phản hồi nên tập trung vào hành vi cụ thể thay vì đánh giá tính cách.', a: true,
          e: 'Phản hồi vào hành vi giúp người nhận dễ tiếp thu và cải thiện.' },
        { t: 'tf', q: 'Tránh mọi xung đột là cách tốt nhất để nhóm làm việc hiệu quả.', a: false,
          e: 'Xung đột mang tính xây dựng, được quản lý tốt, giúp nhóm ra quyết định tốt hơn.' },
        { t: 'single', q: '"Lắng nghe chủ động" thể hiện rõ nhất qua hành động nào?',
          o: ['Chuẩn bị sẵn câu trả lời khi người khác đang nói', '*Tóm tắt lại ý người nói để xác nhận đã hiểu đúng', 'Gật đầu liên tục', 'Ngắt lời để đưa ví dụ của mình'] },
        { t: 'single', q: 'Công cụ nào phù hợp nhất để theo dõi tiến độ công việc của cả nhóm?',
          o: ['*Bảng Kanban', 'Nhắn tin riêng từng người', 'Ghi nhớ trong đầu', 'Gửi email hằng giờ'] },
        { t: 'multiple', q: 'Dấu hiệu của một nhóm có "tâm lý an toàn" là gì? (Chọn 2 đáp án đúng)',
          o: ['*Thành viên dám thừa nhận sai sót', 'Chỉ trưởng nhóm được phát biểu', '*Ý kiến trái chiều được lắng nghe', 'Mọi người ngại đặt câu hỏi'] },
        { t: 'single', q: 'Sau cuộc họp, tài liệu quan trọng nhất cần gửi cho các thành viên là gì?',
          o: ['Slide trình bày', '*Biên bản gồm quyết định, người phụ trách và hạn hoàn thành', 'Danh sách người tham dự', 'Ảnh chụp bảng trắng'] },
        { t: 'text', q: 'Điền từ còn thiếu: Bảng chia cột "Cần làm – Đang làm – Đã xong" được gọi là bảng ______.',
          a: ['kanban', 'bảng kanban'], e: 'Kanban giúp trực quan hoá luồng công việc.' },
        { t: 'single', q: 'Khi hai thành viên bất đồng về giải pháp, bước đầu tiên nên làm là gì?',
          o: ['Để trưởng nhóm quyết định ngay', '*Làm rõ mục tiêu chung và tiêu chí đánh giá giải pháp', 'Bỏ phiếu ngay lập tức', 'Hoãn vấn đề sang tháng sau'] },
      ],
    },
  },
  {
    code: 'SEC-101', slug: 'an-toan-thong-tin-van-phong', category: 'an-toan-thong-tin', required: true, color: '#1d4ed8',
    title: 'An toàn thông tin cho nhân viên văn phòng',
    summary: 'Nhận diện lừa đảo, bảo vệ tài khoản và dữ liệu trong công việc hằng ngày.',
    description: '<p>Phần lớn sự cố an toàn thông tin bắt đầu từ một cú nhấp chuột. Khoá học trang bị kỹ năng thiết yếu để bảo vệ bản thân và tổ chức.</p>',
    sections: [
      {
        title: 'Bảo vệ tài khoản',
        lessons: [
          { t: 'video', title: 'Mật khẩu mạnh và quản lý mật khẩu', dur: 8, video: VIDEO,
            content: '<p>Mật khẩu mạnh nên dài từ 12 ký tự, dùng cụm từ dễ nhớ, và <b>không dùng lại</b> giữa các dịch vụ. Hãy dùng trình quản lý mật khẩu để lưu trữ an toàn.</p>' },
          { t: 'document', title: 'Xác thực 2 lớp (2FA)', dur: 6,
            content: '<p>2FA yêu cầu thêm một yếu tố ngoài mật khẩu: mã OTP từ ứng dụng, khoá bảo mật vật lý hoặc vân tay. Ngay cả khi lộ mật khẩu, kẻ xấu vẫn khó đăng nhập.</p><p><b>Lưu ý:</b> không bao giờ đọc mã OTP cho bất kỳ ai qua điện thoại.</p>' },
        ],
      },
      {
        title: 'Nhận diện tấn công',
        lessons: [
          { t: 'document', title: 'Nhận diện email lừa đảo (phishing)', dur: 10,
            content: '<h3>Dấu hiệu cảnh báo</h3><ul><li>Tên miền người gửi gần giống tên miền thật (vd <code>rnicrosoft.com</code>).</li><li>Tạo cảm giác khẩn cấp: "tài khoản sẽ bị khoá trong 2 giờ".</li><li>Yêu cầu đổi thông tin thanh toán, gửi mật khẩu, mở file đính kèm lạ.</li></ul><h3>Cách xử lý</h3><p>Không bấm link, xác minh qua kênh đã biết trước, báo bộ phận CNTT/an toàn thông tin.</p>' },
          { t: 'video', title: 'Bảo vệ dữ liệu cá nhân và dữ liệu khách hàng', dur: 9, video: VIDEO,
            content: '<p>Chỉ thu thập dữ liệu cần thiết, chia sẻ đúng người đúng mục đích, khoá màn hình khi rời máy và không lưu dữ liệu nhạy cảm trên thiết bị cá nhân.</p>' },
          { t: 'quiz', title: 'Bài kiểm tra kết thúc khoá học', dur: 15 },
        ],
      },
    ],
    exam: {
      title: 'Bài kiểm tra An toàn thông tin', duration: 15, max_attempts: 3, pass: 8,
      questions: [
        { t: 'single', q: 'Bạn nhận email "từ Giám đốc tài chính đối tác" yêu cầu gấp đổi số tài khoản nhận thanh toán trước 17:00. Cách xử lý đúng nhất?',
          o: ['Thực hiện ngay vì yêu cầu đến từ lãnh đạo', '*Không thực hiện; xác minh qua số điện thoại đã biết trước và báo bộ phận an toàn thông tin', 'Trả lời email đó để hỏi lại', 'Chuyển tiếp cho đồng nghiệp quyết định'],
          e: 'Đây là kịch bản lừa đảo BEC kinh điển. Luôn xác minh qua kênh độc lập.' },
        { t: 'multiple', q: 'Đâu là dấu hiệu của email lừa đảo? (Chọn 3 đáp án đúng)',
          o: ['*Tên miền người gửi gần giống tên miền thật', '*Tạo áp lực thời gian gấp', 'Email có chữ ký công ty đầy đủ', '*Yêu cầu cung cấp mật khẩu hoặc mã OTP'] },
        { t: 'tf', q: 'Dùng chung một mật khẩu mạnh cho tất cả tài khoản là an toàn.', a: false,
          e: 'Một dịch vụ bị lộ sẽ kéo theo tất cả tài khoản khác.' },
        { t: 'single', q: 'Mật khẩu nào sau đây mạnh nhất?',
          o: ['Admin@123', 'ngaysinh1995', '*Ca-phe-sua-da-luc-7h-sang!', 'P@ssw0rd'] },
        { t: 'tf', q: 'Nhân viên IT có thể yêu cầu bạn đọc mã OTP qua điện thoại để hỗ trợ.', a: false,
          e: 'Không ai có quyền yêu cầu mã OTP của bạn.' },
        { t: 'single', q: 'Bạn nhặt được một USB ở bãi gửi xe công ty. Nên làm gì?',
          o: ['Cắm vào máy để tìm chủ nhân', '*Giao cho bộ phận CNTT/an ninh, không cắm vào máy', 'Format rồi dùng', 'Vứt đi'] },
        { t: 'text', q: 'Viết tắt tiếng Anh của "xác thực hai yếu tố" là gì? (3 ký tự)', a: ['2fa'] },
        { t: 'multiple', q: 'Khi rời bàn làm việc, bạn nên làm gì? (Chọn 2 đáp án đúng)',
          o: ['*Khoá màn hình máy tính', 'Để máy mở cho đồng nghiệp dùng nhờ', '*Cất tài liệu chứa thông tin nhạy cảm', 'Dán mật khẩu dưới bàn phím'] },
        { t: 'single', q: 'Chia sẻ file chứa dữ liệu khách hàng ra ngoài nên dùng cách nào?',
          o: ['Gửi qua mạng xã hội cá nhân', '*Qua kênh được công ty phê duyệt, phân quyền đúng người và có thời hạn', 'Đưa lên link công khai cho tiện', 'Chép USB cá nhân'] },
        { t: 'tf', q: 'Wi-Fi công cộng không mật khẩu an toàn để truy cập hệ thống nội bộ mà không cần VPN.', a: false },
      ],
    },
  },
  {
    code: 'TIME-101', slug: 'quan-ly-thoi-gian', category: 'ky-nang-mem', required: false, color: '#7c3aed',
    title: 'Quản lý thời gian & năng suất cá nhân',
    summary: 'Ưu tiên đúng việc, tập trung sâu và lập kế hoạch tuần hiệu quả.',
    description: '<p>Học các phương pháp đã được kiểm chứng: Ma trận Eisenhower, Pomodoro, time-blocking và review tuần.</p>',
    sections: [
      {
        title: 'Phương pháp',
        lessons: [
          { t: 'document', title: 'Ma trận Eisenhower', dur: 8,
            content: '<p>Chia việc theo 2 trục <b>Quan trọng</b> và <b>Khẩn cấp</b>:</p><ol><li>Quan trọng & khẩn cấp: làm ngay.</li><li>Quan trọng & không khẩn cấp: lên lịch.</li><li>Không quan trọng & khẩn cấp: uỷ thác.</li><li>Không quan trọng & không khẩn cấp: loại bỏ.</li></ol>' },
          { t: 'video', title: 'Kỹ thuật Pomodoro', dur: 6, video: VIDEO,
            content: '<p>Làm việc tập trung 25 phút, nghỉ 5 phút. Sau 4 phiên, nghỉ dài 15–30 phút.</p>' },
          { t: 'document', title: 'Lập kế hoạch tuần', dur: 8,
            content: '<p>Cuối mỗi tuần dành 30 phút: nhìn lại việc đã làm, chọn 3 mục tiêu quan trọng nhất cho tuần tới và chặn lịch (time-block) cho chúng.</p>' },
          { t: 'quiz', title: 'Bài kiểm tra cuối khoá', dur: 10 },
        ],
      },
    ],
    exam: {
      title: 'Kiểm tra Quản lý thời gian', duration: 10, max_attempts: 5, pass: 6,
      questions: [
        { t: 'single', q: 'Theo ma trận Eisenhower, việc "Quan trọng nhưng không khẩn cấp" nên được xử lý thế nào?',
          o: ['Làm ngay', '*Lên lịch để làm', 'Uỷ thác', 'Loại bỏ'] },
        { t: 'single', q: 'Một phiên Pomodoro tiêu chuẩn kéo dài bao lâu?', o: ['10 phút', '*25 phút', '45 phút', '60 phút'] },
        { t: 'tf', q: 'Làm nhiều việc cùng lúc (multitasking) giúp tăng năng suất với công việc cần tập trung cao.', a: false },
        { t: 'multiple', q: 'Hoạt động nào nên có trong buổi review cuối tuần? (Chọn 2 đáp án đúng)',
          o: ['*Nhìn lại việc đã hoàn thành', 'Trả lời toàn bộ email tồn đọng', '*Chọn mục tiêu ưu tiên cho tuần tới', 'Dọn dẹp màn hình desktop'] },
        { t: 'single', q: '"Time-blocking" nghĩa là gì?',
          o: ['Chặn mạng xã hội', '*Đặt khung giờ cố định trong lịch cho từng việc', 'Làm thêm giờ', 'Họp liên tục'] },
        { t: 'text', q: 'Ma trận ưu tiên chia công việc theo "Quan trọng" và "Khẩn cấp" mang tên vị tổng thống Mỹ nào?', a: ['eisenhower'] },
        { t: 'tf', q: 'Việc không quan trọng và không khẩn cấp nên được loại bỏ hoặc hạn chế tối đa.', a: true },
        { t: 'single', q: 'Sau 4 phiên Pomodoro, bạn nên làm gì?', o: ['Làm tiếp không nghỉ', '*Nghỉ dài 15–30 phút', 'Kết thúc ngày làm việc', 'Nghỉ 1 phút'] },
      ],
    },
  },
  {
    code: 'EXCEL-101', slug: 'excel-co-ban', category: 'tin-hoc-van-phong', required: false, color: '#15803d',
    title: 'Excel cơ bản cho công việc',
    summary: 'Hàm thông dụng, định dạng dữ liệu và biểu đồ cho báo cáo hằng ngày.',
    description: '<p>Từ con số 0 đến tự tin làm bảng tính, dùng hàm SUM, AVERAGE, IF, VLOOKUP/XLOOKUP và vẽ biểu đồ.</p>',
    sections: [
      {
        title: 'Làm quen',
        lessons: [
          { t: 'video', title: 'Giao diện và thao tác cơ bản', dur: 10, video: VIDEO,
            content: '<p>Workbook, worksheet, ô (cell), vùng (range), thanh công thức và các phím tắt hay dùng: <code>Ctrl + Arrow</code>, <code>Ctrl + Shift + L</code>.</p>' },
        ],
      },
      {
        title: 'Hàm & biểu đồ',
        lessons: [
          { t: 'document', title: 'Các hàm thông dụng', dur: 15,
            content: '<ul><li><code>=SUM(A1:A10)</code>: tính tổng</li><li><code>=AVERAGE(B2:B20)</code>: trung bình</li><li><code>=IF(C2>=5,"Đạt","Không đạt")</code>: điều kiện</li><li><code>=VLOOKUP(mã, bảng, cột, FALSE)</code>: tra cứu</li></ul>' },
          { t: 'document', title: 'Định dạng có điều kiện và biểu đồ', dur: 10,
            content: '<p>Dùng Conditional Formatting để làm nổi bật giá trị bất thường; chọn biểu đồ cột để so sánh, đường để thể hiện xu hướng, tròn cho tỷ trọng (≤ 5 phần).</p>' },
          { t: 'quiz', title: 'Bài kiểm tra cuối khoá', dur: 15 },
        ],
      },
    ],
    exam: {
      title: 'Kiểm tra Excel cơ bản', duration: 15, max_attempts: 3, pass: 6,
      questions: [
        { t: 'single', q: 'Hàm nào dùng để tính tổng vùng A1:A10?', o: ['=COUNT(A1:A10)', '*=SUM(A1:A10)', '=TOTAL(A1:A10)', '=ADD(A1:A10)'] },
        { t: 'single', q: 'Công thức =IF(B2>=5,"Đạt","Không đạt") trả về gì khi B2 = 4?', o: ['Đạt', '*Không đạt', '4', 'Lỗi #VALUE!'] },
        { t: 'tf', q: 'Tham số cuối FALSE trong VLOOKUP nghĩa là tìm kiếm khớp chính xác.', a: true },
        { t: 'multiple', q: 'Những hàm nào dùng để tra cứu dữ liệu? (Chọn 2 đáp án đúng)', o: ['*VLOOKUP', 'SUM', '*XLOOKUP', 'ROUND'] },
        { t: 'single', q: 'Biểu đồ nào phù hợp nhất để thể hiện xu hướng doanh thu theo tháng?', o: ['Biểu đồ tròn', '*Biểu đồ đường', 'Biểu đồ phân tán', 'Bảng số'] },
        { t: 'text', q: 'Ký hiệu nào dùng để cố định ô tuyệt đối trong công thức (ví dụ A1 thành ...A...1)?', a: ['$'] },
        { t: 'single', q: 'Phím tắt bật/tắt bộ lọc (Filter) nhanh là gì?', o: ['Ctrl + F', '*Ctrl + Shift + L', 'Alt + F4', 'Ctrl + P'] },
        { t: 'tf', q: 'Hàm AVERAGE bỏ qua các ô trống khi tính trung bình.', a: true },
      ],
    },
  },
  {
    code: 'AI-101', slug: 'ung-dung-ai-tao-sinh', category: 'cong-nghe-so', required: false, color: '#0891b2',
    title: 'Ứng dụng AI tạo sinh trong công việc',
    summary: 'Viết prompt hiệu quả, kiểm chứng kết quả và dùng AI có trách nhiệm.',
    description: '<p>Làm quen với các công cụ AI tạo sinh, cách viết yêu cầu rõ ràng và những lưu ý về bảo mật dữ liệu khi sử dụng.</p>',
    sections: [
      {
        title: 'Bắt đầu với AI',
        lessons: [
          { t: 'video', title: 'AI tạo sinh là gì?', dur: 7, video: VIDEO,
            content: '<p>AI tạo sinh tạo ra văn bản, hình ảnh, mã nguồn... từ mô tả bằng ngôn ngữ tự nhiên. Nó mạnh nhưng có thể "bịa" thông tin – luôn kiểm chứng.</p>' },
          { t: 'document', title: 'Viết prompt hiệu quả', dur: 10,
            content: '<p>Một prompt tốt gồm: <b>bối cảnh</b>, <b>nhiệm vụ</b>, <b>định dạng đầu ra</b> và <b>ví dụ</b>. Ví dụ: "Bạn là chuyên viên nhân sự. Viết email mời phỏng vấn, giọng lịch sự, dưới 120 từ, có 3 khung giờ để chọn."</p>' },
          { t: 'document', title: 'Dùng AI có trách nhiệm', dur: 6,
            content: '<ul><li>Không đưa dữ liệu mật, dữ liệu cá nhân khách hàng vào công cụ chưa được phê duyệt.</li><li>Kiểm chứng số liệu, trích dẫn.</li><li>Ghi rõ khi nội dung có sự hỗ trợ của AI nếu quy định yêu cầu.</li></ul>' },
          { t: 'quiz', title: 'Bài kiểm tra cuối khoá', dur: 10 },
        ],
      },
    ],
    exam: {
      title: 'Kiểm tra AI tạo sinh', duration: 10, max_attempts: 3, pass: 7,
      questions: [
        { t: 'multiple', q: 'Một prompt tốt nên có những thành phần nào? (Chọn 3 đáp án đúng)', o: ['*Bối cảnh', '*Nhiệm vụ cụ thể', 'Càng ngắn càng tốt, không cần chi tiết', '*Định dạng đầu ra mong muốn'] },
        { t: 'tf', q: 'Kết quả do AI tạo ra luôn chính xác nên không cần kiểm tra lại.', a: false },
        { t: 'single', q: 'Dữ liệu nào KHÔNG nên đưa vào công cụ AI công cộng chưa được phê duyệt?', o: ['Đoạn văn mẫu tự viết', '*Danh sách khách hàng kèm số điện thoại', 'Câu hỏi kiến thức chung', 'Dàn ý bài thuyết trình công khai'] },
        { t: 'single', q: 'Hiện tượng AI tạo ra thông tin nghe hợp lý nhưng sai sự thật gọi là gì?', o: ['Overfitting', '*Hallucination (ảo giác)', 'Caching', 'Phishing'] },
        { t: 'tf', q: 'Cung cấp ví dụ mẫu trong prompt thường giúp AI trả lời đúng định dạng hơn.', a: true },
        { t: 'single', q: 'Prompt nào rõ ràng nhất?', o: ['Viết email', 'Viết email hay hay', '*Viết email mời họp dự án X, giọng lịch sự, dưới 100 từ, đề xuất 2 khung giờ', 'Email họp'] },
      ],
    },
  },
  {
    code: 'COMM-201', slug: 'giao-tiep-thuyet-trinh', category: 'ky-nang-mem', required: false, color: '#ea580c',
    title: 'Giao tiếp & thuyết trình chuyên nghiệp',
    summary: 'Cấu trúc thông điệp, kể chuyện và tự tin trước đám đông.',
    description: '<p>Làm chủ cấu trúc thông điệp, kỹ thuật kể chuyện và ngôn ngữ cơ thể khi thuyết trình.</p>',
    sections: [
      {
        title: 'Thuyết trình',
        lessons: [
          { t: 'document', title: 'Cấu trúc thông điệp: Kim tự tháp Minto', dur: 8,
            content: '<p>Nói kết luận trước, sau đó đưa ra 3 luận điểm hỗ trợ, mỗi luận điểm có dữ liệu minh hoạ.</p>' },
          { t: 'video', title: 'Ngôn ngữ cơ thể khi thuyết trình', dur: 9, video: VIDEO,
            content: '<p>Giao tiếp bằng mắt, tư thế mở, dùng tay minh hoạ và ngắt nghỉ đúng lúc.</p>' },
        ],
      },
    ],
  },
  {
    code: 'BIZ-101', slug: 'tu-duy-khach-hang-trung-tam', category: 'kinh-doanh', required: false, color: '#db2777',
    title: 'Tư duy lấy khách hàng làm trung tâm',
    summary: 'Hiểu hành trình khách hàng và tạo trải nghiệm vượt mong đợi.',
    description: '<p>Bản đồ hành trình khách hàng, điểm chạm và cách đo lường mức độ hài lòng (CSAT, NPS).</p>',
    sections: [
      {
        title: 'Khách hàng',
        lessons: [
          { t: 'document', title: 'Bản đồ hành trình khách hàng', dur: 10, content: '<p>Liệt kê các giai đoạn: Nhận biết → Cân nhắc → Mua → Sử dụng → Trung thành, và cảm xúc của khách ở mỗi điểm chạm.</p>' },
          { t: 'document', title: 'Đo lường trải nghiệm: CSAT & NPS', dur: 8, content: '<p>NPS hỏi: "Bạn có sẵn lòng giới thiệu chúng tôi cho bạn bè không?" thang 0–10. NPS = %Promoters (9–10) − %Detractors (0–6).</p>' },
        ],
      },
    ],
  },
  {
    code: 'DATA-101', slug: 'nhap-mon-phan-tich-du-lieu', category: 'cong-nghe-so', required: false, color: '#4f46e5',
    title: 'Nhập môn phân tích dữ liệu',
    summary: 'Đặt câu hỏi đúng, làm sạch dữ liệu và trình bày insight.',
    description: '<p>Quy trình phân tích dữ liệu 5 bước và những lỗi phổ biến khi đọc số liệu.</p>',
    sections: [
      {
        title: 'Phân tích dữ liệu',
        lessons: [
          { t: 'video', title: 'Quy trình phân tích 5 bước', dur: 10, video: VIDEO, content: '<p>Hỏi → Thu thập → Làm sạch → Phân tích → Trình bày.</p>' },
          { t: 'document', title: 'Tương quan không phải nhân quả', dur: 7, content: '<p>Hai chỉ số cùng tăng không có nghĩa cái này gây ra cái kia. Hãy tìm biến ẩn và kiểm chứng bằng thí nghiệm khi có thể.</p>' },
          { t: 'document', title: 'Kể chuyện bằng dữ liệu', dur: 8, content: '<p>Một biểu đồ – một thông điệp. Đặt tiêu đề biểu đồ là kết luận, không phải mô tả.</p>' },
        ],
      },
    ],
  },
];

const days = (n) => new Date(Date.now() + n * 86400000);

export const standaloneExams = [
  {
    kind: 'required', tag: 'An toàn thông tin',
    title: 'Kiểm tra An toàn thông tin định kỳ 2026',
    description: 'Kỳ kiểm tra bắt buộc dành cho toàn bộ nhân viên. Điểm đạt 8/10.',
    open_at: days(-3), close_at: days(14), duration: 20, max_attempts: 2, pass: 8, shuffle: true, show_review: 'after_close',
    questions: [
      { t: 'single', q: 'Bạn nhận được tin nhắn: "Tài khoản của bạn sẽ bị khoá, bấm vào link để xác minh". Nên làm gì?', o: ['Bấm link và đăng nhập', '*Không bấm, tự truy cập trang chính thức hoặc hỏi bộ phận CNTT', 'Chuyển tiếp cho bạn bè hỏi ý kiến', 'Trả lời tin nhắn'] },
      { t: 'tf', q: 'Chụp màn hình dữ liệu khách hàng gửi qua ứng dụng chat cá nhân là vi phạm quy định bảo mật.', a: true },
      { t: 'multiple', q: 'Những hành vi nào làm tăng rủi ro mất dữ liệu? (Chọn 2 đáp án đúng)', o: ['*Lưu mật khẩu trong file text trên desktop', 'Bật xác thực 2 lớp', '*Dùng phần mềm bẻ khoá (crack)', 'Cập nhật hệ điều hành'] },
      { t: 'single', q: 'Khi nghi ngờ máy tính bị nhiễm mã độc, việc đầu tiên nên làm là gì?', o: ['Tiếp tục làm việc bình thường', '*Ngắt kết nối mạng và báo bộ phận CNTT', 'Tự cài phần mềm diệt virus lậu', 'Tắt máy và về nhà'] },
      { t: 'single', q: 'Thời điểm tốt nhất để cập nhật bản vá bảo mật là khi nào?', o: ['Cuối năm', '*Càng sớm càng tốt sau khi bản vá được phát hành', 'Khi máy chạy chậm', 'Không cần cập nhật'] },
      { t: 'text', q: 'Hình thức tấn công giả mạo email/tin nhắn để lừa lấy thông tin được gọi bằng thuật ngữ tiếng Anh nào?', a: ['phishing'] },
      { t: 'tf', q: 'Chia sẻ tài khoản đăng nhập hệ thống nội bộ cho đồng nghiệp dùng chung là được phép nếu cùng phòng.', a: false },
      { t: 'single', q: 'Mức phân loại nào phù hợp cho bảng lương nhân viên?', o: ['Công khai', 'Nội bộ', '*Mật / hạn chế', 'Không cần phân loại'] },
    ],
  },
  {
    kind: 'required', tag: 'Quy định',
    title: 'Kiểm tra Quy tắc ứng xử nơi làm việc 2026',
    description: 'Đánh giá hiểu biết về quy tắc ứng xử và môi trường làm việc tôn trọng.',
    open_at: days(-1), close_at: days(30), duration: 15, max_attempts: 3, pass: 7,
    questions: [
      { t: 'single', q: 'Bạn chứng kiến đồng nghiệp bị trêu chọc xúc phạm nhiều lần. Bạn nên làm gì?', o: ['Im lặng vì không liên quan', '*Báo cho quản lý hoặc kênh tiếp nhận phản ánh của công ty', 'Đăng lên mạng xã hội', 'Tham gia trêu cho vui'] },
      { t: 'tf', q: 'Nhận quà có giá trị lớn từ nhà cung cấp đang tham gia đấu thầu là chấp nhận được.', a: false },
      { t: 'multiple', q: 'Hành vi nào thể hiện sự tôn trọng trong cuộc họp? (Chọn 2 đáp án đúng)', o: ['*Đúng giờ', 'Dùng điện thoại riêng liên tục', '*Không ngắt lời người khác', 'Bỏ về giữa chừng không báo'] },
      { t: 'single', q: '"Xung đột lợi ích" xảy ra khi nào?', o: ['Hai phòng ban có ý kiến khác nhau', '*Lợi ích cá nhân có thể ảnh hưởng đến quyết định công việc', 'Nhân viên nghỉ phép', 'Công ty có lãi'] },
      { t: 'tf', q: 'Khi không chắc một hành động có vi phạm quy tắc hay không, nên hỏi ý kiến quản lý hoặc bộ phận pháp chế.', a: true },
      { t: 'single', q: 'Thông tin nội bộ chưa công bố có được chia sẻ với người thân không?', o: ['Được, nếu người thân hứa giữ bí mật', '*Không được', 'Được, nếu không có lợi ích tài chính', 'Tuỳ trường hợp'] },
    ],
  },
  {
    kind: 'practice', tag: 'Tiếng Anh',
    title: 'Ôn tập Tiếng Anh công sở – Đề 1',
    description: 'Từ vựng & ngữ pháp thường gặp trong email, cuộc họp.',
    duration: 20, max_attempts: 999, pass: 5,
    questions: [
      { t: 'single', q: 'Choose the best word: "Please find ______ the report for Q3."', o: ['attach', '*attached', 'attaching', 'attachment'] },
      { t: 'single', q: '"Could we ______ the meeting to Friday?"', o: ['postpone to', '*reschedule', 'delay off', 'cancel to'] },
      { t: 'single', q: '"I look forward to ______ from you."', o: ['hear', '*hearing', 'heard', 'be heard'] },
      { t: 'tf', q: '"ASAP" stands for "As Soon As Possible".', a: true },
      { t: 'single', q: 'Từ nào đồng nghĩa với "deadline"?', o: ['Start date', '*Due date', 'Holiday', 'Budget'] },
      { t: 'text', q: 'Điền từ: "Thank you ______ your quick reply." (1 từ)', a: ['for'] },
      { t: 'multiple', q: 'Những câu nào phù hợp để kết thúc email trang trọng? (Chọn 2)', o: ['*Best regards,', 'See ya!', '*Kind regards,', 'Bye bye'] },
      { t: 'single', q: '"FYI" nghĩa là gì?', o: ['For your interest', '*For your information', 'Find your issue', 'Follow your instruction'] },
    ],
  },
  {
    kind: 'practice', tag: 'Tiếng Anh',
    title: 'Ôn tập Tiếng Anh công sở – Đề 2',
    description: 'Luyện đọc hiểu tình huống họp và thuyết trình.',
    duration: 15, max_attempts: 999, pass: 5,
    questions: [
      { t: 'single', q: '"Let\'s ______ the main points before we finish."', o: ['*go over', 'go off', 'go out', 'go away'] },
      { t: 'single', q: '"The project is ______ schedule; we will finish early."', o: ['behind', '*ahead of', 'under', 'over'] },
      { t: 'tf', q: '"Agenda" là danh sách các nội dung sẽ thảo luận trong cuộc họp.', a: true },
      { t: 'single', q: '"I\'m afraid I can\'t make it" nghĩa là:', o: ['Tôi sợ hãi', '*Tôi e là không tham dự được', 'Tôi không làm được sản phẩm', 'Tôi sẽ đến muộn'] },
      { t: 'text', q: 'Từ viết tắt "EOD" là End Of ______ (1 từ tiếng Anh)', a: ['day'] },
      { t: 'single', q: 'Chọn câu đúng ngữ pháp:', o: ['She don\'t attend the meeting.', '*She doesn\'t attend the meeting.', 'She not attend the meeting.', 'She doesn\'t attends the meeting.'] },
    ],
  },
  {
    kind: 'practice', tag: 'Tin học',
    title: 'Ôn tập Tin học văn phòng',
    description: 'Word, Excel, PowerPoint – các thao tác hay dùng.',
    duration: 15, max_attempts: 999, pass: 5,
    questions: [
      { t: 'single', q: 'Phím tắt để lưu tài liệu trong Word là gì?', o: ['Ctrl + P', '*Ctrl + S', 'Ctrl + N', 'Ctrl + W'] },
      { t: 'single', q: 'Trong PowerPoint, phím nào để trình chiếu từ slide đầu tiên?', o: ['F1', '*F5', 'F7', 'F12'] },
      { t: 'tf', q: 'Ctrl + Z dùng để hoàn tác thao tác vừa thực hiện.', a: true },
      { t: 'single', q: 'Hàm COUNTIF dùng để làm gì?', o: ['Tính tổng có điều kiện', '*Đếm số ô thoả điều kiện', 'Tìm giá trị lớn nhất', 'Nối chuỗi'] },
      { t: 'multiple', q: 'Định dạng nào là file bảng tính? (Chọn 2)', o: ['*.xlsx', '.docx', '*.csv', '.pptx'] },
      { t: 'text', q: 'Phím tắt sao chép (copy) là Ctrl + ? (1 ký tự)', a: ['c'] },
    ],
  },
];

export const demoReviews = [
  'Nội dung ngắn gọn, dễ áp dụng.',
  'Bài kiểm tra sát nội dung, rất hữu ích.',
  'Video hay, mong có thêm ví dụ thực tế.',
  'Khoá học bổ ích cho người mới.',
  'Giảng giải rõ ràng.',
  null,
];
