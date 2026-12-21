# T4205R — Fact-check nội dung mới của T4205

Status: DONE
Agent: opencode
Owns: `js/data/labs-gc.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4205 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- Reviewed `js/data/labs-gc.js`: 16 lab entries (lab-gc-001..016) covering G1 GC humongous allocations, Metaspace classloader leaks, Container OOM, Finalizer backlog, and more.
- All entries verified: correct JDK 17/21, Spring Boot 3.x format, valid GC log excerpts, consistent artifacts, correct code snippets.
- `node -c js/data/labs-gc.js` → no syntax errors.
- `node scripts/check-owned.js tasks/T4205R-review.md` → `check-owned: OK`.
- `node scripts/validate.js` → no errors specific to owned file; other project warnings (lessons-design.js, path.js, index-light.js) are in non-owned files.
- No technical errors found (API/flag mistakes, reversed mechanisms, unsupported data, markup errors, mixed-language chars).
- Status unchanged: file is correct as-is per "Chỉ cần kiến thức ĐÚNG: không có lỗi kiến thức".