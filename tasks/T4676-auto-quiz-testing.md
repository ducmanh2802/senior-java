# T4676 — 10 câu trắc nghiệm (testing) vào quiz-spring.js

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial fact-check subagent + integrator check)
Owns: `js/data/quiz-spring.js`
After: T4652

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-spring.js` (topic `testing`; id `qz-testing-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-testing-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: JUnit 5 (@ParameterizedTest, @Nested, assertThrows), Mockito (when/thenReturn vs doReturn, verify, ArgumentCaptor, mock static), Testcontainers, test slice Spring Boot, mức độ coverage hợp lý, test pyramid. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-testing đã có.

> Vòng 14 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals, graceful shutdown / preStop / readiness-liveness probe (track devops đã có 12 bài, tới lesson-devops-035). Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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
Thêm 10 câu trắc nghiệm vào js/data/quiz-spring.js (topic testing): qz-testing-131..qz-testing-140 (multi: qz-testing-133, qz-testing-135; 20%). Góc chưa có trong file: @MethodSource yêu cầu static (trừ PER_CLASS), assertThrows chấp nhận lớp con, verifyNoMoreInteractions vs verifyNoInteractions, Mockito 5 inline mock maker mock final class/method, @DataJpaTest với replace=NONE + Testcontainers/@ServiceConnection, Testcontainers cổng host ngẫu nhiên (getMappedPort/getJdbcUrl/@ServiceConnection), Testcontainers reuse giữ trạng thái, @Transactional test không rollback REQUIRES_NEW/luồng khác, line coverage không chứng minh các lần lặp, thenReturn nhiều giá trị (cuối lặp lại). Đáp án phân rải vị trí 0/1/2/3. node --check, build-light-index, validate OK; check-owned OK.Reviewed-by: kilo (T4676R)
Verify-failed (đã xử lý 31/12/2026, Claude làm lại): 2026-12-26 08:33:20

### Claude (31/12/2026)
Thêm 10 câu trắc nghiệm vào js/data/quiz-spring.js (topic testing): **qz-testing-131..qz-testing-140**. Đã đọc toàn bộ 130 câu qz-testing hiện có (quiz.js, quiz-gaps.js, quiz-spring.js) để chọn góc chưa có. Các góc của lần làm trước phần lớn trùng câu cũ (084, 044, 039, 089, 048, 055) nên không dùng lại.

Góc từng câu:
- 131 (mid): @NullAndEmptySource kết hợp @ValueSource cho 4 lần chạy (các nguồn tham số cộng dồn), có bảng giới hạn @NullSource/@EmptySource.
- 132 (senior): verify timeout().times(1) và after().times(1) khi code async gọi 2 lần: timeout pass sớm nên lọt bug, after fail.
- 133 (senior, multi): mockStatic là thread-local, nên lambda supplyAsync chạy trên commonPool gọi code thật. Cách sửa: inject Supplier/Executor (Runnable::run).
- 134 (senior): ArgumentCaptor giữ tham chiếu, nên buffer.clear() sau lời gọi làm captor thấy list rỗng (lộ bug aliasing thật).
- 135 (mid): strict stubs ném PotentialStubbingProblem khi đối số lệch (stub "An@Shop.vn", code gọi email đã chuẩn hoá); assertThrows báo "Unexpected exception type thrown".
- 136 (senior, multi): Mockito 5 dùng inline mock maker mặc định nên mock được class final; trên JDK 21, JEP 451 cảnh báo dynamic attach, nên khai báo -javaagent.
- 137 (senior): @DataJpaTest với SEQUENCE: INSERT bị hoãn rồi rollback, nên UNIQUE không được kiểm tra và assertThrows báo "nothing was thrown"; sửa bằng saveAndFlush.
- 138 (lead, multi): container khai báo là @Bean @ServiceConnection có vòng đời gắn ApplicationContext và đi theo context cache (khoá cache khác thì có container mới).
- 139 (mid): @WebMvcTest + @WithMockUser, POST không có CSRF token nên nhận 403; sửa bằng .with(csrf()). Test dùng @MockitoBean (Boot 3.4+).
- 140 (lead): JaCoCo nhiều module: goal report chỉ thấy exec của chính module, nên dùng report-aggregate và cho Sonar đọc XML tổng hợp.

Multi (Chọn 2): 133 [0,3], 136 [1,2], 138 [1,4] (3/10).
Vị trí đáp án câu một đáp án: 0 → 135, 140; 1 → 132, 139; 2 → 131, 137; 3 → 134.
Level: 3 mid, 5 senior, 2 lead.

Đã kiểm chứng bằng chương trình Java chạy thật với Mockito 5.23.0 + JUnit trong .m2: captor size=0; static mock: cùng thread = ORD-TEST, supplyAsync = REAL, Runnable::run = ORD-TEST; PotentialStubbingProblem bị ném khi lời gọi nằm ở class khác (cùng file nguồn với dòng stub thì không ném, đã ghi vào explain 135); timeout PASS / after FAIL (TooManyActualInvocations); mock class final chạy được; thông báo assertThrows/assertEquals khớp. javap xác nhận VerificationAfterDelay có atMost, còn VerificationWithTimeout không có.

Đề xuất cho integrator: explain của qz-testing-035 nói timeout(500).times(2) fail khi có lần gọi thứ 3. Thực tế timeout() pass ngay khi thấy đủ 2 lần. Không sửa vì luật chỉ cho thêm; câu 132 đã dạy đúng hành vi này.

Kiểm tra: node --check, build-light-index, validate đều OK (không có lỗi nào nêu tên file hay id của task này); check-owned OK.

### Review phản biện

| id | lỗi | đã sửa |
|---|---|---|
| qz-testing-139 | Technical error in the explanation of why wrong option A is wrong. It said that a request that is not logged in would get 401 or a redirect, not 403. For this POST that is false: CsrfFilter runs before the authentication/authorization check in the filter chain, so the POST without a CSRF token gets 403 even without @WithMockUser. Step 1 of the 'Vì sao đúng' section also implied authentication is checked before CSRF. | Rewrote the option-A bullet: removing @WithMockUser still gives 403 because CsrfFilter blocks first. The default 'not logged in' response (usually 401, or a redirect to login) only shows up on requests CSRF does not block, such as GET. Step 2 now says CsrfFilter sits before the authorization check in the filter chain, and step 1 wording changed to 'điều kiện này thoả'. |
| qz-testing-137 | The question only said the table was created by Flyway. With GenerationType.SEQUENCE, Hibernate needs the id sequence to exist (Boot does not auto-create schema for a non-embedded DB). If the sequence were missing, save #1 would fail outside assertThrows, giving an outcome none of the options describes. | Question now says that both the table and the sequence Hibernate uses for ids are created by Flyway. |
| qz-testing-132 | The explain did not fully cover wrong option C. That option also claims (B) passes because after() only needs 'at least 1', and only its (A) half was refuted. | Extended the bullet: after(2000).times(1) still means 'exactly 1 time' when the 2 s are up, so seeing 2 calls fails. |
| qz-testing-133 | The explain said the supplyAsync lambda runs on ForkJoinPool.commonPool(). That is not always true: when commonPool parallelism is 1 (for example a 2-vCPU CI runner), CompletableFuture uses a new thread per task. The conclusion is unchanged. | Added a parenthetical about the parallelism-1 case, noting that the result is the same. |
| qz-testing-138 | Version mismatch: the question is 'Spring Boot 3.1+', but the option and explain name @MockitoBean, which only exists from Boot 3.4 (Spring Framework 6.2). | Explain bullet now says '@MockitoBean riêng, hoặc @MockBean trước Spring Boot 3.4'. |
| qz-testing-140 | (1) Flow node labels used 'core/target/jacoco.exec' and 'app/target/jacoco.exec', which do not match the module names payment-core/payment-app used in the text (which says payment-app/target/jacoco.exec). (2) 'cần thêm prepare-agent-integration' read as mandatory for Failsafe. It is not: prepare-agent sets argLine, which Failsafe also uses. prepare-agent-integration only gives a separate jacoco-it.exec. | Labels changed to payment-core/target/jacoco.exec and payment-app/target/jacoco.exec (re-parsed with Diagram.parseFlow, both 40 characters or fewer). The sentence now says to use prepare-agent-integration (which writes jacoco-it.exec) if you want to separate the integration-test numbers. |
| qz-testing-131 | Small Vietnamese wording issue: 'Một method @ParameterizedTest được gắn nhiều nguồn tham số cùng lúc' read as a statement about this method rather than a capability. | Changed it to 'có thể được gắn'. |

**Còn lưu ý (không chặn):**
- Two claims were checked from memory only, because spring-security-web and spring-boot-testcontainers jars are not in the local .m2: the qz-testing-139 point that CsrfFilter comes before AuthorizationFilter (so a POST without a token gets 403 even when not logged in), and the qz-testing-138 point that container bean start/stop follows the ApplicationContext. Both match Spring Security 6 and Boot 3.1+ docs as I know them, but neither was run.
- The writer's proposal stands and I agree with it after checking: the existing qz-testing-035 explain wrongly says timeout(500).times(2) fails on a 3rd call. timeout() returns as soon as the condition is met. This is outside the append-only scope, so the integrator should fix it.
- Older qz-testing-034 and the senior tip near quiz-spring.js:8426 still say final/static mocking needs mockito-inline. That was true up to Mockito 4 and is outdated for Mockito 5, which the new 133 and 136 now describe correctly. These are pre-existing items, not edited.
