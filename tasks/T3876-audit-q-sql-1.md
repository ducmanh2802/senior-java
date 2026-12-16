# T3876 — Rà soát chất lượng 10 câu hỏi trong q-sql.js (chủ đề sql)

Status: DONE
Agent: (free)
Owns: `js/data/q-sql.js`
Audit-ids: sql-137 sql-138 sql-139 sql-140 sql-141 sql-142 sql-143 sql-144 sql-145 sql-146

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
`node --check js/data/q-sql.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3876-audit-q-sql-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| sql-137 | "túi:nil" từ vô nghĩa; "durabilty" sai chính tả; "> Mid tip:" không đúng tiêu chuẩn "> Senior tip:"; đáp án phỏng vấn 135 từ (dưới 150) | Sửa "túi:nil" → "túi"; "durabilty" → "durability"; đổi "> Senior tip:"; bổ sung đáp án lên 171 từ |
| sql-138 | "> Mid tip:"; đáp án 125 từ (dưới 150) | Đổi "> Senior tip:"; bổ sung đáp án lên 154 từ |
| sql-139 | "> Mid tip:"; đáp án 131 từ (dưới 150) | Đổi "> Senior tip:"; bổ sung đáp án lên 151 từ |
| sql-140 | "Th librarian" lỗi gõ; "> Mid tip:"; đáp án 124 từ (dưới 150) | Sửa "Thủ thư"; đổi "> Senior tip:"; bổ sung đáp án lên 155 từ |
| sql-141 | không lỗi | không lỗi |
| sql-142 | không lỗi | không lỗi |
| sql-143 | không lỗi | không lỗi |
| sql-144 | đáp án 133 từ (dưới 150) | Bổ sung đáp án lên 166 từ |
| sql-145 | không lỗi | không lỗi |
| sql-146 | không lỗi | không lỗi |

Các kiểm tra khác đã qua: không backtick, không `${`, không ký tự Trung/Nhật/Hàn, không đầu dòng `+- `, ~~~ đóng mở đủ, không heading trùng, mỗi câu đủ **Tóm tắt:** / ### Ví dụ đời thực / ### Trả lời mẫu khi phỏng vấn / > Senior tip: / follow, số object không đổi.
Reviewed-by: kilo (T3876R)
