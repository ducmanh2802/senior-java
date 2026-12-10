# T3420 — 2 bài học (modern) vào lessons-modern.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-modern.js`
After: T3218

Thêm **2 bài học mới** (track `modern`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) record + sealed interface + pattern matching cho switch (Java 21) để mô hình hoá kết quả nghiệp vụ thay cho exception; (2) Stream nâng cao: Collectors.groupingBy/partitioningBy/teeing, khi nào stream chậm hơn vòng for.

> Vòng 8 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Không viết thêm** về các chủ đề đã có quá nhiều bài/câu: circuit breaker, idempotency key, Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit, cache stampede. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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
`node --check js/data/lessons-modern.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

- Thêm 2 bài vào track `modern` trong `js/data/lessons-modern.js` (chỉ thêm, không sửa bài cũ): `lesson-modern-020`, `lesson-modern-021`. Đếm trong file: modern **21** bài sau khi thêm (validate xác nhận).
- File đã có 19 bài về đúng hai chủ đề được giao (record/sealed/pattern matching và Collectors nâng cao đều đã có nhiều bài + bài 019 mới). Chọn góc chưa trùng:
  - `lesson-modern-020`: ghép chuỗi thanh toán bằng sealed Result theo kiểu short-circuit (phân tích → hạn mức → số dư → trừ tiền), phân biệt short-circuit với accumulate, map/flatMap, và ánh xạ Result ra HTTP ở biên API bằng switch pattern có guard `when retryable` (Java 21; bài tập biên dịch Java 17 bằng instanceof). 2 bài tập tự chấm, 4 câu check.
  - `lesson-modern-021`: báo cáo import đơn hàng — partitioningBy + teeing tách hợp lệ/lỗi trong một lượt; groupingBy với mapFactory `LinkedHashMap::new` + filtering/teeing để giữ thứ tự kênh xuất hiện lần đầu; thêm góc "stream thua vòng for trên danh sách nhỏ trong hot loop" (chi phí dựng pipeline theo lần gọi, boxing, parallelStream, đo bằng JMH warmup/Blackhole). 2 bài tập tự chấm, 4 câu check.
- Kiểm chứng: `node --check js/data/lessons-modern.js` OK; `node scripts/build-light-index.js` đã chạy; `node scripts/validate.js` → `OK — không có lỗi.` (chỉ còn cảnh báo cũ: bài học chưa nằm trong PATH, related/search index cũ); `node scripts/test-lessons.js lesson-modern-020` và `lesson-modern-021` → reference pass 8/8, 5/5 và 5/5, 4/4, starter biên dịch được và không pass hết.
- Lưu ý kỹ thuật khi thêm bài: file đích kết thúc bằng `);` rồi `;` tách dòng nên `qtool append` báo "cannot find the closing line of the main array"; đã chèn object mới ngay trước dòng `);` cuối bằng script Node, giữ nguyên 19 bài cũ và thêm dấu phẩy ngăn cách đúng cú pháp (đã kiểm tra bằng `--check` và validate).
- Không động vào các chủ đề cấm (circuit breaker, idempotency, Semaphore, structured concurrency, Redis lock, token bucket, cache stampede).

Reviewed-by: kilo (T3420R)
