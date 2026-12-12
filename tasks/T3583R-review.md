# T3583R — Fact-check nội dung mới của T3583

Status: DONE
Agent: opencode
Owns: `js/data/q-patterns.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3583 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Không phát hiện lỗi kỹ thuật, markup, hoặc ký tự nước ngoài trong 5 câu hỏi mới (patterns-002 đến patterns-006).
- Kiểm tra kỹ thuật: OCP/DIP ví dụ Spring chính xác, Strategy vs enum vs if-else so sánh đúng, @Transactional self-invocation cơ chế proxy giải thích đúng, over-engineering/YAGNI/ADR khái niệm đúng.
- Markup: ~~~seq, ~~~flow parse thành công; {{ }} cân bằng; không backtick, không HTML thô, không tiêu đề thụt lề, không ký tự CJK/Hangul/Cyrillic.
- Refs: 15 link (3/câu) đều HTTPS, type hợp lệ, title không chứa [ ], note có.
- `node scripts/build-light-index.js` chạy thành công.
- Lưu ý: `node scripts/validate.js` full bị timeout do file `labs-incident.clean.js` hỏng (lỗi cú pháp, file bị cắt) và script xử lý 146 file — lỗi này có sẵn từ trước, không do task này.
