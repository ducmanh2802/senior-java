# T3206R — Fact-check nội dung mới của T3206

Status: DONE
Agent: opencode
Owns: `js/data/q-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3206 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review toàn bộ nội dung mới của T3206 trong `js/data/q-sql.js` (các block diff tại sql-026..sql-122+: trả lời mẫu autocommit, UNION/partitioning, upsert, counter hoá đơn, bảng giá temporal, MVCC Oracle vs PostgreSQL, SKIP LOCKED + Java code claim job, sequence allocationSize, isolation level, partitioning detail, deadlock log, retry strategy, window function, keyset pagination, partitioning kho giá).

Lỗi kỹ thuật đã sửa:
- sql-088 (`js/data/q-sql.js:8093`): REPEATABLE READ viết "snapshot tại BEGIN" — sai với PostgreSQL (snapshot lấy tại câu truy vấn đầu tiên của transaction, không phải lúc BEGIN). Sửa thành "snapshot lấy tại câu truy vấn đầu tiên của transaction".
- sql-088 (`js/data/q-sql.js:8095`): "Throughput thấp hơn READ COMMITTED 20-40%" — con số bịa, vô căn cứ. Bỏ con số, giữ "Throughput thấp hơn READ COMMITTED, nhiều conflict hơn".

Các block mới còn lại đã đánh giá đúng kỹ thuật (PostgreSQL 15 / MySQL InnoDB / Hibernate 6 / Spring Boot 3), markup hợp lệ (không backtick, không `${`, bảng cột đồng đều), không thêm/xoá mục, không sửa nội dung đã có ở HEAD.

validate.js: q-sql.js không báo lỗi. Lỗi còn lại trong worktree (lessons-nextjs.js track file, path.js coverage, related-index.js cũ) do agent khác sửa trước, ngoài quyền sở hữu T3206R; `scripts/verify-staged.sh HEAD` vẫn OK.
