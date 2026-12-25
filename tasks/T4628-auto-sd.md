# T4628 — System design: 2 đề mới vào sd-problems.js

Status: DONE
Agent: kilo
Owns: `js/data/sd-problems.js`
After: T4603

Thêm **2 đề system design mới** vào `js/data/sd-problems.js` (id `sd-NNN` nối tiếp đề cuối). **Đọc kỹ 2–3 đề có sẵn** và giữ đúng schema (id, title, kind, level, prompt, phases, rubric, reference, followups, related) cùng độ sâu: yêu cầu chức năng/phi chức năng, ước lượng tải có phép tính, API, data model, kiến trúc (~~~seq cho luồng chính), deep dive điểm khó, trade-off, sự cố hay gặp. Đọc danh sách tiêu đề đề cũ để **không trùng**.

Đề: (1) **Nền tảng form/khảo sát trực tuyến 1 triệu lượt trả lời mỗi ngày**: form động, chống spam, xuất báo cáo, webhook. (2) **Log tập trung cho 200 service**: thu thập, lưu nóng/lạnh, tìm kiếm, cảnh báo, chi phí lưu 30 ngày.

> Vòng 13 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals, graceful shutdown / preStop / readiness-liveness probe (track devops đã có 12 bài, tới lesson-devops-035). Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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

- Đã thêm `sd-154` (form B2B multi-tenant: cô lập dữ liệu, quota/noisy neighbor, showback, export/webhook theo tenant) và `sd-155` (log 200 service như bằng chứng: WORM, hash chain/Merkle, anchor độc lập, legal hold, erasure/crypto-shredding, forensic, clock skew/missing log) vào `js/data/sd-problems.js`, nối tiếp `sd-153`.
- Góc chọn vì chủ đề form/log đã bão hoà: `sd-154` không lặp lại phần version/spam/export/webhook mà đi vào tenancy/isolation/chi phí theo khách; `sd-155` không lặp lại thu thập/chi phí/redaction mà đi vào tính bất biến, bằng chứng và điều tra.
- Đã tránh các chủ đề bị cấm: token bucket/rate limit chi tiết, circuit breaker, idempotency key cơ bản, cache stampede, phân trang keyset/OFFSET, virtual threads, 4 golden signals, graceful shutdown/probe.
- Kiểm tra: `node --check js/data/sd-problems.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js sd-problems.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4628-auto-sd.md` → `check-owned: OK`.
- Lưu ý: `node scripts/validate.js` toàn repo (chạy chung nhiều agent) vẫn báo lỗi ngoài phạm vi task, đều ở file không thuộc quyền sở hữu của T4628 và không sửa: `js/data/lessons-architecture.js` / `lesson-architecture-022` body 1950 < 2500, `js/data/lessons-banking.js` / `lesson-banking-053` body 2001 < 2500, `lesson-banking-054` body 1845 < 2500. File của tôi: `node scripts/validate.js sd-problems.js` → `OK — không có lỗi.` và `check-owned: OK`. Sau khi các lesson đó được owner sửa, full validate sẽ OK. Không git commit/push.
