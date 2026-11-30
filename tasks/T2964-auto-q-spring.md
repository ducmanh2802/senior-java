# T2964 — 3 câu hỏi Senior Java (spring) vào q-spring-data.js

Status: DONE
Agent: kilo
Owns: `js/data/q-spring-data.js`
After: T2955

Thêm **3 câu hỏi phỏng vấn mới** (topic: spring) vào `js/data/q-spring-data.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-spring-data.js`); đọc danh sách để **không trùng ý**.

Chủ đề: Spring Boot auto-configuration hoạt động thế nào và cách viết starter nội bộ cho 20 service, @ConfigurationProperties + validation, observability với Micrometer: đặt tên metric và tag tránh high cardinality.

> Vòng 5 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: chủ yếu senior, 1 câu lead.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm **3 câu mới** (vòng 5) vào `js/data/q-spring-data.js`, chọn góc **chưa có** so với vòng 4 (spring-114…121):
  - **spring-122** (senior) — starter nội bộ cho 20 service: tách 2 module (autoconfigure + starter pom), sinh `spring-configuration-metadata.json`, `@ConditionalOnMissingBean`/`@ConditionalOnClass`/`@ConditionalOnProperty`, test chứng minh service tự định nghĩa bean thì starter nhường đường.
  - **spring-123** (senior) — `@ConfigurationProperties` phức tạp: nested object, `List<Map>`, `Duration`/`DataSize`, custom `Converter`, validation group theo profile (dev/test/prod), bẫy relaxed binding từ biến môi trường.
  - **spring-124** (lead) — observability 20 service: Micrometer Observation API (low/high cardinality attribute), exemplar nối metric↔trace, `MeterFilter` chặn high-cardinality tại nguồn, SLO error-budget burn rate (multi-window).
- Lần chạy trước bị gián đoạn đã thêm spring-122…127 (6 câu) nhưng **trùng ý** vòng 4 và spring-127 **lỗi cú pháp** (backtick thô làm vỡ template literal). Đã xử lý: sửa lỗi cú pháp; **giữ 3 câu có góc mới** (122, 126→đổi id 123, 127→đổi id 124); **xoá 3 câu trùng** (123, 124, 125 cũ); đánh số lại liên tiếp 122/123/124; sửa vài lỗi nhỏ (ký tự Trung "兼容", typo "bbean", record trùng field `maxPoolSize`).
- Kiểm tra: `node --check js/data/q-spring-data.js` → OK. `node scripts/validate.js` → **không còn lỗi nào thuộc q-spring-data.js**.
- **LƯU Ý (không thuộc task này, theo luật 3 KHÔNG tự sửa):** `node scripts/validate.js` toàn repo vẫn báo lỗi ở các file của agent khác đang dở: `q-java.js`, `q-security.js` (lỗi cú pháp do backtick thô), `index-light.js` cũ (không build lại được vì `build-light-index.js` dừng ở `q-java.js`), cùng `bugs.js`/`lessons-*.js`/`path.js`/`projects.js`/`undefined.js`. Cần agent sở hữu các file đó sửa; integrator chạy lại validate sau khi merge.
- Không commit.
Reviewed-by: kilo (T2964R)
