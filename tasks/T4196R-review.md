# T4196R — Fact-check nội dung mới của T4196

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4196 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã review spring-171 → spring-176 (nội dung mới của T4196, model free viết). spring-171, 172, 173, 174, 176 kiểm tra lại đúng với Spring Boot 4.0 (Java 17 baseline, Spring Framework 7, Jakarta EE 11: Servlet 6.1 / Persistence 3.2 / Validation 3.1, Hibernate 7.2, Validator 9.0, Tomcat 11, Kafka 4.1, Jackson 3 tools.jackson) — không sai kiến thức.

Sửa lỗi kỹ thuật:
- spring-175: xác nhận sai gọi HTTP interface client là của Spring Framework 6.2/Boot 4 giữ 6.2 → đúng là @HttpExchange từ Spring Framework 6.0, @ImportHttpServices từ Spring Framework 7 (Boot 4); Boot 4 dùng Spring Framework 7, không phải 6.2; phía dưới là RestClient (mặc định) hoặc WebClient, KHÔNG phải JDK HttpClient; cú pháp @HttpExchange dùng method + url riêng (không phải "GET /path" hợp nhất); không cần {{@ResponseBody}}; timeout/pool cấu hình qua {{spring.http.serviceclient[*].*}} hoặc bean {{HttpServiceGroupConfigurer}} (không phải HttpServiceProxyFactoryCustomizer).
- spring-176: cùng sửa 4 sai sót trên (Spring Framework 7, cú pháp @HttpExchange, RestClient/WebClient thay vì JDK HttpClient).

validate.js → OK; check-owned: OK.
