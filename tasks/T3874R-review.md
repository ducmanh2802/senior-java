# T3874R — Fact-check nội dung mới của T3874

Status: DONE
Agent: opencode
Owns: `js/data/q-remote.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3874 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức. Đã review toàn bộ 81 câu hỏi (remote-001 → remote-081) trong js/data/q-remote.js:
- node --check: cú pháp OK.
- node scripts/validate.js: OK — không có lỗi.
- node scripts/check-owned.js tasks/T3874R-review.md: OK.
- Không có ký tự Trung/Nhật/Hàn.

Các kết quả không chắc chắn (phí Connects, gói Plus, thuế TNCN, chính sách Upwork…) đều đã kèm Caveat "GIẢ ĐỊNH" / "tại thời điểm viết; kiểm tra lại trên trang chính thức" theo AGENTS.md, không bịa số liệu. Các khái niệm đã kiểm tra (phí freelancer Upwork 10% cố định, escrow/milestone, EOR/contractor, idempotency, transaction DB, unique constraint, JDK 17 + Spring Boot 3 + jakarta.*, PostgreSQL UPDATE không hỗ trợ LIMIT trực tiếp, múi giờ UTC+7 vs Mỹ/Âu, v.v.) đều đúng. Không sửa văn phong, độ dài, bố cục, không thêm/xoá mục, không sửa nội dung HEAD khác.
