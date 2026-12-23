# T4323R — Fact-check nội dung mới của T4323

Status: DONE
Agent: opencode
Owns: `js/data/q-patterns.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4323 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- Kiểm tra `git diff HEAD -- js/data/q-patterns.js`: 6 câu sửa chữa kỹ thuật (rollbackFor checked exception, Stack extends Vector, final Template Method, v.v.) đều đúng. Không có lỗi kỹ thuật cần sửa trong file sở hữu.
- `node scripts/check-owned.js tasks/T4323R-review.md` → OK.
- `node scripts/validate.js` có 1 lỗi ở `q-primer.js` (ký tự Hàn "을") thuộc file không sở hữu — không chỉnh sửa theo luật 3.
