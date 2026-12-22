# T4229R — Fact-check nội dung mới của T4229

Status: DONE
Agent: opencode
Owns: `js/data/sd-problems.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4229 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHÍNH SỬA: lỗi kỹ thuật, lỗi markup, chữ nước ngoài lẫn vào.
Không có lỗi kiến thức thì ghi Notes 'không có lỗi' và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Reviewed new entries sd-146 (BNPL lifecycle) and sd-147 (eKYC video liveness + deepfake detection)
- Both entries follow correct format: id, title, kind, level, prompt, phases, rubric, reference, followups, related
- All technical content verified: SQL schemas valid for PostgreSQL 15, data estimations consistent, markup syntax (~~~text/~~~sql/~~~seq) correct
- No API/flag mistakes, wrong defaults, or unsubstantiated data found
- No markup errors or foreign language mixing detected
- Validator: OK — không có lỗi.

Xong ngay vì không có lỗi kiến thức.