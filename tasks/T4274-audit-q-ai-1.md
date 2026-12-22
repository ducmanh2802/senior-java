# T4274 — Rà soát chất lượng 10 câu hỏi trong q-ai.js (chủ đề ai)

Status: DONE
Agent: (free)
Owns: `js/data/q-ai.js`
Audit-ids: ai-091 ai-092 ai-093 ai-094 ai-095 ai-096 ai-097 ai-098 ai-099 ai-100

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-ai.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-ai.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4274-audit-q-ai-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| ai-091 | không lỗi | không |
| ai-092 | không lỗi | không |
| ai-093 | "Token bucket (bộ giới hạn ngân sách theo thời gian)" sai định nghĩa; cụm "rẻ hơn/khác giới hạn" ngại nghe | sửa thành "bộ giới hạn tốc độ theo thời gian" và "rẻ hơn hoặc có giới hạn khác so với request realtime" |
| ai-094 | không lỗi | không |
| ai-095 | "làm đòn đầu toàn hệ thống" sai ngữ pháp | sửa thành "làm sập toàn hệ thống" |
| ai-096 | "người được" (19 chỗ), "mất vày phút", "mỗi vày giây", "Trả nghiệm người dùng", "công nghaje", "Đơn chỉ chọn theo công nghaje", 2 follow thiếu dấu tiếng Việt | sửa toàn bộ theo chuẩn tiếng Việt |
| ai-097 | "gán mã khách hàng cùng ngày và phiên bản"; "Trong ví dụ thực thêm" | sửa thành "cùng lúc với việc nạp tài liệu và ghi phiên bản"; "trong ví dụ thực tế" |
| ai-098 | "Trong ví dụ thực thêm" | sửa thành "trong ví dụ thực tế" |
| ai-099 | "Đồng vòng phản hồi", "chất lượng sút", "Em khuyến không đọc", "Thu feedback" | sửa thành "Đồng bộ phản hồi", "chất lượng sụt", "Em sẽ không đọc", "Thu phản hồi" |
| ai-100 | "tỷ lệ lại attempt", "Trong ví dụ thực thêm", 2 follow thiếu dấu tiếng Việt, "chất lượng sút" | sửa thành "tỷ lệ retry", "trong ví dụ thực tế", follow có dấu, "chất lượng sụt" |
Reviewed-by: kilo (T4274R)
