# T4001 — Rà soát chất lượng 8 câu hỏi trong q-kotlin.js (chủ đề kotlin)

Status: DONE
Agent: (free)
Owns: `js/data/q-kotlin.js`
Audit-ids: kotlin-061 kotlin-062 kotlin-063 kotlin-064 kotlin-065 kotlin-066 kotlin-067 kotlin-068

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 8 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-kotlin.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-kotlin.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4001-audit-q-kotlin-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| kotlin-061 | không lỗi | không sửa |
| kotlin-062 | không lỗi | không sửa |
| kotlin-063 | Trả lời mẫu khi phỏng vấn 121 từ (dưới 150) | Mở rộng thành 210 từ, thêm chi tiết cơ chế SAM conversion, unboxing NPE, adapter pattern, contract test |
| kotlin-064 | không lỗi | không sửa |
| kotlin-065 | không lỗi | không sửa |
| kotlin-066 | Trả lời mẫu khi phỏng vấn 121 từ (dưới 150) | Mở rộng thành 202 từ, thêm chi tiết stack trace, adapter với require, @NullMarked/JSpecify, -Xjsr305=strict, contract test |
| kotlin-067 | không lỗi | không sửa |
| kotlin-068 | không lỗi | không sửa |

Tất cả 8 câu hỏi: cú pháp hợp lệ (`node --check` OK), validate không báo lỗi mới, `check-owned: OK`, interview answers trong khoảng 150–220 từ, đủ các phần bắt buộc, không trùng heading, không bullet rác, không ký tự CJK, markup chuẩn.Reviewed-by: kilo (T4001R)
