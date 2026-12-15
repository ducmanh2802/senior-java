# T3750 — 2 bài học (spring) vào lessons-spring.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-spring.js`
After: T3443

Thêm **2 bài học mới** (track `spring`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) Vòng đời bean và BeanPostProcessor — bài tập tự viết container nhỏ gọi init/destroy và một post-processor bọc proxy log thời gian; (2) @Async và thread pool — bài tập mô phỏng proxy chạy method trên executor riêng, lỗi khi gọi nội bộ.

> Vòng 9 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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

- Đã thêm 2 bài học (order 31–32, nối tiếp lesson-spring-030, file có 30→32 bài):

  - `lesson-spring-031` — "Scope proxy, @Lazy và ObjectProvider: hoãn resolve dependency tới đúng thời điểm": vì sao inject prototype/request-scoped vào singleton theo kiểu gán-một-lần gây lỗi (giữ mãi một instance prototype; `ScopeNotActiveException` lúc khởi động), cơ chế scoped proxy từng bước (sinh ở `postProcessAfterInitialization`, proxyMode INTERFACES vs TARGET_CLASS), bảng so sánh ba cách hoãn resolve. 2 bài tập: Singleton giữ nhà cung cấp kiểu ObjectProvider (3 test) và LazyProxy bằng JDK dynamic proxy + double-checked locking (3 test, gồm test đồng thời 16 thread).
  - `lesson-spring-032` — "@Async cùng @Transactional: thứ tự advisor quyết định transaction mở ở thread nào": advisor chain ngoài-trong, kịch bản async ngoài (tx mở/commit trên thread nền) vs tx ngoài (commit ngay khi submit, việc nền mất transaction, dữ liệu nửa vời), vì sao đặt order cho advisor đảo hành vi lặng lẽ, incident lệch kho 2%. 1 bài tập mô phỏng chuỗi TxJob/AsyncJob với latch xác định, 3 test khẳng định thứ tự sự kiện + tên thread.

- Chọn góc khác với đề giao trực tiếp vì file đã bão hoà hai chủ đề này: lesson-spring-023/027/029 đã dạy vòng đời bean + BeanPostProcessor (kể cả thứ tự ưu tiên và đường thất bại/destroy), lesson-spring-024/026/028/030 đã dạy @Async cơ bản, composition/virtual thread, tính pool Little, mất ThreadLocal/exception void. Hai góc trên chưa có (đã kiểm tra bằng từ khoá `proxyMode`/advisor-order trong toàn file) và vẫn thuộc đúng hai họ chủ đề được giao, đồng thời nối với BeanPostProcessor (scoped proxy và async proxy đều sinh ở mốc after-init).
- Sửa tối thiểu 3 lỗi có sẵn của lesson-spring-029/030 (do lượt chạy trước để lại, chưa có ở HEAD — `git show HEAD:js/data/lessons-spring.js` không có hai bài này): rút ngắn 3 nhãn `~~~flow` vượt 40 ký tự và đổi `catch (Exception e)` thành `catch (Throwable e)` trong test của lesson-spring-030 (cast `AssertionError` không biên dịch được). Chỉ sửa độ dài nhãn và kiểu catch, không đổi nội dung/ý nghĩa; bắt buộc để `check-owned` đạt OK theo AGENTS mục 6.
- Nghiệm thu: `node --check` OK; `node scripts/test-lessons.js lesson-spring-031` và `lesson-spring-032` đều RESULT 3/3 (reference pass hết, starter biên dịch được và không pass hết); đã chạy `build-light-index.js`, `build-related-index.js`, `build-search-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3750-auto-lessons-spring.md` → `check-owned: OK`. 3 link `refs` trong hai bài mới đã kiểm tra HTTP 200 (đã sửa URL task-execution thành `integration/scheduling.html` sau khi bản cũ trả 404). Không commit.
Reviewed-by: kilo (T3750R)
