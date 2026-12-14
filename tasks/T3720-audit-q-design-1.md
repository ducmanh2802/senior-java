# T3720 — Rà soát chất lượng 10 câu hỏi trong q-system-design.js (chủ đề design)

Status: DONE
Agent: (free)
Owns: `js/data/q-system-design.js`
Audit-ids: design-021 design-022 design-023 design-024 design-025 design-026 design-027 design-028 design-029 design-030

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-system-design.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-system-design.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3720-audit-q-design-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| design-021 | không lỗi | Không sửa; đủ các phần, trả lời mẫu 196 từ, seq đủ actor |
| design-022 | Thụt lề 2 space ở Ví dụ đời thực, Trả lời mẫu và Senior tip; inline code có tiền tố "sql" và ký tự rác `\g` sau 'transactionid'; xử lý tài khoản nóng sai vì shard theo hash(account_id) không tách được một tài khoản nóng duy nhất, và claim version-conflict dưới 0,5% vô lý trên một dòng duy nhất | Bỏ thụt lề; sửa inline code thành SELECT thuần; viết lại xử lý thành tách dòng số dư của tài khoản nóng thành N dòng con theo shard_no với optimistic locking trên từng dòng con, sửa câu tương ứng trong trả lời mẫu thành 212 từ |
| design-023 | Thụt lề 2 space ở Ví dụ đời thực, Trả lời mẫu và Senior tip; từ lạc "twice" ba chỗ, "Napas side log", đơn vị vô nghĩa "500/lần", cụm "release hold theo timer chỉ" | Bỏ thụt lề; thay twice thành hai lần, log phía Napas, 500 lệnh xuống 12 lệnh, tự release hold chỉ dựa trên timer; trả lời mẫu thành 193 từ |
| design-024 | Thụt lề 2 space; Ví dụ đời thực lệch mạch vì triệu chứng nói không đăng ký được OTP mới trong khi nguyên nhân và xử lý nói về verify challenge của thiết bị cũ, và cooling period chặn enrollment mâu thuẫn kết quả "không còn user nào bị lock" | Bỏ thụt lề; sửa triệu chứng thành không xác thực được giao dịch trên thiết bị mới, điều tra nêu cả khâu tạo và verify challenge đều không lọc thiết bị ACTIVE; cooling period áp cho giao dịch giá trị lớn sau step-up thay vì chặn enrollment; trả lời mẫu giữ nguyên 208 từ |
| design-025 | Thụt lề 2 space; Ví dụ đời thực lệch mạch vì ghi đè manifest cùng một kỳ không giải thích được việc tải nhầm file kỳ trước, còn thiếu posting do watermark max(id) cũng không tạo file sai kỳ | Bỏ thụt lề; triệu chứng đổi thành sao kê thiếu posting cuối kỳ, nêu rõ manifest version 2 trỏ tới attempt object chưa hoàn chỉnh, sửa kết quả và câu tương ứng trong trả lời mẫu thành 211 từ |
| design-026 | Thụt lề 2 space ở Ví dụ đời thực và Trả lời mẫu; ngưỡng velocity "từ 3 lên 5" ngược chiều vì tăng ngưỡng làm giảm chặn chứ không gây false positive; trả lời mẫu chỉ 144 từ, dưới 150 | Bỏ thụt lề; sửa thành từ 5 xuống 3 giao dịch/giờ mà không đánh giá trước trên khách thật; bổ sung câu về tách proxy sớm khỏi loss đã trưởng thành, trả lời mẫu thành 167 từ |
| design-027 | không lỗi | Không sửa; trả lời mẫu 184 từ |
| design-028 | không lỗi | Không sửa; trả lời mẫu 162 từ |
| design-029 | Khẳng định Share group của Kafka 4.x "còn mới" phụ thuộc phiên bản và dễ thành lỗi thời | Bỏ "còn mới và", giữ nguyên lý là cải thiện nhưng không giữ thứ tự; trả lời mẫu không đổi, 162 từ |
| design-030 | Dedup chỉ đặt key ở Redis bằng SET NX trước khi enqueue nên crash giữa hai bước làm mất thông báo, mâu thuẫn với cam kết at-least-once | Ghi dedup_key bằng unique constraint trong DB cùng transaction với notification/outbox, Redis chỉ là lớp chặn trùng nhanh phía trước; trả lời mẫu không đổi, 204 từ |

Đã chạy: node --check js/data/q-system-design.js; node scripts/build-light-index.js; node scripts/validate.js → OK — không có lỗi. Số object trong file giữ nguyên 199, chỉ sửa các id trong Audit-ids bằng qtool apply.
Reviewed-by: kilo (T3720R)
