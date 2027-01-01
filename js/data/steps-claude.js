/* Màn chơi thật track claude. Format: AGENTS.md mục 19. */
(window.LESSON_STEPS = window.LESSON_STEPS || []).push(
{
  id: 'step-claude-001',
  lesson: 'lesson-claude-001',
  heading: 'Vì sao cần một "vòng lặp"',
  type: 'blank',
  prompt: 'Điền tên thiết chế của Messages API: server không giữ trạng thái giữa các request.',
  code: 'Messages API là ___: server không nhớ gì giữa hai request, nên client phải gửi lại toàn bộ lịch sử từ đầu.',
  blanks: [['stateless']],
  explain: 'Messages API là stateless: mỗi request độc lập, server không lưu hội thoại. Vì vậy phải gửi cả system, tools và toàn bộ messages, kể cả block tool_use nguyên văn và message chứa tool_result; thiếu một message làm model thấy tool_result "từ trên trời" và API trả 400.'
},
{
  id: 'step-claude-002',
  lesson: 'lesson-claude-001',
  heading: 'Bước 3: chạy tool, gửi tool_result theo đúng tool_use_id',
  type: 'order',
  prompt: 'Sắp xếp đúng thứ tự một vòng tool use cho một lần gọi model.',
  lines: [
    'Gửi prompt người dùng trong message role user',
    'Gọi model và nhận block tool_use kèm id',
    'Chạy tool theo id; lỗi thì là tool_result có is_error',
    'Tạo message user gom mọi tool_result của lượt rồi gọi model lại'
  ],
  explain: 'Đúng thứ tự: có prompt thì mới gọi model; response tool_use phải được nối nguyên văn trước; tool chạy theo id và lỗi vẫn là tool_result is_error; tất cả kết quả của một lượt nằm trong MỘT message user rồi mới gọi lại model. Gọi tool trước khi có tool_use hoặc tách message làm cấu trúc sai.'
},
{
  id: 'step-claude-003',
  lesson: 'lesson-claude-001',
  heading: 'Bước 4: lặp theo stop_reason',
  type: 'predict',
  prompt: 'Response có stop_reason = pause_turn (lượt dài bị tạm dừng, thường gặp với server tool). Backend nên làm gì?',
  options: [
    'Đóng vòng lặp và báo người dùng đã kết thúc',
    'Tự chạy tool dự đoán thay model',
    'Gửi lại toàn bộ hội thoại kèm message assistant đó để model làm tiếp, không tự bịa tool_result',
    'Đổi stop_reason thành end_turn và trả lời ngay'
  ],
  answer: 2,
  explain: 'pause_turn là model tạm ngưng, không phải lỗi; đúng cách là gửi lại history kèm chính message assistant vừa nhận để model làm tiếp, không tự bịa tool_result (lại là protocol sai) và không đổi stop_reason. Đóng vòng lặp sớm làm mất phần việc còn lại; tự chạy tool dự đoán là không có lượt model xác nhận.'
},
{
  id: 'step-claude-004',
  lesson: 'lesson-claude-002',
  heading: 'Tôn trọng header retry-after',
  type: 'blank',
  prompt: 'Điền tên header mà server dùng để báo số giây cần đợi khi bị 429.',
  code: 'if (headerRetryAfter != null) delayMs = ___; else delayMs = backoffMillis(attempt);',
  blanks: [['retry-after', 'retryAfter']],
  explain: 'Với 429, header retry-after cho số giây cần đợi và là thông tin chính xác nhất vì server biết khi nào hạn mức được nạp lại. Dùng đúng giá trị đó; chỉ khi không có header mới tính backoff + full jitter. Tên header trong HTTP là retry-after (không phân biệt hoa thường), trong code thường map sang retryAfter.'
},
{
  id: 'step-claude-005',
  lesson: 'lesson-claude-002',
  heading: 'Exponential backoff: vì sao đợi tăng dần',
  type: 'predict',
  prompt: 'Với base = 1000 ms và cap = 30000 ms, giá trị ceiling của lần chờ thứ 6 (n = 5) là bao nhiêu? ceiling = min(cap, base × 2^n).',
  options: [
    '30000',
    '16000',
    '32000',
    '60000'
  ],
  answer: 0,
  explain: '1000 × 2^5 = 32000, nhưng cap 30000 nên ceiling = 30000. Chuỗi n=0..5 là 1000, 2000, 4000, 8000, 16000, 30000. 16000 là lần chờ thứ 5 (n=4); 32000 sai vì quên trần; 60000 sai công thức.'
},
{
  id: 'step-claude-006',
  lesson: 'lesson-claude-002',
  heading: 'Ba giới hạn bắt buộc',
  type: 'tapline',
  prompt: 'Tìm 2 dòng vi phạm giới hạn retry: không có trần số lần thử và không kiểm tra ngân sách tổng thời gian.',
  code: 'int attempt = 0;\nwhile (true) {\n    Reply r = callApi(prompt);\n    if (r.ok()) return r;\n    attempt++;\n    sleep(backoff(attempt));\n}',
  bad: [2, 6],
  explain: 'Dòng 2 while (true) không có maxAttempts, nên nếu lỗi tiếp diễn vòng lặp vô hạn và đốt chi phí; phải giới hạn 3–5 lần rồi ném lỗi rõ. Dòng 6 sleep luôn đợi dù tổng đã vượt ngân sách (request thường có timeout 30–60 giây); phải kiểm tra tổng chờ trước khi ngủ và bỏ cuộc, hoặc fail nhanh khi retry-after yêu cầu đợi quá lâu. Lỗi 400/401/403/404/413 cũng không nên rơi vào nhánh retry.'
},
{
  id: 'step-claude-007',
  lesson: 'lesson-claude-003',
  heading: 'Vì sao hội thoại dài thì đắt',
  type: 'predict',
  prompt: 'System prompt 3.000 token, mỗi lượt thêm 500 token. Lượt 100 có bao nhiêu token input theo công thức bảng trong bài (lượt n = 3.000 + 500n)?',
  options: [
    '50000',
    '53500',
    '53000',
    '55000'
  ],
  answer: 2,
  explain: '3.000 + 500 × 100 = 53.000 token; lượt 40 = 23.000 khớp bảng. 50.000 quên hệ 3.000 token system; 53.500 tính 500 × 101; 55.000 sai hệ số. Chi phí input tăng gần bình phương theo số lượt vì mỗi lượt gửi lại toàn bộ lịch sử.'
},
{
  id: 'step-claude-008',
  lesson: 'lesson-claude-003',
  heading: 'Prompt caching hoạt động thế nào',
  type: 'blank',
  prompt: 'Điền số breakpoint cache_control tối đa trong một request.',
  code: 'if (breakpoints > ___) return error("too many cache breakpoints");',
  blanks: [['4']],
  explain: 'Tối đa 4 điểm cache_control một request. Vượt thì API báo lỗi cấu trúc; với chatbot thường đặt 1 sau phần system/tài liệu tĩnh và 1 ở message cuối để các lượt sau đọc lại lịch sử từ cache.'
},
{
  id: 'step-claude-009',
  lesson: 'lesson-claude-003',
  heading: 'Context window là gì',
  type: 'blank',
  prompt: 'Điền độ dài tối thiểu (token, khoảng) để một prefix được prompt caching.',
  code: 'if (prefixTokens < ___) return noCache();',
  blanks: [['1024']],
  explain: 'Có độ dài tối thiểu để được cache, khoảng 1024 token trở lên tùy model; prompt ngắn hơn sẽ không cache dù có cache_control. Kiểm tra thêm: prefix phải khớp chính xác từng byte theo thứ tự tools → system → messages, và cách hai request không được vượt TTL 5 phút (mặc định).'
},
{
  id: 'step-claude-010',
  lesson: 'lesson-claude-004',
  heading: 'Tách rõ một vòng model và một tool call',
  type: 'predict',
  prompt: 'Một response có 3 block tool_use trong cùng một model step. Backend chạy cả 3 tool rồi gửi một message user chứa 3 kết quả. Có bao nhiêu model step và bao nhiêu tool call?',
  options: [
    '3 model step, 3 tool call',
    '1 model step, 1 tool call',
    '3 model step, 1 tool call',
    '1 model step, 3 tool call'
  ],
  answer: 3,
  explain: 'Một response (một lần gọi model) là một model step, dù có nhiều block tool_use; 3 tool là 3 lần gọi dịch vụ thật nên cần quota riêng. Đếm từng tool thành một step sẽ làm lệch ngân sách maxSteps và bỏ qua chi phí tool.'
},
{
  id: 'step-claude-011',
  lesson: 'lesson-claude-004',
  heading: 'Dừng theo trạng thái, không đoán theo nội dung',
  type: 'blank',
  prompt: 'Điền tên block mà backend phải gửi lại khi stop_reason = pause_turn, không được tự bịa.',
  code: '// pause_turn: gửi lại lịch sử kèm message assistant, KHÔNG tự bịa ___',
  blanks: [['tool_result']],
  explain: 'pause_turn là model tạm ngưng (thường với server tool); phải tiếp tục bằng lịch sử có message assistant đó, không tự tạo tool_result hay đổi stop_reason. Tự bịa block làm protocol sai và có thể làm model đọc dữ liệu không tồn tại; đúng cách là giữ nguyên message assistant và gọi lại.'
},
{
  id: 'step-claude-012',
  lesson: 'lesson-claude-004',
  heading: 'Ví dụ đời thực',
  type: 'predict',
  prompt: 'Trong test tải, 6% hội thoại trả HTTP 400 vì backend gửi hai message user liên tiếp, mỗi cái một kết quả, trong khi API yêu cầu một message gom cả hai. Giao thức trả về gì?',
  options: [
    'HTTP 400 vì cấu trúc message không hợp lệ',
    'HTTP 200 nhưng model bỏ một kết quả',
    'HTTP 429 vì quá tải',
    'Không lỗi, model tự gộp kết quả'
  ],
  answer: 0,
  explain: 'API yêu cầu một message role user chứa mọi tool_result của lượt; hai message user lẽo đẽo là cấu trúc sai nên trả 400. HTTP 200 thì model vẫn nhận đủ kết quả, không có lỗi; 429 là rate limit không liên quan; không có cơ chế tự gộp hai message.'
},
{
  id: 'step-claude-013',
  lesson: 'lesson-claude-005',
  heading: 'Schema làm được gì và không làm được gì',
  type: 'blank',
  prompt: 'Điền tên validation của Jakarta dùng ràng buộc như @NotBlank/@Pattern sau khi bind JSON vào DTO.',
  code: '// Trong Spring: bind JSON vào DTO rồi dùng Jakarta ___ cho @NotBlank/@Pattern',
  blanks: [['Bean Validation']],
  explain: 'Jakarta Bean Validation ràng buộc ở DTO (@NotBlank, @Pattern…), chạy sau khi bind và trước khi dùng giá trị. Schema của tool chỉ mô tả hình dạng input; Bean Validation là một lớp kiểm tra cấu trúc ở server, không thay thế authorization hay quy tắc nghiệp vụ.'
},
{
  id: 'step-claude-014',
  lesson: 'lesson-claude-005',
  heading: 'Pitfall khi đưa vào production',
  type: 'tapline',
  prompt: 'Tìm dòng vi phạm nguyên tắc bảo vệ: code lấy chủ đơn từ input của model thay vì từ session đã xác thực.',
  code: 'String customerId = (String) input.get("customer_id");\nif (!orderService.exists(orderId)) return error("not found");\nreturn orderService.status(orderId, customerId);',
  bad: [1],
  explain: 'Dòng 1 tin customer_id do model gửi; kẻo input độc hại chỉnh sang đơn của người khác. Phải lấy identity từ security context/session đã xác thực rồi kiểm tra quyền (ví dụ currentUser.canViewOrder(orderId)) trước khi gọi service; dòng 2 chỉ kiểm tra tồn tại, dòng 3 mới dùng đúng chủ. Không trả stack trace hay SQL cho model.'
},
{
  id: 'step-claude-015',
  lesson: 'lesson-claude-005',
  heading: 'Ví dụ đời thực',
  type: 'predict',
  prompt: 'Một trợ lý hỗ trợ 18 agent CSKH: 11% trên 900 câu hỏi kiểm thử gọi nhầm tool trạng thái đơn so với tool thanh toán. Bao nhiêu câu bị gọi nhầm trước khi sửa?',
  options: [
    '14',
    '900',
    '1000',
    '99'
  ],
  answer: 3,
  explain: '0,11 × 900 = 99 câu. Sau sửa 1,4% tương đương khoảng 13 câu. Đây là phép đo tool routing trên bộ eval, không chứng minh model luôn đúng; bộ eval phải cập nhật khi thêm nghiệp vụ. 14 là 1,4% của 900 (sau sửa), 900 là tổng câu, 1000 làm tròn sai.'
},
{
  id: 'step-claude-016',
  lesson: 'lesson-claude-006',
  heading: 'Vì sao một agent nên chia công việc',
  type: 'order',
  prompt: 'Sắp xếp đúng thứ tự ba công việc con khi kiểm tra 50 đơn giao chậm rồi báo cáo.',
  lines: [
    'Lấy danh sách đơn giao chậm hôm nay (orders_list)',
    'Kiểm tra lý do chậm của mỗi đơn (shipping_get_delay)',
    'Gửi email thông báo cho từng khách (notify_send)',
    'Tổng hợp báo cáo sai sót cho người dùng'
  ],
  explain: 'Đúng thứ tự: cần danh sách đơn trước để biết đầu vào cho bước kiểm tra lý do; sau đó gửi thông báo cho từng đơn; cuối cùng tổng hợp. Mỗi công việc có mục tiêu/tool riêng, và kết quả bước trước là đầu vào bước sau — chia công việc không có nghĩa bỏ thứ tự phụ thuộc.'
},
{
  id: 'step-claude-017',
  lesson: 'lesson-claude-006',
  heading: 'Lỗi hay gặp',
  type: 'blank',
  prompt: 'Điền trạng thái ngữ cảnh khi gộp quá nhiều nhiệm vụ vào một subagent.',
  code: '// Gộp quá nhiều nhiệm vụ vào một subagent → subagent ___ ngữ cảnh, trả kết quả sai',
  blanks: [['quá tải']],
  explain: 'Subagent nhận quá nhiều nhiệm vụ/nhiễu thì ngữ cảnh phình to, dễ trả kết quả sai hoặc bỏ sót bước; chia nhỏ hơn và truyền tối thiểu dữ liệu cần thiết. Lỗi của subagent vẫn phải là tool_result is_error với kế hoạch dự phòng, và agent cha đặt maxSteps/maxTasks để không lặp vô hạn.'
}
);
