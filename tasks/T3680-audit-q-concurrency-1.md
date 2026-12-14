# T3680 — Rà soát chất lượng 10 câu hỏi trong q-concurrency-jvm.js (chủ đề concurrency)

Status: DONE
Agent: (free)
Owns: `js/data/q-concurrency-jvm.js`
Audit-ids: concurrency-041 concurrency-042 concurrency-043 concurrency-044 concurrency-045 concurrency-046 concurrency-047 concurrency-048 concurrency-049 concurrency-050

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-concurrency-jvm.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-concurrency-jvm.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3680-audit-q-concurrency-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| concurrency-041 | Trả lời mẫu 113 từ (<150); comment code không dấu, thừa khoảng trắng đầu dòng | Mở rộng trả lời mẫu lên 188 từ; sửa comment có dấu và khoảng trắng |
| concurrency-042 | Trả lời mẫu 108 từ (<150); viết thường sau dấu chấm | Mở rộng trả lời mẫu lên 205 từ; viết hoa đầu câu |
| concurrency-043 | Trả lời mẫu 94 từ (<150); comment/sơ đồ không dấu; ô ghi chú của interrupt trống nghĩa | Mở rộng trả lời mẫu lên 197 từ; sửa tiếng Việt, bổ sung ghi chú happens-before của interrupt |
| concurrency-044 | Trả lời mẫu 95 từ (<150); ~~~seq khai báo actor "Carrier (FJP worker)" lệch tên dùng trong mũi tên; sai tiêu đề ref JEP 491 | Mở rộng trả lời mẫu lên 199 từ; sửa actors thành Carrier; sửa tiêu đề JEP 491 thành "Synchronize Virtual Threads without Pinning" |
| concurrency-045 | Trả lời mẫu 128 từ (<150); đầu dòng hỏng "** hashCode"; mâu thuẫn mốc phiên bản LockingMode (JDK 21 ở trên production, JDK 23 ở layout) | Mở rộng trả lời mẫu lên 203 từ; sửa đầu dòng thành "**Gọi hashCode...", thống nhất mốc JDK 23 |
| concurrency-046 | Trả lời mẫu 109 từ (<150); không lỗi kỹ thuật khác | Mở rộng trả lời mẫu lên 203 từ |
| concurrency-047 | Trả lời mẫu 105 từ (<150); khẳng định "khoảng 1/4 node có index" không chắc | Mở rộng trả lời mẫu lên 205 từ; bỏ tỉ lệ cụ thể, viết ở mức nguyên lý |
| concurrency-048 | Trả lời mẫu 98 từ (<150); không lỗi kỹ thuật khác | Mở rộng trả lời mẫu lên 199 từ |
| concurrency-049 | Trả lời mẫu 95 từ (<150); mô tả fair queue bằng "LinkedTransferQueue-like" không chính xác | Mở rộng trả lời mẫu lên 212 từ; sửa thành hàng đợi FIFO nội bộ |
| concurrency-050 | Trả lời mẫu 76 từ (<150); cụm từ rác "Nội dung internals" ở Tóm tắt | Mở rộng trả lời mẫu lên 207 từ; sửa thành "Bên trong, mỗi task..." |

Đã chạy: `node --check js/data/q-concurrency-jvm.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` → `OK — không có lỗi.` Số từ đếm bằng script tách khoảng trắng trên phần dưới heading "Trả lời mẫu khi phỏng vấn".
Reviewed-by: kilo (T3680R)
