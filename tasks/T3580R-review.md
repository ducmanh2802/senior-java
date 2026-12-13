# T3580R — Fact-check nội dung mới của T3580

Status: DONE
Agent: opencode
Owns: `js/data/q-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3580 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Đã rà toàn bộ `git diff HEAD -- js/data/q-sql.js`: các đoạn sửa FK tới bảng partitioned ở sql-082, sql-124, sql-127, sql-130, sql-133 đúng kỹ thuật (PG 12+ hỗ trợ FK trỏ tới bảng partitioned; cột được tham chiếu phải khớp unique/PK chứa partition key nên FK hai cột `(transaction_id, transaction_created_at) -> (id, created_at)`; DETACH PARTITION cha bị PostgreSQL từ chối khi còn dòng con tham chiếu — đã đối chiếu tài liệu PostgreSQL và thực hành PG 15). Không còn khẳng định "FK tới partitioned không được hỗ trợ" nào trong các đáp án đã sửa.
- Lỗi đã sửa theo id:
  - sql-082, sql-127: snippet thêm cột FK khai báo `NOT NULL` ngay sẽ lỗi trên bảng con đã có dữ liệu — sửa thành thêm cột nullable, `UPDATE` backfill từ bảng cha, `SET NOT NULL`, rồi mới thêm FK (khớp với bullet ở sql-127).
  - sql-141 (câu mới): CASE chỉ tính `status = 'POSTED'` trong khi văn bản nói REVERSAL tính bình thường và tự khẳng định REVERSAL có status POSTED — sửa CASE thành `status IN ('POSTED', 'REVERSAL')`, đồng bộ tóm tắt, mục giải thích CASE và bẫy "lần cuối tiền thật sự chạy" sang "dòng đã ghi sổ (POSTED/REVERSAL)".
  - sql-142 (câu mới): nói cursor opaque thì client "không tự sửa được" là sai bản chất (opaque chỉ là quy ước trình bày) — sửa thành phải ký HMAC hoặc kiểm tra quyền ở server.
  - sql-143 (câu mới): trích sai thông báo lỗi thiếu partition ("no partition found") — sửa thành thông báo thật `no partition of relation "transaction" found for row`; bỏ lý do ATTACH sai cơ chế (quét kiểm tra chồng lấn) thay bằng chi phí bảo trì ATTACH/DETACH; ghi chú registry HASH phải tạo đủ 16 partition con trước khi dùng và registry lưu khóa + txn_id (không phải "chỉ hai cột khóa"); ví dụ đời thực nói partition "theo ngày" trong khi đối chiếu 84 partition tháng/7 năm — sửa thành "theo tháng".
- Kiểm tra: `node --check js/data/q-sql.js` OK; đã chạy `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` (chỉ còn cảnh báo related-index/search-index cũ của worktree chung, không thuộc lỗi validate); `node scripts/check-owned.js tasks/T3580R-review.md` → `check-owned: OK (js/data/q-sql.js)`.
- Chỉ sửa `js/data/q-sql.js` (phần nội dung mới) + sinh lại `js/data/index-light.js` theo AGENTS.md và file task này. Không sửa nội dung đã có ở HEAD, không thêm/xoá mục, không chỉnh văn phong.
