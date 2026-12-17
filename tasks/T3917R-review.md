# T3917R — Fact-check nội dung mới của T3917

Status: DONE
Agent: opencode
Owns: `js/data/q-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3917 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- Fixed `js/data/q-microservices.js`: 
  1. Line 12129: Changed `(chỉ đọc/tài khoản)` to `(read, accounts)` — OAuth2 scopes should use English per AGENTS.md "thuật ngữ kỹ thuật giữ nguyên tiếng Anh".
  2. Line 12386: Fixed exactly-once contradiction: removed SMS example from "need exactly-once" list (aligned with existing text "gửi email, charge"); changed SMS dedup advice from "exactly-once hoặc dedup" to just "dedup ở downstream" to match principle of at-least-once + downstream idempotency.
- Validator: `node scripts/validate.js` → OK. Syntax: `node --check` → OK.
- Only `js/data/q-microservices.js` modified (task-owned file). No other files changed.
