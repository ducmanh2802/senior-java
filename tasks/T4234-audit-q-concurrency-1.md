# T4234 — Rà soát chất lượng 9 câu hỏi trong q-concurrency-jvm.js (chủ đề concurrency)

Status: DONE
Agent: (free)
Owns: `js/data/q-concurrency-jvm.js`
Audit-ids: concurrency-125 concurrency-126 concurrency-127 concurrency-128 concurrency-129 concurrency-130 jvm-127 jvm-128 jvm-129

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 9 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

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
`node --check js/data/q-concurrency-jvm.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4234-audit-q-concurrency-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| concurrency-125 | không lỗi | - |
| concurrency-126 | từ "breakthrough" (tiếng Anh lạc vào) trong trả lời mẫu | Đã đổi thành "đập vào" |
| concurrency-127 | `nanoClock.nanos()` — `java.time.Clock` không có method `nanos()` (bịa API); phần test nhắc "Giả lập Clock"/"tiêm Clock" không khớp code | Đổi sang `LongSupplier.getAsLong()`, "Giả lập đồng hồ nanos", "tiêm đồng hồ nanos (LongSupplier) và Sleeper" |
| concurrency-128 | không lỗi | - |
| concurrency-129 | từ "exploding" (tiếng Anh lạc vào) trong trả lời mẫu | Đã đổi thành "tách thành nhiều cuộc gọi" |
| concurrency-130 | không lỗi | - |
| jvm-127 | không lỗi | - |
| jvm-128 | không lỗi | - |
| jvm-129 | không lỗi | - |

Kết quả kiểm tra: `node --check` OK; `qtool check` OK (file sở hữu); `build-light-index.js` OK; `verify-staged.sh HEAD` OK (2 LỖI trong lessons-api.js là pre-existing, không do task này và file đó không sở hữu bởi task); `check-owned.js` → `check-owned: OK`. Tất cả 9 id trong Audit-ids đã được rà soát, số object trước/sau không đổi.
Reviewed-by: kilo (T4234R)
