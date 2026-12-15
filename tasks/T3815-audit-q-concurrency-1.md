# T3815 — Rà soát chất lượng 10 câu hỏi trong q-concurrency-jvm.js (chủ đề concurrency)

Status: DONE
Agent: (free)
Owns: `js/data/q-concurrency-jvm.js`
Audit-ids: concurrency-116 concurrency-117 concurrency-118 jvm-007 jvm-008 jvm-009 jvm-010 jvm-011 jvm-012 jvm-013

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
`node --check js/data/q-concurrency-jvm.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3815-audit-q-concurrency-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

Đã chạy `node --check`, `node scripts/build-light-index.js`, `node scripts/validate.js` → `OK — không có lỗi.` (cảnh báo còn lại thuộc file khác, có từ trước). Số object giữ nguyên.

| id | lỗi | đã sửa |
|---|---|---|
| concurrency-116 | `offer()` thiếu kiểm tra null như `put()` | Thêm `NullPointerException` vào `offer()`; các phần còn lại đạt chuẩn |
| concurrency-117 | Chữ rác "sóng ver hai"; cách diễn đạt `Clock.fixed` cộng dồn gây hiểu nhầm vì clock này bất biến | Sửa thành "sóng thứ hai"; diễn đạt lại thành Clock giả tự tiến theo các khoảng chờ |
| concurrency-118 | `lastNanos` có thể đi ngược khi đồng hồ lùi, mâu thuẫn invariant đã nêu; đoạn trả lời mẫu dài 225 từ khi tính cả heading | Chặn mốc bằng `Math.max(now, lastNanos)` khi CAS; rút một mệnh đề thừa để đạt 210 từ thân đoạn |
| jvm-007 | Hai mục trả lời trùng nguyên văn, mỗi mục 137 từ; Ví dụ ghi DriverManager thuộc Bootstrap/System loader | Gộp thành một mục Trả lời mẫu 192 từ; sửa thành platform loader từ Java 9 |
| jvm-008 | Thiếu heading `### Trả lời mẫu khi phỏng vấn`, chỉ có Trả lời miệng 123 từ | Đổi heading và viết lại đoạn trả lời mẫu 177 từ |
| jvm-009 | Thiếu heading `### Trả lời mẫu khi phỏng vấn`, chỉ có Trả lời miệng 123 từ | Đổi heading và viết lại đoạn trả lời mẫu 181 từ |
| jvm-010 | Trả lời miệng và Trả lời mẫu trùng nguyên văn 128 từ; `refs` chứa JEP 444 Virtual Threads không liên quan câu hỏi | Xoá mục miệng, mở rộng Trả lời mẫu lên 195 từ; bỏ ref JEP 444, giữ JEP 450 và JOL |
| jvm-011 | Trả lời mẫu chỉ 95 từ và trùng chủ đề với Trả lời miệng; comment nói JDK 24 "bỏ flag" ZGenerational chưa chính xác | Gộp hai mục thành Trả lời mẫu 202 từ; sửa comment thành obsolete flag ở JDK 24 |
| jvm-012 | Trả lời mẫu chỉ 96 từ và trùng chủ đề với Trả lời miệng | Gộp hai mục thành Trả lời mẫu 181 từ |
| jvm-013 | Trả lời mẫu chỉ 104 từ, dưới mức 150 từ yêu cầu | Viết lại đoạn trả lời mẫu 190 từ |
Reviewed-by: kilo (T3815R)
