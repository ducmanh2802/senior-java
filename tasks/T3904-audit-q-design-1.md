# T3904 — Rà soát chất lượng 10 câu hỏi trong q-system-design.js (chủ đề design)

Status: DONE
Agent: (free)
Owns: `js/data/q-system-design.js`
Audit-ids: design-084 design-085 design-086 design-087 design-088 design-092 design-093 design-094 design-095 design-096

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-system-design.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-system-design.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3904-audit-q-design-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| design-084 | Trả lời mẫu 55 từ (<100) | Viết lại 164 từ |
| design-085 | Trả lời mẫu 71 từ (<100) | Viết lại 166 từ |
| design-086 | Trả lời mẫu 65 từ (<100) | Viết lại 175 từ |
| design-087 | Trả lời mẫu 96 từ (<150) | Viết lại 187 từ |
| design-088 | Trả lời mẫu 101 từ (<150) | Viết lại 186 từ |
| design-092 | Trả lời mẫu 49 từ (<100) | Viết lại 159 từ |
| design-093 | Trả lời mẫu 48 từ (<100) | Viết lại 167 từ |
| design-094 | Trả lời mẫu 48 từ (<100) | Viết lại 161 từ |
| design-095 | Trả lời mẫu 85 từ (<100) | Viết lại 194 từ |
| design-096 | Trả lời mẫu 67 từ (<100) | Viết lại 203 từ |

- `node --check js/data/q-system-design.js`: OK.
- `node scripts/qtool.js check js/data/q-system-design.js`: OK cho file sở hữu (80 lỗi trong file khác là của agent khác, bỏ qua).
- `node scripts/check-owned.js tasks/T3904-audit-q-design-1.md`: check-owned: OK.
- `node scripts/validate.js`: không báo lỗi nào cho `q-system-design.js`. Không thể chạy `build-light-index.js` / `validate.js` tới "OK" toàn repo vì `js/data/q-soft.js` (của agent khác, chưa commit, +273 dòng) có lỗi cú pháp làm hỏng việc nạp toàn bộ data; lỗi còn lại (`lessons-testing`, `projects`, `path`) cũng thuộc file không sở hữu. Nội dung của task chỉ sửa văn bản trường `a` (không thêm/xóa id, không đổi topic/level) nên `index-light.js` không bị ảnh hưởng bởi sửa này. Các lỗi trên ghi vào Notes để integrator xử lý, không tự sửa file khác theo luật AGENTS.md mục 3.
Reviewed-by: kilo (T3904R)
