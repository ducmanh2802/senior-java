# T3876R — Fact-check nội dung mới của T3876

Status: DONE
Agent: opencode
Owns: `js/data/q-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3876 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Review toàn bộ diff T3876 trên `js/data/q-sql.js` (88 dòng, 10 hunk): sửa `túi:nil`→`túi`, `durabilty`→`durability`, `Th librarian`→`Thủ thư` (sửa chữ nước ngoài), `Mid tip:`→`Senior tip:` (4 lần, khớp convention AGENTS.md), thêm lưu ý đúng: PostgreSQL mặc định Read Committed, index làm chậm ghi, COALESCE/COUNT(DISTINCT), EXPLAIN ANALYZE BUFFERS + chạy staging cho query ghi. Không tìm thấy lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế ngược, số liệu vô căn cứ), markup `{{...}}` đúng, không backtick/`${`. Không có lỗi kiến thức cần sửa → xong ngay.
