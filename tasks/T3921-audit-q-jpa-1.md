# T3921 — Rà soát chất lượng 10 câu hỏi trong q-spring-data.js (chủ đề jpa)

Status: DONE
Agent: (free)
Owns: `js/data/q-spring-data.js`
Audit-ids: jpa-089 jpa-090 jpa-091 jpa-092 jpa-093 jpa-094 jpa-095 jpa-096 jpa-097 jpa-098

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
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3921-audit-q-jpa-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| jpa-089 | ### Trả lời mẫu khi phỏng vấn chỉ 143 words (<150) | Đã viết lại, đủ 150–220 words (207 words) |
| jpa-090 | không lỗi | không lỗi |
| jpa-091 | không lỗi | không lỗi |
| jpa-092 | không lỗi | không lỗi |
| jpa-093 | ### Trả lời mẫu khi phỏng vấn chỉ 78 words (<150) | Đã viết lại, đủ 150–220 words (156 words) |
| jpa-094 | ### Trả lời mẫu khi phỏng vấn chỉ 47 words (<150) | Đã viết lại, đủ 150–220 words (161 words) |
| jpa-095 | ### Trả lời mẫu khi phỏng vấn chỉ 61 words (<150) | Đã viết lại, đủ 150–220 words (152 words) |
| jpa-096 | ### Trả lời mẫu khi phỏng vấn chỉ 130 words (<150) | Đã viết lại, đủ 150–220 words (177 words) |
| jpa-097 | ### Trả lời mẫu khi phỏng vấn chỉ 120 words (<150) | Đã viết lại, đủ 150–220 words (168 words) |
| jpa-098 | ### Trả lời mẫu khi phỏng vấn chỉ 140 words (<150) | Đã viết lại, đủ 150–220 words (175 words) |Reviewed-by: kilo (T3921R)
