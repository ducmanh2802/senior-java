# T4280 — Rà soát chất lượng 10 câu hỏi trong q-devops.js (chủ đề devops)

Status: DONE
Agent: (free)
Owns: `js/data/q-devops.js`
Audit-ids: devops-052 devops-053 devops-054 devops-055 devops-056 devops-057 devops-058 devops-059 devops-060 devops-061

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
`node --check js/data/q-devops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4280-audit-q-devops-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| devops-052 | Heading "### Ví dụ đời thường" trùng ngữ với "### Ví dụ đời thực" hiện có | Đổi thành "### Hiểu nhanh"; mẫu 179 từ OK |
| devops-053 | Cùng trên; Trả lời mẫu chỉ 146 từ (<150) | Đổi heading; thêm câu vào mẫu → 171 từ |
| devops-054 | Cùng trên; Trả lời mẫu chỉ 144 từ | Đổi heading; thêm câu vào mẫu → 174 từ |
| devops-055 | Heading "### Ví dụ đời thường" | Đổi thành "### Hiểu nhanh"; mẫu 163 từ OK |
| devops-056 | Cùng trên; Trả lời mẫu chỉ 128 từ | Đổi heading; thêm câu vào mẫu → 166 từ |
| devops-057 | Mục trùng "### Trả lời phỏng vấn" + "### Trả lời mẫu khi phỏng vấn"; mẫu 121 từ | Xoá mục trùng, giữ mẫu khi phỏng vấn; thêm câu → 164 từ |
| devops-058 | Mục trùng; mẫu 116 từ | Xoá mục trùng; thêm câu → 174 từ |
| devops-059 | Mục trùng; mẫu 112 từ | Xoá mục trùng; thêm câu → 170 từ |
| devops-060 | Mục trùng; mẫu 125 từ | Xoá mục trùng; thêm câu → 168 từ |
| devops-061 | Mục trùng; mẫu 106 từ | Xoá mục trùng; thêm câu → 169 từ |

Không đổi id, không thay đổi số object, không sửa câu hỏi khác. validate OK, check-owned OK.
