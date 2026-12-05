# T3217R — Fact-check nội dung mới của T3217

Status: DONE
Agent: opencode
Owns: `js/data/lessons-testing.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3217 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- lesson-testing-020: Sửa `related` field từ `['testing-052', 'testing-005', 'testing-045']` thành `['testing-002', 'testing-009', 'testing-014']` vì testing-052 và testing-045 không tồn tại. Các lesson liên quan đúng là testing-002 (Clock injection cơ bản), testing-009 (logic nghiệp vụ theo thời gian), testing-014 (tính phí trễ hạn với Clock).
- Các lesson testing-021, 022, 023, 024: Kiểm tra kỹ thuật đúng, không có lỗi kiến thức, markup đúng chuẩn.
- `node scripts/validate.js` → OK (chỉ lỗi ở lessons-nextjs.js không thuộc phạm vi)
- `node scripts/test-lessons.js` → OK (589/589 exercises pass)
