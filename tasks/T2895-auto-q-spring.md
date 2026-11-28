# T2895 — 3 câu hỏi Senior Java (spring) vào q-spring-data.js

Status: DONE
Agent: kilo
Owns: `js/data/q-spring-data.js`
After: T2884

Thêm **3 câu hỏi phỏng vấn mới** (topic: spring) vào `js/data/q-spring-data.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-spring-data.js`); đọc danh sách để **không trùng ý**.

Chủ đề: Spring Boot auto-configuration hoạt động thế nào và cách viết starter nội bộ cho 20 service, @ConfigurationProperties + validation, observability với Micrometer: đặt tên metric và tag tránh high cardinality.

> Vòng 4 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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

Đã thêm 3 câu hỏi topic spring (round 4, góc chưa có so với spring-007/014/107–118), ids nối tiếp spring-118:
- spring-119 (lead): viết auto-config/starter nội bộ, {{@ConditionalOnMissingBean}} không ghi đè bean user, thứ tự {{@AutoConfigureBefore/After/Order}}, debug bean qua {{--debug}} và {{/actuator/conditions}}.
- spring-120 (senior): {{@ConfigurationProperties}} + {{@Validated}} fail-fast lúc khởi động, cái bẫy default đúng kiểu nhưng sai nghiệp vụ (timeout=0 chờ vô hạn, pool=0), test bằng {{ApplicationContextRunner}}.
- spring-121 (senior): Micrometer HTTP metric {{http.server.requests}}, KHÔNG gán URI đầy đủ làm tag (tránh high cardinality), {{MeterFilter}}, histogram bucket theo SLO, exemplar nối p99 sang trace.

node --check js/data/q-spring-data.js: OK. validate.js không báo lỗi nào cho q-spring-data.js (không lỗi markup, id, độ dài đáp án).
Còn 3 LỖI trước đó trong repo, KHÔNG do task này (file không sở hữu, không sửa theo luật AGENTS.md mục 3): q-english.js lỗi cú pháp, projects.js related english-021/022 không tồn tại, index-light.js cũ (build-light-index bị crash do q-english.js → cần sửa q-english.js rồi sinh lại index-light).
Reviewed-by: kilo (T2895R)
