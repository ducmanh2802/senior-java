# T3407 — 4 câu nền tảng mức mid (microservices) vào q-microservices.js, dễ hiểu cho người hổng nền tảng

Status: DONE
Agent: kilo
Owns: `js/data/q-microservices.js`

## Vì sao
Ngân hàng câu hỏi có ~3.200 câu nhưng chỉ ~13% ở mức **mid** (mục tiêu AGENTS.md mục 6: ~25%); topic `microservices` còn thấp hơn.
Người học (dev Java ~4 năm, hổng nền tảng) đọc câu senior/lead thấy "khó hiểu" vì thiếu bậc thang. Task này thêm bậc thang đó.

## Việc cần làm
Thêm **4 câu hỏi mới, `level: 'mid'`, topic `microservices`** vào `js/data/q-microservices.js`. Id nối tiếp id lớn nhất của topic
(`node scripts/qtool.js list js/data/q-microservices.js`); đọc danh sách để **không trùng ý** với câu đã có (kể cả câu senior cùng chủ đề:
câu mid phải là phần NỀN để hiểu câu senior đó, và nhắc tên khái niệm senior đó ở cuối).

Gợi ý chủ đề (chọn 4, hoặc góc gần nhất chưa có): gọi service khác qua HTTP: vì sao bắt buộc đặt connect/read timeout và chuyện gì xảy ra nếu không; API gateway làm gì cho client mobile; service discovery: vì sao không hard-code IP; eventual consistency bằng ví dụ đặt hàng → trừ kho → gửi email chạy ở 3 service.

Câu hỏi vẫn theo phong cách phỏng vấn thật ("Bạn giải thích … thế nào?", "Khi nào dùng … thay vì …?"), không hỏi định nghĩa suông.

## Cấu trúc đáp án `a` (3000–4500 ký tự)
1. `**Tóm tắt:**` 1–2 câu trả lời miệng được trong 30 giây.
2. `### Hiểu nhanh`: một hình ảnh đời thường (≤ 5 câu, ví dụ: index = mục lục sách) rồi **một câu nói rõ chỗ so sánh không còn đúng**.
3. `### Cơ chế từng bước`: giải thích như dạy người chưa biết; **mọi thuật ngữ phải được giải nghĩa ngay lần đầu xuất hiện**;
   có một sơ đồ `~~~flow` hoặc `~~~seq` (AGENTS.md mục 5, docs/DIAGRAMS.md).
4. Code Java/SQL ngắn (≤ 20 dòng) có comment cho dòng quan trọng.
5. `### Lỗi người mới hay mắc`: 2–3 lỗi cụ thể, mỗi lỗi: triệu chứng → vì sao → sửa.
6. `### Ví dụ đời thực` (có số liệu), `### Trả lời mẫu khi phỏng vấn` (150–220 từ, giọng tự nhiên), kết bằng `> Senior tip:`
   nói cách nâng câu trả lời này lên mức senior (nhắc khái niệm/câu senior liên quan).
`follow`: 2–3 câu hỏi tiếp, câu cuối dẫn sang mức senior.

## Luật
- Đọc AGENTS.md trước (mục 4–6).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ.** Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau.
- Không backtick, không `${` trong template literal.
- **Kiến thức phải ĐÚNG** (Java 17/21, Spring Boot 3.x/4.x, PostgreSQL 15+, AWS hiện hành). Đơn giản hoá được, nhưng không được nói sai.

## Nghiệm thu
`node --check js/data/q-microservices.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi 4 id đã thêm.

## Notes

Đã thêm 4 câu hỏi `level: 'mid'`, topic `microservices`, id nối tiếp max id (`microservices-157`):
- `microservices-158`: Circuit breaker / Resilience4j (closed/open/half-open, fallback, retry+bulkhead, đặt ở client)
- `microservices-159`: Idempotency key (đặt đơn/thanh toán, idempotent consumer, outbox cùng transaction)
- `microservices-160`: Database per service (anti-pattern shared database, API đồng bộ vs event bất đồng bộ)
- `microservices-161`: Readiness/Liveness/Startup probe (K8s, crash loop, tách readiness khỏi liveness)

Các đề xuất chủ đề trong task (HTTP timeout, API gateway mobile, service discovery, eventual consistency) đã có câu mid tương ứng (microservices-154/155/156/157) nên chọn 4 chủ đề mới chưa có.

Validate.js: không báo lỗi nào cho 4 câu mới. `node --check` và `build-light-index.js` bị lỗi do lỗi có sẵn trong file KHÁC (q-concurrency-jvm.js backtick, path.js/bugs.js/lessons-*.js related id) — không phải do file này, không được sửa file của người khác (AGENTS.md mục 3). index-light.js cần rebuild nhưng bị chặn bởi lỗi file khác.
