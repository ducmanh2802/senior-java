# T3864 — Rà soát chất lượng 10 câu hỏi trong q-sql.js (chủ đề sql)

Status: DONE
Agent: (free)
Owns: `js/data/q-sql.js`
Audit-ids: sql-127 sql-128 sql-129 sql-130 sql-131 sql-132 sql-133 sql-134 sql-135 sql-136

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-sql.js <id>...`. KHÔNG đọc cả file.
2. Với MỖI câu kiểm tra:
   - Đúng kỹ thuật Java 17/21, Spring Boot 3.x/4.x, Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành: không bịa API/flag/giá trị mặc định, đúng cơ chế, số liệu hợp lý, không nói đã lỗi thời.
   - Markup đúng AGENTS.md mục 5 (không backtick, không `${`, ~~~ khối đóng mở đủ, ~~~seq/~~~flow đúng cú pháp).
   - Không lẫn chữ Trung/Nhật/Hàn hay từ nước ngoài lạc vào.
   - Đủ các phần theo mục 6: **Tóm tắt:**, ### Ví dụ đời thực, ### Trả lời mẫu khi phỏng vấn, > Senior tip:, follow.
   - Mỗi id phải có `### Trả lời mẫu khi phỏng vấn` dài **150–220 từ** (đếm thật); thiếu hoặc dưới 100 từ thì **thêm/viết lại** (giọng nói tự nhiên của ứng viên Senior).
   - Không có mục trùng lặp (ví dụ hai heading "Cơ chế" / hai "### Ví dụ đời thực"): gộp lại; không còn từ rác/chữ vô nghĩa, không còn dấu đầu dòng hỏng kiểu `+- ` (đổi thành `- `).
   - Mọi ~~~seq phải khai báo đủ actor ở dòng `actors:` (mọi tên xuất hiện trong mũi tên đều phải có trong danh sách).
3. **Chỉ sửa chỗ SAI/THIẾU.** Không viết lại cho hay hơn, không kéo dài cho đủ chữ, không xoá mục, không đổi id. Không chắc thì viết ở mức nguyên lý, bỏ chi tiết bịa. Số object trước/sau phải bằng nhau.

## Luật
- Đọc AGENTS.md (mục 4–6). Chỉ sửa file Owns, và chỉ các id trong Audit-ids (qtool `apply` với `@@ fix` an toàn nhất).
- Ngoại lệ cho luật "chỉ thêm": task rà soát được sửa nội dung có sẵn.
- Không commit.

## Nghiệm thu
`node --check js/data/q-sql.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3864-audit-q-sql-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| sql-127 | Thiếu mục `### Trả lời mẫu khi phỏng vấn` (có `### Trả lời miệng 1 phút` <150 từ) | Đổi tên mục, viết lại đáp ứng 171 từ |
| sql-128 | Thiếu mục `### Trả lời mẫu khi phỏng vấn` (có `### Trả lời miệng 1 phút` <150 từ) | Đổi tên mục, viết lại đáp ứng 160 từ |
| sql-129 | Thiếu mục `### Trả lời mẫu khi phỏng vấn` (có `### Trả lời miệng 1 phút` <150 từ) | Đổi tên mục, viết lại đáp ứng 160 từ |
| sql-130 | Thiếu mục `### Trả lời mẫu khi phỏng vấn` (có `### Trả lời miệng 1 phút` ~159 từ) | Đổi tên mục, giữ nội dung |
| sql-131 | Có mục nhưng <150 từ (~86) | Viết lại đáp ứng 175 từ |
| sql-132 | Có mục nhưng <150 từ (~65) | Viết lại đáp ứng 171 từ |
| sql-133 | Có mục nhưng <150 từ (~67) | Viết lại đáp ứng 166 từ |
| sql-134 | Có mục nhưng <150 từ (~66) | Viết lại đáp ứng 161 từ |
| sql-135 | Có mục nhưng <150 từ (~133) | Viết lại đáp ứng 167 từ |
| sql-136 | Có mục nhưng <150 từ (~135) | Viết lại đáp ứng 165 từ |Reviewed-by: kilo (T3864R)
