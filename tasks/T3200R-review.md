# T3200R — Fact-check nội dung mới của T3200

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3200 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- jpa-096 (Cách 2 "đưa deleted_at vào khóa unique"): sửa sai kiến thức về NULL trong unique index PostgreSQL. Bản gốc khẳng định hai user active cùng email (deleted_at = NULL) "vẫn bị chặn đúng" — sai, PostgreSQL coi nhiều NULL là khác nhau nênunique index (email, deleted_at) KHÔNG chặn hai bản ghi active cùng email. Đã chỉnh thành: hai user active cùng email sẽ KHÔNG bị chặn, cách 2 một mình không ngăn trùng email giữa các bản ghi active.
- spring-112, db-072, jpa-097: kiểm tra xong, không có lỗi kỹ thuật (API/flag, cơ chế, số liệu), markup sạch (không backtick/${ trong template literal), không chữ nước ngoài lạ.
- validate.js: không báo lỗi trên js/data/q-spring-data.js (các LỖI/Cảnh báo còn lại là của lessons-concurrency.js, lessons-nextjs.js, path.js, related-index.js — file không sở hữu, không động theo luật 3).
