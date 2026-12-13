# T3456R — Fact-check nội dung mới của T3456

Status: DONE
Agent: opencode
Owns: `js/data/labs-sql-2.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3456 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

T3456 thêm 4 lab mới (lab-sql-090, 091, 092, 093) vào js/data/labs-sql-2.js. Đã review kỹ thuật từng lab:

- lab-sql-090 (partition pruning, event_ts::date): chính xác. Cast lên cột khóa phân vùng làm hỏng pruning; cast lên hằng số/tham số thì không.
- lab-sql-091 (PgBouncer transaction pooling, prepared/SET/temp table): chính xác. Trạng thái session backend không đi qua transaction; max_prepared_statements=0 không re-prepare; prepareThreshold=0 của pgjdbc tắt named prepared client-side.
- lab-sql-092 (OFFSET lớn, seek method): chính xác. OFFSET quét + loại bỏ OFFSET dòng; seek method với ROW constructor chỉ đọc LIMIT dòng.
- lab-sql-093 (COUNT(*) chậm, reltuples/bảng đếm): chính xác. COUNT(*) phải quét toàn bộ; reltuples ước lượng <5ms; counter table cập nhật cùng transaction.

validate.js không báo lỗi cho labs-sql-2.js. Không có backtick/${ trong template literal. Không có lỗi kỹ thuật, markup, hay chữ nước ngoài lẫn vào cần sửa.
