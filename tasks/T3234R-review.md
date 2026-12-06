# T3234R — Fact-check nội dung mới của T3234

Status: DONE
Agent: opencode
Owns: `js/data/quiz-cca-4.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3234 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review qz-ccat-036, 037, 042, 043, 044, 047, 048, 049 (diff chỉ đổi kiểu ngoặc/nhãn phương án, không đổi đáp án): đều đúng kiến thức Java/MCP, không có lỗi kỹ thuật, markup, hay từ nước ngoài ngoài thuật ngữ chấp nhận → không sửa nội dung. Ghi `không có lỗi`.
Chú ý: `node scripts/validate.js` toàn répo còn báo lỗi ở `quiz-ckad-2.js` và `lessons-nextjs.js` — file của agent khác, quy tắc 3/5 cấm tôi sửa; file sở hữu (`quiz-cca-4.js`) không bị lỗi. `verify-staged.sh HEAD` OK.