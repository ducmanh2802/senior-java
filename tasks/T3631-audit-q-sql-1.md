# T3631 — Rà soát chất lượng 10 câu hỏi trong q-sql.js (chủ đề sql)

Status: DONE
Agent: (free)
Owns: `js/data/q-sql.js`
Audit-ids: sql-001 sql-002 sql-003 sql-004 sql-005 sql-006 sql-007 sql-008 sql-009 sql-010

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
`node --check js/data/q-sql.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3631-audit-q-sql-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| sql-001 | Trích sai thông điệp lỗi MySQL khi đặt window function trong WHERE ("Invalid use of window function") | Sửa thành thông điệp thật "Window functions are not allowed in the WHERE clause" |
| sql-002 | không lỗi | không sửa |
| sql-003 | Khẳng định tuyệt đối PostgreSQL không chuyển NOT IN thành anti-join; từ PostgreSQL 19 đã chuyển khi chứng minh được cả hai phía không chứa NULL | Sửa thành phát biểu theo phiên bản: trước 19 không chuyển; từ 19 chỉ chuyển khi hai phía đều không NULL, nên cột nullable trong ví dụ vẫn là hashed SubPlan |
| sql-004 | Ví dụ đời thực chạy trên MySQL nhưng dùng tên node plan HashAggregate và "actual time" (thuật ngữ EXPLAIN của PostgreSQL) | Đổi thành "bước gom nhóm" và "thời gian thực thi" (2 chỗ trong ví dụ) |
| sql-005 | không lỗi | không sửa |
| sql-006 | không lỗi | không sửa |
| sql-007 | không lỗi | không sửa |
| sql-008 | không lỗi | không sửa |
| sql-009 | Ví dụ đời thực hàm ý thêm index (parent_id) một mình là đủ để query dừng dù dữ liệu còn cycle tự tham chiếu | Sửa: index chỉ giúp mỗi vòng tránh full scan; query chỉ dừng khi đã chặn cycle bằng điều kiện trên path |
| sql-010 | (1) Lịch sử Oracle MERGE sai: nói bản 9i chỉ có nhánh WHEN MATCHED; (2) Sơ đồ seq trộn INSERT trần (duplicate key) với ON CONFLICT DO UPDATE thành công trong một timeline | (1) Sửa: 9i có cả hai nhánh bắt buộc cùng xuất hiện, từ 10g mới tùy chọn từng nhánh kèm DELETE WHERE và WHERE riêng; (2) Vẽ lại timeline ON CONFLICT thuần: luồng sau chờ commit rồi DO UPDATE OK, không lỗi trùng khóa |
Reviewed-by: kilo (T3631R)
