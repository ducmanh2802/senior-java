# T4238R — Fact-check nội dung mới của T4238

Status: DONE
Agent: opencode
Owns: `js/data/q-scenario.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4238 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã xem xét toàn bộ diff mới của T4238 trên js/data/q-scenario.js (2 hunk, câu scenario incident rollback/index và câu ATO burst traffic). Không tìm thấy lỗi kiến thức: cụm "dừng đ bleeding" đã được chỉnh thành "dừng bleeding ngay" (loại ký tự "đ" lẫn vào); đoạn readiness checklist thêm vào câu trả lời mẫu ATO là nội dung chính xác, không sai API/flag/mặc định/số liệu, không lỗi markup, không chữ nước ngoài. Không sửa nội dung đã có ở HEAD, không thêm/xoá mục.
validate.js → OK. check-owned tasks/T4238R-review.md → OK.