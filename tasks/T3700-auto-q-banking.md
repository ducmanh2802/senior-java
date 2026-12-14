# T3700 — 3 câu hỏi Senior Java (banking) vào q-banking.js

Status: DONE
Agent: kilo
Owns: `js/data/q-banking.js`
After: T3654

Thêm **3 câu hỏi phỏng vấn mới** (topic: banking) vào `js/data/q-banking.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-banking.js`); đọc danh sách để **không trùng ý**.

Chủ đề: tính lãi tiền gửi/tiền vay theo ngày (actual/365, làm tròn, ngày nghỉ), giờ cut-off giao dịch liên ngân hàng và ngày làm việc kế tiếp, tích hợp với core banking cũ qua lớp middleware/ESB: timeout, đối soát, giới hạn throughput.

> Vòng 8 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: chủ yếu senior, 1 câu lead.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-banking.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Thêm 3 câu (đếm trước 162, sau 165): banking-163 (senior, lãi quá hạn + lãi phạt chậm trả: ba tầng lãi, ân hạn, trả một phần giữa kỳ cắt đoạn, phân bổ tiền trả theo hợp đồng — góc chưa có, khác 011/042/087/097/120/131/138 về lãi tiền gửi/trả trước hạn), banking-164 (senior, ngày giá trị spot FX T+2 theo lịch ngày làm việc hợp nhất USD/VND + múi giờ từng trung tâm + phiên bản lịch — khác 006/055/080/088/098/139), banking-165 (lead, middleware/ESB dịch JSON → fixed-width 256 ký tự/copybook: cấm cắt tiền, đơn vị tiền nhỏ nhất, dịch ngược tự kiểm, timeout budget từng chặng, xếp hàng ưu tiên khi core chạm trần throughput, đối soát ba bên kênh↔middleware↔core — khác 045/073/089/099/122/133/140 vốn tập trung timeout/tra soát chung).
- Tuân thủ danh sách bão hoà: không viết về circuit breaker, idempotency key cơ bản, Semaphore, structured concurrency, Redis lock, token bucket, cache stampede, keyset/OFFSET, virtual threads, golden signals.
- Kiểm tra: node --check OK; node scripts/build-light-index.js; node scripts/validate.js → OK — không có lỗi (cảnh báo related/search index cũ thuộc thay đổi của task khác chạy song song, check-owned không báo lỗi file sở hữu); node scripts/check-owned.js tasks/T3700-auto-q-banking.md → check-owned: OK. Không commit.
Reviewed-by: kilo (T3700R)
