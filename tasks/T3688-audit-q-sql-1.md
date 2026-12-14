# T3688 — Rà soát chất lượng 10 câu hỏi trong q-sql.js (chủ đề sql)

Status: DONE
Agent: (free)
Owns: `js/data/q-sql.js`
Audit-ids: sql-041 sql-042 sql-043 sql-044 sql-045 sql-046 sql-047 sql-048 sql-049 sql-050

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
`node --check js/data/q-sql.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3688-audit-q-sql-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| sql-041 | Không lỗi | — |
| sql-042 | Trả lời mẫu dưới 150 từ | Bổ sung câu kết, đạt 172 từ |
| sql-043 | Trả lời mẫu dưới 150 từ | Bổ sung câu kết, đạt 174 từ |
| sql-044 | Trả lời mẫu dưới 150 từ | Bổ sung câu kết, đạt 166 từ |
| sql-045 | Trả lời mẫu dưới 150 từ; `### follow` trùng lặp trong đáp án | Bổ sung câu kết (168 từ); xóa `### follow` trùng với mảng follow |
| sql-046 | Trả lời mẫu dưới 150 từ; `### follow` trùng lặp trong đáp án | Bổ sung câu kết (169 từ); xóa `### follow` trùng với mảng follow |
| sql-047 | `### follow` trùng lặp trong đáp án | Xóa `### follow` trùng với mảng follow |
| sql-048 | Trả lời mẫu dưới 150 từ; `### follow` trùng lặp trong đáp án | Bổ sung câu kết (160 từ); xóa `### follow` trùng với mảng follow |
| sql-049 | Trả lời mẫu dưới 150 từ; `### follow` trùng lặp trong đáp án | Bổ sung câu kết (167 từ); xóa `### follow` trùng với mảng follow |
| sql-050 | Trả lời mẫu dưới 150 từ; `### follow` trùng lặp trong đáp án | Bổ sung câu kết (163 từ); xóa `### follow` trùng với mảng follow |
Reviewed-by: kilo (T3688R)
