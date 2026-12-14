# T3639 — Rà soát chất lượng 10 câu hỏi trong q-spring-data.js (chủ đề spring)

Status: DONE
Agent: (free)
Owns: `js/data/q-spring-data.js`
Audit-ids: spring-021 spring-022 spring-023 spring-024 spring-025 spring-026 spring-027 spring-028 spring-029 spring-030

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-spring-data.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3639-audit-q-spring-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

Đã rà soát cả 10 câu theo mục Việc cần làm (đúng kỹ thuật, markup mục 5, ký tự lạ, đủ **Tóm tắt:** / ### Ví dụ đời thực / ### Trả lời mẫu khi phỏng vấn / > Senior tip: / follow). Ngoài spring-024, các câu còn lại không có lỗi kỹ thuật hay markup cần sửa; số object trước/sau không đổi (chỉ sửa nội dung field `a` của spring-024 bằng qtool `apply` với `@@ fix`).

| id | lỗi | đã sửa |
|---|---|---|
| spring-021 | không lỗi | không sửa |
| spring-022 | không lỗi | không sửa |
| spring-023 | không lỗi | không sửa |
| spring-024 | Gán nhãn JSR-330 cho @Priority, chú thích "(nghịch với @Order)" ngược thực tế (cả @Priority và @Order đều giá trị nhỏ hơn = ưu tiên cao hơn), ví dụ đặt @Priority trên method @Bean trong khi Spring không tính @Priority ở mức method @Bean, và mốc "(từ Spring 4.3)" cho inject Set không chính xác | Bỏ nhãn JSR-330 và đổi chú thích thành cùng quy ước với @Order; chuyển @Priority lên class của GatewayA/GatewayB và ghi rõ đặt trên method @Bean không có tác dụng; bỏ mốc phiên bản sai cho Set |
| spring-025 | không lỗi | không sửa |
| spring-026 | không lỗi | không sửa |
| spring-027 | không lỗi | không sửa |
| spring-028 | không lỗi | không sửa |
| spring-029 | không lỗi | không sửa |
| spring-030 | không lỗi | không sửa |

Reviewed-by: kilo (T3639R)
