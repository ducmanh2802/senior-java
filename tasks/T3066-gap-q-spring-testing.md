# T3066 — 3 câu hỏi Senior Java (spring) vào q-spring-data.js

Status: DONE
Agent: kilo
Owns: `js/data/q-spring-data.js`
After: T3065

Thêm **3 câu hỏi phỏng vấn mới** (topic: spring) vào `js/data/q-spring-data.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-spring-data.js`); đọc danh sách để **không trùng ý**.

Nguồn gap: docs/CONTENT-GAPS.md — Spring Testing là module riêng trong Hyperskill/roadmap.sh; ngân hàng có câu Testcontainers chung nhưng thiếu cơ chế test của Spring Boot 3.1–3.4.

Chủ đề (mỗi gạch đầu dòng ≈ 1 câu):
- Test context caching: vì sao mỗi @MockitoBean (Spring Framework 6.2/Boot 3.4, thay @MockBean đã deprecated), @DirtiesContext, profile khác nhau tạo context mới; đo và giảm số context trong suite.
- @ServiceConnection + Testcontainers (Boot 3.1+) so với @DynamicPropertySource; container dùng chung, chạy song song an toàn, Testcontainers ở dev time (spring-boot-testcontainers, TestApplication).
- Test Spring Security và web layer: @WebMvcTest + @WithMockUser, jwt() post-processor, test method security @PreAuthorize, MockMvc vs WebTestClient vs TestRestTemplate.

Đã có, KHÔNG viết lại (đọc để chọn góc mới): testing-002, testing-011, testing-012, testing-025 (q-soft.js), api-046.

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: 1 mid, 2 senior. Có thể thêm `refs` (≤ 3, chỉ link tài liệu chính thức chắc chắn tồn tại, kiểm bằng `node scripts/check-links.mjs js/data/q-spring-data.js`).

## Luật
- Đọc AGENTS.md trước (mục 4–6) và docs/CONTENT-GAPS.md (vì sao task này tồn tại).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21 (và 25 nếu task nói rõ), Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric, số JEP. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- **Đọc file để không trùng ý**: liệt kê id/câu hỏi đã có cùng chủ đề trước khi viết (các id gợi ý bên dưới là điểm bắt đầu, không phải danh sách đủ). Nếu một ý đã có thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

3 câu Spring Testing đã có trong file (được thêm từ lần chạy trước, giữ nguyên, không trùng ý với câu cũ):
- spring-129 (mid): Test context caching — @MockitoBean/@DirtiesContext, profile khác nhau tạo context mới, đo và giảm số context trong suite.
- spring-130 (senior): @ServiceConnection + Testcontainers so với @DynamicPropertySource; container dùng chung, chạy song song an toàn, Testcontainers ở dev time (spring-boot-testcontainers, TestApplication).
- spring-131 (senior): Test Spring Security web layer — @WebMvcTest + @WithMockUser, jwt() post-processor, @PreAuthorize, so sánh MockMvc vs WebTestClient vs TestRestTemplate.

Id nối tiếp: 129, 130, 131 (sau spring-128). Level: 1 mid, 2 senior. Mỗi câu có **Tóm tắt**, cơ chế từng bước, code có comment, bảng trade-off, pitfall, ví dụ đời thực có số liệu, trả lời mẫu, > Senior tip, follow 2–3 câu.

Xác thực:
- `node --check js/data/q-spring-data.js` → OK.
- `node scripts/build-light-index.js` → OK (sinh lại js/data/index-light.js).
- `node scripts/validate.js` → q-spring-data.js **không có lỗi/cảnh báo**. Còn 2 lỗi trước đó trong `js/data/q-concurrency-jvm.js` (concurrency-109 refs url, concurrency-110 inline code dấu { }) — **không thuộc file sở hữu của task T3066**, không sửa theo AGENTS.md mục 3.
- Không commit.
Reviewed-by: kilo (T3066R)
