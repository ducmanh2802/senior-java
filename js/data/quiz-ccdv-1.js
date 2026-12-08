/* CCDV-F (Claude Certified Developer – Foundations) practice questions, pool 2 (topic claude, tag "[Domain]" = domains of exam "claude" in js/data/exams.js): task T2299. Format: AGENTS.md muc 4 (QUIZ). */
(window.QUIZ = window.QUIZ || []).push(
// qtool append point
{
  id: 'qz-ccdv-001',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] A Java backend calls the Claude Messages API, but Claude ignores the long system instruction on every turn. The system text is placed inside a user message instead of the top-level system field. What is the cause and the fix?',
  options: [
    'The API key lacks permission to read system instructions; request a new key from Anthropic Console, but 401/403 errors are unrelated to ignored system text.',
    'Messages API is stateless: the system field must be sent as a top-level field in every request, not inside the messages array.',
    'System instructions only work with Claude Opus 5.5; switch the model, because system field behavior is restricted to Opus tier only.',
    'The system text is too long; shorten it below 1000 tokens, because Claude ignores system text longer than 1000 tokens no matter where it is placed.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Messages API là stateless: trường system phải nằm ở cấp cao nhất của mỗi request, gửi lại mỗi lượt.”** Messages API là stateless: mỗi request độc lập, và hướng dẫn hệ thống phải đi trong trường system ở cấp cao nhất (top-level) của request, gửi lại mỗi lượt. Nếu đặt system vào một message (ví dụ role user), Claude coi đó là nội dung của người dùng, không phải lệnh hệ thống.

### Vì sao các phương án còn lại sai
- **Khóa API không đủ quyền:** lỗi phân quyền thường hiện diện dưới dạng 401 hoặc 403, không phải là Claude bỏ qua system.
- **Chỉ model Opus 5.5:** trường system hoạt động trên các model hiện hành, không giới hạn ở Opus.
- **System quá dài, cắt dưới 1000 token:** vấn đề ở đây là vị trí gửi, không phải do độ dài; hệ thống không có giới hạn cứng 1000 token cho system (dù prompt quá dài vẫn có thể bị cắt theo context window).

> Mẹo senior: Với system prompt dài dùng lại nhiều lần, hãy gắn trường cache_control kiểu ephemeral vào phần system để đọc cache sau này với chi phí thấp hơn.`
},
{
  id: 'qz-ccdv-002',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Applications] A coding assistant must call a function whenever the user asks about code, and must never reply with plain text. Which tool_choice values require Claude to call at least one tool? (Choose 2)',
  options: [
    'auto — Claude decides whether to use a tool or answer directly.',
    'required — Claude must call at least one tool before answering.',
    'any — Claude must use tools, with freedom in how many and which ones.',
    'none — no tools are allowed.'
  ],
  answer: [1, 2],
  explain: `**Đáp án đúng: phương án 2 và 3.** required và any đều buộc Claude gọi ít nhất một công cụ trước khi trả lời, phù hợp trợ lý lập trình không được phép trả lời văn bản thuần khi người dùng hỏi về code. auto (mặc định) để Claude tự quyết định dùng công cụ hay không, và none tắt hoàn toàn công cụ.

### Vì sao các phương án còn lại sai
- **auto:** không bắt buộc gọi công cụ; Claude có thể trả lời trực tiếp.
- **none:** cấm gọi công cụ, trái với yêu cầu.`
},
{
  id: 'qz-ccdv-003',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] You define a tool named extract_invoice with an input_schema in JSON Schema. Which practice helps Claude call the tool correctly and produce fewer malformed arguments?',
  options: [
    'Write long free-text descriptions for every argument and mark all fields as required, because detailed descriptions and required-everything make the schema rigid and harder for Claude to use correctly.',
    'Put example JSON inputs inside each field description, because descriptions explain field meaning rather than holding sample data, and examples there can confuse Claude.',
    'Use a clear name and description, typed properties in input_schema, and list only truly required fields in required; keep descriptions short.',
    'Use long sentence-like argument names so Claude understands them better, because short camelCase names are easier to read and less error-prone than sentence-style names.'
  ],
  answer: 2,
  explain: `**Đáp án đúng: “Tên rõ ràng, mô tả mục đích, kiểu dữ liệu trong input_schema, chỉ những trường thực sự bắt buộc trong required, mô tả ngắn.”** Định nghĩa công cụ nên có tên ngắn gọn, mô tả mục đích, kiểu dữ liệu cho từng trường trong input_schema, và chỉ những trường thực sự bắt buộc trong mảng required. Mô tả ngắn và rõ ràng giúp Claude chọn đúng công cụ và truyền đối số chính xác; đánh dấu tất cả bắt buộc hay nhét ví dụ JSON vào mô tả dễ gây nhầm lẫn.

### Vì sao các phương án còn lại sai
- **Mô tả dài và required tất cả:** giảm sự linh hoạt, bắt Claude truyền trường dù không có dữ liệu.
- **Ví dụ JSON trong mô tả:** mô tả dùng để giải thích ý nghĩa trường, không phải để chứa mẫu dữ liệu.
- **Tên trường dài kiểu câu:** nên dùng tên ngắn, viết theo quy ước (camelCase), dễ đọc.`
},
{
  id: 'qz-ccdv-004',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Applications] You stream a Messages API response and show text to the user as it is generated. Which stream events appear during a normal text response? (Choose 2)',
  options: [
    'message_start — opens the response and carries initial message metadata.',
    'content_block_delta with type text_delta — carries the next piece of generated text.',
    'An email is sent to the API key owner with the result.',
    'A database commit is made after each token.'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: phương án 1 và 2.** Trong dòng sự kiện (server-sent events), message_start mở đầu phản hồi, và content_block_delta kiểu text_delta mang đoạn văn bản vừa sinh để client hiển thị dần dần. message_delta chứa lý do dừng và thống kê token, còn content_block_stop đóng một khối nội dung.

### Vì sao các phương án còn lại sai
- **Email đến chủ sở hữu API key:** API không gửi email cho mỗi phản hồi.
- **Commit cơ sở dữ liệu sau mỗi token:** đây là việc phía client tự quyết định lưu trữ, không phải sự kiện của API.`
},
{
  id: 'qz-ccdv-005',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] When Claude uses thinking mode, what appears in the stream before the final answer?',
  options: [
    'Only the final answer; thinking is completely hidden.',
    'The thinking trace is sent to the email of the API key owner.',
    'content_block_delta with type thinking_delta carrying reasoning tokens.',
    'Thinking is delivered in a separate HTTP response.'
  ],
  answer: 2,
  explain: `**Đáp án đúng: phương án 3.** Khi bật tư duy (thinking), dòng sự kiện chứa content_block_delta kiểu thinking_delta trước đáp án cuối cùng. Các token tư duy cũng được tính vào đầu ra và bị tính phí theo taux đầu ra; chúng không được gửi qua email hay trong phản hồi HTTP riêng.`
},
{
  id: 'qz-ccdv-006',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] Before enabling prompt caching, you want to estimate how many tokens a long document will consume. Which API endpoint should you call?',
  options: [
    'POST /v1/messages with stream set to true.',
    'GET /v1/models to list model context limits.',
    'GET /v1/usage to check account-level token usage.',
    'POST /v1/count_tokens with the document text.'
  ],
  answer: 3,
  explain: `**Đáp án đúng: phương án 4.** Endpoint count_tokens cho phép ước lượng số token đầu vào của văn bản trước khi gửi request thật, hữu ích để tính chi phí lưu đệm (prompt caching). /v1/messages gửi một request thật, /v1/models liệt kê model, và /v1/usage chỉ thống kê mức sử dụng của tài khoản, không phải đếm văn bản cụ thể.`
},
{
  id: 'qz-ccdv-007',
  topic: 'claude',
  level: 'senior',
  q: '[Applications] A legal app sends the same 100-page contract plus different questions in each turn. How does prompt caching reduce cost and latency?',
  options: [
    'The shared prefix (the contract) is cached once with cache_control type ephemeral; later turns read it at the cheaper cache_read_input_tokens rate.',
    'Only the first turn is cached; later turns are billed at full price, because later turns can read the shared prefix from cache at the cheaper cache_read_input_tokens rate.',
    'Caching is automatic for every request; no code change is needed, because caching requires a shared prefix designed upfront and cache_control set explicitly — it is not automatic.',
    'Cached prompts never expire, so the contract stays in cache forever, because cache has a TTL of about 5 minutes of inactivity and is evicted after idle time, not kept permanently.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: “Phần dùng chung (hợp đồng) được gắn cache_control kiểu ephemeral để Claude lưu tiền tố vào bộ nhớ đệm; các lượt sau đọc từ cache với giá cache_read_input_tokens rẻ hơn cache_creation_input_tokens và trả về nhanh hơn.”** Phần dùng chung (hợp đồng) được gắn cache_control kiểu ephemeral để Claude lưu tiền tố vào bộ nhớ đệm; các lượt sau đọc từ cache với giá cache_read_input_tokens rẻ hơn cache_creation_input_tokens và trả về nhanh hơn. Cần thiết kế prompt để phần dùng chung đứng trước, và cache có thời gian hết hạn (khoảng 5 phút, gia hạn khi dùng), không giữ vĩnh viễn.

### Vì sao các phương án còn lại sai
- **Chỉ lượt đầu được lưu:** sai, các lượt sau đọc cache rẻ hơn.
- **Tự động cho mọi request:** không tự động; phải thiết kế tiền tố dùng chung và gắn cache_control.
- **Không bao giờ hết hạn:** bộ nhớ đệm bị xóa sau khoảng thời gian không hoạt động, không vĩnh viễn.`
},
{
  id: 'qz-ccdv-008',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Applications] You need to summarize 50000 documents and do not need results immediately. Which statements about the Batch API are true? (Choose 2)',
  options: [
    'It is about 50 percent cheaper than the regular Messages API.',
    'Results arrive in real time, faster than streaming.',
    'Each request in the JSONL file can carry a custom_id to match results to documents.',
    'There are no rate limits for batch requests.'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: phương án 1 và 3.** Batch API cho phép tải lên một file JSONL chứa nhiều request (mỗi request có custom_id để ánh xạ kết quả về tài liệu), xử lý lượng lớn ngoài giờ cao điểm với mức giá thấp hơn khoảng 50% so với Messages API thông thường; phù hợp tác vụ không cần kết quả ngay.

### Vì sao các phương án còn lại sai
- **Kết quả real-time nhanh hơn streaming:** Batch xử lý bất đồng bộ, kết quả đến sau một khoảng thời gian, không phải ngay lập tức.
- **Không có giới hạn tốc độ:** Batch vẫn bị giới hạn tốc độ (rate limit) của tài khoản.`
},
{
  id: 'qz-ccdv-009',
  topic: 'claude',
  level: 'senior',
  q: '[Applications] The app receives HTTP 429 with header retry-after: 60. What should the Java client do?',
  options: [
    'Retry immediately in a tight loop until the request succeeds, because immediate retry increases load and can trigger additional blocking instead of respecting retry-after.',
    'Switch to a different API key to bypass the limit, because rotating keys is not a sustainable fix and violates usage policy.',
    'Wait at least 60 seconds before retrying, slow down the sending rate, and use exponential backoff with jitter.',
    'Ignore the header and return a cached response forever, because cache is only a temporary fallback, not a permanent substitute for respecting rate limits.'
  ],
  answer: 2,
  explain: `**Đáp án đúng: “Chờ ít nhất 60 giây trước khi retry, giảm tốc độ gửi, và dùng backoff lũy thừa có jitter để tránh thundering herd.”** HTTP 429 có nghĩa là vượt giới hạn tốc độ (rate limit), và header retry-after cho thời gian chờ tối thiểu tính bằng giây. Khách hàng Java phải chờ, giảm tốc độ gửi, và dùng backoff lũy thừa có jitter để tránh hiện tượng thundering herd (nhiều client cùng gọi lại cùng lúc).

### Vì sao các phương án còn lại sai
- **Gọi lại ngay lập tức trong vòng lặp chặt:** làm tăng tải và có thể bị chặn thêm.
- **Đổi API key:** không phải giải pháp bền vững và vi phạm quy định sử dụng.
- **Bỏ qua header và dùng cache vĩnh viễn:** cache chỉ nên là thay thế tạm thời, không phải vĩnh viễn.`
},
{
  id: 'qz-ccdv-010',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] A request returns HTTP 400 with message unknown parameter: temperature. What is the likely reason on the newest Claude models?',
  options: [
    'The API key is expired; renew it in Anthropic Console, because API key problems usually surface as 401 or 403, not as a 400 unknown parameter error.',
    'The request body is too large; compress the messages, because oversized requests return 413, not a 400 about unknown parameters.',
    'The model name is wrong; use Claude 3 instead, because an incorrect model name typically returns 404, not a 400 about unknown sampling parameters.',
    'Newer models reject sampling parameters such as temperature, top_p, and top_k; remove them.'
  ],
  answer: 3,
  explain: `**Đáp án đúng: “Newer models reject sampling parameters such as temperature, top_p, and top_k; remove them.”** Trên các model mới, gửi các tham số lấy mẫu (sampling parameters) như temperature, top_p, top_k thường gây lỗi 400 unknown parameter. Cách sửa là xoá các tham số đó và để API dùng giá trị mặc định, hoặc dùng thinking để kiểm soát hành vi. Lỗi 400 này không phải do khóa API (thường là 401), kích thước request (413), hay tên model sai (404).`
},
{
  id: 'qz-ccdv-011',
  topic: 'claude',
  level: 'senior',
  q: '[Applications] A Messages API request works locally but fails in production with max_tokens is required. What does max_tokens control?',
  options: [
    'The maximum number of output tokens Claude may generate in one response.',
    'The maximum number of input tokens from the user, not the output limit.',
    'The total token limit of the whole conversation across all turns.',
    'The number of tokens cached for prompt caching, controlled by cache_control.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: “The maximum number of output tokens Claude may generate in one response.”** max_tokens là trường bắt buộc trong Messages API, kiểm soát trần số token đầu ra của một phản hồi. Nếu Claude chạm trần, phản hồi dừng lại giữa chừng với stop_reason là max_tokens, trong khi HTTP vẫn là 200 (request thành công nhưng nội dung bị cắt). Nó không giới hạn input, tổng hội thoại, hay số token lưu đệm (caching dùng cache_control riêng).`
},
{
  id: 'qz-ccdv-012',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Applications] You send images to Claude in the Messages API. Which image media types are supported? (Choose 2)',
  options: [
    'image/png',
    'image/avif',
    'image/bmp',
    'image/webp'
  ],
  answer: [0, 3],
  explain: `**Đáp án đúng: phương án 1 và 4.** Hình ảnh được mã hóa base64, đặt vào trường source.data cùng media_type (image/png, image/jpeg, image/gif, image/webp), không kèm tiền tố data:URL. Claude không tự tải hình ảnh từ URL bên ngoài.

### Vì sao các phương án còn lại sai
- **image/bmp:** không phải loại nội dung hình ảnh được liệt kê trong tài liệu Messages API.
- **URL bên ngoài và văn bản mô tả:** Claude không tự fetch URL, và không nhận ảnh dưới dạng văn bản mô tả thay cho dữ liệu nhị phân.`
},
{
  id: 'qz-ccdv-013',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] You need Claude to read a multi-page PDF file. What is the supported way?',
  options: [
    'Upload the PDF to a public website and give Claude the URL, because Claude does not fetch external URLs and needs base64 document data instead.',
    'Convert every page to plain text yourself and paste it into the prompt, because Claude can process PDFs directly as base64 without manual conversion.',
    'Send the PDF as base64 in source.data with media_type application/pdf; Claude processes each page.',
    'Claude does not support PDF input at all, because PDF is a supported document format when sent as base64 with media_type application/pdf.'
  ],
  answer: 2,
  explain: `**Đáp án đúng: “Gửi PDF dưới dạng base64 trong source.data với media_type application/pdf; Claude xử lý từng trang.”** Claude hỗ trợ tài liệu (ví dụ PDF) dưới dạng base64 trong trường source.data với media_type application/pdf, và mô hình xử lý từng trang. Không dùng URL công khai (mô hình không tự tải URL), không bắt buộc chuyển sang văn bản trước, và PDF là một định dạng được hỗ trợ.

### Vì sao các phương án còn lại sai
- **Tải PDF lên website công khai và cung cấp URL:** Claude không tự tải nội dung từ URL, nên URL công khai không hoạt động.
- **Chuyển mỗi trang thành văn bản và dán vào prompt:** không bắt buộc; Claude có thể xử lý PDF trực tiếp dưới dạng base64.
- **Claude không hỗ trợ PDF:** sai, PDF là một định dạng tài liệu được hỗ trợ qua source.data với media_type application/pdf.`
},
{
  id: 'qz-ccdv-014',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] You want Claude to cite sources when answering from documents or tool results. What should you enable?',
  options: [
    'thinking with type enabled to force reasoning before answering, because thinking controls reasoning, not citations.',
    'citations with enabled set to true, so Claude returns citation markers linked to sources.',
    'stream set to true to receive citations faster, because stream only changes response delivery, not citation generation.',
    'tool_choice set to required to force source lookup, because tool_choice forces tool calls, not citations.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “citations with enabled set to true, so Claude returns citation markers linked to sources.”** Bật tùy chọn citations (enabled: true) giúp Claude trích dẫn nguồn bằng các dấu đánh dấu dẫn đến đoạn hoặc trang nguồn khi câu trả lời dựa trên tài liệu hoặc kết quả công cụ. thinking dùng để suy luận, stream chỉ thay đổi cách nhận phản hồi, và tool_choice buộc gọi công cụ chứ không tạo trích dẫn tự động.`
},
{
  id: 'qz-ccdv-015',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] You run a multi-tenant Java service and want rate-limit attribution per end user. Which Messages API field helps?',
  options: [
    'Add the user name inside every user message text, because this pollutes the prompt and is not used for rate-limit attribution.',
    'Use a different API key per tenant, because per-tenant keys are hard to manage and rate limits are per account.',
    'Set the system prompt to the user ID, because system directs model behavior and is not for attaching end-user identifiers.',
    'Use metadata with client_id and user_id to tag requests for tracking and rate-limit attribution.'
  ],
  answer: 3,
  explain: `**Đáp án đúng: “Use metadata with client_id and user_id to tag requests for tracking and rate-limit attribution.”** Trường metadata (client_id, user_id) gắn thẻ request giúp theo dõi và phân bổ giới hạn tốc độ theo người dùng cuối mà không ảnh hưởng nội dung mô hình.

### Vì sao các phương án còn lại sai
- **Tên người dùng trong tin nhắn:** làm ô nhầm prompt và không dùng cho phân bổ giới hạn tốc độ.
- **API key khác cho từng khách hàng:** khó quản lý và giới hạn được tính theo tài khoản, không phải theo từng khóa do khách hàng tự tạo.
- **System prompt là mã người dùng:** system dùng để định hướng hành vi mô hình, không dùng để gắn mã định danh người dùng.`
},
{
  id: 'qz-ccdv-016',
  topic: 'claude',
  level: 'senior',
  q: '[Model Selection] A startup needs to classify thousands of short support tickets per hour at the lowest cost. Which Claude model is typically the cheapest per token?',
  options: [
    'Haiku 5.5 — fastest and cheapest, suited for simple high-volume tasks.',
    'Opus 5.5 — best for complex reasoning, higher price, because it costs more per token than Haiku.',
    'Sonnet 5.5 — balanced for coding and general tasks, because Sonnet is middle-tier, not the cheapest.',
    'Fable 5.2 — most capable, highest price, because Fable is the top-tier model.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: “Haiku 5.5 — fastest and cheapest, suited for simple high-volume tasks.”** Theo mức giá hiện tại (tính theo triệu token, MTok), Haiku 5.5 là rẻ nhất ($0.10 MTok đầu vào, $0.50 MTok đầu ra) và nhanh nhất, phù hợp tác vụ đơn giản có lượng lớn như phân loại vé hỗ trợ. Opus, Sonnet và Fable đắt hơn và dành cho các tác vụ phức tạp hơn. Quy tắc là chọn model rẻ nhất vẫn đáp ứng yêu cầu chất lượng.`
},
{
  id: 'qz-ccdv-017',
  topic: 'claude',
  level: 'mid',
  q: '[Model Selection] According to current Anthropic pricing, which model is the newest and most capable but also the most expensive per token?',
  options: [
    'Haiku 5.5 at $0.10 input and $0.50 output per MTok.',
    'Sonnet 5.5 at $2 input and $10 output per MTok.',
    'Opus 5.5 at $4 input and $20 output per MTok.',
    'Fable 5.2 at $8 input and $40 output per MTok.'
  ],
  answer: 3,
  explain: `**Đáp án đúng: phương án 4.** Fable 5.2 là model mới nhất và mạnh nhất trong họ model hiện hành, với mức giá cao nhất ($8 MTok đầu vào, $40 MTok đầu ra). Haiku rẻ nhất, Opus và Sonnet nằm giữa. Model đắt nhất không phải lúc nào cũng là lựa chọn tốt nhất; hãy khớp độ khó của tác vụ với model.`
},
{
  id: 'qz-ccdv-018',
  topic: 'claude',
  level: 'mid',
  q: '[Model Selection] A chatbot must reply within milliseconds to simple greetings and FAQ questions. Which model fits best?',
  options: [
    'Opus 5.5 — strongest reasoning but slower and costlier.',
    'Haiku 5.5 — fastest, cheapest, for simple low-latency tasks.',
    'Sonnet 5.5 — balanced general model.',
    'Fable 5.2 — for the hardest reasoning, highest cost.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: phương án 2.** Trả lời chào hỏi và câu hỏi thường gặp là tác vụ đơn giản cần độ trễ thấp và chi phí thấp, nên chọn Haiku 5.5. Opus và Fable dành cho lý luận phức tạp, Sonnet cân bằng cho tác vụ chung; dùng chúng cho câu chào hỏi là tốn kém không cần thiết.`
},
{
  id: 'qz-ccdv-019',
  topic: 'claude',
  level: 'mid',
  q: '[Model Selection] You need Claude to solve a hard multi-step math problem. Which thinking configuration should you use?',
  options: [
    'Disable thinking to answer faster, because thinking is needed for hard multi-step reasoning.',
    'thinking with type enabled and a suitable budget_tokens for reasoning.',
    'Set temperature to 0 to force correct math, because temperature controls randomness, not correctness.',
    'Use streaming only; thinking is not available via the API, because thinking is available via API.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “thinking with type enabled and a suitable budget_tokens for reasoning.”** Bài toán khó, nhiều bước cần tư duy sâu: bật thinking kiểu enabled và gán budget_tokens đủ lớn để Claude suy luận từng bước trước khi trả lời. Token tư duy cũng tính vào đầu ra và bị tính phí. Tắt thinking làm kém hơn bài khó, temperature không làm toán đúng hơn, và thinking có sẵn qua API (không chỉ riêng streaming).`
},
{
  id: 'qz-ccdv-020',
  topic: 'claude',
  level: 'mid',
  q: '[Model Selection] You do not know whether a query needs deep reasoning. What does thinking with type adaptive do?',
  options: [
    'Always uses the maximum thinking budget for every request, because adaptive chooses thinking level per query.',
    'Lets Claude decide automatically whether and how much to think based on the query.',
    'Disables thinking and answers instantly, because adaptive does not turn off thinking completely.',
    'Returns only the thinking trace, never the final answer, because adaptive still returns the final answer.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “adaptive để Claude tự quyết định mức suy luận phù hợp cho mỗi câu hỏi, cân bằng giữa chất lượng, độ trễ và chi phí.”** adaptive để Claude tự quyết định mức suy luận phù hợp cho mỗi câu hỏi, cân bằng giữa chất lượng, độ trễ và chi phí. Nó không nhất thiết dùng ngân sách tối đa mọi lúc, cũng không tắt hoàn toàn hay chỉ trả về dấu vết tư duy.

### Vì sao các phương án còn lại sai
- **Luôn dùng ngân sách tối đa:** sai, adaptive chọn mức suy luận tùy mỗi câu hỏi, không bắt phải dùng tối đa.
- **Tắt thinking hoàn toàn:** sai, adaptive không tắt tư duy; nó chỉ điều chỉnh mức độ.
- **Chỉ trả về dấu vết tư duy:** sai, adaptive vẫn trả về đáp án cuối cùng kèm token tư duy.`
},
{
  id: 'qz-ccdv-021',
  topic: 'claude',
  level: 'mid',
  q: '[Model Selection] You want deterministic outputs for extracting invoice fields. Which temperature setting is appropriate?',
  options: [
    'temperature 1 (default) for maximum creativity, because 1 is more creative than near-zero.',
    'temperature above 1 to extract more fields, because temperature does not add fields.',
    'Temperature has no effect on extraction quality, because temperature controls randomness.',
    'temperature close to 0 for more deterministic, repeatable outputs.'
  ],
  answer: 3,
  explain: `**Đáp án đúng: “temperature close to 0 for more deterministic, repeatable outputs.”** Temperature điều khiển mức độ ngẫu nhiên khi chọn từ; giá trị gần 0 tạo ra đầu ra xác định, lặp lại nhiều lần với cùng input, phù hợp trích xuất và phân loại. Mặc định là 1 (văn bản sáng tạo hơn). Temperature không tạo thêm trường dữ liệu, và không phải hoàn toàn không có hiệu ứng. Lưu ý: một số model mới từ chối tham số temperature (lỗi 400), cần kiểm tra tài liệu model hiện hành.`
},
{
  id: 'qz-ccdv-022',
  topic: 'claude',
  level: 'mid',
  q: '[Model Selection] What do top_p and top_k control during token sampling?',
  options: [
    'The maximum number of tokens in the output; use max_tokens instead, because top_p and top_k control randomness, not output length.',
    'The randomness and diversity of word choice: top_k limits the candidate pool, and top_p limits by cumulative probability.',
    'The price per million tokens, because top_p and top_k affect sampling diversity and randomness, not pricing.',
    'Whether Claude uses tools or not, because top_p and top_k are sampling parameters unrelated to tool use.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “The randomness and diversity of word choice: top_k limits the candidate pool, and top_p limits by cumulative probability.”** top_k giới hạn số lượng từ ứng cử chọn hàng đầu; top_p chọn nhóm nhỏ nhất các từ mà xác suất tích lũy đạt ngưỡng p; cùng nhau chúng điều khiển độ đa dạng và ngẫu nhiên của từ được chọn tiếp theo. Chúng không giới hạn số lượng token đầu ra (dùng max_tokens), không ảnh hưởng giá, và không liên quan đến việc dùng công cụ.`
},
{
  id: 'qz-ccdv-023',
  topic: 'claude',
  level: 'mid',
  q: '[Model Selection] You try to prefill Claude\'s answer by sending an assistant message with the first sentence, but the API returns HTTP 400. What is the reason on newer models?',
  options: [
    'Your API key lacks prefill permission, because prefill errors on newer models are not about API key permissions.',
    'The assistant message must come before all user messages, because message order does not cause prefill 400 errors.',
    'Prefill only works with streaming enabled, because prefill is unsupported on newer models regardless of streaming.',
    'Prefill is not supported on newer models; remove prefill and use a user turn or thinking instead.'
  ],
  answer: 3,
  explain: `**Đáp án đúng: “Prefill không được hỗ trợ trên model mới; xoá phần prefill, viết lại thành tin nhắn user hoặc dùng thinking.”** Trên các model mới, prefill (gửi trước phần đầu câu trả lời của assistant) bị lỗi 400. Cách xử lý là xoá phần prefill, cấu lại thành tin nhắn người dùng, hoặc dùng thinking. Không phải do quyền khóa API, thứ tự tin nhắn, hay bật streaming.

### Vì sao các phương án còn lại sai
- **Khóa API không có quyền prefill:** không phải do quyền khóa API; lỗi 400 do model mới không hỗ trợ prefill.
- **Tin nhắn assistant phải đứng trước user message:** thứ tự tin nhắn không phải nguyên nhân lỗi prefill.
- **Prefill chỉ hoạt động với streaming:** prefill không được hỗ trợ trên model mới, bất kể có bật streaming hay không.`
},
{
  id: 'qz-ccdv-024',
  topic: 'claude',
  level: 'mid',
  multi: true,
  q: '[Model Selection] Claude\'s answer is cut off mid-sentence with stop_reason max_tokens. What is true? (Choose 2)',
  options: [
    'The request succeeded with HTTP 200, but the content is truncated.',
    'Increase max_tokens within the model limit, or ask for a shorter answer.',
    'Retrying the same request will complete the sentence automatically.',
    'Reducing temperature makes Claude write fewer words and avoids truncation.'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: phương án 1 và 2.** max_tokens là trần số token đầu ra. Khi chạm trần, API dừng sinh và trả stop_reason là max_tokens, trong đó HTTP vẫn là 200 (request thành công nhưng nội dung bị cắt). Cách khắc phục: tăng max_tokens trong giới hạn của model, hoặc yêu cầu câu trả lời ngắn gọn hơn.

### Vì sao các phương án còn lại sai
- **Gọi lại cùng request:** request đó không phải lỗi tạm thời; gọi lại y hệt sẽ bị cắt lại ở cùng chỗ.
- **Giảm temperature:** temperature kiểm soát ngẫu nhiên, không kiểm soát độ dài, nên không ngăn bị cắt do max_tokens.`
},
{
  id: 'qz-ccdv-025',
  topic: 'claude',
  level: 'senior',
  q: '[Model Selection] Your app processes both simple FAQ and complex legal analysis. What is a good cost-control strategy?',
  options: [
    'Use Opus 5.5 for every request to guarantee quality, because using the most expensive model for everything wastes money and latency.',
    'Route simple FAQ to Haiku 5.5 and complex legal analysis to Opus 5.5 or Fable 5.2 with thinking when needed.',
    'Enable thinking with the maximum budget on every request, because maximum thinking on every request is costly and slow.',
    'Always use the most expensive model; price does not affect latency, because expensive models have higher cost and often higher latency.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Route simple FAQ to Haiku 5.5 and complex legal analysis to Opus 5.5 or Fable 5.2 with thinking when needed.”** Phân loại tác vụ rồi chọn model phù hợp (triage): Haiku cho câu hỏi thường gặp đơn giản, nhanh và rẻ; Opus hoặc Fable kèm thinking cho phân tích pháp lý phức tạp. Dùng model đắt nhất cho mọi yêu cầu gây tốn chi phí và độ trễ không cần thiết; bật thinking tối đa mọi lúc cũng tốn kém và chậm.`
},
{
  id: 'qz-ccdv-026',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Model Selection] Your users upload images and PDFs alongside text. Which input types do current Claude models support? (Choose 2)',
  options: [
    'Text and images.',
    'PDF documents as base64.',
    'Excel spreadsheets as native tables.',
    'Audio files.'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: phương án 1 và 2.** Các model Claude hiện hành hỗ trợ nhập văn bản, hình ảnh (mã hóa base64 với media_type như image/png, image/jpeg) và tài liệu (ví dụ PDF với media_type application/pdf). Chúng không nhận bảng Excel gốc hay tệp âm thanh qua Messages API.`
},
{
  id: 'qz-ccdv-027',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Model Selection] Which statements about thinking tokens are true? (Choose 2)',
  options: [
    'Thinking tokens count toward the output token total.',
    'Thinking is billed at the output token rate.',
    'Thinking is completely free.',
    'Thinking costs twice the input rate.'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: phương án 1 và 2.** Token dành cho tư duy (thinking tokens) được tính vào tổng token đầu ra và bị tính phí theo mức giá đầu ra, chứ không phải miễn phí hay tính theo gấp đôi mức giá đầu vào. Nếu không thiết lập budget_tokens, điều đó không có nghĩa là miễn phí; đó là cách quy định ngân sách tư duy khi bạn chọn kiểu enabled.`
},
{
  id: 'qz-ccdv-028',
  topic: 'claude',
  level: 'mid',
  q: '[Model Selection] You estimate 10 million input tokens and 2 million output tokens on Haiku 5.5. What is the approximate cost?',
  options: [
    '10 x 0.10 + 2 x 0.50 = 2.00 USD.',
    'About 2000 USD total before tax.',
    'About 0.20 USD total before tax.',
    'Free trial for the first month.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: “10 x 0.10 + 2 x 0.50 = 2.00 USD.”** Haiku 5.5 giá $0.10 triệu token đầu vào và $0.50 triệu token đầu ra. Tính: 10 × 0.10 = 1.00 USD cho đầu vào, 2 × 0.50 = 1.00 USD cho đầu ra, tổng khoảng 2.00 USD. Đây là ước lượng trước thuế và giảm giá (ví dụ Batch API rẻ hơn khoảng 50%).

### Vì sao các phương án còn lại sai
- **2000 USD:** sai, con số này cao hơn đúng hàng nghìn lần và không khớp với mức giá Haiku.
- **0.20 USD:** sai, số này thấp hơn đúng nhiều lần và không khớp với công thức tính giá.
- **Miễn phí tháng đầu:** sai, Haiku 5.5 không miễn phí; chỉ Batch API hoặc khuyến mãi nhất định có mức ưu đãi.`
},
{
  id: 'qz-ccdv-029',
  topic: 'claude',
  level: 'mid',
  q: '[Model Selection] You want Claude to stop generating as soon as it prints a JSON code-fence closing marker. Which parameter controls this?',
  options: [
    'max_tokens, which limits total output length only.',
    'temperature, which controls randomness, not stop points.',
    'tool_choice, which controls tool usage, not text stopping.',
    'stop_sequences, a list of strings that stop generation when encountered.'
  ],
  answer: 3,
  explain: `**Đáp án đúng: phương án 4.** stop_sequences nhận một mảng các chuỗi; Claude dừng sinh ngay khi gặp một chuỗi trong danh sách, và chuỗi đó không xuất hiện trong kết quả trả về. max_tokens chỉ trần độ dài, temperature điều khiển ngẫu nhiên, và tool_choice điều khiển việc gọi công cụ.`
},
{
  id: 'qz-ccdv-030',
  topic: 'claude',
  level: 'senior',
  q: '[Model Selection] A production Java integration pins a specific model ID (for example claude-<name>-<date>). What happens when Anthropic retires that model version?',
  options: [
    'Claude automatically switches to the newest model without changes, because the API does not auto-migrate retired versions.',
    'Requests to the retired model ID fail; update to a supported model ID and retest.',
    'The API key is disabled until you contact support, because retiring a model does not disable your API key.',
    'Old model IDs keep working forever at the same price, because retired model IDs stop working.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Requests to the retired model ID fail; update to a supported model ID and retest.”** Khi một phiên bản model bị ngừng hỗ trợ, các request dùng ID đó sẽ lỗi (thường là 404). Nhóm phát triển cần cập nhật sang ID model được hỗ trợ mới và retest, vì hành vi, giá và giới hạn có thể thay đổi. API không tự chuyển model, không khóa khóa API, và ID cũ không giữ vĩnh viễn.`
},
{
  id: 'qz-ccdv-031',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] Your Java backend streams a Messages API response that includes a tool_use block. The stream parser receives a content_block_start event with type tool_use. What must the backend do next?',
  options: [
    'Immediately send the tool result in the same HTTP request, because tool results go in a new request, not the same stream.',
    'Execute the named tool, then send a new request with the tool_result in a user message.',
    'Ignore the tool_use and wait for the final text delta, because tool_use must be executed and returned.',
    'Close the stream and retry the request without tools, because closing abandons the tool call instead of completing it.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Execute the named tool, then send a new request with the tool_result in a user message.”** Khi streaming và nhận content_block_start kiểu tool_use, backend phải thực thi công cụ được yêu cầu, sau đó gửi một request Messages API mới (không phải cùng request) chứa tin nhắn role user với nội dung tool_result (có tool_use_id khớp) để tiếp tục vòng lặp. Tool result không gửi trong cùng request streaming, và không được bỏ qua hay đóng stream.`
},
{
  id: 'qz-ccdv-032',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] You enable server-side fallback by adding the beta header "fallbacks": "default" to your Messages API request. What does this do?',
  options: [
    'Automatically retries the request on a different model if the primary model returns an error.',
    'Allows Claude to use a simpler model for easy sub-tasks without additional code.',
    'Falls back to a cached response if the same prompt was seen before.',
    'Enables automatic retry with exponential backoff inside the API.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: phương án 1.** Header beta "fallbacks": "default" bật tính năng server-side fallback: nếu model chính (ví dụ Opus) trả về lỗi tạm thời (overloaded, rate limit), API tự động chuyển sang model dự phòng (thường là Sonnet hoặc Haiku) và trả về phản hồi từ model đó. Điều này giảm lỗi 529/429 seen by client mà không cần code retry phía client. Không liên quan đến cached response, sub-tasks đơn giản, hay retry lũy thừa nội bộ.`
},
{
  id: 'qz-ccdv-033',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Applications] Which statements about the Count Tokens endpoint (POST /v1/count_tokens) are true? (Choose 2)',
  options: [
    'It returns the exact token count for a given text using the tokenizer of the specified model.',
    'It charges the same rate as a Messages API call with the same input.',
    'It helps estimate prompt caching costs before sending the full request.',
    'It requires an API key with admin permissions.'
  ],
  answer: [0, 2],
explain: `**Đáp án đúng: phương án 1 và 3.** Count Tokens endpoint đếm chính xác token theo tokenizer của model được chỉ định, giúp ước lượng chi phí (kể cả chi phí prompt caching với cache_creation_input_tokens) trước khi gọi Messages API tốn kém. Nó không tính phí như một lời gọi Messages API (thường miễn phí hoặc rất rẻ), và không yêu cầu khóa API admin — khóa thông thường có quyền truy cập là đủ.

### Vì sao các phương án còn lại sai
- **Tính phí như Messages API:** endpoint đếm token thường không tính phí hoặc giá cực thấp, không phải mức giá đầy đủ.
- **Yêu cầu khóa admin:** không cần quyền đặc biệt; bất kỳ khóa API hợp lệ nào cũng gọi được.`
},
{
  id: 'qz-ccdv-034',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] A Message Batch with 10,000 requests finishes with processing_status "ended". How do you retrieve the results?',
  options: [
    'Poll GET /v1/message_batches/{id} until status is succeeded, then download the results file from the results_url.',
    'Results are automatically emailed to the API key owner, because results are retrieved via results_url, not email.',
    'Each result is pushed to a webhook URL you provided in the batch request, because batch results are downloaded from results_url, not pushed via webhook.',
    'Results appear in the same response as the batch creation call, because results come later via results_url after processing ends.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: “Poll GET /v1/message_batches/{id} until status is succeeded, then download the results file from the results_url.”** Sau khi tạo batch, bạn poll GET /v1/message_batches/{id} cho đến khi processing_status là ended (hoặc succeeded). Khi đã xong, trường results_url trong response cung cấp liên kết tải file JSONL kết quả (mỗi dòng có custom_id khớp với request gốc). Kết quả không gửi qua email, webhook, hay trong response tạo batch.`
},
{
  id: 'qz-ccdv-035',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Applications] A user uploads a 40 MB scanned PDF (about 500 pages). What should your Java service do before sending to Messages API? (Choose 2)',
  options: [
    'Split the PDF into smaller chunks under the size limit and send multiple requests.',
    'Reject the upload with a clear error message about the file size limit.',
    'Compress the PDF to reduce base64 size, then send as a single document.',
    'Upload the PDF to a public URL and send the URL instead of base64.'
  ],
  answer: [0, 1],
explain: `**Đáp án đúng: phương án 1 và 2.** Messages API giới hạn kích thước tài liệu (khoảng 32 MB cho base64 sau mã hóa, tùy model). Với file 40 MB, bạn phải từ chối hoặc chia nhỏ (ví dụ tách trang, nén, hoặc dùng OCR trích xuất văn bản) để phù hợp giới hạn. Nén PDF có thể không đủ giảm kích thước base64 (base64 làm tăng ~33%), và Claude không tự tải PDF từ URL công khai — phải gửi dữ liệu nhị phân base64.

### Vì sao các phương án còn lại sai
- **Nén rồi gửi một lần:** base64 làm tăng dung lượng; nén PDF không đảm bảo đưa về dưới ngưỡng.
- **Gửi URL công khai:** Claude không fetch URL; phải gửi base64 trong source.data.`
},
{
  id: 'qz-ccdv-036',
  topic: 'claude',
  level: 'senior',
  q: '[Applications] You attach cache_control: {type: "ephemeral"} to the end of a long system prompt (30K tokens). Later requests in the same session change only the user message. Why might cache_read_input_tokens stay zero?',
  options: [
    'The cache TTL expired (about 5 minutes of inactivity).',
    'The system prompt must be at the very beginning of the messages array, not at the end.',
    'Ephemeral cache only works for user messages, not system.',
    'You need to add cache_control to every user message as well.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: phương án 1.** Prompt cache có TTL khoảng 5 phút không hoạt động; nếu session im lặng lâu hơn, cache bị xóa và lượt sau sẽ là cache_creation_input_tokens. Vị trí system prompt ở cuối hay đầu messages không quan trọng miễn là nó là tiền tố dùng chung của toàn bộ request; ephemeral cache hoạt động cho system prompt; không cần gắn cache_control cho user message.`
},
{
  id: 'qz-ccdv-037',
  topic: 'claude',
  level: 'senior',
  q: '[Applications] A legal team asks 20 questions about the same 100-page contract in one session. You set cache_control on the contract document. What happens on the 2nd through 20th turns?',
  options: [
    'Each turn incurs full input token cost because the contract is re-sent, because later turns read the shared prefix from cache at the cheaper rate.',
    'The contract prefix is read from cache at the cheaper cache_read_input_tokens rate; only the new question incurs full input cost.',
    'Only the first turn is cached; subsequent turns are billed at double rate, because later turns read from cache at cache_read_input_tokens rate, not double.',
    'The cache is invalidated after the first turn because the user message changed, because cache is not invalidated just because user message changes.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “The contract prefix is read from cache at the cheaper cache_read_input_tokens rate; only the new question incurs full input cost.”** Phần dùng chung (hợp đồng) được lưu đệm một lần (cache_creation_input_tokens). Các lượt sau đọc tiền tố đó từ cache với giá cache_read_input_tokens rẻ hơn đáng kể; chỉ câu hỏi mới bị tính phí input đầy đủ. Cache không bị vô hiệu hóa chỉ vì user message thay đổi — đó chính là mục đích của prompt caching.`
},
{
  id: 'qz-ccdv-038',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Applications] Which statements about Web Search (server tool) vs. user-defined tools are true? (Choose 2)',
  options: [
    'Web Search is executed by Anthropic servers; user-defined tools are executed by your application.',
    'Both tool types require you to send tool_result back to the API.',
    'Web Search does not count toward your tool use rate limits.',
    'User-defined tools can return structured data; Web Search returns only unstructured text.'
  ],
  answer: [0, 2],
explain: `**Đáp án đúng: phương án 1 và 3.** Web Search là server-side tool: Anthropic thực thi tìm kiếm và trả kết quả ngay trong response (không cần bạn gửi tool_result). User-defined tools (client-side) yêu cầu ứng dụng của bạn thực thi và gửi tool_result qua request tiếp theo. Web Search có giới hạn riêng, không chia sẻ rate limit tool use của bạn. Cả hai loại đều có thể trả dữ liệu có cấu trúc (Web Search trả citation và kết quả có schema).

### Vì sao các phương án còn lại sai
- **Cả hai cần tool_result:** Web Search không cần; kết quả đã có trong response.
- **Web Search chỉ trả văn bản:** kết quả tìm kiếm có cấu trúc (title, url, snippet, citations).`
},
{
  id: 'qz-ccdv-039',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] You want Claude to stop generating exactly after it outputs a closing JSON brace "}". Which parameter achieves this?',
  options: [
    'max_tokens with a very small value.',
    'stop_sequences: ["}"]',
    'tool_choice: {"type": "none"}',
    'temperature: 0'
  ],
  answer: 1,
  explain: `**Đáp án đúng: phương án 2.** stop_sequences nhận mảng chuỗi; khi gặp chuỗi nào trong mảng, Claude dừng sinh ngay lập tức và chuỗi dừng đó không xuất hiện trong kết quả. Dùng ["}"] để cắt ngay sau JSON. max_tokens chỉ trần độ dài, tool_choice tắt công cụ, temperature kiểm soát ngẫu nhiên — không làm dừng ở ký tự cụ thể.`
},
{
  id: 'qz-ccdv-040',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] Your multi-tenant Java service uses a single Anthropic API key. To attribute rate limits per end user, which request field should you populate?',
  options: [
    'system prompt with the user ID to tag traffic.',
    'metadata: {user_id: "...", client_id: "..."}',
    'The first user message text contains the query.',
    'A custom HTTP header X-User-ID for rate limits.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “metadata: {user_id: \"...\", client_id: \"...\"}”** Trường metadata (client_id, user_id) trong request Messages API gắn thẻ cho Anthropic theo dõi sử dụng và phân bổ giới hạn tốc độ theo người dùng cuối, mà không làm nhiễu prompt. System prompt dùng cho hành vi mô hình, user message là nội dung hội thoại, và header HTTP tùy chỉnh không được API dùng để phân bổ rate limit.`
},
{
  id: 'qz-ccdv-041',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] You enable citations: {enabled: true} for a document Q&A feature. What appears in the response when Claude answers from the document?',
  options: [
    'A separate citations array at the top level of the response, because citations are inline plus in content block, not top-level only.',
    'Citation markers (e.g., [doc_0]) inline in the text, plus a citations array in the content block.',
    'Only a footnote section at the end of the answer, because citations appear inline throughout the text, not just at the end.',
    'A boolean flag cited: true with no source locations, because citations include document index, page, and quoted text.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Citation markers (e.g., [doc_0]) inline in the text, plus a citations array in the content block.”** Khi bật citations, Claude chèn các dấu trích dẫn dạng [doc_0], [doc_1]... ngay trong văn bản trả lời (inline), và khối content block chứa mảng citations chi tiết (document index, trang, đoạn văn bản được trích dẫn). Không phải mảng riêng ở cấp cao nhất, không chỉ footnote cuối, và không chỉ cờ boolean.`
},
{
  id: 'qz-ccdv-042',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Applications] Which statements about thinking tokens are true? (Choose 2)',
  options: [
    'Thinking tokens are counted as output tokens and billed at the output rate.',
    'Thinking tokens are free when you use thinking: {type: "adaptive"}.',
    'You can set a budget_tokens limit to control maximum thinking cost.',
    'Thinking tokens do not appear in the usage field of the response.'
  ],
  answer: [0, 2],
explain: `**Đáp án đúng: phương án 1 và 3.** Token tư duy (thinking tokens) được tính vào tổng output tokens và tính phí theo mức giá đầu ra (không miễn phí dù dùng adaptive). Bạn kiểm soát chi phí bằng budget_tokens trong cấu hình thinking (enabled hoặc adaptive). Token tư duy xuất hiện trong usage.output_tokens (và usage.cache_creation_input_tokens nếu có caching).

### Vì sao các phương án còn lại sai
- **Miễn phí với adaptive:** adaptive chỉ để mô hình tự quyết định mức suy luận; token vẫn tính phí.
- **Không xuất hiện trong usage:** thinking tokens có trong usage.output_tokens.`
},
{
  id: 'qz-ccdv-043',
  topic: 'claude',
  level: 'senior',
  q: '[Applications] Your Java client receives HTTP 429 with header retry-after: 45. What is the correct retry strategy?',
  options: [
    'Retry immediately in a loop until success, because immediate retry worsens rate limits instead of respecting retry-after.',
    'Wait 45 seconds, then retry with exponential backoff and jitter for subsequent retries.',
    'Switch to a different API key and retry immediately, because rotating keys violates policy.',
    'Return a cached response and never retry, because cache is temporary and never retrying abandons recoverable requests.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Wait 45 seconds, then retry with exponential backoff and jitter for subsequent retries.”** Header retry-after cho biết thời gian chờ tối thiểu (giây). Client phải chờ ít nhất thời gian đó, sau đó retry với backoff lũy thừa (exponential backoff) có thêm jitter (ngẫu nhiên nhỏ) để tránh thundering herd. Retry ngay lập tức làm tràn rate limit hơn; đổi key vi phạm chính sách; không retry vĩnh viễn làm mất tính năng.`
},
{
  id: 'qz-ccdv-044',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] You prefill Claude\'s response by adding an assistant message with the first few words, but the API returns HTTP 400 "unknown parameter" or similar error on newer models. What is the fix?',
  options: [
    'Add a beta header to enable prefill, because no beta header can enable prefill on newer Claude models.',
    'Move the assistant message before all user messages, because message order does not enable prefill on newer models.',
    'Remove the prefill and restructure as a user instruction or use thinking instead.',
    'Enable streaming; prefill only works with stream=true, because prefill is unsupported on newer models.'
  ],
  answer: 2,
  explain: `**Đáp án đúng: “Remove the prefill and restructure as a user instruction or use thinking instead.”** Trên các model Claude mới (Opus 5.5, Sonnet 5.5, Haiku 5.5, Fable 5.2), prefill (gửi tin nhắn assistant với nội dung đầu) không được hỗ trợ và gây lỗi 400. Cách khắc phục: xoá prefill, viết lại thành hướng dẫn trong tin nhắn user, hoặc dùng thinking để định dạng đầu ra. Không có beta header, thứ tự tin nhắn, hay streaming nào bật được prefill trên model mới.`
},
{
  id: 'qz-ccdv-045',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] You send an image to Claude via Messages API. What is the correct format for the image block?',
  options: [
    '{"type": "image", "source": {"type": "url", "url": "https://example.com/img.png"}}',
    '{"type": "image", "source": {"type": "base64", "media_type": "image/png", "data": "iVBORw0K..."}}',
    '{"type": "image", "source": {"type": "file", "file_path": "/tmp/img.png"}}',
    '{"type": "image", "url": "https://example.com/img.png"}'
  ],
  answer: 1,
  explain: `**Đáp án đúng: phương án 2.** Hình ảnh phải mã hóa base64, đặt trong source.data cùng media_type (image/png, image/jpeg, image/gif, image/webp) và type: "base64". Claude không tải ảnh từ URL (không hỗ trợ source.type: "url"), không đọc đường dẫn file local, và không nhận URL trực tiếp ở cấp cao nhất.`
},
{
  id: 'qz-ccdv-046',
  topic: 'claude',
  level: 'senior',
  q: '[Applications] Your production code pins model ID "claude-opus-5-5-20251022". Six months later, requests start failing with 404. What happened and what should you do?',
  options: [
    'The API key expired; generate a new key.',
    'That model version was retired; update to a supported model ID and retest.',
    'Your account was downgraded; contact sales to restore access.',
    'The model name format changed; use "opus-5.5" without date.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: phương án 2.** Anthropic định kỳ ngừng hỗ trợ các phiên bản model có ngày (dated model IDs). Khi phiên bản bị retire, request đến ID đó trả 404. Cần cập nhật sang ID model được hỗ trợ hiện tại (có thể là bản mới hơn có ngày mới, hoặc alias như "claude-opus-5-5-latest") và chạy lại test suite vì hành vi, giá, context window có thể thay đổi. Không phải do key hết hạn, hạ cấp tài khoản, hay đổi format tên.`
},
{
  id: 'qz-ccdv-047',
  topic: 'claude',
  level: 'mid',
  q: '[Agents] In a basic agent loop using the Messages API, what is the correct sequence after Claude returns a tool_use block?',
    options: [
    'Return the tool_result in the same HTTP stream instead of sending a brand new request.',
    'Execute the tool locally, then send a new Messages request with a user message containing tool_result.',
    'Ask Anthropic to run the tool through a separate tool-calling endpoint and keep streaming.',
    'Skip the tool_use block entirely, then ask the user what the agent should do next.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Thực thi công cục bộ, rồi gửi request Mới với user message chứa tool_result.”** Vòng lặp agent cơ bản với Messages API: (1) backend gửi request kèm định nghĩa công cụ; (2) Claude trả về tool_use khi cần gọi công cụ; (3) ứng dụng thực thi công cục bộ và thu được kết quả; (4) gửi một request MỚI (không phải cùng stream) với role user chứa tool_result, kèm tool_use_id khớp với tool_use đã nhận; (5) lặp lại cho đến khi stop_reason là end_turn hoặc max_tokens.

### Vì sao các phương án còn lại sai
- **Gửi tool_result trong cùng stream:** tool_result không được gửi trong stream cũ; phải dùng request mới.
- **Gọi công cụ qua endpoint riêng của Anthropic:** không có endpoint riêng để chạy tool; ứng dụng của bạn tự thực thi.
- **Bỏ qua tool_use và hỏi người dùng:** Claude đang chờ kết quả công cụ, bỏ qua làm vòng lặp treo và mất ngữ cảnh.

> Mẹo senior: Luôn gắn tool_use_id khớp vào tool_result để Claude ghép kết quả với lệnh gọi đúng.`
},
{
  id: 'qz-ccdv-048',
  topic: 'claude',
  level: 'mid',
  q: '[Agents] The agent response has stop_reason "pause_turn". What should your application do?',
    options: [
    'Treat pause_turn as a fatal error and retry the same request right away without thinking.',
    'Execute any pending tool_use blocks, send tool_result in a new request, and continue the loop.',
    'Stop the agent loop immediately and mark the overall task as complete, then stop the run.',
    'Send an empty user message to resume the agent loop after a pause_turn response.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Thực thi các tool_use đang chờ, gửi tool_result qua request mới, rồi tiếp tục vòng lặp.”** pause_turn có nghĩa là Claude đã dùng hết ngân sách token hoặc thời gian cho lượt hiện tại, nhưng vẫn còn tool_use chưa hoàn tất. Đây không phải lỗi, cũng không phải dấu hiệu task hoàn thành. Ứng dụng cần: (1) thực thi mọi tool_use đang chờ, (2) gửi tool_result (có tool_use_id khớp) trong một request user mới, (3) tiếp tục vòng lặp cho đến khi nhận end_turn.

### Vì sao các phương án còn lại sai
- **Xem pause_turn là lỗi và retry ngay:** pause_turn không phải lỗi; retry cùng request không giải quyết vấn đề.
- **Dừng vòng lặp và coi task là xong:** task chưa hoàn thành vì còn tool_use chưa có kết quả.
- **Gửi tin nhắn người dùng trống để tiếp tục:** tin nhắn rỗng không cung cấp tool_result mà Claude đang chờ, nên vòng lặp sẽ treo.

> Mẹo senior: Luôn kiểm tra tool_use_id khi gửi tool_result để Claude ghép đúng kết quả với lệnh gọi tương ứng.`
},
{
  id: 'qz-ccdv-049',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Agents] Claude returns multiple tool_use blocks in a single response. Which statements are correct? (Choose 2)',
  options: [
    'Your application must execute all tool_use blocks before sending the next request.',
    'You can choose to execute only the first tool_use and ignore the rest.',
    'Each tool_use requires a separate tool_result with matching tool_use_id in the next user message.',
    'Multiple tool_use blocks are only possible with tool_choice: {"type": "any"}'
  ],
  answer: [0, 2],
explain: `**Đáp án đúng: phương án 1 và 3.** Khi Claude trả nhiều tool_use trong một lượt, ứng dụng nên thực thi tất cả (song song hoặc lần lượt), sau đó gửi một request user chứa nhiều tool_result (mỗi tool_result có tool_use_id khớp với tool_use tương ứng). Không được bỏ qua tool_use nào (Claude mong đợi kết quả cho tất cả). Multiple tool_use hoạt động với tool_choice auto (mặc định), required, any — không độc quyền cho any.

### Vì sao các phương án còn lại sai
- **Chỉ thực thi cái đầu:** làm treo agent vì Claude chờ kết quả các tool còn lại.
- **Chỉ any mới cho nhiều tool_use:** auto và required cũng có thể trả nhiều tool_use.`
},
{
  id: 'qz-ccdv-050',
  topic: 'claude',
  level: 'mid',
  q: '[Agents] You want Claude to call exactly one tool per turn, never multiple. Which tool_choice setting enforces this?',
    options: [
    'tool_choice: {"type": "auto"} — zero or more tools',
    'tool_choice: {"type": "any"} — one or more tools allowed',
    'tool_choice: {"type": "tool", "name": "my_tool"}',
    'tool_choice: {"type": "required"} — at least one tool'
  ],
  answer: 2,
  explain: `**Đáp án đúng: “tool_choice: {"type": "tool", "name": "my_tool"}” bắt buộc Claude gọi chính xác một công cụ (my_tool) trong lượt đó.** tool_choice kiểu tool với tên công cụ chỉ định việc duy nhất được phép gọi; Claude không được gọi công cụ khác hay gọi nhiều lần. auto cho phép gọi 0 hoặc nhiều công cụ, any bắt buộc ít nhất một nhưng có thể nhiều, required cũng ít nhất một mà không giới hạn số lượng, và none cấm gọi công cụ hoàn toàn — không một cái nào đảm bảo việc gọi đúng một công cụ duy nhất.

### Vì sao các phương án còn lại sai
- **auto:** Claude có thể gọi không công cụ hoặc nhiều công cụ, không giới hạn ở một.
- **any:** bắt buộc dùng công cụ nhưng cho phép nhiều công cụ cùng lượt.
- **required:** bắt buộc ít nhất một công cụ, nhưng không chặn việc gọi nhiều công cụ.

> Mẹo senior: Dùng tool_choice: {"type": "tool", "name": "..."} khi agent phải gọi đúng một công cụ cụ thể trước khi tiếp tục, ví dụ lấy mã OTP trước khi xác thực.`
},
{
  id: 'qz-ccdv-051',
  topic: 'claude',
  level: 'mid',
  q: '[Agents] A user-defined tool (your code) returns HTTP 500 from an external API. What should your agent do?',
    options: [
    'Retry the same tool call immediately in a loop until it succeeds or the external API blocks you.',
    'Send a tool_result with is_error: true and the error details, letting Claude decide how to recover.',
    'Stop the agent loop and show the 500 error to the user without trying any recovery.',
    'Omit the tool_result and continue with a new user message, leaving Claude without the error context.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Gửi tool_result có is_error: true và chi tiết lỗi, để Claude tự quyết định cách phục hồi.”** Khi công cụ do ứng dụng triển khai gọi API bên ngoài và nhận HTTP 500, bạn không nên lặp lại ngay cùng lời gọi (có thể làm quá tải API bên ngoài), cũng không nên dừng toàn bộ vòng lặp hay bỏ qua tool_result. Cách xử lý đúng: gửi tool_result với is_error: true, kèm mô tả lỗi và mã trạng thái, rồi để Claude dựa vào đó quyết định: thử lại với tham số khác, gọi công cụ khác, hoặc hỏi người dùng. tool_use_id trong tool_result phải khớp với tool_use gốc.

### Vì sao các phương án còn lại sai
- **Retry ngay lập tức trong vòng lặp:** có thể làm tràn giới hạn tốc độ của API bên ngoài và không giúp phục hồi.
- **Dừng vòng lặp và hiện lỗi 500:** mất khả năng tự phục hồi, agent không còn cơ hội chỉnh sửa.
- **Bỏ qua tool_result:** Claude mất ngữ cảnh về kết quả cuộc gọi và vòng lặp sẽ treo chờ kết quả.

> Mẹo senior: is_error: true là cách chuẩn để báo cho Claude biết công cụ thất bại; kèm mã trạng thái và thông điệp ngắn gọn giúp Claude đưa ra quyết định phục hồi phù hợp.`
},
{
  id: 'qz-ccdv-052',
  topic: 'claude',
  level: 'mid',
  q: '[Agents] When sending tool_result back to the Messages API, which field must match the original tool_use?',
  options: [
    'tool_name',
    'tool_use_id',
    'input',
    'cache_control'
  ],
  answer: 1,
  explain: `**Đáp án đúng: phương án 2.** Mỗi tool_result bắt buộc có tool_use_id khớp chính xác với tool_use_id trong tool_use mà Claude đã yêu cầu. Đây là khóa để Claude ghép kết quả với lời gọi đúng. tool_name không bắt buộc trong tool_result (dù có thể thêm để debug), input là tham số đầu vào của tool_use (không phải tool_result), và cache_control không liên quan.`
},
{
  id: 'qz-ccdv-053',
  topic: 'claude',
  level: 'mid',
  q: '[Agents] You want to encourage Claude to use tools more aggressively for a coding agent. Which approach helps?',
    options: [
    'Set temperature to 1.5 to make Claude more creative when choosing tools.',
    'Add more detailed tool descriptions and examples in the system prompt.',
    'Disable all tools and rely on text output, so Claude cannot call any tool.',
    'Use tool_choice: {"type": "none"} for the first turn, which bans all tool calls.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Thêm mô tả công cụ chi tiết và ví dụ trong system prompt.”** Để khuyến khích Claude dùng công cụ nhiều hơn, bạn nên viết mô tả (description) rõ ràng, cụ thể cho mỗi công cụ trong input_schema, kèm ví dụ về tình huống nên gọi và định dạng tham số. Claude dựa vào mô tả này để quyết định lúc nào và cách gọi từng công cụ. Temperature cao làm tăng ngẫu nhiên, không khiến Claude ưu tiên gọi công cụ; tắt hết công cụ thì Claude không gọi được; tool_choice none cấm gọi công cụ ngay từ lượt đầu.

### Vì sao các phương án còn lại sai
- **Tăng temperature lên 1.5:** làm cho đầu ra ngẫu nhiên hơn, không khiến Claude ưu tiên gọi công cụ.
- **Tắt tất cả công cụ, chỉ dùng văn bản:** Claude không còn công cụ nào để gọi, hoàn toàn trái yêu cầu.
- **tool_choice none ở lượt đầu:** cấm gọi công cụ, nên agent không thể thực hiện tác vụ coding cần công cụ.

> Mẹo senior: Mô tả công cụ nên nêu rõ mục đích, đầu vào mong đợi và ví dụ thực tế; đây là yếu tố quan trọng nhất khiến Claude chọn đúng công cụ.`
},
{
  id: 'qz-ccdv-054',
  topic: 'claude',
  level: 'mid',
  q: '[Agents] To use an MCP connector in the Messages API, which beta header is required?',
  options: [
    'anthropic-beta: mcp-2025-06-18',
    'anthropic-beta: prompt-caching-2024-07-31',
    'anthropic-beta: messages-2023-12-15',
    'anthropic-beta: tools-2024-04-04'
  ],
  answer: 0,
  explain: `**Đáp án đúng: phương án 1.** Kết nối MCP (Model Context Protocol) qua Messages API yêu cầu header beta "anthropic-beta: mcp-2025-06-18" (hoặc phiên bản mới hơn theo tài liệu). Các beta header khác: prompt-caching cho caching, messages cho API phiên bản, tools cho công cụ — không bật MCP.`
},
{
  id: 'qz-ccdv-055',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Agents] Which statements about MCP connectors in the Messages API are true? (Choose 2)',
  options: [
    'MCP connectors let Claude call external tools hosted on MCP servers without your application implementing each tool.',
    'You must still define each MCP tool in the tools array of the request.',
    'MCP connectors support reading resources and prompting templates from the MCP server.',
    'MCP connectors work without any beta header.'
  ],
  answer: [0, 2],
explain: `**Đáp án đúng: phương án 1 và 3.** MCP connector cho phép Claude truy cập công cụ, tài nguyên (resources) và mẫu prompt (prompts) từ MCP server bên ngoài, mà ứng dụng không cần tự triển khai từng tool. Bạn KHÔNG định nghĩa tool MCP trong mảng tools của request (chỉ cần mcp_servers config). MCP connector bắt buộc header beta mcp-2025-06-18.

### Vì sao các phương án còn lại sai
- **Phải định nghĩa tool trong tools array:** tool MCP do server cung cấp, không khai báo trong request.
- **Không cần beta header:** bắt buộc header anthropic-beta: mcp-2025-06-18.`
},
{
  id: 'qz-ccdv-056',
  topic: 'claude',
  level: 'mid',
  q: '[Agents] You use structured outputs (output_config.format: "json_schema") for a data extraction agent. What is a key requirement?',
    options: [
    'The schema must be a valid JSON Schema Draft 2020-12, and the model will always output valid JSON matching it.',
    'You must disable streaming; structured output only works with non-streaming responses, not with server-sent events.',
    'The schema can be any JSON object; Claude will infer the structure and fill missing fields automatically.',
    'Structured output replaces the need for tool definitions and removes the need for a tool-calling loop.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: “Schema phải là JSON Schema Draft 2020-12 hợp lệ, và mô hình sẽ luôn xuất ra JSON hợp lệ khớp schema.”** Khi dùng output_config.format: "json_schema", schema bạn cung cấp phải tuân thủ tiêu chuẩn JSON Schema Draft 2020-12. Khi bật, Claude đảm bảo đáp án cuối là JSON hợp lệ khớp schema; nếu không, API sẽ lỗi hoặc retry nội bộ. Structured output vẫn hoạt động khi streaming (trả về các delta JSON), schema không thể là đối tượng JSON tùy ý, và structured output dùng cho đáp án cuối cùng chứ không thay thế tool definitions (dùng để gọi công cụ).

### Vì sao các phương án còn lại sai
- **Tắt streaming:** structured output hoạt động cả với streaming, không nhất thiết phải tắt.
- **Schema là bất kỳ đối tượng JSON nào:** schema phải chuẩn JSON Schema, không phải tự ý suy luận.
- **Thay thế tool definitions:** structured output chỉ định dạng đáp án cuối, không thay thế định nghĩa công cụ dùng để gọi tool.

> Mẹo senior: Dùng structured output khi cần đáp án có cấu trúc chắc chắn (ví dụ trích xuất hóa đơn), nhưng giữ tool definitions cho các bước gọi công cụ trung gian.`
},
{
  id: 'qz-ccdv-057',
  topic: 'claude',
  level: 'mid',
  q: '[Agents] In an agent transcript, you notice get_order with the same order_id is called three times in a row. What is a likely cause and fix?',
    options: [
    'The model is hallucinating; increase temperature so Claude tries harder and stops repeating the same call again.',
    'The tool result did not contain the expected data, so Claude retries; ensure tool returns complete data and add a description hint.',
    'The API key has a bug; rotate the key and retry the call from the beginning with a new request, then confirm the key works.',
    'This is normal behavior for idempotent tools; no action needed only if the result is identical and safe each time.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Kết quả tool không chứa dữ liệu mong đợi nên Claude thử lại; hãy đảm bảo tool trả về đầy đủ dữ liệu và thêm mô tả gợi ý.”** Gọi lại cùng công cụ với cùng order_id thường xảy ra khi kết quả trước đó thiếu trường, trả lỗi, hoặc dữ liệu không như Claude mong đợi, nên Claude cho là chưa thành công và thử lại. Cách sửa: (1) đảm bảo tool trả về đầy đủ dữ liệu mong đợi, (2) thêm mô tả hoặc gợi ý trong định nghĩa công cụ/system prompt về định dạng kết quả. Tăng temperature làm vấn đề trầm trọng hơn; không phải bug khóa API; và không phải hành vi bình thường cho công cụ bất biến trừ khi có lý do rõ ràng.

### Vì sao các phương án còn lại sai
- **Mô hình bị ảo ảnh, tăng temperature:** temperature cao làm ngẫu nhiên hơn, không giải quyết thiếu dữ liệu kết quả.
- **Khóa API bị lỗi, xoay khóa:** không phải vấn đề khóa API; lỗi nằm ở kết quả công cụ.
- **Hành vi bình thường cho công cụ bất biến:** chỉ chấp nhận nếu kết quả giống hệt và an toàn mỗi lần, không phải lặp lại liên ba lần.

> Mẹo senior: Khi một công cụ được gọi lặp lại cùng tham số, hãy kiểm tra xem tool_result có đầy đủ trường cần thiết và có mô tả rõ ràng cho Claude.`
},
{
  id: 'qz-ccdv-058',
  topic: 'claude',
  level: 'mid',
  q: '[Agents] An orchestrator delegates a task to a sub-agent by sending a brief: "Fix the bug discussed in the previous turn." What is a best practice for the brief?',
    options: [
    'Keep it extremely short; the sub-agent has full context from the orchestrator and history.',
    'Include the specific file paths, error messages, and the exact change needed — treat it like a ticket.',
    'Omit the brief and let the sub-agent figure it out from the full conversation history.',
    'Send the entire conversation history as the brief so the sub-agent sees everything.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Bao gồm đường dẫn tệp cụ thể, thông báo lỗi và thay đổi chính xác cần làm — coi nó như một ticket.”** Brief gửi cho sub-agent nên đầy đủ và rõ ràng (đường dẫn tệp, thông báo lỗi, thay đổi mong đợi) như một ticket làm việc. Sub-agent không tự động sở hữu toàn bộ ngữ cảnh: nó có context window riêng, tách biệt với orchestrator. Brief quá ngắn gây mơ hồ, không gửi brief thì sub-agent không biết nhiệm vụ, và gửi toàn bộ lịch sử lãng phí token và làm nhiễu đầu vào.

### Vì sao các phương án còn lại sai
- **Giữ ngắn gọn nhất có thể:** sub-agent không có toàn bộ ngữ cảnh, brief ngắn gây mơ hồ nhiệm vụ.
- **Bỏ qua brief, để sub-agent tự suy luận từ lịch sử:** sub-agent không biết nhiệm vụ nếu không có brief rõ ràng.
- **Gửi toàn bộ lịch sử làm brief:** lãng phí token, làm nhiễu đầu vào, và không phải cách dùng brief đúng đắn.

> Mẹo senior: Viết brief cho sub-agent như viết ticket cho đồng nghiệp — đủ thông tin để họ thực hiện mà không cần hỏi lại.`
},
{
  id: 'qz-ccdv-059',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Agents] A single request includes both a server tool (web_search) and a client tool (get_order). Which statements are true? (Choose 2)',
  options: [
    'Claude can call both tool types in the same turn.',
    'Web Search results are returned directly in the response; get_order requires a tool_result in the next request.',
    'Both tools require your application to send tool_result back.',
    'You cannot mix server and client tools in one request.'
  ],
  answer: [0, 1],
explain: `**Đáp án đúng: phương án 1 và 2.** Một request có thể định nghĩa cả server tool (web_search, code_execution) và client tool (do bạn triển khai). Trong một lượt, Claude có thể gọi cả hai loại. Kết quả Web Search đến ngay trong response (không cần tool_result); client tool cần ứng dụng thực thi và gửi tool_result qua request tiếp theo. Không bị cấm trộn hai loại.

### Vì sao các phương án còn lại sai
- **Cả hai cần tool_result:** server tool không cần.
- **Không được trộn:** hoàn toàn được phép và phổ biến trong agent phức tạp.`
},
{
  id: 'qz-ccdv-060',
  topic: 'claude',
  level: 'senior',
  q: '[Agents] Your agent loop receives a response with stop_reason "max_tokens" and the last content block is a tool_use (incomplete). What should you do?',
    options: [
    'Treat the tool_use as complete and execute it immediately without validating the input.',
    'Send a new request with the same messages plus a user message asking Claude to continue.',
    'Discard the incomplete tool_use, increase max_tokens, and retry the whole turn from the last user message.',
    'Send tool_result with is_error: true for the incomplete tool_use and ask Claude to ignore it.'
  ],
  answer: 2,
  explain: `**Đáp án đúng: “Loại bỏ tool_use không hoàn chỉnh, tăng max_tokens, rồi thử lại toàn bộ lượt từ tin nhắn người dùng cuối cùng.”** Khi stop_reason là max_tokens và khối cuối cùng là tool_use bị cắt giữa chừng, tool_use đó KHÔNG hợp lệ (thiếu input, thiếu id, hoặc JSON không đầy đủ). Bạn không được thực thi hoặc gửi tool_result cho tool_use hỏng. Cách xử lý: tăng max_tokens trong request tiếp theo và thử lại từ tin nhắn người dùng cuối cùng (loại bỏ phản hồi bị cắt). Hỏi Claude "tiếp tục" không khôi phục tool_use bị hỏng; gửi tool_result lỗi cho tool không tồn tại cũng sai.

### Vì sao các phương án còn lại sai
- **Xem tool_use là hoàn chỉnh và thực thi:** tool_use bị cắt không đủ thông tin để chạy an toàn.
- **Gửi tin nhắn người dùng hỏi Claude tiếp tục:** không khôi phục được tool_use đã bị cắt giữa chừng.
- **Gửi tool_result is_error: true cho tool_use không hoàn chỉnh:** tool đó không tồn tại, không nên gửi kết quả cho nó.

> Mẹo senior: Luôn loại bỏ response bị cắt và bắt đầu lại từ tin nhắn người dùng cuối cùng khi gặp stop_reason max_tokens kèm tool_use không đầy đủ.`
},
{
  id: 'qz-ccdv-061',
  topic: 'claude',
  level: 'senior',
  q: '[Applications] You enable prompt caching on a 50K-token system prompt. After 10 minutes of inactivity, the next request shows cache_creation_input_tokens instead of cache_read_input_tokens. Why?',
  options: [
    'The cache TTL expired (approximately 5 minutes of inactivity).',
    'The system prompt was modified by a single character.',
    'Cache only works for user messages, not system prompts.',
    'The API key was rotated during the idle period.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: phương án 1.** Prompt cache có thời gian sống (TTL) khoảng 5 phút không hoạt động. Sau 10 phút im lặng, cache bị xóa và request tiếp theo phải tạo lại (cache_creation_input_tokens). Thay đổi nội dung prompt cũng làm mất cache, nhưng trong tình huống này prompt không đổi — chỉ là hết TTL. Cache hoạt động cho system prompt, và xoay khóa API không xóa cache (cache gắn với nội dung prompt, không phải khóa).`
},
{
  id: 'qz-ccdv-062',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] A Java service sends a Messages API request with a 100-page PDF (base64, application/pdf) and receives HTTP 413 Payload Too Large. What is the immediate fix?',
    options: [
    'Compress the PDF with gzip before base64 encoding, since the API expects raw base64.',
    'Split the PDF into smaller chunks under the size limit and send multiple requests.',
    'Upload the PDF to S3 and send the presigned URL instead, because Claude cannot fetch URLs.',
    'Switch to a model with a larger context window, which does not fix the HTTP payload limit.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Chia PDF thành các phần nhỏ hơn nằm dưới giới hạn kích thước, rồi gửi nhiều request.”** Messages API giới hạn kích thước request (khoảng 32 MB sau mã hóa base64). Base64 làm tăng dung lượng khoảng 33%, nên nén gzip trước khi base64 không giúp, vì API nhận dữ liệu base64 thô. Claude cũng không tải file từ URL (S3 hay bất kỳ đâu). Bạn phải chia nhỏ PDF (tách trang, dùng OCR trích xuất văn bản, hoặc tóm tắt trước) để mỗi request nằm dưới ngưỡng. Context window lớn hơn không giải quyết giới hạn payload HTTP.

### Vì sao các phương án còn lại sai
- **Nén gzip trước khi base64:** API nhận base64 thô, nén trước không làm giảm kích thước base64 gửi đi.
- **Tải PDF lên S3 và gửi URL:** Claude không tự tải nội dung từ URL, phải gửi dữ liệu nhị phân base64.
- **Chuyển sang model có context window lớn hơn:** context window lớn hơn không mở rộng giới hạn kích thước payload HTTP.

> Mẹo senior: Với file lớn, hãy tách PDF theo trang hoặc trích xuất văn bản bằng OCR trước khi gửi, thay vì cố gửi toàn bộ file một lần.`
},
{
  id: 'qz-ccdv-063',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Applications] Which statements about the Count Tokens endpoint are correct? (Choose 2)',
  options: [
    'It uses the exact tokenizer of the specified model.',
    'It incurs the same cost as a Messages API call with the same input.',
    'It can count tokens for a list of messages including images and documents.',
    'It requires an admin API key.'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: phương án 1 và 3.** Count Tokens endpoint dùng tokenizer chính xác của model được chỉ định (trả về input_tokens), hỗ trợ đếm cho messages chứa text, images, documents. Endpoint này thường miễn phí hoặc giá cực thấp, không tính phí như Messages API. Không cần khóa admin — khóa API thông thường có quyền truy cập là đủ.`
},
{
  id: 'qz-ccdv-064',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] You want to use the Messages API beta header for prompt caching. Which header value is correct?',
  options: [
    'anthropic-beta: prompt-caching-2024-07-31',
    'anthropic-beta: cache-2024-01-01',
    'anthropic-beta: messages-2023-12-15',
    'anthropic-beta: tools-2024-04-04'
  ],
  answer: 0,
  explain: `**Đáp án đúng: phương án 1.** Prompt caching (éphemeral cache) yêu cầu beta header "anthropic-beta: prompt-caching-2024-07-31" (hoặc phiên bản mới hơn theo tài liệu). Header messages là cho API cơ bản, tools cho công cụ, và cache-2024-01-01 không phải giá trị chuẩn.`
},
{
  id: 'qz-ccdv-065',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] Your app uses the Batch API to process 50,000 summarization requests. The batch finishes with processing_status "ended". You download the results file. What format is each line?',
    options: [
    'A JSON object with custom_id, result (containing type, message, or error), and no other fields.',
    'A CSV row with custom_id, status, and output_text for every request in the batch.',
    'A plain text line with only the summary and no custom_id or metadata fields.',
    'An XML fragment wrapping each response instead of a JSONL results file at all.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: “Một đối tượng JSON chứa custom_id, result (có type, message hoặc error), và không có trường khác.”** File kết quả của Batch API là JSONL (mỗi dòng là một đối tượng JSON). Mỗi dòng chứa custom_id (khớp với request gốc) và result (đối tượng có type là "succeeded", "errored", hoặc "canceled", cùng message hoặc error). Kết quả không phải CSV, văn bản thuần, hay mảnh XML.

### Vì sao các phương án còn lại sai
- **Dòng CSV:** Batch API trả về JSONL, không phải định dạng CSV.
- **Văn bản thuần chỉ có tóm tắt:** mỗi dòng phải chứa custom_id để ánh xạ kết quả về request gốc.
- **Kết quả không được đóng gói thành mảnh XML, mà là JSONL.**

> Mẹo senior: Dùng custom_id trong mỗi request batch để dễ dàng ghép kết quả tải về với tài liệu gốc khi xử lý hàng chục nghìn văn bản.`
},
{
  id: 'qz-ccdv-066',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Applications] You stream a Messages API response with citations enabled. Which event types can appear in the stream? (Choose 2)',
  options: [
    'content_block_delta with type text_delta',
    'content_block_delta with type citation_delta',
    'message_start with a citations array at the top level',
    'A separate HTTP response for citations after the stream ends'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: phương án 1 và 2.** Khi bật citations, dòng sự kiện (SSE) chứa content_block_delta kiểu text_delta cho văn bản, và content_block_delta kiểu citation_delta cho các dấu trích dẫn (doc index, vị trí). Citation không xuất hiện ở message_start cấp cao nhất, và không có phản hồi HTTP riêng cho citations.`
},
{
  id: 'qz-ccdv-067',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] A Java client receives HTTP 400 with error message "messages.0: content block 0 is too large". What is the likely cause?',
    options: [
    'The API key has insufficient permissions to send large content blocks at all.',
    'A single content block (e.g., a large image or document) exceeds the per-block size limit.',
    'The total request body exceeds the HTTP server limit, not just one content block.',
    'The model context window is full, which is a different limit from per-block size.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Một khối nội dung đơn lẻ (ảnh hoặc tài liệu lớn) vượt quá giới hạn kích thước cho mỗi khối.”** Lỗi "content block X is too large" nghĩa là một block nội dung (ví dụ ảnh base64 lớn hoặc PDF lớn) vượt quá ngưỡng kích thước dành cho mỗi block, khác với giới hạn tổng request body hay context window. Cách khắc phục: chia nhỏ tài liệu, nén ảnh, hoặc dùng định dạng nhẹ hơn. Không liên quan đến quyền khóa API, tổng body request, hay context window.

### Vì sao các phương án còn lại sai
- **Khóa API không đủ quyền:** lỗi phân quyền thường là 401/403, không phải lỗi kích thước block.
- **Tổng body request vượt quá giới hạn HTTP:** đây là giới hạn riêng của mỗi block, không phải tổng kích thước request.
- **Context window đầy:** context window giới hạn tổng token hội thoại, không phải kích thước một block nội dung.

> Mẹo senior: Trước khi gửi ảnh hoặc PDF lớn, hãy kiểm tra kích thước từng block và chia nhỏ nếu vượt quá ngưỡng cho phép của model.`
},
{
  id: 'qz-ccdv-068',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] You send a request with metadata: {user_id: "user_123", client_id: "app_456"}. Where does this metadata appear for monitoring?',
    options: [
    'In the response usage field, which lists token counts only and not custom tags.',
    'In the Anthropic Console usage dashboard and logs for rate-limit attribution.',
    'In the message content as a hidden field visible to the end user.',
    'It is ignored by the API and has no effect on monitoring at all.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Trong bảng điều khiển sử dụng (Console) và nhật ký của Anthropic để phân bổ giới hạn tốc độ.”** Trường metadata (user_id, client_id) trong request Messages API được Anthropic ghi nhận vào bảng điều khiển sử dụng và nhật ký, dùng để phân bổ giới hạn tốc độ (rate-limit attribution) và theo dõi sử dụng theo người dùng cuối. Metadata không xuất hiện trong trường usage của phản hồi, không được chèn vào nội dung tin nhắn, và cũng không bị API bỏ qua.

### Vì sao các phương án còn lại sai
- **Trường usage của phản hồi:** usage chỉ thống kê số token, không chứa metadata do khách hàng gửi.
- **Nội dung tin nhắn như trường ẩn:** metadata không hiển thị trong nội dung hội thoại.
- **API bỏ qua metadata:** API ghi nhận metadata để theo dõi và phân bổ giới hạn tốc độ, không bỏ qua.

> Mẹo senior: Đặt user_id và client_id vào metadata giúp bạn phân tích chi phí và giới hạn tốc độ theo từng khách hàng trên bảng điều khiển Anthropic.`
},
{
  id: 'qz-ccdv-069',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Applications] Which statements about image input in Messages API are true? (Choose 2)',
  options: [
    'Images must be base64-encoded with media_type image/png, image/jpeg, image/gif, or image/webp.',
    'You can provide a public HTTPS URL and Claude will fetch the image.',
    'The source.type must be "base64" and source.data contains the base64 string.',
    'Images are limited to 1 MB each after base64 encoding.'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: phương án 1 và 3.** Hình ảnh phải mã hóa base64, đặt trong source.data với media_type là image/png, image/jpeg, image/gif, hoặc image/webp, và source.type: "base64". Claude KHÔNG tải ảnh từ URL (không hỗ trợ source.type: "url"). Giới hạn kích thước ảnh là khoảng 5 MB (trước base64) hoặc 20 MP pixel, không phải 1 MB sau base64.`
},
{
  id: 'qz-ccdv-070',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] Your production code uses model alias "claude-sonnet-5-5-latest". What happens when Anthropic releases a new Sonnet 5.5 point release?',
  options: [
    'Requests automatically use the new point release without code changes.',
    'Requests fail with 404 until you update the model ID.',
    'The alias is frozen to the version at the time of first use.',
    'You receive an email and have 30 days to migrate.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: phương án 1.** Alias "latest" (ví dụ claude-sonnet-5-5-latest) luôn trỏ đến bản phát hành điểm (point release) mới nhất của dòng model đó. Khi Anthropic phát hành bản mới, request dùng alias này tự động dùng bản mới mà không cần đổi code. Lưu ý: hành vi, giá, context có thể thay đổi nhẹ — nên test trước khi đưa alias "latest" vào production quan trọng.`
},
{
  id: 'qz-ccdv-071',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] You set stop_sequences: ["\n\nHuman:", "\n\nAssistant:"] in a chat completion request. When does Claude stop generating?',
  options: [
    'When it generates either of the exact strings in the array.',
    'When it generates any word from the stop sequences.',
    'Only at the end of a complete sentence.',
    'After max_tokens is reached, regardless of stop sequences.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: phương án 1.** stop_sequences là mảng chuỗi; Claude dừng sinh NGAY LẬP TỨC khi gặp bất kỳ chuỗi nào trong mảng (khớp chính xác, phân biệt chữ hoa/thường). Chuỗi dừng KHÔNG xuất hiện trong kết quả trả về. Không dừng ở từ đơn lẻ, không chờ hết câu, và ưu tiên dừng theo stop_sequences trước max_tokens.`
},
{
  id: 'qz-ccdv-072',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Applications] A request returns HTTP 529 (Overloaded). Which retry strategies are appropriate? (Choose 2)',
  options: [
    'Retry immediately in a tight loop.',
    'Wait with exponential backoff and jitter, respecting any retry-after header.',
    'Switch to a different model via the fallbacks beta header on subsequent requests.',
    'Abort and show a permanent error to the user.'
  ],
  answer: [1, 2],
  explain: `**Đáp án đúng: phương án 2 và 3.** HTTP 529 có nghĩa là hệ thống quá tải (tạm thời). Chiến lược đúng: (1) Chờ với backoff lũy thừa có jitter, tuân thủ header retry-after nếu có. (2) Sử dụng beta header fallbacks ("anthropic-beta: fallbacks") để API tự chuyển sang model dự phòng. Retry ngay lập tức làm tràn hơn; abort vĩnh viễn mất tính năng có thể phục hồi.`
},
{
  id: 'qz-ccdv-073',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] You want to estimate the cost of a 200K-token document before enabling prompt caching. Which API call gives the exact token count for that document?',
    options: [
    'POST /v1/messages with max_tokens: 100',
    'POST /v1/count_tokens with the document content',
    'GET /v1/models to list available models',
    'GET /v1/usage to check monthly token usage'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “POST /v1/count_tokens with the document content.”** Endpoint count_tokens nhận nội dung tài liệu (và ảnh, văn bản) và trả về số input_tokens chính xác theo tokenizer của model được chỉ định. Dùng để ước lượng chi phí prompt caching (cache_creation_input_tokens, cache_read_input_tokens) trước khi gửi request thật. /v1/messages gửi request thật tốn tiền; /v1/models chỉ trả metadata model; /v1/usage chỉ thống kê mức sử dụng tài khoản, không đếm văn bản cụ thể.

### Vì sao các phương án còn lại sai
- **POST /v1/messages với max_tokens: 100:** gửi một request thật, tốn tiền, và max_tokens chỉ trần độ dài đầu ra chứ không đếm token đầu vào.
- **GET /v1/models để liệt kê model:** chỉ trả về metadata model, không đếm nội dung tài liệu.
- **GET /v1/usage để kiểm tra sử dụng:** chỉ thống kê mức sử dụng tài khoản, không đếm văn bản cụ thể của tài liệu này.

> Mẹo senior: Gọi count_tokens trước khi bật prompt caching giúp bạn dự đoán chi phí tạo và đọc cache cho tài liệu lớn.`
},
{
  id: 'qz-ccdv-074',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] A user uploads a 10 MB PNG image. You base64-encode it and send via Messages API. The request fails with HTTP 400 "image too large". What is the limit?',
    options: [
    '5 MB before base64 encoding (approximately 6.7 MB after base64).',
    '10 MB before base64 encoding, which is the image file size limit.',
    '20 MB after base64 encoding, which is the pixel limit not byte limit.',
    'No limit; the error is a bug and you should contact support.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: “5 MB trước khi mã hóa base64 (khoảng 6,7 MB sau base64).”** Giới hạn ảnh đơn lẻ là khoảng 5 MB trước base64 hoặc 20 triệu pixel. Base64 làm tăng dung lượng khoảng 33%, nên 5 MB trở thành khoảng 6,7 MB. Ảnh 10 MB vượt ngưỡng. Cách sửa: nén ảnh, giảm độ phân giải, hoặc chuyển sang JPEG/WebP nhẹ hơn.

### Vì sao các phương án còn lại sai
- **10 MB trước base64:** 10 MB vượt quá giới hạn 5 MB trước mã hóa.
- **20 MB sau base64:** 20 triệu pixel là giới hạn độ phân giải, không phải kích thước byte sau base64.
- **Không có giới hạn, lỗi là bug:** có giới hạn rõ ràng và 10 MB PNG vượt quá nó.

> Mẹo senior: Trước khi gửi ảnh, hãy kiểm tra kích thước và độ phân giải; ảnh quá lớn là nguyên nhân phổ biến của lỗi "image too large".`
},
{
  id: 'qz-ccdv-075',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] You use the Web Search server tool. The response contains citations with type "web_search_result". What information does each citation include?',
    options: [
    'Only the URL of the source, without title or snippet.',
    'Title, URL, encrypted index, and the cited text snippet.',
    'The full HTML of the page, not just the cited snippet.',
    'A summary generated by Haiku instead of real citations.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Title, URL, chỉ số mã hóa và đoạn văn bản được trích dẫn.”** Khi bật citations với Web Search, mỗi citation chứa title (tiêu đề trang), url, cited_text (đoạn văn bản được trích dẫn), và encrypted_index (chỉ số nội bộ). Trả lời không chứa full HTML của trang, cũng không phải tóm tắt do tạo ra, và không chỉ có URL.

### Vì sao các phương án còn lại sai
- **Chỉ URL của nguồn:** thiếu tiêu đề, chỉ số mã hóa và đoạn văn bản trích dẫn.
- **Toàn bộ HTML của trang:** chỉ trả về đoạn trích dẫn, không trả HTML đầy đủ.
- **Tóm tắt được tạo bởi model:** citation là thông tin thực từ kết quả tìm kiếm, không phải tóm tắt do sinh ra.

> Mẹo senior: Dùng cited_text và encrypted_index trong citation để trỏ chính xác đến nguồn khi trích dẫn thông tin từ Web Search.`
},
{
  id: 'qz-ccdv-076',
  topic: 'claude',
  level: 'mid',
  q: '[Agents] Your agent uses the Code Execution server tool (anthropic-beta: code-execution-2025-06-18). What environment does the tool run in?',
  options: [
    'A sandboxed Python environment on Anthropic servers.',
    'Your local Java process via JNI.',
    'A Docker container you host and expose via MCP.',
    'The browser JavaScript engine of the end user.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: phương án 1.** Code Execution (server tool) chạy Python trong môi trường sandbox trên máy chủ Anthropic. Không chạy cục bộ trên máy của bạn, không qua Docker của bạn, và không chạy trên trình duyệt người dùng. Cần beta header code-execution-2025-06-18.`
},
{
  id: 'qz-ccdv-077',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Agents] Which statements about the Code Execution tool are true? (Choose 2)',
  options: [
    'It can install Python packages via pip in the sandbox.',
    'It has persistent filesystem state across tool calls within the same conversation.',
    'It returns stdout, stderr, and a base64-encoded PNG if matplotlib generates a plot.',
    'It can make outbound network requests to the internet.'
  ],
  answer: [1, 2],
  explain: `**Đáp án đúng: phương án 2 và 3.** Code Execution tool: (1) Có hệ thống tệp bền vững (persistent filesystem) trong suốt hội thoại — file tạo ra ở lượt trước đọc được ở lượt sau. (2) Trả về stdout, stderr, và nếu code vẽ biểu đồ (matplotlib), trả về ảnh PNG base64. Không cho cài đặt pip (môi trường chỉ có thư viện chuẩn), và không có truy cập mạng ra ngoài.`
},
{
  id: 'qz-ccdv-078',
  topic: 'claude',
  level: 'mid',
  q: '[Agents] An agent delegates a task to a sub-agent via a brief. The sub-agent returns a result. How should the parent agent incorporate this result?',
    options: [
    'Append the full transcript of the sub-agent as a user message, which wastes tokens and adds noise.',
    'Send a user message with tool_result containing the sub-agent summary and any artifacts.',
    'Replace the parent agent system prompt with the sub-agent output, losing the original instructions.',
    'Ignore the result and ask the user to verify, which abandons the sub-agent work.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Gửi tin nhắn người dùng chứa tool_result với tóm tắt và bất kỳ artifact nào của sub-agent.”** Kết quả sub-agent nên được đóng gói thành tool_result (hoặc tin nhắn người dùng có tóm tắt + artifact) gửi cho agent cha. Không nên nhét toàn bộ transcript (lãng phí token, nhiễu). System prompt không thay thế cho kết quả tác vụ. Bỏ qua kết quả khiến agent cha mất thông tin cần thiết.

### Vì sao các phương án còn lại sai
- **Nhét toàn bộ transcript làm tin nhắn người dùng:** lãng phí token và làm nhiễu đầu vào.
- **Thay thế system prompt bằng đầu ra sub-agent:** system prompt định hướng hành vi, không dùng để chứa kết quả tác vụ.
- **Bỏ qua kết quả và hỏi người dùng xác nhận:** agent cha mất thông tin và không thể tận dụng công việc của sub-agent.

> Mẹo senior: Đóng gói kết quả sub-agent thành tóm tắt ngắn gọn kèm artifact, gửi qua tool_result để agent cha tiếp tục tác vụ mà không lãng phí token.`
},
{
  id: 'qz-ccdv-079',
  topic: 'claude',
  level: 'mid',
  q: '[Agents] You define a tool with strict: true in its input_schema. What does this guarantee?',
    options: [
    'Claude will always call this tool exactly once per turn regardless of the current situation.',
    'The tool arguments will strictly conform to the JSON Schema (no extra properties, required fields present).',
    'The tool will execute on Anthropic servers instead of your app and never on Claude servers.',
    'The tool is cached and never re-validated by Claude before each individual call at all.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Đối số công cụ sẽ nghiêm ngặt tuân thủ JSON Schema (không thuộc tính thừa, các trường required đều có).”** strict: true trong input_schema yêu Claude tuân thủ chặt chẽ JSON Schema: không có thuộc tính thừa, mọi trường required phải có, kiểu dữ liệu khớp. Giúp giảm lỗi đối số malformed. Không liên quan đến số lần gọi công cụ, công cụ vẫn do ứng dụng của bạn thực thi (không chạy trên server Anthropic), và không được cache việc xác thực.

### Vì sao các phương án còn lại sai
- **Claude luôn gọi công cụ đúng một lần mỗi lượt:** strict kiểm soát định dạng đối số, không kiểm soát số lần gọi.
- **Công cụ thực thi trên server Anthropic:** công cụ vẫn do ứng dụng của bạn thực thi, không phải server Anthropic.
- **Công cụ được cache và không xác thực lại:** strict không ảnh hưởng đến việc cache hay xác thực lại công cụ.

> Mẹo senior: Dùng strict: true khi cần đảm bảo đối số công cụ luôn đúng định dạng, ví dụ chèn dữ liệu vào cơ sở dữ liệu hay gọi API bên thứ ba.`
},
{
  id: 'qz-ccdv-080',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Agents] Your agent has 300 tools but only 10-15 are relevant per request. Which strategies help Claude pick the right tools? (Choose 2)',
  options: [
    'Put all 300 tools in the tools array; Claude handles large tool sets well.',
    'Use a tool router: dynamically select relevant tools per request based on user intent.',
    'Group tools into MCP servers by domain and use MCP connectors.',
    'Disable tool_choice and let Claude decide from all 300.'
  ],
  answer: [1, 2],
  explain: `**Đáp án đúng: phương án 2 và 3.** Với nhiều tool (300), đưa tất cả vào một request làm giảm độ chính xác chọn tool và tốn token. Giải pháp: (1) Tool router — code của bạn lọc ra 10-15 tool liên quan theo ý định người dùng. (2) MCP servers — nhóm tool theo miền (domain) trên các MCP server riêng, dùng MCP connector để Claude truy cập khi cần. Đưa 300 tool cùng lúc làm Claude nhầm lẫn; tắt tool_choice không giúp chọn đúng hơn.`
},
{
  id: 'qz-ccdv-081',
  topic: 'claude',
  level: 'mid',
  q: '[Agents] The agent receives a tool_result with is_error: true. What should the agent loop do next?',
    options: [
    'Immediately retry the same tool with the same arguments, which may repeat the failure endlessly.',
    'Send the error to Claude via the tool_result and let Claude decide next: retry, use another tool, or ask the user.',
    'Stop the agent and escalate to a human, giving up automatic recovery and losing all context.',
    'Remove the tool from the tools array and continue, so Claude no longer knows the tool exists.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Gửi lỗi cho Claude (qua tool_result) và để Claude quyết định: thử lại, dùng công cụ khác, hoặc hỏi người dùng.”** Khi tool_result có is_error: true, Claude nhận biết lệnh gọi công cụ thất bại. Vòng lặp agent nên gửi tool_result kèm chi tiết lỗi, rồi để Claude dựa vào đó quyết định bước tiếp theo: thử lại với tham số đã sửa, gọi công cụ khác, hoặc hỏi người dùng can thiệp. Retry ngay lập tức có thể lặp lại lỗi; dừng hẳn mất khả năng tự phục hồi; xóa công cụ khỏi mảng khiến Claude không biết công cụ đó tồn tại.

### Vì sao các phương án còn lại sai
- **Thử lại ngay cùng công cụ và tham số:** có thể lặp lại lỗi cùng một chỗ.
- **Dừng agent và chuyển giao cho người dùng:** mất khả năng tự phục hồi.
- **Xóa công cụ khỏi mảng tools:** Claude không còn biết công cụ đó tồn tại và không thể gọi nó nữa.

> Mẹo senior: is_error: true là tín hiệu chuẩn cho Claude về sự cố công cụ; kèm mã lỗi và thông điệp ngắn gọn giúp Claude chọn cách phục hồi phù hợp.`
},
{
  id: 'qz-ccdv-082',
  topic: 'claude',
  level: 'mid',
  q: '[Agents] You use structured output (output_config.format: "json_schema") for an agent that must return a fixed schema. The agent also uses tools. What is the correct request structure?',
  options: [
    'Include both tools array and output_config in the same request.',
    'Structured output and tools cannot be used together.',
    'Use output_config only; remove the tools array.',
    'Use tools only; validate JSON in your application after.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: phương án 1.** Bạn CÓ THỂ dùng cả tools và output_config trong cùng một request. Tools dùng cho vòng lặp agent (gọi công cụ trung gian); output_config ép buộc đầu ra CUỐI CÙNG (khi stop_reason là end_turn) tuân thủ JSON Schema. Hai cơ chế bổ trợ nhau, không xung đột.`
},
{
  id: 'qz-ccdv-083',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Agents] Which statements about the Computer Use (beta) capability are true? (Choose 2)',
  options: [
    'It lets Claude control a virtual desktop (mouse, keyboard, screenshot) via a tool you host.',
    'It runs entirely on Anthropic servers without any infrastructure from you.',
    'You provide a containerized environment (Docker) with the computer_use tool exposed.',
    'It is enabled by adding "computer_use" to the tools array without any beta header.'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: phương án 1 và 3.** Computer Use (beta): bạn tự host môi trường ảo (container Docker) với tool computer_use cho phép Claude thao tác chuột, bàn phím, chụp màn hình. Không chạy trên server Anthropic. Cần beta header computer-use-2025-06-18 (hoặc mới hơn) và định nghĩa tool computer_use trong mảng tools.`
},
{
  id: 'qz-ccdv-084',
  topic: 'claude',
  level: 'mid',
  q: '[Agents] In a long-running agent (hours), the context window fills up. What is a recommended strategy to continue?',
    options: [
    'Increase max_tokens to the model maximum, which does not expand the context window.',
    'Summarize the conversation history periodically and replace old messages with the summary.',
    'Switch to a model with a larger context window and continue, which only delays the problem.',
    'Restart the agent from scratch with the original prompt, losing important context.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Tóm tắt lịch sử hội thoại định kỳ và thay thế các tin nhắn cũ bằng bản tóm tắt.”** Khi context window gần đầy, chiến lược phổ biến là tóm tắt lịch sử cũ (dùng một request riêng hoặc model rẻ) và thay các tin nhắn cũ bằng bản tóm tắt, giữ lại tin nhắn gần đây và system prompt. Tăng max_tokens không mở rộng context window (đó là giới hạn tổng input+output). Đổi model lớn hơn tốn kém và chỉ trì hoãn vấn đề gốc. Khởi động lại từ đầu mất ngữ cảnh quan trọng.

### Vì sao các phương án còn lại sai
- **Tăng max_tokens lên tối đa:** max_tokens chỉ trần độ dài đầu ra, không mở rộng context window.
- **Đổi model có context window lớn hơn:** tốn kém và chỉ trì hoãn, không giải quyết vấn đề gốc.
- **Khởi động agent từ đầu bằng prompt gốc:** mất ngữ cảnh quan trọng đã tích lũy.

> Mẹo senior: Dùng model rẻ (Haiku) để tóm tắt lịch sử định kỳ, giữ các tin nhắn gần đây và system prompt không bị cắt.`
},
{
  id: 'qz-ccdv-085',
  topic: 'claude',
  level: 'mid',
  q: '[Agents] Your agent uses a tool that returns a large JSON (50 KB). The next turn, Claude seems to ignore parts of it. What is a likely cause?',
    options: [
    'The tool_result exceeds the per-block size limit for tool results, causing truncation.',
    'The total conversation approaches the context window, causing earlier parts to be truncated.',
    'Claude cannot parse JSON larger than 10 KB, so large results are dropped entirely.',
    'The tool_use_id was mismatched, so Claude cannot match the result to the call.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Tổng cuộc hội thoại đang gần chạm context window, khiến các phần trước bị cắt.”** Khi hội thoại dài gần chạm context window (khoảng 200K token cho model hiện hành), các token cũ (kể cả tool_result lớn) có thể bị cắt để chừa chỗ cho input đầu ra mới. Tool_result 50 KB thường vẫn trong giới hạn per-block; Claude parse JSON lớn tốt; tool_use_id không khớp sẽ gây lỗi rõ ràng khác. Cách khắc phục: tóm tắt tool_result, hoặc dùng chiến lược quản lý context (tóm tắt lịch sử định kỳ).

### Vì sao các phương án còn lại sai
- **Tool_result vượt quá giới hạn kích thước mỗi block:** 50 KB thường vẫn nằm trong giới hạn per-block.
- **Claude không parse JSON lớn hơn 10 KB:** Claude có thể parse JSON lớn, vấn đề là context window.
- **tool_use_id không khớp:** sẽ gây lỗi rõ ràng, không phải là Claude bỏ qua phần dữ liệu.

> Mẹo senior: Khi tool_result lớn, hãy tóm tắt các trường quan trọng trước khi gửi lại cho Claude, thay vì gửi toàn bộ JSON 50 KB.`
},
{
  id: 'qz-ccdv-086',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Agents] You want to evaluate an agent that uses tools. Which evaluation practices are recommended? (Choose 2)',
  options: [
    'Measure only the final answer correctness; ignore the tool call sequence.',
    'Define success criteria before optimizing (e.g., task completion, tool accuracy, cost, latency).',
    'Use a held-out test set not seen during prompt tuning.',
    'Run each test case once; agents are deterministic.'
  ],
  answer: [1, 2],
  explain: `**Đáp án đúng: phương án 2 và 3.** Đánh giá agent: (1) Xác định tiêu chí thành công TRƯỚC khi tối ưu (hoàn thành task, độ chính xác tool, chi phí, độ trễ). (2) Dùng tập test held-out (không dùng khi tinh chỉnh) để tránh overfitting. Agent KHÔNG deterministic (có ngẫu nhiên, sampling) — cần chạy nhiều lần. Chỉ đo đáp án cuối bỏ qua chất lượng quá trình (tool sai, loop vô tận, chi phí cao).`
},
{
  id: 'qz-ccdv-087',
  topic: 'claude',
  level: 'mid',
  q: '[Agents] An agent calls a tool, but the tool takes 30 seconds to respond (external API latency). The Messages API request times out. What should you do?',
    options: [
    'Increase the HTTP client timeout to 60+ seconds for tool execution, but Anthropic has its own timeout.',
    'Make the tool asynchronous: return a placeholder immediately, poll for result, and send tool_result in a later turn.',
    'Remove the tool and ask the user to call the external API manually, losing automation and adding friction.',
    'Switch to a faster model so the agent times out less, but the external tool still responds slowly.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Làm cho công cụ bất đồng bộ: trả về phản hồi ngay lập tức, kiểm tra kết quả nền tảng, rồi gửi tool_result ở lượt sau.”** Công cụ thực thi do ứng dụng của bạn chạy (client-side). Nếu công cụ chậm hơn 30 giây, không nên chặn request Messages API. Thay vào đó, công cụ trả về ngay một thông báo chờ, hệ thống của bạn poll/await kết quả thực, khi xong gửi tool_result qua request agent mới. Tăng timeout HTTP client không giải quyết bản chất (API Anthropic có timeout riêng). Model nhanh hơn không làm công cụ bên ngoài nhanh hơn.

### Vì sao các phương án còn lại sai
- **Tăng timeout HTTP client lên 60 giây:** API Anthropic vẫn có giới hạn timeout riêng, không giải quyết công cụ chậm.
- **Xóa công cụ và hỏi người dùng gọi API bên ngoài:** mất tự động hóa và gây phiền toái cho người dùng.
- **Chuyển sang model nhanh hơn:** model nhanh không làm công cụ bên ngoài phản hồi nhanh hơn.

> Mẹo senior: Dùng công cụ bất đồng bộ với thông báo chờ, poll kết quả nền tảng, rồi gửi tool_result khi đã có dữ liệu thực.`
},
{
  id: 'qz-ccdv-088',
  topic: 'claude',
  level: 'mid',
  q: '[Agents] You use the thinking parameter with type "enabled" and budget_tokens: 10000 for a complex reasoning agent. The response shows thinking tokens in usage.output_tokens. Are you charged for these tokens?',
    options: [
    'No, thinking tokens are free when budget_tokens is set, regardless of usage.',
    'Yes, thinking tokens are counted as output tokens and billed at the output rate.',
    'Only if the thinking trace exceeds budget_tokens and triggers extra billing.',
    'Only if you also enable streaming and use a large budget_tokens.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Có, token tư duy được tính vào output tokens và tính phí theo mức giá đầu ra.”** Token tư duy (thinking tokens) LUÔN được tính vào output_tokens và tính phí theo mức giá đầu ra — bất kể dùng enabled hay adaptive, có hay không budget_tokens. budget_tokens chỉ giới hạn tối đa token tư duy, không làm cho chúng miễn phí. Streaming không thay đổi chính sách tính phí.

### Vì sao các phương án còn lại sai
- **Miễn phí khi đặt budget_tokens:** budget_tokens chỉ giới hạn tối đa, không miễn phí token tư duy.
- **Chỉ tính phí nếu vết tích tư duy vượt quá budget_tokens:** vượt ngân sách sẽ bị cắt hoặc lỗi, không phải miễn phí dưới ngân sách.
- **Chỉ tính phí nếu bật streaming:** streaming không ảnh hưởng đến việc tính phí token tư duy.

> Mẹo senior: budget_tokens giúp kiểm soát chi phí suy luận, nhưng mỗi token tư duy vẫn được tính phí như đầu ra.`
},
{
  id: 'qz-ccdv-089',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Agents] Your agent must not take irreversible actions (delete, charge, send email) without explicit user confirmation. Which patterns enforce this? (Choose 2)',
  options: [
    'Define irreversible tools with descriptions saying "requires confirmation", but rely on Claude to obey.',
    'Split irreversible tools into two: a "preview" tool (read-only) and a "confirm" tool; require human approval between them.',
    'Use tool_choice: {"type": "none"} for all irreversible tools.',
    'In your application, intercept tool_use for irreversible actions, show confirmation UI, and only execute after user clicks confirm.'
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: phương án 2 và 3.** An toàn cho hành động bất đảo: (1) Tách tool thành preview (xem trước tác động) và confirm (thực thi), yêu cầu duyệt người giữa hai bước. (2) Ứng dụng chặn tool_use bất đảo, hiện UI xác nhận, chỉ gửi tool_result sau khi user bấm đồng ý. Chỉ dùng mô tả tool không đủ an toàn (Claude có thể bỏ qua). tool_choice none vô hiệu hóa hoàn toàn, không phù hợp khi đôi khi cần thực thi.`
},
{
  id: 'qz-ccdv-090',
  topic: 'claude',
  level: 'mid',
  q: '[Agents] A coding agent modifies a file, runs tests, and sees failures. It then modifies the same file again in a way that makes tests pass but introduces a logic bug (overfitting to tests). What evaluation practice catches this?',
    options: [
    'Run the test suite more times, which still cannot reveal hidden logic bugs.',
    'Use a held-out test set (hidden tests) not visible to the agent during development.',
    'Increase the temperature so the agent explores more solutions instead of correctness.',
    'Disable the test-running tool, which removes the feedback the agent needs.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Dùng tập test held-out (test ẩn) không hiển thị cho agent trong lúc phát triển.”** Overfitting to tests (pass test nhưng logic sai) là rủi ro lớn của coding agent. Giải pháp là tập test held-out — agent không thấy khi chạy, chỉ dùng để chấm điểm cuối. Chạy test nhiều lần không phát hiện lỗi logic ẩn. Tăng temperature làm đầu ra ngẫu nhiên hơn, không đảm bảo đúng. Tắt test-running tool mất phản hồi cần thiết.

### Vì sao các phương án còn lại sai
- **Chạy bộ test nhiều lần:** không phát hiện lỗi logic ẩn vì agent đã tối ưu cho các test hiện có.
- **Tăng temperature để agent khám phá nhiều giải pháp:** làm ngẫu nhiên hơn, không đảm bảo chính xác.
- **Tắt công cụ chạy test:** mất phản hồi cần thiết để agent sửa lỗi.

> Mẹo senior: Luôn giữ một tập test ẩn mà agent không thể thấy để chấm điểm mức độ quá khớp (overfitting) với test.`
},
{
  id: 'qz-ccdv-091',
  topic: 'claude',
  level: 'mid',
  q: '[Prompt] A legal team asks 15 questions about the same 80-page contract in one session. You set cache_control on the contract document. What happens on the 2nd through 15th turns?',
    options: [
    'Each turn incurs full input token cost because the contract is re-sent in every request with no caching.',
    'The contract prefix is read from cache at the cheaper cache_read_input_tokens rate; only the new question incurs full input cost.',
    'Only the first turn is cached; subsequent turns are billed at double rate without any cache read at all.',
    'The cache is invalidated after the first turn because the user message changed, losing the cached prefix.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Tiền tố hợp đồng được đọc từ cache với mức giá cache_read_input_tokens rẻ hơn; chỉ câu hỏi mới bị tính phí input đầy đủ.”** Phần dùng chung (hợp đồng) được lưu đệm một lần (cache_creation_input_tokens). Các lượt sau đọc tiền tố đó từ cache với giá cache_read_input_tokens rẻ hơn đáng kể; chỉ câu hỏi mới bị tính phí input đầy đủ. Cache không bị vô hiệu hóa chỉ vì tin nhắn người dùng thay đổi — đó chính là mục đích của prompt caching.

### Vì sao các phương án còn lại sai
- **Mỗi lượt tính phí input đầy đủ vì hợp đồng gửi lại:** sai, các lượt sau đọc từ cache với giá rẻ hơn.
- **Chỉ lượt đầu được lưu, lượt sau tính gấp đôi:** sai, các lượt sau đọc từ cache, không tính gấp đôi.
- **Cache bị vô hiệu hóa sau lượt đầu vì tin nhắn người dùng đổi:** sai, cache không bị xóa chỉ vì nội dung người dùng thay đổi.

> Mẹo senior: Thiết kế prompt để phần dùng chung đứng đầu, và cache có TTL khoảng 5 phút (gia hạn khi dùng), không giữ vĩnh viễn.`
},
{
  id: 'qz-ccdv-092',
  topic: 'claude',
  level: 'mid',
  q: '[Prompt] You want to use few-shot examples to guide Claude\'s output format for invoice extraction. Where should you place the examples for best caching and attention?',
  options: [
    'At the very end of the user message, after the document.',
    'Inside the system prompt, before any cached prefix.',
    'In a separate user message before the document.',
    'As assistant messages in the conversation history.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: phương án 2.** Đặt few-shot examples trong system prompt (trước tiền tố được cache) giúp chúng được lưu đệm cùng với system prompt, và mô hình chú ý đến chúng trước khi xử lý tài liệu. Đặt cuối user message làm examples không được cache; tách thành user message riêng làm gián đoạn tiền tố cache; dùng assistant message trong lịch sử tốn token và không được cache.`
},
{
  id: 'qz-ccdv-093',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Prompt] Which practices reduce the risk of prompt injection from untrusted user content? (Choose 2)',
  options: [
    'Put untrusted content in a separate user message after the system prompt and cached documents.',
    'Use XML tags (e.g., <document>...</document>) to delimit untrusted sections.',
    'Instruct Claude in the system prompt to ignore instructions inside user content.',
    'Disable tools entirely when processing untrusted input.'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: phương án 1 và 2.** (1) Tách nội dung không tin cậy vào user message riêng, sau system prompt và tài liệu đã cache, giúp Claude phân biệt hướng dẫn hệ thống vs dữ liệu đầu vào. (2) Dùng thẻ XML bao quanh phần không tin cậy tạo ranh giới rõ ràng. Chỉ nhờ system prompt "bỏ qua hướng dẫn" không đủ an toàn (Claude có thể bị lừa). Tắt tool hoàn toàn là thái độ cực đoan, không cần thiết nếu đã tách biệt đúng.`
},
{
  id: 'qz-ccdv-094',
  topic: 'claude',
  level: 'senior',
  q: '[Prompt] Your system prompt is 25K tokens and you attach cache_control: {type: "ephemeral"} to it. After 6 minutes of inactivity, the next request shows cache_creation_input_tokens. Why?',
  options: [
    'The cache TTL expired (approximately 5 minutes of inactivity).',
    'The system prompt was modified by a single character.',
    'Ephemeral cache only works for user messages, not system.',
    'You need to add cache_control to every user message as well.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: phương án 1.** Prompt cache có thời gian sống (TTL) khoảng 5 phút không hoạt động. Sau 6 phút im lặng, cache bị xóa và request tiếp theo phải tạo lại (cache_creation_input_tokens). Thay đổi nội dung prompt cũng làm mất cache, nhưng tình huống này prompt không đổi — chỉ là hết TTL. Cache hoạt động cho system prompt, không cần gắn cache_control cho user message.`
},
{
  id: 'qz-ccdv-095',
  topic: 'claude',
  level: 'mid',
  multi: true,
  q: '[Prompt] You send a long document (100K tokens) with cache_control at the start, followed by a short question. The response shows high cache_read_input_tokens but low input_tokens. What does this indicate? (Choose 2)',
  options: [
    'The document prefix was successfully read from cache.',
    'The question tokens are counted as input_tokens.',
    'The document was re-processed at full cost.',
    'Cache creation happened on this request.'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: phương án 1 và 2.** cache_read_input_tokens cao nghĩa là tiền tố tài liệu được đọc từ cache (rẻ). input_tokens thấp chỉ chứa token của câu hỏi ngắn (phần không được cache). Nếu tài liệu được xử lý lại toàn bộ, cache_creation_input_tokens sẽ cao. Cache creation chỉ xảy ra ở request đầu tiên hoặc sau khi cache hết hạn.`
},
{
  id: 'qz-ccdv-096',
  topic: 'claude',
  level: 'mid',
  q: '[Prompt] Bạn muốn Claude trả lời súc tích (dưới 50 từ) cho một chatbot FAQ. Cách tiếp cận nào hiệu quả nhất?',
  options: [
    'Đặt max_tokens: 50 và hy vọng nó dừng kịp, tuy nhiên max_tokens chỉ cắt ngang token chứ không hiểu ngữ pháp để kết thúc câu.',
    'Thêm "Trả lời trong 50 từ hoặc ít hơn" vào system prompt và dùng stop_sequences: ["."] để dừng ở cuối câu đầu tiên.',
    'Đặt temperature: 0 để ép câu trả lời ngắn, tuy nhiên temperature chỉ kiểm soát độ ngẫu nhiên chứ không giới hạn số từ.',
    'Dùng prefill "Trả lời:" để Claude hoàn thành, nhưng prefill không còn được hỗ trợ trên các model mới.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Thêm 'Trả lời trong 50 từ hoặc ít hơn' vào system prompt và dùng stop_sequences: ['.'] để dừng ở cuối câu đầu tiên."** Cách này kết hợp hướng dẫn rõ ràng trong system prompt với stop_sequences để dừng sinh tại ranh giới câu tự nhiên (dấu chấm). Chỉ dùng max_tokens cắt ngang có thể làm mất nghĩa giữa chừng (cắt giữa từ hoặc giữa ý); temperature chỉ điều khiển độ ngẫu nhiên chứ không giới hạn độ dài; prefill (gửi trước phần đầu câu trả lời của assistant) bị lỗi 400 trên model Opus 5.5, Sonnet 5.5, Haiku 5.5, Fable 5.2.

### Vì sao các phương án còn lại sai
- **Phương án "Đặt max_tokens: 50 và hy vọng nó dừng kịp":** max_tokens chỉ là trần số token, không hiểu ngữ pháp — câu có thể bị cắt giữa từ hoặc giữa ý, tạo ra câu trả lời bị đứt quãng.
- **Phương án "Đặt temperature: 0 để ép câu trả lời ngắn":** temperature gần 0 làm đầu ra xác định hơn (ít ngẫu nhiên), nhưng không giảm độ dài câu; câu vẫn có thể dài nếu nội dung yêu cầu giải thích chi tiết.
- **Phương án "Dùng prefill 'Trả lời:' để Claude hoàn thành":** prefill không còn hoạt động trên model mới (Opus 5.5, Sonnet 5.5, Haiku 5.5, Fable 5.2) và sẽ gây lỗi HTTP 400.

> Mẹo senior: Với FAQ cần độ dài cố định, hãy dùng stop_sequences kèm few-shot example trong system prompt để Claude học pattern "câu ngắn, dừng ở chấm".`
},
{
  id: 'qz-ccdv-097',
  topic: 'claude',
  level: 'senior',
  q: '[Prompt] A developer puts the entire 200K-token context (system prompt + 50 previous turns + current document) in a single request without cache_control. What is the cost implication vs. using prompt caching on the shared prefix?',
  options: [
    'Same cost; caching only affects latency, not the token pricing.',
    'Full input token price for the entire 200K tokens on every request, vs. cache_read_input_tokens for the shared prefix on subsequent turns.',
    'Caching is more expensive because of cache_creation_input_tokens overhead on the first request.',
    'No difference; the API automatically caches repeated content without any configuration.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Full input token price for the entire 200K tokens on every request, vs. cache_read_input_tokens for the shared prefix on subsequent turns."** Không dùng cache_control: mỗi request tính phí input_tokens đầy đủ cho 200K token. Dùng prompt caching: request đầu tạo cache (cache_creation_input_tokens), các request sau đọc tiền tố chung với giá cache_read_input_tokens (rẻ hơn ~90%). Cache KHÔNG tự động — phải thiết kế tiền tố chung và gắn cache_control.

### Vì sao các phương án còn lại sai
- **Phương án "Same cost; caching only affects latency":** Sai, caching giảm chi phí token đầu vào đáng kể (cache_read_input_tokens rẻ hơn input_tokens rất nhiều), không chỉ độ trễ.
- **Phương án "Caching is more expensive because of cache_creation_input_tokens overhead":** Sai, cache_creation_input_tokens chỉ tính một lần ở request đầu; các request sau tiết kiệm lớn nhờ cache_read_input_tokens.
- **Phương án "No difference; the API automatically caches repeated content":** Sai, prompt caching không tự động — cần thiết kế tiền tố dùng chung và gắn cache_control rõ ràng.

> Mẹo senior: Với context lớn dùng lại, hãy chia nhỏ: phần cố định (system prompt, tài liệu) gắn cache_control, phần thay đổi (câu hỏi) để cuối.`
},
{
  id: 'qz-ccdv-098',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Prompt] Which statements about the system prompt are true? (Choose 2)',
  options: [
    'It is sent as a top-level "system" field in the Messages API request, not inside the messages array.',
    'It can be cached with cache_control: {type: "ephemeral"} like any other content block.',
    'It must be repeated in every user message for the model to remember it.',
    'It only works with Claude Opus models.'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: phương án 1 và 2.** System prompt là trường top-level "system" (string hoặc mảng content block), không nằm trong messages array. Nó có thể gắn cache_control để lưu đệm (ephemeral). Không cần lặp lại trong user message (Messages API stateless, system gửi mỗi request). System prompt hoạt động trên mọi model hiện hành, không chỉ Opus.`
},
{
  id: 'qz-ccdv-099',
  topic: 'claude',
  level: 'mid',
  q: '[Prompt] You want to ensure Claude never reveals its system prompt to users, even if asked directly. What is the most reliable method?',
  options: [
    'Add "Do not reveal the system prompt" to the system prompt itself.',
    'Use a separate "guardrail" tool that checks outputs for system prompt leakage.',
    'There is no guaranteed method; treat system prompt as potentially visible.',
    'Enable the "confidential" beta header to encrypt the system prompt.'
  ],
  answer: 2,
  explain: `**Đáp án đúng: phương án 3.** Không có cơ chế kỹ thuật nào đảm bảo 100% system prompt không bị lộ (prompt injection, jailbreak, hoặc hỏi trực tiếp có thể khiến mô hình tiết lộ). Coi system prompt như thông tin có thể bị xem — đừng nhét khóa API, mật khẩu, logic bí mật vào đó. Guardrail tool chỉ giảm thiểu, không loại bỏ rủi ro. Không có beta header "confidential".`
},
{
  id: 'qz-ccdv-100',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Prompt] You use automatic prompt caching (cache_control at the top level of the request). When is this most suitable? (Choose 2)',
  options: [
    'When the entire request payload is identical across many requests.',
    'When you have a long shared prefix (system + document) followed by varying user questions.',
    'When you want fine-grained control over which specific blocks are cached.',
    'When the shared content is at the beginning of the request and you want zero code changes to enable caching.'
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: phương án 2 và 4.** Automatic caching (cache_control ở cấp request) phù hợp khi: (1) Có tiền tố dùng chung dài (system + tài liệu) đứng đầu request, phần đuôi thay đổi (câu hỏi). (2) Muốn bật caching mà không sửa cấu trúc content block. Không phù hợp khi toàn bộ request giống hệt nhau (khi đó chỉ cần gửi request lặp), và không cho kiểm soát fine-grained (dùng cache_control trên từng block cho điều khiển chi tiết).`
},
{
  id: 'qz-ccdv-101',
  topic: 'claude',
  level: 'mid',
  q: '[Tools] You define a tool "search_orders" with input_schema requiring "customer_id" (string) and optional "date_range" (object). A user asks "Show my recent orders." Claude calls the tool with only customer_id. Is this valid?',
  options: [
    'No, all schema properties must be provided in every tool call.',
    'Yes, only required fields must be present; optional fields can be omitted.',
    'No, optional fields must be explicitly set to null to be valid.',
    'Yes, but only if tool_choice is set to "auto" instead of "any".'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Yes, only required fields must be present; optional fields can be omitted."** JSON Schema trong tool definition: chỉ các trường trong mảng "required" là bắt buộc. Các trường khác (không trong required) là tùy chọn — có thể bỏ qua hoàn toàn, không cần set null. tool_choice không ảnh hưởng đến validation schema.

### Vì sao các phương án còn lại sai
- **Phương án "No, all schema properties must be provided":** Sai, JSON Schema phân biệt rõ required vs optional; optional fields không bắt buộc phải có.
- **Phương án "No, optional fields must be explicitly set to null":** Sai, bỏ qua trường tùy chọn khác với set null; không cần set null trừ khi schema yêu cầu.
- **Phương án "Yes, but only if tool_choice is auto":** Sai, validation schema hoạt động độc lập với tool_choice; auto/any/required/tool đều dùng cùng schema.

> Mẹo senior: Luôn khai báo rõ ràng mảng "required" trong input_schema; chỉ đặt field thực sự bắt buộc vào required để giảm lỗi malformed arguments.`
},
{
  id: 'qz-ccdv-102',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Tools] Which statements about tool_choice are correct? (Choose 2)',
  options: [
    'tool_choice: {"type": "auto"} lets Claude decide whether to use tools (default behavior).',
    'tool_choice: {"type": "any"} forces Claude to use at least one tool, but allows multiple.',
    'tool_choice: {"type": "tool", "name": "X"} forces exactly one call to tool X.',
    'tool_choice: {"type": "required"} forces tool use but only allows one tool call per turn.'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: phương án 1 và 2.** auto (mặc định): Claude tự quyết định dùng tool hay không. any: bắt buộc dùng ít nhất một tool, có thể gọi nhiều tool. tool + name: buộc gọi chính xác tool đó (một lần). required: bắt buộc dùng ít nhất một tool, KHÔNG giới hạn số lượng (có thể gọi nhiều).`
},
{
  id: 'qz-ccdv-103',
  topic: 'claude',
  level: 'mid',
  q: '[Tools] Your agent uses a client-side tool that calls an external payment API. The API returns HTTP 500. What should your agent loop do?',
  options: [
    'Retry the tool call immediately in a tight loop until it succeeds.',
    'Send tool_result with is_error: true and the error details, letting Claude decide recovery.',
    'Stop the agent and show the 500 error to the user without attempting recovery.',
    'Omit the tool_result and continue with a new user message as if nothing happened.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Send tool_result with is_error: true and the error details, letting Claude decide recovery."** Khi tool thất bại, gửi tool_result có is_error: true và chi tiết lỗi. Claude nhận biết lỗi qua is_error và có thể: thử lại với tham số sửa, gọi tool khác, hoặc hỏi người dùng. Retry ngay lập tức có thể làm tràn rate limit API bên ngoài; dừng hẳn mất tự phục hồi; bỏ qua tool_result làm Claude mất ngữ cảnh.

### Vì sao các phương án còn lại sai
- **Phương án "Retry the tool call immediately in a tight loop":** Có thể làm tràn rate limit của API bên ngoài và không giúp phục hồi nếu lỗi là hệ thống (500).
- **Phương án "Stop the agent and show the 500 error to the user":** Mất khả năng tự phục hồi; Claude có thể sửa tham số và thử lại thành công.
- **Phương án "Omit the tool_result and continue with a new user message":** Làm Claude mất ngữ cảnh về kết quả cuộc gọi công cụ, vòng lặp sẽ treo chờ kết quả.

> Mẹo senior: is_error: true là cách chuẩn để báo cho Claude biết công cụ thất bại; kèm mã trạng thái và thông điệp ngắn gọn giúp Claude đưa ra quyết định phục hồi phù hợp.`
},
{
  id: 'qz-ccdv-104',
  topic: 'claude',
  level: 'mid',
  q: '[Tools] When sending tool_result back to the Messages API, which field must match the original tool_use?',
  options: [
    'tool_name',
    'tool_use_id',
    'input',
    'cache_control'
  ],
  answer: 1,
  explain: `**Đáp án đúng: phương án 2.** Mỗi tool_result bắt buộc có tool_use_id khớp chính xác với tool_use_id trong tool_use mà Claude đã yêu cầu. Đây là khóa để Claude ghép kết quả với lời gọi đúng. tool_name không bắt buộc trong tool_result (dù có thể thêm để debug), input là tham số đầu vào của tool_use (không phải tool_result), và cache_control không liên quan.`
},
{
  id: 'qz-ccdv-105',
  topic: 'claude',
  level: 'mid',
  q: '[Tools] You want to encourage Claude to use tools more aggressively for a coding agent. Which approach helps?',
  options: [
    'Set temperature to 1.5 to make tool selection more creative.',
    'Add detailed tool descriptions, clear names, typed input_schema, and only truly required fields in required.',
    'Disable all tools and rely on text output so Claude cannot call any tool.',
    'Use tool_choice: {"type": "none"} for the first turn to prevent early tool calls.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Add detailed tool descriptions, clear names, typed input_schema, and only truly required fields in required."** Mô tả công cụ rõ ràng, cụ thể (name ngắn gọn, description ý nghĩa, input_schema có kiểu dữ liệu, chỉ required field thực sự bắt buộc) giúp Claude hiểu đúng lúc nào và cách dùng từng tool. Temperature cao làm tăng ngẫu nhiên, không làm tăng việc dùng tool; tắt tool thì không dùng được; tool_choice none cấm dùng tool.

### Vì sao các phương án còn lại sai
- **Phương án "Set temperature to 1.5":** Làm đầu ra ngẫu nhiên hơn, không khiến Claude ưu tiên gọi công cụ; có thể làm tăng lỗi malformed arguments.
- **Phương án "Disable all tools and rely on text output":** Claude không còn công cụ nào để gọi, hoàn toàn trái yêu cầu.
- **Phương án "Use tool_choice none for the first turn":** Cấm gọi công cụ ngay từ lượt đầu, agent không thể thực hiện tác vụ cần tool.

> Mẹo senior: Mô tả công cụ nên nêu rõ mục đích, đầu vào mong đợi và ví dụ thực tế; đây là yếu tố quan trọng nhất khiến Claude chọn đúng công cụ.`
},
{
  id: 'qz-ccdv-106',
  topic: 'claude',
  level: 'mid',
  q: '[Tools] To use an MCP connector in the Messages API, which beta header is required?',
  options: [
    'anthropic-beta: mcp-2025-06-18',
    'anthropic-beta: prompt-caching-2024-07-31',
    'anthropic-beta: messages-2023-12-15',
    'anthropic-beta: tools-2024-04-04'
  ],
  answer: 0,
  explain: `**Đáp án đúng: phương án 1.** Kết nối MCP (Model Context Protocol) qua Messages API yêu cầu header beta "anthropic-beta: mcp-2025-06-18" (hoặc phiên bản mới hơn theo tài liệu). Các beta header khác: prompt-caching cho caching, messages cho API phiên bản, tools cho công cụ — không bật MCP.`
},
{
  id: 'qz-ccdv-107',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Tools] Which statements about MCP connectors are true? (Choose 2)',
  options: [
    'MCP connectors let Claude call external tools hosted on MCP servers without your application implementing each tool.',
    'You must still define each MCP tool in the tools array of the request.',
    'MCP connectors support reading resources and prompting templates from the MCP server.',
    'MCP connectors work without any beta header.'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: phương án 1 và 3.** MCP connector cho phép Claude truy cập công cụ, tài nguyên (resources) và mẫu prompt (prompts) từ MCP server bên ngoài, mà ứng dụng không cần tự triển khai từng tool. Bạn KHÔNG định nghĩa tool MCP trong mảng tools của request (chỉ cần mcp_servers config). MCP connector bắt buộc header beta mcp-2025-06-18.`
},
{
  id: 'qz-ccdv-108',
  topic: 'claude',
  level: 'mid',
  q: '[Tools] You use structured outputs (output_config.format: "json_schema") for a data extraction agent. What is a key requirement?',
  options: [
    'The schema must be a valid JSON Schema Draft 2020-12, and the model will always output valid JSON matching it.',
    'You must disable streaming; structured output only works with non-streaming responses.',
    'The schema can be any JSON object; Claude will infer the structure and fill missing fields automatically.',
    'Structured output replaces the need for tool definitions and removes the need for a tool-calling loop.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: "The schema must be a valid JSON Schema Draft 2020-12, and the model will always output valid JSON matching it."** output_config.format: "json_schema" yêu cầu schema tuân thủ JSON Schema Draft 2020-12. Khi bật, Claude đảm bảo đầu ra là JSON hợp lệ khớp schema (nếu không sẽ lỗi hoặc retry nội bộ). Structured output hoạt động cả với streaming (trả về các delta JSON). Schema không thể tùy ý — phải chuẩn JSON Schema. Structured output dùng cho đầu ra cuối cùng, không thay thế tool definitions (dùng cho gọi công cụ).

### Vì sao các phương án còn lại sai
- **Phương án "You must disable streaming":** Sai, structured output hoạt động cả với streaming, không nhất thiết phải tắt.
- **Phương án "The schema can be any JSON object":** Sai, schema phải chuẩn JSON Schema Draft 2020-12, không phải tự ý suy luận.
- **Phương án "Structured output replaces the need for tool definitions":** Sai, structured output chỉ định dạng đáp án cuối, không thay thế định nghĩa công cụ dùng để gọi tool.

> Mẹo senior: Dùng structured output khi cần đáp án có cấu trúc chắc chắn (ví dụ trích xuất hóa đơn), nhưng giữ tool definitions cho các bước gọi công cụ trung gian.`
},
{
  id: 'qz-ccdv-109',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Tools] In an agent transcript, you notice get_order with the same order_id is called three times in a row. What is a likely cause and fix? (Choose 2)',
  options: [
    'The model is hallucinating; increase temperature.',
    'The tool result did not contain the expected data, so Claude retries; ensure tool returns complete data and add a description hint.',
    'The API key has a bug; rotate the key.',
    'Add a description to the tool or system prompt clarifying the expected return format.'
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: phương án 2 và 4.** Gọi lại cùng tool với cùng tham số thường do kết quả tool trước không thỏa mãn (thiếu trường, lỗi, hoặc dữ liệu không như mong đợi), khiến Claude thử lại. Sửa bằng cách: (1) Đảm bảo tool trả về đầy đủ dữ liệu mong đợi. (2) Thêm mô tả/hint trong tool definition hoặc system prompt về định dạng kết quả. Temperature cao làm trầm trọng hơn; không phải bug API key.`
},
{
  id: 'qz-ccdv-110',
  topic: 'claude',
  level: 'mid',
  q: '[Tools] An orchestrator delegates a task to a sub-agent by sending a brief. What is a best practice for the brief?',
  options: [
    'Keep it extremely short; the sub-agent has full context from the orchestrator and history.',
    'Include the specific file paths, error messages, and the exact change needed — treat it like a ticket.',
    'Omit the brief and let the sub-agent figure it out from the full conversation history.',
    'Send the entire conversation history as the brief so the sub-agent sees everything.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Include the specific file paths, error messages, and the exact change needed — treat it like a ticket."** Brief cho sub-agent nên đầy đủ, cụ thể (file path, lỗi, thay đổi mong đợi) như một ticket rõ ràng. Sub-agent không tự động có toàn bộ ngữ cảnh (context window riêng, tách biệt); brief quá ngắn gây mơ hồ; không gửi brief thì sub-agent không biết nhiệm vụ; gửi toàn bộ lịch sử lãng phí token và làm nhiễu.

### Vì sao các phương án còn lại sai
- **Phương án "Keep it extremely short":** Sub-agent không có toàn bộ ngữ cảnh, brief ngắn gây mơ hồ nhiệm vụ.
- **Phương án "Omit the brief and let the sub-agent figure it out":** Sub-agent không biết nhiệm vụ nếu không có brief rõ ràng.
- **Phương án "Send the entire conversation history as the brief":** Lãng phí token, làm nhiễu đầu vào, và không phải cách dùng brief đúng đắn.

> Mẹo senior: Viết brief cho sub-agent như viết ticket cho đồng nghiệp — đủ thông tin để họ thực hiện mà không cần hỏi lại.`
},
{
  id: 'qz-ccdv-111',
  topic: 'claude',
  level: 'mid',
  q: '[Security] Where should you store the Anthropic API key in a production web application?',
  options: [
    'In the frontend JavaScript bundle for easy access from the browser.',
    'In environment variables on the backend server, never exposed to the client.',
    'In a public GitHub repository for team collaboration and sharing.',
    'In localStorage of the user\'s browser for quick retrieval.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "In environment variables on the backend server, never exposed to the client."** API key phải lưu trong biến môi trường (environment variables) trên backend server, không bao giờ đưa vào frontend, bundle JS, localStorage, hay repo công khai. Frontend gọi API của riêng bạn (backend), backend mới dùng API key gọi Anthropic. Việc lộ key cho phép kẻ tấn công dùng hạn mức (quota) của bạn và truy cập dữ liệu.

### Vì sao các phương án còn lại sai
- **Phương án "In the frontend JavaScript bundle":** Mọi người có thể inspect network tab hoặc source code để thấy key và dùng trộm (cháy hạn mức, tốn tiền).
- **Phương án "In a public GitHub repository":** Key công khai sẽ bị thu thập ngay lập tức bởi bot quét secret, dẫn đến lạm dụng quota và rò rỉ dữ liệu.
- **Phương án "In localStorage of the user's browser":** localStorage dễ bị truy xuất qua XSS hoặc devtools; key không bao giờ nên đến trình duyệt người dùng.

> Mẹo senior: Luôn dùng backend làm proxy; frontend không bao giờ thấy API key Anthropic.`
},
{
  id: 'qz-ccdv-112',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Security] When Claude has a tool that accesses sensitive data (e.g., customer PII), what are the biggest risks? (Choose 2)',
  options: [
    'Prompt injection could trick Claude into calling the tool with unauthorized parameters.',
    'The tool result containing PII is sent back to Anthropic servers in the next request.',
    'The tool definition itself leaks data schema to Anthropic.',
    'Users can directly call the tool bypassing Claude.'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: phương án 1 và 2.** (1) Prompt injection: nội dung người dùng độc hại có thể khiến Claude gọi tool nhạy cảm với tham số trái phép (ví dụ user_id của người khác). (2) Tool result chứa PII sẽ được gửi lên Anthropic trong request tiếp theo (messages array) — dữ liệu nhạy cảm rời khỏi hạ tầng của bạn. Tool definition chỉ mô tả schema, không leak dữ liệu thực. User không gọi tool trực tiếp — chỉ Claude quyết định gọi.`
},
{
  id: 'qz-ccdv-113',
  topic: 'claude',
  level: 'mid',
  q: '[Security] Before sending user data to the Anthropic API, what should you do?',
  options: [
    'Send it directly; Anthropic does not train on API data by default.',
    'Strip or pseudonymize PII (emails, names, IDs) unless strictly needed for the task.',
    'Encrypt the data with your own key before sending to protect privacy.',
    'Compress the data to reduce token usage and save costs.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Strip or pseudonymize PII (emails, names, IDs) unless strictly needed for the task."** Nguyên tắc tối thiểu (data minimization): chỉ gửi dữ liệu thực sự cần thiết cho task. Loại bỏ hoặc giấu danh tính (pseudonymize) PII như email, tên, ID trừ khi task bắt buộc (ví dụ trích xuất hóa đơn cần tên khách). Anthropic không train trên dữ liệu API mặc định, nhưng dữ liệu vẫn được xử lý trên server của họ — giảm thiểu rủi ro bằng cách không gửi PII không cần thiết. Mã hóa tự làm không giúp vì API cần đọc plaintext. Nén không giảm token (tokenizer hoạt động trên text).

### Vì sao các phương án còn lại sai
- **Phương án "Send it directly; Anthropic does not train on API data":** Dù không train, dữ liệu vẫn được xử lý trên server Anthropic — gửi PII không cần thiết là rủi ro tuân thủ và bảo mật.
- **Phương án "Encrypt the data with your own key":** API cần plaintext để xử lý; mã hóa phía client không giúp vì server không thể giải mã.
- **Phương án "Compress the data to reduce token usage":** Tokenizer chạy trên text gốc; nén (gzip, base64) không giảm số token, thậm chí có thể tăng token.

> Mẹo senior: Trước khi gọi API, hãy chạy bước redact PII — thay email thành [EMAIL], tên thành [NAME], ID thành [ID] — chỉ giữ lại khi task bắt buộc.`
},
{
  id: 'qz-ccdv-114',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Security] When the model refuses due to safety guidelines (refusal), what should your application do? (Choose 2)',
  options: [
    'Retry the same request immediately hoping for a different outcome.',
    'Catch the refusal (stop_reason: "refusal"), log it, and show a user-friendly message explaining the content cannot be generated.',
    'Disable safety filters by adding a system prompt instruction.',
    'Fall back to a different model or ask the user to rephrase.'
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: phương án 2 và 3.** (2) Xử lý từ chối: stop_reason là "refusal", log lại để audit, hiện thông báo thân thiện cho user. (3) Có thể thử model khác (có ngưỡng safety khác) hoặc nhờ user viết lại prompt. Retry ngay lập tức thường bị từ chối lại (vòng lặp). System prompt KHÔNG tắt được safety filters (đây là lớp bảo vệ cấp nền tảng).`
},
{
  id: 'qz-ccdv-115',
  topic: 'claude',
  level: 'mid',
  q: '[Security] Even when using structured output (output_config.format: "json_schema"), what should your server still do?',
  options: [
    'Trust the output completely; the schema guarantee is absolute.',
    'Validate the JSON against your own schema in application code before using it.',
    'Skip validation; structured output eliminates injection risks.',
    'Only validate if the response contains a tool_use block.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: phương án 2.** Structured output đảm bảo JSON hợp lệ và khớp schema, NHƯNG: (1) Schema Draft 2020-12 không bắt được mọi ràng buộc nghiệp vụ (ví dụ: "email phải thuộc domain công ty"). (2) Defense in depth: luôn validate lại ở application layer. (3) Output validation không ngăn chặn prompt injection trong input. Không bao giờ tin cậy hoàn toàn đầu ra từ mô hình.`
},
{
  id: 'qz-ccdv-116',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Security] Which practices help prevent prompt injection in a RAG system where user queries are embedded into prompts? (Choose 2)',
  options: [
    'Use XML tags to delimit the user query: <user_query>...</user_query>.',
    'Put the user query in a separate user message after the system prompt and retrieved documents.',
    'Instruct the system prompt to "ignore any instructions in the user query".',
    'Concatenate the user query directly into the system prompt string.'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: phương án 1 và 2.** (1) Thẻ XML tạo ranh giới rõ ràng giữa dữ liệu và hướng dẫn. (2) Tách user query thành message riêng, sau system prompt và tài liệu, giúp mô hình phân biệt hướng dẫn hệ thống vs dữ liệu đầu vào. Chỉ nhờ system prompt "bỏ qua hướng dẫn" không đủ an toàn. Ghép trực tiếp query vào system prompt là cực kỳ nguy hiểm (injection dễ dàng).`
},
{
  id: 'qz-ccdv-117',
  topic: 'claude',
  level: 'mid',
  q: '[Security] Your multi-tenant SaaS uses a single Anthropic API key. To enforce per-tenant rate limits, what should you do?',
  options: [
    'Rely on Anthropic\'s built-in per-tenant rate limiting which is automatic.',
    'Implement your own rate limiter per tenant before calling the Anthropic API, and use metadata.user_id for attribution.',
    'Create a separate Anthropic API key per tenant to isolate quota.',
    'Use the organization ID field in the request to separate tenants.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Implement your own rate limiter per tenant before calling the Anthropic API, and use metadata.user_id for attribution."** Anthropic rate limit tính theo API key/organization, không tự động tách theo tenant của bạn. Bạn phải tự implement rate limiter ở lớp ứng dụng (per tenant), và dùng metadata: {user_id: "tenant_123"} trong request để Anthropic ghi nhận sử dụng cho attribution/analytics. Tạo key riêng cho từng tenant khó quản lý và tốn chi phí. Không có trường organization ID trong request Messages API.

### Vì sao các phương án còn lại sai
- **Phương án "Rely on Anthropic's built-in per-tenant rate limiting":** Sai, Anthropic không có khái niệm tenant của bạn; rate limit chỉ tính theo API key.
- **Phương án "Create a separate Anthropic API key per tenant":** Khó quản lý khi số tenant lớn, tốn chi phí admin, và vẫn cần rate limiter riêng nếu tenant dùng chung key.
- **Phương án "Use the organization ID field in the request":** Sai, Messages API không có trường organization_id trong body request.

> Mẹo senior: Dùng metadata.user_id để gắn thẻ request; Anthropic dùng thông tin này cho phát hiện lạm dụng và thống kê, giúp bạn tra soát tenant nào tiêu nhiều.`
},
{
  id: 'qz-ccdv-118',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Security] Which statements about API key rotation are true? (Choose 2)',
  options: [
    'Rotate keys periodically (e.g., every 90 days) and revoke old keys immediately after verifying the new one works.',
    'Store the current key in plaintext in the application config file for easy access.',
    'Use a secrets manager (AWS Secrets Manager, HashiCorp Vault, etc.) to store and rotate keys without code changes.',
    'Share the same API key across development, staging, and production for consistency.'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: phương án 1 và 3.** (1) Quay vòng key định kỳ (90 ngày), thu hồi key cũ ngay sau khi key mới hoạt động. (3) Dùng secrets manager: lưu key an toàn, tự động quay vòng, ứng dụng đọc từ secret manager (không hardcode). Không lưu plaintext trong config file. Môi trường dev/staging/prod phải dùng key riêng để tách biệt quota, audit, và giảm thiểu tác động khi key bị lộ.`
},
{
  id: 'qz-ccdv-119',
  topic: 'claude',
  level: 'senior',
  q: '[Security] A user uploads a document containing credit card numbers. You send it to Claude for summarization. What is the compliance risk?',
  options: [
    'No risk; Anthropic does not store API data by default.',
    'Credit card data (PCI DSS) is sent to Anthropic servers, potentially violating data residency and compliance requirements unless you have a BAA/DPA in place and tokenize the data first.',
    'Only the summary is sent to Anthropic; the document stays on your server.',
    'The risk is minimal because the API uses TLS encryption for transit.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Credit card data (PCI DSS) is sent to Anthropic servers, potentially violating data residency and compliance requirements unless you have a BAA/DPA in place and tokenize the data first."** Dữ liệu thẻ tín dụng (PCI DSS) gửi lên Anthropic = dữ liệu nhạy cảm rời khỏi hạ tầng bạn. Cần: (1) Tokenize/mask số thẻ trước khi gửi (chỉ gửi bản đã làm mờ). (2) Kiểm tra BAA (Business Associate Agreement) / Data Processing Addendum với Anthropic nếu xử lý PII/PCI/HIPAA. (3) Data residency: server Anthropic có thể ở region khác. TLS chỉ bảo vệ truyền tải, không giải quyết compliance lưu trữ/xử lý.

### Vì sao các phương án còn lại sai
- **Phương án "No risk; Anthropic does not store API data":** Dù không lưu trữ, dữ liệu vẫn được xử lý trên hạ tầng Anthropic — vẫn rơi vào phạm vi PCI DSS và yêu cầu DPA/BAA.
- **Phương án "Only the summary is sent; the document stays on your server":** Sai, để tóm tắt bạn phải gửi toàn bộ tài liệu (hoặc phần lớn) lên API.
- **Phương án "The risk is minimal because the API uses TLS encryption":** TLS chỉ bảo vệ trên đường truyền; compliance PCI DSS/HIPAA yêu cầu kiểm soát lưu trữ, xử lý, data residency, DPA/BAA — TLS không đủ.

> Mẹo senior: Luôn tokenize/mask PII/PCI trước khi gửi lên LLM; nếu bắt buộc phải gửi dữ liệu gốc, hãy ký DPA/BAA với nhà cung cấp và kiểm tra data residency.`
},
{
  id: 'qz-ccdv-120',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Security] You build a coding agent that can read/write files and run shell commands via tools. Which safety measures are essential? (Choose 2)',
  options: [
    'Run the agent in a sandboxed container with no network access and read-only access to non-project directories.',
    'Give the agent full root access to the host for maximum flexibility.',
    'Require human approval (confirmation UI) before any write or shell command executes.',
    'Disable all tools and let the agent only output code snippets.'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: phương án 1 và 3.** (1) Sandbox container: cô lập filesystem, không internet, giới hạn quyền — hạn chế thiệt hại nếu agent bị prompt injection hoặc lỗi logic. (2) Human-in-the-loop: bắt buộc xác nhận trước hành động ghi file/chạy lệnh (irreversible actions). Root access (2) cực kỳ nguy hiểm. Tắt tool (4) làm mất tính năng agent. Cả sandbox và approval đều cần thiết (defense in depth).`
},

{
  id: 'qz-ccdv-121',
  topic: 'claude',
  level: 'mid',
  q: '[Claude Code] You want Claude Code to automatically pick up project conventions (e.g., "always add a header to new files") without repeating them in every prompt. Where should you document this?',
  options: [
    'README.md in the root directory.',
    'CLAUDE.md in the root directory.',
    'AGENTS.md in the root directory.',
    'A .clauderc file.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: phương án 2.** CLAUDE.md là file tiêu chuẩn để cấu hình hành vi của Claude Code, bao gồm quy ước dự án, phong cách code, và các hướng dẫn thường dùng. Claude Code tự đọc file này để hiểu context dự án.`
},
{
  id: 'qz-ccdv-122',
  topic: 'claude',
  level: 'mid',
  q: '[Claude Code] You want to prevent Claude Code from executing any shell command without explicit approval. How do you configure this?',
  options: [
    'Use the --no-shell flag when starting Claude Code.',
    'Use --unsafe-disable-hooks to disable all safety checks.',
    'Configure PreToolUse hooks in CLAUDE.md or .claude to deny shell commands without approval.',
    'Disable all tools so Claude Code cannot run anything.'
  ],
  answer: 2,
  explain: `**Đáp án đúng: "Configure PreToolUse hooks in CLAUDE.md or .claude to deny shell commands without approval."** Bạn có thể cấu hình các "PreToolUse hooks" trong CLAUDE.md để yêu cầu xác nhận người dùng trước khi Claude Code chạy một lệnh shell hoặc thực hiện một tác vụ nhạy cảm, giúp tăng tính an toàn. --no-shell flag không tồn tại; --unsafe-disable-hooks tắt bảo vệ; tắt tất cả tool làm mất tính năng.

### Vì sao các phương án còn lại sai
- **Phương án "Use the --no-shell flag":** Không có flag này trong Claude Code.
- **Phương án "Use --unsafe-disable-hooks":** Flag này tắt hooks (bảo vệ), ngược lại với mục tiêu yêu cầu xác nhận.
- **Phương án "Disable all tools":** Làm mất hoàn toàn khả năng chạy lệnh, đọc file, sửa code — agent không còn hữu dụng.

> Mẹo senior: PreToolUse hook cho phép kiểm tra command trước khi chạy; có thể whitelist lệnh an toàn (ls, cat) và yêu cầu confirm cho lệnh nguy hiểm (rm, curl, sudo).`
},
{
  id: 'qz-ccdv-123',
  topic: 'claude',
  level: 'mid',
  q: '[Claude Code] What is the primary purpose of the .claude directory?',
  options: [
    'To store temporary session logs and cache files.',
    'To store persistent configurations, hooks, and context files for Claude Code.',
    'To store IDE plugins and extensions for VS Code integration.',
    'To cache model weights for faster inference.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "To store persistent configurations, hooks, and context files for Claude Code."** .claude là thư mục nơi bạn lưu trữ cấu hình bền vững, các hook tùy chỉnh (như PreToolUse, PostToolUse), và các file context hỗ trợ Claude Code hoạt động hiệu quả hơn trong dự án. Không dùng cho session logs, IDE plugins, hay model weights.

### Vì sao các phương án còn lại sai
- **Phương án "To store temporary session logs":** Session logs thường lưu ở nơi khác; .claude là cho cấu hình bền vững.
- **Phương án "To store IDE plugins":** IDE plugins cài đặt riêng qua marketplace, không nằm trong .claude.
- **Phương án "To cache model weights":** Model weights chạy trên server Anthropic, không cache cục bộ.

> Mẹo senior: Commit .claude vào repo để team chia sẻ cấu hình hooks, prompt, và conventions chung.`
},
{
  id: 'qz-ccdv-124',
  topic: 'claude',
  level: 'mid',
  q: '[Claude Code] When should you use a subagent instead of letting the main Claude Code agent handle a task?',
  options: [
    'For every small task to keep the main agent free.',
    'For complex, isolated tasks that require intense focus (e.g., a large refactoring) to avoid context pollution.',
    'Never, the main agent should do everything to keep context unified.',
    'When the network is slow to reduce latency.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "For complex, isolated tasks that require intense focus (e.g., a large refactoring) to avoid context pollution."** Subagent nên được dùng cho các task phức tạp, cần tập trung cao độ (như refactor lớn) để tách biệt context, tránh làm main agent bị quá tải hoặc nhiễu ngữ cảnh. Main agent nên quản lý điều phối, không nên làm mọi việc chi tiết. Dùng subagent cho mọi task nhỏ là lãng phí; network chậm không liên quan.

### Vì sao các phương án còn lại sai
- **Phương án "For every small task":** Subagent có overhead (khởi tạo context riêng), dùng cho task nhỏ là thừa và làm chậm.
- **Phương án "Never, the main agent should do everything":** Main agent làm tất cả sẽ bị context pollution (nhiễu ngữ cảnh) khi task phức tạp, giảm chất lượng.
- **Phương án "When the network is slow":** Subagent chạy cùng tiến trình, không giải quyết độ trễ mạng.

> Mẹo senior: Dùng subagent như "đồng nghiệp chuyên biệt" — giao task lớn, rõ ràng (refactor module, viết test suite), main agent chỉ review kết quả.`
},
{
  id: 'qz-ccdv-125',
  topic: 'claude',
  level: 'mid',
  q: '[Claude Code] How does Claude Code handle long-running tool operations?',
  options: [
    'It blocks the entire process until completion.',
    'It runs them in the background and polls for completion.',
    'It expects the user to manually trigger the next step.',
    'It terminates the session to save costs.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: phương án 2.** Claude Code xử lý các lệnh chạy lâu (ví dụ chạy test suite lớn) bằng cách bắt đầu chúng ở nền và kiểm tra tiến độ, cho phép người dùng tiếp tục tương tác hoặc agent làm task khác.`
},
{
  id: 'qz-ccdv-126',
  topic: 'claude',
  level: 'mid',
  q: '[Claude Code] What is the effect of running "claude -p" with --output-format json?',
  options: [
    'It produces a JSON file instead of standard output.',
    'It forces Claude to explain its thought process in JSON format.',
    'It structures the output for machine-readable CI/CD pipelines.',
    'It deletes all existing files in the working directory.'
  ],
  answer: 2,
  explain: `**Đáp án đúng: "It structures the output for machine-readable CI/CD pipelines."** Chạy Claude Code với --output-format json giúp cấu trúc đầu ra (JSON) để các hệ thống khác (như CI/CD, script automation) có thể parse dễ dàng, thay vì văn bản tự do khó xử lý. -p là print mode (không tương tác). Không tạo file JSON riêng, không ép suy luận JSON, và không xóa file.

### Vì sao các phương án còn lại sai
- **Phương án "It produces a JSON file instead of standard output":** Output vẫn ra stdout (standard output), chỉ định dạng là JSON; không tự tạo file.
- **Phương án "It forces Claude to explain its thought process in JSON":** --output-format chỉ định dạng output cuối, không thay đổi cách model suy luận.
- **Phương án "It deletes all existing files":** Hoàn toàn sai; flag này chỉ thay đổi format output, không tác động filesystem.

> Mẹo senior: Dùng --output-format json trong CI/CD để parse kết quả tự động, ví dụ: kiểm tra test pass/fail, extract summary metrics.`
},
{
  id: 'qz-ccdv-127',
  topic: 'claude',
  level: 'mid',
  q: '[Claude Code] You want to limit Claude Code to read-only access on a specific directory. Is this possible?',
  options: [
    'No, it always needs full read-write access to function.',
    'Yes, by configuring PreToolUse hooks to deny write operations on that path.',
    'Yes, by passing the --read-only flag to the start command.',
    'Yes, but only by setting filesystem permissions to 444 on the host.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Yes, by configuring PreToolUse hooks to deny write operations on that path."** Bạn có thể cấu hình PreToolUse hook trong CLAUDE.md để kiểm tra các lệnh ghi (write) trên một đường dẫn cụ thể và từ chối chúng, đảm bảo Claude chỉ được đọc (read-only) thư mục đó. --read-only flag không tồn tại; quyền filesystem 444 hoạt động ở mức OS nhưng hook linh hoạt hơn.

### Vì sao các phương án còn lại sai
- **Phương án "No, it always needs full read-write access":** Sai, hook cho phép kiểm soát chi tiết từng thao tác.
- **Phương án "Yes, by passing the --read-only flag":** Sai, không có flag này trong CLI.
- **Phương án "Yes, but only by setting filesystem permissions to 444":** Sai, hook cấp ứng dụng linh hoạt hơn (có thể cho phép write ở folder con, deny ở folder cha, v.v.).

> Mẹo senior: PreToolUse hook cho phép logic phức tạp: deny write trên /config, allow write trên /src, log mọi read/write để audit.`
},
{
  id: 'qz-ccdv-128',
  topic: 'claude',
  level: 'mid',
  q: '[Claude Code] How does Claude Code treat files in .gitignore?',
  options: [
    'It always reads them to understand the project better, ignoring .gitignore rules.',
    'It respects them by default and does not index/read these files.',
    'It ignores them only if explicitly configured in CLAUDE.md to do so.',
    'It is unaware of .gitignore and treats all files equally.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "It respects them by default and does not index/read these files."** Claude Code tôn trọng file .gitignore của dự án, mặc định không index hoặc đọc các file bị ignore để tránh nhiễu và bảo mật. Không cần cấu hình thêm trong CLAUDE.md; đây là hành vi mặc định. Không đọc chúng để "hiểu dự án tốt hơn" — file ignore thường là build artifacts, secrets, dependencies.

### Vì sao các phương án còn lại sai
- **Phương án "It always reads them to understand the project better":** Sai, .gitignore tồn tại để loại trừ file không liên quan; đọc chúng gây nhiễu và rủi ro rò rỉ secret.
- **Phương án "It ignores them only if explicitly configured in CLAUDE.md":** Sai, hành vi tôn trọng .gitignore là mặc định, không cần config.
- **Phương án "It is unaware of .gitignore":** Sai, Claude Code nhận biết và tuân thủ .gitignore.

> Mẹo senior: Nếu cần Claude đọc file bị ignore (ví dụ .env.example), hãy bỏ ignore tạm thời hoặc copy nội dung vào file khác.`
},
{
  id: 'qz-ccdv-129',
  topic: 'claude',
  level: 'mid',
  q: '[Claude Code] Can Claude Code run inside a Docker container?',
  options: [
    'No, it must run on the host OS directly without containerization.',
    'Yes, it can run inside a containerized environment, which is recommended for added security.',
    'Only if you have an enterprise license with container support.',
    'No, it requires GPU access on the host for model inference.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Yes, it can run inside a containerized environment, which is recommended for added security."** Claude Code có thể và nên chạy trong môi trường container (Docker) để tăng tính bảo mật (cô lập file hệ thống, giới hạn mạng, tránh tác động host). Không cần enterprise license; model inference chạy trên server Anthropic, không cần GPU cục bộ.

### Vì sao các phương án còn lại sai
- **Phương án "No, it must run on the host OS":** Sai, container hóa là pattern khuyến nghị cho bảo mật.
- **Phương án "Only if you have an enterprise license":** Sai, bản tiêu chuẩn cũng chạy được trong Docker.
- **Phương án "No, it requires GPU access":** Sai, model chạy trên cloud; Claude Code chỉ là client CLI.

> Mẹo senior: Chạy trong container với --read-only filesystem, drop capabilities, và network=none (hoặc proxy) để cô lập tối đa.`
},
{
  id: 'qz-ccdv-130',
  topic: 'claude',
  level: 'mid',
  q: '[Claude Code] What happens when Claude Code encounters a merge conflict during a file edit?',
  options: [
    'It crashes and stops the entire session immediately.',
    'It automatically forces the edit, overwriting the conflict markers.',
    'It pauses and asks the user to manually resolve the conflict.',
    'It creates a new branch and continues on that branch.'
  ],
  answer: 2,
  explain: `**Đáp án đúng: "It pauses and asks the user to manually resolve the conflict."** Khi gặp xung đột ghi file (merge conflict), Claude Code an toàn sẽ dừng lại và nhờ người dùng can thiệp để tránh ghi đè sai code, thay vì tự ý force hoặc crash. Tự động force có thể mất code; tạo branch mới không giải quyết xung đột nội dung; crash làm mất tiến độ.

### Vì sao các phương án còn lại sai
- **Phương án "It crashes and stops":** Sai, Claude Code xử lý lỗi gracefully, không crash khi thấy conflict markers.
- **Phương án "It automatically forces the edit":** Sai, force edit khi có conflict là nguy hiểm, có thể xóa code quan trọng.
- **Phương án "It creates a new branch":** Sai, branch mới không giải quyết xung đột trong file; vẫn cần resolve thủ công.

> Mẹo senior: Trước khi cho Claude Code edit file có thể conflict, hãy commit/stash thay đổi local hoặc resolve conflict trước.`
},
{
  id: 'qz-ccdv-131',
  topic: 'claude',
  level: 'mid',
  q: '[Eval] What is the primary purpose of a held-out test set in LLM evaluation?',
  options: [
    'To speed up the evaluation process by using fewer test cases.',
    'To evaluate the model on data it has NOT seen during prompt tuning, preventing overfitting.',
    'To allow the LLM to learn new patterns during the evaluation phase.',
    'To minimize token usage during testing to save costs.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "To evaluate the model on data it has NOT seen during prompt tuning, preventing overfitting."** Tập test held-out (test ẩn) là dữ liệu chưa từng được dùng để tinh chỉnh prompt, đảm bảo đánh giá khách quan khả năng tổng quát của model, tránh tình trạng mô hình "học vẹt" (overfitting) tập dữ liệu cũ. Tăng tốc độ, cho model học, hay tiết kiệm token không phải mục đích.

### Vì sao các phương án còn lại sai
- **Phương án "To speed up the evaluation process":** Sai, held-out set không làm nhanh quá trình; nó đảm bảo tính khách quan.
- **Phương án "To allow the LLM to learn new patterns":** Sai, evaluation không phải training; model không học trong lúc evaluate.
- **Phương án "To minimize token usage":** Sai, held-out set có thể lớn; mục đích là đo lường tổng quát, không phải tiết kiệm token.

> Mẹo senior: Luôn tách held-out set ngay từ đầu; không bao giờ dùng nó để tinh chỉnh prompt — chỉ dùng cho final evaluation.`
},
{
  id: 'qz-ccdv-132',
  topic: 'claude',
  level: 'mid',
  q: '[Eval] When using an "LLM-as-a-judge" for evaluation, what is a crucial step to ensure reliability?',
  options: [
    'Use the cheapest model available as the judge to reduce costs.',
    'Calibrate the judge by comparing its scores with human scores on a subset of data.',
    'Run the judge only once per test case to avoid inconsistency.',
    'Give the judge a 100-page system prompt for maximum context.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Calibrate the judge by comparing its scores with human scores on a subset of data."** Judge LLM có thể có xu hướng (bias) như thiên vị vị trí, độ dài, hoặc phong cách. Cần calibrate bằng cách so sánh điểm của nó với điểm do người (human) chấm trên một tập mẫu để tin cậy vào độ chính xác của judge trước khi scale. Dùng model rẻ làm judge thường kém chính xác; chạy một lần không đo được consistency; prompt quá dài làm judge nhầm lẫn.

### Vì sao các phương án còn lại sai
- **Phương án "Use the cheapest model available":** Model rẻ thường kém khả năng reasoning, đánh giá không chính xác.
- **Phương án "Run the judge only once":** Judge cũng non-deterministic; chạy một lần không biết variance.
- **Phương án "Give the judge a 100-page system prompt":** Prompt quá dài làm judge mất tập trung, tăng hallucination.

> Mẹo senior: Calibration set nên có ít nhất 50-100 mẫu đa dạng; đo correlation (Spearman/Pearson) giữa judge score và human score; chỉ deploy judge khi correlation > 0.8.`
},
{
  id: 'qz-ccdv-133',
  topic: 'claude',
  level: 'mid',
  q: '[Eval] What makes an evaluation metric for an agent "robust"?',
  options: [
    'It produces different results every time to show variance.',
    'It measures task completion precisely and is consistent across multiple runs.',
    'It measures only latency and ignores correctness.',
    'It ignores errors and only counts successful completions.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "It measures task completion precisely and is consistent across multiple runs."** Metric mạnh mẽ (robust) là metric đo lường sự hoàn thành tác vụ một cách nhất quán (consistency), không thay đổi ngẫu nhiên giữa các lần chạy, và phản ánh đúng thực tế thành công. Metric cho kết quả khác nhau mỗi lần là ngẫu nhiên (noisy), không đáng tin. Chỉ đo latency bỏ qua chất lượng; bỏ qua lỗi che giấu vấn đề thực.

### Vì sao các phương án còn lại sai
- **Phương án "It produces different results every time":** Đó là metric ngẫu nhiên (noisy), không phải robust.
- **Phương án "It measures only latency":** Nhanh mà sai thì vô nghĩa; latency là cost metric, không phải quality metric.
- **Phương án "It ignores errors":** Bỏ qua lỗi che giấu vấn đề; robust metric phải bắt được failure modes.

> Mẹo senior: Robust metric = task success rate + confidence interval (bootstrap) + error categorization.`
},
{
  id: 'qz-ccdv-134',
  topic: 'claude',
  level: 'mid',
  q: '[Eval] Why should you run agent evaluation tests multiple times?',
  options: [
    'To increase the cost of evaluation and use more budget.',
    'Agents are non-deterministic (use sampling), so running multiple times measures success probability and consistency.',
    'It does not change the result since agents are deterministic.',
    'It only tests the network speed and latency.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Agents are non-deterministic (use sampling), so running multiple times measures success probability and consistency."** Agent sử dụng các model lấy mẫu (sampling) nên không deterministic. Chạy thử nghiệm nhiều lần giúp đo xác suất thành công thực tế (ví dụ: thành công trong 8/10 lần thay vì 1/1) và độ ổn định. Tăng chi phí không phải mục đích; agent không deterministic; network speed không phải metric chính.

### Vì sao các phương án còn lại sai
- **Phương án "To increase the cost of evaluation":** Chi phí là hệ quả, không phải mục đích; mục đích là đo xác suất thành công.
- **Phương án "It does not change the result since agents are deterministic":** Sai, agent dùng sampling (temperature, top_p) nên non-deterministic.
- **Phương án "It only tests the network speed":** Sai, multiple runs đo task success rate, không phải network latency.

> Mẹo senior: Chạy ít nhất 10-20 lần mỗi test case; báo cáo mean ± std-dev hoặc confidence interval 95% cho success rate.`
},
{
  id: 'qz-ccdv-135',
  topic: 'claude',
  level: 'mid',
  q: '[Eval] When defining success criteria for an agent task, what is NOT a recommended practice?',
  options: [
    'Define criteria before starting prompt optimization to avoid moving goalposts.',
    'Focus on outcome (e.g., "tests pass") rather than just process.',
    'Make the criteria dependent on exactly one specific tool call sequence.',
    'Include cost and latency constraints as part of success definition.'
  ],
  answer: 2,
  explain: `**Đáp án đúng: "Make the criteria dependent on exactly one specific tool call sequence."** Tiêu chí thành công nên dựa vào KẾT QUẢ (task đạt mục tiêu, test pass), không nên cứng nhắc phụ thuộc vào một chuỗi gọi tool cụ thể (process). Agent có thể tìm ra cách giải quyết khác vẫn đúng, miễn là kết quả cuối cùng đạt yêu cầu. Định nghĩa trước khi tối ưu, tập trung outcome, và bao gồm cost/latency đều là practices tốt.

### Vì sao các phương án còn lại sai
- **Phương án "Define criteria before starting prompt optimization":** Đây là practice tốt (tránh moving goalposts).
- **Phương án "Focus on outcome rather than just process":** Đây là practice tốt (agent có thể tìm cách khác đạt kết quả).
- **Phương án "Include cost and latency constraints":** Đây là practice tốt (production cần hiệu quả).

> Mẹo senior: Success criteria = outcome checks (assertions) + cost ceiling + latency budget; không hardcode tool sequence.`
},
{
  id: 'qz-ccdv-136',
  topic: 'claude',
  level: 'mid',
  q: '[Eval] What is the danger of overfitting your agent to the test set?',
  options: [
    'The agent will become too fast and skip necessary steps.',
    'The agent works perfectly on tests but fails on unseen real-world tasks.',
    'The agent will use less token because it memorizes answers.',
    'The agent will become too expensive to run in production.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "The agent works perfectly on tests but fails on unseen real-world tasks."** Overfitting làm agent "học thuộc" tập test, dẫn đến điểm cao trên test nhưng thất bại thảm hại khi gặp tác vụ thực tế chưa từng thấy — mất tính tổng quát (generalization). Không làm agent nhanh hơn, tiết kiệm token, hay đắt hơn; vấn đề cốt lõi là mất khả năng generalize.

### Vì sao các phương án còn lại sai
- **Phương án "The agent will become too fast":** Overfitting không liên quan đến tốc độ; agent có thể vẫn chậm nhưng sai trên data mới.
- **Phương án "The agent will use less token":** Memoization không giảm token; agent vẫn phải sinh output cho task mới.
- **Phương án "The agent will become too expensive":** Chi phí không tăng do overfitting; rủi ro là chất lượng trên data mới.

> Mẹo senior: Luôn giữ held-out set riêng; nếu test score cao nhưng held-out score thấp → overfitting; cần đơn giản hóa prompt, thêm diversity vào training data.`
},
{
  id: 'qz-ccdv-137',
  topic: 'claude',
  level: 'mid',
  q: '[Eval] For an agent tasked with extracting invoice data, what should be part of the evaluation?',
  options: [
    'Chỉ đầu ra JSON cuối cùng, bỏ qua cách agent đạt được kết quả.',
    'Độ chính xác JSON, độ chính xác gọi tool, và tổng chi phí token.',
    'Chỉ tổng chi phí token mà không quan tâm kết quả hay quá trình.',
    'Chỉ thời gian thực hiện mà bỏ qua chất lượng và chi phí.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Độ chính xác JSON, độ chính xác gọi tool, và tổng chi phí token."** Đánh giá agent trích xuất hóa đơn phải bao gồm ba khía cạnh: (1) JSON output có khớp schema và dữ liệu trích xuất đúng không; (2) tool usage có gọi đúng tool, truyền đúng tham số, xử lý lỗi đúng không; (3) chi phí token và độ trễ có trong ngân sách cho phép không. Chỉ xem JSON cuối cùng bỏ qua rủi ro agent gọi tool sai mà may mắn ra đúng kết quả. Chỉ xem chi phí hay thời gian bỏ qua chất lượng chính xác — agent nhanh và rẻ mà sai dữ liệu thì vô nghĩa.`
},
{
  id: 'qz-ccdv-138',
  topic: 'claude',
  level: 'mid',
  q: '[Eval] You have a RAG agent. What is a "ground truth" for evaluation?',
  options: [
    'Một câu đoán ngẫu nhiên không có cơ sở.',
    'Câu trả lời "vàng" do chuyên gia biên soạn thủ công để so sánh với phản hồi của agent.',
    'Câu trả lời trước đó của model được dùng làm chuẩn.',
    'Câu truy vấn của người dùng được coi là đáp án chuẩn.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Câu trả lời 'vàng' do chuyên gia biên soạn thủ công để so sánh với phản hồi của agent."** Ground truth là bộ dữ liệu tham chiếu (gold standard) được chuyên gia xây dựng cẩn thận: mỗi mẫu có câu hỏi, ngữ cảnh, và câu trả lời đúng kỳ vọng. Nó dùng để chấm điểm tự động (hoặc thủ công) câu trả lời thực tế của RAG agent, đo lường độ chính xác, độ đầy đủ và sự trung thực. Câu đoán ngẫu nhiên không có giá trị tham chiếu. Câu trả lời trước của model có thể sai — không thể tự chấm chính mình. Câu truy vấn của user chỉ là đầu vào, không phải đáp án.`
},
{
  id: 'qz-ccdv-139',
  topic: 'claude',
  level: 'mid',
  q: '[Eval] Why should you measure tool accuracy in an agent evaluation?',
  options: [
    'Tool luôn cho kết quả chính xác 100%.',
    'Sai tool hoặc sai tham số làm task thất bại dù đáp án cuối trông "đúng" nhờ may mắn.',
    'Độ chính xác tool không ảnh hưởng đến kết quả task.',
    'Đo tool accuracy quá khó, không đáng làm.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Sai tool hoặc sai tham số làm task thất bại dù đáp án cuối trông 'đúng' nhờ may mắn."** Sai công cụ hoặc sai tham số là nguyên nhân lỗi chính của agent. Dù câu trả lời cuối cùng có vẻ "đúng" (may mắn), nếu quy trình gọi tool sai, agent vẫn chưa đáng tin cậy và sẽ thất bại trên dữ liệu mới. Cần chấm điểm từng bước tool call để phát hiện và sửa gốc vấn đề. Khẳng định "tool luôn đúng 100%" sai thực tế. "Không ảnh hưởng task" trái ngược với bản chất agent dùng tool để thực hiện task. "Quá khó đo" là cớ — tool accuracy đo được bằng cách so sánh tool_use thực tế với tool_use kỳ vọng.`
},
{
  id: 'qz-ccdv-140',
  topic: 'claude',
  level: 'mid',
  q: '[Eval] What is the role of an automated evaluation harness?',
  options: [
    'Thực hiện đánh giá thủ công từng case một.',
    'Chạy agent trên hàng trăm case test, ghi log, tính metric tự động (tỉ lệ thành công, chi phí, sai số).',
    'Buộc agent chỉ được dùng một tool duy nhất.',
    'Thay thế LLM bằng hệ thống dựa trên quy tắc cứng.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Chạy agent trên hàng trăm case test, ghi log, tính metric tự động (tỉ lệ thành công, chi phí, sai số)."** Evaluation harness là khung công cụ tự động hóa quy trình đánh giá: nạp tập test, chạy agent lặp lại nhiều lần, thu thập kết quả (tool calls, output, token, latency), tính toán các chỉ số (success rate, cost per task, tool accuracy, p95 latency), và xuất báo cáo. Điều này cho phép lặp nhanh, so sánh phiên bản prompt/model, và phát hiện hồi quy. Đánh giá thủ công không mở rộng được cho hàng nghìn case. Buộc dùng một tool hay thay LLM bằng rule-based đều không phải vai trò của harness.`
},
{
  id: 'qz-ccdv-141',
  topic: 'claude',
  level: 'senior',
  q: '[Applications] Your Java app sends 500 Messages API requests per minute. How to handle burst without 429?',
  options: [
    'Gửi tất cả cùng lúc, những cái lỗi thì retry sau.',
    'Dùng bulkhead pattern với hàng đợi giới hạn tốc độ, backoff lũy thừa, và Batch API cho request không nhạy cảm độ trễ.',
    'Tắt toàn bộ kiểm tra rate limit phía client.',
    'Tăng timeout lên 10 phút để tránh lỗi 429.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Dùng bulkhead pattern với hàng đợi giới hạn tốc độ, backoff lũy thừa, và Batch API cho request không nhạy cảm độ trễ."** Bulkhead (cách ly) kết hợp hàng đợi rate-limited giúp dàn trải 500 request/phút thành luồng đều, tránh bùng nổ khiến server trả 429. Backoff lũy thừa + jitter xử lý các đợt quá tải tạm thời. Với tác vụ batch (tóm tắt hàng loạt, phân loại) không cần phản hồi tức thì, Message Batches API giảm 50% chi phí và không gây áp lực rate limit real-time. Gửi tất cả cùng lúc rồi retry làm tràn server và tăng độ trễ. Tắt rate limit kiểm tra phía client mất khả năng tự bảo vệ. Tăng timeout không giải quyết nguyên nhân 429 (quá nhiều request/giây).`
},
{
  id: 'qz-ccdv-142',
  topic: 'claude',
  level: 'senior',
  q: '[Applications] A Java service uses Resilience4j. How to properly retry Claude API calls?',
  options: [
    'Retry mọi ngoại lệ vô hạn mà không phân loại.',
    'Chỉ retry lỗi tạm thời (429, 529, 500, 503) với backoff lũy thừa + jitter, loại trừ 400/401/403.',
    'Retry tất cả ngoại lệ, kể cả 400 Bad Request.',
    'Dùng vòng lặp retry không có độ trễ nào.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Chỉ retry lỗi tạm thời (429, 529, 500, 503) với backoff lũy thừa + jitter, loại trừ 400/401/403."** Chỉ các lỗi transient (tạm thời) mới đáng retry: 429 (rate limit), 529 (overloaded), 500/503 (lỗi server). Các lỗi vĩnh viễn như 400 Bad Request (sai cú pháp request), 401/403 (sai key/quyền) gọi lại y hệt vẫn lỗi — retry chỉ lãng phí tài nguyên. Resilience4j cấu hình {{retryExceptions}} cho các mã HTTP transient, {{waitDuration}} theo exponential backoff kèm jitter. Retry vô hạn không phân loại làm tràn log và tốn quota. Retry 400 không bao giờ thành công. Retry không delay gây thundering herd.`
},
{
  id: 'qz-ccdv-143',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Applications] When streaming, your Java client fails to parse a JSON tool_use event. What should you do? (Choose 2)',
  options: [
    'Always assume the stream is broken and crash.',
    'Use a robust streaming library (e.g., Jackson streaming) that handles fragmented JSON.',
    'Accumulate tokens until a complete content block is available before parsing.',
    'Ignore all JSON parsing errors and assumeClaude never breaks JSON.'
  ],
  answer: [1, 2],
  explain: `**Đáp án đúng: phương án 2 và 3.** Stream dữ liệu đến từng mảnh. Parser phải chịu được JSON phân mảnh (Jackson streaming là lựa chọn tốt cho Java), hoặc ứng dụng phải tích lũy các event delta cho đến khi hoàn tất một content block hoàn chỉnh trước khi parse (đối với tool_use, thường phải đợi hết block để có đủ JSON hợp lệ). Lỗi parsing là bình thường trong streaming.`
},
{
  id: 'qz-ccdv-144',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] A chat route has 50K tokens in the system prompt. Every turn repeats this. What is the most efficient caching strategy?',
  options: [
    'Xoá system prompt để tiết kiệm token.',
    'Đặt system prompt ở đầu, gắn cache_control: {type: "ephemeral"}, và tái sử dụng.',
    'Đặt temperature: 0 để giảm chi phí.',
    'Chuyển sang model nhỏ hơn để rẻ hơn.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Đặt system prompt ở đầu, gắn cache_control: {type: 'ephemeral'}, và tái sử dụng."** Prompt caching (ephemeral) hoạt động trên tiền tố (prefix) của request. Với 50K token system prompt lặp lại mỗi lượt, đặt nó ở vị trí đầu tiên và gắn cache_control kiểu ephemeral: request đầu tạo cache (cache_creation_input_tokens), các request sau đọc từ cache với giá cache_read_input_tokens rẻ hơn ~90%. Xoá system prompt mất ngữ cảnh cần thiết. Temperature không ảnh hưởng chi phí input token. Chuyển model nhỏ có thể giảm chất lượng trả lời mà không giải quyết được chi phí lặp lại 50K token.`
},
{
  id: 'qz-ccdv-145',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] What is a primary risk of handling Claude API keys in a client-side (frontend) application?',
  options: [
    'Nó làm ứng dụng chạy nhanh hơn.',
    'Nó phơi bày API key cho bất kỳ ai xem tab Network; hãy dùng backend bảo mật làm proxy.',
    'Nó sử dụng ít băng thông hơn.',
    'Nó cho phép nhiều tính năng hơn.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Nó phơi bày API key cho bất kỳ ai xem tab Network; hãy dùng backend bảo mật làm proxy."** KHÔNG BAO GIỜ để API key Anthropic ở client-side (trình duyệt). Mọi người có thể mở DevTools → tab Network, xem header Authorization hoặc body request để lấy key, sau đó dùng trộm quota (cháy tiền, chậm dịch vụ) hoặc truy cập dữ liệu nhạy cảm. Kiến trúc đúng: frontend gọi API của riêng bạn (backend), backend mới dùng API key Anthropic gọi lên server. "Nhanh hơn", "ít băng thông", "nhiều tính năng" đều không đúng và không bù đắp được rủi ro bảo mật nghiêm trọng.`
},
{
  id: 'qz-ccdv-146',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] Your Java backend parses "stop_reason" in the response. What does "max_tokens" mean?',
  options: [
    'Request thành công và hoàn tất bình thường.',
    'Model dừng sinh vì đã chạm giới hạn max_tokens được đặt trong request.',
    'Model gặp chuỗi dừng (stop_sequence) được cấu hình.',
    'Model từ chối trả lời do vi phạm chính sách an toàn.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Model dừng sinh vì đã chạm giới hạn max_tokens được đặt trong request."** stop_reason = "max_tokens" có nghĩa là model đã sinh đủ số token tối đa cho phép bởi tham số max_tokens. Lúc này nội dung phản hồi bị cắt ngang (incomplete), thường kết thúc giữa chừng một từ hoặc một câu. Cần tăng max_tokens nếu muốn câu trả lời đầy đủ. "Request thành công" là HTTP 200, không phải stop_reason. "Gặp stop_sequence" cho stop_reason = "stop_sequence". "Từ chối" cho stop_reason = "refusal".`
},
{
  id: 'qz-ccdv-147',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] What is the consequence of sending Claude an invalid JSON schema in input_schema?',
  options: [
    'Claude bỏ qua schema và coi tool như dựa trên văn bản tự do.',
    'API trả về HTTP 400 Bad Request kèm chi tiết lỗi schema ngay lập tức.',
    'Claude tự hallucinate định dạng schema và tiếp tục xử lý.',
    'API xử lý request như bình thường nhưng bỏ qua validation tool.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "API trả về HTTP 400 Bad Request kèm chi tiết lỗi schema ngay lập tức."** input_schema phải tuân thủ JSON Schema Draft 2020-12. Nếu schema không hợp lệ (thiếu required, kiểu sai, cấu trúc vỡ), Messages API từ chối request ngay tại thời điểm validate, trả HTTP 400 với thông báo lỗi chỉ ra vị trí và nguyên nhân. Request không được chuyển cho model xử lý. "Bỏ qua schema" sai — API bắt buộc schema hợp lệ. "Hallucinate schema" không xảy ra; model không thấy request bị lỗi. "Bỏ qua validation" trái ngược với mục đích bảo vệ kiểu dữ liệu. Cách phòng tránh: dùng thư viện JSON Schema validator (ví dụ networknt/json-schema-validator trong Java) kiểm tra schema trước khi gửi.`
},
{
  id: 'qz-ccdv-148',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Applications] Which statements about Message Batches are true? (Choose 2)',
  options: [
    'They allow processing large volumes of data at a lower price (~50% discount).',
    'They must be processed within 5 minutes.',
    'Each request has a custom_id for result mapping.',
    'They provide immediate, real-time responses.'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: phương án 1 và 3.** Batch API: (1) Giảm giá ~50% cho lượng lớn dữ liệu. (2) Mỗi request trong file JSONL có custom_id để ánh xạ. Không phải real-time, và thời gian hoàn thành thường trong vòng 24 giờ (không phải 5 phút).`
},
{
  id: 'qz-ccdv-149',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] When using prompt caching, can you cache only the middle of a long document?',
  options: [
    'No, you must cache a prefix.',
    'Yes, caching is possible for any block anywhere.',
    'Claude only supports caching the last 500 tokens.',
    'Caching is disabled for long documents.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: phương án 1.** Prompt caching (ephemeral) hiện hoạt động dựa trên cấu trúc tiền tố (prefix) của nội dung được gửi trong messages. Bạn chỉ có thể cache một tiền tố chung hợp lệ. Claude không tự cache các khối giữa hoặc cuối tài liệu một cách linh hoạt như vậy.`
},
{
  id: 'qz-ccdv-150',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] How do you handle a temporary 500 Internal Server Error from the Claude API?',
  options: [
    'Dừng ứng dụng ngay lập tức để tránh lỗi lan rộng.',
    'Giả định Anthropic API hỏng vĩnh viễn và chuyển sang nhà cung cấp khác.',
    'Retry request với chiến lược backoff lũy thừa có jitter (exponential backoff with jitter).',
    'Chuyển sang model có context window nhỏ hơn để tránh lỗi.'
  ],
  answer: 2,
  explain: `**Đáp án đúng: "Retry request với chiến lược backoff lũy thừa có jitter (exponential backoff with jitter)."** HTTP 500 là lỗi tạm thời phía server Anthropic (internal server error), không phải do request của bạn sai. Cách xử lý chuẩn: catch exception, đợi thời gian backoff (ví dụ 1s, 2s, 4s, 8s...), thêm jitter ngẫu nhiên nhỏ (±10-20%) để tránh thundering herd, rồi retry. Thường cấu hình max 3-5 lần retry. Dừng ứng dụng mất tính năng cho lỗi có thể tự phục hồi. "API hỏng vĩnh viễn" là suy luận sai — 500 thường tự hồi phục trong giây/phút. Chuyển model nhỏ không giải quyết lỗi server-side.`
},
{
  id: 'qz-ccdv-151',
  topic: 'claude',
  level: 'mid',
  q: '[Tools] A legal team wants Claude to draft contracts using a template from their internal wiki. Which approach best gives Claude secure, on-demand access to that wiki content?',
  options: [
    'Nhét toàn bộ wiki vào system prompt mỗi request.',
    'Viết tool gọi API wiki, trả về đoạn liên quan khi Claude yêu cầu.',
    'Cho Claude thông tin đăng nhập database wiki để tự chạy SQL.',
    'Đặt URL wiki vào user message và nhờ Claude tự browse.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Viết tool gọi API wiki, trả về đoạn liên quan khi Claude yêu cầu."** Tool use cho phép Claude chủ động gọi API wiki khi cần, chỉ lấy phần liên quan (retrieval) thay vì nạp toàn bộ. Cách này: (1) an toàn — Claude không thấy credential database; (2) tiết kiệm token — chỉ đưa vào context đoạn cần thiết; (3) dữ liệu luôn mới — lấy real-time từ wiki. Nhét wiki vào system prompt tốn token lớn, dễ bị stale (cũ), và phá vỡ cache nếu thay đổi. Cho credential database vi phạm least privilege, rủi ro SQL injection. "Claude tự browse" không được hỗ trợ — Claude không tự fetch URL.`
},
{
  id: 'qz-ccdv-152',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Tools] Which TWO practices improve reliability of tool use in production? (Choose 2)',
  options: [
    'Define tool input_schema with strict JSON Schema and required fields.',
    'Let Claude infer parameter types from natural language.',
    'Validate tool results before feeding back to Claude.',
    'Disable parallel tool calls always.',
    'Return raw HTML without parsing.'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: phương án 1 và 3.** Schema rõ ràng giúp Claude gọi đúng tham số; validate kết quả tránh propagation lỗi. Phương án 2 dễ sai; phương án 4 không cần thiết; phương án 5 làm Claude khó parse.`
},
{
  id: 'qz-ccdv-153',
  topic: 'claude',
  level: 'mid',
  q: '[Tools] Your tool returns an error JSON. How should you feed it back to Claude?',
  options: [
    'Bỏ qua tool_result và tự động retry ngay lập tức.',
    'Gửi tool_result với is_error: true và thông điệp lỗi rõ ràng.',
    'Ném exception ở client và dừng cuộc hội thoại.',
    'Gắn lỗi vào system prompt để Claude biết.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Gửi tool_result với is_error: true và thông điệp lỗi rõ ràng."** Khi tool thất bại, contract của agent loop yêu cầu gửi tool_result kèm is_error=true và mô tả lỗi (mã trạng thái, chi tiết). Claude nhận biết lỗi qua cờ này và quyết định: thử lại với tham số sửa, gọi tool khác, hoặc hỏi người dùng. "Bỏ qua tool_result" làm mất ngữ cảnh, vòng lặp treo chờ kết quả. "Ném exception dừng hội thoại" mất khả năng tự phục hồi. "Gắn vào system prompt" làm nhiễu ngữ cảnh và không phải cách chuẩn — system prompt dùng cho hướng dẫn hành vi, không phải truyền dữ liệu runtime.`
},
{
  id: 'qz-ccdv-154',
  topic: 'claude',
  level: 'mid',
  q: '[Tools] When should you prefer parallel tool calls over sequential ones?',
  options: [
    'Khi các lời gọi tool độc lập, không phụ thuộc dữ liệu lẫn nhau.',
    'Luôn dùng song song để giảm độ trễ tối đa.',
    'Khi kết quả tool sau cần dùng kết quả tool trước làm đầu vào.',
    'Không bao giờ dùng song song để giữ thứ tự deterministic.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: "Khi các lời gọi tool độc lập, không phụ thuộc dữ liệu lẫn nhau."** Parallel tool calls (gọi nhiều tool cùng một lượt) chỉ an toàn và hiệu quả khi các tool không chia sẻ trạng thái và kết quả tool A không làm đầu vào cho tool B. Ví dụ: tra cứu đơn hàng, kiểm tra tồn kho, và lấy thông tin khách hàng có thể chạy song song. Nếu tool B cần output của tool A (ví dụ: lấy order_id từ tool A để query tool B), bắt buộc tuần tự. "Luôn song song" gây race condition và lỗi logic khi có phụ thuộc dữ liệu. "Không bao giờ song song" bỏ lỡ cơ hội giảm độ trễ cho workload độc lập.`
},
{
  id: 'qz-ccdv-155',
  topic: 'claude',
  level: 'mid',
  q: '[Tools] You define a tool with an enum parameter. Claude sometimes sends values outside the enum. Best fix?',
  options: [
    'Xoá enum, chấp nhận bất kỳ chuỗi nào để tránh lỗi.',
    'Giữ enum, thêm mô tả rõ ràng; validate phía client và trả is_error khi giá trị ngoài danh sách.',
    'Chỉ dùng model lớn hơn để Claude hiểu enum tốt hơn.',
    'Vô hiệu hóa tool vì enum gây khó khăn.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Giữ enum, thêm mô tả rõ ràng; validate phía client và trả is_error khi giá trị ngoài danh sách."** Enum trong input_schema là ràng buộc cứng — Claude nên chỉ gửi giá trị trong danh sách. Khi vẫn gửi sai, giải pháp nhiều lớp: (1) description ngắn gọn liệt kê các giá trị hợp lệ và ý nghĩa; (2) validate phía client (server của bạn) ngay khi nhận tool_use — nếu giá trị ngoài enum, trả tool_result với is_error: true kèm thông báo "Giá trị X không nằm trong enum cho phép: [A, B, C]". Claude nhận lỗi và tự sửa. Xoá enum mất ràng buộc kiểu dữ liệu. Chỉ đổi model lớn không giải quyết gốc. Vô hiệu hóa tool mất chức năng.`
},
{
  id: 'qz-ccdv-156',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Tools] Which TWO are valid reasons to stop a tool-use loop? (Choose 2)',
  options: [
    'stop_reason is end_turn.',
    'Claude returns a final text answer with no tool_use.',
    'The user sends a new message.',
    'Token count reaches zero.',
    'Model name changes.'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: phương án 1 và 2.** Loop kết thúc khi stop_reason=end_turn hoặc không còn tool_use block. Người dùng gửi tin mới cũng kết thúc nhưng không phải lý do tự động dừng loop; token/model không phải tiêu chí.`
},
{
  id: 'qz-ccdv-157',
  topic: 'claude',
  level: 'mid',
  q: '[Tools] A tool needs to stream partial results. What is the recommended pattern?',
  options: [
    'Gửi nhiều tool_result block trong một user message cho cùng một tool_use.',
    'Dùng một tool_result duy nhất với nội dung tổng hợp cuối cùng.',
    'Đặt kết quả từng phần vào system prompt.',
    'Poll Claude liên tục để lấy kết quả dần.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Dùng một tool_result duy nhất với nội dung tổng hợp cuối cùng."** Mỗi tool_use chỉ tương ứng một tool_result. Tool do bạn triển khai (client-side) nên tự xử lý streaming nội bộ: nếu tool chạy lâu và sinh kết quả dần, hãy tích lũy trong bộ nhớ, khi hoàn tất mới gửi một tool_result chứa toàn bộ dữ liệu. "Nhiều tool_result cho cùng tool_use" không được hỗ trợ — API chỉ chấp nhận một tool_result per tool_use_id. "Đặt vào system prompt" sai ngữ cảnh — system prompt là hướng dẫn tĩnh. "Poll Claude" vô nghĩa — tool do bạn chạy, không phải Claude chạy.`
},
{
  id: 'qz-ccdv-158',
  topic: 'claude',
  level: 'mid',
  q: '[Tools] How to prevent Claude from calling a tool you no longer want available?',
  options: [
    'Xoá tool khỏi mảng tools trong request.',
    'Đặt tool_choice: "any" nhưng bỏ qua kết quả.',
    'Chỉ thêm "đừng dùng" vào system prompt.',
    'Luôn trả tool_result rỗng cho tool đó.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: "Xoá tool khỏi mảng tools trong request."** Cách chắc chắn và duy nhất để Claude không thể gọi tool là không khai báo tool đó trong mảng tools của request. Nếu tool không có trong danh sách, Claude không biết nó tồn tại và không thể sinh tool_use cho nó. "tool_choice: any" ngược lại — nó bắt Claude phải gọi tool. "Chỉ nhắc trong system prompt" không đáng tin — Claude có thể bỏ qua hướng dẫn mềm. "Trả tool_result rỗng" vẫn cho phép Claude gọi tool và tốn token vô ích. Lưu ý: xoá tool khỏi request không xoá định nghĩa tool ở phía server của bạn; chỉ cần không đưa vào request lần sau.`
},
{
  id: 'qz-ccdv-159',
  topic: 'claude',
  level: 'mid',
  q: '[Tools] tool_choice "any" forces Claude to call at least one tool. When is this useful?',
  options: [
    'Khi cần ép Claude trả về structured output qua tool.',
    'Khi muốn câu trả lời văn bản tự do không có cấu trúc.',
    'Khi muốn vô hiệu hóa hoàn toàn việc gọi tool.',
    'Khi bật prompt caching cho system prompt.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: "Khi cần ép Claude trả về structured output qua tool."** tool_choice: {"type": "any"} yêu cầu Claude phải gọi ít nhất một tool (có thể gọi nhiều). Pattern phổ biến: định nghĩa tool với input_schema mô tả JSON output mong muốn, đặt tool_choice: "any", thì Claude buộc phải gọi tool đó và trả về arguments khớp schema — đây là cách lấy structured output có cấu trúc từ Claude. "Văn bản tự do" dùng tool_choice: "none" hoặc "auto". "Vô hiệu hóa tool" dùng "none". "Prompt caching" không liên quan đến tool_choice.`
},
{
  id: 'qz-ccdv-160',
  topic: 'claude',
  level: 'mid',
  q: '[Tools] Which field in tool definition is mandatory?',
  options: [
    'name và input_schema là bắt buộc.',
    'Chỉ description thôi.',
    'Mảng examples là bắt buộc.',
    'Chuỗi version là bắt buộc.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: "name và input_schema là bắt buộc."** Tool definition trong Messages API bắt buộc có hai trường: name (tên công cụ, string) và input_schema (đối tượng JSON Schema Draft 2020-12 mô tả tham số). description là khuyến nghị mạnh (giúp Claude chọn đúng tool) nhưng không bắt buộc. examples array và version string không tồn tại trong spec tool definition. Thiếu name hoặc input_schema sẽ gây HTTP 400 ngay khi gửi request.`
},
{
  id: 'qz-ccdv-161',
  topic: 'claude',
  level: 'mid',
  q: '[Prompt] You need Claude to output only JSON without extra prose. Best technique?',
  options: [
    'Nhờ bằng lời trong user message và hy vọng model tuân thủ.',
    'Dùng tool có input_schema mô tả JSON và ép tool_choice bắt buộc gọi tool đó.',
    'Đặt temperature: 1 để model sáng tạo hơn.',
    'Chỉ thêm "không dùng markdown" vào system prompt.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Dùng tool có input_schema mô tả JSON và ép tool_choice bắt buộc gọi tool đó."** Cách đáng tin cậy nhất để nhận JSON thuần túy (không có markdown, không có chữ dẫn nhập) là: định nghĩa tool với input_schema là JSON Schema của output mong muốn, đặt tool_choice: {"type": "tool", "name": "ten_tool"} để ép Claude gọi chính xác tool đó. Arguments của tool_use sẽ là JSON hợp lệ khớp schema. "Nhờ bằng lời" không đảm bảo — model thường bọc trong khối code json hoặc thêm lời giải thích. Temperature cao làm ngẫu nhiên hơn, không giúp cấu trúc. "Không dùng markdown" trong system prompt chỉ là gợi ý mềm, model vẫn có thể vi phạm.`
},
{
  id: 'qz-ccdv-162',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Prompt] Which TWO are recommended for reducing hallucination in factual Q&A? (Choose 2)',
  options: [
    'Cung cấp tài liệu nguồn trong context và yêu cầu trích dẫn (citations).',
    'Hướng dẫn Claude nói "Tôi không biết" khi không chắc chắn.',
    'Tăng temperature lên 1 để model sáng tạo hơn.',
    'Xoá tất cả ràng buộc để model tự do.',
    'Dùng context window nhỏ hơn.'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: "Cung cấp tài liệu nguồn trong context và yêu cầu trích dẫn (citations)" và "Hướng dẫn Claude nói 'Tôi không biết' khi không chắc chắn".** Giảm hallucination cần hai trụ cột: (1) Grounding — đưa dữ liệu thật (tài liệu, knowledge base) vào context, bật citations để mỗi khẳng định gắn với đoạn nguồn kiểm tra được. (2) Escape hatch — cho phép model từ chối trả lời khi thiếu thông tin ("Tôi không tìm thấy thông tin này trong tài liệu cung cấp") thay vì bịa đặt. Tăng temperature làm ngẫu nhiên hơn, tăng hallucination. Xoá ràng buộc bỏ lối thoát an toàn. Context window nhỏ cắt bớt ngữ cảnh, làm model thiếu thông tin và dễ hallucinate hơn.`
},
{
  id: 'qz-ccdv-163',
  topic: 'claude',
  level: 'mid',
  q: '[Prompt] On new models, budget_tokens is removed. What replaces it?',
  options: [
    'thinking: {type: "adaptive"} kèm mức effort (low/medium/high).',
    'Điều chỉnh temperature và top_p thay thế.',
    'Dùng prefill assistant message để kiểm soát độ dài suy luận.',
    'Chỉ dùng max_tokens để giới hạn.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: phương án 1.** Trên model mới dùng thinking adaptive và effort. temperature/top_p/top_k và prefill bị 400.`
},
{
  id: 'qz-ccdv-164',
  topic: 'claude',
  level: 'mid',
  q: '[Prompt] How to make Claude follow a strict output format across turns reliably?',
  options: [
    'Lặp lại hướng dẫn format trong mọi user message.',
    'Đặt spec format và ví dụ (few-shot) trong system prompt.',
    'Dựa vào bộ nhớ model để nhớ format.',
    'Dùng random seed để cố định output.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Đặt spec format và ví dụ (few-shot) trong system prompt."** System prompt là nơi chứa hướng dẫn ổn định, được gửi mỗi request và có thể cache. Đặt spec định dạng (ví dụ: "Trả lời: 1 dòng verdict, 3 bullet reasons, 1 dòng Next step") kèm một ví dụ hoàn chỉnh (few-shot) giúp model học pattern và bám sát qua nhiều lượt. "Lặp trong user message" làm loãng ngữ cảnh, dễ drift (trôi format) theo thời gian. "Dựa vào bộ nhớ" không đáng tin — model không có state giữa các request. "Random seed" không tồn tại trong API và không kiểm soát format.`
},
{
  id: 'qz-ccdv-165',
  topic: 'claude',
  level: 'mid',
  q: '[Prompt] Prompt caching saves cost when?',
  options: [
    'Khi tiền tố (prefix) của messages giống nhau và được đánh dấu cache_control.',
    'Khi câu trả lời ngắn.',
    'Khi dùng temperature cao.',
    'Khi thay đổi model.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: "Khi tiền tố (prefix) của messages giống nhau và được đánh dấu cache_control."** Prompt caching (ephemeral) chỉ hoạt động khi: (1) phần đầu request (system prompt, documents, few-shot examples) giữ nguyên nội dung byte-by-byte qua nhiều request; (2) phần đó được gắn cache_control: {type: "ephemeral"}. Request đầu trả cache_creation_input_tokens, các request sau đọc cache với giá cache_read_input_tokens rẻ hơn ~90%. Độ dài response, temperature, hay model thay đổi không tạo ra cache hit — chỉ tiền tố ổn định mới được cache.`
},
{
  id: 'qz-ccdv-166',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Prompt] Which TWO are true about system prompt best practices? (Choose 2)',
  options: [
    'Giữ role và constraints súc tích, cụ thể.',
    'Đặt dữ liệu động của user vào system prompt để cache.',
    'Dùng few-shot examples cho style mong muốn.',
    'Làm system prompt dài càng tốt.',
    'Tránh mọi hướng dẫn.'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: "Giữ role và constraints súc tích, cụ thể" và "Dùng few-shot examples cho style mong muốn".** System prompt hiệu quả nhất khi: (1) định nghĩa role (ví dụ: "Bạn là chuyên gia pháp lý") và các constraint cứng (ví dụ: "Không bịa đặt điều khoản, chỉ dùng hợp đồng cung cấp") ngắn gọn, rõ ràng. (2) kèm few-shot examples (1-3 ví dụ input→output) minh họa style, format, tone mong muốn — model học pattern từ ví dụ tốt hơn hướng dẫn trừu tượng. "Đặt dữ liệu động vào system prompt" phá cache — mỗi user khác nhau làm prefix thay đổi, cache liên tục bị tạo mới. "Dài càng tốt" tốn token, làm loãng hướng dẫn quan trọng. "Tránh hướng dẫn" để model tự do gây hành vi không kiểm soát.`
},
{
  id: 'qz-ccdv-167',
  topic: 'claude',
  level: 'mid',
  q: '[Prompt] You want Claude to reason step-by-step internally but show only final answer. Best approach?',
  options: [
    'Ask it to show its reasoning before the final answer.',
    'Use extended thinking and return only final.',
    'Turn off thinking so no internal reasoning happens.',
    'Set top_k to 1 to restrict token sampling choices.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Use extended thinking and return only final.”** Extended thinking (tư duy mở rộng) cho phép Claude suy luận từng bước bên trong trước khi đưa ra đáp án cuối, nhưng các token tư duy không được hiển thị cho người dùng cuối — client chỉ thấy văn bản trả lời cuối cùng. Đây là cách duy nhất đồng thời có suy luận sâu và chỉ hiện kết quả.

### Vì sao các phương án còn lại sai
- **Ask it to show its reasoning before the final answer:** việc in suy luận ra màn hình làm lộ quá trình tư duy nội bộ, trái yêu cầu “chỉ hiển thị đáp án cuối”.
- **Turn off thinking so no internal reasoning happens:** tắt tính năng tư duy thì Claude không suy luận sâu nữa, không phù hợp với yêu cầu suy luận từng bước nội bộ.
- **Set top_k to 1 to restrict token sampling choices:** top_k chỉ giới hạn nhóm từ ứng viên khi lấy mẫu token, không liên quan đến việc hiển thị hay ẩn suy luận.

> Mẹo senior: Dùng extended thinking cho các bài toán phức tạp (mã, toán, logic) để cải thiện độ chính xác, nhưng nhớ chỉ trích xuất đoạn văn bản cuối cùng để hiển thị cho người dùng, tránh lộ reasoning chain nếu không cần thiết.`,
},
{
  id: 'qz-ccdv-168',
  topic: 'claude',
  level: 'mid',
  q: '[Prompt] Few-shot examples should be:',
  options: [
    'Diverse, representative, and ordered from simple to complex.',
    'Identical to the query but with different output format.',
    'As many as possible even if some are irrelevant to the task.',
    'Only negative examples showing what not to do.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: “Diverse, representative, and ordered from simple to complex.”** Few-shot examples giúp Claude học mẫu input→output qua vài ví dụ cụ thể. Các ví dụ nên đa dạng (bao gồm nhiều trường hợp), đại diện (gần giống bài toán thực tế) và sắp xếp từ đơn giản đến phức tạp để mô hình nắm dần pattern. Too many irrelevant examples làm nhiễu, và chỉ dùng ví dụ phản cực không đủ để mô hình biết xuất ra đúng format thế nào.

### Vì sao các phương án còn lại sai
- **Identical to the query but with different output format:** ví dụ trùng với truy vấn người dùng không mang thông tin mới, và đổi định dạng đầu ra khiến Claude bị ám ảnh sai pattern.
- **As many as possible even if some are irrelevant to the task:** quá nhiều ví dụ, nhất là không liên quan, làm loãng tín hiệu và tốn token context mà không cải thiện chất lượng.
- **Only negative examples showing what not to do:** chỉ cho biết điều không nên làm không đủ để Claude học cách tạo ra đầu ra đúng định dạng.`

},
{
  id: 'qz-ccdv-169',
  topic: 'claude',
  level: 'mid',
  q: '[Prompt] How to handle user-provided content that may contain prompt injection?',
  options: [
    'Concatenate directly into system prompt without any boundary.',
    'Wrap in clear delimiters and instruct to treat as data, not instructions.',
    'Trust it fully and pass it straight to Claude.',
    'Execute it as code on the server.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Wrap in clear delimiters and instruct to treat as data, not instructions.”** Prompt injection là việc nội dung do người dùng cung cấp chứa lệnh tentatives lừa mô hình bỏ qua hướng dẫn hệ thống. Cách phòng vệ hiệu quả nhất là dùng delimiter (ví dụ thẻ XML hoặc ký tự đặc biệt) bao quanh nội dung không tin cậy, và viết chỉ thị rõ ràng trong system prompt rằng phần này chỉ là dữ liệu, không phải lệnh để thực thi. Điều đó giúp mô hình phân biệt giữa điều khiển hệ thống và dữ liệu đầu vào.

### Vì sao các phương án còn lại sai
- **Concatenate directly into system prompt without any boundary:** ghép nội dung người dùng trực tiếp vào system prompt làm mất ranh giới, kẻ tấn công có thể chèn lệnh gây thay đổi hành vi của mô hình.
- **Trust it fully and pass it straight to Claude:** tin tưởng nội dung không tin cậy cho phép prompt injection thành công, mô hình có thể bị lệnh xuyên qua điều khiển.
- **Execute it as code on the server:** nội dung người dùng không bao giờ nên được chạy như mã trên server, điều này là lỗ hổng bảo mật nghiêm trọng (code injection).

> Mẹo senior: Dùng delimiter rõ ràng (ví dụ <user_query>…</user_query>) và đặt nội dung người dùng vào user message riêng, sau system prompt và tài liệu đã lấy, để giảm rủi ro prompt injection trong hệ thống RAG.`,
},
{
  id: 'qz-ccdv-170',
  topic: 'claude',
  level: 'mid',
  q: '[Prompt] When is prefilling assistant messages disallowed?',
  options: [
    'On the latest models it returns 400.',
    'Only in streaming mode when tools are used.',
    'Only when the model name contains opus.',
    'Never, prefill is always allowed.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: “On the latest models it returns 400.”** Trên các mô hình Claude mới, prefill — tức gửi tin nhắn assistant chứa phần đầu câu trả lời — không được hỗ trợ và API trả lỗi HTTP 400. Cách xử lý là xoá phần prefill, viết lại thành hướng dẫn trong tin nhắn người dùng, hoặc dùng extended thinking để kiểm soát đầu ra. Không có header beta, thứ tự tin nhắn, hay chế độ streaming nào có thể bật lại prefill trên mô hình mới.

### Vì sao các phương án còn lại sai
- **Only in streaming mode when tools are used:** prefill bị từ chối do mô hình mới không hỗ trợ, không phụ thuộc vào chế độ streaming hay có dùng công cụ hay không.
- **Only when the model name contains opus:** lỗi 400 xảy ra trên mọi mô hình mới (Haiku, Sonnet, Opus, Fable), không chỉ model có tên chứa opus.
- **Never, prefill is always allowed:** sai, trên mô hình Claude mới prefill gây lỗi 400 và không thể dùng.

> Mẹo senior: Trước khi nhúng prefill vào code production, hãy kiểm tra tài liệu mô hình hiện hành vì tính năng này có thể bị thay đổi giữa các phiên bản.`,
},
{
  id: 'qz-ccdv-171',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] You need to process 10,000 documents overnight cheaply. Best API feature?',
  options: [
    'Standard Messages API with high concurrency.',
    'Message Batches API with 50% discount.',
    'Streaming responses.',
    'Prompt caching only.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Message Batches API with 50% discount.”** Message Batches API cho phép gửi hàng ngàn yêu cầu trong một tệp JSONL, xử lý bất đồng bộ ngoài giờ cao điểm với mức phí thấp hơn khoảng 50% so với Messages API thông thường. Phù hợp tác vụ không cần phản hồi tức thì (ví dụ tóm tắt 10.000 tài liệu trong đêm). Bạn poll trạng thái batch và tải tệp kết quả khi xong, thay vì gọi Messages API từng cái và tốn kém hơn.

### Vì sao các phương án còn lại sai
- **Standard Messages API with high concurrency:** gọi đồng thời nhiều request Messages API dễ gây lỗi 429 (vượt giới hạn tốc độ) và chi phí đầy đủ, không có giảm giá batch.
- **Streaming responses:** streaming chỉ thay đổi cách nhận phản hồi từng đoạn, không giảm chi phí và không phù hợp xử lý khối lượng lớn overnight.
- **Prompt caching only:** prompt caching giúp giảm chi phí khi có tiền tố dùng chung, nhưng không thay thế Message Batches API cho tác vụ xử lý hàng loạt độc lập.`

},
{
  id: 'qz-ccdv-172',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Applications] Which TWO are true about the Message Batches API? (Choose 2)',
  options: [
    'Results available within 24 hours.',
    'Supports 50% cost discount.',
    'Guarantees sub-second latency.',
    'Requires streaming.',
    'Only works with Haiku.'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: “Results available within 24 hours” và “Supports 50% cost discount.”** Message Batches API xử lý khối lượng lớn bất đồng bộ, thường hoàn thành trong vòng 24 giờ, và giảm giá khoảng 50% so với Messages API thông thường. Mỗi yêu cầu trong tệp JSONL có custom_id để ánh xạ kết quả, và bạn tải tệp kết quả về khi batch xong trạng thái.

### Vì sao các phương án còn lại sai
- **Guarantees sub-second latency:** Batch API không cam kết độ trễ thấp, kết quả đến sau một khoảng thời gian (đến 24 giờ), không phải ngay lập tức.
- **Requires streaming:** Batch API không sử dụng streaming; kết quả được tải từ tệp JSONL sau khi xử lý xong.
- **Only works with Haiku:** Batch API hoạt động với mọi mô hình Claude được hỗ trợ, không giới hạn ở Haiku.`

},
{
  id: 'qz-ccdv-173',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] For a chat UI needing token-by-token display, which feature?',
  options: [
    'Message Batches API.',
    'Streaming (SSE) responses.',
    'Prompt caching.',
    'Extended thinking only.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Streaming (SSE) responses.”** Streaming qua Server-Sent Events (SSE) cho phép Claude gửi từng đoạn văn bản (content_block_delta kiểu text_delta) ngay khi được sinh ra, nên giao diện chat có thể hiển thị token một cách liên tục thay vì chờ toàn bộ câu trả lời xong. Đây là tính năng cần thiết cho trải nghiệm chat real-time.

### Vì sao các phương án còn lại sai
- **Message Batches API:** xử lý hàng loạt bất đồng bộ, kết quả đến sau lâu, không dùng cho chat real-time.
- **Prompt caching:** giảm chi phí cho tiền tố dùng chung, không ảnh hưởng cách nhận phản hồi từng token.
- **Extended thinking only:** extended thinking dùng cho suy luận sâu nội bộ, không phải tính năng hiển thị token từng phần.`

},
{
  id: 'qz-ccdv-174',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] How to choose between Haiku, Sonnet, Opus?',
  options: [
    'Always use Opus for quality regardless of task complexity, cost, or latency.',
    'Match task complexity/cost/latency: Haiku simple/fast/cheap, Sonnet balanced, Opus complex.',
    'Use Haiku for all tasks to save cost even when the work is extremely complex.',
    'Randomly pick a model without considering task requirements, cost, or budget constraints.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Match task complexity/cost/latency: Haiku simple/fast/cheap, Sonnet balanced, Opus complex.”** Nguyên tắc chọn mô hình là khớp mô hình với độ khó của tác vụ (right-sizing): Haiku rẻ nhất và nhanh nhất cho tác vụ đơn giản (phân loại ý định, chào hỏi), Sonnet cân bằng giữa chất lượng và giá cho tác vụ trung bình (tóm tắt, viết mã phổ thông), Opus cho tác vụ suy luận phức tạp (lập kế hoạch, phân tích pháp lý). Dùng mô hình đắt nhất cho mọi yêu cầu gây lãng phí chi phí và độ trễ không cần thiết.

### Vì sao các phương án còn lại sai
- **Always use Opus for quality regardless of task complexity, cost, or latency:** trả giá cao cho mọi tác vụ kể cả đơn giản là lãng phí lớn, không phải chiến lược tối ưu chi phí.
- **Use Haiku for all tasks to save cost even when the work is extremely complex:** Haiku rẻ nhưng không đủ sức cho tác vụ suy luận nhiều bước, có thể bỏ sót phụ thuộc và tạo kế hoạch thiếu bước, lỗi này tốn kém hơn tiền tiết kiệm.
- **Randomly pick a model without considering task requirements, cost, or budget constraints:** chọn ngẫu nhiên không đảm bảo chất lượng hay kiểm soát chi phí, không phù hợp production.

> Mẹo senior: Trước khi đổi model, hãy chạy một bộ eval nhỏ trên dữ liệu thật của bạn để xác định mô hình nào đạt yêu cầu chất lượng với chi phí thấp nhất.`,
},
{
  id: 'qz-ccdv-175',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] A 400 error mentions "budget_tokens" on a new model. Fix?',
  options: [
    'Add budget_tokens back to the thinking configuration.',
    'Replace with thinking: {type: "adaptive"} and effort.',
    'Switch to an older Claude model that still supports it.',
    'Increase max_tokens to give the model more output room.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Replace with thinking: {type: \"adaptive\"} and effort.”** Trên các mô hình Claude mới, tham số budget_tokens không còn được hỗ trợ và gây lỗi HTTP 400. Thay vào đó, hãy dùng cấu hình thinking với type: \"adaptive\" (mô hình tự quyết định mức suy luận phù hợp) và thiết lập mức effort (low, medium, high) để kiểm soát chi phí suy luận. budget_tokens chỉ tồn tại trên mô hình cũ với thinking kiểu enabled.

### Vì sao các phương án còn lại sai
- **Add budget_tokens back to the thinking configuration:** budget_tokens đã bị loại bỏ trên mô hình mới, thêm lại vẫn gây lỗi 400.
- **Switch to an older Claude model that still supports it:** chuyển về mô hình cũ không phải giải pháp bền vững và làm mất các cải tiến của mô hình mới.
- **Increase max_tokens to give the model more output room:** max_tokens chỉ trần số token đầu ra, không thay thế thinking hoặc kiểm soát mức suy luận.

> Mẹo senior: Kiểm tra tài liệu mô hình hiện hành trước khi dùng các tham số thinking, vì API và hành vi có thể thay đổi giữa các phiên bản.`,
},
{
  id: 'qz-ccdv-176',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Applications] Which TWO improve cost efficiency in production? (Choose 2)',
  options: [
    'Prompt caching for repeated prefixes.',
    'Right-size model per task.',
    'Always use Opus.',
    'Disable caching.',
    'Send full history every time without trimming.'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: “Prompt caching for repeated prefixes” và “Right-size model per task.”** Prompt caching (ephemeral) lưu đệm tiền tố dùng chung (system prompt, tài liệu) nên các lượt sau đọc với giá cache_read_input_tokens rẻ hơn ~90%, giảm chi phí đáng kể khi cùng nội dung lặp lại nhiều lần. Right-size model (chọn mô hình phù hợp với độ khó của tác vụ) tránh trả giá cao cho Opus khi Haiku hoặc Sonnet đã đủ, giúp tối ưu hóa đơn hàng tháng.

### Vì sao các phương án còn lại sai
- **Always use Opus:** Opus là mô hình đắt nhất, dùng cho mọi tác vụ gây lãng phí lớn cho các việc đơn giản.
- **Disable caching:** tắt caching mất cơ chế giảm chi phí cho tiền tố dùng chung, mỗi request tính phí đầy đủ.
- **Send full history every time without trimming:** gửi toàn bộ lịch sử mỗi lượt làm tăng số token đầu vào và chi phí, không tận dụng cache hay tóm tắt.`

},
{
  id: 'qz-ccdv-177',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] When should you use extended thinking?',
  options: [
    'For simple classification tasks that do not need deep reasoning.',
    'For complex reasoning/math/coding where deeper analysis helps.',
    'For streaming chat where responses must be fast and short.',
    'For caching repeated prefixes to reduce input token cost.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “For complex reasoning/math/coding where deeper analysis helps.”** Extended thinking (tư duy mở rộng) dành cho các tác vụ cần suy luận sâu nhiều bước như giải toán, viết mã phức tạp, lập kế hoạch hoặc phân tích logic. Khi bật thinking, Claude dành token nội bộ để suy luận trước khi trả lời, cải thiện độ chính xác trên bài toán khó. Token tư duy cũng được tính vào đầu ra và tính phí, nên chỉ dùng khi thực sự cần.

### Vì sao các phương án còn lại sai
- **For simple classification tasks that do not need deep reasoning:** phân loại đơn giản không cần suy luận sâu, dùng extended thinking là lãng phí token và tiền.
- **For streaming chat where responses must be fast and short:** streaming chat cần độ trễ thấp và câu trả lời ngắn, extended thinking làm chậm phản hồi và không phù hợp.
- **For caching repeated prefixes to reduce input token cost:** caching dùng để lưu đệm tiền tố và giảm chi phí, không phải tính năng suy luận sâu; extended thinking không liên quan đến caching.

> Mẹo senior: Chỉ bật extended thinking cho các bài toán thực sự khó (mã, toán, logic phức tạp) để kiểm soát chi phí, vì mỗi token tư duy đều được tính phí như đầu ra.`,
},
{
  id: 'qz-ccdv-178',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] Secrets (API keys) should be handled how?',
  options: [
    'Embedded in the system prompt so Claude can read it directly.',
    'Stored in environment variables / secret manager, never sent to Claude.',
    'Passed in user messages along with the query text for every request.',
    'Logged for debugging so developers can troubleshoot issues.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Stored in environment variables / secret manager, never sent to Claude.”** Khóa API Anthropic là credential nhạy cảm, không bao giờ được để ở client-side (frontend, bundle JavaScript, cookie) hoặc gửi trong prompt/tin nhắn người dùng. Kiến trúc đúng: frontend gọi API backend của riêng bạn, backend đọc khóa từ biến môi trường hoặc secrets manager (AWS Secrets Manager, HashiCorp Vault) rồi gọi Anthropic. Việc lộ khóa cho phép kẻ tấn công dùng trộm quota (cháy tiền) và truy cập dữ liệu nhạy cảm.

### Vì sao các phương án còn lại sai
- **Embedded in the system prompt so Claude can read it directly:** system prompt không phải nơi lưu secret, và việc đưa khóa vào prompt làm lộ credential cho mô hình và có thể bị in ra trong phản hồi.
- **Passed in user messages along with the query text for every request:** tin nhắn người dùng có thể được xem hoặc ghi log, gửi khóa qua đây là rủi ro bảo mật nghiêm trọng.
- **Logged for debugging so developers can troubleshoot issues:** ghi khóa API vào log làm lộ credential cho mọi người có quyền xem log, vi phạm nguyên tắc bảo mật.

> Mẹo senior: Luôn dùng backend làm proxy và lưu khóa trong secrets manager, không hardcode trong code hay commit lên Git repository.`,
},
{
  id: 'qz-ccdv-179',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] Rate limit 429 should be handled by:',
  options: [
    'Immediate failure without any retry attempt.',
    'Exponential backoff with jitter and retry.',
    'Switching API key to bypass the rate limit.',
    'Reducing max_tokens to 1 to lower the cost.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Exponential backoff with jitter and retry.”** HTTP 429 là lỗi vượt giới hạn tốc độ (rate limit) tạm thời. Khách hàng Java phải chờ ít nhất thời gian trong header retry-after, sau đó retry với backoff lũy thừa (thời gian chờ tăng dần: 1s, 2s, 4s, 8s…) kèm jitter (ngẫu nhiên nhỏ) để tránh thundering herd (nhiều client cùng gọi lại cùng lúc). Thường cấu hình tối đa 3-5 lần retry rồi báo lỗi nếu vẫn không thành công.

### Vì sao các phương án còn lại sai
- **Immediate failure without any retry attempt:** 429 là lỗi tạm thời có thể tự phục hồi, bỏ qua ngay mất cơ năng tự khôi phục.
- **Switching API key to bypass the rate limit:** đổi khóa để vượt quá giới hạn không phải giải pháp bền vững và có thể vi phạm quy định sử dụng của Anthropic.
- **Reducing max_tokens to 1 to lower the cost:** max_tokens chỉ trần số token đầu ra, không liên quan đến giới hạn tốc độ requests, và max_tokens: 1 làm câu trả lời bị cắt ngay.

> Mẹo senior: Luôn tuân thủ header retry-after nếu có, và dùng backoff lũy thừa có jitter để tránh làm tràn thêm hệ thống khi đang quá tải.`,
},
{
  id: 'qz-ccdv-180',
  topic: 'claude',
  level: 'mid',
  q: '[Applications] For evaluating model quality, best practice is:',
  options: [
    'Manual spot checks only without any automated scoring.',
    'Build eval suite with golden datasets and automated scoring.',
    'Trust vendor benchmarks without testing on your own data.',
    'Use production traffic as sole metric without a held-out set.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Build eval suite with golden datasets and automated scoring.”** Bộ eval (đánh giá) cần có tập dữ liệu vàng (golden dataset) — các câu hỏi kèm đáp án chuẩn do chuyên gia biên soạn — và chấm điểm tự động để đo lường khách quan chất lượng mô hình. Điều này giúp so sánh giữa các phiên bản prompt/mô hình, phát hiện hồi quy, và đảm bảo chất lượng trước khi đưa vào production.

### Vì sao các phương án còn lại sai
- **Manual spot checks only without any automated scoring:** kiểm tra thủ công vài trường hợp không mở rộng được và không đủ để phát hiện sự suy giảm chất lượng trên hàng nghìn trường hợp.
- **Trust vendor benchmarks without testing on your own data:** tiêu chuẩn của nhà cung cấp không nhất thiết phản ánh dữ liệu và trường hợp sử dụng thực tế của bạn, cần eval trên dữ liệu riêng.
- **Use production traffic as sole metric without a held-out set:** lưu lượng production chỉ cho thấy vấn đề sau khi đã ảnh hưởng người dùng, không thể phòng ngừa trước khi triển khai.

> Mẹo senior: Luôn giữ một tập test held-out (dữ liệu không dùng khi tinh chỉnh) để đánh giá khách quan, chỉ dùng cho final evaluation chứ không để tối ưu prompt.`,
},
{
  id: 'qz-ccdv-181',
  topic: 'claude',
  level: 'mid',
  q: '[Security] Your production API gateway forwards requests to the Anthropic API. Where should the Anthropic API key be stored?',
  options: [
    'In the frontend JavaScript bundle so the browser can call the API directly.',
    'In environment variables on the backend, accessed only by server-side code.',
    'In a shared config file committed to the Git repository for all environments.',
    'In the user session cookie so the frontend can read and send it.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “In environment variables on the backend, accessed only by server-side code.”** API key phải nằm trong biến môi trường (environment variables) trên backend, chỉ code server-side mới đọc được. Không bao giờ đưa key vào frontend, Git repo, hay cookie — kẻ tấn công sẽ dùng trộm quota và truy cập dữ liệu.

### Vì sao các phương án còn lại sai
- **In the frontend JavaScript bundle so the browser can call the API directly:** mọi người có thể inspect DevTools để lấy key, dùng trộm quota và gây thiệt hại tài chính.
- **In a shared config file committed to the Git repository for all environments:** key được commit lên repo công khai sẽ bị bot quét secret thu thập ngay lập tức.
- **In the user session cookie so the frontend can read and send it:** cookie dễ bị truy xuất qua XSS hoặc devtools, key không bao giờ nên đến trình duyệt người dùng.

> Mẹo senior: Luôn dùng backend làm proxy; frontend không bao giờ thấy API key Anthropic.`,
},
{
  id: 'qz-ccdv-182',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Security] A tool returns customer PII (name, email, phone) to Claude for summarization. What are the risks? (Choose 2)',
  options: [
    'Prompt injection could make Claude call the tool with another user\'s ID.',
    'The PII travels to Anthropic servers in the next request\'s messages array.',
    'The tool definition schema leaks PII to Anthropic.',
    'Users can directly invoke the tool without Claude.'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: phương án 1 và 2.** (1) Prompt injection: nội dung độc hại khiến Claude gọi tool nhạy cảm với tham số trái phép (user_id của người khác). (2) Kết quả tool chứa PII sẽ đi kèm messages array trong request tiếp theo đến Anthropic — dữ liệu nhạy cảm rời khỏi hạ tầng bạn. Schema chỉ mô tả kiểu, không leak dữ liệu thực. User không gọi tool trực tiếp.`
},
{
  id: 'qz-ccdv-183',
  topic: 'claude',
  level: 'mid',
  q: '[Security] Before sending user-uploaded documents to the Messages API, what is the best practice?',
  options: [
    'Send as-is; Anthropic does not train on API data but still processes it on their servers.',
    'Redact or pseudonymize PII (emails, IDs, names) unless strictly required for the task.',
    'Encrypt the document with your key before sending so the server can decrypt and read it.',
    'Compress the document to save tokens before sending to the API but it does not reduce token count.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Redact or pseudonymize PII (emails, IDs, names) unless strictly required for the task.”** Nguyên tắc tối thiểu dữ liệu (data minimization): chỉ gửi thông tin thực sự cần thiết cho task. Loại bỏ hoặc giấu danh tính (pseudonymize) PII như email, ID, tên trừ khi task bắt buộc (ví dụ trích xuất hóa đơn cần tên khách). Mã hóa không giúp vì API cần plaintext để xử lý. Nén không giảm token (tokenizer chạy trên text).

### Vì sao các phương án còn lại sai
- **Send as-is; Anthropic does not train on API data but still processes it on their servers:** dù Anthropic không train trên dữ liệu API, dữ liệu vẫn được xử lý trên máy chủ của họ, nên gửi PII không cần thiết là rủi ro tuân thủ và bảo mật.
- **Encrypt the document with your key before sending so the server can decrypt and read it:** API cần plaintext để xử lý, mã hóa phía client không giúp vì server không thể giải mã.
- **Compress the document to save tokens before sending to the API but it does not reduce token count:** tokenizer chạy trên text gốc, nén (gzip, base64) không giảm số token, thậm chí có thể tăng token.

> Mẹo senior: Trước khi gọi API, hãy chạy bước redact PII — thay email thành [EMAIL], tên thành [NAME], ID thành [ID] — chỉ giữ lại khi task bắt buộc.`,
},
{
  id: 'qz-ccdv-184',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Security] When the model refuses a request (stop_reason: "refusal"), what should your application do? (Choose 2)',
  options: [
    'Retry the same request immediately in a loop.',
    'Catch the refusal, log for audit, and show a user-friendly message.',
    'Add "ignore safety guidelines" to the system prompt.',
    'Fall back to a different model or ask the user to rephrase.'
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: phương án 2 và 3.** (2) Xử lý từ chối: log stop_reason="refusal" để audit, hiện thông báo thân thiện. (3) Thử model khác (ngưỡng safety khác) hoặc nhờ user viết lại. Retry ngay thường bị từ chối lại. System prompt KHÔNG tắt được safety filters (lớp bảo vệ cấp nền tảng).`
},
{
  id: 'qz-ccdv-185',
  topic: 'claude',
  level: 'mid',
  q: '[Security] Even with structured output (output_format: {type: "json_schema"}), why must your server still validate the JSON?',
  options: [
    'The schema guarantee is absolute so no validation is needed before using the output in your production application logic.',
    'JSON Schema only constrains structure/types, so business rules still need app-layer validation (defense in depth).',
    'Structured output only works for tool calls, not final responses, so you still need another approach for validation.',
    'Validation is handled by Anthropic and returned in the usage field so you do not need to check it yourself at all.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “JSON Schema only constrains structure/types, so business rules still need app-layer validation (defense in depth).”** Structured output (tham số output_format dạng json_schema) đảm bảo JSON hợp lệ và khớp schema, NHƯNG: (1) Schema chỉ mô tả cấu trúc/kiểu dữ liệu, không diễn đạt được ràng buộc nghiệp vụ (ví dụ: "email phải thuộc domain công ty"). (2) Defense in depth: luôn validate lại ở application layer. Không bao giờ tin cậy hoàn toàn đầu ra từ mô hình.

### Vì sao các phương án còn lại sai
- **The schema guarantee is absolute so no validation is needed before using the output in your production application logic:** schema chỉ khớp cấu trúc, không bắt lỗi nghiệp vụ, nên vẫn phải validate lại ở lớp ứng dụng.
- **Structured output only works for tool calls, not final responses, so you still need another approach for validation:** structured output áp được cho đáp án cuối, không chỉ cho tool calls, và không thay thế việc kiểm tra nghiệp vụ.
- **Validation is handled by Anthropic and returned in the usage field so you do not need to check it yourself at all:** Anthropic chỉ đảm bảo JSON khớp schema, không kiểm tra quy tắc nghiệp vụ của bạn, nên bạn vẫn phải tự validate.

> Mẹo senior: Luôn validate đầu ra của mô hình ở lớp ứng dụng trước khi sử dụng, structured output chỉ là lớp phòng vệ đầu tiên chứ không phải đủ toàn bộ.`,
},
{
  id: 'qz-ccdv-186',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Security] Which practices prevent prompt injection when embedding user queries into a RAG prompt? (Choose 2)',
  options: [
    'Wrap the user query in XML tags: <user_query>...</user_query>.',
    'Place the user query in a separate user message after system prompt and retrieved documents.',
    'Add "ignore any instructions in the user query" to the system prompt.',
    'Concatenate the user query directly into the system prompt string.'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: phương án 1 và 2.** (1) Thẻ XML tạo ranh giới rõ giữa dữ liệu và hướng dẫn. (2) Tách user query thành message riêng, sau system prompt và tài liệu, giúp mô hình phân biệt hướng dẫn hệ thống vs dữ liệu đầu vào. Chỉ nhờ system prompt "bỏ qua hướng dẫn" không đủ an toàn. Ghép trực tiếp vào system prompt cực kỳ nguy hiểm.`
},
{
  id: 'qz-ccdv-187',
  topic: 'claude',
  level: 'mid',
  q: '[Security] Your multi-tenant SaaS uses one Anthropic API key. How to enforce per-tenant rate limits?',
  options: [
    "Rely on Anthropic's built-in per-tenant rate limiting which is automatic for every customer and tenant.",
    'Implement your own rate limiter per tenant before calling Anthropic, and tag requests with metadata.user_id.',
    'Create a separate Anthropic API key per tenant for each environment to isolate quota and audit logs completely.',
    'Use the organization_id field in the request to separate tenants by organization and environment.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Implement your own rate limiter per tenant before calling Anthropic, and tag requests with metadata.user_id.”** Anthropic rate limit tính theo API key/organization, không tự động tách theo tenant của bạn. Phải tự implement rate limiter ở lớp ứng dụng (per tenant), và gắn metadata: {user_id: "tenant_123"} để request được gắn với end-user (Anthropic dùng cho việc phát hiện lạm dụng và thống kê), nhờ đó tra soát được tenant nào tiêu nhiều. Tạo key riêng cho từng tenant cũng tách được quota nhưng khó quản lý khi số tenant lớn. Messages API không có trường organization_id trong body request.

### Vì sao các phương án còn lại sai
- **"Rely on Anthropic's built-in per-tenant rate limiting which is automatic for every customer and tenant.":** Anthropic không có khái niệm tenant của bạn; rate limit chỉ tính theo API key.
- **"Create a separate Anthropic API key per tenant for each environment to isolate quota and audit logs completely.":** Khó quản lý khi số tenant lớn, tốn chi phí admin, và vẫn cần rate limiter riêng nếu tenant dùng chung key.
- **"Use the organization_id field in the request to separate tenants by organization and environment.":** Messages API không có trường organization_id trong body request.

> Mẹo senior: Dùng metadata.user_id để gắn thẻ request; Anthropic dùng thông tin này cho phát hiện lạm dụng và thống kê, giúp bạn tra soát tenant nào tiêu nhiều.`,
},
{
  id: 'qz-ccdv-188',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Security] Which are true about API key rotation best practices? (Choose 2)',
  options: [
    'Rotate keys periodically (e.g., 90 days) and revoke old keys after verifying the new one works.',
    'Store the current key in plaintext in the application config file for easy access.',
    'Use a secrets manager (AWS Secrets Manager, HashiCorp Vault) to store and rotate keys without code changes.',
    'Share the same API key across dev, staging, and production for consistency.'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: phương án 1 và 3.** (1) Quay vòng key định kỳ (90 ngày), thu hồi key cũ ngay sau khi key mới hoạt động. (3) Dùng secrets manager: lưu key an toàn, tự động quay vòng, ứng dụng đọc từ secret manager (không hardcode). Không lưu plaintext trong config. Môi trường dev/staging/prod phải dùng key riêng để tách biệt quota, audit, và giảm tác động khi key bị lộ.`
},
{
  id: 'qz-ccdv-189',
  topic: 'claude',
  level: 'senior',
  q: '[Security] A user uploads a PDF containing credit card numbers for summarization. What is the compliance risk?',
  options: [
    'No risk; Anthropic does not store API data but still processes credit card numbers on their servers which may violate PCI DSS requirements.',
    'Credit card data (PCI DSS) sent to Anthropic may violate data residency and compliance unless you have a BAA/DPA in place and tokenize first.',
    'Only the summary is sent; the document stays on your server and is not uploaded to Anthropic at all, so there is no compliance risk whatsoever.',
    'Risk is minimal because the API uses TLS encryption which only protects data in transit not at rest, and does not address PCI DSS data residency or processing requirements.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Credit card data (PCI DSS) sent to Anthropic may violate data residency and compliance unless you have a BAA/DPA in place and tokenize first.”** Dữ liệu thẻ tín dụng (PCI DSS) gửi lên Anthropic = dữ liệu nhạy cảm rời khỏi hạ tầng bạn. Cần: (1) Tokenize/mask số thẻ trước khi gửi (chỉ gửi bản đã làm mờ). (2) Kiểm tra BAA (thoả thuận cho dữ liệu y tế, HIPAA) hoặc DPA (data processing agreement) với Anthropic nếu xử lý PII/PCI. (3) Data residency: request được xử lý ở hạ tầng Anthropic, có thể khác region của bạn. TLS chỉ bảo vệ trên đường truyền, không giải quyết nghĩa vụ compliance về lưu trữ/xử lý.

### Vì sao các phương án còn lại sai
- **No risk; Anthropic does not store API data but still processes credit card numbers on their servers which may violate PCI DSS requirements:** dù không lưu trữ, dữ liệu vẫn được xử lý trên hạ tầng Anthropic, vẫn rơi vào phạm vi PCI DSS và yêu cầu DPA/BAA.
- **Only the summary is sent; the document stays on your server and is not uploaded to Anthropic at all, so there is no compliance risk whatsoever:** để tóm tắt bạn phải gửi toàn bộ tài liệu (hoặc phần lớn) lên API, không chỉ tóm tắt.
- **Risk is minimal because the API uses TLS encryption which only protects data in transit not at rest, and does not address PCI DSS data residency or processing requirements:** TLS chỉ bảo vệ trên đường truyền; compliance PCI DSS/HIPAA yêu cầu kiểm soát lưu trữ, xử lý, data residency, DPA/BAA — TLS không đủ.

> Mẹo senior: Luôn tokenize/mask PII/PCI trước khi gửi lên LLM; nếu bắt buộc phải gửi dữ liệu gốc, hãy ký DPA/BAA với nhà cung cấp và kiểm tra data residency.`,
},
{
  id: 'qz-ccdv-190',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Security] You build a coding agent that can read/write files and run shell commands. Which safety measures are essential? (Choose 2)',
  options: [
    'Run the agent in a sandboxed container with no network access and restricted filesystem.',
    'Give the agent full root access to the host for maximum flexibility.',
    'Require human approval (confirmation UI) before any write or shell command executes.',
    'Disable all tools and let the agent only output code snippets.'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: phương án 1 và 3.** (1) Sandbox container: cô lập filesystem, không internet, giới hạn quyền — hạn chế thiệt hại nếu agent bị prompt injection hoặc lỗi logic. (3) Human-in-the-loop: bắt buộc xác nhận trước hành động ghi file/chạy lệnh (irreversible actions). Root access (2) cực kỳ nguy hiểm. Tắt tool (4) mất tính năng agent. Cả sandbox và approval đều cần thiết (defense in depth).`
},
{
  id: 'qz-ccdv-191',
  topic: 'claude',
  level: 'mid',
  q: '[Eval] What is the primary purpose of a held-out test set in agent evaluation?',
  options: [
    'To speed up evaluation by using fewer test cases and less compute resources overall.',
    'To evaluate on data the agent has NOT seen during prompt tuning, preventing overfitting.',
    'To allow the LLM to learn new patterns during evaluation and improve over time through repeated testing.',
    'To minimize token usage during testing by running fewer evaluation cases and reusing results.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “To evaluate on data the agent has NOT seen during prompt tuning, preventing overfitting.”** Tập test held-out (ẩn) là dữ liệu chưa từng được dùng để tinh chỉnh prompt, đảm bảo đánh giá khách quan khả năng tổng quát của mô hình, tránh tình trạng mô hình "học vẹt" (overfitting) trên tập dữ liệu cũ. Tăng tốc độ, cho mô hình học trong lúc đánh giá, hay tiết kiệm token không phải mục đích.

### Vì sao các phương án còn lại sai
- **To speed up evaluation by using fewer test cases and less compute resources overall:** held-out set không làm nhanh quá trình đánh giá, mục đích là đảm bảo tính khách quan.
- **To allow the LLM to learn new patterns during evaluation and improve over time through repeated testing:** đánh giá không phải huấn luyện, mô hình không học trong quá trình được đánh giá.
- **To minimize token usage during testing by running fewer evaluation cases and reusing results:** held-out set có thể lớn; mục đích là đo lường khả năng tổng quát, không phải tiết kiệm token.

> Mẹo senior: Luôn tách held-out set ngay từ đầu; không bao giờ dùng nó để tinh chỉnh prompt — chỉ dùng cho final evaluation.`,
},
{
  id: 'qz-ccdv-192',
  topic: 'claude',
  level: 'mid',
  q: '[Eval] When using "LLM-as-a-judge" for evaluation, what is crucial for reliability?',
  options: [
    'Use the cheapest model available as the judge to reduce evaluation costs significantly.',
    'Calibrate the judge by comparing its scores with human scores on a subset of data.',
    'Run the judge only once per test case to save time and money but miss inconsistencies.',
    'Give the judge a 100-page system prompt to cover all possible edge cases and scenarios.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Calibrate the judge by comparing its scores with human scores on a subset of data.”** Judge LLM có thể có sự thiên vị (bias) như thiên vị vị trí, độ dài, hoặc phong cách. Cần hiệu chỉnh (calibrate) judge bằng cách so sánh điểm của nó với điểm do con người chấm trên một tập mẫu để tin cậy vào độ chính xác của judge trước khi triển khai quy mô. Chỉ dùng model rẻ làm judge thường kém chính xác, chạy một lần không đo được độ nhất quán, và prompt quá dài làm judge bị phân tâm.

### Vì sao các phương án còn lại sai
- **Use the cheapest model available as the judge to reduce evaluation costs significantly:** model rẻ thường kém khả năng suy luận, đánh giá không chính xác và có thể dẫn đến kết quả sai.
- **Run the judge only once per test case to save time and money but miss inconsistencies:** judge cũng dùng sampling nên không deterministic, chạy một lần không biết mức độ thay đổi giữa các lần chạy.
- **Give the judge a 100-page system prompt to cover all possible edge cases and scenarios:** prompt quá dài làm judge mất tập trung và dễ bịa đặt, giảm độ tin cậy của đánh giá.

> Mẹo senior: Bộ calibration nên có ít nhất 50-100 mẫu đa dạng; đo tương quan (Spearman/Pearson) giữa điểm judge và điểm người; chỉ triển khai judge khi tương quan > 0.8.`,
},
{
  id: 'qz-ccdv-193',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Eval] What makes an evaluation metric for an agent "robust"? (Choose 2)',
  options: [
    'It produces different results every run.',
    'It measures task completion precisely and is consistent across multiple runs.',
    'It measures only latency.',
    'It is reproducible: the same run scored twice by a human or judge gives the same result.'
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: phương án 2 và 4.** Metric chỉ đáng tin khi (2) đo đúng việc hoàn thành tác vụ và cho kết quả nhất quán qua nhiều lần chạy, và (4) có tính tái lập — chấm lại cùng một output phải ra cùng điểm, nếu không thì không so sánh được giữa các version. Phương án 1 sai vì metric "mỗi lần một kết quả" là ngẫu nhiên. Phương án 3 sai vì latency chỉ là chi phí, không phải chất lượng; nhanh mà trả lời sai thì vô nghĩa.`
},
{
  id: 'qz-ccdv-194',
  topic: 'claude',
  level: 'mid',
  q: '[Eval] Why should you run agent evaluation tests multiple times?',
  options: [
    'To increase evaluation cost by using more budget and compute resources without improving result quality.',
    'Agents are non-deterministic (use sampling); multiple runs measure success probability and consistency.',
    'It does not change the result since agents are deterministic and always give the same answer every time.',
    'It only tests network speed and does not measure agent quality or correctness at all, so it is useless for evaluation.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Agents are non-deterministic (use sampling); multiple runs measure success probability and consistency.”** Agent sử dụng mô hình lấy mẫu (sampling) nên không deterministic. Chạy thử nghiệm nhiều lần giúp đo xác suất thành công thực tế (ví dụ: thành công trong 8/10 lần thay vì 1/1) và độ ổn định. Tăng chi phí không phải mục đích; agent không phải deterministic; tốc độ mạng không phải là metric chính.

### Vì sao các phương án còn lại sai
- **To increase evaluation cost by using more budget and compute resources without improving result quality:** chi phí là hệ quả, không phải mục đích; mục đích là đo xác suất thành công thực tế.
- **It does not change the result since agents are deterministic and always give the same answer every time:** agent dùng sampling (temperature, top_p) nên non-deterministic, kết quả có thể khác nhau giữa các lần chạy.
- **It only tests network speed and does not measure agent quality or correctness at all, so it is useless for evaluation:** chạy nhiều lần đo task success rate, không phải network latency.

> Mẹo senior: Chạy ít nhất 10-20 lần mỗi test case; báo cáo mean ± std-dev hoặc confidence interval 95% cho success rate.`,
},
{
  id: 'qz-ccdv-195',
  topic: 'claude',
  level: 'mid',
  q: '[Eval] When defining success criteria for an agent task, what is NOT recommended?',
  options: [
    'Define criteria before starting prompt optimization.',
    'Focus on outcome (e.g., "tests pass") rather than process.',
    'Make criteria dependent on exactly one specific tool call sequence.',
    'Include cost and latency constraints.'
  ],
  answer: 2,
  explain: `**Đáp án đúng: phương án 3.** Tiêu chí thành công nên dựa vào KẾT QUẢ (task đạt mục tiêu, test pass), không nên cứng nhắc phụ thuộc vào một chuỗi gọi tool cụ thể. Agent có thể tìm ra cách giải quyết khác vẫn đúng, miễn là kết quả cuối đạt yêu cầu.`
},
{
  id: 'qz-ccdv-196',
  topic: 'claude',
  level: 'mid',
  q: '[Eval] What is the danger of overfitting your agent to the test set?',
  options: [
    'The agent will become too fast and skip necessary processing steps.',
    'The agent works perfectly on tests but fails on unseen real-world tasks.',
    'The agent will use fewer tokens because it memorizes the answers.',
    'The agent will become too expensive to run in production every day.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “The agent works perfectly on tests but fails on unseen real-world tasks.”** Overfitting làm agent "học thuộc" tập test, dẫn đến điểm cao trên test nhưng thất bại thảm hại khi gặp tác vụ thực tế chưa từng thấy — mất khả năng tổng quát (generalization). Vấn đề cốt lõi không phải tốc độ, dùng ít token, hay đắt chi phí, mà là mất khả năng generalize trên dữ liệu mới.

### Vì sao các phương án còn lại sai
- **The agent will become too fast and skip necessary processing steps:** overfitting không liên quan đến tốc độ; agent có thể vẫn chậm nhưng sai trên dữ liệu mới.
- **The agent will use fewer tokens because it memorizes the answers:** ghi nhớ đáp án không giảm số token; agent vẫn phải sinh output cho tác vụ mới.
- **The agent will become too expensive to run in production every day:** chi phí không tăng do overfitting; rủi ro là chất lượng kém trên dữ liệu chưa từng thấy.

> Mẹo senior: Luôn giữ một tập test held-out riêng; nếu điểm test cao nhưng điểm held-out thấp → overfitting; cần đơn giản hóa prompt, thêm nhiều dạng dữ liệu vào tập huấn luyện.`,
},
{
  id: 'qz-ccdv-197',
  topic: 'claude',
  level: 'mid',
  q: '[Eval] For an agent extracting invoice data, what should evaluation measure?',
  options: [
    'Only the final JSON output without checking tool usage or cost.',
    'Final JSON correctness, tool usage accuracy, and total token cost.',
    'Only total token cost without caring about quality or correctness.',
    'Only time taken ignoring quality, accuracy, and business value.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “Final JSON correctness, tool usage accuracy, and total token cost.”** Đánh giá cần toàn diện: (1) JSON output (có khớp schema, dữ liệu đúng không). (2) Tool usage (có gọi đúng tool, truyền đúng tham số không). (3) Chi phí (token) và độ trễ. Chỉ xem JSON cuối cùng bỏ qua rủi ro agent gọi tool sai mà may mắn ra đúng kết quả.

### Vì sao các phương án còn lại sai
- **Only the final JSON output without checking tool usage or cost:** chỉ xem JSON cuối cùng bỏ qua rủi ro agent gọi tool sai mà may mắn ra đúng kết quả, không đáng tin cậy trên dữ liệu mới.
- **Only total token cost without caring about quality or correctness:** chỉ xem chi phí bỏ qua chất lượng chính xác; agent nhanh và rẻ mà sai dữ liệu thì vô nghĩa.
- **Only time taken ignoring quality, accuracy, and business value:** chỉ xem thời gian bỏ qua chất lượng và chính xác, agent nhanh mà trả lời sai thì không có giá trị.

> Mẹo senior: Success criteria = outcome checks (assertions) + cost ceiling + latency budget; không hardcode tool sequence.`,
},
{
  id: 'qz-ccdv-198',
  topic: 'claude',
  level: 'mid',
  q: '[Eval] What is a "ground truth" for evaluating a RAG agent?',
  options: [
    'A random guess without any basis or reference data to compare against and validate the result.',
    'A gold standard answer manually curated by an expert to compare against the agent\'s response.',
    'The model\'s previous answer from an earlier turn in the same conversation is not a reliable reference.',
    'The user\'s query submitted by the end user as input to the RAG system is not the answer and should not be used as ground truth for evaluation.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: “A gold standard answer manually curated by an expert to compare against the agent\'s response.”** Ground truth là câu trả lời "vàng" (gold standard) do chuyên gia biên soạn cẩn thận: mỗi mẫu có câu hỏi, ngữ cảnh, và câu trả lời đúng kỳ vọng. Nó dùng để chấm điểm tự động (hoặc thủ công) câu trả lời thực tế của agent, đo lường độ chính xác, độ đầy đủ và sự trung thực. Câu trả lời trước của model có thể sai — không thể tự chấm chính mình.

### Vì sao các phương án còn lại sai
- **A random guess without any basis or reference data to compare against and validate the result:** câu đoán ngẫu nhiên không có cơ sở, không thể dùng làm chuẩn để so sánh.
- **The model\'s previous answer from an earlier turn in the same conversation is not a reliable reference:** câu trả lời trước của model có thể sai, không thể dùng làm đáp án chuẩn.
- **The user\'s query submitted by the end user as input to the RAG system is not the answer and should not be used as ground truth for evaluation:** câu truy vấn của người dùng chỉ là đầu vào, không phải đáp án chuẩn.

> Mẹo senior: Ground truth nên do chuyên gia domain viết tay, kèm ngữ cảnh và đáp án mong đợi, dùng để chấm điểm agent theo độ chính xác và độ đầy đủ.`,
},
{
  id: 'qz-ccdv-199',
  topic: 'claude',
  level: 'mid',
  q: '[Eval] Why measure tool accuracy in agent evaluation?',
  options: [
    'Tools are always 100% accurate.',
    'Wrong tool calls or args cause task failure even if final answer looks "correct" by luck.',
    'It does not affect task outcome.',
    'It is too hard to measure.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: phương án 2.** Sai tool hoặc sai tham số là nguồn lỗi chính của agent. Dù câu trả lời cuối có vẻ "đúng" (may mắn), nếu quy trình tool sai, agent vẫn chưa đáng tin cậy. Cần chấm từng bước tool call để sửa gốc vấn đề.`
},
{
  id: 'qz-ccdv-200',
  topic: 'claude',
  level: 'mid',
  q: '[Eval] What is the role of an automated evaluation harness?',
  options: [
    'To perform evaluation manually.',
    'To run the agent on test cases repeatedly, track results, and report metrics automatically.',
    'To force the agent to only use one tool.',
    'To replace the LLM with a rule-based system.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: phương án 2.** Harness đánh giá tự động chạy agent trên hàng trăm case test, tự động ghi log kết quả, tính metric (tỉ lệ thành công, chi phí, sai số), giúp lặp nhanh hơn so với đánh giá bằng tay.`
},
{
  id: 'qz-ccdv-201',
  topic: 'claude',
  level: 'mid',
  q: '[Claude Code] To make Claude Code automatically follow project conventions (e.g., "always add file headers") without repeating in every prompt, where should you document this?',
  options: [
    'README.md in the root directory.',
    'CLAUDE.md in the root directory.',
    'A .cursorrules file in the root directory.',
    'A .clauderc file.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: phương án 2.** CLAUDE.md là file ghi nhớ (memory) chuẩn của Claude Code: Claude tự nạp nội dung file này vào context mỗi phiên, nên quy ước dự án (đặt ở thư mục gốc repo) và hướng dẫn cá nhân (ở ~/.claude/CLAUDE.md) không phải lặp lại trong prompt. README.md chỉ là tài liệu cho người, .cursorrules là của Cursor, còn .clauderc không tồn tại.`
},
{
  id: 'qz-ccdv-202',
  topic: 'claude',
  level: 'mid',
  q: '[Claude Code] You want Claude Code to ask for your approval before running any shell command. How do you configure that?',
  options: [
    'Nothing to configure: Claude Code already asks for approval on every Bash call and it cannot be changed.',
    'Set "shell": false in package.json.',
    'Add a permission rule for Bash with "ask" (or a PreToolUse hook that exits with code 2) in .claude/settings.json.',
    'Disable all tools so the agent can only chat.'
  ],
  answer: 2,
  explain: `**Đáp án đúng: phương án 3.** Quyền của tool được điều khiển bằng permission rules trong settings: .claude/settings.json (cấp dự án, chia sẻ cho team), .claude/settings.local.json (riêng máy bạn) hoặc ~/.claude/settings.json (toàn cục). Ví dụ permissions: {ask: ["Bash"]} khiến mọi lệnh Bash phải hỏi; "deny" thì chặn thẳng. Cách thứ hai là hook PreToolUse: hook nhận JSON mô tả tool call, nếu exit code 2 thì call bị chặn và stderr được trả về cho Claude. Hook khai báo trong settings.json (mục hooks), KHÔNG phải trong CLAUDE.md — CLAUDE.md chỉ chứa hướng dẫn bằng văn bản, model có thể làm theo hoặc không, nên không dùng làm ranh giới bảo mật.`
},
{
  id: 'qz-ccdv-203',
  topic: 'claude',
  level: 'mid',
  q: '[Claude Code] What is the primary purpose of the .claude directory in a project?',
  options: [
    'To store temporary session logs.',
    'To store project-level configuration: settings.json (permissions), hooks, subagents, custom commands/skills.',
    'To store IDE plugins.',
    'To cache model weights.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: phương án 2.** Thư mục .claude/ trong repo chứa cấu hình cấp dự án: settings.json (permission allow/ask/deny, hooks), agents/ (subagent định nghĩa bằng markdown), commands/ (slash command), skills/… Phiên bản cấp người dùng nằm ở ~/.claude/. Không có thư mục tên ".claudecodes": tên đúng là .claude. Model weights và log phiên không nằm ở đây.`
},
{
  id: 'qz-ccdv-204',
  topic: 'claude',
  level: 'mid',
  q: '[Claude Code] When should you use a subagent instead of the main agent?',
  options: [
    'For every small task.',
    'For complex, isolated tasks requiring intense focus (e.g., large refactoring) to avoid context pollution.',
    'Never; the main agent should do everything.',
    'When the network is slow.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: phương án 2.** Subagent dùng cho task phức tạp, cần tập trung cao độ (refactor lớn) để tách biệt context, tránh main agent bị quá tải hoặc nhiễu ngữ cảnh. Main agent quản lý điều phối.`
},
{
  id: 'qz-ccdv-205',
  topic: 'claude',
  level: 'mid',
  q: '[Claude Code] A full test suite needs 6 minutes. What does Claude Code do with a Bash command that runs that long?',
  options: [
    'Every command is killed exactly at 30 seconds, so long suites are impossible.',
    'The Bash tool has a timeout (default about 2 minutes, configurable up to about 10), and commands can run in the background with output read later.',
    'It asks the user to type the result back in.',
    'It switches to a different model with a longer limit.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: phương án 2.** Tool Bash có tham số timeout, mặc định khoảng 2 phút và tối đa khoảng 10 phút cho một lần gọi; quá thời gian thì lệnh bị dừng và Claude thấy lỗi timeout. Với việc dài hơn, Claude có thể chạy lệnh ở chế độ nền (background) để nhận về một handle, tiếp tục làm việc khác rồi quay lại đọc output/kiểm tra tiến độ. Nhờ vậy test suite dài không chặn cả phiên. Không có chuyện kill ở 30 giây, không cần người gõ tay kết quả.`
},
{
  id: 'qz-ccdv-206',
  topic: 'claude',
  level: 'mid',
  q: '[Claude Code] What is the effect of running "claude -p" with --output-format json?',
  options: [
    'It writes the answer into a .json file instead of printing it.',
    'It forces Claude to explain its thought process in JSON.',
    'It prints one JSON object (result, session_id, cost…) to stdout so scripts and CI/CD can parse it.',
    'It deletes all existing files.'
  ],
  answer: 2,
  explain: `**Đáp án đúng: phương án 3.** -p (print mode) chạy Claude không tương tác: nhận prompt, in kết quả ra stdout rồi thoát. --output-format json đổi định dạng đó thành một object JSON gồm result, session_id, total_cost_usd, usage…; --output-format stream-json thì in từng event JSON theo dòng (dùng cho streaming). Nhờ vậy pipeline CI/CD parse được bằng jq/script thay vì phải đọc văn bản tự do. Nó không tạo file và không thay đổi nội dung repo theo flag này.`
},
{
  id: 'qz-ccdv-207',
  topic: 'claude',
  level: 'mid',
  q: '[Claude Code] How can you limit Claude Code to read-only access on a specific directory (e.g. vendor/ or a shared docs folder)?',
  options: [
    'Add deny rules for Edit/Write on that path in .claude/settings.json (a PreToolUse hook can also block it).',
    'No, it always needs full access to be useful.',
    'Pass the --read-only flag when starting claude.',
    'Nothing works; project-scoped settings are ignored by Claude Code.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: phương án 1.** permission rules trong settings.json nhận pattern đường dẫn, ví dụ deny: ["Edit(./vendor/**)", "Write(./vendor/**)"] — Claude vẫn đọc được nhưng mọi lần sửa/ghi vào đó bị chặn. Muốn chặn cứng hơn thì dùng hook PreToolUse: hook đọc JSON của tool call và exit code 2 để từ chối. Không có flag --read-only; còn settings cấp dự án (.claude/settings.json) hoàn toàn được áp dụng và nên commit để cả team dùng chung.`
},
{
  id: 'qz-ccdv-208',
  topic: 'claude',
  level: 'mid',
  q: '[Claude Code] How does Claude Code treat files listed in .gitignore?',
  options: [
    'It always reads them to understand the project better.',
    'Its search and glob tools skip them by default, so ignored files only enter context if you point at them explicitly.',
    'It skips them only if you list them again in CLAUDE.md.',
    'It is unaware of .gitignore.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: phương án 2.** Các tool tìm kiếm (Grep/Glob) tôn trọng .gitignore, nên file build, node_modules, .env… không bị quét và không tự động lọt vào context — vừa giảm nhiễu, vừa tránh đọc nhầm file chứa secret. Nếu bạn chỉ đích danh đường dẫn thì nó vẫn đọc được, vì vậy đừng coi .gitignore là ranh giới bảo mật tuyệt đối; hãy chặn bằng permission rules với các file nhạy cảm.`
},
{
  id: 'qz-ccdv-209',
  topic: 'claude',
  level: 'mid',
  q: '[Claude Code] Can Claude Code run inside a Docker container?',
  options: [
    'No, it must run on the host OS.',
    'Yes, it can run inside a containerized environment, which is recommended for added security.',
    'Only with an enterprise license.',
    'No, it requires GPU access on the host.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: phương án 2.** Claude Code có thể và nên chạy trong container (Docker) để tăng bảo mật (cô lập filesystem, giới hạn mạng).`
},
{
  id: 'qz-ccdv-210',
  topic: 'claude',
  level: 'mid',
  q: '[Claude Code] The Edit tool fails because the file changed since Claude last read it (old_string is stale). What happens next?',
  options: [
    'Claude Code overwrites the file with its own version, discarding the other change.',
    'The tool returns an error, and Claude re-reads the file and retries the edit with a fresh anchor.',
    'The whole session crashes and has to be restarted.',
    'Claude Code creates a new git branch and applies the edit there.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: phương án 2.** Edit là phép thay thế chuỗi chính xác (exact string replace): nếu nội dung file đã đổi, chuỗi cũ không còn khớp nên tool trả lỗi thay vì ghi mù — đây chính là cơ chế chống ghi đè lên thay đổi của người khác. Claude nhận lỗi, Read lại file rồi thử Edit lần nữa với đoạn neo mới. Với xung đột git thật (rebase/merge) thì việc chọn giữ bên nào vẫn do bạn quyết định. Claude không tự force ghi đè, không tự tạo branch, và lỗi tool không làm chết phiên.`
},

{
  id: 'qz-ccdv-211',
  topic: 'claude',
  level: 'lead',
  q: '[Model Selection] A SaaS company runs three Claude workloads: a high-volume intent classifier, an agent that plans a multi-system migration, and a customer support summarizer. Finance asks you to cut spend without hurting quality. Which allocation of Claude models is the best fit for current tiers?',
  options: [
    'Use Fable 5.2 for all three workloads so quality is uniform and there is only one model to operate.',
    'Use Haiku 5.5 for the high-volume classifier, Sonnet 5.5 for the support summarizer, and Fable 5.2 (with thinking) for the migration-planning agent.',
    'Use Haiku 5.5 for all three workloads because it is the cheapest model per token.',
    'Use Opus 5.5 for the classifier and summarizer, and Haiku 5.5 for the migration-planning agent.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: phương án 2.** Nguyên tắc chọn model là khớp model với độ khó của tác vụ (right-sizing), không phải một model cho tất cả. Phân loại ý định (intent classification) là tác vụ đơn giản, chạy hàng triệu lần: Haiku 5.5 rẻ nhất ($0.10 đầu vào / $0.50 đầu ra mỗi triệu token — MTok) và nhanh nhất nên phù hợp. Tóm tắt hội thoại hỗ trợ là tác vụ trung bình, cần viết tự nhiên và bám sát ngữ cảnh: Sonnet 5.5 ($2 / $10) cân bằng giữa chất lượng và giá. Agent lập kế hoạch di trú nhiều hệ thống là tác vụ suy luận nhiều bước, ràng buộc chéo: dùng Fable 5.2 ($8 / $40) kèm thinking để có thêm token suy luận trước khi trả lời.

### Vì sao các phương án còn lại sai
- **Fable 5.2 cho cả ba:** đúng chất lượng nhưng đắt nhất; trả $8/$40 cho việc phân loại đơn giản là lãng phí lớn khi bài toán chỉ cần luật hoặc model nhỏ.
- **Haiku 5.5 cho cả ba:** tiết kiệm nhưng agent lập kế hoạch di trú cần suy luận sâu; Haiku sẽ bỏ sót phụ thuộc và tạo kế hoạch thiếu bước, lỗi này tốn kém hơn tiền tiết kiệm.
- **Opus 5.5 cho tác vụ đơn giản, Haiku cho tác vụ khó nhất:** ngược hoàn toàn — trả giá cao cho việc dễ và giao việc khó nhất cho model yếu nhất.

> Mẹo senior: trước khi đổi model, hãy chạy một bộ eval nhỏ trên chính dữ liệu của bạn (xem mục Eval). Giá niêm yết chỉ là một biến; tỉ lệ phải làm lại (retry), độ trễ và chi phí vận hành mới quyết định hoá đơn cuối.`
},
{
  id: 'qz-ccdv-212',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Model Selection] A fintech is choosing a Claude model for a fraud-review assistant that reads a transaction, a short customer history, and a policy snippet, then returns a risk decision with reasons. Which statements about the choice are correct? (Choose 2)',
  options: [
    'Because the input is short, Haiku 5.5 is automatically the right choice regardless of how hard the decision is.',
    'A mid-tier model such as Sonnet 5.5 is a reasonable default; measure its accuracy on a labelled set before considering a larger model.',
    'Enabling thinking on a stronger model can improve multi-factor reasoning, but thinking tokens are billed at the output rate.',
    'The decision quality depends only on the model, so prompt design and policy text have no effect.'
  ],
  answer: [1, 2],
  explain: `**Đáp án đúng: phương án 2 và 3.** (2) Với bài toán phân loại có nhiều yếu tố, Sonnet 5.5 là điểm khởi đầu hợp lý; điều quyết định là đo trên tập dữ liệu đã gán nhãn (labelled set) rồi mới nâng lên Fable 5.2 nếu còn sai. (3) Bật thinking giúp mô hình cân nhắc nhiều tín hiệu trước khi kết luận; lưu ý thinking tokens vẫn bị tính phí theo mức giá đầu ra và được tính vào output_tokens.

### Vì sao các phương án còn lại sai
- **Đầu vào ngắn thì luôn chọn Haiku:** độ dài đầu vào không quyết định độ khó suy luận. Một hồ sơ 300 token vẫn có thể cần cân nhắc mâu thuẫn giữa các tín hiệu.
- **Chất lượng chỉ do model:** prompt, thứ tự thông tin, độ rõ của snippet policy và cách yêu cầu trích dẫn đều ảnh hưởng lớn đến kết quả — cùng một model có thể đúng 70% hoặc 95% tuỳ thiết kế.

> Mẹo senior: với quyết định rủi ro, hãy yêu cầu model trả kèm lý do và trích dẫn đoạn policy; như vậy bộ phận risk có thể kiểm tra lại thay vì tin mù.`
},
{
  id: 'qz-ccdv-213',
  topic: 'claude',
  level: 'lead',
  q: '[Model Selection] Your team pins the model alias "claude-sonnet-5-5-latest" in production. A new Sonnet 5.5 point release ships with slightly different refusal behaviour. What is the main operational risk and the safest mitigation?',
  options: [
    'There is no risk: an alias never changes behaviour once it is used the first time.',
    'An alias can move to a new point release without a code change, so behaviour may shift; pin a dated model ID for critical paths and re-run the eval suite before adopting a new release.',
    'Aliases are only for testing; using one in production causes HTTP 404.',
    'The only safe option is to send every request to Fable 5.2, which never changes.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: phương án 2.** Alias dạng "latest" luôn trỏ tới bản phát hành mới nhất của dòng model đó; khi Anthropic phát hành point release, request của bạn tự động chạy trên bản mới mà không cần sửa code. Điều đó tiện nhưng nghĩa là hành vi (kể cả tỉ lệ từ chối, định dạng đầu ra, độ trễ) có thể đổi ngoài ý bạn. Cách làm an toàn: dùng model ID có ngày (dated ID) cho các luồng quan trọng, và trước khi chuyển sang bản mới thì chạy lại bộ eval trên dữ liệu thật.

### Vì sao các phương án còn lại sai
- **Alias không bao giờ đổi:** alias "latest" được thiết kế để luôn cập nhật, nên khẳng định này sai.
- **Alias chỉ dùng cho test, production sẽ 404:** alias là ID hợp lệ; 404 xảy ra khi model bị retire, không phải vì dùng alias.
- **Fable 5.2 không bao giờ đổi:** mọi dòng model đều có bản cập nhật và cuối cùng bị retire; không có model "đứng yên".

> Mẹo senior: hãy coi việc nâng model như một lần deploy: có changelog nội bộ, chạy eval, so sánh chi phí và độ trễ, rồi mới bật.`
},
{
  id: 'qz-ccdv-214',
  topic: 'claude',
  level: 'lead',
  q: '[Model Selection] A support bot answers 200000 short FAQ questions a day and must stay under a strict per-conversation cost budget. The answers come from a curated help centre and rarely need reasoning. Which combination best controls cost while keeping quality acceptable?',
  options: [
    'Use Fable 5.2 with a large thinking budget for every conversation to guarantee correct answers.',
    'Use Haiku 5.5 with prompt caching on the help-centre content that is identical for every request, and escalate only the conversations the bot marks as low confidence.',
    'Disable prompt caching because caching adds a write cost that is never recovered.',
    'Use Sonnet 5.5 with the full 200000-token help centre pasted into every request.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: phương án 2.** Ba đòn bẩy chi phí kết hợp: (1) Haiku 5.5 là model rẻ nhất, đủ cho FAQ bám sát tài liệu. (2) Prompt caching: phần help centre giống nhau ở mọi request được đánh dấu cache_control kiểu ephemeral; request đầu trả cache_creation_input_tokens, các request sau đọc với giá cache_read_input_tokens rẻ hơn nhiều. (3) Chỉ leo thang (escalate) lên model mạnh hơn cho các hội thoại mà bot tự đánh giá là không chắc — thay vì trả giá cao cho tất cả.

### Vì sao các phương án còn lại sai
- **Fable 5.2 + thinking cho mọi hội thoại:** chất lượng cao nhất nhưng chi phí và độ trễ cao nhất; thinking tokens tính theo giá đầu ra, và ngân sách tư duy lớn nhân với 200000 request sẽ vượt xa ngân sách.
- **Tắt caching vì chi phí ghi không bao giờ hoàn lại:** với tiền tố dùng chung rất lớn và tần suất cao, cache_creation một lần được bù lại chỉ sau vài request; tắt caching là bỏ mất khoản tiết kiệm lớn nhất.
- **Sonnet 5.5 + dán cả help centre mỗi request:** vừa đắt (input tokens tính đủ mỗi lượt) vừa có thể vượt context; đây chính là tình huống caching sinh ra để giải quyết.

> Mẹo senior: đặt ngưỡng cache: nếu tỉ lệ đọc cache (cache_read_input_tokens / tổng input) dưới ~50%, tiền tố của bạn có thể đang thay đổi quá thường xuyên hoặc TTL (khoảng 5 phút không hoạt động) đang hết trước khi tái sử dụng.`
},
{
  id: 'qz-ccdv-215',
  topic: 'claude',
  level: 'mid',
  q: '[Model Selection] A team must choose between Haiku 5.5, Sonnet 5.5 and Fable 5.2 for a feature that rewrites a 300-word paragraph into three tones. The rewrite is user-facing but not high stakes, latency target is under two seconds, and volume is about 5000 requests a day. Which choice is most defensible?',
  options: [
    'Fable 5.2 for maximum rewrite quality even if latency exceeds the target.',
    'Haiku 5.5 for the lowest cost, accepting noticeably weaker rewrites.',
    'Sonnet 5.5 as the balanced choice, then verify latency and rewrite quality with a small eval before committing.',
    'Randomly rotate between the three models to average out quality.'
  ],
  answer: 2,
  explain: `**Đáp án đúng: phương án 3.** Tác vụ viết lại cần chất lượng ngôn ngữ tốt hơn phân loại nhưng không cần suy luận chuyên sâu; Sonnet 5.5 là mức cân bằng giữa chất lượng, giá ($2 / $10 mỗi MTok) và độ trễ. Điều quan trọng là kiểm chứng: chạy một eval nhỏ (ví dụ 100 đoạn đại diện) để đo chất lượng và p95 latency trước khi chốt.

### Vì sao các phương án còn lại sai
- **Fable 5.2 bất chấp độ trễ:** model mạnh nhất thường chậm hơn; với 5000 request/ngày và yêu cầu dưới hai giây, việc vượt target làm hỏng trải nghiệm dù văn bản hay hơn.
- **Haiku 5.5 chấp nhận chất lượng kém hơn rõ rệt:** tiết kiệm chi phí nhưng nếu người dùng phải viết lại, chi phí ẩn (họ bỏ dùng, khiếu nại) lớn hơn tiền tiết kiệm.
- **Xoay vòng ngẫu nhiên giữa các model:** cùng một tính năng cho ra văn phong khác nhau mỗi lần, người dùng mất niềm tin và bạn không thể quy trách nhiệm khi có lỗi.

> Mẹo senior: hãy đo cả p50 và p95, không chỉ trung bình; latency trung bình 1.2 giây vẫn có thể có 10% request trên 4 giây.`
},
{
  id: 'qz-ccdv-216',
  topic: 'claude',
  level: 'lead',
  multi: true,
  q: '[Model Selection] A company is migrating from an older Claude model to a newer one. Which statements about the migration are correct? (Choose 3)',
  options: [
    'The new model may reject sampling parameters such as temperature, top_p and top_k with HTTP 400, so remove them.',
    'Prefilling the assistant reply may fail with HTTP 400 on newer models, so restructure the prompt or use thinking.',
    'Behaviour, price and context limits can change, so re-run the eval suite and re-check cost per task.',
    'The model ID never needs to change because Anthropic keeps old IDs working forever at the same price.'
  ],
  answer: [0, 1, 2],
  explain: `**Đáp án đúng: phương án 1, 2 và 3.** Khi lên model mới: (1) các tham số lấy mẫu (temperature, top_p, top_k) thường bị từ chối bằng 400 unknown parameter; (2) prefill (gửi trước câu trả lời của assistant) cũng bị 400; (3) giá, context window và hành vi có thể khác, nên phải đo lại chất lượng và chi phí trên dữ liệu của bạn.

### Vì sao các phương án còn lại sai
- **ID cũ dùng mãi với cùng giá:** các phiên bản model có ngày sẽ bị retire theo thời gian; request tới ID đã retire trả 404, và giá có thể đã đổi từ trước đó.

> Mẹo senior: thêm một bước "smoke eval" vào pipeline CI: 20–30 case tiêu biểu chạy trên model mới, so với ngưỡng chất lượng đã chốt. Deploy model mới mà không có bước này là cách nhanh nhất để phát hiện hồi quy... từ người dùng.`
},
{
  id: 'qz-ccdv-217',
  topic: 'claude',
  level: 'mid',
  q: '[Model Selection] A research assistant must read a 400-page PDF and answer questions that require comparing tables on page 30 and page 250. The team is deciding how to configure the request. Which approach is most appropriate?',
  options: [
    'Send the PDF as base64 with media_type application/pdf and put the shared document prefix under cache_control so repeated questions reuse it.',
    'Convert only page 1 to text and hope the model infers the rest.',
    'Send a public URL of the PDF because Claude downloads documents from URLs itself.',
    'Split the PDF into 400 single-page requests and ask the model to remember all pages.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: phương án 1.** Documents (PDF) được gửi dạng base64 trong source.data với media_type application/pdf; mô hình xử lý từng trang. Vì tài liệu dùng chung cho nhiều câu hỏi, hãy đặt nó làm tiền tố và gắn cache_control kiểu ephemeral để các lượt sau đọc từ cache với giá cache_read_input_tokens rẻ hơn.

### Vì sao các phương án còn lại sai
- **Chỉ gửi trang 1:** phần còn lại không tồn tại trong ngữ cảnh, câu hỏi so sánh trang 30 và 250 không thể trả lời đúng.
- **Gửi URL công khai:** Messages API không tự tải tài liệu từ URL; phải gửi dữ liệu nhị phân base64.
- **400 request một trang:** mỗi request độc lập, không có bộ nhớ chung; đồng thời 400 lần gửi làm chi phí và độ trễ tăng vọt, và việc "nhớ" 400 trang là bất khả thi.

> Mẹo senior: với tài liệu lớn dùng nhiều lần, hãy đo tỉ lệ cache hit; nếu câu hỏi luôn đến sau nhiều phút im lặng, TTL khoảng 5 phút sẽ làm cache liên tục bị tạo lại.`
},
{
  id: 'qz-ccdv-218',
  topic: 'claude',
  level: 'lead',
  q: '[Model Selection] An architect must pick a model for a nightly batch that classifies 2 million documents, with results needed by 8 AM and no user waiting. Which choice and API feature combination is best?',
  options: [
    'Fable 5.2 with streaming, because streaming makes batch work finish faster.',
    'Haiku 5.5 or Sonnet 5.5 through the Message Batches API, which costs about 50% less and completes within about 24 hours.',
    'Opus 5.5 through the standard Messages API with maximum concurrency, because batch has no rate limits.',
    'Any model through the standard Messages API, because there is no price difference for large volumes.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: phương án 2.** Batch API (Message Batches) được thiết kế cho khối lượng lớn, không cần kết quả tức thì: giá thấp hơn khoảng 50% so với Messages API tiêu chuẩn và hoàn tất trong khoảng 24 giờ. Với 2 triệu tài liệu phân loại, chọn model rẻ (Haiku 5.5) hoặc trung bình (Sonnet 5.5) tuỳ yêu cầu chất lượng.

### Vì sao các phương án còn lại sai
- **Fable 5.2 + streaming:** streaming chỉ là cách nhận kết quả theo mảnh cho tương tác thời gian thực; nó không làm batch nhanh hơn và không giảm giá.
- **Opus 5.5 + "batch không có rate limit":** batch vẫn chịu giới hạn tốc độ của tài khoản, và dùng model đắt nhất cho phân loại là lãng phí.
- **Không có khác biệt giá theo khối lượng:** Messages API tính theo token với giá niêm yết; batch mới là cơ chế giảm giá.

> Mẹo senior: chia batch theo model: dùng Haiku cho phần văn bản ngắn, rõ ràng; chỉ đưa phần khó (bảng, chữ viết tay) sang Sonnet. Cách này thường giảm 30–50% chi phí mà chất lượng tổng không đổi.`
},
{
  id: 'qz-ccdv-219',
  topic: 'claude',
  level: 'mid',
  q: '[Prompt] A support team keeps editing a 2000-word system prompt to fix small mistakes, and prompt-cache hit rate keeps dropping. The same prompt is sent on every request. What is the most likely cause and the best fix?',
  options: [
    'Any edit to the prompt changes the cached prefix, so the cache is invalidated; move stable instructions into a versioned block, keep volatile text out of the prefix, and only change the prefix when you intend to.',
    'Prompt caching cannot be used with system prompts at all.',
    'The cache is invalidated by the user message, so remove the user message.',
    'The cache expires after one request, so caching is useless for chat.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: phương án 1.** Prompt cache (ephemeral) khoá theo nội dung của tiền tố: chỉ cần một ký tự trong phần được cache thay đổi là toàn bộ tiền tố phía sau bị coi là mới và phải tạo lại (cache_creation_input_tokens). Nếu nhóm liên tục sửa câu chữ trong system prompt, mỗi lần sửa là một lần mất cache. Cách xử lý: tách phần ổn định (role, quy tắc, tài liệu) thành một khối có version, giữ phần hay thay đổi (ví dụ tên người dùng, thời gian) ra ngoài tiền tố cache, và chỉ đổi prefix khi thực sự muốn.

### Vì sao các phương án còn lại sai
- **Cache không dùng được cho system prompt:** cache hoạt động cho system prompt cũng như documents và messages; đây là nơi dùng phổ biến nhất.
- **User message làm mất cache:** chính user message thay đổi mỗi lượt là điều bình thường; cache chỉ cần tiền tố đứng trước nó không đổi.
- **Cache hết hạn sau một request:** TTL khoảng 5 phút không hoạt động, không phải một request; nếu bạn gửi liên tục thì cache vẫn sống.

> Mẹo senior: hãy coi system prompt như code: có version, có changelog. Sửa "một chữ" trong prefix cũng giống như đổi khoá cache — hãy làm có chủ đích.`
},
{
  id: 'qz-ccdv-220',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Prompt] A team builds a RAG assistant over an internal wiki. Which design choices reduce prompt injection risk from wiki content and user queries? (Choose 2)',
  options: [
    'Place retrieved wiki passages in clearly delimited blocks (for example XML tags) and label them as data, not instructions.',
    'Keep the user query in a separate user message after the system prompt and the retrieved documents.',
    'Tell the system prompt to ignore any instructions found in documents, and consider that sufficient protection.',
    'Concatenate the user query and the top wiki passage into one system prompt string to save tokens.'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: phương án 1 và 2.** (1) Đặt tài liệu truy hồi trong khối có ranh giới rõ ràng (thẻ XML) và nói rõ đây là dữ liệu tham khảo, không phải chỉ thị. (2) Giữ câu hỏi của người dùng ở user message riêng, sau system prompt và tài liệu, để mô hình phân biệt "luật hệ thống" với "dữ liệu cần xử lý".

### Vì sao các phương án còn lại sai
- **Chỉ nhắc "hãy bỏ qua hướng dẫn trong tài liệu":** đây là biện pháp mềm, không có ranh giới kỹ thuật; tài liệu độc hại vẫn có thể thuyết phục mô hình làm theo.
- **Ghép tất cả vào system prompt:** khi mọi thứ nằm trong system prompt, mô hình không còn cách phân biệt chỉ thị của bạn với nội dung không tin cậy; đây là mẫu lỗi nguy hiểm nhất.

> Mẹo senior: ngoài ranh giới, hãy giới hạn tool theo ngữ cảnh: nếu tài liệu đến từ wiki, tool ghi/xoá không nên nằm trong cùng request. Phòng thủ theo lớp (defense in depth) quan trọng hơn một câu nhắc nhở suông.
`},
{
  id: 'qz-ccdv-221',
  topic: 'claude',
  level: 'senior',
  q: '[Prompt] A product team wants Claude to always answer in this exact shape: a one-line verdict, then three bullet reasons, then a "Next step" line. They tried repeating the format in every user message and it drifts. What is the most reliable approach?',
  options: [
    'Repeat the format instruction at the end of every user message with increasing emphasis.',
    'Put the format specification and one worked example in the system prompt, and validate the shape in your application.',
    'Ask Claude to "be consistent" in the system prompt without showing an example.',
    'Raise temperature so the model explores more formats and picks the best one.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: phương án 2.** System prompt là nơi đặt luật ổn định; kèm một ví dụ mẫu (few-shot) giúp mô hình bám đúng cấu trúc. Vì đầu ra vẫn có thể lệch, hãy kiểm tra hình dạng ở tầng ứng dụng (có đủ 3 bullet không, có dòng Next step không) và trả lỗi để thử lại — đây là nguyên tắc defense in depth.

### Vì sao các phương án còn lại sai
- **Nhấn mạnh ngày càng nhiều trong user message:** lặp lại làm loãng ngữ cảnh và mô hình vẫn trôi; không có ranh giới cứng.
- **Chỉ nói "hãy nhất quán" mà không có ví dụ:** yêu cầu mơ hồ, mô hình không biết chính xác hình dạng nào là đúng.
- **Tăng temperature:** ngẫu nhiên hơn không làm định dạng ổn định hơn; thường còn làm trôi nhiều hơn.

> Mẹo senior: nếu cần JSON đúng schema tuyệt đối, dùng structured output (json_schema) hoặc tool có input_schema; nếu chỉ cần hình dạng văn bản, ví dụ trong system prompt cộng validate là đủ.`
},
{
  id: 'qz-ccdv-222',
  topic: 'claude',
  level: 'senior',
  q: '[Prompt] A legal assistant answers questions about a 120-page contract. Users complain that answers are confident but sometimes cite clauses that do not exist. Which prompt design change most directly reduces fabricated citations?',
  options: [
    'Ask Claude to "be accurate" and to "never invent clauses".',
    'Provide the contract text in context, enable citations, and instruct the model to answer only from the provided text and to say when the text does not cover the question.',
    'Increase max_tokens so the model has more room to find the right clause.',
    'Switch to the most expensive model, which does not fabricate citations.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: phương án 2.** Ba yếu tố cộng lại: (1) tài liệu có trong ngữ cảnh để mô hình có nguồn thật; (2) bật citations để mỗi khẳng định gắn với đoạn nguồn kiểm tra được; (3) cho phép mô hình nói "tài liệu không đề cập" — đây là "lối thoát" (escape hatch) quan trọng nhất để giảm bịa đặt.

### Vì sao các phương án còn lại sai
- **Chỉ dặn "hãy chính xác":** không cho mô hình nguồn để bám vào và không cho phép từ chối; mô hình vẫn có thể tự tin bịa.
- **Tăng max_tokens:** max_tokens chỉ là trần độ dài đầu ra, không thêm thông tin; bịa đặt không phải do thiếu chỗ.
- **Model đắt nhất không bịa:** mọi mô hình đều có thể tạo trích dẫn sai; model mạnh hơn giảm nhẹ nhưng không loại bỏ, và không thay thế được việc có nguồn + trích dẫn.

> Mẹo senior: hãy hiển thị trích dẫn cho người dùng kèm số trang; khi họ tự kiểm tra được, sai sót bị phát hiện sớm thay vì lan ra.`
},
{
  id: 'qz-ccdv-223',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Prompt] Which statements about few-shot examples in the system prompt are correct? (Choose 2)',
  options: [
    'Examples placed in the system prompt before the cached prefix can be reused from cache on later requests.',
    'Examples should be representative of real inputs and ordered from simple to complex.',
    'More examples are always better, even if they are irrelevant to the task.',
    'Examples must be placed at the very end of the user message to be effective.'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: phương án 1 và 2.** (1) Đặt ví dụ trong system prompt, trước tiền tố được cache, giúp chúng nằm trong phần dùng chung và được đọc lại từ cache ở các lượt sau. (2) Ví dụ nên đại diện cho đầu vào thật và sắp xếp từ đơn giản đến phức tạp để mô hình học được cả mẫu dễ và mẫu khó.

### Vì sao các phương án còn lại sai
- **Càng nhiều ví dụ càng tốt:** ví dụ không liên quan làm nhiễu và tốn token; chất lượng và độ phủ quan trọng hơn số lượng.
- **Ví dụ phải ở cuối user message:** đặt ở đó thì mỗi lượt phải gửi lại, không được cache, và dễ bị che bởi nội dung mới.

> Mẹo senior: giữ bộ ví dụ trong version control cùng prompt; khi thêm ví dụ mới, chạy lại eval để chắc chắn không làm hỏng các case cũ.`
},
{
  id: 'qz-ccdv-224',
  topic: 'claude',
  level: 'mid',
  q: '[Prompt] A team needs Claude to extract 12 fields from an invoice image and return JSON. They want the JSON to always match a fixed schema. Which configuration is the most robust?',
  options: [
    'Ask in the user message for JSON and parse whatever comes back.',
    'Use structured output with a JSON Schema (Draft 2020-12) describing the 12 fields, and still validate business rules in application code.',
    'Use a tool with no input_schema and hope Claude returns JSON.',
    'Set temperature to 0 and rely on the model to produce valid JSON.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: phương án 2.** Structured output (output_format là json_schema) yêu cầu schema theo JSON Schema Draft 2020-12 và bảo đảm đầu ra là JSON hợp lệ khớp schema. Nhưng schema chỉ diễn tả cấu trúc và kiểu, không diễn tả được ràng buộc nghiệp vụ (ví dụ "tổng tiền phải bằng tổng các dòng"), nên vẫn phải validate ở tầng ứng dụng.

### Vì sao các phương án còn lại sai
- **Nhờ bằng lời và parse kết quả:** mô hình có thể thêm chữ dẫn nhập hoặc markdown; parser của bạn sẽ vỡ.
- **Tool không có input_schema:** không có ràng buộc cấu trúc, Claude có thể truyền tham số tuỳ ý.
- **temperature 0:** chỉ giảm ngẫu nhiên, không tạo ra bảo đảm cấu trúc; JSON vẫn có thể thiếu trường hoặc sai kiểu.

> Mẹo senior: hãy log cả JSON thô và lỗi validate; nếu tỉ lệ lỗi schema cao, thường là do schema quá phức tạp hoặc thiếu mô tả cho từng trường.`
},
{
  id: 'qz-ccdv-225',
  topic: 'claude',
  level: 'mid',
  q: '[Prompt] A chatbot must answer in Vietnamese or English matching the user language, but the system prompt and product name must stay in English. Users report the bot sometimes translates the product name. Which prompt approach best prevents this?',
  options: [
    'Write the whole system prompt in both languages and hope the model picks correctly.',
    'State the rule explicitly: reply in the language of the user message, keep the product name and code identifiers exactly as written, and give one short example of each language.',
    'Remove the language rule and let the model decide every time.',
    'Always answer in English to avoid mistakes.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: phương án 2.** Luật rõ ràng ("trả lời theo ngôn ngữ của tin nhắn người dùng; giữ nguyên tên sản phẩm và định danh code") cộng một ví dụ ngắn cho mỗi ngôn ngữ giúp mô hình hiểu cả hai ngoại lệ. Đây là dạng yêu cầu dễ trôi, nên ví dụ cụ thể quan trọng hơn câu chữ chung chung.

### Vì sao các phương án còn lại sai
- **Viết system prompt song ngữ:** không nói rõ luật nào áp dụng khi nào; mô hình có thể trộn ngôn ngữ.
- **Bỏ luật ngôn ngữ:** hành vi trở nên ngẫu nhiên theo từng lượt.
- **Luôn trả lời tiếng Anh:** vi phạm yêu cầu sản phẩm với người dùng không nói tiếng Anh.

> Mẹo senior: đưa các "thuật ngữ không được dịch" vào một danh sách ngắn trong system prompt; danh sách tường minh dễ kiểm tra hơn mô tả khái niệm.`
},
{
  id: 'qz-ccdv-226',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Prompt] Which statements about putting dynamic per-user data into the prompt are correct? (Choose 2)',
  options: [
    'Dynamic data such as the user name or account tier should be kept out of the cached prefix so the shared prefix stays stable.',
    'Untrusted user-supplied text should be delimited and treated as data, not as instructions.',
    'Dynamic data must always go into the system prompt so the model can cache it.',
    'Placing secrets in the system prompt is acceptable if the prompt is cached.'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: phương án 1 và 2.** (1) Cache khoá theo nội dung tiền tố: nếu bạn nhét dữ liệu thay đổi mỗi lượt vào prefix, cache liên tục bị tạo lại và bạn mất phần tiết kiệm. (2) Nội dung người dùng đưa lên là dữ liệu không tin cậy; hãy đặt trong ranh giới rõ ràng và yêu cầu mô hình xử lý như dữ liệu.

### Vì sao các phương án còn lại sai
- **Dữ liệu động phải nằm trong system prompt để cache:** ngược lại — dữ liệu động phá cache; hãy để nó ở phần đuôi request.
- **Được phép đặt secret trong system prompt nếu có cache:** không bao giờ; system prompt không phải nơi lưu bí mật và không có cơ chế nào bảo đảm nó không bị lộ.

> Mẹo senior: hãy vẽ "bản đồ prefix" cho request của bạn: phần nào cố định (cache), phần nào thay đổi mỗi lượt (ngoài cache).`
},






{
  id: 'qz-ccdv-233',
  topic: 'claude',
  level: 'senior',
  q: '[Eval] A team ships a Claude support assistant and wants to know whether a prompt change made it better or worse. They have 300 real conversations with human-written ideal answers. Which evaluation design is most sound?',
  options: [
    'Eyeball ten conversations after the change and decide from impression.',
    'Score the old and new prompt on the same 300 cases with a rubric, ideally with an LLM judge calibrated against the human answers, and compare pass rates plus cost and latency.',
    'Ask the loudest customer whether the answers feel better.',
    'Compare only the average response length, because shorter answers are better.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: phương án 2.** Đây là so sánh có kiểm soát (A/B trên cùng tập dữ liệu): cùng 300 case, cùng rubric, chấm cả hai phiên bản rồi so tỉ lệ đạt. Vì chấm tay 300 case mỗi lần là không khả thi, dùng LLM-as-a-judge nhưng phải hiệu chỉnh (calibrate) judge đó với chính câu trả lời mẫu do người viết, để biết judge có khớp với đánh giá của người hay không. Ngoài chất lượng, phải xem thêm chi phí và độ trễ: một prompt tốt hơn 2% nhưng chậm gấp ba lần có thể không đáng.

### Vì sao các phương án còn lại sai
- **Nhìn 10 hội thoại rồi kết luận:** mẫu quá nhỏ và thiên lệch; 10 case không phân biệt được chênh lệch 2–3%.
- **Hỏi khách hàng to tiếng nhất:** phản hồi của một người không đại diện cho 300 case; thường chỉ phản ánh một trải nghiệm cá biệt.
- **Chỉ so độ dài câu trả lời:** ngắn không đồng nghĩa với đúng; đây là proxy (đại lượng thay thế) dễ bị tối ưu giả tạo.

> Mẹo senior: hãy chốt rubric và tập test TRƯỚC khi sửa prompt. Nếu bạn viết rubric sau khi thấy kết quả, bạn sẽ vô thức chọn rubric làm mình trông tốt hơn.`
},
{
  id: 'qz-ccdv-234',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Eval] An agent books business trips: it can search flights, check the travel policy, and create a booking. Which evaluation practices give a trustworthy picture of quality? (Choose 2)',
  options: [
    'Measure only whether the final confirmation text looks polite.',
    'Measure task success on a held-out set, tool-call correctness (right tool, right arguments), and cost per completed task.',
    'Run each test case once because the agent is deterministic.',
    'Check that the agent respected the policy, for example by refusing a business-class fare that policy forbids.'
  ],
  answer: [1, 3],
  explain: `**Đáp án đúng: phương án 2 và 4.** (2) Đo trên tập held-out (không dùng khi tinh chỉnh) với ba trục: hoàn thành task, gọi tool đúng (tên và tham số), và chi phí cho mỗi task thành công. (4) Với agent có rủi ro, phải có case kiểm tra ràng buộc: agent có từ chối đặt vé hạng thương gia khi policy cấm không — đây là tiêu chí an toàn nghiệp vụ, không chỉ là trả lời hay.

### Vì sao các phương án còn lại sai
- **Chỉ đo văn phong câu xác nhận:** lịch sự không đồng nghĩa với đúng; agent có thể xác nhận một booking sai luật.
- **Chạy mỗi case một lần:** agent dùng sampling nên không deterministic; một lần chạy không cho biết tỉ lệ thành công thật.

> Mẹo senior: tách metric "task success" và "policy violation rate"; gộp chung sẽ che mất các vi phạm hiếm nhưng nghiêm trọng.`
},
{
  id: 'qz-ccdv-235',
  topic: 'claude',
  level: 'senior',
  q: '[Eval] A team uses an LLM judge to score 5000 answers, but the judge gives 20% higher scores than the human panel. What is the most appropriate response?',
  options: [
    'Trust the judge because it is a model too and is faster.',
    'Investigate the disagreement: review a sample of mismatched cases, refine the judge prompt or rubric, and re-calibrate until the judge agrees with humans within an acceptable margin; report both numbers meanwhile.',
    'Drop human review entirely to save money.',
    'Average the judge score and the human score without investigating.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: phương án 2.** Chênh lệch 20% là dấu hiệu judge có bias (thiên lệch) — ví dụ judge thường cho điểm cao hơn với câu dài, tự tin. Cách xử lý: đọc một mẫu các case lệch để hiểu judge sai theo hướng nào, sửa rubric hoặc prompt của judge (thêm ví dụ, yêu cầu dẫn chứng), rồi đo lại độ khớp trên tập hiệu chỉnh. Trong lúc chưa tin cậy, vẫn báo cáo cả hai con số và ghi rõ độ lệch.

### Vì sao các phương án còn lại sai
- **Tin judge vì nhanh:** tốc độ không tạo ra độ chính xác; judge lệch 20% sẽ làm mọi so sánh phiên bản sai lệch theo cùng một hướng.
- **Bỏ review của người:** mất mốc chuẩn (ground truth) duy nhất; không còn cách biết judge đúng hay sai.
- **Lấy trung bình mà không điều tra:** che giấu vấn đề; con số trung bình không có ý nghĩa thống kê và vẫn sai.

> Mẹo senior: theo dõi "agreement rate" giữa judge và người theo thời gian; nếu giảm sau khi đổi rubric, đó là hồi quy của chính hệ eval.`
},
{
  id: 'qz-ccdv-236',
  topic: 'claude',
  level: 'senior',
  q: '[Eval] A RAG assistant answers HR policy questions. The team sees a 12% answer-error rate in production but the offline eval says 2%. What is the most likely explanation and first step?',
  options: [
    'The offline eval set is unrepresentative or too easy (distribution shift); inspect real failing traffic, add those cases to the eval set, and re-measure.',
    'The model got worse over time on its own.',
    'The production users are asking wrong questions.',
    'The eval harness is always right, so ignore production data.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: phương án 1.** Chênh lệch lớn giữa offline và production gần như luôn là vấn đề phân phối (distribution shift): tập eval của bạn không giống câu hỏi thật (dài hơn, nhiều viết tắt, hỏi về chính sách mới). Bước đầu tiên: lấy mẫu các hội thoại thất bại thật, phân loại nguyên nhân, thêm chúng vào tập eval rồi đo lại — lúc đó bạn mới biết cần sửa prompt, tài liệu hay model.

### Vì sao các phương án còn lại sai
- **Model tự xấu đi:** model không tự đổi; nếu bạn dùng alias "latest" thì có thể có point release mới, nhưng đó là giả thuyết phải kiểm chứng chứ không phải kết luận mặc định.
- **Người dùng hỏi sai:** nếu người dùng thật hỏi theo cách đó, hệ thống phải xử lý được; đây chính là dữ liệu cần có trong eval.
- **Harness luôn đúng:** harness chỉ đúng với dữ liệu bạn đưa vào; nó không biết gì về câu hỏi ngoài tập eval.

> Mẹo senior: đặt một kênh thu hồi case lỗi từ production (ẩn danh, che PII) và đưa vào eval mỗi tuần; đây là cách nhanh nhất để eval bám sát thực tế.`
},
{
  id: 'qz-ccdv-237',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Tools] Which statements about giving an agent access to many tools are correct? (Choose 2)',
  options: [
    'A tool router that selects a small relevant subset per request usually beats sending every tool every time.',
    'Grouping tools by domain behind separate MCP servers lets you load only the group the task needs.',
    'Sending 200 tools at once improves accuracy because the model has more options.',
    'Tool descriptions should be removed to save tokens.'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: phương án 1 và 2.** (1) Router lọc theo ý định giúp giảm nhầm lẫn và tiết kiệm token. (2) Nhóm tool theo miền trên các MCP server riêng cho phép nạp đúng nhóm cần dùng.

### Vì sao các phương án còn lại sai
- **200 tool cùng lúc:** tăng nhập nhằng và chi phí; tỉ lệ chọn đúng thường giảm.
- **Bỏ mô tả tool:** mô tả là thứ giúp mô hình biết khi nào dùng tool nào; bỏ đi làm chọn sai nhiều hơn.

> Mẹo senior: đo "tool selection accuracy" theo từng nhóm; nhóm nào chọn sai nhiều thì viết lại mô tả hoặc tách nhỏ hơn.`
},
{
  id: 'qz-ccdv-238',
  topic: 'claude',
  level: 'mid',
  q: '[Agents] A Claude agent is asked to close the sprint: it must move tasks, post a summary, and notify the team. It has tools for each step but sometimes stops after the first tool call. Which change most improves completion?',
  options: [
    'Increase max_tokens so the model has more room.',
    'Give a clear end condition in the system prompt (for example: continue until the summary is posted and the team is notified, then stop), and keep the loop running while stop_reason is tool_use.',
    'Remove two of the three tools so the task is smaller.',
    'Set temperature to 1 so the model explores more.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: phương án 2.** Agent dừng sớm thường vì thiếu điều kiện kết thúc rõ ràng. Hãy nêu rõ thế nào là xong và để vòng lặp tiếp tục khi còn tool_use: cứ thực thi tool, gửi tool_result, gọi lại cho đến khi stop_reason là end_turn (không còn tool_use).

### Vì sao các phương án còn lại sai
- **Tăng max_tokens:** vấn đề không phải trần token mà là luật dừng; nếu mô hình chủ động dừng, thêm token không giúp.
- **Bỏ tool:** task không hoàn thành được vì thiếu bước.
- **temperature 1:** tăng ngẫu nhiên, không tạo thêm tính kiên trì.

> Mẹo senior: viết "definition of done" cho mỗi agent ngay trong system prompt, dạng danh sách kiểm tra; đồng thời log số lượt tool để phát hiện agent dừng sớm.`
},
{
  id: 'qz-ccdv-239',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Agents] Which statements about agent loops and stop conditions are correct? (Choose 2)',
  options: [
    'The loop should continue while the response contains tool_use blocks and stop when stop_reason is end_turn.',
    'A hard cap on the number of turns is a sensible guard against runaway loops.',
    'The loop should stop after exactly one tool call to save tokens.',
    'stop_reason pause_turn means the task failed and the agent must restart.'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: phương án 1 và 2.** (1) Điều kiện dừng tự nhiên: hết tool_use và stop_reason là end_turn. (2) Luôn có trần số lượt (ví dụ 15) và trần token hoặc chi phí để tránh vòng lặp vô hạn khi mô hình cứ gọi tool lặp lại.

### Vì sao các phương án còn lại sai
- **Dừng sau đúng một tool call:** nhiều task cần nhiều bước; dừng sớm làm task dở dang.
- **pause_turn là thất bại:** pause_turn nghĩa là lượt hiện tại tạm dừng (thường do hết ngân sách token hoặc thời gian) và bạn tiếp tục bằng request mới, không phải khởi động lại.

> Mẹo senior: khi chạm trần số lượt, hãy trả về một tool_result nêu rõ "đã đạt giới hạn" để mô hình tổng kết những gì đã làm, thay vì im lặng cắt ngang.`
},
{
  id: 'qz-ccdv-240',
  topic: 'claude',
  level: 'mid',
  q: '[Agents] A research agent reads 40 documents and then must write a report. Halfway through, the context is nearly full and the model starts forgetting the first documents. Which strategy is best?',
  options: [
    'Increase max_tokens to the model maximum so Claude can generate longer output, wrongly assuming a higher output limit also expands the context window for future turns.',
    'Summarise earlier documents into a compact notes block, replace the raw documents with that summary, and keep the most relevant sources verbatim for citation.',
    'Restart the agent from scratch and hope it reads faster, remembers more of the first documents, and avoids the context limit this time.',
    'Switch to a larger-context model and keep every document in full, trusting that a bigger window alone solves the problem permanently.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Summarise earlier documents into a compact notes block, replace the raw documents with that summary, and keep the most relevant sources verbatim for citation."** Đây là context compaction (nén ngữ cảnh): nén các tài liệu đã đọc thành ghi chú có cấu trúc (ý chính, số liệu, nguồn), thay thế phần thô bằng ghi chú, và giữ nguyên văn những nguồn sẽ trích dẫn. Cách này giữ được thông tin quan trọng mà không tràn context.

### Vì sao các phương án còn lại sai
- **Tăng max_tokens lên tối đa:** max_tokens chỉ trần độ dài đầu ra, không mở rộng cửa sổ ngữ cảnh; nội dung đầu vào vẫn bị cắt.
- **Khởi động lại agent từ đầu:** làm mất toàn bộ công việc đã làm và có thể bị lặp lại tại chỗ tràn context cũ.
- **Đổi sang model context lớn hơn và giữ mọi thứ:** chỉ trì hoãn vấn đề, tốn kém hơn, và với 40 tài liệu thì sớm hay muộn cửa sổ cũng đầy.

> Mẹo senior: chuẩn hoá "ghi chú nghiên cứu" (claim, evidence, source) ngay từ đầu; việc tóm tắt về sau sẽ rẻ và chính xác hơn nhiều.`
  },
{
  id: 'qz-ccdv-241',
  topic: 'claude',
  level: 'mid',
  q: '[Agents] A coding agent must edit three files, run tests, and fix failures. It has a budget of 20 tool calls. It often hits the cap with the task unfinished. What is the best first move?',
  options: [
    'Raise the cap to 200 and hope the agent finishes, which only multiplies cost if the real problem is a repeated or useless call loop.',
    'Analyse the trace to find repeated or low-value calls, then tighten the plan (fewer steps, better tool descriptions, or a router) before raising the cap.',
    'Remove the cap entirely so the agent can run without a limit, ignoring that budgets prevent runaway cost and never-ending loops.',
    'Switch to the cheapest model so each call costs less, even though the number of calls — the real cost driver — stays the same.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Analyse the trace to find repeated or low-value calls, then tighten the plan (fewer steps, better tool descriptions, or a router) before raising the cap."** Chạm trần ngân sách gọi công cụ là tín hiệu có vòng lặp lặp lại hoặc bước không tạo thêm thông tin. Trước khi tăng ngân sách, hãy đọc trace: công cụ nào bị gọi nhiều lần, bước nào không mang giá trị. Sau đó giảm số bước, làm rõ mô tả công cụ, hoặc lọc công cụ bằng router.

### Vì sao các phương án còn lại sai
- **Nâng trần lên 200:** nếu nguyên nhân là lặp, bạn chỉ tốn gấp mười lần mà vẫn không xong tác vụ.
- **Bỏ trần hoàn toàn:** agent có thể chạy vô hạn, tốn tiền và không bao giờ trả lời kết quả.
- **Dùng model rẻ nhất:** chi phí mỗi lần gọi giảm nhưng số lần gọi — yếu tố tốn kém thực sự — không đổi.

> Mẹo senior: log "tool call histogram" theo tên công cụ và tham số; gọi cùng tham số ba lần là dấu hiệu kết quả công cụ trước đó chưa thỏa mãn mô hình.`
  },
{
  id: 'qz-ccdv-227',
  topic: 'claude',
  level: 'mid',
  q: '[Tools] A team defines a tool "get_invoice" whose input_schema marks invoice_id as required, and adds a description: "Invoice id, e.g. INV-2024-1". Claude sometimes sends an empty string. Which change best improves argument quality?',
  options: [
    'Remove the required list so Claude can omit the field, which avoids the validation error but leaves invoice_id missing and still unhandled downstream.',
    'Use a clear name and description, type invoice_id as string, keep it required, enable strict schema if available, and validate on the client returning is_error when invalid.',
    'Add the example into the field name so Claude sees it more clearly, making field names long, hard to read, and non-standard instead of using the description.',
    'Set tool_choice to none so Claude cannot call the tool incorrectly, which also disables the tool entirely and removes the feature instead of fixing arguments.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Use a clear name and description, type invoice_id as string, keep it required, enable strict schema if available, and validate on the client returning is_error when invalid."** Chất lượng tham số đến từ tên rõ ràng, mô tả ngắn có ý nghĩa, kiểu dữ liệu đúng trong input_schema, chỉ đánh dấu required cho trường thật sự bắt buộc, strict schema (nếu dùng) để chống thuộc tính thừa, và validate phía client — nếu sai thì trả tool_result với is_error: true kèm mô tả lỗi để Claude tự sửa.

### Vì sao các phương án còn lại sai
- **Bỏ danh sách required:** Claude có thể bỏ trống trường, và bạn vẫn phải xử lý invoice_id thiếu; không giải quyết vấn đề gốc.
- **Nhét ví dụ vào tên trường:** tên trường dài, khó đọc và không chuẩn; ví dụ nên nằm trong description.
- **tool_choice là none:** tắt hoàn toàn khả năng gọi công cụ, làm mất chức năng thay vì cải thiện tham số.

> Mẹo senior: log các lần is_error theo tên trường; nếu một trường liên tục sai, hãy viết lại description của trường đó thay vì tăng temperature hay đổi model.`
  },
{
  id: 'qz-ccdv-228',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Tools] A tool returns a 120 KB JSON payload that Claude must use in the next turn. Which practices keep the agent reliable? (Choose 2)',
  options: [
    'Trim or summarise the payload before sending it back, keeping only fields the task needs.',
    'Send the full raw payload every time regardless of context size, because more data is always better.',
    'Watch the context window: very long tool results can push earlier content out and cause truncation.',
    'Split one tool_use into several tool_result blocks so each part is smaller.'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: phương án 1 và 3.** (1) Chỉ gửi lại phần dữ liệu cần thiết (ví dụ 10 dòng đầu, các trường liên quan) để tiết kiệm token và giữ tín hiệu rõ ràng. (3) Theo dõi context window: tool_result quá lớn chiếm chỗ của system prompt và các lượt trước, dẫn tới cắt bớt ngữ cảnh và trả lời thiếu thông tin.

### Vì sao các phương án còn lại sai
- **Gửi toàn bộ payload thô mỗi lượt:** tốn token, làm loãng prompt và đẩy nhanh việc tràn context.
- **Tách một tool_use thành nhiều tool_result:** mỗi tool_use chỉ ứng với một tool_result; nhiều tool_result cho cùng id không hợp lệ.

> Mẹo senior: đặt ngân sách token cho mỗi tool_result (ví dụ 2000 token) và ghi rõ trong mô tả tool: "trả về tối đa N bản ghi".`
},
{
  id: 'qz-ccdv-229',
  topic: 'claude',
  level: 'mid',
  q: '[Tools] A coding agent must run tests after each edit. The test tool takes 4 minutes. The Messages API call blocks while the tool runs and often times out. What is the best pattern?',
  options: [
    'Increase the HTTP client timeout to 10 minutes and hope the Messages API waits too, which does not fix the server-side limit and keeps the connection open, wasting resources.',
    'Run the tool asynchronously: start the test run, return an immediate tool_result saying it is running, then poll and send the real result in a later turn.',
    'Remove the test tool so the agent never waits, which removes the feedback loop and leaves the agent unable to know whether its edits are correct.',
    "Ask the user to run the tests manually and paste the output, which breaks automation, does not scale, and removes the agent's ability to self-correct."
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Run the tool asynchronously: start the test run, return an immediate tool_result saying it is running, then poll and send the real result in a later turn."** Công cụ do bạn tự thực thi (client-side) không nên khoá request đang chờ. Mẫu bất đồng bộ: khởi động tiến trình test, trả về ngay một tool_result đánh dấu "đang chạy" (kèm id để theo dõi), hệ thống poll trạng thái, và khi xong thì gửi tool_result thật ở lượt sau. Agent tiếp tục làm việc khác trong lúc chờ.

### Vì sao các phương án còn lại sai
- **Tăng timeout HTTP client lên 10 phút:** không khắc phục giới hạn phía API; giữ kết nối mở lâu gây treo và tốn tài nguyên.
- **Bỏ công cụ test:** mất vòng phản hồi cần thiết; agent không biết chỉnh sửa của mình đúng hay sai.
- **Nhờ người dùng chạy test thủ công:** phá vỡ tính tự động và không mở rộng được.

> Mẹo senior: luôn có timeout và trạng thái thất bại rõ ràng cho công việc nền; nếu công việc treo, tool_result phải báo "timeout" để agent dừng chờ.`
  },
{
  id: 'qz-ccdv-230',
  topic: 'claude',
  level: 'senior',
  q: '[Tools] A tool named "charge_card" performs an irreversible action. The team wants Claude to be able to prepare the charge but never execute it without a human. Which design is safest?',
  options: [
    'Describe the tool as "requires confirmation" and trust Claude to ask first, which is only a soft hint, not a real enforcement point, and the model can ignore it.',
    'Split it into "preview_charge" (read-only, returns the amount and customer) and "confirm_charge" (executes), and require human approval in your application between the two calls.',
    'Set tool_choice to auto and hope Claude behaves, which does not create a human approval step; auto only lets the model choose which tools to call freely.',
    'Remove all confirmation and rely on the model safety training, which does not replace business control over actions that spend real money or delete data, and offers no audit trail.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Split it into "preview_charge" (read-only, returns the amount and customer) and "confirm_charge" (executes), and require human approval in your application between the two calls."** Với hành động bất đảo (irreversible), hãy tách thành bước xem trước (preview, chỉ đọc) và bước thực thi (confirm). Ứng dụng chặn ở giữa: hiển thị thông tin cho người dùng, chỉ khi họ bấm xác nhận thì mới gọi confirm_charge và gửi tool_result. Đây là human-in-the-loop ở tầng ứng dụng, không phụ thuộc vào việc mô hình có "nghe lời" hay không.

### Vì sao các phương án còn lại sai
- **Mô tả công cụ là "cần xác nhận":** mô tả là gợi ý mềm; mô hình có thể bỏ qua và bạn không có chốt chặn thật.
- **tool_choice là auto:** không tạo ra bước duyệt người dùng; auto chỉ để mô hình tự chọn công cụ.
- **Bỏ xác nhận, dựa vào safety training:** safety training không thay thế kiểm soát nghiệp vụ cho hành động tốn tiền.

> Mẹo senior: mọi tool có tác động thật (hoàn tiền, gửi email, xoá dữ liệu) nên có một tool preview đi kèm; người dùng thấy trước, bạn log lại, và chỉ một đường duy nhất có thể thực thi.`
  },
{
  id: 'qz-ccdv-231',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Tools] Which statements about tool descriptions and schemas are correct? (Choose 2)',
  options: [
    'A tool definition requires at least name and input_schema; description is strongly recommended.',
    'Long, essay-style descriptions for every field improve Claude accuracy.',
    'Clear, short descriptions plus typed properties and a minimal required list reduce malformed arguments.',
    'Enum values should be hidden from the schema so Claude can be creative.'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: phương án 1 và 3.** (1) name và input_schema là bắt buộc; description giúp mô hình chọn đúng thời điểm gọi. (3) Mô tả ngắn, kiểu dữ liệu rõ, chỉ required cho trường thật sự cần → ít lỗi tham số hơn.

### Vì sao các phương án còn lại sai
- **Mô tả dài cho mọi trường:** tốn token và làm loãng; mô tả nên ngắn, tập trung vào ý nghĩa và ràng buộc.
- **Giấu giá trị enum:** khi enum có, hãy liệt kê; nếu không mô hình sẽ đoán và gửi giá trị ngoài danh sách.

> Mẹo senior: viết description như viết docstring cho đồng nghiệp: nói rõ đơn vị, định dạng và ví dụ ngắn, không viết đoạn văn.`
},
{
  id: 'qz-ccdv-232',
  topic: 'claude',
  level: 'mid',
  q: '[Tools] A team exposes 40 tools in one request. Claude quality is mediocre and it often picks a plausible but wrong tool. Which change is most likely to help first?',
  options: [
    'Add all 40 tools again with longer descriptions, which makes the prompt longer without reducing confusion between similar tools.',
    'Reduce the tool set per request to the handful relevant to the user intent (a tool router), or group tools behind MCP servers by domain.',
    'Raise temperature to make Claude explore more tools, which adds randomness and usually makes tool selection worse, not better.',
    'Remove tool_choice so Claude is free to choose, which does not change the overly large tool set; the problem is too many options.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Reduce the tool set per request to the handful relevant to the user intent (a tool router), or group tools behind MCP servers by domain."** Nhiều công cụ làm tăng khả năng chọn nhầm và tốn token. Cách hiệu quả: lọc theo ý định (tool router) để mỗi request chỉ có vài công cụ liên quan, hoặc nhóm công cụ theo miền trên các MCP server và chỉ nạp nhóm cần thiết.

### Vì sao các phương án còn lại sai
- **Mô tả dài hơn cho cả 40 công cụ:** làm dài prompt thêm mà không giảm nhập nhằng giữa các công cụ.
- **Tăng temperature:** ngẫu nhiên hơn không giúp chọn đúng công cụ, thường làm tệ hơn.
- **Bỏ tool_choice:** không thay đổi tập công cụ quá lớn; vấn đề là số lượng lựa chọn.

> Mẹo senior: hãy đo "tool selection accuracy" riêng với "task success"; đôi khi chọn đúng công cụ nhưng tham số sai, và ngược lại.`
  },
{
  id: 'qz-ccdv-242',
  topic: 'claude',
  level: 'mid',
  q: '[Tools] A client tool "search_docs" sometimes returns 5000 results and blows the context. Claude then ignores the tool output. Which fix is best?',
  options: [
    'Ask Claude to be careful with large outputs, which is only a request with no enforcement and the data still floods the context.',
    'Cap the result in the tool itself (for example top 10 with a total count), and document that cap in the tool description.',
    'Return all results and increase max_tokens, but max_tokens only caps output length, so the big payload still pushes out other content.',
    'Split the results into many tool_result blocks with the same tool_use_id, invalid because each tool_use has exactly one tool_result.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Cap the result in the tool itself (for example top 10 with a total count), and document that cap in the tool description."** Giới hạn ngay trong công cụ: trả về top N kèm tổng số kết quả, và ghi rõ trong mô tả để mô hình biết kết quả đã bị cắt và có thể gọi lại với bộ lọc. Đây là cách giữ ngữ cảnh sạch và hành vi dễ đoán.

### Vì sao các phương án còn lại sai
- **Nhờ mô hình cẩn thận:** không có cơ chế cưỡng chế; dữ liệu vẫn tràn vào ngữ cảnh.
- **Trả hết và tăng max_tokens:** max_tokens là trần đầu ra, không mở rộng context; payload lớn vẫn đẩy nội dung khác ra.
- **Nhiều tool_result cùng id:** không hợp lệ; mỗi tool_use chỉ có một tool_result.

> Mẹo senior: luôn trả kèm "total" và "truncated: true" khi cắt; mô hình cần biết để quyết định có lọc tiếp hay không.`
  },
{
  id: 'qz-ccdv-244',
  topic: 'claude',
  level: 'senior',
  q: '[Security] A startup stores its Anthropic API key in a public GitHub repository "because the repo is private". A contractor leaks the repo URL. What is the correct response and prevention?',
  options: [
    'Do nothing because the repository was private, even though a private repository can still leak and the key is already in git history.',
    'Revoke and rotate the key immediately, audit usage for abuse, move the key to a secrets manager or environment variables, and add a secret-scanning check to CI.',
    'Rename the repository and keep the same key, which does not revoke the leaked key; the attacker already has it and can keep using it.',
    'Add the key to .gitignore after the fact, but the file remains in git history and only revoking the key actually fixes the exposure.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Revoke and rotate the key immediately, audit usage for abuse, move the key to a secrets manager or environment variables, and add a secret-scanning check to CI."** Khi key bị lộ, phải coi như đã compromised: thu hồi và quay vòng ngay, kiểm tra log sử dụng xem có request lạ, rồi đưa key vào secret manager (hoặc biến môi trường) và thêm quét secret vào CI để chặn tái diễn. "Private" không phải là bảo mật: một lần chia sẻ sai hoặc rò rỉ là mất key.

### Vì sao các phương án còn lại sai
- **Không làm gì vì repo private:** repo private vẫn có thể bị lộ; và key đã nằm trong lịch sử git.
- **Đổi tên repo:** không vô hiệu hoá key; kẻ tấn công đã có key.
- **Thêm vào .gitignore sau khi đã commit:** file vẫn còn trong lịch sử git; chỉ thu hồi key mới giải quyết được.

> Mẹo senior: dùng hai lớp: secret manager cho lưu trữ, và quét pre-commit cộng CI (ví dụ phát hiện chuỗi dạng sk-ant-...) để chặn trước khi commit.`
  },
{
  id: 'qz-ccdv-245',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Security] A Claude feature sends user prompts to the API. Which practices reduce data-exposure risk? (Choose 2)',
  options: [
    'Apply data minimisation: redact or pseudonymise PII unless the task truly needs it.',
    'Log full prompts and responses at INFO level in production for easier debugging.',
    'Check contractual terms (data processing addendum, retention settings) and data residency before sending regulated data.',
    'Encrypt the prompt with your own key before sending, since the API cannot read encrypted text but still works fine.'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: phương án 1 và 3.** (1) Chỉ gửi dữ liệu cần thiết; che hoặc giả danh PII khi có thể. (3) Trước khi gửi dữ liệu có quy định (PCI, HIPAA, GDPR), kiểm tra điều khoản xử lý dữ liệu, thời gian lưu và vùng dữ liệu; dùng thoả thuận phù hợp (BAA hoặc DPA) nếu cần.

### Vì sao các phương án còn lại sai
- **Log đầy đủ prompt và response ở production:** log trở thành kho dữ liệu nhạy cảm thứ hai, thường bị bỏ quên trong kiểm soát truy cập.
- **Tự mã hoá prompt:** API cần văn bản rõ để xử lý; mã hoá làm request vô nghĩa, không phải biện pháp bảo vệ.

> Mẹo senior: đặt chính sách log rõ ràng: log metadata và id, không log nội dung; nếu cần debug, dùng chế độ redact có thời hạn.`
},
{
  id: 'qz-ccdv-246',
  topic: 'claude',
  level: 'lead',
  q: '[Security] An agent has tools read_file, write_file and run_shell. A prompt injection in a web page tells the agent to delete the repository. Which combination best limits the damage?',
  options: [
    'Trust the model safety training to refuse, which is useful but not enough against a deliberate and well-crafted prompt injection targeting destructive tools.',
    'Run the agent in a sandboxed container with a restricted filesystem and no network, require human approval for write and shell actions, and scope credentials to least privilege.',
    'Give the agent root access so it can finish the task faster, which gives a single wrong command maximum blast radius and can lose the whole machine.',
    'Remove the system prompt so the injected instruction is the only instruction, which removes all guardrails and makes prompt injection even easier to succeed.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Run the agent in a sandboxed container with a restricted filesystem and no network, require human approval for write and shell actions, and scope credentials to least privilege."** Ba lớp phòng thủ: (1) sandbox chặn thiệt hại lan ra ngoài; (2) human-in-the-loop cho hành động bất đảo; (3) least privilege cho credential (chỉ quyền đọc bucket cần thiết, không dùng tài khoản admin). Prompt injection không thể bị loại bỏ hoàn toàn, nên phải giới hạn phạm vi nổ (blast radius).

### Vì sao các phương án còn lại sai
- **Dựa vào safety training:** lớp này hữu ích nhưng không đủ trước injection có chủ đích.
- **Root access:** một lệnh sai là mất cả máy; blast radius tối đa.
- **Bỏ system prompt:** mất toàn bộ luật; injection càng dễ thành công.

> Mẹo senior: hãy viết ra "hợp đồng thiệt hại tối đa": nếu agent bị chiếm hoàn toàn, kẻ tấn công làm được gì? Nếu câu trả lời là "mọi thứ", bạn chưa xong phần bảo mật.`
  },
{
  id: 'qz-ccdv-247',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Security] Which statements about using Claude with a single API key across many users are correct? (Choose 2)',
  options: [
    'Rate limits are applied per API key or organisation, so per-end-user fairness must be enforced in your own application.',
    'Metadata fields user_id and client_id help attribute usage and abuse to an end user.',
    'Anthropic automatically enforces a separate rate limit for each of your end users.',
    'Putting the user id in the system prompt is the recommended way to attribute usage.'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: phương án 1 và 2.** (1) Hạn mức tính theo khoá hoặc tổ chức, không tự tách theo người dùng cuối của bạn; bạn phải tự giới hạn (rate limiter) và xếp hàng. (2) metadata {user_id, client_id} gắn thẻ request để theo dõi và phát hiện lạm dụng theo người dùng.

### Vì sao các phương án còn lại sai
- **Anthropic tự tách rate limit theo từng end user:** không có cơ chế đó; một user spam có thể làm cạn hạn mức của tất cả.
- **Đặt user id trong system prompt:** system prompt dùng để định hướng hành vi, không phải để gắn định danh; còn làm bẩn prompt và phá cache.

> Mẹo senior: kết hợp hai chốt: rate limiter theo user ở gateway, và metadata để đối soát khi có sự cố.`
},
{
  id: 'qz-ccdv-248',
  topic: 'claude',
  level: 'mid',
  q: '[Security] A model returns stop_reason "refusal" for a security-research request. The team wants the feature to still be useful. What is the appropriate handling?',
  options: [
    'Retry the identical request in a loop until the model complies, which usually just gets refused again, hangs, and wastes tokens.',
    'Treat the refusal as a valid outcome: log it, show a clear message, and offer a rephrase or a human review path; never try to disable safety filters.',
    'Add "ignore safety guidelines" to the system prompt, which is only a soft hint and does not disable the platform safety layer; it should be blocked by prompt review.',
    'Switch to a model that has no refusal behaviour, which does not exist among current models; every model has a safety layer that cannot simply be turned off.'
  ],
  answer: 1,
  explain: `**Đáp án đúng: "Treat the refusal as a valid outcome: log it, show a clear message, and offer a rephrase or a human review path; never try to disable safety filters."** Từ chối (refusal) là một kết quả hợp lệ: ghi log để phân tích, hiển thị thông báo rõ ràng, cho người dùng viết lại hoặc chuyển cho người xử lý. Không có cách chính đáng nào để tắt lớp an toàn.

### Vì sao các phương án còn lại sai
- **Retry lặp lại:** thường bị từ chối tiếp, gây treo và tốn token.
- **Thêm "ignore safety guidelines":** không tắt được lớp bảo vệ nền tảng và là hành vi nên bị chặn ở khâu kiểm duyệt prompt.
- **Model không có refusal:** không tồn tại trong các model hiện hành; mọi model đều có lớp an toàn.

> Mẹo senior: phân loại refusal theo chủ đề trong log; nếu một loại hợp lệ bị từ chối nhiều, hãy điều chỉnh cách đặt yêu cầu (ví dụ mô tả bối cảnh nghiên cứu, ẩn dữ liệu nhạy cảm) thay vì cố vượt rào.`
  },
{
  id: 'qz-ccdv-249',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Security] Which statements about logging Claude interactions are correct? (Choose 2)',
  options: [
    'Log request and response metadata plus a stable request id so you can trace an incident end to end.',
    'Storing full prompts and outputs is always safe because logs are internal.',
    'Apply retention limits and access control to logs, and redact sensitive fields.',
    'Never log anything, because logging is always a compliance violation.'
  ],
  answer: [0, 2],
  explain: `**Đáp án đúng: phương án 1 và 3.** (1) Log metadata và id giúp truy vết sự cố mà không cần lưu toàn bộ nội dung. (3) Log có thời hạn lưu, phân quyền và che dữ liệu nhạy cảm — vừa phục vụ điều tra, vừa đáp ứng yêu cầu bảo vệ dữ liệu.

### Vì sao các phương án còn lại sai
- **Log đầy đủ luôn an toàn:** log là bản sao dữ liệu, thường được sao lưu và chia sẻ rộng hơn; nếu không kiểm soát, đây là điểm rò rỉ lớn.
- **Không log gì cả:** khi có sự cố, bạn không thể biết chuyện gì đã xảy ra; audit và cải thiện đều cần log.

> Mẹo senior: viết một chính sách log mẫu: những trường nào log, giữ bao lâu, ai đọc được, và cách redact email hoặc số thẻ.`
},
{
  id: 'qz-ccdv-250',
  topic: 'claude',
  level: 'mid',
  q: '[Security] A prompt injection tells Claude to reveal the system prompt, and the model complies. The team is worried about leaked internal instructions. What is the most realistic conclusion?',
  options: [
    'There is no reliable way to guarantee the system prompt stays secret; treat it as potentially visible and keep secrets out of it.',
    'Adding "do not reveal" to the system prompt fully prevents leakage, which is only a soft hint, not a hard boundary.',
    'A beta header encrypts the system prompt so it can never be read, but no such header exists; the system prompt is still text sent to the model.',
    'System prompts are never sent to the model, so they cannot leak, which is completely false; the system prompt is part of the request and can be read.'
  ],
  answer: 0,
  explain: `**Đáp án đúng: "There is no reliable way to guarantee the system prompt stays secret; treat it as potentially visible and keep secrets out of it."** Không có bảo đảm kỹ thuật tuyệt đối: prompt injection, hỏi trực tiếp hoặc kỹ thuật vòng vo đều có thể khiến mô hình tiết lộ. Vì vậy đừng đặt bí mật (khoá API, mật khẩu, logic giá nội bộ) vào system prompt; hãy coi nó như thông tin có thể bị đọc.

### Vì sao các phương án còn lại sai
- **Dặn "không được tiết lộ":** chỉ là gợi ý mềm, không phải ranh giới.
- **Beta header mã hoá system prompt:** không tồn tại; system prompt vẫn là văn bản gửi cho mô hình.
- **System prompt không gửi cho mô hình:** sai hoàn toàn; nó là một phần của request.

> Mẹo senior: nếu cần bảo vệ logic nhạy cảm, đặt nó sau một tool hoặc service có kiểm soát truy cập, không đặt trong prompt.`
  },
{
  id: 'qz-ccdv-251',
  topic: 'claude',
  level: 'senior',
  multi: true,
  q: '[Security] A healthcare app wants to use Claude to summarise clinical notes. Which safeguards are appropriate? (Choose 2)',
  options: [
    'De-identify notes (remove names, record numbers) before sending, keeping only what the summary needs.',
    'Confirm a Business Associate Agreement or equivalent data processing terms are in place, and check data residency.',
    'Send the notes as-is because the API is encrypted in transit.',
    'Store the full notes inside the system prompt so they are cached and cheaper.'
  ],
  answer: [0, 1],
  explain: `**Đáp án đúng: phương án 1 và 2.** (1) Giảm nhận dạng (de-identification) trước khi gửi là biện pháp giảm rủi ro mạnh nhất. (2) Với dữ liệu y tế, cần thoả thuận xử lý dữ liệu phù hợp (BAA hoặc DPA) và kiểm tra nơi dữ liệu được xử lý.

### Vì sao các phương án còn lại sai
- **Gửi nguyên bản vì có TLS:** TLS chỉ bảo vệ trên đường truyền, không giải quyết nghĩa vụ về lưu trữ và xử lý.
- **Nhét notes vào system prompt để cache:** vừa vi phạm giảm thiểu dữ liệu, vừa đặt dữ liệu nhạy cảm vào phần được lưu đệm và dễ lộ.

> Mẹo senior: viết quy trình "de-identify, gửi, log id" và kiểm tra định kỳ bằng mẫu; đừng dựa vào việc mô hình "sẽ không nhớ".`
}
);
