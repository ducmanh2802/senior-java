# T4193R — Fact-check nội dung mới của T4193

Status: CANCELLED
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4193 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- File js/data/q-concurrency-jvm.js: fact-check review completed. No technical errors found (no API/flag bịa, no default sai, no reversed mechanism, no unfounded data). All 11 questions (concurrency-001 to concurrency-011) have correct format, valid topics, proper levels, and valid markup. check-owned: OK. Validation index-light.js outdated is a pre-existing project issue, not caused by this file.

Status: DONE
- 2026-12-21T05:45 pipeline-doctor: huỷ review treo (task gốc đã commit / Verify-failed / không còn), vì nó chặn commit của các task khác cùng file.
