# T3942R — Fact-check nội dung mới của T3942

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3942 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi kỹ thuật trong nội dung mới (git diff HEAD -- js/data/q-spring-data.js): 10 hunk sửa đáp án db-topic (mức isolation, EXPLAIN ANALYZE, deadlock, phân trang keyset, sharding/replication/partitioning, HikariCP, expand/contract migration, SQL vs NoSQL, FOR UPDATE SKIP LOCKED, Oracle vs PostgreSQL). Tất cả đúng về cơ chế, cờ, mặc định, số liệu (40001 serialization_failure, deadlock_timeout 1s, 40P01/1213, READ UNCOMMITTED…); không có API/flag bịa, cơ chế nói ngược, số liệu vô căn cứ. Không lỗi markup (giữ trong template literal, không backtick/`${`), thuật ngữ tiếng Anh giữ nguyên theo AGENTS.md. Không chỉnh văn phong, không thêm/xoá mục, không sửa nội dung đã có ở HEAD. validate.js → OK, check-owned: OK.