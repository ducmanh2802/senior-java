# T3721 — Rà soát chất lượng 10 câu hỏi trong q-kotlin.js (chủ đề kotlin)

Status: DONE
Agent: (free)
Owns: `js/data/q-kotlin.js`
Audit-ids: kotlin-011 kotlin-012 kotlin-013 kotlin-014 kotlin-015 kotlin-016 kotlin-017 kotlin-018 kotlin-019 kotlin-020

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-kotlin.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-kotlin.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3721-audit-q-kotlin-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| kotlin-011 | Câu ví dụ đời thực diễn đạt gây hiểu lầm về null so với vắng mặt; mục trả lời mẫu 129 từ, dưới 150 | Làm rõ Jackson trả null giống nhau cho trường vắng mặt và null tường minh với kiểu String thường; bổ sung mục trả lời mẫu lên 183 từ |
| kotlin-012 | không lỗi | Không sửa; đã kiểm tra kỹ thuật, markup và cấu trúc, mục trả lời mẫu 156 từ đạt yêu cầu |
| kotlin-013 | Mục trả lời mẫu 110 từ; cách nói về 64 thread thiếu trường hợp số core lớn hơn 64 | Sửa thành giới hạn 64 thread song song hoặc bằng số core nếu lớn hơn; bổ sung mục trả lời mẫu lên 181 từ |
| kotlin-014 | Mục trả lời mẫu 100 từ, dưới 150 | Bổ sung trường hợp chưa có business key, hashCode ổn định và test HashSet sau flush; mục trả lời mẫu lên 173 từ |
| kotlin-015 | Mục trả lời mẫu 89 từ, dưới 150 | Bổ sung quy trình thêm mã lỗi mới như thay đổi contract và không lộ message nội bộ ra API; mục trả lời mẫu lên 196 từ |
| kotlin-016 | Mục trả lời mẫu 135 từ, dưới 150 | Bổ sung quy ước đặt extension cạnh domain và dấu hiệu trừu tượng hóa đi quá xa; mục trả lời mẫu lên 207 từ |
| kotlin-017 | Metric flow.buffer.size được trình bày như metric mặc định, chưa có cơ sở; mục trả lời mẫu 72 từ | Nói rõ đây là metric độ đầy buffer tự thêm bằng Micrometer; bổ sung mục trả lời mẫu lên 183 từ |
| kotlin-018 | Diễn đạt thiếu tên tham số là bind null chưa chính xác; mục trả lời mẫu 90 từ | Sửa thành lỗi không có tên tham số để bind khi xử lý request; bổ sung mục trả lời mẫu lên 181 từ |
| kotlin-019 | Cảnh báo pinning do synchronized chưa ghi phạm vi phiên bản ở mục lỗi; mục trả lời mẫu 103 từ | Ghi rõ JDK 21 đến 23 và JEP 491 từ JDK 24; bổ sung mục trả lời mẫu lên 205 từ |
| kotlin-020 | Ví dụ dùng async với catch gây hiểu lầm vì catch thuộc Flow; mục trả lời mẫu 95 từ | Sửa thành bọc await bằng try/catch và ném tiếp CancellationException; bổ sung mục trả lời mẫu lên 183 từ |
Reviewed-by: kilo (T3721R)
