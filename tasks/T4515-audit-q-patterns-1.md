# T4515 — Rà soát chất lượng 8 câu hỏi trong q-patterns.js (chủ đề patterns)

Status: DONE
Agent: (free)
Owns: `js/data/q-patterns.js`
Audit-ids: patterns-021 patterns-022 patterns-023 patterns-024 patterns-025 patterns-026 patterns-027 patterns-028

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 8 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-patterns.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-patterns.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4515-audit-q-patterns-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

Bảng rà soát (đúng 1 dòng cho mỗi id trong Audit-ids):

| id | lỗi | đã sửa |
|---|---|---|
| patterns-021 | không lỗi | không sửa |
| patterns-022 | Trả lời mẫu 134 từ (dưới 150) | thêm 1 câu: facade khi nào không cần thiết (một bước/một subsystem) |
| patterns-023 | Trả lời mẫu 142 từ; "filter mã hóa CORS" (CORS không phải mã hóa) | thêm 1 câu phân biệt CoR với pipeline; sửa "mã hóa CORS" → "CORS" |
| patterns-024 | Trả lời mẫu 132 từ | thêm 1 câu: CGLIB mặc định trong Spring Boot (proxyTargetClass) + proxy không chặn gọi nội bộ trong class |
| patterns-025 | không lỗi | không sửa |
| patterns-026 | không lỗi | không sửa |
| patterns-027 | Trả lời mẫu 145 từ | thêm 1 câu: singleton đúng/sai khi nào (cache, connection pool vs giỏ hàng, phiên) |
| patterns-028 | Trả lời mẫu 115 từ | thêm ví dụ thêm kênh ZALO + khi nào không nên dùng Strategy |

Kiểm tra: `node --check js/data/q-patterns.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4515-audit-q-patterns-1.md` → `check-owned: OK`. Chỉ sửa `js/data/q-patterns.js` (5 id), không đổi id/số object, không commit.
Reviewed-by: kilo (T4515R)
