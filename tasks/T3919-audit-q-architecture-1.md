# T3919 — Rà soát chất lượng 10 câu hỏi trong q-system-design.js (chủ đề architecture)

Status: DONE
Agent: (free)
Owns: `js/data/q-system-design.js`
Audit-ids: architecture-005 architecture-006 architecture-007 architecture-008 architecture-009 architecture-010 architecture-011 architecture-012 architecture-013 architecture-014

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
`node --check js/data/q-system-design.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3919-audit-q-architecture-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| architecture-005 | `### Trả lời mẫu khi phỏng vấn` chỉ ~130 từ (dưới tối thiểu 150) | Mở rộng thêm 2 câu kết (~165 từ): "Một transaction chỉ sửa một aggregate; giữa các aggregate chỉ tham chiếu bằng id và nhất quán cuối cùng qua event. DDD có chi phí cao, chỉ đầu tư khi nghiệp vụ phức tạp và thay đổi liên tục." |
| architecture-006 | không lỗi | - |
| architecture-007 | không lỗi | - |
| architecture-008 | không lỗi | - |
| architecture-009 | không lỗi | - |
| architecture-010 | không lỗi | - |
| architecture-011 | không lỗi | - |
| architecture-012 | Sai: nêu `spring.aop.proxy-target-class=true` là mặc định của Spring Boot (thực ra là `false`) | Sửa thành `spring.aop.proxy-target-class=false` (dùng JDK proxy khi bean có interface); đặt true để ép CGLIB |
| architecture-013 | không lỗi | - |
| architecture-014 | không lỗi | - |
Reviewed-by: kilo (T3919R)
