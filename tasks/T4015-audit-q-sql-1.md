# T4015 — Rà soát chất lượng 4 câu hỏi trong q-sql.js (chủ đề sql)

Status: DONE
Agent: (free)
Owns: `js/data/q-sql.js`
Audit-ids: sql-147 sql-148 sql-149 sql-150

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 4 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-sql.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-sql.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4015-audit-q-sql-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| sql-147 | Thiếu `### Ví dụ đời thực`; `### Trả lời mẫu khi phỏng vấn` ~110 từ (thiếu 150–220) | Đã thêm `### Ví dụ đời thực` (dashboard 200 danh mục, 2,4s→18ms); mở rộng Trả lời mẫu ~160 từ |
| sql-148 | Thiếu `### Ví dụ đời thực`; `### Trả lời mẫu khi phỏng vấn` ~94 từ (dưới 100) | Đã thêm `### Ví dụ đời thực` (báo cáo 50k khách, 8,5s→320ms); mở rộng Trả lời mẫu ~165 từ |
| sql-149 | Thiếu `### Ví dụ đời thực`; `### Trả lời mẫu khi phỏng vấn` ~116 từ (thiếu 150–220) | Đã thêm `### Ví dụ đời thực` (ví điện tử 200k tx/h, Lost Update→0); mở rộng Trả lời mẫu ~175 từ |
| sql-150 | Thiếu `### Ví dụ đời thực`; `### Trả lời mẫu khi phỏng vấn` ~117 từ (thiếu 150–220) | Đã thêm `### Ví dụ đời thực` (API 5M dòng, 3,8s→18ms); mở rộng Trả lời mẫu ~170 từ |
Reviewed-by: kilo (T4015R)
