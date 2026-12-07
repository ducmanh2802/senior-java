# T3239R — Fact-check nội dung mới của T3239

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ccao-1.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3239 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi kiến thức sửa (theo id):
- qz-ccao-092: đáp án và explain tự mâu thuẫn (cơ chế nói ngược). Nội dung mới gán `answer: 0` cho phương án "Submit the same document twice … tạo công việc dư thừa làm chậm phản hồi và tiêu tốn tài nguyên" (phương án tự mô tả là hại), còn explain lại viết "Đúng: gửi cùng tài liệu hai lần…" rồi kết luận "không giúp ích gì". Đã khôi phục đáp án đúng của HEAD: cung cấp các tham số còn thiếu (timeline, team size, scope) và cho phép Claude tiếp tục với giả định được ghi rõ, kèm explain và 3 phương án sai tương ứng.

Còn lại trong phạm vi sửa (qz-ccao-093..100): chỉ đổi văn phong, kiến thức đúng (đáp án và explain nhất quán), không chạm.

Không thể chạy `node scripts/build-light-index.js` đầy đủ: `quiz-claude.js` và `quiz-ccdv-1.js` có lỗi cú pháp tại HEAD (không thuộc task này, không được sửa theo AGENTS.md §3) → `index-light.js` báo cũ so với dữ liệu bản rebuild. Lỗi này tồn tại trước task, không do thay đổi của task này (sửa của task chỉ đổi options/answer/explain của qz-ccao-092, không đổi id/topic/level nên không ảnh hưởng index-light). `node scripts/validate.js js/data/quiz-ccao-1.js`: không lỗi nào thuộc file sở hữu.