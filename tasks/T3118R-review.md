# T3118R — Fact-check nội dung mới của T3118

Status: DONE
Agent: opencode
Owns: `js/data/labs-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3118 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review 2 lab mới (lab-sql-078, lab-sql-079) trong js/data/labs-sql.js:

**lab-sql-078** (Tắt autovacuum cho bảng nóng): Kỹ thuật đúng — `autovacuum_enabled=false` ở cấp bảng tắt CẢ vacuum LẪN analyze, statistics đóng băng 2 tháng, MCV thiếu PENDING_SETTLE khiến planner ước lượng 120 rows thay vì 1.8M, chọn Nested Loop lặp 1.8M lần. Sửa: bật lại autovacuum + ANALYZE, dài hạn tune `autovacuum_analyze_scale_factor/threshold` thay vì tắt. Số liệu nhất quán (n_dead_tup 9.12M ~20%, last_analyze 27/07, reloptions xác nhận).

**lab-sql-079** (Autovacuum bị throttle cost limit): Kỹ thuật đúng — autovacuum chạy (412 lần/ngày) nhưng bị throttle bởi `cost_delay=2ms, cost_limit=200` (mặc định), throughput ~1.850 tuple/s < 2.000 tuple/s sinh ra, n_dead_tup dao động 6–7M không về 0. VACUUM FULL chỉ tạm, tăng scale_factor không giải quyết được gốc. Sửa: `ALTER TABLE orders SET (autovacuum_vacuum_cost_delay=0, autovacuum_vacuum_cost_limit=2000)`, tăng worker, giảm churn. Số liệu nhất quán (pg_stat_progress_vacuum phase vacuuming indexes, num_dead_tuples=162k, 5 lần chụp n_dead_tup 6.84–7.02M).

Không có lỗi kỹ thuật, markup, hay từ ngữ lẫn. `node scripts/validate.js` → OK.
