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
,
{
  id: 'step-claude-018',
  lesson: 'lesson-claude-007',
  heading: 'Gate xác nhận trước khi chạy',
  type: 'predict',
  prompt: 'Một tool gửi email xác nhận đơn hàng, chưa nằm trong allowlist và người dùng chưa xác nhận. Gate trả về nhánh nào?',
  options: ['RUN: chạy ngay', 'WAIT: dừng và hỏi người dùng', 'DENY: cấm tuyệt đối', 'RETRY: thử lại'],
  answer: 1,
  explain: 'Tool có side effect và không trong allowlist, chưa xác nhận → nhánh WAIT, dừng vòng lặp và hỏi người dùng. RUN chỉ cho tool chỉ đọc hoặc trong allowlist. DENY dành cho tool bị cấm hoặc idempotency key đã dùng. RETRY không phải nhánh của gate.'
},
{
  id: 'step-claude-019',
  lesson: 'lesson-claude-007',
  heading: 'Idempotency key',
  type: 'blank',
  prompt: 'Điền khái niệm: khóa idempotency phải lấy từ mã ___ (mã đơn hàng, mã giao dịch), không phải tool_use_id.',
  code: '// idempotencyKey = ___ (mã nghiệp vụ)',
  blanks: [['nghiệp vụ']],
  explain: 'Khóa idempotency là mã nghiệp vụ (mã đơn hàng, mã giao dịch) để retry sau lỗi mạng không tạo giao dịch trùng. tool_use_id chỉ đánh dấu lần gọi model và có thể thay đổi khi retry, không dùng làm khóa.'
},
{
  id: 'step-claude-020',
  lesson: 'lesson-claude-007',
  heading: 'Lỗi hay gặp',
  type: 'order',
  prompt: 'Sắp xếp đúng thứ tự xử lý khi retry sau lỗi mạng với idempotency key.',
  lines: [
    'Gửi yêu cầu kèm idempotency key (mã nghiệp vụ)',
    'Server kiểm tra key đã xử lý chưa',
    'Nếu đã xử lý: trả kết quả cũ, không thực hiện lại',
    'Nếu chưa: lưu key, chạy thanh toán, trả thành công'
  ],
  explain: 'Yêu cầu phải mang khóa trước; server kiểm tra khóa; đã có thì trả kết quả cũ tránh giao dịch trùng; chưa có thì lưu khóa và thực thi. Đây là cơ chế idempotency đảm bảo cùng yêu cầu chỉ chạy một lần.'
},
{
  id: 'step-claude-021',
  lesson: 'lesson-claude-008',
  heading: 'Ba nguyên ngữ: tools, resources, prompts',
  type: 'predict',
  prompt: 'Ứng dụng cần đọc file log lớn làm ngữ cảnh cho model, không sửa dữ liệu. Nên dùng nguyên ngữ nào?',
  options: ['Tool', 'Resource', 'Prompt', 'Transport'],
  answer: 1,
  explain: 'Resource là dữ liệu chỉ đọc do server cung cấp theo URI, phù hợp dữ liệu lớn và dùng lại nhiều lần. Tool dùng để thực hiện hành động (có thể có side effect). Prompt là mẫu câu tái dùng. Transport không phải nguyên ngữ.'
},
{
  id: 'step-claude-022',
  lesson: 'lesson-claude-008',
  heading: 'Hai cách truyền tin: stdio và streamable HTTP',
  type: 'tapline',
  prompt: 'Tìm dòng sai trong so sánh transport.',
  code: 'stdio: server chạy cục bộ, host khởi động process con, không cần mạng\nstreamable HTTP: server có thể ở máy khác, nhiều client chia sẻ\nstdio: phù hợp server từ xa và cân bằng tải\nstreamable HTTP: phù hợp tool cục bộ đơn giản',
  bad: [3],
  explain: 'Dòng 3 sai: stdio suited cho process cục bộ, không suited cho server từ xa/cân bằng tải. Dòng 4 sai về pairing nhưng chỉ chọn 1 dòng sai theo đề; sửa dòng 3 thành "streamable HTTP: phù hợp server từ xa và cân bằng tải" hoặc hoán đổi.'
},
{
  id: 'step-claude-023',
  lesson: 'lesson-claude-008',
  heading: 'Các khái niệm cơ bản',
  type: 'blank',
  prompt: 'Điền tên giao thức tin nhắn của MCP.',
  code: '// MCP dùng ___ 2.0 cho tin nhắn',
  blanks: [['JSON-RPC']],
  explain: 'MCP dùng JSON-RPC 2.0: mỗi yêu cầu có mã số, phản hồi mang cùng mã số để host biết yêu cầu nào được trả lời; lỗi được mã hóa bằng số.'
},
{
  id: 'step-claude-024',
  lesson: 'lesson-claude-009',
  heading: 'Tên tool: như đặt tên API cho từng nghiệp vụ mới',
  type: 'predict',
  prompt: 'Tên tool nào tốt cho MCP?',
  options: ['run_sql', 'get_data', 'orders_get_status', 'do_thing'],
  answer: 2,
  explain: 'Tên tốt theo domain-hành động, ví dụ orders_get_status. Tên chung chung (run_sql, get_data, do_thing) làm model không biết dùng khi nào và dễ gọi nhầm.'
},
{
  id: 'step-claude-025',
  lesson: 'lesson-claude-009',
  heading: 'Ba lớp bảo vệ ở server',
  type: 'order',
  prompt: 'Sắp xếp đúng thứ tự bảo vệ khi chạy tool MCP.',
  lines: [
    'Schema: kiểm tra hình dạng đầu vào',
    'Quyền: lấy người dùng từ security context, kiểm tra quyền',
    'Nghiệp vụ: kiểm tra trạng thái đối tượng cho phép hành động',
    'Chạy handler và lưu idempotency key'
  ],
  explain: 'Thứ tự: schema trước (hình dạng), quyền sau (người dùng), nghiệp vụ tiếp (trạng thái), cuối cùng chạy handler và lưu khóa. Schema không thay thế kiểm tra quyền và nghiệp vụ.'
},
{
  id: 'step-claude-026',
  lesson: 'lesson-claude-009',
  heading: 'Lỗi trả về model: có ích và an toàn',
  type: 'blank',
  prompt: 'Điền nguyên tắc: lỗi trả về model không được lộ ___ và câu SQL.',
  code: '// Lỗi không lộ ___ và SQL',
  blanks: [['stack trace']],
  explain: 'Lỗi trả về model phải có mã và thông điệp dễ hiểu, không lộ stack trace, câu SQL, mã thông báo hay chi tiết nội bộ. Model chỉ cần đủ thông tin để quyết định bước tiếp.'
},
{
  id: 'step-claude-027',
  lesson: 'lesson-claude-010',
  heading: 'settings.json: ba cấp tương ứng',
  type: 'predict',
  prompt: 'File nào chứa cấu hình cá nhân không commit?',
  options: ['.claude/settings.json', '.claude/CLAUDE.local.md', '.claude/settings.local.json', 'CLAUDE.md'],
  answer: 2,
  explain: 'settings.local.json (cùng CLAUDE.local.md) chứa thông tin cá nhân và không commit. settings.json và CLAUDE.md ở cấp project được commit để team dùng chung.'
},
{
  id: 'step-claude-028',
  lesson: 'lesson-claude-010',
  heading: 'Quyền tool: pattern allow/deny',
  type: 'tapline',
  prompt: 'Tìm dòng sai trong cấu hình quyền.',
  code: '{\n  "allow": ["Bash(git status)", "Read", "Edit"],\n  "deny": ["Bash(rm -rf *)", "Bash(sudo *)"]\n}\n// deny thắng allow khi cùng khớp\n// allow thắng deny khi cùng khớp',
  bad: [5],
  explain: 'Dòng 5 sai: deny luôn thắng allow khi cùng khớp một lệnh, không phải allow thắng deny. Đây là nguyên tắc an toàn.'
},
{
  id: 'step-claude-029',
  lesson: 'lesson-claude-010',
  heading: 'Nguyên tắc thiết kế',
  type: 'blank',
  prompt: 'Điền: deny các lệnh phá hủy và tải code từ mạng rồi chạy nên đặt ở cấp ___.',
  code: '// deny nguy hiểm đặt ở cấp ___',
  blanks: [['user']],
  explain: 'Đặt deny ở cấp user (~/.claude/settings.json) để bảo vệ mọi repo; đặt allow ở cấp project để team cùng dùng. deny thắng allow khi trùng.'
},
{
  id: 'step-claude-030',
  lesson: 'lesson-claude-011',
  heading: 'Hooks: PreToolUse va PostToolUse',
  type: 'predict',
  prompt: 'Hook nào chạy trước khi tool thực thi và có thể chặn tool?',
  options: ['PostToolUse', 'PreToolUse', 'Slash command', 'Skill'],
  answer: 1,
  explain: 'PreToolUse chạy trước tool và có thể trả exit code 2 để chặn. PostToolUse chạy sau tool để log/format/test. Slash command và skill không phải hook.'
},
{
  id: 'step-claude-031',
  lesson: 'lesson-claude-011',
  heading: 'Chan lenh nguy hiem bang hook',
  type: 'tapline',
  prompt: 'Tìm dòng sai về hook.',
  code: 'PreToolUse đọc JSON từ stdin (tool name, input)\nexit code 0: cho phép tool chạy\nexit code 2: chặn tool, in lý do ra stderr\nexit code 1: cũng chặn tool và in lý do',
  bad: [4],
  explain: 'Dòng 4 sai: hook chặn tool bằng exit code 2, không phải exit code 1. Exit code 0 cho phép. Script hook trả 0 hoặc 2 theo chuẩn.'
},
{
  id: 'step-claude-032',
  lesson: 'lesson-claude-011',
  heading: 'Chay headless trong CI',
  type: 'blank',
  prompt: 'Điền flag chạy Claude Code không tương tác và xuất JSON.',
  code: 'claude -p "Review PR" --output-format ___',
  blanks: [['json']],
  explain: 'Flag -p chạy không tương tác, --output-format json trả kết quả có cấu trúc để CI xử lý. Cần đặt API key trong secret và giới hạn quyền bằng settings deny.'
},
{
  id: 'step-claude-033',
  lesson: 'lesson-claude-012',
  heading: 'Trật tự các event quan trọng',
  type: 'order',
  prompt: 'Sắp xếp đúng thứ tự các event SSE của Messages API.',
  lines: [
    'message_start',
    'content_block_start',
    'content_block_delta',
    'content_block_stop',
    'message_delta',
    'message_stop'
  ],
  explain: 'Thứ tự: message_start đầu tiên, rồi lặp content_block_start/delta/stop cho từng block, sau đó message_delta chứa stop_reason và usage, cuối message_stop. Không parse JSON tại mỗi delta, chỉ parse khi content_block_stop.'
},
{
  id: 'step-claude-034',
  lesson: 'lesson-claude-012',
  heading: 'Ví dụ tool_use (JSON bị cắt nhiều mảnh)',
  type: 'predict',
  prompt: 'Client nên parse JSON của tool_use khi nào?',
  options: ['Tại mỗi input_json_delta', 'Khi content_block_stop', 'Khi message_start', 'Khi ping'],
  answer: 1,
  explain: 'partial_json thường không phải JSON hợp lệ (thiếu ngoặc, chuỗi chưa đóng). Client nối các partial_json rồi parse JSON một lần tại content_block_stop. Parse tại mỗi delta sẽ lỗi.'
},
{
  id: 'step-claude-035',
  lesson: 'lesson-claude-012',
  heading: 'Pitfall trên production',
  type: 'blank',
  prompt: 'Điền: stop_reason ___ khác end_turn vì output bị cắt.',
  code: '// stop_reason ___ => output bị cắt',
  blanks: [['max_tokens']],
  explain: 'max_tokens nghĩa là output bị cắt giữa chừng; không coi như end_turn. Cần báo người dùng hoặc tăng max_tokens và gọi lại. Client streaming đọc stop_reason trước khi tin vào JSON của tool_use.'
}

);
