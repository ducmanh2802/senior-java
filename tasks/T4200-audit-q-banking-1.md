# T4200 — Rà soát chất lượng 10 câu hỏi trong q-banking.js (chủ đề banking)

Status: DONE
Agent: (free)
Owns: `js/data/q-banking.js`
Audit-ids: banking-081 banking-082 banking-083 banking-084 banking-085 banking-086 banking-087 banking-088 banking-089 banking-090

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-banking.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-banking.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4200-audit-q-banking-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

Status: DONE

Rà soát 10 câu banking-081…090 trong `js/data/q-banking.js`. Mọi câu đã có đủ **Tóm tắt:**, ### Ví dụ đời thực, ### Trả lời mẫu khi phỏng vấn (150–220 từ), > Senior tip:, follow; không backtick/`${`, không CJK, không heading trùng; ~~~seq/~~~flow parse OK (validate không báo lỗi diagram).

| id | lỗi | đã sửa |
|---|---|---|
| banking-081 | `### Trả lời mẫu` 133 từ (<150) | Viết lại 195 từ: thêm xử lý FAILED→reversal, không sửa tay DB, job quét quá hạn |
| banking-082 | không lỗi | Giữ nguyên (172 từ, đủ section) |
| banking-083 | không lỗi | Giữ nguyên (168 từ, đủ section) |
| banking-084 | không lỗi | Giữ nguyên (176 từ, đủ section) |
| banking-085 | không lỗi | Giữ nguyên (167 từ, đủ section) |
| banking-086 | không lỗi | Giữ nguyên (168 từ, đủ section) |
| banking-087 | `### Trả lời mẫu` 79 từ (<100) | Viết lại 160 từ: thêm quy ước ngày, biên, scale 10, so sánh Excel |
| banking-088 | `### Trả lời mẫu` 82 từ (<100) | Viết lại 172 từ: thêm PENDING/day end, hiển thị ngày xử lý, retry/đối soát |
| banking-089 | `### Trả lời mẫu` 71 từ (<100) | Viết lại 170 từ: thêm timeout 3–5s, idempotency, circuit breaker, tracking |
| banking-090 | `### Trả lời mẫu` 223 từ (>220) | Cắt ~15 từ (bỏ câu liệt kê loại break trùng) → 204 từ, giữ nội dung kỹ thuật |

Kiểm tra:
- `node --check js/data/q-banking.js` → OK
- `node scripts/build-light-index.js` → OK (ghi js/data/index-light.js)
- `node scripts/validate.js` → file q-banking.js SẠCH (0 lỗi). Exit 1 do 2 file untracked KHÔNG liên quan: `lessons-jvm.js.org`, `q-spring-data-t27857.js` — chưa đăng ký trong `js/core/data-manifest.js` (integrator sở hữu), do agent khác tạo, không phải file này/những id này. Không sửa file khác theo luật §2.3/§3; integrator cần clean/register 2 file đó.
- `node scripts/check-owned.js tasks/T4200-audit-q-banking-1.md` → `check-owned: OK`

Chỉ sửa `js/data/q-banking.js` (5 câu, đúng phần `### Trả lời mẫu khi phỏng vấn`). Không commit, không branch.
Reviewed-by: kilo (T4200R)
