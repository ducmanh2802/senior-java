# T4711R — Fact-check nội dung mới của T4711

Status: DONE
Agent: opencode
Owns: `js/data/lessons-autotest.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4711 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Reviewed `git diff HEAD -- js/data/lessons-autotest.js`: T4711 chỉ thêm `lesson-autotest-016` (trace/CI) và `lesson-autotest-017` (test data/isolation); HEAD có 15 bài, working tree 17. Không sửa mục có sẵn, không thêm/bớt mục.
- 016 — sửa typo `durationMsms` → `durationMs` trong prompt bài tập `TraceAnalyzer`; sửa hint regex: `|` là alternation ngoài class, đặt trong `[|]` để thành literal (câu cũ nói sai "dấu gạch đứng là ký tự đặc biệt").
- 017 — sửa số liệu không khớp: `57 lỗi/đêm` → `khoảng 49 lỗi/đêm` (340/7 ≈ 343); `gần 45.000 bản ghi rác` → `gần 700` (3.200 × 1,5% × 14 ≈ 672); làm rõ "mỗi lần tạo và mỗi lần xóa tốn khoảng 90 ms" (120 × 2 × 90 ms ≈ 22 s). Bỏ cách nói `MultipleFailuresError` cho cặp lỗi test + `@AfterEach` (JUnit 5 báo lỗi cleanup kèm lỗi test, cleanup thường là suppressed) ở cả body và câu check 3.
- Kiểm tra: `node --check` OK; `test-lessons.js` 016 và 017 `RESULT 4/4`, 3 lần chạy mỗi bài OK; `check-owned: OK`. `validate.js` còn 2 lỗi chỉ trong `lessons-osnet.js` (024/025) — file không thuộc quyền sở hữu này (verify-staged HEAD OK), không sửa.
