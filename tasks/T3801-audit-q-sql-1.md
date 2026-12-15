# T3801 — Rà soát chất lượng 10 câu hỏi trong q-sql.js (chủ đề sql)

Status: DONE
Agent: (free)
Owns: `js/data/q-sql.js`
Audit-ids: sql-091 sql-092 sql-093 sql-094 sql-095 sql-096 sql-097 sql-098 sql-099 sql-100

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
`node --check js/data/q-sql.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3801-audit-q-sql-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| sql-091 | Trả lời mẫu chỉ 123 từ (<150) | Mở rộng lên 184 từ, giọng Senior |
| sql-092 | Trả lời mẫu chỉ 118 từ (<150) | Mở rộng lên 179 từ |
| sql-093 | Trả lời mẫu chỉ 103 từ (<150) | Mở rộng lên 166 từ |
| sql-094 | Trả lời mẫu chỉ 111 từ (<150) | Mở rộng lên 165 từ |
| sql-095 | Trả lời mẫu chỉ 106 từ (<150) | Mở rộng lên 169 từ |
| sql-096 | Trả lời mẫu chỉ 100 từ (<150) | Mở rộng lên 157 từ |
| sql-097 | Trả lời mẫu chỉ 97 từ (<100) | Viết lại, 152 từ |
| sql-098 | Trả lời mẫu chỉ 82 từ (<100) | Viết lại, 169 từ |
| sql-099 | Trả lời mẫu chỉ 61 từ (<100); thiếu mục "### Ví dụ đời thực" | Viết lại 163 từ; thêm mục Ví dụ đời thực trước > Senior tip: |
| sql-100 | Trả lời mẫu chỉ 54 từ (<100); heading rác "### Ví dụ đời thực (bổ sung) (bổ sung)" | Viết lại 160 từ; sửa heading thành "### Ví dụ đời thực" |
Reviewed-by: kilo (T3801R)
