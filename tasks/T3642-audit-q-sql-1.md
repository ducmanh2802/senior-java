# T3642 — Rà soát chất lượng 10 câu hỏi trong q-sql.js (chủ đề sql)

Status: DONE
Agent: (free)
Owns: `js/data/q-sql.js`
Audit-ids: sql-011 sql-012 sql-013 sql-014 sql-015 sql-016 sql-017 sql-018 sql-019 sql-020

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-sql.js <id>...`. KHÔNG đọc cả file.
2. Với MỖI câu kiểm tra:
   - Đúng kỹ thuật Java 17/21, Spring Boot 3.x/4.x, Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành: không bịa API/flag/giá trị mặc định, đúng cơ chế, số liệu hợp lý, không nói đã lỗi thời.
   - Markup đúng AGENTS.md mục 5 (không backtick, không `${`, ~~~ khối đóng mở đủ, ~~~seq/~~~flow đúng cú pháp).
   - Không lẫn chữ Trung/Nhật/Hàn hay từ nước ngoài lạc vào.
   - Đủ các phần theo mục 6: **Tóm tắt:**, ### Ví dụ đời thực, ### Trả lời mẫu khi phỏng vấn, > Senior tip:, follow.
3. **Chỉ sửa chỗ SAI/THIẾU.** Không viết lại cho hay hơn, không kéo dài cho đủ chữ, không xoá mục, không đổi id. Không chắc thì viết ở mức nguyên lý, bỏ chi tiết bịa. Số object trước/sau phải bằng nhau.

## Luật
- Đọc AGENTS.md (mục 4–6). Chỉ sửa file Owns, và chỉ các id trong Audit-ids (qtool `apply` với `@@ fix` an toàn nhất).
- Ngoại lệ cho luật "chỉ thêm": task rà soát được sửa nội dung có sẵn.
- Không commit.

## Nghiệm thu
`node --check js/data/q-sql.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3642-audit-q-sql-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| sql-011 | không lỗi | không sửa |
| sql-012 | Nêu {{last_refresh_time}}/{{lag_seconds}} như tên cột/index có sẵn để monitoring MV, không phải tên chuẩn của PostgreSQL | Bỏ tên cột bịa, viết theo nguyên lý: theo dõi thời điểm refresh gần nhất và độ trễ dữ liệu |
| sql-013 | không lỗi | không sửa |
| sql-014 | không lỗi | không sửa |
| sql-015 | Bảng Buffers nói {{shared read}} là "đọc từ đĩa", sai lệch với chính phần thuật ngữ (đọc qua OS, có thể từ page cache) | Sửa thành: trang có sẵn trong shared buffers / phải đọc qua OS (page cache hoặc đĩa) |
| sql-016 | Biểu thức thay thế {{IS DISTINCT FROM}} bằng {{NOT (a = b OR (a IS NULL AND b IS NULL))}} sai khi một vế NULL: kết quả là UNKNOWN thay vì TRUE | Thay bằng {{CASE}} đúng ba trường hợp: cả hai NULL → false, một vế NULL → true, ngược lại {{a <> b}} |
| sql-017 | không lỗi | không sửa |
| sql-018 | Đoạn ví dụ dùng {{@Query}} chứa SQL native ({{recipient_id}}, {{:id}}) nhưng thiếu {{nativeQuery = true}}, Spring Data JPA sẽ hiểu là JPQL và không chạy được | Thêm {{value = ..., nativeQuery = true}} vào {{@Query}} |
| sql-019 | không lỗi | không sửa |
| sql-020 | không lỗi | không sửa |

Đã chạy: `node --check js/data/q-sql.js` OK; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` (cảnh báo cũ ở path.js/related-index.js/search-index.js không thuộc file sở hữu); `node scripts/check-owned.js tasks/T3642-audit-q-sql-1.md` → `check-owned: OK`.
Reviewed-by: kilo (T3642R)
