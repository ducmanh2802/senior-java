# T3855 — Rà soát chất lượng 10 câu hỏi trong q-spring-data.js (chủ đề jpa)

Status: DONE
Agent: (free)
Owns: `js/data/q-spring-data.js`
Audit-ids: jpa-008 jpa-009 jpa-010 jpa-011 jpa-012 jpa-013 jpa-014 jpa-015 jpa-016 jpa-017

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
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3855-audit-q-jpa-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| jpa-008 | không lỗi | — |
| jpa-009 | `### Trả lời mẫu khi phỏng vấn` dưới 150 từ | Thêm câu khuyên ArchUnit rule + xem xét Hibernate proxy trước `> Senior tip:` |
| jpa-010 | `### Trả lời mẫu khi phỏng vấn` dưới 150 từ | Thêm câu tách query tránh OOM trước `> Senior tip:` |
| jpa-011 | `### Trả lời mẫu khi phỏng vấn` dưới 150 từ | Thêm câu bật fail_on_pagination_over_collection_fetch + keyset pagination trước `> Senior tip:` |
| jpa-012 | không lỗi | — |
| jpa-013 | `### Trả lời mẫu khi phỏng vấn` dưới 150 từ | Thêm câu chia chunk CSV + commit theo chunk trước `> Senior tip:` |
| jpa-014 | `### Trả lời mẫu khi phỏng vấn` dưới 150 từ | Thêm câu test snapshot JSON + tắt OSIV trước `> Senior tip:` |
| jpa-015 | `### Trả lời mẫu khi phỏng vấn` dưới 150 từ | Thêm câu rủi ro migrate dữ liệu trước `> Senior tip:` |
| jpa-016 | `### Trả lời mẫu khi phỏng vấn` dưới 150 từ | Thêm câu chỉ bật read-only ở method chỉ đọc trước `> Senior tip:` |
| jpa-017 | không lỗi | — |
Reviewed-by: kilo (T3855R)
