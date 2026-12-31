# T4766R — Fact-check nội dung mới của T4766

Status: DONE
Agent: opencode
Owns: `js/data/lessons-testing.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4766 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- lesson-testing-033: T4766 chuyển "khoang tra ve" thành "khoả trả về" (sai) → đã sửa thành "kết quả trả về" tại js/data/lessons-testing.js:11714.
- Kiểm tra kỹ thuật các lesson khác (test double, Clock.fixed, PBT, runner, characterization, mutation, seam): đúng API Java 17/21, không có API bịa, cơ chế không nói ngược, markup hợp lệ. Không lỗi kiến thức nào khác.
- validate.js → OK, test-lessons.js → 862/862 pass, check-owned → OK.
