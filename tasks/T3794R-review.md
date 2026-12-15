# T3794R — Fact-check nội dung mới của T3794

Status: DONE
Agent: opencode
Owns: `js/data/quiz-gaps.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3794 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi kiến thức trong nội dung mới (qz-behavioral-080..089): toàn bộ là tình huống hành vi/soft skills, không có claim kỹ thuật Java/Spring sai; markup sạch (không backtick, không `${`); multi-answer đúng định dạng (q có "(Chọn 2)", answer mảng 2 phần tử tăng dần). Số liệu kiểm tra: 1.200 × 250.000 = 300 triệu ✓. Đã chạy `node scripts/build-light-index.js` và `node scripts/validate.js` → OK. `check-owned: OK`.
