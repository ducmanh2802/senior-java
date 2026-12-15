# T3817 — Rà soát chất lượng 10 câu hỏi trong q-concurrency-jvm.js (chủ đề jvm)

Status: DONE
Agent: (free)
Owns: `js/data/q-concurrency-jvm.js`
Audit-ids: jvm-014 jvm-015 jvm-016 jvm-017 jvm-018 jvm-019 jvm-020 jvm-021 jvm-022 jvm-023

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-concurrency-jvm.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-concurrency-jvm.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3817-audit-q-jvm-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| jvm-014 | Trả lời mẫu khi phỏng vấn 114 từ (dưới 150) | Mở rộng lên 181 từ |
| jvm-015 | Trả lời mẫu khi phỏng vấn 101 từ (dưới 150) | Mở rộng lên 164 từ |
| jvm-016 | Trả lời mẫu khi phỏng vấn 100 từ (dưới 150) | Mở rộng lên 151 từ |
| jvm-017 | Trả lời mẫu khi phỏng vấn 87 từ (dưới 100) | Mở rộng lên 172 từ |
| jvm-018 | Trả lời mẫu khi phỏng vấn 101 từ (dưới 150) | Mở rộng lên 177 từ |
| jvm-019 | Trả lời mẫu khi phỏng vấn 129 từ (dưới 150) | Mở rộng lên 171 từ |
| jvm-020 | Trả lời mẫu khi phỏng vấn 134 từ (dưới 150) | Mở rộng lên 187 từ |
| jvm-021 | Trả lời mẫu khi phỏng vấn 139 từ (dưới 150) | Mở rộng lên 200 từ |
| jvm-022 | Thiếu mục ### Trả lời mẫu khi phỏng vấn | Thêm mục, 169 từ |
| jvm-023 | Trả lời mẫu khi phỏng vấn 115 từ (dưới 150) | Mở rộng lên 168 từ |
Reviewed-by: kilo (T3817R)
