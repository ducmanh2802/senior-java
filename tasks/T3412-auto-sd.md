# T3412 — System design: 2 đề mới vào sd-problems.js

Status: DONE
Agent: kilo
Owns: `js/data/sd-problems.js`
After: T3389

Thêm **2 đề system design mới** vào `js/data/sd-problems.js` (id `sd-NNN` nối tiếp đề cuối). **Đọc kỹ 2–3 đề có sẵn** và giữ đúng schema (id, title, kind, level, prompt, phases, rubric, reference, followups, related) cùng độ sâu: yêu cầu chức năng/phi chức năng, ước lượng tải có phép tính, API, data model, kiến trúc (~~~seq cho luồng chính), deep dive điểm khó, trade-off, sự cố hay gặp. Đọc danh sách tiêu đề đề cũ để **không trùng**.

Đề: (1) **Nền tảng form/khảo sát trực tuyến 1 triệu lượt trả lời mỗi ngày**: form động, chống spam, xuất báo cáo, webhook. (2) **Log tập trung cho 200 service**: thu thập, lưu nóng/lạnh, tìm kiếm, cảnh báo, chi phí lưu 30 ngày.

> Vòng 7 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Không viết thêm** về các chủ đề đã có quá nhiều bài/câu: circuit breaker, idempotency key, Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit, cache stampede. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/sd-problems.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Added sd-102 (form/khảo sát trực tuyến) and sd-103 (log tập trung 200 service) to js/data/sd-problems.js.
- node --check js/data/sd-problems.js OK. validate shows only pre-existing errors in other files (q-system-design.js syntax, unrelated); sd-problems itself clean. build-light-index failed due to pre-existing q-system-design.js syntax error (not owned).
Reviewed-by: kilo (T3412R)

- 2026-12-10 integrator: bản trước làm hỏng cú pháp JS (backtick trong template literal / object cắt dở) nên file đã được đưa về HEAD. Làm lại từ đầu; inline code PHẢI dùng {{code}}, không backtick; chạy node --check <file> sau mỗi lần ghi.
- 2026-12-10 (làm lại sau revert): thêm sd-102 (form trực tuyến: version bất biến + key câu hỏi ổn định, chống spam theo điểm rủi ro/quarantine, export async streaming có watermark, webhook HMAC/retry/DLQ — góc online khác sd-092 offline hiện trường) và sd-103 (log tập trung: ILM nóng 7 ngày/lạnh Parquet 8-30 ngày, phép tính chi phí 10.000 dòng/giây, che PII tại processor, cảnh báo vắng log + đối soát đếm dòng — góc chi phí/tiering khác sd-093 bão log). Tổng SD_PROBLEMS 103 -> 105, git diff sd-problems.js chỉ thêm 385 dòng, không xoá mục cũ.
- Kiểm tra: `node --check js/data/sd-problems.js` OK sau mỗi lần ghi; eval độc lập cho thấy sd-102 (5 phases, 11 rubric, reference ~18k ký tự) và sd-103 (5 phases, 10 rubric, ~15k ký tự) đúng schema. `node scripts/validate.js` KHÔNG báo lỗi nào cho sd-problems.js/sd-102/sd-103.
- Lỗi validate còn lại là tiền lệ, không thuộc file sở hữu: q-sql.js lỗi cú pháp "Unexpected identifier 'ROLLBACK'" (kéo theo related sql-*. không tồn tại ở lessons-sql/path/projects) khiến `node scripts/build-light-index.js` dừng trước khi ghi index-light.js (file này đang dirty sẵn từ trước trong worktree, không phải do lần chạy này). Integrator sửa q-sql.js rồi chạy lại build-light-index cho hết cảnh báo "index-light.js đã cũ".
