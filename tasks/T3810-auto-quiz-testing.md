# T3810 — 10 câu trắc nghiệm (testing) vào quiz-spring.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T3787

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-spring.js` (topic `testing`; id `qz-testing-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-testing-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: JUnit 5 (@ParameterizedTest, @Nested, assertThrows), Mockito (when/thenReturn vs doReturn, verify, ArgumentCaptor, mock static), Testcontainers, test slice Spring Boot, mức độ coverage hợp lý, test pyramid. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-testing đã có.

> Vòng 10 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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

- Đã thêm 10 câu `qz-testing-081` … `qz-testing-090` vào `js/data/quiz-spring.js` (topic `testing`): 081 RETURNS_DEFAULTS trả Optional/List rỗng (multi, đáp án [0,2]); 082 @EnumSource EXCLUDE; 083 RETURNS_SELF cho fluent-builder; 084 assertThrowsExactly; 085 disabledWithoutDocker gây skip xanh giả; 086 @TestConfiguration nested/@Import; 087 cổng diff coverage + baseline toàn repo; 088 hoá đồng hồ cát về kim tự tháp (multi, [0,3]); 089 container reuse làm bẩn dữ liệu; 090 thenAnswer theo đối số. Trong đó 2/10 là multi, đáp án rải đều các vị trí (0,1,2,3).
- Phần dở từ lần chạy trước (081–090 bản đầu, explain ~1700–2700 ký tự) được giữ nguyên và mở rộng: thêm mục "Đi từng bước cho người mới" giải thích thuật ngữ ngay trong explain (mock/stub/default answer, enum/invocation, fluent-builder, ngoại lệ/lớp con, Docker daemon/skip, bean/slice/classpath, line/branch coverage/baseline, unit/integration/end-to-end/flaky/smoke, container/hash/Ryuk, thenReturn/thenAnswer/ArgumentCaptor), kèm luồng từng bước, con số kiểm chứng và lỗi hay gặp. Độ dài explain hiện tại: 3468–4539 ký tự/câu.
- Không sửa qz-testing-001–015: các câu này nằm ở `js/data/quiz.js` và `js/data/quiz-gaps.js`, không thuộc file sở hữu của T3810 (luật 3 AGENTS.md + luật task "chỉ THÊM, không sửa mục đã có"); nếu cần nâng cấp loạt đó thì tạo task riêng sở hữu đúng hai file trên. Đợt này nâng cấp chính 10 câu mới của T3810 (081–090) lên mức chi tiết trên.
- Sai lệch số id: bản đầu của task ghi nối tiếp số lớn nhất, thực tế lớn nhất trước đợt này là 080 trong quiz-spring.js (001–030 nằm ở quiz.js/quiz-gaps.js), nên 10 câu mới là 081–090, không trùng/không mất mục cũ (testing trong quiz-spring.js: 50 → 60 câu, tổng kèm các file khác vẫn khớp validate 90).
- Kiểm chứng: `node --check js/data/quiz-spring.js` OK; `node scripts/build-light-index.js` đã chạy; `node scripts/check-owned.js tasks/T3810-auto-quiz-testing.md` → `check-owned: OK (js/data/quiz-spring.js)`. `node scripts/validate.js` toàn cục vẫn báo LỖI ở `labs-thread.js` (lab-thread-037…040, thuộc task khác đang sửa dở trong worktree dùng chung) và cảnh báo index cũ của các task khác — không có lỗi nào thuộc quiz-spring.js/qz-testing-081–090. Không git commit.
Reviewed-by: kilo (T3810R)
