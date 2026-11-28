# T2944R — Fact-check nội dung mới của T2944

Status: DONE
Agent: opencode
Owns: `js/data/labs-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2944 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check 2 bài MỚI của T2944 (lab-sql-066, lab-sql-067). Sửa các lỗi kỹ thuật sau (không đổi văn phong/bố cục/độ dài):

**lab-sql-066 (thống kê lỗi thời → Nested Loop sai):**
- Nhầm "outer trả về 1,8 triệu": outer thực tế là `category` (42 dòng); 1,8 triệu là KẾT QUẢ JOIN (Nested Loop output). Sửa ở scenario, câu hỏi 1, hint 2, `answer` (Tóm tắt + Nguyên nhân gốc + Dẫn chứng).
- EXPLAIN tự mâu thuẫn: Nested Loop `rows=120` (ước lượng) nhưng Index Scan inner `rows=42857` (ước lượng) → 42×42857 ≈ 1,8M chứ không ra 120. Sửa inner Index Scan thành `rows=3` (ước lượng, 42×3≈126≈120) + hạ cost `0.43..0.71`; Nested Loop cost `0.43..31.2` cho khớp. `actual rows=42857 loops=42` giữ nguyên.
- Actual time inner `19.876` mâu thuẫn với Nested Loop `835102.3 ms` (42×19.876≈835ms). Sửa inner actual time `0.019..19883.4` (42×19883.4≈835102.3).
- Câu "1,8 triệu × 42.857 = 77 triệu lần đọc buffer" sai (vừa sai số vừa sai khái niệm) → sửa thành 42×42.857≈1,8 triệu dòng join, ~1,84 triệu buffer (shared hit=1842117).

**lab-sql-067 (idle in transaction → bloat):**
- Mâu thuẫn dòng thời gian: pg_stat_activity chụp 08:30 nhưng session 6h12m (từ 02:00) đã ROLLBACK lúc 08:12:47 → không thể còn "idle in transaction" lúc 08:30. Sửa header activity → 08:12:47 (age 06:12:47 khớp start 02:00), tables → 08:12:40 (trước rollback).
- `last_autovacuum 08:25` mâu thuẫn (sau khi horizon đã clear lúc 08:12 thì vacuum phải thu hồi được). Sửa last_autovacuum orders → 07:55:01, order_item → 07:56:14 (chạy khi horizon còn bị giữ); cập nhật Dẫn chứng trong `answer`.

**Không sửa** (đúng rồi): MVCC/xmin horizon, VACUUM FULL chỉ tạm thời, pg_terminate_backend, idle_in_transaction_session_timeout, spring.jpa.open-in-view=false, pg_repack, per-table autovacuum_analyze_scale_factor, ANALYZE/enable_nestloop.

**Nghiệm thu:** `node --check js/data/labs-sql.js` OK. `node scripts/validate.js`: KHÔNG có lỗi nào ở labs-sql.js. (Validator còn 2 lỗi ở `lessons-concurrency.js` lesson-035/036 body < 2500 ký tự — file của task khác T2939 đang làm dở, KHÔNG thuộc quyền sở hữu của task này nên không sửa theo luật 3 AGENTS.md.)
