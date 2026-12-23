# T3224R — Fact-check nội dung mới của T3224

Status: DONE
Agent: opencode
Owns: `js/data/quiz-autotest.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3224 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed toàn bộ nội dung mới của T3224 so với HEAD (`git diff HEAD -- js/data/quiz-autotest.js`): 25 id — 036, 038, 040, 041, 042, 043, 044, 045, 046, 047, 048, 049, 050, 051, 052, 053, 057, 058, 059, 063, 064, 067, 069, 070, 071. Chỉ `options`/`explain` bị đổi; `id`, `answer`, `level`, `multi` giữ nguyên; không thêm/xoá mục.

Sửa 1 lỗi kỹ thuật:
- **qz-autotest-038** (@BeforeAll/Testcontainers): option 3 và bullet explain nói sai cơ chế "field non-static → mỗi test tạo container mới". Trong JUnit 5, `@BeforeAll` phải static (trừ khi dùng `@TestInstance(PER_CLASS)`); field non-static mà không PER_CLASS là lỗi biên dịch, không phải mỗi test tạo container; nếu dùng PER_CLASS thì chỉ một instance/class (vẫn chia sẻ container). Đã sửa option 3 thành "...field non-static (không PER_CLASS), nên mỗi test vẫn tạo container mới" và bullet explain giải thích đúng: "@BeforeAll phải static (trừ @TestInstance(PER_CLASS)); field non-static mà không PER_CLASS là lỗi biên dịch... Nếu dùng PER_CLASS thì chỉ một instance/class...". Các id còn lại (036, 040, 041, 042, 043, 044, 045, 046, 047, 048, 049, 050, 051, 052, 053, 057, 058, 059, 063, 064, 067, 069, 070, 071) không có lỗi kiến thức, markup, backtick/`${` hay ký tự Trung/Nhật/Hàn/Arab lẫn vào; không sửa để giữ đúng quy tắc "không chỉnh độ dài/văn phong".

Kiểm tra:
- `node --check js/data/quiz-autotest.js` → OK.
- `node scripts/validate.js js/data/quiz-autotest.js` → `OK — không có lỗi.`
- `node scripts/check-owned.js tasks/T3224R-review.md` → `check-owned: OK`.
- Không chạy `build-light-index.js`: file chỉ lưu id/topic/level, và 038 không đổi topic/level; không cần regenerate. Không commit.

Lưu ý (không thuộc sở hữu): `node scripts/validate.js` toàn repo vẫn còn 3 lỗi trong `js/data/lessons-spring.js` (uncommitted của agent khác): `lesson-spring-043` flow label 41 ký tự (tối đa 40), `lesson-spring-044.exercises[0]` thiếu `explain`, `lesson-spring-044.body` có ký tự "배경". Không sửa file này; đề xuất như T3224 Notes (rút nhãn ≤40, bổ sung explain, thay "배경" bằng tiếng Việt).
