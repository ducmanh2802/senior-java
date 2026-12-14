# T3724 — 10 câu trắc nghiệm (testing) vào quiz-spring.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T3703

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-spring.js` (topic `testing`; id `qz-testing-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-testing-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: JUnit 5 (@ParameterizedTest, @Nested, assertThrows), Mockito (when/thenReturn vs doReturn, verify, ArgumentCaptor, mock static), Testcontainers, test slice Spring Boot, mức độ coverage hợp lý, test pyramid. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-testing đã có.

> Vòng 9 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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

- Đã thêm 10 câu `qz-testing-071` → `qz-testing-080` vào `js/data/quiz-spring.js` (id nối tiếp số lớn nhất 070 của topic testing trong mọi file quiz; đếm trước/sau: 40 → 50 mục testing trong file, không mất mục nào). 2/10 câu `multi: true` (073, 076); đáp án đơn rải đều 1,2,0,3,1,2,0,3.
- Nội dung (đều là góc chưa có trong qz-testing-001..070, đã đối chiếu quiz.js + quiz-gaps.js + quiz-spring.js): 071 mockConstruction cho lệnh `new` trong code legacy; 072 Assumptions.assumeTrue → aborted từng invocation trong @ParameterizedTest; 073 parallel execution + @ResourceLock READ/READ_WRITE; 074 RETURNS_DEEP_STUBS cho chuỗi lồng nhau; 075 SoftAssertions quên assertAll() → pass giả; 076 wait strategy của Testcontainers (forLogMessage vs forListeningPort) với GenericContainer Kafka; 077 slice @JdbcTest; 078 quality gate theo branch coverage từng package lõi thay vì line coverage toàn cục bị code sinh tự động thổi phồng; 079 jdbc:tc: cần module testcontainers:jdbc + postgresql; 080 phân loại @DataJpaTest+Testcontainers là integration theo ranh giới tiến trình.
- Kiểm tra: `node --check js/data/quiz-spring.js` OK; tự kiểm tra schema 10 câu mới trong môi trường cô lập (options không trùng, answer trong phạm vi, multi tăng dần + "(Chọn 2)", không field thừa) — 0 lỗi; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3724-auto-quiz-testing.md` → `check-owned: OK`. (Giữa chừng validate/build từng lỗi vì `js/data/lessons-design.js` của agent khác đang sửa dở trong worktree dùng chung — HEAD verify-staged OK, file đó sau đó đã được tác giả sửa xong nên validate cuối cùng xanh.) Không commit.
Reviewed-by: kilo (T3724R)
