# T3717R — Fact-check nội dung mới của T3717

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3717 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Fact-check 3 mục mới (spring-162/163/164) đối chiếu docs/migration guide chính thức của Spring Boot 4.0, Spring Framework 7 và Jackson 3. Đã sửa các lỗi kỹ thuật sau (chỉ trong nội dung mới, không đụng nội dung ở HEAD):

- **spring-162**: câu "Tính năng ngôn ngữ mới cũng kéo version lên" nói ngược cơ chế (version bytecode do mức đích quyết định, cú pháp mới không tự kéo version) → sửa thành "không tự kéo version của bytecode lên". Ví dụ đời thực ngụ ý tính năng ngôn ngữ mới gây version 69 trong khi cách khắc phục chọn là biên dịch lại mức đích 17 (không biên dịch được nếu dùng cú pháp Java >17) → bỏ ngụ ý nguyên nhân sai này.
- **spring-163**: comment code `// nơi duy nhất liệt kê version` sai — mặc định Framework 7 tự nhận supported versions từ các mapping (`detectSupportedVersions`), `addSupportedVersions` là khai báo tường minh tuỳ chọn → sửa comment cho đúng. Còn lại đã kiểm chứng đúng: `ApiVersionConfigurer`/`addSupportedVersions`/`useRequestHeader`, thuộc tính `version` trên mapping và `@HttpExchange`, `ApiVersionInserter`, `ApiVersionDeprecationHandler` phát Deprecation (RFC 9745)/Sunset (RFC 8594), baseline "1+" chỉ mở rộng trong supported versions đã khai báo, version lạ bị từ chối 400.
- **spring-164**: khẳng định tổng quát "annotation vẫn ở com.fasterxml.jackson.annotation nên code cũ biên dịch được" (ở Tóm tắt, mục Thuật ngữ và Trả lời mẫu) thiếu chính xác — chỉ annotation của jackson-annotations (`@JsonFormat`, `@JsonProperty`…) giữ package, còn annotation thuộc databind (`@JsonSerialize`, `@JsonDeserialize`…) chuyển sang `tools.jackson.databind.annotation` theo Jackson 3 migration guide → đã nêu rõ cả hai trường hợp ở cả ba chỗ. Bảng chẩn đoán: cụm vô nghĩa "ép bộ nhớ tạm và cách ly mapper" → "cách ly mapper Jackson 2 của nó". Đã kiểm chứng đúng: databind `tools.jackson` cạnh tồn tại với Jackson 2, java.time tích hợp sẵn vào databind 3 (không cần JavaTimeModule), Jakarta EE 11 (Servlet 6.1, Persistence 3.2, Validation 3.1), inject `tools.jackson.databind.ObjectMapper` nhận bean JsonMapper do Boot 4 quản lý.

spring-162 đã kiểm chứng đúng: Boot 4 cần Java 17+, tương thích tới Java 25 (docs system-requirements), class file version 61/65/69, `maven.compiler.release`/Gradle toolchain. Cả 4 refs của 3 mục mới tồn tại (đã chạy check-links: không có link hỏng trong các mục mới; các link hỏng ở mục cũ của HEAD không thuộc phạm vi task, giữ nguyên theo chỉ đạo). `node scripts/validate.js` → OK (sau khi chạy build-light-index qua check-owned); `node scripts/check-owned.js tasks/T3717R-review.md` → OK.
