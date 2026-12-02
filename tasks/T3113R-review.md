# T3113R — Fact-check nội dung mới của T3113

Status: DONE
Agent: opencode
Owns: `js/data/lessons-concurrency.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3113 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review 2 bài học mới: lesson-concurrency-043 (Two-tier Bulkhead) và lesson-concurrency-044 (Nested Structured Concurrency).

Kiểm tra kỹ thuật:
- 043: Cơ chế two-tier bulkhead (global + per-client Semaphore), thứ tự acquire client-first tránh hold-and-wait/starvation, xử lý interrupt đúng trong acquire (release client permit nếu global acquire fail), release ngược thứ tự. Test deterministic với CountDownLatch, kiểm tra permit leak qua 2 đợt. ✓
- 044: Structured concurrency lồng nhau trên Java 17 (ExecutorService riêng mỗi scope, deadline chung, Future.get(timeout), cancel(true), shutdownNow). Lỗi cháu lan lên cha qua ExecutionException. Test cover: flat, nested, error propagation, timeout, empty, nested timeout. ✓

Markup: đúng chuẩn ({{code}}, ###, ~~~java/text, > Senior tip). Không có backtick hay `${` trong template literal. Không có chữ nước ngoài lẫn vào.

Validation: `node scripts/validate.js` → OK. `node scripts/test-lessons.js` → 562/562 pass. `node scripts/build-light-index.js` → OK.

Không có lỗi kiến thức cần sửa.
