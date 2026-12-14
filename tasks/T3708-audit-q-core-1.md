# T3708 — Rà soát chất lượng 10 câu hỏi trong q-java.js (chủ đề core)

Status: DONE
Agent: (free)
Owns: `js/data/q-java.js`
Audit-ids: core-071 core-072 core-073 core-074 core-075 core-076 core-077 core-078 core-079 core-080

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-java.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3708-audit-q-core-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| core-071 | Sai tên section "### Ví dụ thực sự"; chữ "Lưu nhất:" lỗi nghĩa; câu kết bị lãng-man; câu trả lời mẫu dưới 150 từ | Đổi thành "### Ví dụ đời thực"; sửa "Lưu ý:"; sửa câu kết; mở rộng câu trả lời mẫu (~162 từ) |
| core-072 | Sai tên section "### Ví dụ thực sự"; chữ "phèng" bị hỏng trong ví dụ thực sự | Đổi thành "### Ví dụ đời thực"; sửa thành "bị phình và OOM" |
| core-073 | Sai tên section "### Ví dụ thực sự"; câu trả lời mẫu dưới 150 từ | Đổi thành "### Ví dụ đời thực"; mở rộng câu trả lời mẫu (~160 từ) |
| core-074 | Sai tên section "### Ví dụ thực sự"; câu trả lời mẫu dưới 150 từ | Đổi thành "### Ví dụ đời thực"; mở rộng câu trả lời mẫu (~178 từ) |
| core-075 | Không lỗi | — |
| core-076 | Không lỗi | — |
| core-077 | Không lỗi | — |
| core-078 | Không lỗi | — |
| core-079 | Không lỗi | — |
| core-080 | Tên actor trong ~~~seq không khớp ("String pool ("CONFIG")" trong actors vs "String pool" trong mũi tên) | Đổi actors thành "Luồng A \| Luồng B \| String pool" |
Reviewed-by: kilo (T3708R)
