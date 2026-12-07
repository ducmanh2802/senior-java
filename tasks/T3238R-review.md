# T3238R — Fact-check nội dung mới của T3238

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ccao-1.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3238 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Phạm vi review: `git diff HEAD -- js/data/quiz-ccao-1.js` có 1 hunk duy nhất ở qz-ccao-051 (3 đáp án sai được viết dài hơn: "...every hour to keep storage clean", "...wrong language, so context was lost", "...conversations on weekdays"). Đây là đáp án sai cố ý, nội dung kỹ thuật đều sai theo ý thiết kế (Không xóa bộ nhớ mỗi giờ; ngôn ngữ không ảnh hưởng ngữ cảnh; không quy tắc chỉ nhớ ngày thường) → không phải lỗi kiến thức. Không có markup (chuỗi thuần, không backtick/`${`), không lẫn chữ nước ngoài (toàn file là nội dung tiếng Anh chuẩn của đề CCAO). Không chỉnh văn phong/độ dài theo quy định task. Đã chạy `node scripts/build-light-index.js` rồi `node scripts/validate.js` → OK — không có lỗi. Không sửa nội dung đã có ở HEAD, không thêm/xoá mục.
