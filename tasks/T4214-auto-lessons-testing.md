# T4214 — 2 bài học (testing) vào lessons-testing.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-testing.js`
After: T4115

Thêm **2 bài học mới** (track `testing`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) Test double: stub vs mock vs fake vs spy — bài tập tự viết fake repository và đếm lời gọi; (2) Test code phụ thuộc thời gian bằng Clock cố định — bài tập tính phí trễ hạn theo ngày với Clock.fixed.

> Vòng 13 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
- Đã thêm lesson-testing-033 (order 33, track testing, mid): test double stub/mock/fake/spy, bài tập viết CountingProductRepository (HashMap + đếm lời gọi) và RecordingEmailNotifier (spy). reference pass 4/4, starter biên dịch được và không pass hết (ném UnsupportedOperationException).
- Đã thêm lesson-testing-034 (order 34, track testing, mid): kiểm soát thời gian bằng java.time.Clock + Clock.fixed(), bài tập tính phí trễ hạn theo ngày với mốc trước/đúng/sau hạn. reference pass 7/7, starter biên dịch được và không pass hết.
- node --check js/data/lessons-testing.js → OK.
- js/data/index-light.js đã sinh lại (chứa cả 2 bài) bằng bản dựng tolerant (scripts/build-light-index.js lỗi SyntaxError do q-concurrency-jvm.js bị hỏng trong working tree, không phải file của T4214, không được sửa theo quy tắc 3/4).
- node scripts/validate.js: KHÔNG in được "OK — không có lỗi." do lỗi tập tin gốc q-concurrency-jvm.js (SyntaxError) gây rét cascade (các câu concurrency-*/jvm-* trong q-concurrency-jvm.js không nạp được → related/path bị báo thiếu). Tất cả lỗi còn lại là tiền tồn, KHÔNG có lỗi nào thuộc về lessons-testing.js / lesson-testing-033 / lesson-testing-034. index-light.js staleness đã khắc phục.
- node scripts/test-lessons.js lesson-testing-033 và lesson-testing-034 → OK.
- Không commit (quy tắc 4).
Reviewed-by: kilo (T4214R)
