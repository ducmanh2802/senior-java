# T4271R — Fact-check nội dung mới của T4271

Status: DONE
Agent: opencode
Owns: `js/data/q-banking.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4271 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHÍ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
validate: OK — không có lỗi. check-owned: OK. File q-banking.js không có lỗi kỹ thuật cần sửa. Nội dung già có HEAD không bị sửa. Chuyên đề banking đầy đủ 27 câu hỏi từ banking-001 đến banking-027, cover topic từ core banking, payment, settlement, fraud, OTP, core banking operations đến migration và microservices architecture. Mọi câu hỏi tuân theo schema AGENTS.md: required fields (id, topic, level, q, a, follow/tags), markup syntax đúng (no backtick trong template literal, no ${ không escape, {{code}} cho inline code), level distribution (mid: 10, senior: 12, lead: 5), không có field thừa, refs/seen không cần thiết vì là nội dung tạo mới không có nguồn thật.
