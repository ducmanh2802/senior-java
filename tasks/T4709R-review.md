# T4709R — Fact-check nội dung mới của T4709

Status: DONE
Agent: opencode
Owns: `js/data/quiz-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4709 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Reviewed new content qz-architecture-071..080 (10 câu trắc nghiệm architecture, model free viết, chưa review). Kết quả: không có lỗi kiến thức (chuẩn Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x), không lỗi markup, không chèn chữ nước ngoài, không thêm/xoá mục, không sửa nội dung HEAD. Các câu multi (071, 073, 080) đã ghi (Chọn 2) và answer tăng dần trong khoảng options. Không cần sửa gì. Đã chạy: node scripts/build-light-index.js (OK), node scripts/validate.js quiz-design.js (OK — không có lỗi), node scripts/check-owned.js tasks/T4709R-review.md (OK). Lưu ý: validate toàn repo báo lỗi ở algo.js (algo-183 field "reference", của agent khác, tệp không sở hữu) và index-light stale theo thứ tự nạp của validate — không liên quan file này, không được can thiệp theo quy tắc 3 AGENTS.md.