# T4065R — Fact-check nội dung mới của T4065

Status: DONE
Agent: opencode
Owns: `js/data/quiz-gaps.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4065 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã review nội dung mới của T4065 trong `js/data/quiz-gaps.js` (10 câu trắc nghiệm topic `remote`, id qz-remote-041..050). Không có lỗi kỹ thuật (API/flag/cơ chế/số liệu), markup hợp lệ (không backtick, không `${` trong template literal), id tăng dần và không trùng, level/answer đúng schema.

Lỗi chữ nước ngoài đã sửa (theo id):
- qz-remote-045: "iniciativa" → "chủ động" (tránh chủ động); xóa từ lạ "verein"; "beiden bên" → "hai bên".

Lỗi validate.js còn lại là của file khác (không sở hữu, không sửa): `labs-thread-test.js` chưa khai báo manifest; `labs-gc.js: lab-gc-069.answer` có backtick. `check-owned: OK` cho `js/data/quiz-gaps.js`. Đã chạy `node scripts/build-light-index.js`.
