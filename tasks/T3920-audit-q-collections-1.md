# T3920 — Rà soát chất lượng 10 câu hỏi trong q-java.js (chủ đề collections)

Status: DONE
Agent: (free)
Owns: `js/data/q-java.js`
Audit-ids: collections-023 collections-024 collections-025 collections-026 collections-027 collections-028 collections-029 collections-030 collections-031 collections-032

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
`node --check js/data/q-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3920-audit-q-collections-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|----|-----|--------|
| collections-023 | `### Trả lời mẫu khi phỏng vấn` chỉ ~134 từ (dưới 150) | Bổ sung thêm để đạt ~169 từ (trong khoảng 150–220) |
| collections-024 | không lỗi | không lỗi |
| collections-025 | không lỗi | không lỗi |
| collections-026 | không lỗi | không lỗi |
| collections-027 | không lỗi | không lỗi |
| collections-028 | không lỗi | không lỗi |
| collections-029 | Từ nước ngoài lạc vào `### Trả lời mẫu khi phỏng vấn`: "nthrows" (3 lần), "silence", "remember" | Sửa thành "ném", "lặng", "nhớ" |
| collections-030 | không lỗi | không lỗi |
| collections-031 | không lỗi | không lỗi |
| collections-032 | không lỗi | không lỗi |

Lưu ý thêm: `node scripts/build-light-index.js` và `node scripts/validate.js` không thể chạy do file `js/data/q-soft.js` (không thuộc sở hữu task này) bị lỗi cú pháp tại dòng 14451 (`Unexpected identifier 'tắt'`, ký tự "怒" chèn nhầm bởi agent khác) — lỗi này tồn tại trước khi task bắt đầu và không liên quan đến thay đổi trong `js/data/q-java.js`. `node --check js/data/q-java.js` OK, `node scripts/qtool.js check js/data/q-java.js` OK, `node scripts/check-owned.js` → `check-owned: OK`.
Reviewed-by: kilo (T3920R)
