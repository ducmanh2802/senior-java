// TOEIC L&R đề 3 — Part 7 (câu 147–200, 54 câu).
// 10 đoạn đơn (147–175, 29 câu), 2 đoạn kép (176–185, 5 câu/đoạn), 3 đoạn ba (186–200, 5 câu/đoạn).
// ≥2 câu insert-sentence (150, 159); ≥2 đoạn text message/online chat có câu "what does X mean" (163, 166);
// ≥4 câu cross-reference (178, 180, 183, 185, 188, 193, 195, 198, 199).
// Nội dung tự viết, bám format ETS mới (2024–2026), không chép từ sách ETS / đề thi thật; không trùng đề 1, 2.
// Đáp án rải đều: A 13, B 16, C 13, D 12 (tối đa 29.6% < 35%).
(window.TOEIC_LR = window.TOEIC_LR || []).push(
  // ======================= ĐOẠN ĐƠN — câu 147–175 =======================
  // ---- UNIT 01 (email) — câu 147–149 ----
  {
    id: 'lr3-p7-01', test: 3, part: 7,
    passages: [
      { kind: 'email', title: 'Company Anniversary Celebration', text: `Subject: 20th Anniversary Celebration

Dear Colleagues,

This November marks our company's twentieth anniversary. To celebrate this milestone, we are planning a company-wide event on Friday, November 22, starting at 4:00 p.m. in the Riverside Hall.

The evening will include a brief retrospective presentation, dinner catered by Green Leaf Catering, and a recognition ceremony for employees with ten, fifteen, and twenty years of service. A live band will perform after dinner.

Spouses and partners are welcome to attend. Please RSVP by November 8 using the online form so we can finalize the headcount for catering.

We look forward to celebrating with all of you.

Best regards,
Executive Team` },
    ],
    questions: [
      { n: 147, q: "What is the main purpose of the email?", type: 'main-idea', answer: 1,
        options: ["To announce a new product line", "To invite employees to an anniversary celebration", "To announce changes to the recognition program", "To request volunteers for event planning"],
        explain: `Đáp án đúng (B): cả email xoay quanh việc "we are planning a company-wide event" và "We look forward to celebrating with all of you", tức mời nhân viên tham dự lễ kỷ niệm. (A) không có sản phẩm mới (bẫy suy diễn). (C) chương trình ghi nhận vẫn như cũ (bẫy suy diễn). (D) không xin tình nguyện viên (bẫy bịa).` },
      { n: 148, q: "When will the event take place?", type: 'detail', answer: 2,
        options: ["November 8 at 4:00 p.m.", "November 15 at 6:00 p.m.", "November 22 at 4:00 p.m.", "November 30 at 5:00 p.m."],
        explain: `Đáp án đúng (C): câu "on Friday, November 22, starting at 4:00 p.m." nêu rõ ngày giờ. (A) 8/11 là hạn RSVP (bẫy nhầm mốc). (B), (D) không được nêu (bẫy bịa).` },
      { n: 149, q: "Who is being recognized at the ceremony?", type: 'detail', answer: 3,
        options: ["All new hires from this year", "Employees who completed a certification", "Department managers only", "Employees with ten, fifteen, and twenty years of service"],
        explain: `Đáp án đúng (D): câu "a recognition ceremony for employees with ten, fifteen, and twenty years of service" nêu rõ đối tượng được ghi nhận. (A), (B), (C) không khớp (bẫy bịa/suy diễn).` },
    ],
    vi: `Chủ đề: Lễ kỷ niệm 20 năm thành lập. Kính gửi các đồng nghiệp, tháng Mười Một năm nay đánh dấu lễ kỷ niệm hai mươi năm của công ty. Để kỷ niệm cột mốc này, chúng tôi đang tổ chức sự kiện toàn công ty vào thứ Sáu, ngày 22 tháng 11, bắt đầu lúc 4 giờ chiều tại Riverside Hall. Buổi tối bao gồm bài trình bày nhìn lại quá khứ, bữa tối do Green Leaf Catering phục vụ, và lễ ghi nhận nhân viên có thâm niên mười, mười lăm, và hai mươi năm. Một ban nhạc trực tiếp sẽ biểu diễn sau bữa tối. Vợ/chồng/người yêu được mời tham dự. Vui lòng xác nhận tham dự trước ngày 8 tháng 11 qua biểu mẫu trực tuyến để chúng tôi hoàn tất số lượng cho ăn uống. Mong được ăn mừng cùng tất cả các bạn.`,
    vocab: ['milestone – cột mốc', 'retrospective – nhìn lại quá khứ', 'catering – dịch vụ ăn uống', 'RSVP – xác nhận tham dự']
  },

  // ---- UNIT 02 (article, insert-sentence 151) — câu 150–152 ----
  {
    id: 'lr3-p7-02', test: 3, part: 7,
    passages: [
      { kind: 'article', title: 'Study Finds Benefits of Hybrid Work Model', text: `A recent study by the Center for Workplace Research examined productivity data from fifty companies that adopted a hybrid schedule. [1] The researchers found that employees working three days in the office and two days remotely reported higher job satisfaction.

Teams that met in person for collaborative tasks on office days completed projects faster than fully remote teams. [2] However, the study also noted that clear communication protocols are essential for the model to succeed.

Companies without structured check-ins saw a decline in coordination after six months. [3] The authors recommend weekly team syncs and shared digital workspaces.

[4] The full report is available on the center's website.` },
    ],
    questions: [
      { n: 150, q: "In which position marked [1]-[4] should this sentence be inserted? 'The hybrid group also took fewer sick days than either fully remote or fully on-site workers.'", type: 'insert-sentence', answer: 1,
        options: ["[1]", "[2]", "[3]", "[4]"],
        explain: `Đáp án đúng (B, vị trí [2]): câu chèn nói nhóm lai nghỉ ốm ít hơn, nối tiếp tự nhiên sau "higher job satisfaction" (hài lòng hơn) và trước "Teams that met in person..." (nhóm gặp trực tiếp), mở rộng lợi ích sức khỏe. (A) [1] đứng trước số liệu, lạc mạch. (C) [3] ở đoạn đề xuất, không hợp. (D) [4] ở câu kết, sai mạch (bẫy vị trí).` },
      { n: 151, q: "What did the study find about hybrid teams?", type: 'detail', answer: 0,
        options: ["They reported higher job satisfaction", "They worked longer hours", "They preferred fully remote work", "They had more meetings"],
        explain: `Đáp án đúng (A): câu "employees working three days in the office and two days remotely reported higher job satisfaction" nêu rõ nhóm lai hài lòng hơn. (B) không nhắc làm lâu hơn (bẫy bịa). (C) ngược với mô hình lai (bẫy trái nghĩa). (D) không nhắc số lượng họp (bẫy bịa).` },
      { n: 152, q: "What do the authors recommend for successful hybrid work?", type: 'detail', answer: 2,
        options: ["Monthly all-hands meetings", "Daily status emails", "Weekly team syncs and shared digital workspaces", "Quarterly performance reviews"],
        explain: `Đáp án đúng (C): câu "The authors recommend weekly team syncs and shared digital workspaces" nêu đề xuất cụ thể. (A) không phải all-hands hàng tháng (bẫy bịa). (B) không phải email hằng ngày (bẫy bịa). (D) không phải rà soát quý (bẫy bịa).` },
    ],
    vi: `Một nghiên cứu gần đây của Trung tâm Nghiên cứu Nơi Làm Việc đã kiểm tra dữ liệu năng suất từ năm mươi công ty áp dụng lịch trình lai. Các nhà nghiên cứu thấy rằng nhân viên làm ba ngày ở văn phòng và hai ngày từ xa báo cáo hài lòng về công việc hơn. Các nhóm gặp trực tiếp cho các tác vụ cộng tác vào ngày ở văn phòng hoàn thành dự án nhanh hơn nhóm hoàn toàn từ xa. Tuy nhiên, nghiên cứu cũng lưu ý rằng các giao thức giao tiếp rõ ràng là thiết yếu để mô hình thành công. Các công ty không có các buổi kiểm tra có cấu trúc thấy sự giảm sút phối hợp sau sáu tháng. Các tác giả khuyên nên có buổi đồng bộ nhóm hàng tuần và không gian làm việc số chung. Báo cáo đầy đủ có trên trang web của trung tâm.`,
    vocab: ['hybrid – lai/hỗn hợp', 'productivity – năng suất', 'protocol – giao thức', 'coordination – phối hợp']
  },

  // ---- UNIT 03 (notice) — câu 153–155 ----
  {
    id: 'lr3-p7-03', test: 3, part: 7,
    passages: [
      { kind: 'notice', title: 'Parking Lot Resurfacing Schedule', text: `Please be advised that the main parking lot will be resurfaced in two phases to minimize disruption.

Phase 1: The north section (spaces 1–120) will be closed from Monday, June 10, through Wednesday, June 12. During this time, employees who normally park there should use the overflow lot on Oak Street.

Phase 2: The south section (spaces 121–250) will be closed from Thursday, June 13, through Saturday, June 15. The north section will reopen on Thursday morning.

All work is weather-dependent. If rain delays the project, updates will be posted on the intranet and sent via email. We appreciate your patience during this improvement.` },
    ],
    questions: [
      { n: 153, q: "Which parking spaces are affected in Phase 1?", type: 'detail', answer: 0,
        options: ["Spaces 1–120 in the north section", "Spaces 121–250 in the south section", "All spaces 1–250", "Only handicap spaces"],
        explain: `Đáp án đúng (A): câu "The north section (spaces 1–120) will be closed" nêu rõ dải số. (B) là giai đoạn 2 (bẫy nhầm giai đoạn). (C) không đóng cả hai cùng lúc (bẫy suy diễn). (D) không nhắc chỗ khuyết tật (bẫy bịa).` },
      { n: 154, q: "Where should employees park during Phase 1?", type: 'detail', answer: 2,
        options: ["The south section", "The visitor drop-off zone", "The overflow lot on Oak Street", "Any available street parking"],
        explain: `Đáp án đúng (C): câu "should use the overflow lot on Oak Street" chỉ rõ bãi dự phòng. (A) khu vực nam vẫn mở nhưng dành cho người khác (bẫy nhầm). (B), (D) không được hướng dẫn (bẫy bịa).` },
      { n: 155, q: "How will employees be notified if the schedule changes due to rain?", type: 'detail', answer: 1,
        options: ["By phone call from security", "Updates posted on the intranet and sent via email", "A notice on the parking lot gate", "Through department managers"],
        explain: `Đáp án đúng (B): câu "updates will be posted on the intranet and sent via email" nêu kênh thông báo. (A) không gọi điện (bẫy bịa). (C) không biển báo cổng (bẫy bịa). (D) không qua quản lý phòng (bẫy bịa).` },
    ],
    vi: `Xin thông báo rằng bãi đỗ xe chính sẽ được trải lại mặt đường theo hai giai đoạn để giảm thiểu phiền toái. Giai đoạn 1: Khu vực Bắc (chỗ 1–120) sẽ đóng từ thứ Hai, ngày 10 tháng 6, đến thứ Tư, ngày 12 tháng 6. Trong lúc này, nhân viên thường đỗ ở đó hãy dùng bãi dự phòng ở đường Oak. Giai đoạn 2: Khu vực Nam (chỗ 121–250) sẽ đóng từ thứ Năm, ngày 13 tháng 6, đến thứ Bảy, ngày 15 tháng 6. Khu vực Bắc sẽ mở lại sáng thứ Năm. Tất cả công việc phụ thuộc thời tiết. Nếu mưa làm chậm, cập nhật sẽ đăng trên intranet và gửi qua email. Cảm ơn sự kiên nhẫn của các bạn.`,
    vocab: ['resurfaced – trải lại mặt đường', 'phase – giai đoạn', 'overflow lot – bãi dự phòng', 'weather-dependent – phụ thuộc thời tiết']
  },

  // ---- UNIT 04 (advertisement) — câu 156–158 ----
  {
    id: 'lr3-p7-04', test: 3, part: 7,
    passages: [
      { kind: 'advertisement', title: 'Apex Professional Development — Fall Courses', text: `Advance your career with Apex Professional Development's fall semester courses, starting September 9. We offer evening and weekend classes in Project Management, Data Analysis, Business Writing, and Leadership Essentials.

All courses are taught by industry practitioners with at least ten years of experience. Class sizes are capped at eighteen to ensure interactive learning. Participants receive a digital badge upon completion, verifiable on LinkedIn.

Early registration by August 15 saves fifteen percent. Group discounts are available for teams of three or more from the same organization. Visit apex-pd.com for full syllabus and enrollment.` },
    ],
    questions: [
      { n: 156, q: "What is the main purpose of the advertisement?", type: 'main-idea', answer: 3,
        options: ["To hire instructors for fall courses", "To announce a new campus opening", "To promote a job fair", "To attract professionals to development courses"],
        explain: `Đáp án đúng (D): toàn bài quảng cáo khóa học "fall semester courses" và mời "Visit apex-pd.com for full syllabus and enrollment", mục đích thu hút học viên. (A) không tuyển giảng viên (bẫy bịa). (B) không khai trương cơ sở (bẫy bịa). (C) không phải hội việc làm (bẫy suy diễn).` },
      { n: 157, q: "What is the maximum number of students per class?", type: 'detail', answer: 1,
        options: ["Twelve", "Eighteen", "Twenty-five", "Thirty"],
        explain: `Đáp án đúng (B): câu "Class sizes are capped at eighteen" nêu giới hạn mười tám. (A), (C), (D) sai số (bẫy số liệu).` },
      { n: 158, q: "What discount is offered for early registration?", type: 'detail', answer: 2,
        options: ["Five percent", "Ten percent", "Fifteen percent", "Twenty percent"],
        explain: `Đáp án đúng (C): câu "Early registration by August 15 saves fifteen percent" nêu giảm mười lăm phần trăm. (A), (B), (D) sai số (bẫy số liệu).` },
    ],
    vi: `Nâng cao sự nghiệp với các khóa học học kỳ thu của Apex Professional Development, bắt đầu ngày 9 tháng 9. Chúng tôi cung cấp các lớp buổi tối và cuối tuần về Quản lý Dự án, Phân tích Dữ liệu, Viết Thương mại, và Lãnh đạo Cốt Lõi. Tất cả khóa học do chuyên gia ngành dạy với ít nhất mười năm kinh nghiệm. Quy mô lớp tối đa mười tám người để đảm bảo học tập tương tác. Học viên nhận huy hiệu số khi hoàn thành, có thể xác thực trên LinkedIn. Đăng ký sớm trước 15 tháng 8 giảm mười lăm phần trăm. Giảm giá nhóm cho đội từ ba người trở lên cùng tổ chức. Truy cập apex-pd.com để xem chương trình chi tiết và đăng ký.`,
    vocab: ['syllabus – chương trình giảng dạy', 'enrollment – đăng ký', 'practitioner – chuyên gia thực hành', 'digital badge – huy hiệu số']
  },

  // ---- UNIT 05 (memo, insert-sentence 160) — câu 159–161 ----
  {
    id: 'lr3-p7-05', test: 3, part: 7,
    passages: [
      { kind: 'memo', title: 'Software License Renewal Reminder', text: `To: Department Heads
From: IT Procurement
Subject: Annual Software License Renewal

Our enterprise licenses for the DesignPro suite expire on September 30. [1] To avoid service interruption, renewal orders must be submitted by September 15.

This year the vendor is offering a two-year agreement with a five percent discount compared to annual renewal. [2] The two-year option also locks in the current price for the second year.

Please review your department's seat count and confirm whether you need the same number, more, or fewer licenses. [3] Completed forms should be returned to IT Procurement by September 10.

[4]` },
    ],
    questions: [
      { n: 159, q: "In which position marked [1]-[4] should this sentence be inserted? 'Late submissions may result in a temporary loss of access to the software.'", type: 'insert-sentence', answer: 3,
        options: ["[1]", "[2]", "[3]", "[4]"],
        explain: `Đáp án đúng (D, vị trí [4]): câu chèn cảnh báo mất truy cập tạm thời là hệ quả tự nhiên của việc nộp trễ, đặt ở cuối làm câu chốt. (A) [1] quá sớm, chưa nêu hạn nộp. (B) [2] ở đoạn ưu đãi 2 năm, lạc mạch. (C) [3] ngay trước "Completed forms", chưa dứt mạch (bẫy vị trí).` },
      { n: 160, q: "When do the current DesignPro licenses expire?", type: 'detail', answer: 1,
        options: ["August 31", "September 30", "October 15", "December 31"],
        explain: `Đáp án đúng (B): câu "expire on September 30" nêu ngày hết hạn. (A), (C), (D) không khớp (bẫy nhầm mốc/số liệu).` },
      { n: 161, q: "What is the benefit of the two-year agreement?", type: 'detail', answer: 0,
        options: ["A five percent discount and price lock for the second year", "Free upgrade to the next version", "Unlimited seats for all departments", "Priority technical support"],
        explain: `Đáp án đúng (A): câu "a two-year agreement with a five percent discount" và "locks in the current price for the second year" nêu hai lợi ích. (B) không nhắc nâng cấp (bẫy bịa). (C) không giới hạn chỗ (bẫy bịa). (D) không ưu tiên hỗ trợ (bẫy bịa).` },
    ],
    vi: `Gửi: Trưởng phòng. Từ: Mua sắm CNTT. Chủ đề: Gia hạn giấy phép phần mềm hàng năm. Giấy phép doanh nghiệp cho bộ DesignPro hết hạn ngày 30 tháng 9. Để tránh gián đoạn dịch vụ, đơn gia hạn phải nộp trước ngày 15 tháng 9. Năm nay nhà cung cấp đề nghị hợp đồng hai năm với giảm năm phần trăm so với gia hạn hàng năm. Lựa chọn hai năm cũng khóa giá năm thứ hai ở mức hiện tại. Vui lòng xem lại số lượng chỗ của phòng ban và xác nhận có cần cùng số lượng, nhiều hơn, hay ít hơn. Biểu mẫu hoàn tất gửi về Mua sắm CNTT trước ngày 10 tháng 9.`,
    vocab: ['enterprise license – giấy phép doanh nghiệp', 'renewal – gia hạn', 'seat count – số lượng chỗ/giấy phép', 'price lock – khóa giá']
  },

  // ---- UNIT 06 (text message chain, implied 163) — câu 162–163 ----
  {
    id: 'lr3-p7-06', test: 3, part: 7,
    passages: [
      { kind: 'text message chain', title: 'Text Messages', text: `Man: Did you get the updated slides for the 2 p.m. presentation?
Woman: Yes, but the file is too large to open on my phone.
Man: I will upload it to the shared drive. Check there in five minutes.
Woman: Thanks. The client asked for a last-minute change to the pricing slide.
Man: Understood. I will update it and sync the file.` },
    ],
    questions: [
      { n: 162, q: "Why can't the woman open the file on her phone?", type: 'detail', answer: 1,
        options: ["The file format is not supported", "The file is too large", "Her phone storage is full", "The file was corrupted"],
        explain: `Đáp án đúng (B): câu "the file is too large to open on my phone" nêu nguyên nhân trực tiếp. (A) không sai định dạng (bẫy bịa). (C) không nhắc bộ nhớ (bẫy bịa). (D) không hỏng file (bẫy bịa).` },
      { n: 163, q: "What does the man mean when he says, 'I will update it and sync the file'?", type: 'implied', answer: 2,
        options: ["He will delete the old file", "He will print the slides for the client", "He will edit the pricing slide and update the shared version", "He will send the file by email instead"],
        explain: `Đáp án đúng (C): "update it" (cập nhật nó — slide giá) và "sync the file" (đồng bộ file) nghĩa là sửa slide giá và cập nhật phiên bản chia sẻ. (A) không xóa (bẫy trái nghĩa). (B) không in (bẫy bịa). (D) không gửi email, đã upload lên shared drive (bẫy suy diễn).` },
    ],
    vi: `Nam: Bạn nhận được slide cập nhật cho buổi trình bày 2 giờ chưa? Nữ: Nhận rồi, nhưng file to quá mở trên điện thoại không được. Nam: Mình sẽ tải lên ổ chia sẻ. Kiểm tra đó sau năm phút. Nữ: Cảm ơn. Khách yêu cầu thay đổi slide giá phút chót. Nam: Hiểu rồi. Mình sẽ cập nhật và đồng bộ file.`,
    vocab: ['slides – slide/trang trình bày', 'shared drive – ổ chia sẻ', 'sync – đồng bộ', 'last-minute – phút chót']
  },

  // ---- UNIT 07 (online chat, implied 166) — câu 164–166 ----
  {
    id: 'lr3-p7-07', test: 3, part: 7,
    passages: [
      { kind: 'online chat', title: 'Online Chat — IT Help Desk', text: `Agent: Hello! How can I assist you today?
User: My laptop won't connect to the office Wi-Fi. It worked fine yesterday.
Agent: Have you tried restarting the laptop?
User: Yes, I restarted it twice. Still no connection.
Agent: Let me check your device status. I see your Wi-Fi certificate expired this morning. I can push a renewal remotely.
User: That would be great. How long will it take?
Agent: About two minutes. You will see a notification when it is done.` },
    ],
    questions: [
      { n: 164, q: "What is the user's problem?", type: 'detail', answer: 0,
        options: ["Laptop cannot connect to office Wi-Fi", "Laptop battery drains too fast", "Laptop screen is flickering", "Laptop keyboard is not working"],
        explain: `Đáp án đúng (A): câu "My laptop won't connect to the office Wi-Fi" nêu vấn đề. (B), (C), (D) không được nhắc (bẫy bịa).` },
      { n: 165, q: "What did the user already try?", type: 'detail', answer: 1,
        options: ["Reinstalling the Wi-Fi driver", "Restarting the laptop twice", "Using a different network", "Contacting the vendor"],
        explain: `Đáp án đúng (B): câu "I restarted it twice" nói đã khởi động lại hai lần. (A), (C), (D) không làm (bẫy bịa).` },
      { n: 166, q: "What does the agent mean when he says, 'I can push a renewal remotely'?", type: 'implied', answer: 3,
        options: ["The user must bring the laptop to the IT office", "The certificate cannot be renewed", "The user needs to buy a new certificate", "The agent will renew the certificate from the IT system"],
        explain: `Đáp án đúng (D): "push a renewal remotely" (đẩy gia hạn từ xa) nghĩa là nhân viên CNTT sẽ gia hạn chứng chỉ từ hệ thống mà không cần người dùng mang máy đi. (A) ngược với "remotely" (bẫy trái nghĩa). (B) "cannot" mâu thuẫn "can" (bẫy trái nghĩa). (C) không mua mới (bẫy bịa).` },
    ],
    vi: `Nhân viên: Chào! Tôi giúp gì được hôm nay? Người dùng: Laptop của tôi không kết nối được Wi-Fi văn phòng. Hôm qua còn tốt. Nhân viên: Bạn đã thử khởi động lại máy chưa? Người dùng: Khởi động lại hai lần rồi. Vẫn không kết nối. Nhân viên: Để tôi kiểm tra trạng thái thiết bị. Tôi thấy chứng chỉ Wi-Fi của bạn hết hạn sáng nay. Tôi có thể gia hạn từ xa. Người dùng: Tuyệt. Mất bao lâu? Nhân viên: Khoảng hai phút. Bạn sẽ thấy thông báo khi xong.`,
    vocab: ['certificate – chứng chỉ', 'expired – hết hạn', 'push – đẩy/gửi (từ xa)', 'remotely – từ xa']
  },

  // ---- UNIT 08 (letter) — câu 167–169 ----
  {
    id: 'lr3-p7-08', test: 3, part: 7,
    passages: [
      { kind: 'letter', title: 'Annual Performance Review Schedule', text: `Dear Team Members,

The annual performance review period will begin on October 1 and conclude on October 31. During this time, each employee will have a one-on-one meeting with their direct manager to discuss achievements, areas for growth, and goals for the coming year.

Please prepare a brief self-assessment using the template on the HR portal and submit it at least three business days before your scheduled meeting. Meeting slots can be booked through the calendar link sent separately.

If you have any questions about the process, please contact your HR business partner.

Sincerely,
Human Resources Department` },
    ],
    questions: [
      { n: 167, q: "When does the performance review period take place?", type: 'detail', answer: 2,
        options: ["September 1–30", "September 15 – October 15", "October 1–31", "November 1–30"],
        explain: `Đáp án đúng (C): câu "begin on October 1 and conclude on October 31" nêu rõ khoảng thời gian. (A), (B), (D) sai tháng/ngày (bẫy nhầm mốc).` },
      { n: 168, q: "What must employees submit before their meeting?", type: 'detail', answer: 0,
        options: ["A self-assessment using the HR portal template", "A list of all projects completed this year", "A peer feedback form", "An updated resume"],
        explain: `Đáp án đúng (A): câu "prepare a brief self-assessment using the template on the HR portal and submit it" nêu yêu cầu. (B), (C), (D) không được yêu cầu (bẫy bịa).` },
      { n: 169, q: "How many business days in advance must the self-assessment be submitted?", type: 'detail', answer: 3,
        options: ["One", "Two", "Three", "Five"],
        explain: `Đáp án đúng (D): câu "at least three business days before your scheduled meeting" nêu ba ngày làm việc. (A), (B), (C) sai số (bẫy số liệu).` },
    ],
    vi: `Kính gửi các thành viên nhóm, kỳ rà soát hiệu suất hằng năm sẽ bắt đầu ngày 1 tháng 10 và kết thúc ngày 31 tháng 10. Trong thời gian này, mỗi nhân viên sẽ có cuộc họp một-một với quản lý trực tiếp để thảo luận thành tích, lĩnh vực cần phát triển, và mục tiêu năm tới. Vui lòng chuẩn bị bản tự đánh giá ngắn theo mẫu trên cổng HR và nộp trước ít nhất ba ngày làm việc so với buổi họp đã xếp lịch. Các khung giờ họp có thể đặt qua liên kết lịch gửi riêng. Nếu có thắc mắc về quy trình, vui lòng liên hệ đối tác HR của bạn.`,
    vocab: ['performance review – rà soát hiệu suất', 'self-assessment – tự đánh giá', 'direct manager – quản lý trực tiếp', 'HR business partner – đối tác HR']
  },

  // ---- UNIT 09 (review) — câu 170–172 ----
  {
    id: 'lr3-p7-09', test: 3, part: 7,
    passages: [
      { kind: 'review', title: 'Customer Review — Hub Co-working Space', text: `I have been using Hub Co-working Space for six months as a freelance designer. The location is great, right next to the subway station, and the space is open 24/7 with keycard access.

The internet is fast and reliable, which is essential for my video calls. The private phone booths are a nice touch for taking calls without disturbing others. However, the community coffee runs out quickly in the morning, and the printer often jams.

Overall, it is a solid choice for freelancers who need a professional workspace, but the amenities could use more maintenance.` },
    ],
    questions: [
      { n: 170, q: "What does the reviewer like about the co-working space?", type: 'detail', answer: 1,
        options: ["The low monthly fee", "The convenient location and 24/7 access", "The free unlimited coffee", "The brand-new printer"],
        explain: `Đáp án đúng (B): câu "The location is great, right next to the subway station, and the space is open 24/7" cho thấy thích vị trí và truy cập 24/7. (A) không nhắc phí (bẫy bịa). (C) cà phê "runs out quickly" (bẫy trái nghĩa). (D) máy in "often jams" (bẫy trái nghĩa).` },
      { n: 171, q: "What is one complaint mentioned in the review?", type: 'detail', answer: 2,
        options: ["The internet is too slow", "The space closes at 6:00 p.m.", "The coffee runs out and the printer jams", "The phone booths are always occupied"],
        explain: `Đáp án đúng (C): câu "the community coffee runs out quickly in the morning, and the printer often jams" nêu phàn nàn. (A) internet "fast and reliable" (bẫy trái nghĩa). (B) "open 24/7" (bẫy trái nghĩa). (D) không nói buồng điện thoại bận (bẫy bịa).` },
      { n: 172, q: "For whom does the reviewer recommend the space?", type: 'inference', answer: 0,
        options: ["Freelancers who need a professional workspace", "Large teams needing private offices", "Students looking for a quiet study area", "Companies hosting client events"],
        explain: `Đáp án đúng (A): câu "it is a solid choice for freelancers who need a professional workspace" nói rõ đối tượng phù hợp. (B), (C), (D) không được nêu (bẫy bịa/suy diễn).` },
    ],
    vi: `Tôi đã dùng Hub Co-working Space sáu tháng với tư cách thiết kế tự do. Vị trí tuyệt vời, ngay cạnh gametro, và không gian mở 24/7 với thẻ từ. Internet nhanh và ổn định, thiết yếu cho các cuộc gọi video. Buồng điện thoại riêng là điểm cộng để gọi mà không làm phiền người khác. Tuy nhiên, cà phê chung thường hết sớm vào buổi sáng, và máy in thường kẹt. Nhìn chung, đây là lựa chọn tốt cho người tự do cần không gian làm việc chuyên nghiệp, nhưng tiện ích cần bảo trì nhiều hơn.`,
    vocab: ['freelancer – người tự do/nghề tự do', 'keycard access – truy cập thẻ từ', 'phone booth – buồng điện thoại', 'amenities – tiện ích']
  },

  // ---- UNIT 10 (invoice) — câu 173–175 ----
  {
    id: 'lr3-p7-10', test: 3, part: 7,
    passages: [
      { kind: 'invoice', title: 'Invoice — Meridian Marketing Agency', text: `Invoice Number: MMA-2024-045
Date: October 5
Bill To: Crescent Retail Group, 88 Harbor Boulevard

Description: Social media campaign management (Q3) — 4,500 dollars
Content creation: 15 posts, 5 videos — 2,800 dollars
Analytics report and strategy session — 1,200 dollars
Subtotal — 8,500 dollars
Discount (loyalty, 5%) — minus 425 dollars
Total due — 8,075 dollars

Payment is due within thirty days. Please reference the invoice number on all payments. Wire transfer details are on the attached page.` },
    ],
    questions: [
      { n: 173, q: "What is the subtotal before the discount?", type: 'detail', answer: 1,
        options: ["4,500 dollars", "8,500 dollars", "8,075 dollars", "2,800 dollars"],
        explain: `Đáp án đúng (B): dòng "Subtotal — 8,500 dollars" cho tổng trước giảm giá. (A) chỉ quản lý chiến dịch, (C) là tổng sau giảm, (D) chỉ tạo nội dung (bẫy chi tiết sai).` },
      { n: 174, q: "How much is the loyalty discount?", type: 'detail', answer: 3,
        options: ["200 dollars", "300 dollars", "400 dollars", "425 dollars"],
        explain: `Đáp án đúng (D): dòng "Discount (loyalty, 5%) — minus 425 dollars" nêu số tiền giảm. (A), (B), (C) sai số (bẫy số liệu).` },
      { n: 175, q: "What is the total amount due after the discount?", type: 'detail', answer: 0,
        options: ["8,075 dollars", "8,500 dollars", "8,925 dollars", "7,650 dollars"],
        explain: `Đáp án đúng (A): dòng "Total due — 8,075 dollars" cho tổng phải trả. (B) là subtotal, (C) là tổng cộng thêm, (D) là trừ sai (bẫy số liệu).` },
    ],
    vi: `Số hóa đơn: MMA-2024-045. Ngày: 5 tháng 10. Gửi tới: Crescent Retail Group, 88 Harbor Boulevard. Mô tả: Quản lý chiến dịch mạng xã hội (Quý 3) — 4.500 đô. Tạo nội dung: 15 bài, 5 video — 2.800 đô. Báo cáo phân tích và buổi chiến lược — 1.200 đô. Tạm tính — 8.500 đô. Giảm giá (khách thân thiết, 5%) — trừ 425 đô. Tổng phải trả — 8.075 đô. Thanh toán trong ba mươi ngày. Vui lòng ghi số hóa đơn trên mọi thanh toán. Chi tiết chuyển khoản ở trang đính kèm.`,
    vocab: ['subtotal – tạm tính', 'loyalty discount – giảm giá khách thân thiết', 'wire transfer – chuyển khoản', 'analytics – phân tích']
  },

  // ======================= ĐOẠN KÉP — câu 176–185 =======================
  // ---- UNIT 11 (email + schedule) — câu 176–180 ----
  {
    id: 'lr3-p7-11', test: 3, part: 7,
    passages: [
      { kind: 'email', title: 'Product Launch Event — Final Details', text: `From: Events Team
To: All Staff
Subject: Product Launch Event — Final Details

The launch event for the new Aura smartwatch will take place on Thursday, December 5, at the Grand Horizon Hotel. The program begins at 9:00 a.m. with a keynote by the CEO, followed by a live product demonstration at 10:30 a.m. Media interviews are scheduled for 11:30 a.m., and a networking lunch will be served at 12:30 p.m.

Please arrive by 8:30 a.m. for badge pickup. Business attire is required. Parking validation will be provided at the front desk.` },
      { kind: 'schedule', title: 'Aura Smartwatch Launch — Run of Show', text: `8:30 a.m. — Doors open, badge pickup
9:00 a.m. — CEO keynote: "The Future of Wearable Health"
10:30 a.m. — Live demo: Aura Smartwatch features
11:30 a.m. — Media Q&A session
12:30 p.m. — Networking lunch (Grand Ballroom)
2:00 p.m. — Technical deep-dive workshop (optional, Room 204)
3:30 p.m. — Event concludes` },
    ],
    questions: [
      { n: 176, q: "What product is being launched at the event?", type: 'detail', answer: 2,
        options: ["Aura smartphone", "Aura tablet", "Aura smartwatch", "Aura laptop"],
        explain: `Đáp án đúng (C): cả email và lịch trình đều nhắc "Aura smartwatch" là sản phẩm ra mắt. (A), (B), (D) sai sản phẩm (bẫy chi tiết sai).` },
      { n: 177, q: "What time should attendees arrive for badge pickup?", type: 'detail', answer: 0,
        options: ["8:30 a.m.", "9:00 a.m.", "10:30 a.m.", "12:30 p.m."],
        explain: `Đáp án đúng (A): email nêu "Please arrive by 8:30 a.m. for badge pickup", lịch trình ghi "8:30 a.m. — Doors open, badge pickup". (B) là giờ keynote, (C) demo, (D) trưa (bẫy nhầm mốc).` },
      { n: 178, q: "Based on both passages, what is the title of the CEO's keynote?", type: 'cross-reference', answer: 1,
        options: ["Aura Smartwatch Features", "The Future of Wearable Health", "Media Q&A Session", "Technical Deep-Dive Workshop"],
        explain: `Đáp án đúng (B): email nhắc "keynote by the CEO" nhưng không cho tiêu đề; lịch trình ghi "9:00 a.m. — CEO keynote: 'The Future of Wearable Health'" — phải ghép hai đoạn. (A) là tiêu đề demo, (C) là buổi hỏi đáp, (D) là workshop (bẫy nhầm chi tiết).` },
      { n: 179, q: "What is the dress code for the event?", type: 'detail', answer: 3,
        options: ["Casual", "Smart casual", "Business casual", "Business attire"],
        explain: `Đáp án đúng (D): email nêu "Business attire is required". (A), (B), (C) đều sai mức độ trang trọng (bẫy chi tiết sai).` },
      { n: 180, q: "Based on both passages, which session is optional for attendees?", type: 'cross-reference', answer: 2,
        options: ["CEO keynote", "Live product demonstration", "Technical deep-dive workshop", "Networking lunch"],
        explain: `Đáp án đúng (C): lịch trình ghi "Technical deep-dive workshop (optional, Room 204)"; email không phân biệt bắt buộc/tự chọn — phải ghép. (A), (B), (D) là chương trình chính (bẫy nhầm chi tiết).` },
    ],
    vi: `Email: Sự kiện ra mắt sản phẩm đồng hồ thông minh Aura mới sẽ diễn ra vào thứ Năm, ngày 5 tháng 12, tại khách sạn Grand Horizon. Chương trình bắt đầu 9 giờ với bài phát biểu chính của CEO, sau đó trình diễn sản phẩm trực tiếp lúc 10 rưỡi. Phỏng vấn truyền thông 11 rưỡi, bữa trưa liên kết 12 rưỡi. Vui lòng đến trước 8 rưỡi để lấy thẻ. Yêu cầu trang phục công sở. Xác nhận đỗ xe tại quầy lễ tân. Lịch trình: 8:30 — Mở cửa, lấy thẻ. 9:00 — Keynote CEO: "Tương lai sức khỏe đeo được". 10:30 — Demo trực tiếp Aura. 11:30 — Hỏi đáp truyền thông. 12:30 — Trưa liên kết (Sảnh lớn). 14:00 — Workshop sâu về kỹ thuật (tự chọn, Phòng 204). 15:30 — Kết thúc.`,
    vocab: ['keynote – bài phát biểu chính', 'run of show – lịch trình chi tiết', 'networking – liên kết/giao lưu', 'deep-dive – đi sâu/chi tiết']
  },

  // ---- UNIT 12 (memo + advertisement) — câu 181–185 ----
  {
    id: 'lr3-p7-12', test: 3, part: 7,
    passages: [
      { kind: 'memo', title: 'New HR Platform Selection', text: `To: Senior Leadership
From: HR Operations
Subject: New HR Platform Selection

After evaluating five vendors, we have selected PeopleSync as our new human resources information system. The platform was chosen for its intuitive interface, robust reporting, and seamless integration with our existing payroll provider.

Implementation will begin in January, with a target go-live date of April 1. All managers will receive training in February. The current system will remain active until the new platform is fully operational.

Please direct any questions to the HR Operations team by November 30.` },
      { kind: 'advertisement', title: 'PeopleSync — Modern HR Platform', text: `PeopleSync streamlines HR processes from onboarding to performance management. Our cloud-based platform offers real-time analytics, customizable workflows, and a mobile app for employees. Over two thousand companies trust PeopleSync. Schedule a personalized demo at peoplesync.io today.` },
    ],
    questions: [
      { n: 181, q: "Why was PeopleSync selected as the new HR platform?", type: 'detail', answer: 1,
        options: ["It has the lowest price of all vendors", "It has an intuitive interface, strong reporting, and payroll integration", "It was recommended by the CEO", "It is the only cloud-based option"],
        explain: `Đáp án đúng (B): memo nêu "chosen for its intuitive interface, robust reporting, and seamless integration with our existing payroll provider". (A) không nhắc giá (bẫy bịa). (C) không do CEO giới thiệu (bẫy bịa). (D) không phải lựa chọn đám mây duy nhất (bẫy bịa).` },
      { n: 182, q: "When is the target go-live date for the new platform?", type: 'detail', answer: 3,
        options: ["January 1", "February 15", "March 1", "April 1"],
        explain: `Đáp án đúng (D): câu "target go-live date of April 1" nêu ngày mục tiêu. (A) là khi bắt đầu triển khai, (B) là tháng đào tạo, (C) không được nêu (bẫy nhầm mốc).` },
      { n: 183, q: "According to the advertisement, what does PeopleSync offer for employees?", type: 'cross-reference', answer: 0,
        options: ["A mobile app", "A dedicated support hotline", "Free certification courses", "A company car allowance"],
        explain: `Đáp án đúng (A): quảng cáo ghi "a mobile app for employees"; câu hỏi nối lựa chọn nền tảng (memo) với tính năng nhân viên (quảng cáo). (B), (C), (D) không được nhắc (bẫy bịa).` },
      { n: 184, q: "What will happen to the current system during the transition?", type: 'detail', answer: 2,
        options: ["It will be shut down immediately", "It will be sold to another company", "It will remain active until the new platform is ready", "It will run in parallel indefinitely"],
        explain: `Đáp án đúng (C): câu "The current system will remain active until the new platform is fully operational" nêu hệ thống cũ giữ nguyên. (A) không tắt ngay (bẫy trái nghĩa). (B) không bán (bẫy bịa). (D) không song song vô thời hạn (bẫy suy diễn).` },
      { n: 185, q: "Based on both passages, what can employees expect from the new platform?", type: 'cross-reference', answer: 1,
        options: ["A completely paper-based process", "A mobile app and streamlined onboarding", "Longer wait times for HR requests", "No change to current workflows"],
        explain: `Đáp án đúng (B): memo cho "intuitive interface", quảng cáo cho "mobile app" và "streamlines HR processes from onboarding" — ghép lại. (A) ngược với "cloud-based" (bẫy trái nghĩa). (C) ngược "streamlines" (bẫy trái nghĩa). (D) ngược "new platform" (bẫy trái nghĩa).` },
    ],
    vi: `Memo: Sau khi đánh giá năm nhà cung cấp, chúng tôi chọn PeopleSync làm hệ thống thông tin nhân sự mới. Nền tảng được chọn nhờ giao diện trực quan, báo cáo mạnh, và tích hợp liền mạch với nhà cung cấp lương hiện tại. Triển khai bắt đầu tháng Giêng, mục tiêu đi vào hoạt động ngày 1 tháng 4. Tất cả quản lý nhận đào tạo tháng Hai. Hệ thống hiện tại vẫn hoạt động cho đến khi nền tảng mới sẵn sàng. Câu hỏi gửi HR Operations trước 30 tháng 11. Quảng cáo: PeopleSync đơn giản hóa quy trình HR từ onboarding đến quản trị hiệu suất. Nền tảng đám mây cung cấp phân tích thời gian thực, quy trình tùy chỉnh, và app di động cho nhân viên. Hơn hai nghìn công ty tin dùng PeopleSync. Hãy đặt lịch demo tại peoplesync.io.`,
    vocab: ['HR information system – hệ thống thông tin nhân sự', 'payroll – bảng lương/thanh toán lương', 'go-live – đi vào hoạt động', 'onboarding – tiếp nhận nhân viên mới']
  },

  // ======================= ĐOẠN BA — câu 186–200 =======================
  // ---- UNIT 13 (email + article + schedule) — câu 186–190 ----
  {
    id: 'lr3-p7-13', test: 3, part: 7,
    passages: [
      { kind: 'email', title: 'Mandatory Cybersecurity Training', text: `From: Information Security
To: All Employees
Subject: Mandatory Cybersecurity Training

All employees must complete the annual cybersecurity awareness training by November 30. The training covers phishing recognition, password hygiene, data handling, and incident reporting.

Access the training through the Learning Hub portal. It consists of four modules, each taking about twenty minutes. Progress is saved automatically, so you can complete it in multiple sessions.

Managers will receive weekly completion reports for their teams. Employees who do not finish by the deadline will have system access restricted until completion.` },
      { kind: 'article', title: 'Why Cybersecurity Training Matters', text: `Research shows that human error accounts for over eighty percent of security breaches. Regular training reduces successful phishing attacks by up to seventy percent. Organizations that conduct quarterly refreshers see even better results than those with only annual training.` },
      { kind: 'schedule', title: 'Cybersecurity Training Modules', text: `Module 1: Phishing Recognition — 20 minutes
Module 2: Password Hygiene — 15 minutes
Module 3: Data Handling — 20 minutes
Module 4: Incident Reporting — 15 minutes
Total: 70 minutes
Deadline: November 30` },
    ],
    questions: [
      { n: 186, q: "By what date must employees complete the training?", type: 'detail', answer: 2,
        options: ["October 31", "November 15", "November 30", "December 31"],
        explain: `Đáp án đúng (C): email nêu "by November 30", lịch trình ghi "Deadline: November 30". (A), (B), (D) sai ngày (bẫy nhầm mốc).` },
      { n: 187, q: "According to the email, how many modules are in the training?", type: 'detail', answer: 1,
        options: ["Three", "Four", "Five", "Six"],
        explain: `Đáp án đúng (B): email nêu "It consists of four modules", lịch trình liệt kê 4 mô-đun. (A), (C), (D) sai số (bẫy số liệu).` },
      { n: 188, q: "Based on the article and the email, what topic is covered in the training that addresses the main cause of breaches?", type: 'cross-reference', answer: 0,
        options: ["Phishing recognition", "Password hygiene", "Data handling", "Incident reporting"],
        explain: `Đáp án đúng (A): bài báo nói "human error accounts for over eighty percent of security breaches" và "training reduces successful phishing attacks"; email liệt kê "phishing recognition" là mô-đun đầu — ghép hai đoạn. (B), (C), (D) là chủ đề khác (bẫy nhầm chi tiết).` },
      { n: 189, q: "What happens to employees who miss the deadline?", type: 'detail', answer: 3,
        options: ["They receive a warning email", "They must retake the training next quarter", "Their manager is notified", "Their system access is restricted"],
        explain: `Đáp án đúng (D): câu "will have system access restricted until completion" nêu hậu quả. (A), (B), (C) không phải biện pháp nêu (bẫy bịa/suy diễn).` },
      { n: 190, q: "According to the schedule, what is the total training time?", type: 'detail', answer: 0,
        options: ["70 minutes", "60 minutes", "80 minutes", "90 minutes"],
        explain: `Đáp án đúng (A): lịch trình ghi "Total: 70 minutes". (B), (C), (D) sai tổng (bẫy số liệu).` },
    ],
    vi: `Email: Tất cả nhân viên phải hoàn thành đào tạo nhận thức an ninh mạng hàng năm trước ngày 30 tháng 11. Nội dung bao gồm nhận diện lừa đảo, vệ sinh mật khẩu, xử lý dữ liệu, và báo cáo sự cố. Truy cập qua cổng Learning Hub. Gồm bốn mô-đun, mỗi cái khoảng hai mươi phút. Tiến độ tự động lưu, có thể làm nhiều phiên. Quản lý nhận báo cáo hoàn thành hàng tuần cho nhóm. Nhân viên không xong hạn sẽ bị hạn chế truy cập hệ thống cho đến khi hoàn thành. Bài báo: Nghiên cứu cho thấy lỗi con người chiếm hơn tám mươi phần trăm vi phạm an ninh. Đào tạo định kỳ giảm tấn công lừa đảo thành công tới bảy mươi phần trăm. Tổ chức có buổi củng cố quý thấy kết quả tốt hơn chỉ đào tạo hàng năm. Lịch: Mô-đun 1: Nhận diện lừa đảo — 20 phút. Mô-đun 2: Vệ sinh mật khẩu — 15 phút. Mô-đun 3: Xử lý dữ liệu — 20 phút. Mô-đun 4: Báo cáo sự cố — 15 phút. Tổng: 70 phút. Hạn: 30 tháng 11.`,
    vocab: ['phishing – lừa đảo trực tuyến', 'password hygiene – vệ sinh mật khẩu', 'data handling – xử lý dữ liệu', 'incident reporting – báo cáo sự cố']
  },

  // ---- UNIT 14 (email + notice + schedule) — câu 191–195 ----
  {
    id: 'lr3-p7-14', test: 3, part: 7,
    passages: [
      { kind: 'email', title: 'Warehouse Relocation to Riverside Industrial Park', text: `From: Supply Chain Director
To: Logistics Team
Subject: Warehouse Relocation

Our main distribution warehouse will relocate to the Riverside Industrial Park, effective January 15. The new facility offers fifty thousand square feet of storage, double our current capacity, and features automated conveyors and a climate-controlled section for sensitive goods.

Operations at the current site will cease on January 12. All inventory must be transferred by January 14. A detailed move plan is attached.` },
      { kind: 'notice', title: 'Relocation Notice — Carrier Pickup Changes', text: `Effective January 15, all carrier pickups will occur at the new Riverside Industrial Park address: 4500 Commerce Drive. Carriers must use Gate 3 for entry. The old address at 200 Industrial Boulevard will no longer accept deliveries or pickups. Please update your shipping systems accordingly.` },
      { kind: 'schedule', title: 'Warehouse Relocation Timeline', text: `January 8–10: Packing and labeling inventory
January 11–12: Transport to new facility
January 13–14: Unpacking and system verification
January 15: Go-live at Riverside Industrial Park
January 16–17: Post-move audit and carrier coordination` },
    ],
    questions: [
      { n: 191, q: "When will the new warehouse become operational?", type: 'detail', answer: 1,
        options: ["January 12", "January 15", "January 17", "February 1"],
        explain: `Đáp án đúng (B): email nêu "effective January 15", lịch trình ghi "January 15: Go-live". (A) là ngày ngừng vận hành cũ, (C) là audit sau chuyển, (D) không được nêu (bẫy nhầm mốc).` },
      { n: 192, q: "How much storage space does the new facility have?", type: 'detail', answer: 3,
        options: ["Twenty thousand square feet", "Thirty thousand square feet", "Forty thousand square feet", "Fifty thousand square feet"],
        explain: `Đáp án đúng (D): email nêu "fifty thousand square feet of storage". (A), (B), (C) sai diện tích (bẫy số liệu).` },
      { n: 193, q: "Based on the notice and schedule, which gate should carriers use starting January 15?", type: 'cross-reference', answer: 2,
        options: ["Gate 1 at the old address", "Gate 2 at the new address", "Gate 3 at the new address", "Gate 4 at the old address"],
        explain: `Đáp án đúng (C): thông báo ghi "Carriers must use Gate 3 for entry" tại địa chỉ mới; lịch trình xác nhận "Go-live at Riverside Industrial Park" ngày 15/1 — ghép hai đoạn. (A), (D) địa chỉ cũ (bẫy nhầm). (B) cổng sai (bẫy chi tiết sai).` },
      { n: 194, q: "What is scheduled for January 13–14?", type: 'detail', answer: 0,
        options: ["Unpacking and system verification", "Packing and labeling inventory", "Transport to new facility", "Post-move audit"],
        explain: `Đáp án đúng (A): lịch trình ghi "January 13–14: Unpacking and system verification". (B) là 8–10/1, (C) là 11–12/1, (D) là 16–17/1 (bẫy nhầm giai đoạn).` },
      { n: 195, q: "Based on all three passages, what must the logistics team do by January 14?", type: 'cross-reference', answer: 3,
        options: ["Complete the post-move audit", "Update all carrier shipping systems", "Transfer all inventory to the new facility", "Install automated conveyors"],
        explain: `Đáp án đúng (D): email nêu "All inventory must be transferred by January 14"; thông báo yêu cầu cập nhật hệ thống vận đơn; lịch trình xác nhận unpacking diễn ra 13–14/1 — ghép ba đoạn thấy chuyển kho phải xong trước 14/1. (A) audit là 16–17/1 (bẫy nhầm). (B) cập nhật hệ thống nhưng không gắn mốc 14/1 (bẫy chi tiết sai). (C) lắp dây chuyền là việc của nhà thầu (bẫy suy diễn).` },
    ],
    vi: `Email: Kho phân phối chính sẽ chuyển tới Khu Công nghiệp Riverside, có hiệu lực từ 15 tháng 1. Cơ sở mới cung cấp năm mươi ngàn feet vuông kho bãi, gấp đôi dung lượng hiện tại, và có dây chuyền tự động cùng khu vực kiểm soát khí hậu cho hàng nhạy cảm. Vận hành tại cơ sở cũ dừng ngày 12 tháng 1. Tất cả hàng tồn kho phải chuyển xong trước 14 tháng 1. Kế hoạch chi tiết đính kèm. Thông báo: Từ 15 tháng 1, mọi lần carrier lấy hàng sẽ ở địa chỉ mới: 4500 Commerce Drive. Carrier phải dùng Cổng 3 để vào. Địa chỉ cũ 200 Industrial Boulevard không còn nhận giao/nhận hàng. Vui lòng cập nhật hệ thống vận đơn. Lịch: 8–10/1: Đóng gói và dán nhãn. 11–12/1: Vận chuyển tới cơ sở mới. 13–14/1: Dỡ gói và kiểm tra hệ thống. 15/1: Đi vào hoạt động tại Riverside. 16–17/1: Kiểm tra sau chuyển và phối hợp carrier.`,
    vocab: ['distribution warehouse – kho phân phối', 'climate-controlled – kiểm soát khí hậu', 'carrier – nhà vận chuyển', 'go-live – đi vào hoạt động']
  },

  // ---- UNIT 15 (report + memo + schedule) — câu 196–200 ----
  {
    id: 'lr3-p7-15', test: 3, part: 7,
    passages: [
      { kind: 'report', title: 'Customer Satisfaction Survey — Q3 Results', text: `The third-quarter customer satisfaction survey shows an overall score of 78 out of 100, a five-point drop from the previous quarter. The biggest decline was in the "response time" category, which fell from 85 to 72. Customers frequently cited long wait times for support tickets and delayed email replies.` },
      { kind: 'memo', title: 'Q4 Action Plan — Improving Response Times', text: `To: Customer Support Leadership
From: VP of Customer Experience
Subject: Q4 Action Plan

To address the decline in response time scores, we are implementing three measures. First, we are hiring five additional support agents, starting November 1. Second, we are introducing a ticket triage system to prioritize urgent issues. Third, we are setting a four-hour response target for all standard tickets.` },
      { kind: 'schedule', title: 'Q4 Improvement Timeline', text: `November 1: Five new agents start
November 15: Ticket triage system goes live
December 1: Four-hour response target takes effect
December 15: Mid-quarter review
January 15: End-of-quarter survey` },
    ],
    questions: [
      { n: 196, q: "What was the overall customer satisfaction score in Q3?", type: 'detail', answer: 2,
        options: ["72 out of 100", "75 out of 100", "78 out of 100", "83 out of 100"],
        explain: `Đáp án đúng (C): báo cáo nêu "overall score of 78 out of 100". (A) là điểm response time, (B), (D) sai số (bẫy số liệu).` },
      { n: 197, q: "Which category had the biggest decline in the survey?", type: 'detail', answer: 1,
        options: ["Product quality", "Response time", "Ease of use", "Billing accuracy"],
        explain: `Đáp án đúng (B): câu "The biggest decline was in the 'response time' category" nêu rõ. (A), (C), (D) không bị giảm mạnh nhất (bẫy chi tiết sai).` },
      { n: 198, q: "Based on the memo and schedule, when will the ticket triage system be operational?", type: 'cross-reference', answer: 0,
        options: ["November 15", "November 1", "December 1", "December 15"],
        explain: `Đáp án đúng (A): memo nêu "introducing a ticket triage system", lịch trình ghi "November 15: Ticket triage system goes live" — ghép hai đoạn. (B) là ngày tuyển người mới, (C) là mốc 4 giờ, (D) là rà soát giữa quý (bẫy nhầm mốc).` },
      { n: 199, q: "Based on all three passages, what is the target response time for standard tickets starting December 1?", type: 'cross-reference', answer: 3,
        options: ["One hour", "Two hours", "Three hours", "Four hours"],
        explain: `Đáp án đúng (D): memo nêu "setting a four-hour response target for all standard tickets", lịch trình ghi "December 1: Four-hour response target takes effect"; báo cáo bối cảnh giảm điểm response time — ghép ba đoạn. (A), (B), (C) sai mục tiêu (bẫy số liệu).` },
      { n: 200, q: "When is the end-of-quarter survey scheduled?", type: 'detail', answer: 1,
        options: ["December 15", "January 15", "January 31", "February 1"],
        explain: `Đáp án đúng (B): lịch trình ghi "January 15: End-of-quarter survey". (A) là mid-quarter review, (C), (D) không được nêu (bẫy nhầm mốc).` },
    ],
    vi: `Báo cáo: Khảo sát hài lòng khách hàng Quý 3 cho điểm tổng 78/100, giảm năm điểm so với quý trước. Giảm mạnh nhất ở mục "thời gian phản hồi", từ 85 xuống 72. Khách hàng thường khiếu nại chờ đợi lâu cho ticket hỗ trợ và trả lời email chậm. Memo: Để cải thiện điểm thời gian phản hồi, chúng tôi thực hiện ba biện pháp. Thứ nhất, tuyển năm nhân viên hỗ trợ thêm, bắt đầu 1 tháng 11. Thứ hai, triển khai hệ thống phân loại ticket ưu tiên sự cố khẩn. Thứ ba, đặt mục tiêu phản hồi bốn giờ cho mọi ticket tiêu chuẩn. Lịch: 1/11: Năm nhân viên mới bắt đầu. 15/11: Hệ thống phân loại ticket hoạt động. 1/12: Mục tiêu 4 giờ có hiệu lực. 15/12: Rà soát giữa quý. 15/1: Khảo sát cuối quý.`,
    vocab: ['response time – thời gian phản hồi', 'support ticket – ticket hỗ trợ', 'triage – phân loại ưu tiên', 'mid-quarter review – rà soát giữa quý']
  }
);