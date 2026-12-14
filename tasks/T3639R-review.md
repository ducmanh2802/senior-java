# T3639R — Fact-check nội dung mới của T3639

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3639 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- `spring-024`: **không có lỗi** — đối chiếu nội dung mới của T3639 với Spring Framework 6.1 (`DefaultListableBeanFactory.determineHighestPriorityCandidate` / javadoc `@Bean`, `@Order`): cả `@Priority` và `@Order` đều giá trị nhỏ hơn = ưu tiên cao hơn; `@Priority` trên class của bean có tác dụng khi chọn một candidate, đặt trên method `@Bean` không được tính ở mức bean definition (dùng `@Order` để gắn thứ tự cho method `@Bean`); ví dụ `@Priority(10)` trên `GatewayA` thắng `@Priority(100)` trên `GatewayB` là đúng; bỏ mốc "(từ Spring 4.3)" của inject `Set` là đúng. Không phát hiện lỗi kỹ thuật, markup hay ký tự nước ngoài lẫn vào phần nội dung mới; không sửa thêm `js/data/q-spring-data.js`.
- Nghiệm thu: `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3639R-review.md` → `check-owned: OK`.
