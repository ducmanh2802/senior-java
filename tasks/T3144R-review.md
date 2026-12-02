# T3144R — Fact-check nội dung mới của T3144

Status: DONE
Agent: opencode
Owns: `js/data/quiz-cca-4.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3144 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review nội dung mới của T3144 trong js/data/quiz-cca-4.js: thêm trường `level` ngay sau `topic` cho 51 câu (qz-ccat-001..051).
- Kiểm tra kỹ thuật: vị trí `level` đúng quy ước (ngay sau `topic`), giá trị hợp lệ (mid/senior/lead).
- Các câu `multi: true` (021, 022, 023, 024, 025, 026, 027, 038, 039, 040, 041, 045, 046, 050): `answer` là mảng 2 index khác nhau, tăng dần; `q` kết thúc bằng "(Choose 2)". Đúng định dạng.
- Không tìm thấy lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, hay chữ nước ngoài lẫn vào trong nội dung mới.
- `node --check js/data/quiz-cca-4.js`: OK. Chạy `node scripts/build-light-index.js` theo AGENTS.md §6 (sửa dữ liệu quiz).
- `node scripts/validate.js`: không có lỗi nào tham chiếu quiz-cca-4.js / qz-ccat. Các LỖI còn lại (bugs.js, lessons-*.js, projects.js, path.js, q-spring-data.js, index-light.js, related-index.js) tồn tại trước trong file không thuộc quyền sở hữu task (không nằm trong git diff của task), không được sửa theo AGENTS.md rules 3; task T3144R chỉ sở hữu js/data/quiz-cca-4.js.
