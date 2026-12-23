# T4324 — Rà soát chất lượng 10 câu hỏi trong q-devops.js (chủ đề devops)

Status: DONE
Agent: (free)
Owns: `js/data/q-devops.js`
Audit-ids: devops-192 devops-193 devops-194 devops-195 devops-196 devops-197 devops-198 devops-199 devops-200 devops-201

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
`node --check js/data/q-devops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4324-audit-q-devops-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| devops-192 | `### Trả lời mẫu khi phỏng vấn` chỉ 32 từ (<100 từ) | Viết lại 180 từ, giọng Senior, đủ ý |
| devops-193 | `### Trả lời mẫu khi phỏng vấn` 37 từ | Viết lại 155 từ |
| devops-194 | `### Trả lời mẫu khi phỏng vấn` 34 từ | Viết lại 155 từ |
| devops-195 | `### Trả lời mẫu khi phỏng vấn` 99 từ | Viết lại 180 từ |
| devops-196 | `### Trả lời mẫu khi phỏng vấn` 118 từ; viết nhầm "ít nhiễu hơn ít nhiễm hơn p99" | Viết lại 178 từ, sửa thành "ít nhiễu hơn p99" |
| devops-197 | `### Trả lời mẫu khi phỏng vấn` 112 từ | Viết lại 164 từ |
| devops-198 | Hai heading `### Ví dụ đời thực` trùng lặp | Đổi heading thứ hai thành `### Tiêu chí đo lường` |
| devops-199 | Heading `### Ví dụ` không chuẩn | Đổi thành `### Ví dụ đời thực` |
| devops-200 | `### Trả lời mẫu khi phỏng vấn` 140 từ (<150); heading `### Ví dụ` không chuẩn | Viết lại 166 từ; đổi heading thành `### Ví dụ đời thực` |
| devops-201 | `### Trả lời mẫu khi phỏng vấn` 139 từ (<150) | Viết lại 166 từ |
