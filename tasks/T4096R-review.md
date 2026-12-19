# T4096R — Fact-check nội dung mới của T4096

Status: DONE
Agent: opencode
Owns: `js/data/q-security.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4096 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
T4096 sửa nội dung 10 mục "Trả lời mẫu khi phỏng vấn" trong js/data/q-security.js (OPA/ABAC, mã hóa bao+crypto-shredding, xử lý leak secret, SecureRandom token, bcrypt/Argon2, JWT HttpOnly cookie, SQL injection ORDER BY, TLS, xoay datasource zero-downtime, rate limit đa chiều). Review kỹ thuật: toàn bộ đúng chuẩn Java 17/21, Spring Boot 3, Hibernate 6, PostgreSQL 15, Kafka 3.x; không có API/flag bịa, cơ chế nói ngược hay số liệu vô căn cứ; markup `{{...}}` hợp lệ, không backtick/`${` trong template literal, thuật ngữ kỹ thuật giữ tiếng Anh theo AGENTS.md §1. Không lỗi nào cần sửa → không thay đổi nội dung. `node --check js/data/q-security.js` OK; `node scripts/check-owned.js tasks/T4096R-review.md` → OK (js/data/q-security.js). validate.js ghi 0 lỗi liên quan q-security.js; duy nhất LỖI còn lại là index-light.js đã cũ do build-light-index.js bị crash bởi lỗi cú pháp trong q-concurrency-jvm.js (sở hữu của agent khác, không được tôi sửa per quy sở hữu) — không phải do file tôi sở hữu.
