# T3788 — Rà soát chất lượng 10 câu hỏi trong q-sql.js (chủ đề sql)

Status: DONE
Agent: (free)
Owns: `js/data/q-sql.js`
Audit-ids: sql-081 sql-082 sql-083 sql-084 sql-085 sql-086 sql-087 sql-088 sql-089 sql-090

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
`node --check js/data/q-sql.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3788-audit-q-sql-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|----|-----|--------|
| sql-081 | Trả lời mẫu khi phỏng vấn ~90 từ (dưới 100) | Mở rộng thành ~180 từ, giọng ứng viên Senior |
| sql-082 | Trả lời mẫu khi phỏng vấn ~110 từ (dưới 150) | Mở rộng thành ~180 từ |
| sql-083 | Trả lời mẫu khi phỏng vấn ~95 từ (dưới 100) | Mở rộng thành ~180 từ |
| sql-084 | Trả lời mẫu khi phỏng vấn ~85 từ (dưới 100) | Mở rộng thành ~180 từ |
| sql-085 | Trả lời mẫu ~25 từ; trùng mục "Ví dụ đời thực", trùng mục "Trả lời mẫu mở extended"; sai "dẫn đếnMode" | Mở rộng trả lời mẫu, gộp trùng, sửa typo |
| sql-086 | Trả lời mẫu ~35 từ; trùng mục "Trả lời mẫu mở rộng"; thiếu dấu hai chấm trong "> Senior tip mở rộng" | Mở rộng trả lời mẫu, xóa trùng, sửa dấu hai chấm |
| sql-087 | Có chữ "Senior tip:" bên trong trả lời mẫu | Xóa Senior tip khỏi trả lời mẫu, mở rộng nội dung |
| sql-088 | Trả lời mẫu khi phỏng vấn ~35 từ (dưới 100) | Mở rộng thành ~180 từ |
| sql-089 | Trả lời mẫu khi phỏng vấn ~25 từ (dưới 100) | Mở rộng thành ~180 từ |
| sql-090 | Trả lời mẫu khi phỏng vấn ~120 từ (dưới 150) | Mở rộng thành ~180 từ |
Reviewed-by: kilo (T3788R)
