# T3019R — Fact-check nội dung mới của T3019

Status: DONE
Agent: opencode
Owns: `js/data/q-system-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3019 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review 3 câu hỏi mới trong `js/data/q-system-design.js`:
- **design-092** (senior): Hệ thống đặt lịch khám 50 phòng khám — dùng trạng thái FREE/HELD/BOOKED/BLOCKED, optimistic locking version, hold TTL 10 phút, idempotency key, job nền hết hạn, Redis SETNX+TTL alternative. Kỹ thuật đúng.
- **design-093** (senior): Import Excel 500k dòng — streaming POI event model/FastEasyExcel, batch 1000-5000, COPY/JDBC batchUpdate với reWriteBatchedInserts, idempotency file hash SHA-256, Redis+SSE tiến độ. Kỹ thuật đúng (lưu ý SXSSF chỉ để ghi, không đọc).
- **design-094** (lead): E-invoice gửi cơ quan thuế — outbox pattern, publisher SELECT FOR UPDATE SKIP LOCKED, consumer exponential backoff (2s,4s,8s,16s), idempotency theo số hoá đơn, dead-letter, đối soát nightly. Kỹ thuật đúng.

Không phát hiện lỗi kỹ thuật, markup, hoặc thuật ngữ sai. File `q-system-design.js` syntax valid, không trùng ID, không có backtick/`${` trong template literal.

Lưu ý: `node scripts/validate.js` báo lỗi ở các file khác (lessons-jpa.js, sd-problems.js, lessons-design.js, projects.js, path.js, index-light.js) — đây là lỗi sẵn có ở HEAD, không thuộc file tôi sở hữu, không thể sửa theo quy tắc.
