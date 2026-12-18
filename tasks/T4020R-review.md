# T4020R — Fact-check nội dung mới của T4020

Status: DONE
Agent: opencode
Owns: `js/data/q-aws.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4020 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

aws-152 (line ~11070): chữ nước ngoài "erwart" (Tiếng Đức) trong bảng "khi nào đọc primary, khi nào đọc replica" → sửa thành "muốn". Không có lỗi kỹ thuật nào khác trong aws-119..aws-153. `node scripts/validate.js` không báo lỗi về q-aws.js (các lỗi/lưu ý còn lại là về labs-thread-test.js, path.js, related-index.js, search-index.js — không liên quan đến q-aws.js).
