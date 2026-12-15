# T3765R — Fact-check nội dung mới của T3765

Status: DONE
Agent: opencode
Owns: `js/data/q-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3765 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Đã fact-check toàn bộ nội dung MỚI của T3765 trong `js/data/q-sql.js` (6 đoạn "Trả lời mẫu khi phỏng vấn" của sql-075 → sql-080) theo chuẩn PostgreSQL 15.
- Lỗi đã sửa (1 lỗi, theo từng id):
  - `sql-077`: chữ nước ngoài lẫn vào — "một transaction victime" → "một transaction victim" (victim là thuật ngữ dùng trong toàn bộ câu hỏi này và các câu deadlock khác trong file).
- Không có lỗi kiến thức nào khác trong phần mới: các khẳng định về EXPLAIN (ANALYZE, BUFFERS)/misestimate/temp spill (sql-075), leftmost prefix và `idx_scan = 0` (sql-076), `deadlock_timeout` mặc định 1s + SQLSTATE 40P01 + retry (sql-077), SKIP LOCKED vs NOWAIT và sweeper (sql-078), autovacuum scale_factor 0.2/VACUUM FULL/`age(relfrozenxid)` (sql-079), double-entry kèm FOR UPDATE theo id, optimistic lock bằng `version`/affected rows và reversal (sql-080) đều đúng, không đổi văn phong hay nội dung ở HEAD.
- Nghiệm thu: `node --check js/data/q-sql.js` OK; `node scripts/validate.js` → `OK — không có lỗi.` (cảnh báo còn lại thuộc q-frontend.js/path.js/related-index.js/search-index.js, có sẵn từ trước và ngoài phạm vi file sở hữu); `node scripts/check-owned.js tasks/T3765R-review.md` → `check-owned: OK (js/data/q-sql.js)`.
