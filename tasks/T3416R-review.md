# T3416R — Fact-check nội dung mới của T3416

Status: DONE
Agent: opencode
Owns: `js/data/q-security.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3416 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi. Ba câu hỏi mới (security-126, security-127, security-128) đều đúng kỹ thuật:
- security-126: RBAC vs ABAC cho maker-checker, giải thích đúng về vai trò thay đổi theo thời gian, bất biến creatorId != approverId, pessimistic + optimistic locking, CHECK constraint PostgreSQL.
- security-127: Bảo vệ PII với blind index HMAC+KMS, chuẩn hoá số điện thoại, masking đa lớp, break-glass pattern. Cảnh báo đúng về SHA-256 thuần cho không gian nhỏ.
- security-128: Xử lý rò rỉ API key GitHub, assume compromised, dual-key window, quyết định revoke/xoay theo blast radius, phân biệt "chưa có bằng chứng" vs "chắc chắn chưa dùng", CloudTrail, pitfall quên key con.
Markup hợp lệ, không backtick trong template literal, không ${ không escape, sequence diagram cú pháp đúng. validate.js → OK.
