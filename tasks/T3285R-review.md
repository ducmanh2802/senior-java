# T3285R — Fact-check nội dung mới của T3285

Status: DONE
Agent: opencode
Owns: `js/data/quiz-gaps.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3285 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Fact-check diff T3285 trên js/data/quiz-gaps.js (qz-frontend-106 → qz-frontend-126, do model T3285 viết):
- Đáp án đúng + distractors: đúng kỹ thuật, distractors vẫn sai như thiết kế (ví dụ qz-frontend-106: forward:/index.html là chuẩn Spring MVC; qz-frontend-107: fallback /* chặn actuator/static, PathResourceResolver cho navigation là cách chuẩn; qz-frontend-109: cookie 4KB không phải nguyên nhân lỗi CORS…).
- Markup: toàn bộ {{…}}, không backtick, không ${, không HTML thô.
- Không có API/flag bịa, số liệu chưa xác nhận, chữ nước ngoài lẫn vào.
- level qz-frontend-107 senior→lead là đánh giá chủ thể, không can thiệp.
- Không lỗi kiến thức cần sửa → không thay đổi nội dung file. node --check quiz-gaps.js OK; validate.js không báo lỗi nào về quiz-gaps.js.
- LỖI/Cảnh báo còn lại của validate.js (q-java.js, quiz-java.js, sd-problems.js, index-light.js cũ) nằm ngoài file sở hữu của task này, không can thiệp.
Status: DONE
