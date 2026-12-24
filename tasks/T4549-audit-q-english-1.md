# T4549 — Rà soát chất lượng 10 câu hỏi trong q-english.js (chủ đề english)

Status: DONE
Agent: (free)
Owns: `js/data/q-english.js`
Audit-ids: english-101 english-102 english-103 english-104 english-105 english-106 english-107 english-108 english-109 english-110

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-english.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-english.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4549-audit-q-english-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|----|-----|--------|
| english-101 | Heading "### Sample spoken answer (150-250 words)" chưa đúng tên mục "### Trả lời mẫu khi phỏng vấn" | Đổi thành ### Trả lời mẫu khi phỏng vấn |
| english-102 | Heading "### Sample spoken answer (150-250 words)" chưa đúng tên mục "### Trả lời mẫu khi phỏng vấn" | Đổi thành ### Trả lời mẫu khi phỏng vấn |
| english-103 | Heading "### Sample spoken answer (150-250 words)" chưa đúng tên mục "### Trả lời mẫu khi phỏng vấn" | Đổi thành ### Trả lời mẫu khi phỏng vấn |
| english-104 | Heading "### Sample spoken answer (150-250 words)" chưa đúng tên mục "### Trả lời mẫu khi phỏng vấn" | Đổi thành ### Trả lời mẫu khi phỏng vấn |
| english-105 | Heading "### Sample spoken answer (150-250 words)" chưa đúng tên mục "### Trả lời mẫu khi phỏng vấn" | Đổi thành ### Trả lời mẫu khi phỏng vấn |
| english-106 | Heading "### Sample spoken answer (ready to say)" chưa đúng tên mục "### Trả lời mẫu khi phỏng vấn" | Đổi thành ### Trả lời mẫu khi phỏng vấn |
| english-107 | Heading "### Sample spoken answer" chưa đúng tên mục "### Trả lời mẫu khi phỏng vấn" | Đổi thành ### Trả lời mẫu khi phỏng vấn |
| english-108 | Heading "### Sample spoken answer (reading a bug report)" chưa đúng tên mục "### Trả lời mẫu khi phỏng vấn" | Đổi thành ### Trả lời mẫu khi phỏng vấn |
| english-109 | Heading "### Sample spoken answer (standup)" chưa đúng tên mục "### Trả lời mẫu khi phỏng vấn" | Đổi thành ### Trả lời mẫu khi phỏng vấn |
| english-110 | Heading "### Sample spoken answer" chưa đúng tên mục "### Trả lời mẫu khi phỏng vấn" | Đổi thành ### Trả lời mẫu khi phỏng vấn |

Các kiểm tra khác đều OK: không backtick, không `${`, ~~~seq actors đầy đủ (english-101), không ký tự Trung/Nhật/Hàn, không mục trùng, từ khóa câu trả lời mẫu 136–231 từ (trên 100 từ nên không cần viết lại).
Reviewed-by: kilo (T4549R)
