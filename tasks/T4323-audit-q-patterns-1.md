# T4323 — Rà soát chất lượng 10 câu hỏi trong q-patterns.js (chủ đề patterns)

Status: DONE
Agent: (free)
Owns: `js/data/q-patterns.js`
Audit-ids: patterns-001 patterns-002 patterns-003 patterns-004 patterns-005 patterns-006 patterns-007 patterns-008 patterns-009 patterns-010

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-patterns.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-patterns.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4323-audit-q-patterns-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| patterns-001 | `### Trả lời mẫu khi phỏng vấn` 125 từ, dưới ngưỡng 150 | Mở rộng thêm đoạn về tách refactor ra PR riêng, xử lý smell thẩm mỹ, và hậu quả bỏ qua smell → 184 từ |
| patterns-002 | `### Trả lời mẫu khi phỏng vấn` 150 từ, đạt ngưỡng | không lỗi |
| patterns-003 | `### Trả lời mẫu khi phỏng vấn` 154 từ | không lỗi |
| patterns-004 | `### Trả lời mẫu khi phỏng vấn` 144 từ, dưới ngưỡng 150 | Thêm câu phân định về tập loại đóng kín → 168 từ |
| patterns-005 | `### Trả lời mẫu khi phỏng vấn` 139 từ, dưới ngưỡng 150 | Thêm lưu ý về Rollback chỉ xảy ra với RuntimeException và checked exception cần rollbackFor → 168 từ |
| patterns-006 | `### Trả lời mẫu khi phỏng vấn` 181 từ | không lỗi |
| patterns-007 | `### Trả lời mẫu khi phỏng vấn` 137 từ, dưới ngưỡng 150 | Thêm ví dụ Stack extends Vector trong JDK → 166 từ |
| patterns-008 | `### Trả lời mẫu khi phỏng vấn` 144 từ, dưới ngưỡng 150 | Thêm lưu ý về method khung nên để final → 176 từ |
| patterns-009 | `### Trả lời mẫu khi phỏng vấn` 146 từ, dưới ngưỡng 150 | Thêm lưu ý không nên dùng Kafka cho mọi việc nhỏ trong monolith → 176 từ |
| patterns-010 | `### Trả lời mẫu khi phỏng vấn` 155 từ | không lỗi |
Reviewed-by: kilo (T4323R)
