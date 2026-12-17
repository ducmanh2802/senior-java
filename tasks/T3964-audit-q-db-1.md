# T3964 — Rà soát chất lượng 10 câu hỏi trong q-spring-data.js (chủ đề db)

Status: DONE
Agent: (free)
Owns: `js/data/q-spring-data.js`
Audit-ids: db-012 db-013 db-014 db-015 db-016 db-017 db-018 db-019 db-020 db-021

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
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3964-audit-q-db-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| db-012 | Trích dẫn cờ transaction_timeout (PG 17) không tồn tại trong PostgreSQL ⇒ sai kỹ thuật trong mục "Cách phòng tránh" | Xoá câu trích dẫn sai |
| db-013 | không lỗi | - |
| db-014 | không lỗi | - |
| db-015 | không lỗi | - |
| db-016 | không lỗi | - |
| db-017 | không lỗi | - |
| db-018 | không lỗi | - |
| db-019 | không lỗi | - |
| db-020 | không lỗi | - |
| db-021 | không lỗi | - |

Ghi chú bổ sung: validate.js toàn khoá vẫn báo Lỗi do hai file NGOÀI phạm vi task (lỗi sẵn có, không do task này):
- js/data/q-remote.js: lỗi cú pháp `Unexpected identifier 'tắt'` (ngăn build-light-index.js chạy ⇒ index-light.js bị báo cũ).
- js/data/upwork.js: các lỗi `related "remote-XXX" không tồn tại` (sẵn có ở HEAD).
Theo AGENTS.md mục 3, không được sửa file không sở hữu. File sở hữu js/data/q-spring-data.js đã sạch: `node --check` OK, `check-owned: OK`, cả 10 id audit đã kiểm tra (chỉ db-012 cần sửa).
Reviewed-by: kilo (T3964R)
