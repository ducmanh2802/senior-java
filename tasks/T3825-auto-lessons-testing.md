# T3825 — 2 bài học (testing) vào lessons-testing.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-testing.js`
After: T3734

Thêm **2 bài học mới** (track `testing`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) Test double: stub vs mock vs fake vs spy — bài tập tự viết fake repository và đếm lời gọi; (2) Test code phụ thuộc thời gian bằng Clock cố định — bài tập tính phí trễ hạn theo ngày với Clock.fixed.

> Vòng 10 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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
`node --check js/data/lessons-testing.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

- Thêm vào `js/data/lessons-testing.js`: `lesson-testing-027` (order 27 — stub có điều kiện theo tham số cho cổng thanh toán, fake outbox có trạng thái, spy ghi số tiền; bài tập ConditionalPaymentGateway + FakeMailOutbox + CheckoutService ba nhánh duyệt/từ chối/timeout, 5 test) và `lesson-testing-028` (order 28 — ca đêm qua nửa đêm bằng Clock/Instant và khoảng nửa mở [start, end), phút đêm bằng giao khoảng; bài tập NightShiftService với Clock.fixed ở 21:59/23:30/02:00/05:59/06:00, 5 test). Mỗi bài: goals, body kết bằng "### Liên hệ phỏng vấn", 1 bài tập Java thuần tự chấm, 3 câu check, related là id câu hỏi thật.
- Chọn góc chưa có: hai ý được giao gần như trùng các bài đã có (test double ở 001/008/011/013/015/017/019/021; Clock ở 002/009/010/014/016/018/020/022/024 — kể cả đúng kịch bản phí trễ hạn ở 014/022 và fake repository đếm lời gọi ở 013). Bài 027 đổi collaborator sang cổng thanh toán + outbox với stub trả kết quả theo đầu vào (tương ứng Mockito thenAnswer) và hợp đồng timeout thành PENDING chờ đối soát; bài 028 đổi sang ca đêm qua nửa đêm với trạng thái ca theo Instant, biên 06:00 nửa mở và tính phút đêm bằng giao khoảng — cả hai tình huống chưa xuất hiện trong file.
- Đã chạy: `node --check js/data/lessons-testing.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` → `OK — không có lỗi.` (còn cảnh báo sẵn có: 41 bài học không nằm trong PATH, related-index/search-index cũ — ngoài file sở hữu), `node scripts/test-lessons.js lesson-testing-027` và `... lesson-testing-028` → reference pass 5/5, starter biên dịch được và không pass hết. Không commit.
Reviewed-by: kilo (T3825R)
