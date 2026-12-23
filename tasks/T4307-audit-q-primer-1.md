# T4307 — Rà soát chất lượng 10 câu hỏi trong q-primer.js (chủ đề primer)

Status: DONE
Agent: (free)
Owns: `js/data/q-primer.js`
Audit-ids: primer-001 primer-002 primer-005 primer-006 primer-007 primer-008 primer-009 primer-010

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác)。

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-primer.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-primer.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4307-audit-q-primer-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids (\"không lỗi\" được phép).

## Notes
id | lỗi | đã sửa
primer-001 | không lỗi | không sửa
primer-002 | không lỗi | không sửa
primer-003 | không lỗi | không sửa
primer-004 | không lỗi | không sửa
primer-005 | không lỗi | không sửa
primer-006 | không lỗi | không sửa
primer-007 | không lỗi | không sửa
primer-008 | không lỗi | không sửa
primer-009 | không lỗi | không sửa
primer-010 | không lỗi | không sửaReviewed-by: kilo (T4307R)
