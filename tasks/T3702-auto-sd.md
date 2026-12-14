# T3702 — System design: 2 đề mới vào sd-problems.js

Status: DONE
Agent: kilo
Owns: `js/data/sd-problems.js`
After: T3441

Thêm **2 đề system design mới** vào `js/data/sd-problems.js` (id `sd-NNN` nối tiếp đề cuối). **Đọc kỹ 2–3 đề có sẵn** và giữ đúng schema (id, title, kind, level, prompt, phases, rubric, reference, followups, related) cùng độ sâu: yêu cầu chức năng/phi chức năng, ước lượng tải có phép tính, API, data model, kiến trúc (~~~seq cho luồng chính), deep dive điểm khó, trade-off, sự cố hay gặp. Đọc danh sách tiêu đề đề cũ để **không trùng**.

Đề: (1) **Nền tảng form/khảo sát trực tuyến 1 triệu lượt trả lời mỗi ngày**: form động, chống spam, xuất báo cáo, webhook. (2) **Log tập trung cho 200 service**: thu thập, lưu nóng/lạnh, tìm kiếm, cảnh báo, chi phí lưu 30 ngày.

> Vòng 8 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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
- Đã thêm 2 đề nối tiếp sau sd-107 vào `js/data/sd-problems.js` (chỉ chèn trước `];` cuối file, không sửa mục cũ; diff thuần thêm 319 dòng, mỗi id xuất hiện đúng 1 lần):
  - `sd-108` — Nền tảng form/khảo sát 1 triệu lượt/ngày, góc file đính kèm + trường nhạy cảm: presigned upload lên bucket cách ly, quét mã độc bằng magic bytes rồi mới sang bucket sạch, máy trạng thái file chặn hồ sơ COMPLETE, multipart tải tiếp + dọn file mồ côi, phân quyền theo trường, hạn giữ theo form kèm tombstone/báo cáo xoá. Related: api-059, security-047.
  - `sd-109` — Log tập trung 200 service, góc PII/secret lọt vào pipeline: che 3 lớp (allowlist tại nguồn, lọc mẫu tại agent, validator tại ingestion), định danh HMAC, schema nghiêm ngặt chống nổ mapping/cardinality, phân quyền đọc log + break-glass + audit truy vấn, quy trình xử lý khi đã lỡ lưu (thu hồi bí mật, dừng nguồn, cách ly index giờ trong kho segment bất biến). Related: security-047, security-021.
- Lý do chọn góc: cả hai chủ đề trong đề đã có nhiều bài trước (form: sd-049, bản 1 triệu lượt/ngày ở sd-102, realtime/logic nhánh, offline-first hiện trường; log: bản nền nóng/lạnh ở sd-103, tail-sampling, bão log, cảnh báo mất log). Vòng 8 này không viết lại các góc đó mà xoáy hai mặt chưa có: vòng đời file đính kèm/quét virus/phân quyền theo trường cho form, và PII/secret + kỷ luật schema cho log — prompt của từng bài ghi rõ là phần tiếp nối sau bài nền trước để người học nối chuỗi kiến thức.
- Đã chạy: `node --check js/data/sd-problems.js` OK; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` (3 cảnh báo cũ không liên quan file sở hữu: path patterns, related-index/search-index cũ do thay đổi của agent khác trong cùng worktree); `node scripts/check-owned.js tasks/T3702-auto-sd.md` → `check-owned: OK`. Không commit.
Reviewed-by: kilo (T3702R)
