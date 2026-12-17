# T3954R — Fact-check nội dung mới của T3954

Status: DONE
Agent: opencode
Owns: `js/data/q-patterns.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3954 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- patterns-013: sửa lỗi kỹ thuật — buffer ngoài GZIP chứa dữ liệu chưa nén (byte thô), không phải dữ liệu đã nén; chỉnh một câu trong ví dụ Java I/O, không đổi phần còn lại.
- patterns-014, patterns-015, patterns-016, patterns-017, patterns-018, patterns-019, patterns-020: không có lỗi kiến thức (API/flag, cơ chế, số liệu), không lỗi markup, không chữ nước ngoài lần vào; không chỉnh văn phong.
- validate.js: không báo lỗi của js/data/q-patterns.js (các LỖI còn lại là của q-banking.js, bugs.js, lessons-banking.js… — file không sở hữu, đã có ở HEAD, không động vào).
- check-owned.js tasks/T3954R-review.md → OK.
