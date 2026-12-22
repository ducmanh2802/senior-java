# T4233 — Rà soát chất lượng 6 câu hỏi trong q-security.js (chủ đề security)

Status: DONE
Agent: (free)
Owns: `js/data/q-security.js`
Audit-ids: security-159 security-160 security-161 security-162 security-163 security-164

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 6 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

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
`node --check js/data/q-security.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4233-audit-q-security-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| security-159 | không lỗi | không cần sửa |
| security-160 | không lỗi | không cần sửa |
| security-161 | từ nước ngoài "União Châu Âu" (tiếng Bồ Đào Nha) trong mục Thuật ngữ nền GDPR | đã đổi thành "Liên minh Châu Âu" |
| security-162 | câu trả lời phỏng vấn chỉ 134 từ (dưới 150) | đã bổ sung về cache secret TTL ngắn + fallback AWS Secrets Manager, đạt ~173 từ |
| security-163 | câu trả lời phỏng vấn chỉ 125 từ (dưới 150) | đã bổ sung về X-Forwarded-For validate + fingerprint thiết bị, đạt ~164 từ |
| security-164 | câu trả lời phỏng vấn chỉ 132 từ (dưới 150) | đã bổ sung về tham số state chống CSRF + lưu code_verifier trong session/memory, đạt ~169 từ |

Lưu ý: `node scripts/validate.js` báo lỗi trước do `lessons-api.js` (file agent khác, không sở hữu) chứa backtick thô làm crash `build-light-index.js`, dẫn đến `index-light.js` cũ và lỗi path.js. `verify-staged.sh HEAD` in OK → lỗi này tồn tại từ trước, không do thay đổi trong task này. `node --check js/data/q-security.js` qua, `check-owned: OK`.
Reviewed-by: kilo (T4233R)
