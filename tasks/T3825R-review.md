# T3825R — Fact-check nội dung mới của T3825

Status: DONE
Agent: opencode
Owns: `js/data/lessons-testing.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3825 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check xong 2 bài mới của T3825 trong `js/data/lessons-testing.js` (`lesson-testing-027`, `lesson-testing-028`). Đã đối chiếu: thẻ test Stripe 4242…/4000…0002, mặc định Mockito trả `null` cho enum khi chưa stub (`ReturnsEmptyValues`), `thenAnswer`/`getArgument(0)`, mốc `Instant` tương đương `2026-03-02T06:00:00+07:00` = `2026-03-01T23:00:00Z`, số phút giao khoảng (240/480/30) và tham chiếu bài 013 + các `related` — đều đúng, không sửa.

Lỗi đã sửa (chỉ trong phần mới của T3825, không đụng nội dung HEAD):
- `lesson-testing-028` (body): `{{before(end)}}` / `{{!after(end)}}` → `{{isBefore(end)}}` / `{{!isAfter(end)}}`. `Instant` không có method `before`/`after` (đó là của `java.util.Date`), bài lại dạy `Instant` nên để tên bịa sẽ gây hiểu lầm API.
- `lesson-testing-027` (prompt bài tập): `{{\'attempts\'}}` → `{{attempts}}`. Dấu nháy thừa khiến prompt hiển thị `'attempts'` thay vì tên trường `attempts`.

Kiểm chứng:
- `node scripts/test-lessons.js lesson-testing-027` → RESULT 5/5; `lesson-testing-028` → RESULT 5/5; chạy toàn bộ `node scripts/test-lessons.js` → OK 682/682.
- `node scripts/check-owned.js tasks/T3825R-review.md` → `check-owned: OK`.
- `node scripts/validate.js`: 0 lỗi thuộc `lessons-testing.js`. Validate toàn cục vẫn đỏ do file của agent khác đang sửa dở trong worktree dùng chung (`lessons-aws.js`, `path.js`: `related` trỏ tới câu `aws-*` chưa tồn tại) và `index-light.js` cũ — ngoài phạm vi sở hữu của task này; `bash scripts/verify-staged.sh HEAD` → OK, xác nhận các lỗi đó có từ thay đổi chưa commit của người khác chứ không do task này. Integrator chạy `node scripts/build-light-index.js` khi tích hợp.
