# T3841 — Rà soát chất lượng 10 câu hỏi trong q-spring-data.js (chủ đề spring)

Status: DONE
Agent: (free)
Owns: `js/data/q-spring-data.js`
Audit-ids: spring-162 spring-163 spring-164 jpa-001 jpa-002 jpa-003 jpa-004 jpa-005 jpa-006 jpa-007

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
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3841-audit-q-spring-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| spring-162 | Dấu đầu dòng `+- ` trong mục Thuật ngữ cần nắm và Lỗi hay gặp; `### Trả lời mẫu khi phỏng vấn` dưới 150 từ | Đổi `+- ` thành `- `; mở rộng câu trả lời phỏng vấn lên trên 150 từ |
| spring-163 | Dấu đầu dòng `+- ` trong mục Thuật ngữ cần nắm, Xử lý request và Lỗi hay gặp; `### Trả lời mẫu khi phỏng vấn` dưới 150 từ | Đổi `+- ` thành `- `; mở rộng câu trả lời phỏng vấn lên trên 150 từ |
| spring-164 | Dấu đầu dòng `+- ` trong mục Thuật ngữ cần nắm và Lỗi hay gặp; `### Trả lời mẫu khi phỏng vấn` dưới 150 từ | Đổi `+- ` thành `- `; mở rộng câu trả lời phỏng vấn lên trên 150 từ |
| jpa-001 | `### Trả lời mẫu khi phỏng vấn` dưới 150 từ | Mở rộng câu trả lời phỏng vấn lên trên 150 từ |
| jpa-002 | `### Trả lời mẫu khi phỏng vấn` dưới 150 từ | Mở rộng câu trả lời phỏng vấn lên trên 150 từ |
| jpa-003 | `### Trả lời mẫu khi phỏng vấn` dưới 150 từ | Mở rộng câu trả lời phỏng vấn lên trên 150 từ |
| jpa-004 | `### Trả lời mẫu khi phỏng vấn` dưới 150 từ | Mở rộng câu trả lời phỏng vấn lên trên 150 từ |
| jpa-005 | `### Trả lời mẫu khi phỏng vấn` dưới 100 từ | Viết lại/mở rộng câu trả lời phỏng vấn lên trên 150 từ |
| jpa-006 | `### Trả lời mẫu khi phỏng vấn` dưới 150 từ | Mở rộng câu trả lời phỏng vấn lên trên 150 từ |
| jpa-007 | `### Trả lời mẫu khi phỏng vấn` dưới 150 từ | Mở rộng câu trả lời phỏng vấn lên trên 150 từ |

Reviewed-by: kilo (T3841R)
