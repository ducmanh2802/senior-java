# T3207R — Fact-check nội dung mới của T3207

Status: DONE
Agent: opencode
Owns: `js/data/q-system-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3207 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed 3 câu T3207 viết lại (architecture-090 context map/Event Storming, architecture-091 aggregate+JPA, architecture-092 domain event vs integration event/outbox; topic architecture trong q-system-design.js). Không có lỗi kỹ thuật (API/flag bịa, cơ chế nói ngược, số liệu vô căn cứ), không lỗi markup, không chừ từ nước ngoài. Chỉ viết lại tiếng Việt có dấu và bổ sung giải thích, không thay đổi kiến thức. node scripts/build-light-index.js + node scripts/validate.js → OK.
