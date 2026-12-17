# T3932 — 10 câu trắc nghiệm (spring) vào quiz-spring.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T3857

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-spring.js` (topic `spring`; id `qz-spring-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-spring-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: proxy và @Transactional (self-invocation, private method, REQUIRES_NEW, rollback với checked exception), bean scope, @Async, auto-configuration và @ConditionalOnMissingBean, profile, bảo vệ Actuator. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-spring đã có.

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
Đã thêm 10 câu trắc nghiệm vào js/data/quiz-spring.js (topic spring): qz-spring-104 → qz-spring-113.

Lưu ý đánh số: lệnh tra số lớn nhất trả qz-spring-999 (sàn 3 chữ số của validator \d{3}), không thể dùng 1000+. Nhóm câu spring hiện có densely 001–103 (vòng 1–9), khoảng trống 104–900, rồi nhóm 901–999. Vòng 10 nên nối tiếp nhóm 001–103 nên dùng qz-spring-104–113 (các số này đang trống, không trùng, hợp \d{3}).

Các câu viết góc chưa có so với nội dung đã có (007–020, 052, 092, 093, 983–999):
- 104: bean scope — inject prototype vào singleton qua constructor (trạng thái trộn lẫn), sửa bằng ObjectProvider.
- 105: @Async — gọi this() bỏ qua proxy, chạy đồng bộ; tách sang bean riêng.
- 106 (multi): @Async — ThreadPoolTaskExecutor hàng đợi đầy + CallerRunsPolicy (chạy trên caller thread), lỗi async cần AsyncUncaughtExceptionHandler.
- 107: @Transactional — Propagation.NESTED savepoint (rollback về savepoint, transaction ngoài vẫn commit).
- 108: auto-configuration — @ConditionalOnClass (thiếu lớp trên classpath thì bỏ qua toàn bộ auto-config).
- 109: auto-configuration — @ConditionalOnProperty (thiếu property + matchIfMissing=false thì không tạo bean).
- 110 (multi): profile — spring.profiles.group "prod" kéo monitoring+mysql vào tập active.
- 111: Actuator — HealthIndicator tùy chỉnh, show-details=never mặc định, heapdump không expose mặc định.
- 112 (multi): Actuator bảo vệ — đổi management.server.port không tự đăng nhập, cần SecurityFilterChain cho /actuator/**; health công khai, heapdump/env/metrics yêu cầu ADMIN.
- 113: @Transactional — exception bắt bên trong method không thoát ra nên interceptor không rollback, commit bình thường.

Tất cả câu tránh trùng lặp với câu đã có, đúng kỹ thuật Spring Boot 3, viết tiếng Việt có dấu, đã validate OK.
Reviewed-by: kilo (T3932R)
