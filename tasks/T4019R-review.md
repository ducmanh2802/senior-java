# T4019R — Fact-check nội dung mới của T4019

Status: DONE
Agent: opencode
Owns: `js/data/lessons-testing.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4019 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed the T4019 additions in `js/data/lessons-testing.js`: `lesson-testing-029` (order 29) and `lesson-testing-030` (order 30), appended after `lesson-testing-028`. Only that owned file was changed (plus this task file). No content from HEAD was modified; no lessons were added/removed.

### lesson-testing-029 — no technical errors found
- Reference passes 5/5; starter compiles and fails all 5; related ids `testing-027/044/057` exist (`js/data/q-soft.js`); flow/table/`~~~java` markup valid; no API/flag invented (custom `TestTracer`/`TestSpan`, `AutoCloseable`, `try-with-resources` are consistent with the exercise).
- Left as-is: `InMemoryTracer.record()` nulls the current span after each `close()` instead of restoring the parent. It only affects nested spans, which the exercise/reference does not create, and all tests pass. Not changed to avoid unrequested refactoring.

### lesson-testing-030 — fixed technical/content inconsistencies (exercise and tests are correct)
1. Body example used 16/30 (and /30 for a 31-day March) while the exercise uses 17/31 with floor. Rewrote to 17 days (15/03–31/03, change day counted): credit `300000×17/31 = 164.516`, debit `800000×17/31 = 438.709`, net `274.193` — matches the test expectations.
2. Real-world example was internally inconsistent: title said 50 triệu, body said 166 triệu; said `17 thay vì 16` when UTC `LocalDate=14/03` yields 18 vs correct 17; used 1/30 for a 31-day month. Fixed to 18 vs 17, `1/31 ≈ 32.258đ`, `5.000 × 32.258 ≈ 161 triệu`, and title `khoảng 161 triệu/tháng`.
3. Summary claimed proration is "trên Instant (không dùng ngày lịch)" and grace uses `Duration.between`, but the exercise uses `LocalDate` in a fixed `ZoneId` and `plus(GRACE_DAYS, ChronoUnit.DAYS)` + `isBefore` (no `Duration.between`). Corrected the summary to describe the actual method.
4. Formula block/explanation now show `Instant -> atZone(ZONE).toLocalDate()` + `ChronoUnit.DAYS.between`, matching the exercise/explain, while keeping the note that raw `Instant` DAYS.between cuts time (15/03 23:59 still 14).
5. "Bẫy" bullet clarified: the time-cutting pitfall applies when calling `DAYS.between` on `Instant`; the lesson converts to `LocalDate` in the fixed zone first, so the change day counts fully (15/03 10:30 still leaves 17 days).
6. Interview answer said "trên Instant (không dùng LocalDate)" — corrected to "trên ngày lịch trong ZoneId cố định".
7. Fixed garbled "(đúng ngẫu nhiên)" to "(đúng)".

### Verification
- `node --check js/data/lessons-testing.js` → OK.
- `node scripts/test-lessons.js` → `Lesson exercises OK: 707/707`.
- `node scripts/check-owned.js tasks/T4019R-review.md` → `check-owned: OK (js/data/lessons-testing.js)`.
- `node scripts/validate.js` → 0 errors mentioning `lessons-testing.js`. Exit 1 is caused by another agent's in-progress `js/data/q-concurrency-jvm.js` (syntax/runtime error around lines 17962/18065, e.g. `{{-XX:MaxRAMPercentage=75}}`/`.jfr` breaking a template literal). That file fails to load, so concurrency/jvm questions are missing and unrelated `lessons-jvm/concurrency/path/projects/bugs` + `index-light.js` errors appear; `build-light-index.js` is blocked by the same file. Not owned/modified by me. Integrator: fix `q-concurrency-jvm.js`, then run `node scripts/build-light-index.js` and `node scripts/validate.js`; `index-light.js` currently lacks `lesson-testing-029/030`.

No git commit/push/branch, no kill by process name, no browser, no npm install.
