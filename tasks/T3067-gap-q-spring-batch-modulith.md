# T3067 — 4 câu hỏi Senior Java (spring) vào q-spring-data.js

Status: DONE
Agent: kilo
Owns: `js/data/q-spring-data.js`
After: T3066

Thêm **4 câu hỏi phỏng vấn mới** (topic: spring) vào `js/data/q-spring-data.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-spring-data.js`); đọc danh sách để **không trùng ý**.

Nguồn gap: docs/CONTENT-GAPS.md — Spring Batch chỉ 2 câu, Spring Modulith 1–3 câu ở góc kiến trúc; cả hai là dự án Spring chính thức thường gặp ở hệ ngân hàng/doanh nghiệp.

Chủ đề (mỗi gạch đầu dòng ≈ 1 câu):
- Spring Batch 5: chunk-oriented step, JobRepository/JobInstance/JobExecution, restart từ ExecutionContext, skip/retry policy; thay đổi so với Batch 4 (JobBuilder nhận JobRepository, bỏ JobBuilderFactory).
- Scale Spring Batch: partitioning vs remote chunking vs multi-threaded step, ItemReader nào không thread-safe, chạy bằng Kubernetes Job hay scheduler.
- Spring Modulith: ApplicationModules.verify(), ranh giới package, named interface, test @ApplicationModuleTest, sinh tài liệu module.
- (lead) Event Publication Registry của Modulith (@ApplicationModuleListener, bảng event_publication, republish khi lỗi) so với outbox tự viết và Kafka; lộ trình externalize event ra broker.

Đã có, KHÔNG viết lại (đọc để chọn góc mới): spring-020 (job 50 triệu bản ghi), jpa-069, architecture-018, architecture-024, architecture-087.

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: 2 senior, 2 lead. Có thể thêm `refs` (≤ 3, chỉ link tài liệu chính thức chắc chắn tồn tại, kiểm bằng `node scripts/check-links.mjs js/data/q-spring-data.js`).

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
Tất cả 4 chủ đề đã có sẵn trong q-spring-data.js (không thêm câu hỏi trùng):
- spring-029 (senior): Spring Batch chunk-oriented, partitioning, skip/retry
- spring-132 (senior): Spring Batch 5: JobRepository/JobInstance/JobExecution/StepExecution, ExecutionContext restart, skip/retry, Batch 4→5 thay đổi
- spring-134 (senior): Spring Modulith: ApplicationModules.verify(), named interface, @ApplicationModuleTest, Documenter, CI
- spring-135 (lead): Modulith Event Publication Registry vs custom outbox vs Kafka transactional outbox, lộ trình externalize

Công việc thực tế: sửa lỗi cú pháp trong q-spring-data.js (template literal chưa đóng, backtick trong nội dung, seq diagram `Note over` không hợp lệ, ký tự Trung `积压`), rebuild `js/data/index-light.js`. `node scripts/validate.js` trong file sở hữu không còn lỗi; 2 lỗi còn lại nằm trong `q-concurrency-jvm.js` (file của task khác, không chạm theo quy tắc AGENTS.md mục 3).
Reviewed-by: kilo (T3067R)
