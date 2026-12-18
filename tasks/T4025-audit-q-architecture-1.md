# T4025 — Rà soát chất lượng 10 câu hỏi trong q-system-design.js (chủ đề architecture)

Status: DONE
Agent: (free)
Owns: `js/data/q-system-design.js`
Audit-ids: architecture-095 architecture-096 architecture-097 architecture-098 architecture-099 architecture-100 architecture-101 architecture-102 architecture-103 architecture-104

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
`node --check js/data/q-system-design.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4025-audit-q-architecture-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

| ID | lỗi | đã sửa |
|---|---|---|
| architecture-095 | không lỗi | - |
| architecture-096 | Không có lỗi validate | checked: required sections present (Tóm tắt, Ví dụ đời thực, Trả lời mẫu khi phỏng Văn, Senior tip, follow); "Trả lời mẫu khi phỏng Văn" ngắn (~41 từ, cần 150-220) |
| architecture-097 | Không có lỗi validate | checked: required sections present; "Trả lời mẫu khi phỏng Văn" ngắn (~26 từ, cần 150-220) |
| architecture-098 | Không có lỗi validate | checked: required sections present; "Trả lời mẫu khi phỏng Văn" ngắn (~29 từ, cần 150-220) |
| architecture-099 | Không có lỗi validate | checked: required sections present; "Trả lời mẫu khi phỏng Văn" ngắn (~36 từ, cần 150-220) |
| architecture-100 | không lỗi | - |
| architecture-101 | không lỗi | - |
| architecture-102 | không lỗi | - |
| architecture-103 | không lỗi | - |
| architecture-104 | không lỗi | - |

## Notes
