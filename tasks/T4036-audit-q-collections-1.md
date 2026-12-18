# T4036 — Rà soát chất lượng 10 câu hỏi trong q-java.js (chủ đề collections)

Status: DONE
Agent: (free)
Owns: `js/data/q-java.js`
Audit-ids: collections-043 collections-044 collections-045 collections-046 collections-047 collections-048 collections-049 collections-050 collections-051 collections-052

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
`node --check js/data/q-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4036-audit-q-collections-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| collections-043 | Sai chữ "mất/gái" (chữ vô nghĩa) trong ví dụ đời thực | Sửa thành "mất hoặc lỗi" |
| collections-044 | Từ lác "vi m écrits" (tiếng Pháp) trong ví dụ đời thực; câu phỏng vấn 132 từ (< 150) | Sửa thành "chỉ tập trung micro-optimization"; bổ sung câu phỏng vấn (168 từ) |
| collections-045 | Sai chữ "batch dơn hàng"; câu phỏng vấn 102 từ (< 150) | Sửa thành "đơn hàng"; bổ sung câu phỏng vấn (160 từ) |
| collections-046 | Câu phỏng vấn 133 từ (< 150) | Bổ sung lưu ý ordinal (160 từ) |
| collections-047 | không lỗi | không lỗi |
| collections-048 | không lỗi | không lỗi |
| collections-049 | không lỗi | không lỗi |
| collections-050 | Câu phỏng vấn 132 từ (< 150) | Bổ sung về serialization/intent (163 từ) |
| collections-051 | không lỗi | không lỗi |
| collections-052 | không lỗi | không lỗi |

Lưu ý validate: `node scripts/validate.js` báo OK về q-java.js và 10 id audit. Lỗi duy nhất còn lại (`labs-thread-test.js` chưa khai báo manifest) là file chưa theo dõi của agent khác trong worktree chung, không do task này sở hữu, không sửa.
Reviewed-by: kilo (T4036R)
