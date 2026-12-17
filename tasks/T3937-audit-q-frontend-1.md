# T3937 — Rà soát chất lượng 10 câu hỏi trong q-frontend.js (chủ đề frontend)

Status: DONE
Agent: (free)
Owns: `js/data/q-frontend.js`
Audit-ids: frontend-011 frontend-012 frontend-013 frontend-014 frontend-015 frontend-016 frontend-017 frontend-018 frontend-019 frontend-020

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-frontend.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-frontend.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3937-audit-q-frontend-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| frontend-011 | `### Trả lời mẫu khi phỏng vấn` dưới 100 từ (78) | Viết lại dài 174 từ, giọng ứng viên Senior |
| frontend-012 | `### Trả lời mẫu khi phỏng vấn` dưới 100 từ (86) | Viết lại dài 184 từ |
| frontend-013 | `### Trả lời mẫu khi phỏng vấn` dưới 100 từ (56) | Viết lại dài 184 từ |
| frontend-014 | `### Trả lời mẫu khi phỏng vấn` dưới 100 từ (46) | Viết lại dài 196 từ |
| frontend-015 | `### Trả lời mẫu khi phỏng vấn` dưới 100 từ (40) | Viết lại dài 184 từ |
| frontend-016 | `### Trả lời mẫu khi phỏng vấn` dưới 150 từ (~124) | Viết lại dài 209 từ |
| frontend-017 | `### Trả lời mẫu khi phỏng vấn` dưới 100 từ (~99) | Viết lại dài 194 từ |
| frontend-018 | `### Trả lời mẫu khi phỏng vấn` dưới 100 từ (~90) | Viết lại dài 205 từ |
| frontend-019 | `### Trả lời mẫu khi phỏng vấn` dưới 100 từ (~72) | Viết lại dài 219 từ |
| frontend-020 | `### Trả lời mẫu khi phỏng vấn` dưới 100 từ (~75) | Viết lại dài 210 từ |

Không lỗi markup (không backtick, không `${`, ~~~ đóng/mở đủ, ~~~seq actors đủ), không lẫn ký tự Trung/Nhật/Hàn, không mục trùng lặp. Chỉ sửa phần `### Trả lời mẫu khi phỏng vấn` của 10 id trong Audit-ids, số object trước/sau bằng nhau.
Reviewed-by: kilo (T3937R)
