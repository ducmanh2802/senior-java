# T4171 — 3 câu hỏi Senior Java (spring) vào q-spring-data.js

Status: DONE
Agent: kilo
Owns: `js/data/q-spring-data.js`
After: T4154

Thêm **3 câu hỏi phỏng vấn mới** (topic: spring) vào `js/data/q-spring-data.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-spring-data.js`); đọc danh sách để **không trùng ý**.

Chủ đề: Spring Boot auto-configuration hoạt động thế nào và cách viết starter nội bộ cho 20 service, @ConfigurationProperties + validation, observability với Micrometer: đặt tên metric và tag tránh high cardinality.

> Vòng 12 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: chủ yếu senior, 1 câu lead.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

- Đã thêm 3 câu hỏi spring (topic `spring`, id nối tiếp từ spring-167, lớn nhất tại thời điểm viết):
  - spring-168 (lead): Auto-configuration ordering + @AutoConfigureBefore/After/Order + @ConditionalOnProperty gating cho starter nội bộ.
  - spring-169 (senior): @ConfigurationProperties binding (constructor-based/record vs setter-based), relaxed binding, @EnableConfigurationProperties, @Validated fail-fast.
  - spring-170 (senior): Micrometer observability — high cardinality tag (userId, URI đầy đủ), MeterFilter deny/rename, chọn loại meter và percentile cho SLO.
- Mỗi câu có: **Tóm tắt:**, cơ chế từng bước + VÌ SAO, code Java ≤30 dòng (~~~java), bảng trade-off, pitfall production, ### Ví dụ đời thực có số liệu, ### Trả lời mẫu (150–220 từ), > Senior tip:, follow 2–3 câu, tags.
- `node --check js/data/q-spring-data.js` → SYNTAX OK.
- Chặn nghiệm thu: `node scripts/build-light-index.js` và `node scripts/validate.js` bị lỗi cú pháp tại `js/data/lessons-jvm.js:16847` (`'Z'` nằm trong chuỗi single-quoted `fieldSize: switch ky hieu descriptor ('Z','B' = 1...)` → đóng chuỗi sớm, `Unexpected identifier 'Z'`). lessons-jvm.js tại HEAD có 15818 dòng (không có dòng 16847); lỗi này đã tồn tại trong working tree trước nhiệm vụ này, KHÔNG do file sở hữu (q-spring-data.js) và KHÔNG do tác giả này sửa. Theo AGENTS.md mục 3, không sửa file ngoài quyền sở hữu. Integrator cần修復 lessons-jvm.js trước khi validate.js có thể in `OK — không có lỗi.`
- Không sửa file khác, không backtick/${ trong template literal, không commit.
Reviewed-by: kilo (T4171R)
