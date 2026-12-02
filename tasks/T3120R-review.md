# T3120R — Fact-check nội dung mới của T3120

Status: DONE
Agent: opencode
Owns: `js/data/lessons-jpa.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3120 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi kiến thức. Đã fact-check toàn bộ nội dung MỚI (lesson-jpa-033 "Collection dirty checking, orphanRemoval và cascade" và lesson-jpa-034 "Pessimistic locking: SELECT FOR UPDATE, deadlock...") so với Java 17 / Spring Boot 3.x / Hibernate 6 / PostgreSQL 15:
- Snapshot collection (tham chiếu, không deep copy), PersistentBag/Set/List, orphanRemoval vs cascade REMOVE, owning side (mappedBy inverse) quyết định FK, @OrderColumn sinh UPDATE position, @Modifying(clearAutomatically=true) + bulk DELETE, equals/hashCode theo field nghiệp vụ trên Set — đều đúng.
- LockModeType (PESSIMISTIC_READ/WRITE/FORCE_INCREMENT, OPTIMISTIC/FORCE_INCREMENT), SELECT ... FOR UPDATE / FOR SHARE (PG) / LOCK IN SHARE MODE (MySQL), lock_timeout (PG) / innodb_lock_wait_timeout (MySQL), PessimisticLockException (subclass LockException) -> CannotAcquireLockException (Spring), deadlock wait-for cycle + victim, retry ở transaction MỚI (rollback-only) — đều đúng.
- Không có backtick/`${`/ký tự CJK trong template literal; markup hợp lệ; id/order nối tiếp; related id có thật.
- `node scripts/validate.js` → OK — không có lỗi.
- `node scripts/test-lessons.js lesson-jpa-033` → 2/2 (reference pass hết, starter biên dịch được & không pass hết).
- `node scripts/test-lessons.js lesson-jpa-034` → 2/2.
Không sửa nội dung (không có lỗi để sửa).
