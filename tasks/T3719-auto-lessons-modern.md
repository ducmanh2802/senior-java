# T3719 — 2 bài học (modern) vào lessons-modern.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-modern.js`
After: T3420

Thêm **2 bài học mới** (track `modern`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) record + sealed interface + pattern matching cho switch (Java 21) để mô hình hoá kết quả nghiệp vụ thay cho exception; (2) Stream nâng cao: Collectors.groupingBy/partitioningBy/teeing, khi nào stream chậm hơn vòng for.

> Vòng 9 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
`node --check js/data/lessons-modern.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

- Đã thêm 2 bài học track `modern` nối tiếp bài cuối (đếm id trước/sau: 21 → 23, không mất mục nào): `lesson-modern-022` (order 22) và `lesson-modern-023` (order 23), chèn trước dấu `);` cuối file, không sửa mục đã có.
- Góc chọn để không trùng các vòng trước trong cùng file (đã có lesson 003/008/010/012/014/016/018/020 về sealed Result, 001/006/011/013/015/017/019/021 về groupingBy/partitioningBy/teeing và stream vs for): (1) lesson-022 đi góc **ranh giới lưu trữ** — discriminant/tag khi kết quả phải lưu DB/Kafka/outbox rồi đọc lại ở phiên bản code khác, variant lạ từ producer mới thành `UnknownResult` giữ nguyên raw thay vì poison message, payload hỏng của tag quen thành `InvalidInput` MALFORMED, và invariant trong record bằng compact constructor (bài tập Java 17 dùng instanceof pattern mô phỏng switch Java 21). (2) lesson-023 đi góc **báo cáo chênh lệch hai kỳ** — hợp nhất tập khoá của hai kỳ với phía thiếu hiện 0 thay vì NPE, partitioningBy tách giao dịch điều chỉnh, teeing từng kỳ, và mô hình chi phí F + P×n×s để quyết định stream hay vòng for; bài tập 2 là bản vòng for một lượt trên Iterator với dòng account hỏng đếm vào rejected.
- Kiểm tra: `node --check js/data/lessons-modern.js` OK; `node scripts/build-light-index.js` OK (đã ghi lại js/data/index-light.js); `node scripts/validate.js` in `OK — không có lỗi.` (còn cảnh báo cũ của hệ thống: bài học chưa có trong path.js và related/search index cần integrator dựng lại lúc tích hợp); `node scripts/test-lessons.js lesson-modern-022` và `lesson-modern-023` đều `Lesson exercises OK: 2/2` (reference pass hết, starter biên dịch được và không pass hết); `node scripts/check-owned.js tasks/T3719-auto-lessons-modern.md` in `check-owned: OK`.
- Phạm vi thay đổi: chỉ sửa `js/data/lessons-modern.js` (file sở hữu) và sinh lại `js/data/index-light.js` theo nghiệm thu của task; không commit theo luật dự án.
Reviewed-by: kilo (T3719R)
