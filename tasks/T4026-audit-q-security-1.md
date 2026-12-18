# T4026 — Rà soát chất lượng 10 câu hỏi trong q-security.js (chủ đề security)

Status: DONE
Agent: (free)
Owns: `js/data/q-security.js`
Audit-ids: security-061 security-062 security-063 security-064 security-065 security-066 security-072 security-073 security-074 security-075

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
`node --check js/data/q-security.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4026-audit-q-security-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| security-061 | không lỗi | không sửa |
| security-062 | không lỗi | không sửa |
| security-063 | không lỗi | không sửa |
| security-064 | không lỗi | không sửa |
| security-065 | không lỗi | không sửa |
| security-066 | không lỗi | không sửa |
| security-072 | không lỗi | không sửa |
| security-073 | trùng lặp `### Trả lời mẫu khi phỏng vấn` (đoạn 2 ngắn ~70 từ) | xoá đoạn 2, giữ đoạn 1 (~165 từ) |
| security-074 | trùng lặp `### Trả lời mẫu khi phỏng vấn` (đoạn 2 ngắn) | xoá đoạn 2, giữ đoạn 1 (~165 từ) |
| security-075 | trùng lặp `### Trả lời mẫu khi phỏng vấn` (đoạn 2 ngắn) | xoá đoạn 2, giữ đoạn 1 (~170 từ) |

Lưu ý: `node scripts/validate.js` báo lỗi ở `quiz-spring.js` (cú pháp) và `labs-thread-test.js` (chưa khai báo manifest) — lỗi có sẵn từ trước, không liên quan file `q-security.js`. File `q-security.js` pass `node --check` và `check-owned: OK`.
Reviewed-by: kilo (T4026R)
