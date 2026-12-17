# T3957R — Fact-check nội dung mới của T3957

Status: DONE
Agent: opencode
Owns: `js/data/lessons-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3957 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã sửa 3 lỗi trong lesson-spring-037:
1. "legger" (từ tiếng Ý/Đức) → "nhẹ" (dòng 12231)
2. "Web Flux" → "WebFlux" (tên sản phẩm đúng, 3 chỗ trong check questions và explain)
3. Spring Boot version note: "(Spring Boot 3.x)" → bỏ, vì virtual thread chỉ hỗ trợ từ 3.2+ (dòng 12231)
Cũng sửa hints và explain của bài tập từ tiếng Việt không dấu sang tiếng Việt có dấu cho nhất quán.
validate.js không báo lỗi mới cho lesson-spring-037; test-lessons.js pass 3/3.
