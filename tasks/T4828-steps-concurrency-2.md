# T4828 — Màn chơi thật: steps đợt 2 cho track concurrency

Status: DONE
Agent: kilo
After: T4805
Owns: `js/data/steps-concurrency.js`

Thuộc dự án "Học như chơi game" (plan `docs/superpowers/plans/2026-12-31-game-learning.md`, Task 13; schema ở AGENTS.md mục 19, có sau khi T4802 xong). Mẫu: `js/data/steps-core.js` và các task T4803–T4809.

## Việc cần làm
1. Đọc AGENTS.md mục 19 (schema `window.LESSON_STEPS`, 4 type: predict, order, tapline, blank) và file mẫu `js/data/steps-core.js`.
2. Lấy 8 bài **tiếp theo** của track concurrency chưa có step (sau các bài đợt 1 đã có trong `js/data/steps-concurrency.js`). Bài nằm ở file `js/data/lessons-concurrency*.js` (track có thể tách nhiều file, xem `js/core/data-manifest.js`). Đọc từng bài bằng `node scripts/qtool.js show <file> <id>` (không đọc cả file).
3. Mỗi bài viết 2–6 step, gắn vào các mục `###` **chưa có câu kiểm tra (check) nói về nội dung đó**; `heading` chép nguyên văn dòng `###` (bỏ "### ").
4. Cả task phải có đủ 4 type. Đáp án `predict` rải đều 0–3. `explain` giải thích vì sao đúng và vì sao phương án sai là sai.
5. Code trong step đúng Java 17 (SQL: PostgreSQL 15+; YAML/config: Spring Boot 3.x). Đoạn `predict` có code Java phải chạy thử bằng `"/c/Program Files/Java/jdk-17/bin/java"` (file tạm trong `.tmp/`) và ghi output thật. Track không có code chạy được (microservices, security, ai…) thì dùng `order` (sắp bước của một luồng), `tapline` (tìm dòng cấu hình/code sai) và `predict` dạng tình huống "điều gì xảy ra".

## Luật
- Đọc AGENTS.md trước. Viết tiếng Việt CÓ DẤU, thuật ngữ giữ tiếng Anh. Không lẫn chữ Trung/Nhật/Hàn.
- Chỉ sửa `js/data/steps-concurrency.js` (tạo mới nếu chưa có, theo mẫu steps-core.js; nếu T4802 chưa đăng ký file này trong manifest thì ghi đề xuất vào Notes, không sửa file khác). Không sửa lessons-*.js. Đợt 2: chỉ THÊM, không sửa step đã có.
- Không backtick, không `${` trong template literal.

## Nghiệm thu
`node --check js/data/steps-concurrency.js`; `node scripts/validate.js` → `OK — không có lỗi.` (không có cảnh báo heading mồ côi cho step của bạn); `node scripts/check-owned.js tasks/<file task này>` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE` + Notes liệt kê bài và số step mỗi type.

## Notes

Status: DONE — 27 step mới (028–054) cho 8 bài tiếp theo của track concurrency; chỉ THÊM, không sửa step đã có.

- lesson-concurrency-009 (ConcurrentHashMap/single-flight): 3 step — 028 order, 029 tapline, 030 blank.
- lesson-concurrency-010 (AQS/MiniLock): 4 step — 031 predict, 032 tapline, 033 order, 034 blank.
- lesson-concurrency-011 (Treiber/ABA): 4 step — 035 predict, 036 order, 037 blank, 038 tapline.
- lesson-concurrency-012 (JMM advanced): 3 step — 039 predict, 040 order, 041 tapline.
- lesson-concurrency-013 (ScheduledExecutor/ForkJoin/shutdown/virtual): 2 step — 042 tapline, 043 order.
- lesson-concurrency-014 (JMM basics): 3 step — 044 tapline, 045 tapline, 046 order.
- lesson-concurrency-015 (ExecutorService basics): 4 step — 047 predict, 048 predict, 049 blank, 050 predict.
- lesson-concurrency-016 (CompletableFuture basics): 4 step — 051 predict, 052 order, 053 blank, 054 tapline.

Tổng theo type: predict 7, order 7, tapline 8, blank 5 (cả 27). Predict answer rải 0–3: 7 bước mới có 0:3, 1:1, 2:2, 3:1; cả file 0:5, 1:3, 2:3, 3:3 (max 36%, dưới ngưỡng 40%).

Kiểm tra: `node --check js/data/steps-concurrency.js` OK; `node scripts/check-steps.js` không lỗi và không cảnh báo heading cho step mới (chỉ cảnh báo "id không tăng" do checker so max toàn file — cảnh báo này có trước ở 024–027, không phải lỗi); `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4828-steps-concurrency-2.md` → `check-owned: OK`.

Java 17: predict 051 in `false true 1 1` (khớp answer 0); tapline 032/038/041/042/044/045/054 biên dịch được; 054 dùng `CompletableFuture.supplyAsync` cho task con (không dùng `Future.join`). Blank 030/034/049/053 đã điền đáp án và biên dịch OK (030 dùng `putIfAbsent` — trả giá trị cũ hoặc null, không phải boolean). Không commit, không sửa file ngoài phạm vi sở hữu.
Reviewed-by: verify-only (code/UI task)
