# T4652 — 10 câu trắc nghiệm (spring) vào quiz-spring.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T4618

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-spring.js` (topic `spring`; id `qz-spring-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-spring-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: vòng đời bean (@PostConstruct, InitializingBean, BeanPostProcessor), @Conditional/@ConditionalOnMissingBean trong auto-config, @Value vs @ConfigurationProperties, profile, @EventListener vs @TransactionalEventListener(AFTER_COMMIT), scope request/session. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-spring đã có.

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
- Đã thêm 10 câu trắc nghiệm topic `spring` vào `js/data/quiz-spring.js`: id `qz-spring-124`…`qz-spring-133`. File giữ đủ 193 id cũ + 10 mới = 203 câu `spring` (703 quiz tổng), 0 id trùng, không mất mục của người khác.
- Về id: file đã có `qz-spring-901`…`999` (lần trước), nên `1000`+ sẽ vi phạm validator (yêu cầu đúng 3 chữ số `qz-<topic>-NNN`). Đã dùng `124`…`133` nối tiếp chuỗi chính sau `123`; nếu ai đó chèn `1000+` sau này phải đổi quy tắc id/validator.
- 3 câu `multi: true`: `qz-spring-126` (@ConditionalOnSingleCandidate), `qz-spring-132` (BEFORE_COMMIT), `qz-spring-133` (request scope + @Async) — mỗi câu 4 option, answer 2 index tăng dần, `q` có "(Chọn 2)".
- Chủ đề/góc mới (không trùng câu đã có): 124 thứ tự @PostConstruct → afterPropertiesSet → init-method; 125 `@ConditionalOnProperty` + `matchIfMissing` (mặc định false, chỉ áp khi property thiếu); 126 `@ConditionalOnSingleCandidate` với 2 bean không @Primary / có @Primary; 127 `@Value` không áp relaxed binding (`maxSize` vs `max-size`); 128 `@Value` trên field static không inject; 129 profile `default` chỉ active khi không profile nào khác; 130 profile group `spring.profiles.group.prod=db,metrics`; 131 `@TransactionalEventListener` không transaction → bỏ qua, `fallbackExecution=true` chạy đồng bộ; 132 `BEFORE_COMMIT` cùng transaction/ thấy dữ liệu chưa commit, lỗi → rollback-only; 133 request scope + `@Async` không có request context, sửa bằng truyền tham số.
- Kiểm tra: `node --check` OK; `node scripts/build-light-index.js` OK (ghi lại `js/data/index-light.js` theo Nghiệm thu); `node scripts/validate.js` → `OK — không có lỗi.` (cảnh báo path.js/assess/related-index/search-index là của task khác, không phải lỗi); `node scripts/check-owned.js tasks/T4652-auto-quiz-spring.md` → `check-owned: OK (js/data/quiz-spring.js)`.
- Không commit. Chỉ thêm vào file sở hữu; `js/data/index-light.js` là file sinh ra của bước build-light-index theo Nghiệm thu.
Reviewed-by: kilo (T4652R)
