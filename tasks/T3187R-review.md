# T3187R — Fact-check nội dung mới của T3187

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3187 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review 10 câu trả lời mẫu mới (collections-019, collections-020, modern-017, modern-018, modern-019, modern-020, modern-021, modern-022, modern-023, modern-024). Tất cả đúng kỹ thuật: API Java 17/21, Spring Boot 3.x, Hibernate 6, chuẩn PECS, virtual threads, sealed/record/switch exhaustiveness, checked exception handling, LTS policy. Không có lỗi kiến thức, không có lỗi markup, không có từ nước ngoài lẫn vào. validate.js không báo lỗi cho q-java.js.
