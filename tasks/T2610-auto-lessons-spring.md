# T2610 — 2 bài học (spring) vào lessons-spring.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-spring.js`
After: T2442

Thêm **2 bài học mới** (track `spring`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) Vòng đời bean và BeanPostProcessor — bài tập tự viết container nhỏ gọi init/destroy và một post-processor bọc proxy log thời gian; (2) @Async và thread pool — bài tập mô phỏng proxy chạy method trên executor riêng, lỗi khi gọi nội bộ.

Mỗi bài theo AGENTS.md mục 12: goals, body ≥ 2500 ký tự (kết bằng "### Liên hệ phỏng vấn"), 1–2 bài tập **Java thuần** tự chấm (chỉ JDK chuẩn, Java 17, không class public ngoài Main), tests ≥ 3 case deterministic, reference pass 100%, starter biên dịch được và không pass hết; 2–4 câu check; related là id câu hỏi có thật.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/lessons-spring.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Đã thêm 2 bài học mới:
- lesson-spring-025 (order 25): "BeanFactoryPostProcessor: tùy biến bean definition trước khi tạo instance" — chủ đề bổ sung cho lesson-023 (BPP): BFPP chạy TRƯỚC instantiate, sửa BeanDefinition. Bài tập: mini container hỗ trợ BFPP sửa definition, thêm bean, resolve placeholder.
- lesson-spring-026 (order 26): "@Async nâng cao: CompletableFuture composition, virtual thread và structured concurrency" — chủ đề bổ sung cho lesson-024 (@Async cơ bản): composition allOf/anyOf/thenCompose/exceptionally, virtual thread (Java 21), StructuredTaskScope (JEP 453/480). Bài tập: FutureComposition pattern + VirtualAsync executor/scope.
Cả hai bài đều tránh trùng lặp với lesson 023/024 đã có, tập trung vào góc nhìn nâng cao/chưa được bao phủ.Reviewed-by: kilo (T2610R)
