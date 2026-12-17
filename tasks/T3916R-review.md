# T3916R — Fact-check nội dung mới của T3916

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3916 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

T3916 thêm 6 đoạn vào sample answer (jpa-083, jpa-084, jpa-085, jpa-086, jpa-087, jpa-088). Lỗi tìm được:
- jpa-086 (line ~17773): "query cao risch" → "query cao rủi ro" (từ lạ không phải tiếng Việt). Đã sửa.

Các đoạn còn lại kiểm tra kỹ thuật: OK (p6spy/N+1, batch_size/SqlSessionTemplate, kĩ năng team + embedded DB test, hibernate.format_sql, JPQL constructor expression + COALESCE/native query). Không có lỗi API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ, lỗi markup, backtick/`${` trong template literal.
