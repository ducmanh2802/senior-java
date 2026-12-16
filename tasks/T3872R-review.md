# T3872R — Fact-check nội dung mới của T3872

Status: DONE
Agent: opencode
Owns: `js/data/labs-sql-2.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3872 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- lab-sql-108: sửa lỗi cơ chế khóa PostgreSQL — `ADD CONSTRAINT ... CHECK ... VALIDATE` lấy **ACCESS EXCLUSIVE** (khóa cao nhất, cấm đọc và ghi), không phải SHARE ROW EXCLUSIVE; SELECT cũng bị chặn trong toàn quét validate. Sửa lại lý do, artifact pg-locks (mode AccessExclusiveLock + AccessShareLock chờ), dẫn chứng, các bước xử lý, hint, senior tip và rubric item 1/3. Long-term (NOT VALIDATE rồi VALIDATE CONSTRAINT) giữ nguyên — đúng.
- lab-sql-109: không có lỗi kiến thức; sửa chữ lẫn "keep" → "giữ".
- `node scripts/validate.js` → OK. `node scripts/check-owned.js tasks/T3872R-review.md` → OK. Chỉ sửa file sở hữu `js/data/labs-sql-2.js`.
