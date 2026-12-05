# T3204R — Fact-check nội dung mới của T3204

Status: DONE
Agent: opencode
Owns: `js/data/q-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3204 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check 2 câu mới của T3204 (sql-125, sql-126). Nội dung còn lại đúng kỹ thuật (ROW_NUMBER/RANK/DENSE_RANK, tie-break, OFFSET vs keyset, index, work_mem, planner) — không sửa.

Lỗi đã sửa:
- sql-125 (mục "Hiệu năng và index"): câu "Planner dùng Index Scan, không sort. ... window function sort theo partition" tự mâu thuẫn (nói ngược về việc có sort hay không). Đã sửa thành: index (customer_id, amount DESC, id DESC) khớp ORDER BY nên Index Scan không cần Sort; CHỈ khi thiếu index thì window function mới phải sort theo partition (tốn RAM, tăng work_mem). Đúng cơ chế PostgreSQL.

Không sửa nội dung đã có ở HEAD, không thêm/xoá mục.

Nghiệm thu: `node scripts/validate.js` KHÔNG in "OK" vì worktree dùng chung đang có lỗi từ file của agent khác (lessons-microservices.js: lesson-microservices-033; lessons-nextjs.js: lesson-frontend-001..006 track sai file) — KHÔNG thuộc quyền sở hữu của task này. `bash scripts/verify-staged.sh HEAD` → "verify: OK" (HEAD sạch), xác nhận lỗi không có sẵn ở HEAD và không do q-sql.js. File sở hữu q-sql.js: `node --check` OK, không có lỗi validate nào cho q-sql.
