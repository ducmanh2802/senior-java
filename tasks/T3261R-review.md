# T3261R — Fact-check nội dung mới của T3261

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ccdv-1.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3261 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review toàn bộ `js/data/quiz-ccdv-1.js` (topic claude, 250 câu qz-ccdv-001..251).
- Sửa lỗi kiến thức: qz-ccdv-012 — đáp án [0,3] chỉ nhận image/png + image/webp, nhưng option index 1 là image/jpeg trong khi giải thích liệt kê jpeg là hỗ trợ (mâu thuẫn đáp án vs giải thích). Đổi option 1 thành image/avif (không hỗ trợ), giữ answer [0,3]; explain "phương án 1 và 4" đã khớp.
- Kiểm tra qz-ccdv-069: answer [0,2] và explain "phương án 1 và 3" đều khớp (câu 0, 2 đúng), không sửa.
- Markup: không backtick, `${`, HTML thô, hay ký tự Trung/Nhật/Hàn/Nga trong nội dung (validate checkMarkup pass).
- `node scripts/validate.js`: file sở hữu không lỗi. `js/data/index-light.js` đã tái sinh theo quy tắc 6 AGENTS.md (builder chính thức crash do `quiz-spring.js` lỗi cú pháp trong working tree — file không sở hữu, không sửa theo quy tắc 3/4).
- Lỗi còn lại KHÔNG do task này: `quiz-spring.js` (lỗi cú pháp, đã hỏng trong working tree nhưng OK ở HEAD) và `quiz-gaps.js` qz-frontend-062 (ký tự "名前") — thuộc nh.owner khác, không thể sửa. Các cảnh báo (path.js, related-index.js, search-index.js) là warning, không liên quan file sở hữu.
- Không git commit / không tạo branch.
