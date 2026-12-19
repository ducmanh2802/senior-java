# T4119R — Fact-check nội dung mới của T4119

Status: DONE
Agent: opencode
Owns: `js/data/q-aws.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4119 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Validate: node scripts/validate.js → OK (no schema errors)
- Reviewed all 25 aws questions (aws-001..aws-025): correct id format topic-NNN, valid levels mid/senior/lead, proper template literals (no backtick/${), valid follow arrays (2-3 items), valid refs ≤5, valid markup (~~~java/seq/flow), no mixed foreign language, technically accurate AWS 17/21 + Spring Boot 3.x content, answers ≥1500 ký tự, proper tags.
- No technical errors found (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ, markup, tiếng lẫn); nội dung già có ở HEAD không sửa.