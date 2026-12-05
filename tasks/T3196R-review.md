# T3196R — Fact-check nội dung mới của T3196

Status: DONE
Agent: opencode
Owns: `js/data/q-security.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3196 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã sửa 4 lỗi trùng lặp "### Trả lời mẫu khi phỏng vấn" (đoạn ngắn trùng lặp sau đoạn chi tiết gốc) tại:
- security-067 (CSRF)
- security-086 (GDPR/Audit log crypto-shredding)
- security-103 (Maker-Checker SoD)
- security-104 (PII Envelope encryption)

Giữ lại đoạn "Trả lời mẫu khi phỏng vấn" chi tiết gốc cho từng câu hỏi, xoá đoạn ngắn trùng lặp.
node scripts/validate.js → OK (chỉ báo lỗi ở file khác không thuộc quyền sở hữu).
