# T4553R — Fact-check nội dung mới của T4553

Status: DONE
Agent: opencode
Owns: `js/data/quiz-gaps.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4553 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã xem toàn bộ nội dung mới trong `js/data/quiz-gaps.js` (qz-remote-061..070) và `node scripts/check-links.mjs` không áp dụng (quiz không có refs).

Lỗi kỹ thuật đã sửa:
- `qz-remote-067`: `answer` sai là `[1, 4]` (chọn cả phương án 24/7 nghĩa là mọi lỗi khắc phục 15 phút — sai). Đổi thành `[0, 4]`.

Không có lỗi khác: 061 (BST UTC+1, Vietnam ICT +7 no DST) đúng; 062 alert fatigue/pager đúng; 063 capacity 70% đúng; 064 hourly billing đúng; 065 async email đúng; 066 RFC reopen bằng bằng chứng đúng; 068 90% done đúng; 069 BLUF/review doc đúng; 070 invoice USD/fees đúng.

`node scripts/build-light-index.js` và `node scripts/validate.js` → OK — không có lỗi. `node scripts/check-owned.js tasks/T4553R-review.md` → check-owned: OK.
