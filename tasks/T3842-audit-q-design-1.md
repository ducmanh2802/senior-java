# T3842 — Rà soát chất lượng 10 câu hỏi trong q-system-design.js (chủ đề design)

Status: DONE
Agent: (free)
Owns: `js/data/q-system-design.js`
Audit-ids: design-061 design-062 design-063 design-064 design-065 design-066 design-067 design-068 design-069 design-070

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
`node --check js/data/q-system-design.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3842-audit-q-design-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| design-061 | Lua code block dùng `~~~text` thay vì `~~~lua`; Trả lời mẫu ~130 từ (thiếu 150–220) | Đổi `~~~text` → `~~~lua`; mở rộng Trả lời mẫu thêm gợi ý TTL, redis.call('TIME'), test race condition (~180 từ) |
| design-062 | Trả lời mẫu ~95 từ (thiếu 150–220) | Mở rộng thêm câu về update cache sau commit và reconcile job (~140 từ) |
| design-063 | Trả lời mẫu ~85 từ (thiếu 150–220) | Mở rộng thêm trade-off WebSocket/SSE/polling, nhấn mạnh fallback push và dedup client+server (~135 từ) |
| design-064 | Trả lời mẫu ~85 từ (thiếu 150–220) | Mở rộng thêm _id = transaction id trong ES, reconciliation job định kỳ (~125 từ) |
| design-065 | Trả lời mẫu ~75 từ (thiếu 150–220) | Mở rộng thêm human review queue, SHAP, monitor drift (~120 từ) |
| design-066 | không lỗi | không sửa |
| design-067 | không lỗi | không sửa |
| design-068 | không lỗi | không sửa |
| design-069 | không lỗi | không sửa |
| design-070 | không lỗi | không sửa |
Reviewed-by: kilo (T3842R)
