# T3916 — Rà soát chất lượng 10 câu hỏi trong q-spring-data.js (chủ đề jpa)

Status: DONE
Agent: (free)
Owns: `js/data/q-spring-data.js`
Audit-ids: jpa-079 jpa-080 jpa-081 jpa-082 jpa-083 jpa-084 jpa-085 jpa-086 jpa-087 jpa-088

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
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3916-audit-q-jpa-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| jpa-079 | không lỗi | — |
| jpa-080 | không lỗi | — |
| jpa-081 | không lỗi | — |
| jpa-082 | không lỗi | — |
| jpa-083 | `### Trả lời mẫu khi phỏng vấn` 113 từ, dưới 150 | Mở rộng thêm về kỹ năng team, test mapper với embedded DB |
| jpa-084 | `### Trả lời mẫu khi phỏng vấn` 123 từ, dưới 150 | Mở rộng thêm về lazy loading, phát hiện N+1 bằng log SQL/p6spy |
| jpa-085 | `### Trả lời mẫu khi phỏng vấn` 127 từ, dưới 150 | Mở rộng thêm về batch_size 500-1000, review SQL với DBA |
| jpa-086 | `### Trả lời mẫu khi phỏng vấn` 113 từ, dưới 150 | Mở rộng thêm về migrate dần dần, query cao rủi ro chuyển đầu tiên |
| jpa-087 | `### Trả lời mẫu khi phỏng vấn` 142 từ, dưới 150 | Mở rộng thêm về kiểm tra hibernate.format_sql=true trước deploy |
| jpa-088 | `### Trả lời mẫu khi phỏng vấn` 136 từ, dưới 150 | Mở rộng thêm về projection không đủ, COALESCE, native query |
Reviewed-by: kilo (T3916R)
