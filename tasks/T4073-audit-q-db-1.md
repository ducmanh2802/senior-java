# T4073 — Rà soát chất lượng 10 câu hỏi trong q-spring-data.js (chủ đề db)

Status: DONE
Agent: (free)
Owns: `js/data/q-spring-data.js`
Audit-ids: db-059 db-060 db-061 db-062 db-063 db-064 db-065 db-066 db-067 db-068

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-spring-data.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4073-audit-q-db-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| db-059 | Trả lời mẫu 116 từ (≥100, không bắt buộc viết lại theo quy tắc <100) | không lỗi |
| db-060 | Trả lời mẫu 99 từ (<100) | viết lại lên 162 từ |
| db-061 | Trả lời mẫu 92 từ (<100) | viết lại lên 169 từ |
| db-062 | Trả lời mẫu 89 từ (<100) | viết lại lên 165 từ |
| db-063 | Trả lời mẫu 79 từ (<100) | viết lại lên 167 từ |
| db-064 | Trả lời mẫu 138 từ (≥100) | không lỗi |
| db-065 | Đủ các phần, markup hợp lệ, follow 2 câu | không lỗi |
| db-066 | Đủ các phần, markup hợp lệ, follow 2 câu | không lỗi |
| db-067 | Đủ các phần, markup hợp lệ, follow 2 câu | không lỗi |
| db-068 | Trả lời mẫu 146 từ (≥100) | không lỗi |

Ghi chú: validate.js và check-owned chỉ báo lỗi/cảnh báo của các file KHÔNG thuộc task này (quiz-ops.js cú pháp, index-light.js đã cũ, labs-thread-test.js, quiz-spring_fixed.js chưa khai báo manifest) — do các agent khác sở hữu, không sửa theo luật #3 AGENTS.md.