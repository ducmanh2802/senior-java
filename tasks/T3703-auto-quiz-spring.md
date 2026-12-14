# T3703 — 10 câu trắc nghiệm (spring) vào quiz-spring.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T3447

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-spring.js` (topic `spring`; id `qz-spring-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-spring-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: proxy và @Transactional (self-invocation, private method, REQUIRES_NEW, rollback với checked exception), bean scope, @Async, auto-configuration và @ConditionalOnMissingBean, profile, bảo vệ Actuator. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-spring đã có.

> Vòng 8 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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

- Đã thêm đúng 10 câu vào `js/data/quiz-spring.js` (chỉ thêm, không sửa câu cũ; đếm id trước/sau: topic spring 181 → 191 trắc nghiệm). `node --check` OK, `node scripts/build-light-index.js` đã chạy, `node scripts/validate.js` → `OK — không có lỗi.` (các cảnh báo path.js/related-index/search-index là cảnh báo có từ trước, không thuộc file sở hữu), `node scripts/check-owned.js tasks/T3703-auto-quiz-spring.md` → `check-owned: OK`.
- **Về số id:** số lớn nhất trước khi thêm là `qz-spring-992`, nhưng validator bắt id đúng 3 chữ số (`^qz-spring-\d{3}$`, scripts/validate.js:158) nên `qz-spring-1000` bị báo lỗi định dạng và không có tiền lệ 4 chữ số trong repo. Vì vậy 7 câu đầu dùng `qz-spring-993`…`qz-spring-999`, 3 câu cuối dùng các số còn trống thấp nhất `qz-spring-052`, `qz-spring-092`, `qz-spring-093` (đã kiểm tra không trùng trong mọi file `quiz*.js`). Nếu integrator nới validator cho phép `\d+` thì đổi 3 id này về 1000–1002 cho liền mạch.
- Các góc đã chọn để tránh trùng các vòng trước (file đã bão hoà self-invocation/private/checked-exception cơ bản): `qz-spring-993` REQUIRES_NEW không thấy dữ liệu transaction ngoài chưa commit (read-your-writes); `qz-spring-994` method `final` không được CGLIB proxy override nên `@Transactional` vô hiệu dù gọi từ controller; `qz-spring-995` (multi) độ sâu khớp rule `rollbackFor` vs `noRollbackFor`; `qz-spring-996` self-invocation bằng `this` làm mất tác dụng `REQUIRES_NEW` của audit trong cùng bean; `qz-spring-997` `@Transactional` trên method private → mất atomicity, từng lần gọi repository tự commit (dữ liệu nửa vời); `qz-spring-998` listener `@Async` đọc database trước khi transaction publisher commit, sửa bằng `@TransactionalEventListener(AFTER_COMMIT)`; `qz-spring-999` singleton giữ state mutable trong field gây race giữa các request; `qz-spring-052` (multi) `@ConditionalOnMissingBean` kiểm tra bean *definition* nên vẫn lùi lại trước bean `@Scope("prototype")` của người dùng; `qz-spring-092` (multi) profile active cả hai → hai bean cùng kiểu lỗi mơ hồ, active không cái nào → thiếu bean; `qz-spring-093` (multi) rủi ro thật của `exposure.include=*` (heapdump lộ dữ liệu trong bộ nhớ, env/threaddump lộ thông tin nội bộ) và các ngộ nhận (env lộ plaintext, shutdown luôn bật, cổng quản trị riêng tự xác thực). Phân bố đáp án đúng: 0, 2, [0,1], 3, 1, 2, 1, [0,1], [0,1], [0,3].
Reviewed-by: kilo (T3703R)
