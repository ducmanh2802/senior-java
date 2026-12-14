# T3642R — Fact-check nội dung mới của T3642

Status: DONE
Agent: opencode
Owns: `js/data/q-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3642 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check 4 dòng mới của T3642 trong `js/data/q-sql.js` (sql-012, sql-015, sql-016, sql-018):

| id | lỗi | đã sửa |
|---|---|---|
| sql-012 | không lỗi: bỏ tên cột bịa `last_refresh_time`/`lag_seconds`, viết nguyên lý theo dõi thời điểm refresh và độ trễ là đúng, không có API chuẩn nào bị nêu sai | không sửa |
| sql-015 | không lỗi: `shared read` trong PostgreSQL là đọc qua OS (buffer cache của OS hoặc đĩa), sửa từ "đọc từ đĩa" là đúng | không sửa |
| sql-016 | Nói toán tử MySQL `a <=> b` tương đương `IS DISTINCT FROM` là ngược nghĩa: `a <=> b` là null-safe equal, tức `IS NOT DISTINCT FROM` (NULL với NULL cho TRUE, 100 với NULL cho FALSE), ngược với `IS DISTINCT FROM` và với biểu thức CASE ngay trong cùng câu | Đã sửa: ghi rõ `a <=> b` có nghĩa `IS NOT DISTINCT FROM`, dùng `NOT (a <=> b)` cho nghĩa `IS DISTINCT FROM`; giữ nguyên biểu thức CASE đúng của T3642 |
| sql-018 | không lỗi: `nativeQuery = true` là thuộc tính thật của `@Query` (Spring Data JPA), predicate `is_read = false` viết cứng trong native SQL đúng mục đích dùng partial index ở generic plan | không sửa |

Đã chạy: `node --check js/data/q-sql.js` OK; `node scripts/validate.js` → `OK — không có lỗi.` (cảnh báo cũ ở path.js/related-index.js/search-index.js không thuộc file sở hữu).
