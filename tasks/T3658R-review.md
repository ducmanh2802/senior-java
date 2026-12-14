# T3658R — Fact-check nội dung mới của T3658

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3658 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node --check js/data/q-spring-data.js → OK (không lỗi cú pháp).
node scripts/validate.js → OK (không có lỗi).
node scripts/check-owned.js tasks/T3658R-review.md → check-owned: OK.

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| spring-031 | không lỗi | - |
| spring-032 | không lỗi | - |
| spring-033 | không lỗi | - |
| spring-034 | không lỗi | - |
| spring-035 | không lỗi | - |
| spring-036 | không lỗi | - |
| spring-037 | sai dấu ngoặc trong ví dụ URL ({id}/admin} thay vì {id}/admin) | đã sửa |
| spring-038 | không lỗi | - |
| spring-039 | không lỗi | - |
| spring-040 | sai phiên bản Boot khi chuyển từ spring.factories sang .imports (nói "trước Boot 2.7" thay vì "trước Boot 3.0") | đã sửa |
