# T3921R — Fact-check nội dung mới của T3921

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3921 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review toàn bộ 7 chỗ nội dung mới (model free thêm) trong js/data/q-spring-data.js: 2LC vs query cache (~18030), IDENTITY chặn batch (~18692), projection/Slice (~18742), 2LC multi-instance/cache stampede (~18779), soft delete unique+lock (~19266), bulk insert 1M/transaction (~19344), size() subquery (~19405). Kết luận: không có lỗi kỹ thuật (API/flag, mặc định, cơ chế, số liệu đều đúng Java 17/21, Spring Boot 3, Hibernate 6, PostgreSQL 15), không lỗi markup (không backtick, không ${ trong template literal), không chèn chữ nước ngoài ngoài thuật ngữ kỹ thuật. Giữ nguyên nội dung, không thêm/xoá mục. validate.js → OK, check-owned.js → OK.