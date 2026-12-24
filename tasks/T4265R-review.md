# T4265R — Fact-check nội dung mới của T4265

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4265 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức/markup/chữ nước ngoài trong 15 câu mới `qz-ai-111`..`qz-ai-125` (topic `ai`) của T4265, nên không sửa nội dung dữ liệu (phạm vi review chỉ sửa lỗi, không chỉnh văn phong/độ dài/bố cục).

Đã kiểm tra và kết luận:
- Diff `git diff HEAD -- js/data/quiz-ops.js` chỉ thêm 15 object `qz-ai-111`..`qz-ai-125`; không sửa nội dung ở HEAD (chỉ đổi dấu phẩy cuối file để nối mảng).
- 15/15 có `level`; 5 câu `multi: true` (113, 115, 118, 119, 121) có `q` ghi "(Chọn 2)" và `answer` là mảng index khác nhau, tăng dần, nằm trong 4–5 options (119 có 5 options, hợp lệ cho multi); câu đơn có 4 options không trùng và `answer` trong 0..3. `follow` không bắt buộc theo schema quiz.
- `explain` dài 1539–2099 ký tự (>1500); không backtick/`${` trái trong template literal; không ký tự Trung/Nhật/Hàn lẫn vào.
- `node --check js/data/quiz-ops.js` → OK; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4265R-review.md` → `check-owned: OK (js/data/quiz-ops.js)`.
- Không có API/flag bịa, mặc định sai, cơ chế nói ngược hoặc số liệu vô căn cứ trong nội dung mới. Không chạy `build-light-index.js` (không đổi dữ liệu). Không commit/branch.
