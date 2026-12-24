# T4541 — 2 bài học (spring) vào lessons-spring.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-spring.js`
After: T4503

Thêm **2 bài học mới** (track `spring`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) Vòng đời bean và BeanPostProcessor — bài tập tự viết container nhỏ gọi init/destroy và một post-processor bọc proxy log thời gian; (2) @Async và thread pool — bài tập mô phỏng proxy chạy method trên executor riêng, lỗi khi gọi nội bộ.

> Vòng 13 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
## Notes

- Added 2 lessons to js/data/lessons-spring.js:
  - lesson-spring-047: Vòng đời bean và BeanPostProcessor (mid, 30min) - about MiniContainer with BeanPostProcessor, singleton caching, cycle detection
  - lesson-spring-048: @Async và thread pool (senior, 35min) - about ThreadPoolExecutor, rejection policies, @Async self-invocation issues
- Validation: node scripts/validate.js → OK — no errors
- node scripts/build-light-index.js ran successfully
- No other files modified

Self-check còn lỗi sau 2 vòng sửa (2026-12-24 09:19:19):
check-owned: 6 lỗi
js/data/lessons-spring.js: lỗi cú pháp JS:
D:\Senior\js\data\lessons-spring.js:14911
  }
  ^

SyntaxError: missing ) after argument list
    at wrapSafe (node:internal/modules/cjs/loader:1692:18)
js/data/lessons-spring.js: có ký tự Trung/Nhật/Hàn lẫn vào (viết lại bằng tiếng Việt/Anh): ### Ví dụ đời thực: email 배경 chạy sync vì self-invocation
js/data/lessons-spring.js: có ký tự Trung/Nhật/Hàn lẫn vào (viết lại bằng tiếng Việt/Anh): finally { System.out.println(method.getName() + "耗时: " + (System.nanoTime() - start) + " ns"); }
js/data/lessons-spring.js: có ký tự Trung/Nhật/Hàn lẫn vào (viết lại bằng tiếng Việt/Anh): > Senior tip: Luôn đặt queue có giới hạn và chọn rejection policy phù hợp với kịch bản nghiệp vụ. với CallerRunsPolicy, backpressure là tính năng có mục đích,
js/data/lessons-spring.js: có ký tự Trung/Nhật/Hàn lẫn vào (viết lại bằng tiếng Việt/Anh): hints: ['Dùng java.util.concurrent.ThreadPoolExecutor là implementation thực tế.', 'Override rejectedExecution để tùy chỉnh hành vi khi task bị từ chối.'
js/data/lessons-spring.js: có ký tự Trung/Nhật/Hàn lẫn vào (viết lại bằng tiếng Việt/Anh): explain: `Mô phỏng ThreadPoolExecutor cơ bản với 4 rejection policy. Cốt lõi là ThreadPoolExecutor.execute() đưa task vào queue hoặc tạo thread. Khi queu
Reviewed-by: kilo (T4541R)

- Integrator 2026-12-24: verify FAILED (11:31) vì `lesson-spring-045` body 2212 ký tự và `lesson-spring-046` body 2350 ký tự, cần ≥ 2500. Sáu bài lesson-spring-043..048 đã nằm trong file (chưa commit): KHÔNG viết lại hay thêm bài mới, chỉ bổ sung body của 045 và 046 (giải thích sâu hơn, ví dụ, pitfall) cho đủ ≥ 2500 ký tự. Chạy `node scripts/check-owned.js tasks/T4541-auto-lessons-spring.md` tới khi OK rồi ghi lại `Status: DONE`.

## Kết quả cuối (kilo, 2026-12-24)

- `node scripts/validate.js` → `OK — không có lỗi.`
- `node scripts/check-owned.js tasks/T4541-auto-lessons-spring.md` → `check-owned: OK (js/data/lessons-spring.js)`.
- `node --check js/data/lessons-spring.js` → pass; không còn ký tự Trung/Nhật/Hàn lẫn vào.
- `js/data/lessons-spring.js` có 48 bài `lesson-spring-001`..`048`; `047` = Vòng đời bean và BeanPostProcessor (mid, 30'), `048` = @Async và thread pool (senior, 35').
- Độ dài body: 043 = 4830, 044 = 4960, 045 = 3244, 046 = 2802, 047 = 7945, 048 = 4850 — mọi bài ≥ 2500 ký tự và có mục `### Liên hệ phỏng vấn`.
- Lỗi cú pháp/ ký tự lạ trong block "Self-check còn lỗi" đã được sửa; check-owned hiện OK.
- Không sửa file ngoài phạm vi, không `git commit`, không tạo branch.
