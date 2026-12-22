# T4231 — Rà soát chất lượng 10 câu hỏi trong q-java.js (chủ đề modern)

Status: DONE
Agent: (free)
Owns: `js/data/q-java.js`
Audit-ids: modern-075 modern-076 modern-077 modern-078 modern-079 modern-080 modern-081 modern-082 modern-083 modern-084

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-java.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4231-audit-q-modern-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| modern-075 | `### Trả lời mẫu khi phỏng vấn` chỉ ~43 từ (< 100) | Viết lại khoảng 170 từ, giọng ứng viên Senior, đủ ý |
| modern-076 | `### Trả lời mẫu khi phỏng vấn` chỉ ~50 từ (< 100) | Viết lại khoảng 170 từ, thêm ví dụ và pitfall |
| modern-077 | `**Tóm tắt:**` 3 câu (> 2); trả lời mẫu ~85 từ (< 100) | Gộp tóm tắt thành 2 câu; viết lại trả lời mẫu khoảng 180 từ |
| modern-078 | `### Trả lời mẫu khi phỏng vấn` chỉ ~70 từ (< 100) | Viết lại khoảng 185 từ, bổ sung ví dụ production |
| modern-079 | `### Trả lời mẫu khi phỏng vấn` chỉ ~130 từ (< 150) | Viết lại khoảng 190 từ, giữ nguyên các khía cạnh kỹ thuật |
| modern-080 | không lỗi | không sửa |
| modern-081 | `### Trả lời mẫu khi phỏng vấn` chỉ ~130 từ (< 150) | Viết lại khoảng 190 từ |
| modern-082 | `### Trả lời mẫu khi phỏng vấn` chỉ ~130 từ (< 150) | Viết lại khoảng 195 từ |
| modern-083 | `### Trả lời mẫu khi phỏng vấn` chỉ ~100 từ (< 150) | Viết lại khoảng 190 từ |
| modern-084 | `### Trả lời mẫu khi phỏng vấn` chỉ ~110 từ (< 150) | Viết lại khoảng 185 từ |

`node --check js/data/q-java.js` → OK. `node scripts/check-owned.js tasks/T4231-audit-q-modern-1.md` → `check-owned: OK (js/data/q-java.js)`. `node scripts/validate.js` còn báo lỗi trước có sẵn trong file không sở hữu (`lessons-api.js` cú pháp, `path.js`, các file index) nên không thể sửa do luật chỉ sở hữu file `q-java.js`.
Reviewed-by: kilo (T4231R)
