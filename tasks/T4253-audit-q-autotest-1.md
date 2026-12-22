# T4253 — Rà soát chất lượng 10 câu hỏi trong q-autotest.js (chủ đề autotest)

Status: DONE
Agent: (free)
Owns: `js/data/q-autotest.js`
Audit-ids: autotest-001 autotest-002 autotest-003 autotest-004 autotest-005 autotest-006 autotest-007 autotest-008 autotest-009 autotest-010

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-autotest.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-autotest.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4253-audit-q-autotest-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| autotest-001 | không lỗi (trả lời mẫu 180 từ, đủ các mục) | không |
| autotest-002 | không lỗi (trả lời mẫu 186 từ) | không |
| autotest-003 | không lỗi (trả lời mẫu 152 từ) | không |
| autotest-004 | trả lời mẫu 146 từ (100–149, trên ngưỡng 100, giữ nguyên theo quy tắc không kéo dài) | không |
| autotest-005 | trả lời mẫu 130 từ (100–149, giữ nguyên) | không |
| autotest-006 | trả lời mẫu 126 từ (100–149, giữ nguyên) | không |
| autotest-007 | trả lời mẫu 86 từ (dưới 100) | đã viết lại 197 từ |
| autotest-008 | trả lời mẫu 83 từ (dưới 100) | đã viết lại 173 từ |
| autotest-009 | trả lời mẫu 146 từ (100–149, giữ nguyên) | không |
| autotest-010 | trả lời mẫu 81 từ (dưới 100) | đã viết lại 217 từ |Reviewed-by: kilo (T4253R)
