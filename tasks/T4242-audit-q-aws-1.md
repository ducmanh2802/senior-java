# T4242 — Rà soát chất lượng 10 câu hỏi trong q-aws.js (chủ đề aws)

Status: DONE
Agent: (free)
Owns: `js/data/q-aws.js`
Audit-ids: aws-061 aws-062 aws-063 aws-064 aws-065 aws-066 aws-067 aws-068 aws-069 aws-070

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
`node --check js/data/q-aws.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4242-audit-q-aws-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| aws-061 | Trả lời mẫu quá dài (267 từ, vượt 220) | Cắt ngắn Trả lời mẫu xuống 220 từ |
| aws-062 | Thiếu dấu pé trong heading và bảng; "Hikari CP"; Trả lời mẫu 137 từ (<150) | Sửa dấu pé, đổi "Hikari CP" → "HikariCP", bổ sung Trả lời mẫu lên 164 từ |
| aws-063 | Sai chữ "thực duct", "tin nhah", "Kafka quản lý", "thứ tự thứ tự", "mã nhân hàng" | Sửa thành "thực tế", "tin nhắn", "Kafka do AWS quản lý", "thứ tự", "mã khách hàng" |
| aws-064 | Trả lời mẫu 142 từ (<150) | Bổ sung Trả lời mẫu lên 158 từ |
| aws-065 | Sai chữ "thảo tác"; Trả lời mẫu 136 từ (<150) | Sửa thành "thao tác", bổ sung Trả lời mẫu lên 160 từ |
| aws-066 | Cụm "xóa authentication" sai; Trả lời mẫu 139 từ (<150) | Sửa thành "xử lý lỗi xác thực", bổ sung Trả lời mẫu lên 163 từ |
| aws-067 | "Xem ... thêm quyền thêm" sai; Trả lời mẫu 120 từ (<150) | Sửa thành "xem ... thêm quyền mới", bổ sung Trả lời mẫu lên 162 từ |
| aws-068 | Heading "phỏng văn", "thay thay chỉnh", văn bản Senior tip lộn xộn, "vạ giờ"; Trả lời mẫu 134 từ (<150) | Sửa heading thành "phỏng vấn", "thay thay chỉnh" → "thay đổi", sửa Senior tip, "vạ giờ" → "vài giờ", bổ sung Trả lời mẫu lên 154 từ |
| aws-069 | "cổng replicate" (2 lần), "Nhóm phản gian", "xếp hạng" | Sửa thành "công cụ" (2 lần), "Nhóm phát hiện gian lận", "xứng đáng" |
| aws-070 | "đến đấy", câu kết quả trong ví dụ đời thực lộn xộn, "bị hết 10 giờ", "lỗi liền hệ"; Trả lời mẫu 135 từ (<150) | Sửa thành "khoảng 48 giờ", sửa câu kết quả, "bị ngưng 10 giờ", "lỗi hệ thống", bổ sung Trả lời mẫu lên 154 từ |
Reviewed-by: kilo (T4242R)
