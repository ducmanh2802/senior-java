# T4106 — Rà soát chất lượng 10 câu hỏi trong q-java.js (chủ đề modern)

Status: DONE
Agent: (free)
Owns: `js/data/q-java.js`
Audit-ids: modern-007 modern-008 modern-009 modern-010 modern-011 modern-012 modern-013 modern-014 modern-015 modern-016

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
`node --check js/data/q-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4106-audit-q-modern-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| modern-007 | không lỗi | — |
| modern-008 | không lỗi | — |
| modern-009 | `### Trả lời mẫu khi phỏng vấn` chỉ 118 từ, dưới chuẩn 150–220 | Bổ sung 2 câu về kiểm tra `isEmpty()` trước `getFirst()`/`getLast()` và không dựa vào `HashMap`/`HashSet` (153 từ) |
| modern-010 | `### Trả lời mẫu khi phỏng vấn` chỉ 138 từ, dưới chuẩn 150–220 | Bổ sung 2 câu về domain thay đổi thường xuyên và tránh lạm dụng destructure sâu (159 từ) |
| modern-011 | không lỗi | — |
| modern-012 | không lỗi | — |
| modern-013 | không lỗi | — |
| modern-014 | không lỗi | — |
| modern-015 | `### Trả lời mẫu khi phỏng vấn` chỉ 139 từ, dưới chuẩn 150–220 | Bổ sung 2 câu về hạn chế `flatMap` trên quan hệ JPA lazy và không dùng `peek` để thay đổi state (171 từ) |
| modern-016 | `### Trả lời mẫu khi phỏng vấn` chỉ 141 từ, dưới chuẩn 150–220 | Bổ sung 1 câu về chọn stream cho dữ liệu nhỏ, chỉ đổi sang `for` khi profiler chỉ ra hot path (173 từ) |

Chỉ sửa file sở hữu `js/data/q-java.js`, đúng 10 id trong Audit-ids. `node --check`, `node scripts/build-light-index.js`, `node scripts/validate.js` → OK; `node scripts/check-owned.js` → OK.
Reviewed-by: kilo (T4106R)
