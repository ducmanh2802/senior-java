# T4199 — Rà soát chất lượng 10 câu hỏi trong q-aws.js (chủ đề aws)

Status: DONE
Agent: (free)
Owns: `js/data/q-aws.js`
Audit-ids: aws-041 aws-042 aws-043 aws-044 aws-045 aws-046 aws-047 aws-048 aws-049 aws-050

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-aws.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-aws.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4199-audit-q-aws-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| aws-041 | `### Trả lời mẫu khi phỏng vấn` 84 từ (<150) | Mở rộng lên 178 từ, giọng Senior, giữ nghĩa kỹ thuật |
| aws-042 | `### Trả lời mẫu khi phỏng vấn` 73 từ (<150) | Mở rộng lên 162 từ |
| aws-043 | `### Trả lời mẫu khi phỏng vấn` 88 từ (<150) | Mở rộng lên 163 từ |
| aws-044 | `### Trả lời mẫu khi phỏng vấn` 84 từ (<150) | Mở rộng lên 158 từ |
| aws-045 | `### Trả lời mẫu khi phỏng vấn` 85 từ (<150) | Mở rộng lên 163 từ |
| aws-046 | `### Trả lời mẫu khi phỏng vấn` 67 từ (<150) | Mở rộng lên 167 từ |
| aws-047 | không lỗi (178 từ) | — |
| aws-048 | không lỗi (188 từ) | — |
| aws-049 | không lỗi (169 từ) | — |
| aws-050 | không lỗi (175 từ) | — |

Chỉ sửa field `a` (phần `### Trả lời mẫu khi phỏng vấn`) của 6 id aws-041..046, số object không đổi, không đổi id, không backtick/`${`. `node --check js/data/q-aws.js` OK; `node scripts/check-owned.js tasks/T4199-audit-q-aws-1.md` → check-owned: OK.

Lưu ý: `node scripts/validate.js` và `node scripts/build-light-index.js` báo lỗi ở các file không sở hữu (`lessons-jvm.js`, `path.js`, `related-index.js`, `search-index.js`, `index-light.js` cũ) — đây là trạng thái trước của worktree chia sẻ, không do file `js/data/q-aws.js` và không được phép sửa theo luật 3 (chỉ sửa file Owns).
Reviewed-by: kilo (T4199R)
