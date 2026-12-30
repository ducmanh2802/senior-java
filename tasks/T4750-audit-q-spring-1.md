# T4750 — Rà soát chất lượng 2 câu hỏi trong q-spring-data.js (chủ đề spring)

Status: DONE
Agent: claude
Reviewed-by: claude (tự rà soát, Claude làm trực tiếp)
Owns: `js/data/q-spring-data.js`
Audit-ids: spring-198 spring-199

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 2 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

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
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4750-audit-q-spring-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| spring-198 | câu tối nghĩa "thay đổi mở được đọc của bản cũ", "mở-rút" (3 chỗ); typo "cô tính năng"; nói Jackson 3 đổi toàn bộ package (annotation vẫn ở com.fasterxml.jackson.annotation); ví dụ "tổng kết sau hai tuần" mâu thuẫn lộ trình 5 service mỗi tuần một service; nguyên nhân lỗi ngày giờ mơ hồ | viết lại thành expand/contract (schema bản cũ vẫn đọc/ghi được); "cô lập"; thêm ngoại lệ annotation; "sau 5 tuần, trước mốc khóa release một tuần"; nguyên nhân: customizer mapper viết cho Jackson 2 không còn được áp dụng |
| spring-199 | Trả lời mẫu 145 từ (dưới 150); "recite" lạc tiếng Anh; "Hỗ trợ ghi nhận" thiếu chủ ngữ | thêm câu chạy NullAway mức error trong CI (175 từ); "đọc thuộc lòng"; "Bộ phận hỗ trợ ghi nhận" |
