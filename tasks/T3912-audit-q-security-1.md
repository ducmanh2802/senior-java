# T3912 — Rà soát chất lượng 10 câu hỏi trong q-security.js (chủ đề security)

Status: DONE
Agent: (free)
Owns: `js/data/q-security.js`
Audit-ids: security-021 security-022 security-023 security-024 security-025 security-026 security-027 security-028 security-029 security-030

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-security.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-security.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3912-audit-q-security-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| security-021 | Trả lời mẫu khi phỏng vấn dưới 150 từ | Đã mở rộng lên ~169 từ, bổ sung PII, tách quyền, fail-closed, drill restore |
| security-022 | Trả lời mẫu khi phỏng vấn dưới 150 từ | Đã mở rộng lên ~160 từ, bổ sung threat model là tài liệu sống, ưu tiên 5 abuse case |
| security-023 | Trả lời mẫu khi phỏng vấn dưới 150 từ | Đã mở rộng lên ~164 từ, bổ sung đăng xuất mọi thiết bị |
| security-024 | Trả lời mẫu khi phỏng vấn dưới 150 từ | Đã mở rộng lên ~157 từ, bổ sung object lồng nhau, rate limit 404 |
| security-025 | Trả lời mẫu khi phỏng vấn dưới 150 từ | Đã mở rộng lên ~162 từ, bổ sung pepper, ghi audit đọc secret |
| security-026 | Trả lời mẫu khi phỏng vấn dưới 150 từ | Đã mở rộng lên ~168 từ, bổ sung trường hợp không dùng mTLS |
| security-027 | không lỗi | — |
| security-028 | Trả lời mẫu khi phỏng vấn dưới 150 từ | Đã mở rộng lên ~156 từ, bổ sung SBOM chuẩn, digest base image, CVE transitive không có bản vá |
| security-029 | không lỗi | — |
| security-030 | không lỗi | — |
Reviewed-by: kilo (T3912R)
