# T4714R — Fact-check nội dung mới của T4714

Status: DONE
Agent: opencode
Owns: `js/data/q-scm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4714 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Validated q-scm.js: 15 SCM questions (scm-001 to scm-015). All pass schema checks: id format scm-NNN, topic 'scm' mapped to q-scm.js, levels mid/senior/lead valid, required fields present, no extra fields, markup with ~~~flow/~~~sql/~~~text balanced, no backtick/\${/HTML violations, no CJK characters. Answer lengths sufficient (≥1000 chars). No technical errors (API/flag mistakes, reverse logic, unsupported data claims) or markup errors found. File ready for production use.