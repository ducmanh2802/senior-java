# T4023R — Fact-check nội dung mới của T4023

Status: DONE
Agent: opencode
Owns: `js/data/quiz-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4023 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Reviewed all 10 new questions (qz-db-038 through qz-db-047) in quiz-spring.js. All questions are technically correct:

- qz-db-038: Statistics stale causing wrong cardinality estimates - CORRECT
- qz-db-039: Covering index INCLUDE clause (non-key columns, index only scan) - CORRECT
- qz-db-040: Serializable error due to write skew (SSI) - CORRECT
- qz-db-041: Autovacuum skipped due to DDL lock (AccessExclusiveLock) - CORRECT
- qz-db-042: Expression index for lower(email) - CORRECT
- qz-db-043: Deadlock detection local only, victim is newer transaction - CORRECT
- qz-db-044: HikariCP prepared statement cache per-connection, lost on eviction - CORRECT
- qz-db-045: Partition pruning with RANGE works, 1 partition scanned - CORRECT
- qz-db-046: Logical replication slots keep WAL, initial copy runs parallel - CORRECT
- qz-db-047: pg_stat_statements percentage calculation (25%) - CORRECT

No markup errors (no backticks, no ${ issues), no foreign language mixing. Validation passes for new content (pre-existing lab file error unrelated). check-owned: OK.
