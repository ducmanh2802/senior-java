# T4591R — Fact-check nội dung mới của T4591

Status: DONE
Agent: opencode
Owns: `js/data/q-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4591 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Kiểm tra 3 câu hỏi mới thêm (sql-190, sql-191, sql-192) trong js/data/q-sql.js:
- sql-190 (bind peeking / ACS): cơ chế hard parse peek bind, ACS từ Oracle 11g tạo child cursor, adaptive plan 12c khác ACS, V$SQL / V$SQL_SHARED_CURSOR, DBMS_XPLAN.DISPLAY_CURSOR(..., 'ALLSTATS LAST'), E-Rows/A-Rows/Buffers/A-Time, cursor_sharing FORCE/SIMILAR, SQL Plan Baseline — đúng kỹ thuật, không sửa.
- sql-191 (hint Oracle → DuckDB/Polars): hint là comment Oracle, bị bỏ qua im lặng trên engine mới; cấu hình DuckDB (threads/memory_limit/temp_directory), engine Polars; SQL Plan Baseline có thể giữ kế hoạch cũ sau khi bỏ hint — đúng kỹ thuật, không sửa.
- sql-192 (nạp 2,1 tỷ dòng Oracle → DuckDB): số liệu plan (A-Rows, Starts, Buffers, A-Time, TEMP/spill), partition pruning, keyset (movement_date, id), khoảng nửa mở, transaction read-only/flashback cho snapshot nhất quán, setFetchSize — đúng kỹ thuật, không sửa.
Không tìm thấy lỗi kỹ thuật, markup hay chữ nước ngoài lẫn vào (các thuật ngữ kỹ thuật như bind, plan, cursor, peek, optimizer, partition, pruning, spill giữ tiếng Anh theo AGENTS.md). Số liệu là ví dụ giả định kèm nhãn "Ví dụ", nhất quán trong nội dung.
node scripts/build-light-index.js → OK; node scripts/validate.js → OK; node scripts/check-owned.js tasks/T4591R-review.md → OK.
