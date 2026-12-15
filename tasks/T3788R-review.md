# T3788R — Fact-check nội dung mới của T3788

Status: DONE
Agent: opencode
Owns: `js/data/q-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3788 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- sql-081 (q-sql.js:7429): sửa "không support global unique index" → "không hỗ trợ global unique index" (chữ nước ngoài lẫn vào).
- sql-083 (q-sql.js:7644): xóa "(PG 15+)" kèm "partial unique index" — partial unique index đã tồn tại trước PG 15, không gắn version sai.
- Các phần khác của T3788 (sql-082, 084–090: tiền NUMERIC/BIGINT + rounding, partition key trong PK, FK tới partitioned table PG 12+, audit table/GDPR, MVCC Oracle ORA-01555 vs PG bloat, SKIP LOCKED job queue, sequence/IDENTITY batch insert, isolation level 40001/SSI, partition pruning, thiết kế index) đã kiểm tra kỹ thuật đúng chuẩn Java 17/21 + PostgreSQL 15, không sửa thêm.
- node scripts/validate.js → OK. node scripts/check-owned.js → OK.
