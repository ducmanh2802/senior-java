# T3848 — 2 bài học (spring) vào lessons-spring.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-spring.js`
After: T3750

Thêm **2 bài học mới** (track `spring`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) Vòng đời bean và BeanPostProcessor — bài tập tự viết container nhỏ gọi init/destroy và một post-processor bọc proxy log thời gian; (2) @Async và thread pool — bài tập mô phỏng proxy chạy method trên executor riêng, lỗi khi gọi nội bộ.

> Vòng 10 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Mỗi bài theo AGENTS.md mục 12: goals, body ≥ 2500 ký tự (kết bằng "### Liên hệ phỏng vấn"), 1–2 bài tập **Java thuần** tự chấm (chỉ JDK chuẩn, Java 17, không class public ngoài Main), tests ≥ 3 case deterministic, reference pass 100%, starter biên dịch được và không pass hết; 2–4 câu check; related là id câu hỏi có thật.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/lessons-spring.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

- Đã thêm `lesson-spring-035` (order 35): "Bên trong một bean: populate, Aware và ba cặp callback init/destroy" — góc chưa có: chuỗi trong một bean gồm constructor → postProcessAfterInstantiation/populate (false = bỏ qua toàn bộ tiêm field) → Aware → beforeInit kèm @PostConstruct → InitializingBean → initMethod → afterInit, và phía hủy ba lớp @PreDestroy → DisposableBean.destroy → destroyMethod; bài tập LifecycleContainer khóa thứ tự bằng log chính xác, gồm trường hợp populate bị chặn, destroyMethod trùng DisposableBean.destroy bị bỏ qua và lỗi hủy không chặn bean khác. (Đề gốc vòng đời bean + BeanPostProcessor bọc proxy đã có ở lesson-spring-023/027/029.)
- Đã thêm `lesson-spring-036` (order 36): "@Scheduled và TaskScheduler: pool một thread mặc định, fixedRate trôi và job chặn nhau" — góc chưa có thay cho @Async cơ bản đã có ở lesson-spring-024/026/028/030/032/034: phân biệt scheduler với executor, pool lập lịch mặc định 1 thread, fixedRate chạy bù khi quá hạn vs fixedDelay đếm từ lúc hoàn thành, lỗi job được ErrorHandler ghi log thay vì giết lịch, và bẫy self-invocation this.jobAsync() trên thread lập lịch; bài tập MiniScheduler mô phỏng đồng hồ thời gian ảo xác định tuyệt đối.
- Kiểm chứng: `node --check js/data/lessons-spring.js` OK; `node scripts/build-light-index.js` đã chạy; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/test-lessons.js` → `Lesson exercises OK: 688/688`; `node scripts/check-owned.js tasks/T3848-auto-lessons-spring.md` → `check-owned: OK`. Chỉ thêm vào `js/data/lessons-spring.js` (34 → 36 bài), không sửa bài đã có, không commit. Cảnh báo cũ của validate về related-index/search-index không thuộc file sở hữu của task.
Reviewed-by: kilo (T3848R)
