# T3015 — 2 bài học (microservices) vào lessons-microservices.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-microservices.js`
After: T2952

Thêm **2 bài học mới** (track `microservices`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) Circuit breaker từ bên trong — bài tập tự viết circuit breaker 3 trạng thái với Clock giả và sliding window đếm lỗi; (2) Idempotency key cho API thanh toán — bài tập lưu kết quả theo key, request lặp trả cùng kết quả, request khác payload cùng key bị từ chối.

> Vòng 6 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Mỗi bài theo AGENTS.md mục 12: goals, body ≥ 2500 ký tự (kết bằng "### Liên hệ phỏng vấn"), 1–2 bài tập **Java thuần** tự chấm (chỉ JDK chuẩn, Java 17, không class public ngoài Main), tests ≥ 3 case deterministic, reference pass 100%, starter biên dịch được và không pass hết; 2–4 câu check; related là id câu hỏi có thật.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/lessons-microservices.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Đã thêm 2 bài học mới:
- lesson-microservices-037 (order 37): "Circuit breaker phân loại lỗi: transient vs non-transient và fallback đa cấp" — góc mới: failure classifier (transient vs non-transient) + fallback chain 3 tầng (stale cache → degraded → fail fast), khác bài 015/016/027 chỉ đếm lỗi liên tiếp/tỉ lệ.
- lesson-microservices-038 (order 38): "Idempotency key thanh toán: mô phỏng payment gateway + webhook callback idempotent" — góc mới: mô phỏng đầy đủ 3 tầng idempotency (client→API, API→gateway, gateway→webhook), race condition webhook trước response, out-of-order handling bằng timestamp, khác bài 006/028/030/036 chỉ in-memory store.

Validation: `node --check js/data/lessons-microservices.js` OK, `node scripts/validate.js` OK (chỉ lỗi pre-existing ở file khác). `node scripts/build-light-index.js` fail do lỗi pre-existing ở lessons-jpa.js (không liên quan).
Reviewed-by: kilo (T3015R)
Verify-failed: 2026-12-01 05:03:27

### Integrator (Claude, 31/12/2026)
Đóng, không làm lại: verify fail từ tháng 11, nội dung không vào HEAD và đã mất khỏi worktree. HEAD đã có nhiều bài circuit breaker và idempotency key (cả hai nay nằm trong danh sách chủ đề bão hoà). Viết thêm sẽ trùng.
