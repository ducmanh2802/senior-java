# T3886R — Fact-check nội dung mới của T3886

Status: DONE
Agent: opencode
Owns: `js/data/q-soft.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3886 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- behavioral-116: sửa 3 lần viết sai "trött" (từ Thụy Điển) thành "trượt" (miss/slip) trong đáp án và senior tip (`js/data/q-soft.js`).
- Nội dung khác của behavioral-115..124: không có lỗi kỹ thuật (stack Spring Boot 3.x/Postgres 15/Kafka được dùng đúng, markup hợp lệ, ids único và tăng dần), không chỉnh văn phong/bố cục.
- node scripts/build-light-index.js → OK; node scripts/validate.js → OK; node scripts/check-owned.js → OK.
