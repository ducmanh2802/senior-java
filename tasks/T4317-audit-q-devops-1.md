# T4317 — Rà soát chất lượng 10 câu hỏi trong q-devops.js (chủ đề devops)

Status: DONE
Agent: (free)
Owns: `js/data/q-devops.js`
Audit-ids: devops-172 devops-173 devops-174 devops-175 devops-176 devops-177 devops-178 devops-179 devops-180 devops-181

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-devops.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-devops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4317-audit-q-devops-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| devops-172 | `### Trả lời mẫu` chỉ ~60 từ (<150) | Viết lại khoảng 214 từ, giọng Senior, giữ phần còn lại |
| devops-173 | `### Trả lời mẫu` chỉ ~49 từ | Viết lại khoảng 210 từ |
| devops-174 | `### Trả lời mẫu` chỉ ~62 từ | Viết lại khoảng 217 từ |
| devops-175 | `### Trả lời mẫu` chỉ ~123 từ | Viết lại khoảng 217 từ |
| devops-176 | `### Trả lời mẫu` chỉ ~132 từ | Viết lại khoảng 213 từ |
| devops-177 | `### Trả lời mẫu` chỉ ~136 từ | Viết lại khoảng 212 từ |
| devops-178 | `### Trả lời mẫu` chỉ ~125 từ | Viết lại khoảng 218 từ |
| devops-179 | `### Trả lời mẫu` chỉ ~146 từ | Viết lại khoảng 218 từ |
| devops-180 | `### Trả lời mẫu` chỉ ~143 từ | Viết lại khoảng 217 từ |
| devops-181 | `### Trả lời mẫu` chỉ ~124 từ | Viết lại khoảng 216 từ |

Lưu ý: chỉ sửa field `a` (mục `### Trả lời mẫu khi phỏng vấn`) của 10 id audit; số object không đổi; không đổi id, không xóa mục, không thêm backtick/`${`. Có overlap chủ đề với các câu khác trong file (devops-172/177 expand/contract, devops-173/178 CI/CD, devops-174/179 OOM+NMT) do nội dung đã có sẵn, chỉ rà soát không xóa.