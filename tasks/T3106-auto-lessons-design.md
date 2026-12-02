# T3106 — 2 bài học (design) vào lessons-design.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-design.js`
After: T3076

Thêm **2 bài học mới** (track `design`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) Strategy + Factory thay cho chuỗi if/else theo loại sản phẩm (phí giao dịch theo kênh); (2) Outbox pattern — bài tập mô phỏng ghi đơn hàng + outbox trong cùng "transaction" giả và relay gửi event đúng 1 lần theo id.

> Vòng 7 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Mỗi bài theo AGENTS.md mục 12: goals, body ≥ 2500 ký tự (kết bằng "### Liên hệ phỏng vấn"), 1–2 bài tập **Java thuần** tự chấm (chỉ JDK chuẩn, Java 17, không class public ngoài Main), tests ≥ 3 case deterministic, reference pass 100%, starter biên dịch được và không pass hết; 2–4 câu check; related là id câu hỏi có thật.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/lessons-design.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Bài học yêu cầu đã có sẵn từ lần chạy trước bị gián đoạn, đã đọc lại và giữ nguyên (không xoá nội dung tốt):
  - `lesson-design-009` (order 9): Strategy + Factory thay chuỗi if/else tính phí theo kênh (CARD/WALLET/BANK/QR) — Factory build Map tra cứu O(1), validate trùng key, case-insensitive.
  - `lesson-design-010` (order 10): Outbox Pattern — mô phỏng ghi Order + OutboxEvent cùng "transaction", Relay đọc unsent → gửi broker → markSent; broker fail thì KHÔNG markSent (retry), eventId UUID deduplicate (effectively-once).
- Ngoài 2 bài trên, file còn có các bài 011–022 (Composite Pricing, Outbox nâng cao/CDC, Notification Strategy, Payment Strategy, Saga, Bulkhead, Vector clock, URL frontier…) từ các vòng trước — giữ lại theo luật "không xoá nội dung", không thuộc phạm vi T3106.
- Nghiệm thu: `node --check` OK; `node scripts/build-light-index.js` đã chạy; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/test-lessons.js` → 560/560 bài tập OK (reference pass 100%, starter biên dịch được và không pass hết). Không commit.
- Cảnh báo validate "313 bài học không nằm trong PATH" là cảnh báo có sẵn của dự án (không phải lỗi), không liên quan T3106.
