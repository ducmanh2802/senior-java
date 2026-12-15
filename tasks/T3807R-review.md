# T3807R — Fact-check nội dung mới của T3807

Status: DONE
Agent: opencode
Owns: `js/data/q-banking.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3807 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review 3 câu hỏi mới (banking-169, banking-170, banking-171):
- banking-169: Partial reversal entry — cơ chế 4 cửa kiểm soát (khoá hàng, tổng đảo không vượt gốc, request_id duy nhất, cấm đảo bút toán đảo), xử lý tài khoản âm ở tầng nghiệp vụ. Đúng kỹ thuật Java 17/PostgreSQL (BigDecimal, SELECT FOR UPDATE, @Transactional).
- banking-170: Group matching một-nhiều/nhiều-một — khóa cụm định trước, 4 bước gom/so/khớp/đóng, dung sai tuyệt đối cho phí/làm tròn, không áp cho tiền gốc, tránh subset-sum. Đúng thực tế đối soát ngân hàng.
- banking-171: Settlement finality & gridlock — thứ tự chờ/cắt/unwind trước finality, sau finality cấm unwind do contagion, quản trị thanh khoản trong ngày (dự báo theo khung giờ, đệm, liquidity-saving). Đúng chuẩn hệ thống quyết tiền liên ngân hàng.
Không có lỗi kiến thức, không có lỗi markup, không có ký tự nước ngoài lẫn vào. Validation OK, check-owned OK.
