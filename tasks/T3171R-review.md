# T3171R — Fact-check nội dung mới của T3171

Status: DONE
Agent: opencode
Owns: `js/data/q-banking.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3171 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Không có lỗi: `banking-040` (câu hỏi duy nhất được sửa bởi T3171) đã được review kỹ thuật. Đáp án có đủ `**Tóm tắt:**`, các mục `###` cơ chế, `~~~text` máy trạng thái, `~~~sql` PostgreSQL 15 (`TIMESTAMPTZ`, `NUMERIC(20,0)`), ví dụ số liệu, lỗi hay gặp, ví dụ đời thực, `### Trả lời mẫu khi phỏng vấn` (~180 từ), `> Senior tip:`. Logic timeout/hold/đối soát file đúng: không tự động hoàn khi timeout, TTL 7 ngày, job cảnh báo 48h, idempotency bằng `partner_ref` UNIQUE. Markup hợp lệ, không backtick trong template literal, không `${`, tiếng Việt có dấu đầy đủ.
- `node scripts/validate.js` → `OK — không có lỗi.`
