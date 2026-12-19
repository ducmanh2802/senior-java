# T4103 — 10 câu trắc nghiệm (testing) vào quiz-spring.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T4089

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-spring.js` (topic `testing`; id `qz-testing-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-testing-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: JUnit 5 (@ParameterizedTest, @Nested, assertThrows), Mockito (when/thenReturn vs doReturn, verify, ArgumentCaptor, mock static), Testcontainers, test slice Spring Boot, mức độ coverage hợp lý, test pyramid. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-testing đã có.

> Vòng 12 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Theo AGENTS.md mục "Câu trắc nghiệm": dạng tình huống/đoạn code thật, không hỏi định nghĩa suông; khoảng 1/4 là `multi: true` (Chọn 2); đáp án đúng rải đều vị trí; `explain` giải thích vì sao đúng **và vì sao từng phương án sai** là sai.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/quiz-spring.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 10 câu `qz-testing-111`..`qz-testing-120` vào cuối mảng `window.QUIZ` trong `js/data/quiz-spring.js`, chỉ thêm, không sửa mục cũ. Góc mới (không trùng 086-110):

- 111: `@Nested` inner class/PER_METHOD, `@BeforeAll` static, thứ tự lifecycle.
- 112: `@CsvSource` ô rỗng mặc định là `""`, không phải `null` (`nullValues`/`@MethodSource`).
- 113: strict stubs mặc định, `UnnecessaryStubbingException`, `lenient()`/`@MockitoSettings`.
- 114: spy mặc định `CALLS_REAL_METHODS`; `when(spy.method())` gọi thật, dùng `doReturn().when(spy)`.
- 115: `@ServiceConnection` tự cấu hình DataSource + `ContainerConnectionDetailsFactory` (multi, Chọn 2).
- 116: `@MockBean` deprecated từ Boot 3.4, thay bằng `@MockitoBean` (Spring Framework 6.2+).
- 117: 100% line coverage không có assertion chưa đảm bảo kết quả đúng; cần assert/branch/mutation.
- 118: mock repository bỏ qua biên JPA/transaction; thêm `@DataJpaTest`/Testcontainers PostgreSQL.
- 119: flaky async do `Thread.sleep`; chờ điều kiện (`CountDownLatch`/Awaitility/join + timeout) hoặc executor đồng bộ khi chỉ kiểm logic (multi, Chọn 2).
- 120: trộn giá trị thô với argument matcher gây `InvalidUseOfMatchersException`, dùng `eq()` cho mọi đối số.

2 câu `multi: true` (115, 119) theo quy tắc "(Chọn 2)", đáp án rải vị trí 0-3. Không backtick/`${` trong nội dung.

Kết quả kiểm tra: `node --check js/data/quiz-spring.js` OK; `node scripts/check-owned.js tasks/T4103-auto-quiz-testing.md` → `check-owned: OK`; `node scripts/build-light-index.js` → ghi `js/data/index-light.js`; `node scripts/validate.js` → `OK — không có lỗi.` (Giữa chừng validate bận lỗi cú pháp/trùng id trong `js/data/q-microservices.js` do task khác đang edit, không phải file của tôi; sau khi file đó ổn định, validate OK.) Không commit/push.

Kiểm tra cô lập: tạo bản sao `git archive HEAD` + đúng `js/data/quiz-spring.js` của tôi, chạy `node scripts/build-light-index.js` và `node scripts/validate.js` → `OK — không có lỗi.` (không lỗi nào từ file này). Lưu ý: trong worktree chung, các task khác đang sửa file dữ liệu làm build/validate toàn cục tạm lỗi — hiện `js/data/lessons-modern.js:7709` có SyntaxError (task T4101 Status: TODO), không phải file tôi sở hữu và tôi không sửa file đó. `js/data/index-light.js` đã được regenerate nhưng sẽ stale cho tới khi T4101 sửa lessons-modern và chạy lại build-light-index.
Reviewed-by: kilo (T4103R)
