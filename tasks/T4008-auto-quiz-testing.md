# T4008 — 10 câu trắc nghiệm (testing) vào quiz-spring.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T3932

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-spring.js` (topic `testing`; id `qz-testing-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-testing-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: JUnit 5 (@ParameterizedTest, @Nested, assertThrows), Mockito (when/thenReturn vs doReturn, verify, ArgumentCaptor, mock static), Testcontainers, test slice Spring Boot, mức độ coverage hợp lý, test pyramid. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-testing đã có.

> Vòng 11 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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

Đã thêm 10 câu trắc nghiệm vào `js/data/quiz-spring.js` (topic `testing`), id nối tiếp từ qz-testing-101 đến qz-testing-110 (trước đó số lớn nhất là 100):

- qz-testing-101 (mid): @ParameterizedTest + @CsvSource, lifecycle PER_METHOD, mỗi dòng = invocation riêng, @BeforeEach chạy trước mỗi lần.
- qz-testing-102 (senior): assertThrows pitfall — code nằm sau dòng ném exception trong lambda không chạy; assertions về state phải đặt ngoài assertThrows.
- qz-testing-103 (mid): verify(mock) = verify(mock, times(1)); gọi 3 lần thì fail.
- qz-testing-104 (senior): ArgumentCaptor — verify trước, captor.getValue() sau; getValue() lấy lần gọi gần nhất, getAllValues() cho nhiều lần.
- qz-testing-105 (lead, multi: true): mockStatic — dùng try-with-resources để khôi phục, chỉ gọi tĩnh qua tên class bị gian lận, không tự dọn dẹp.
- qz-testing-106 (senior): Testcontainers PostgreSQL — container running ≠ DB sẵn sàng, cần wait strategy/log wait.
- qz-testing-107 (mid): @JsonTest cho test serialize JSON, không nạp web layer hay JPA.
- qz-testing-108 (lead, multi: true): test pyramid — đẩy business logic xuống unit test thuần, giữ ít integration/e2e.
- qz-testing-109 (senior): line coverage cao ≠ test tốt; mutation testing (PITest) để đánh giá chất lượng test. (Đổi góc vì qz-testing-097 của agent khác đã nói line 100% vs branch coverage.)
- qz-testing-110 (mid): method void stub bằng doNothing().when(...), không dùng when().thenReturn().

Tất cả câu tuân thủ AGENTS.md mục quiz (4 options, answer 0..3, multi có "(Chọn 2)", explain giải thích đúng + sai từng đáp án, > Senior tip, tiếng Việt có dấu, dùng {{code}} thay backtick, không `${`).

Xác thực:
- `node --check js/data/quiz-spring.js` → OK.
- `node scripts/validate.js quiz-spring.js` → không báo lỗi nào cho qz-testing-101..110 (lỗi duy nhất còn lại là qz-testing-094.explain, do agent khác thêm vào working tree, tôi không được sửa theo quy tắc 3/5 AGENTS.md).
- `node scripts/validate.js` (toàn repo) và `node scripts/build-light-index.js` KHÔNG chạy được do lỗi cú pháp trước đó trong `js/data/labs-thread.js` (agent khác thêm lab-thread-075, working tree, chưa commit) → `index-light.js` vẫn cũ. Cần agent sở hữu labs-thread.js sửa xong rồi mới sinh lại index-light.js và chạy validate toàn repo tới khi OK.

Không git commit, không nhących file của người khác.
Reviewed-by: kilo (T4008R)
