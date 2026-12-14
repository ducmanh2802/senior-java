# T3689 — Rà soát chất lượng 10 câu hỏi trong q-system-design.js (chủ đề design)

Status: DONE
Agent: (free)
Owns: `js/data/q-system-design.js`
Audit-ids: design-011 design-012 design-013 design-014 design-015 design-016 design-017 design-018 design-019 design-020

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
`node --check js/data/q-system-design.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3689-audit-q-design-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| design-011 | Mô tả MongoDB trong PACELC gây hiểu nhầm cơ chế (majority không đồng nghĩa AP khi partition); hàng session/token nói Redis cluster nhất quán mạnh theo key trong khi đọc replica là eventual | Sửa bullet MongoDB theo read/write concern (majority ưu tiên consistency, secondary chấp nhận cũ); sửa hàng session thành Redis đọc từ primary, DynamoDB strongly consistent read |
| design-012 | không lỗi | Không sửa |
| design-013 | Mục Trả lời mẫu khi phỏng vấn chỉ 125 từ, dưới ngưỡng 150–220 từ | Thêm câu về materialize cron một tiến trình/unique theo tên+thời điểm, retry backoff cho lỗi tạm thời và DLQ/replay cho lỗi dữ liệu, nói rõ at-least-once, đưa mục lên 185 từ |
| design-014 | không lỗi | Không sửa |
| design-015 | Mục Trả lời mẫu khi phỏng vấn 225 từ, vượt ngưỡng 220 từ | Cắt hai cụm thừa ((chèn) vào B-tree ở mép phải; chú thích UUIDv7 trùng với thân bài), đưa mục về 205 từ |
| design-016 | Mục Trả lời mẫu khi phỏng vấn 231 từ, vượt ngưỡng 220 từ | Bỏ ba chú thích trong ngoặc đã có ở thân bài (câu lệnh cập nhật có điều kiện; tình huống tranh chấp; lời gọi xác nhận…), đưa mục về 212 từ |
| design-017 | không lỗi | Không sửa |
| design-018 | không lỗi | Không sửa |
| design-019 | không lỗi | Không sửa |
| design-020 | Viết "hash số thẻ (tokenization)" đồng nhất hai cơ chế khác nhau | Đổi thành "tokenize hoặc hash số thẻ" |

Đã chạy: `node --check js/data/q-system-design.js` OK; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/qtool.js check` cho 10 id → OK. Số từ mục Trả lời mẫu sau sửa: design-011 210, design-012 205, design-013 185, design-014 193, design-015 205, design-016 212, design-017 195, design-018 178, design-019 189, design-020 202 (đều 150–220). Không còn chữ Trung/Nhật/Hàn, không backtick/`${` thừa, không heading trùng, không `+- `; cả 10 câu không dùng `~~~seq` nên không có actor thiếu khai báo, các khối `~~~flow` qua validator.
Reviewed-by: kilo (T3689R)
