# T3926 — Rà soát chất lượng 10 câu hỏi trong q-system-design.js (chủ đề architecture)

Status: DONE
Agent: (free)
Owns: `js/data/q-system-design.js`
Audit-ids: architecture-025 architecture-026 architecture-027 architecture-028 architecture-029 architecture-030 architecture-031 architecture-032 architecture-033 architecture-034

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
`node --check js/data/q-system-design.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3926-audit-q-architecture-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| architecture-025 | không lỗi | đã xác nhận đầy đủ phần (Tóm tắt, Ví dụ đời thực, Trả lời mẫu 154 từ, Senior tip, follow, seq actors đủ) |
| architecture-026 | không lỗi | đã xác nhận (Trả lời mẫu 218 từ) |
| architecture-027 | không lỗi | đã xác nhận (Trả lời mẫu 211 từ) |
| architecture-028 | không lỗi | đã xác nhận (Trả lời mẫu 215 từ) |
| architecture-029 | không lỗi | đã xác nhận (Trả lời mẫu 207 từ) |
| architecture-030 | không lỗi | đã xác nhận (Trả lời mẫu 217 từ) |
| architecture-031 | không lỗi | đã xác nhận (Trả lời mẫu 168 từ) |
| architecture-032 | Trả lời mẫu quá dài (239 > 220 từ) | đã rút gọn về 188 từ |
| architecture-033 | chữ vô nghĩa "nh jumped"; Trả lời mẫu quá dài (256 > 220 từ) | đã sửa "bước nhảy" và rút gọn về 219 từ |
| architecture-034 | Trả lời mẫu quá dài (223 > 220 từ) | đã rút gọn về 210 từ |
Reviewed-by: kilo (T3926R)
