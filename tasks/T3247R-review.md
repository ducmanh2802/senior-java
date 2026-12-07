# T3247R — Fact-check nội dung mới của T3247

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ccap-1.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3247 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi đã sửa (theo id):
- qz-ccap-102: giải thích nhắc phiên bản Claude không tồn tại ("Opus 5.5 / Sonnet 5.5") → bophageal API bịa. Đã bỏ tên phiên bản, chỉ nêu cache read giảm sâu theo model (gần 90% đối với một số model), cache write đắt hơn. Đáp án và các mục khác giữ nguyên.

Khác: không có lỗi markup (không backtick, không ${) trong template literal; các câu multi-answer đủ điều kiện (q ghi "(Choose N)", answer tăng dần trong range, 4–6 options). Chỉ sửa file sở hữu `js/data/quiz-ccap-1.js`, không thêm/xoá mục. `node scripts/build-light-index.js` đã chạy, `node scripts/validate.js` → OK — không có lỗi. `node --check` file dữ liệu OK.
