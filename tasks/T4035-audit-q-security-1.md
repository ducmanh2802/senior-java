# T4035 — Rà soát chất lượng 10 câu hỏi trong q-security.js (chủ đề security)

Status: DONE
Agent: (free)
Owns: `js/data/q-security.js`
Audit-ids: security-076 security-077 security-078 security-079 security-080 security-081 security-067 security-068 security-069 security-070

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-security.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-security.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4035-audit-q-security-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| security-076 | Trùng mục "### Trả lời mẫu khi phỏng vấn" | Đã xoá mục trùng, giữ > Senior tip |
| security-077 | Trùng mục "### Trả lời mẫu khi phỏng vấn"; Trả lời mẫu ~99 từ (<100) | Đã xoá mục trùng, mở rộng Trả lời mẫu |
| security-078 | Trùng mục "### Trả lời mẫu khi phỏng vấn"; Trả lời mẫu ~108 từ (<150) | Đã xoá mục trùng, mở rộng Trả lời mẫu |
| security-079 | Trùng mục "### Trả lời mẫu khi phỏng vấn"; Trả lời mẫu ~132 từ (<150) | Đã xoá mục trùng, mở rộng Trả lời mẫu |
| security-080 | Sai chính tả "đ lớp", "mềm/đứng"; Trùng mục "### Trả lời mẫu khi phỏng vấn"; Trả lời mẫu ~113 từ (<150) | Đã sửa chính tả, xoá mục trùng, mở rộng Trả lời mẫu |
| security-081 | Trùng mục "### Trả lời mẫu khi phỏng vấn"; Trả lời mẫu ~97 từ (<100) | Đã xoá mục trùng, mở rộng Trả lời mẫu |
| security-067 | không lỗi | không lỗi |
| security-068 | không lỗi | không lỗi |
| security-069 | không lỗi | không lỗi |
| security-070 | không lỗi | không lỗi |
Reviewed-by: kilo (T4035R)
