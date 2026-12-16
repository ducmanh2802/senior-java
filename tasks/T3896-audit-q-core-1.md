# T3896 — Rà soát chất lượng 10 câu hỏi trong q-java.js (chủ đề core)

Status: DONE
Agent: (free)
Owns: `js/data/q-java.js`
Audit-ids: core-135 core-136 core-137 collections-006 collections-007 collections-008 collections-009 collections-010 collections-011 collections-012

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-java.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3896-audit-q-core-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| core-135 | Trả lời mẫu dưới 150 từ | Đã mở rộng lên ~175 từ, giọng nói Senior |
| core-136 | Trả lời mẫu dưới 150 từ | Đã mở rộng lên ~170 từ, giọng nói Senior |
| core-137 | ~~seq~~ actors không khớp tên trong mũi tên (Result<Number, Err> vs Result); Trả lời mẫu dưới 150 từ | Đã sửa actors thành `Caller | Result | Function`; đã mở rộng trả lời mẫu lên ~160 từ |
| collections-006 | Trả lời mẫu dưới 150 từ | Đã mở rộng lên ~165 từ, giọng nói Senior |
| collections-007 | Trả lời mẫu dưới 150 từ | Đã mở rộng lên ~160 từ, giọng nói Senior |
| collections-008 | Trả lời mẫu dưới 150 từ | Đã mở rộng lên ~165 từ, giọng nói Senior |
| collections-009 | Trả lời mẫu dưới 150 từ | Đã mở rộng lên ~170 từ, giọng nói Senior |
| collections-010 | Trả lời mẫu dưới 150 từ | Đã mở rộng lên ~155 từ, giọng nói Senior |
| collections-011 | Trả lời mẫu dưới 150 từ | Đã mở rộng lên ~170 từ, giọng nói Senior |
| collections-012 | Trả lời mẫu dưới 150 từ | Đã mở rộng lên ~170 từ, giọng nói Senior |
Reviewed-by: kilo (T3896R)
