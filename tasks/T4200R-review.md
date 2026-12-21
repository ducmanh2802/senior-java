# T4200R — Fact-check nội dung mới của T4200

Status: DONE
Agent: opencode
Owns: `js/data/q-banking.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4200 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed 5 câu trả lời mẫu mới của T4200 trong js/data/q-banking.js: banking-081 (PENDING_UNKNOWN/tra soát timeout), banking-087 (tính lãi BigDecimal), banking-088 (cut-off/ngày làm việc), banking-089 (tích hợp core cũ/circuit breaker), banking-090 (đối soát NAPAS/phí). Không phát hiện lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế ngược, số liệu vô căn cứ), không lỗi markup, không chữ nước ngoài lẫn vào (thuật ngữ kỹ thuật giữ tiếng Anh theo AGENTS.md). Không cần sửa nội dung. node scripts/validate.js → OK.
