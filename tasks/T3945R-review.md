# T3945R — Fact-check nội dung mới của T3945

Status: DONE
Agent: opencode
Owns: `js/data/lessons-collections.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3945 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review nội dung mới của T3945 trong `js/data/lessons-collections.js` (bài mới: lesson-collections-026, lesson-collections-027).

Không có lỗi kiến thức cần sửa. Các điểm đã kiểm tra:
- lesson-collections-026 (TreeMap + java.time/DST): ngày giờ DST 2026 (US 8/3, 1/11; EU 29/3, 25/10) đúng, chuyển Instant↔ZonedDateTime đúng, gap/overlap và getValidOffsets đúng, subMap bán mở [from, to) đúng, thuật toán tìm khung trống đúng (kèm tests 8/8 pass), exercises hoursInDay/dstKind đúng (tests 8/8 pass).
- lesson-collections-027 (Iterator fail-fast/modCount): cơ chế modCount/expectedModCount, iterator.remove, stream không sửa gốc, removeIf O(n) không shrink capacity, Arrays.asList ném UnsupportedOperationException, dedupeConsecutive bằng iterator — đều đúng (tests 7/7 + 9/9 pass).
- Markup/template literal: không backtick, không `${` trôi, các block `~~~java`/`~~~text` hợp lệ.
- related của lesson-026 (collections-004/011/015/017/024) đều tồn tại.
- `node scripts/validate.js` → OK.
- `node scripts/build-light-index.js` → index-light.js đã tái sinh.
- `node scripts/test-lessons.js lesson-collections-026` và `lesson-collections-027` → pass toàn bộ test case.