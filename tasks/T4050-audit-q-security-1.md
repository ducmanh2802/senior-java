# T4050 — Rà soát chất lượng 10 câu hỏi trong q-security.js (chủ đề security)

Status: DONE
Agent: (free)
Owns: `js/data/q-security.js`
Audit-ids: security-091 security-092 security-093 security-094 security-095 security-096 security-097 security-098 security-099 security-100

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-security.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-security.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4050-audit-q-security-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| security-091 | không lỗi | không lỗi |
| security-092 | không lỗi | không lỗi |
| security-093 | không lỗi | không lỗi |
| security-094 | không lỗi | không lỗi |
| security-095 | không lỗi | không lỗi |
| security-096 | không lỗi | không lỗi |
| security-097 | không lỗi | không lỗi |
| security-098 | `### Trả lời mẫu khi phỏng vấn` dưới 100 từ (94 từ) | đã viết lại, 197 từ (trong khoảng 150–220) |
| security-099 | không lỗi | không lỗi |
| security-100 | `### Trả lời mẫu khi phỏng vấn` dưới 100 từ (98 từ) | đã viết lại, 166 từ (trong khoảng 150–220) |

Ghi chú bổ sung: `node scripts/validate.js` báo một LỖI liên quan đến `js/data/labs-thread-test.js` (file chưa khai báo trong `js/core/data-manifest.js`). Đây là file untracked của task khác (T4055-auto-labs-thread), không phải do task này tạo ra, và `data-manifest.js` là file sở hữu của integrator nên không được sửa theo quy tắc quyền sở hữu. Không có lỗi nào liên quan đến `js/data/q-security.js`.Reviewed-by: kilo (T4050R)
