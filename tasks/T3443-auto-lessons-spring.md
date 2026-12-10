# T3443 — 2 bài học (spring) vào lessons-spring.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-spring.js`
After: T3074

Thêm **2 bài học mới** (track `spring`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) Vòng đời bean và BeanPostProcessor — bài tập tự viết container nhỏ gọi init/destroy và một post-processor bọc proxy log thời gian; (2) @Async và thread pool — bài tập mô phỏng proxy chạy method trên executor riêng, lỗi khi gọi nội bộ.

> Vòng 8 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Không viết thêm** về các chủ đề đã có quá nhiều bài/câu: circuit breaker, idempotency key, Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit, cache stampede. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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
- Thêm `lesson-spring-027` (order 27): BeanPostProcessor nâng cao — thứ tự PriorityOrdered/Ordered, chuỗi truyền kết quả before→init→after, bẫy early-init (kéo bean nghiệp vụ ra sớm, cảnh báo "not eligible for getting auto-proxying"), thay bean và từ chối null/sai kiểu; bài tập MiniContainer sắp xếp processor, thay bean ở before nhận @Init, destroy trên object đã init ngược thứ tự tạo.
- Thêm `lesson-spring-028` (order 28): @Async sizing — định luật Little (L = λ × W) với số liệu cụ thể, thứ tự core → queue → max → reject của ThreadPoolExecutor, rejection policy và backpressure; bài tập PoolSizer + proxy async mô phỏng CallerRunsPolicy khi bị từ chối (test deterministic bằng latch, executor AbortPolicy).
- Ghi chú trùng lặp: hai ý được giao (lifecycle/BPP và @Async/thread pool cơ bản) đã có ở `lesson-spring-023` và `lesson-spring-024`, nên hai bài trên chọn góc chưa có như mô tả ở trên.
- Kiểm chứng: `node --check` OK; `node scripts/test-lessons.js lesson-spring-027` 8/8, `lesson-spring-028` 5/5; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` (còn cảnh báo cũ: related/search index chưa sinh lại, bài học ngoài PATH). Diff `lessons-spring.js`: +698 dòng, 0 dòng bị xoá.
Reviewed-by: kilo (T3443R)
