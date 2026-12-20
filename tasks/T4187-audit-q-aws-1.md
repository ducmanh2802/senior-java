# T4187 — Rà soát chất lượng 10 câu hỏi trong q-aws.js (chủ đề aws)

Status: DONE
Agent: (free)
Owns: `js/data/q-aws.js`
Audit-ids: aws-031 aws-032 aws-033 aws-034 aws-035 aws-036 aws-037 aws-038 aws-039 aws-040

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-aws.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-aws.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4187-audit-q-aws-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| aws-031 | không lỗi | không cần sửa |
| aws-032 | ~~~seq khai báo WAF nhưng không bước nào dùng WAF; mẫu trả lời 133 từ (dưới 150) | thêm `Client -> WAF`, `WAF -> ALB`, `WAF --> Client: 403` để WAF được dùng; bổ sung 1 câu trong mẫu (~161 từ) |
| aws-033 | mẫu trả lời 139 từ (dưới 150) | bổ sung 1 câu (~173 từ) |
| aws-034 | mẫu trả lời 142 từ (dưới 150) | bổ sung 1 câu (~170 từ) |
| aws-035 | mẫu trả lời 146 từ (dưới 150) | bổ sung 1 câu (~176 từ) |
| aws-036 | mẫu trả lời 147 từ (dưới 150) | bổ sung 1 câu (~174 từ) |
| aws-037 | mẫu trả lời 145 từ (dưới 150) | bổ sung 1 câu (~172 từ) |
| aws-038 | mẫu trả lời 133 từ (dưới 150) | bổ sung 1 câu (~165 từ) |
| aws-039 | không lỗi (mẫu 151 từ) | không cần sửa |
| aws-040 | không lỗi (mẫu 153 từ) | không cần sửa |

Ghi chú: `node scripts/validate.js` hiện báo lỗi cú pháp ở `js/data/quiz-gaps.js` và `js/data/lessons-jvm.js` (file của agent khác, đang sửa chưa xong); không có lỗi nào ở `js/data/q-aws.js` hay 10 id này (`qtool check` OK, `verify-staged.sh HEAD` OK). `build-light-index.js` không chạy được vì lỗi cú pháp ở file của agent khác (hiện là `lessons-jvm.js`, trước đó là `quiz-gaps.js`), nên `index-light.js` chưa được regenerate trong lần chạy này.
Reviewed-by: kilo (T4187R)
