# T3839R — Fact-check nội dung mới của T3839

Status: DONE
Agent: opencode
Owns: `js/data/q-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3839 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review 10 câu hỏi được sửa trong T3839 (sql-111 đến sql-126). Tất cả các bổ sung kỹ thuật đều ĐÚNG:
- sql-111: Nhấn mạnh partition không tự làm query nhanh, chỉ giúp đọc ít dữ liệu; kiểm tra pruning bằng EXPLAIN
- sql-112: Gộp nhiều window function cùng CTE để chia sẻ sort, tie-break bằng PK
- sql-119: Tie-break bằng PK trong ORDER BY, bọc window function trong CTE vì PG không cho phép window function ở WHERE
- sql-120: Chi tiết OFFSET O(n), hybrid approach (OFFSET trang đầu, keyset trang sâu), cache count Redis/estimate pg_class.reltuples
- sql-121: DETACH PARTITION CONCURRENTLY, FK chặn DETACH, ép kiểu phá pruning, PK chứa partition key, >100 partition làm planner chậm, pg_partman
- sql-122: RANGE INTERVAL chỉ dùng được với timestamp/date/numeric; test case ngày không có dữ liệu
- sql-123: Cursor opaque cho phép đổi sort order không break client cũ; materialized view cho total pages chính xác
- sql-124: Sub-partitioning chỉ giá trị khi có 2 pattern truy vấn trực giao (time-series + per-entity)
- sql-125: ROW_NUMBER cho 'đúng N dòng', RANK cho 'top N cho phép hòa', DENSE_RANK cho 'top N distinct giá trị'
- sql-126: OFFSET O(n) = đọc 100k index entries ~200ms-4s; keyset O(log n) ~10-20ms; materialized view/search engine cho jump to page

Không có lỗi kỹ thuật, không có ký tự nước ngoài, markup hợp lệ. validate.js và check-owned.js đều OK.
