# T3973R — Fact-check nội dung mới của T3973

Status: DONE
Agent: opencode
Owns: `js/data/labs-review.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3973 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức trong nội dung mới (lab-review-018, 019, 020, 021 — diff so với HEAD). API/flag/chế độ đúng với Java 21, Spring Boot 3.x, PostgreSQL 15, Flyway; cơ chế không nói ngược; số liệu hợp lý; markup sạch (không backtick, không ${ chưa escape, không ký tự Trung/Nhật/Hàn). Không sửa nội dung đã có ở HEAD, không thêm/xoá mục.
validate.js → OK — không có lỗi.
check-owned.js → OK.
node --check js/data/labs-review.js → OK.