# T3441R — Fact-check nội dung mới của T3441

Status: DONE
Agent: opencode
Owns: `js/data/sd-problems.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3441 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- sd-104 (dòng ~16623): sửa lỗi số liệu làm tròn — phần gốc kỳ cuối phải là 2.405.334 (không phải 2.405.333) để ba kỳ 2.309.333 + 2.357.333 + 2.405.334 = đúng 7.072.000 như bản mô tả.
- Các bài sd-104, sd-105, sd-106, sd-107: đã review kỹ thuật (cơ chế Rule of 78/unearned interest, waterfall, version fencing, cleared-before-apply, envelope encryption/crypto-shredding/tombstone, presentation vs injection attack, NFC không tự chứng minh chủ thẻ…), ước lượng số và markup/~~~flow/~~~seq — không tìm thấy lỗi kiến thức khác; không chỉnh văn phong/bố cục theo chỉ thị task.
- node scripts/validate.js → OK. node scripts/check-owned.js tasks/T3441R-review.md → check-owned: OK.
