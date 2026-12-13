# T3617 — Rà soát chất lượng 10 câu hỏi trong q-frontend.js (chủ đề frontend)

Status: DONE
Agent: (free)
Owns: `js/data/q-frontend.js`
Audit-ids: frontend-001 frontend-002 frontend-003 frontend-004 frontend-005 frontend-006 frontend-007 frontend-008 frontend-009 frontend-010

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-frontend.js <id>...`. KHÔNG đọc cả file.
2. Với MỖI câu kiểm tra:
   - Đúng kỹ thuật Java 17/21, Spring Boot 3.x/4.x, Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành: không bịa API/flag/giá trị mặc định, đúng cơ chế, số liệu hợp lý, không nói đã lỗi thời.
   - Markup đúng AGENTS.md mục 5 (không backtick, không `${`, ~~~ khối đóng mở đủ, ~~~seq/~~~flow đúng cú pháp).
   - Không lẫn chữ Trung/Nhật/Hàn hay từ nước ngoài lạc vào.
   - Đủ các phần theo mục 6: **Tóm tắt:**, ### Ví dụ đời thực, ### Trả lời mẫu khi phỏng vấn, > Senior tip:, follow.
3. **Chỉ sửa chỗ SAI/THIẾU.** Không viết lại cho hay hơn, không kéo dài cho đủ chữ, không xoá mục, không đổi id. Không chắc thì viết ở mức nguyên lý, bỏ chi tiết bịa. Số object trước/sau phải bằng nhau.

## Luật
- Đọc AGENTS.md (mục 4–6). Chỉ sửa file Owns, và chỉ các id trong Audit-ids (qtool `apply` với `@@ fix` an toàn nhất).
- Ngoại lệ cho luật "chỉ thêm": task rà soát được sửa nội dung có sẵn.
- Không commit.

## Nghiệm thu
`node --check js/data/q-frontend.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3617-audit-q-frontend-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| frontend-001 | "chuột bị chậm" (lỗi pen); "(render là một macrotask)" sai kỹ thuật | Có: sửa "giao diện bị chậm", đổi thành "giai đoạn vẽ lại chạy sau microtask, trước macrotask tiếp theo" |
| frontend-002 | không lỗi | - |
| frontend-003 | không lỗi | - |
| frontend-004 | không lỗi | - |
| frontend-005 | không lỗi | - |
| frontend-006 | "cơ chế nội place" lạc từ ngoài; "biến dem.ref" sai tên thuộc tính; "dùng toàn mảng reactive" lỗi văn bản | Có: "cơ chế có sẵn trong JavaScript"; "cộng thêm 1 vào dem.value"; viết lại Senior tip thêm thuộc tính động |
| frontend-007 | Senior tip khuyên trộn lẫn Options/Composition API trong 1 component (không chuẩn) và câu thiếu từ | Có: viết lại khuyên chọn 1 cách, duy trì nhất quán, không trộn lẫn |
| frontend-008 | không lỗi | - |
| frontend-009 | "giao diện bị động lạn" lỗi pen; "option modelModifiers" API không tồn tại Vue 3 | Có: "giao diện không cập nhật"; "mỗi tên dùng prop và sự kiện update:ten tương ứng qua option model" |
| frontend-010 | "Bất động bộ có bản" văn bản rác, sai kỹ thuật | Có: "Mutation đồng bộ thay đổi state; action có thể bất đồng bộ và commit mutation" |

verify: `node --check js/data/q-frontend.js` OK, `node scripts/build-light-index.js` OK, `node scripts/validate.js` → `OK — không có lỗi.`, `node scripts/check-owned.js` → `check-owned: OK`.
Reviewed-by: kilo (T3617R)
