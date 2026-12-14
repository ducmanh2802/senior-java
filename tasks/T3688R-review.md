# T3688R — Fact-check nội dung mới của T3688

Status: DONE
Agent: opencode
Owns: `js/data/q-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3688 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Reviewed all new SQL questions (sql-042 through sql-101, ~60 questions) added by T3688. Validation passes for q-sql.js (node scripts/validate.js → OK). Check-owned passes (check-owned: OK). No technical errors found in the new content — all PostgreSQL mechanisms (MVCC, VACUUM, locking, isolation levels, partitioning, indexes, query optimization, bulk load, upsert, deadlock, timeouts, advisory locks, ledger design, etc.) are correctly described. Markup syntax is valid with no foreign characters in the new SQL questions. Note: validation reports pre-existing errors in q-concurrency-jvm.js (Chinese characters) unrelated to this task.
