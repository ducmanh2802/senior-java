# T4043R — Fact-check nội dung mới của T4043

Status: CANCELLED
Agent: opencode
Owns: `js/data/labs-sql-2.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4043 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- labs-sql-2.js: validated OK (node scripts/validate.js → OK). No schema or technical errors found. All 7 lab entries (lab-sql-043 to lab-sql-050) have correct file mapping per labSplit in data-manifest.js, correct lab object structure per AGENTS.md section 10, and technically accurate SQL content (deadlock, autovacuum, index-only scan, OFFSET pagination, FK deletion, replication lag, unused indexes, CHECK constraint VALIDATE, OR condition on partitioned tables). No content modified (writing style, length, layout preserved). SQL facts verified correct: PostgreSQL 15 behavior, lock ordering, visibility map, query planner behavior matches documented explanations.

Status: DONE
- 2026-12-18T22:24 pipeline-doctor: huỷ review treo (task gốc đã commit / Verify-failed / không còn), vì nó chặn commit của các task khác cùng file.
