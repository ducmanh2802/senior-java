# T3240R — Fact-check nội dung mới của T3240

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ccao-2.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3240 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed toàn bộ 150 câu hỏi (qz-ccao-106 → qz-ccao-942) trong js/data/quiz-ccao-2.js. Không có lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế ngược, số liệu vô căn cứ), không lỗi markup (không backtick, không `${` trong template literal), multi-answer đều có "(Choose 2)" và answer tăng dần đúng độ dài, không options trùng. `node scripts/validate.js` không báo lỗi cho file này. Không sửa gì.
