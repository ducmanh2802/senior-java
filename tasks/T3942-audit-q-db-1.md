# T3942 — Rà soát chất lượng 10 câu hỏi trong q-spring-data.js (chủ đề db)

Status: DONE
Agent: (free)
Owns: `js/data/q-spring-data.js`
Audit-ids: db-002 db-003 db-004 db-005 db-006 db-007 db-008 db-009 db-010 db-011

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
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3942-audit-q-db-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| db-002 | `### Trả lời mẫu khi phỏng vấn` chỉ 137 từ (< 150) | Viết lại 176 từ, giọng ứng viên Senior |
| db-003 | `### Trả lời mẫu khi phỏng vấn` chỉ 136 từ (< 150) | Viết lại 154 từ |
| db-004 | `### Trả lời mẫu khi phỏng vấn` chỉ 133 từ (< 150) | Viết lại 168 từ |
| db-005 | `### Trả lời mẫu khi phỏng vấn` chỉ 124 từ (< 150) | Viết lại 160 từ |
| db-006 | `### Trả lời mẫu khi phỏng vấn` chỉ 133 từ (< 150) | Viết lại 156 từ |
| db-007 | `### Trả lời mẫu khi phỏng vấn` chỉ 130 từ (< 150) | Viết lại 158 từ |
| db-008 | `### Trả lời mẫu khi phỏng vấn` chỉ 125 từ (< 150) | Viết lại 175 từ |
| db-009 | `### Trả lời mẫu khi phỏng vấn` chỉ 135 từ (< 150) | Viết lại 165 từ |
| db-010 | `### Trả lời mẫu khi phỏng vấn` chỉ 136 từ (< 150) | Viết lại 163 từ |
| db-011 | `### Trả lời mẫu khi phỏng vấn` chỉ 134 từ (< 150) | Viết lại 155 từ |

Không lỗi markup, không ký tự lạ, không bullet hỏng, ~~~seq/~~~flow hợp lệ. Số object trước/sau không đổi.
Reviewed-by: kilo (T3942R)
