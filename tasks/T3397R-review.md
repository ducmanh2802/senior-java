# T3397R — Fact-check nội dung mới của T3397

Status: DONE
Agent: opencode
Owns: `js/data/labs-review.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3397 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
**lab-review-002 (VNPAY RestClient retry):**
- Fixed `ThreadFactoryBuilder` (Guava) → standard JDK `ThreadFactory` implementation using `AtomicInteger`
- Added missing `VnpayServerException` class definition
- Fixed `campagna Tết` (Italian) → `chiến dịch Tết` (Vietnamese)
- Fixed hint: method `callVnpayInternal` is `public`, not `private/internal`
- Fixed `onStatus` handler: `response.getBody().readAllBytes()` with `StandardCharsets.UTF_8` instead of incorrect `response.getBody()`

**lab-review-003 (Orders 50M rows migration):**
- Fixed backfill pseudocode: DO block cannot commit per batch → replaced with Java application code using `@Transactional(propagation = REQUIRES_NEW)` and batch loop with `Thread.sleep(100ms)`
- Fixed partial index migration: `DROP INDEX` is not CONCURRENTLY in PostgreSQL → corrected order: create new partial index CONCURRENTLY first, then `DROP INDEX` old index
- Updated review comment to reflect: backfill must run as Java job (not DO block), partial index creation order fixed
