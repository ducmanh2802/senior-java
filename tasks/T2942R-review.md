# T2942R — Fact-check nội dung mới của T2942

Status: DONE
Agent: opencode
Owns: `js/data/quiz-gaps.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2942 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Reviewed 10 câu trắc nghiệm mới (qz-frontend-083 → qz-frontend-092) trong js/data/quiz-gaps.js (nội dung mới của T2942, chưa review).
- qz-frontend-092: sửa lỗi kỹ thuật cơ chế — `CorsConfiguration.validateAllowCredentials()` ném `IllegalArgumentException` khi Spring XỬ LÝ YÊU CẦU CORS (`checkOrigin` trong `DefaultCorsProcessor.handleInternal`), KHÔNG phải lúc khởi động Spring context. Sửa tại option 1, phần "### Vì sao đúng" và "### Vì sao các phương án khác sai".
- 9 câu còn lại (qz-frontend-083…091): không lỗi kỹ thuật, markup, backtick/`${`, hay chữ lạ.
`node --check js/data/quiz-gaps.js` → SYNTAX_OK; `node scripts/validate.js quiz-gaps.js` → OK — không có lỗi.
