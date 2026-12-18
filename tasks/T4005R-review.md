# T4005R — Fact-check nội dung mới của T4005

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4005 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- spring-165: Sửa từ Spring Boot 4/Jakarta EE 11 (chưa release) sang Spring Boot 3.x/Jakarta EE 10 (đã release). Sửa: Servlet 6.0 (từ 5.0), Jakarta Persistence 3.1 (từ 2.2), Jakarta Validation 3.0 (từ 1.1), Hibernate 6 (từ 5), Java 17. Bỏ Boot 3.5 (không tồn tại), sửa OpenRewrite recipe, ví dụ đời thực dùng Boot 2.7 → 3.2. Xóa backtick trong template literal.
- spring-166: Sửa từ Spring Framework 7/Boot 4 (chưa release) sang Framework 6.1/Boot 3.2 (đã release). Sửa: HttpServiceProxyFactory + @HttpExchange (thực tế), bỏ @ImportHttpServices và ExceptionType (không tồn tại). Mặc định ném HttpClientErrorException/HttpServerErrorException cho non-2xx. Retry dùng RetryTemplate/@Retryable với predicate lọc 5xx. Observation convention tự động từ Micrometer. Xóa backtick trong template literal.
- spring-167: Sửa từ Spring Boot 4/Validation 3.1 (chưa release) sang Boot 3.x/Validation 3.0 (đã release). Sửa lỗi kỹ thuật: @NotNull trên primitive int vô nghĩa → dùng wrapper Integer/Long. @Validated trên class cha, @Valid trên nested (class con không cần @Validated). Xóa backtick trong message.properties example.
- Tất cả 3 câu hỏi: Chạy validate OK, check-owned OK.
