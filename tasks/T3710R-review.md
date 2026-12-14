# T3710R — Fact-check nội dung mới của T3710

Status: DONE
Agent: opencode
Owns: `js/data/q-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3710 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi. Hai câu trả lời phỏng vấn được sửa (sql-051 ON CONFLICT, sql-052 MVCC/VACUUM) đều chính xác kỹ thuật hơn bản gốc: thuật ngữ chính xác hơn (wait-for-commit-then-recheck, xmax=0 nghĩa là tuple vừa insert, VACUUM không dọn tuple mới hơn horizon, theo dõi age(relfrozenxid) cho wraparound), bổ sung chi tiết quan trọng (idempotency key tầng ứng dụng, partial index predicate WHERE, deadlock do thứ tự ngược, pg_repack cho index bloat). Validation pass, check-owned pass.
