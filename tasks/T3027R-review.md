# T3027R — Fact-check nội dung mới của T3027

Status: DONE
Agent: opencode
Owns: `js/data/q-remote.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3027 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review 3 câu hỏi mới (remote-067, remote-068, remote-069) do T3027 thêm vào:
- **remote-067**: Design doc async review across timezones — nội dung quy trình/giao tiếp, đúng kỹ thuật, markup hợp lệ.
- **remote-068**: Handling blocked work with other teams — nội dung quy trình/escalation, đúng kỹ thuật, markup hợp lệ.
- **remote-069**: On-call incident handling — bao gồm ví dụ code Java SLF4J logging (LoggerFactory, parameterized logging `{}`, log.error với exception, correlation ID) — **đúng chuẩn Java 17/21**.
- Cả 3 câu hỏi: pass `node --check`, pass `node scripts/validate.js` (không lỗi cho topic remote), tuân thủ markup (không backtick, không `${`, escape đúng), tiếng Việt kèm thuật ngữ Anh.
- Không có lỗi kiến thức cần sửa. Không sửa file khác.
- Lưu ý: `node scripts/build-light-index.js` fail do `sd-problems.js` (line 12572) — file không thuộc sở hữu task này.
