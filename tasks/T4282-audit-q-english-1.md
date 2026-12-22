# T4282 — Rà soát chất lượng 10 câu hỏi trong q-english.js (chủ đề english)

Status: DONE
Agent: (free)
Owns: `js/data/q-english.js`
Audit-ids: english-031 english-032 english-033 english-034 english-035 english-036 english-037 english-038 english-039 english-040

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-english.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-english.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4282-audit-q-english-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| english-031 | Thiếu '### Ví dụ đời thực' và '### Trả lời mẫu khi phỏng vấn' | Đã bổ sung cả hai mục; trả lời mẫu ~175 từ |
| english-032 | Thiếu '### Ví dụ đời thực' và '### Trả lời mẫu khi phỏng vấn' | Đã bổ sung cả hai mục; trả lời mẫu ~161 từ |
| english-033 | Thiếu '### Ví dụ đời thực' và '### Trả lời mẫu khi phỏng vấn' | Đã bổ sung cả hai mục; trả lời mẫu ~158 từ |
| english-034 | Thiếu '### Ví dụ đời thực' và '### Trả lời mẫu khi phỏng vấn' | Đã bổ sung cả hai mục; trả lời mẫu ~187 từ |
| english-035 | Thiếu '### Ví dụ đời thực' và '### Trả lời mẫu khi phỏng vấn' | Đã bổ sung cả hai mục; trả lời mẫu ~157 từ |
| english-036 | Thiếu '### Ví dụ đời thực' và '### Trả lời mẫu khi phỏng vấn' | Đã bổ sung cả hai mục; trả lời mẫu ~180 từ |
| english-037 | Thiếu '### Ví dụ đời thực' và '### Trả lời mẫu khi phỏng vấn' | Đã bổ sung cả hai mục; trả lời mẫu ~164 từ |
| english-038 | Thiếu '### Ví dụ đời thực' và '### Trả lời mẫu khi phỏng vấn' | Đã bổ sung cả hai mục; trả lời mẫu ~162 từ |
| english-039 | Thiếu '### Ví dụ đời thực' và '### Trả lời mẫu khi phỏng vấn' | Đã bổ sung cả hai mục; trả lời mẫu ~158 từ |
| english-040 | Thiếu '### Ví dụ đời thực' và '### Trả lời mẫu khi phỏng vấn' | Đã bổ sung cả hai mục; trả lời mẫu ~165 từ |
Reviewed-by: kilo (T4282R)
