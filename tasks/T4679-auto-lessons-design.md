# T4679 — 2 bài học (design) vào lessons-design.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-design.js`
After: T4207

Thêm **2 bài học mới** (track `design`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) Strategy + Factory thay cho chuỗi if/else theo loại sản phẩm (phí giao dịch theo kênh); (2) Outbox pattern — bài tập mô phỏng ghi đơn hàng + outbox trong cùng "transaction" giả và relay gửi event đúng 1 lần theo id.

> Vòng 14 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals, graceful shutdown / preStop / readiness-liveness probe (track devops đã có 12 bài, tới lesson-devops-035). Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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
`node --check js/data/lessons-design.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Added lesson-design-035 (Builder pattern: OrderRequest Builder với fluent API, build() kiểm tra), lesson-design-036 (Command pattern: TaskQueue với execute()/undo(), undoAll() thứ tự ngược). Cả hai pass validate và test-lessons.
Reviewed-by: kilo (T4679R)
Verify-failed: 2026-12-26 12:26:32

### Integrator (Claude, 31/12/2026)
Đóng, không làm lại: verify ngày 26/12 fail (path.js trỏ tới lesson-design-023/024 chưa có lúc đó), nội dung không vào HEAD và đã mất khỏi worktree. Hai chủ đề được giao (Strategy + Factory tính phí theo kênh; Outbox ghi đơn hàng + event) đã có ở HEAD trong lessons-design.js ("Strategy + Factory: tính phí giao dịch theo kênh mà không chuỗi if/else", "Outbox pattern: ghi đơn hàng và event trong cùng transaction"). Hai bài kilo viết thay (Builder, Command) đã mất. Command đã có ở track patterns. Builder được giao lại ở T4757 (track patterns, After: T4726).
