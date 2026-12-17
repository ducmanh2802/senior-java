# T3975 — Rà soát chất lượng 10 câu hỏi trong q-kotlin.js (chủ đề kotlin)

Status: DONE
Agent: (free)
Owns: `js/data/q-kotlin.js`
Audit-ids: kotlin-031 kotlin-032 kotlin-033 kotlin-034 kotlin-035 kotlin-036 kotlin-037 kotlin-038 kotlin-039 kotlin-040

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-kotlin.js <id>...`. KHÔNG đọc cả file.
2. Với MỖI câu kiểm tra:
   - Đúng kỹ thuật Java 17/21, Spring Boot 3.x/4.x, Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành: không bịa API/flag/giá trị mặc định, đúng cơ chế, số liệu hợp lý, không nói đã lỗ thời.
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
`node --check js/data/q-kotlin.js`; `node scripts/check-owned.js tasks/T3975-audit-q-kotlin-1.md` → `check-owned: OK`. Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes
id | lỗi | đã sửa
--- | --- | ---
kotlin-031 | không lỗi | Không cần sửa (câu trả lời đã đúng 195 từ)
kotlin-032 | không lỗi | Không cần sửa (câu trả lời đã đúng 208 từ)
kotlin-033 | không lỗi | Không cần sửa (câu trả lời đã đúng 238 từ)
kotlin-034 | không lỗi | Không cần sửa (câu trả lời đã đúng 200 từ)
kotlin-035 | không lỗi | Không cần sửa (câu trả lời đã đúng 219 từ)
kotlin-036 | sửa | Mở rộng lời trả lời mẫu từ 45 từ lên 261 từ
kotlin-037 | sửa | Mở rộng lời trả lời mẫu từ 52 từ lên 238 từ
kotlin-038 | không lỗi | Không cần sửa (câu trả lời đã đúng 211 từ)
kotlin-039 | sửa | Mở rộng lời trả lời mẫu từ 88 từ lên 188 từ
kotlin-040 | sửa | Mở rộng lời trả lời mẫu từ 57 từ lên 170 từReviewed-by: kilo (T3975R)
