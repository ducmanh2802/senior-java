# T4002 — Rà soát chất lượng 6 câu hỏi trong q-frontend.js (chủ đề frontend)

Status: DONE
Agent: (free)
Owns: `js/data/q-frontend.js`
Audit-ids: frontend-041 frontend-042 frontend-043 frontend-047 frontend-048 frontend-049

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 6 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-frontend.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-frontend.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4002-audit-q-frontend-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

Bảng `id | lỗi | đã sửa` (mỗi id đúng một dòng):

| id | lỗi | đã sửa |
|---|---|---|
| frontend-041 | Trả lời mẫu 65 từ (dưới 100, ngoài 150–220) | Viết lại 182 từ; thêm httpOnly cookie, reset cho setup store, cross-store lazy |
| frontend-042 | Trả lời mẫu 81 từ (dưới 100, ngoài 150–220) | Viết lại 214 từ; thêm windowing/đo chiều cao, trade-off, pitfall |
| frontend-043 | Trả lời mẫu 81 từ (dưới 100); summary nhắc idempotency key nhưng thân bài không giải thích | Viết lại 194 từ; thêm giải thích idempotency key ở mục Race condition submit |
| frontend-047 | Trả lời mẫu 106 từ (dưới 150) | Viết lại 184 từ; thêm 3 câu hỏi quyết định, lỗi hay gặp, code-split; bỏ dòng trắng thừa |
| frontend-048 | Code server `Page<DonHangDto>` nhưng `findAll` trả entity; client đọc `danhSach`/`tong` không khớp cấu trúc `Page` (`content`/`totalElements`); mẫu 126 từ | Đổi thành `Page<DonHang>`, client dùng `content`/`totalElements`, thêm note DTO projection/lazy loading; viết lại mẫu 215 từ |
| frontend-049 | Mẫu 136 từ (dưới 150); lỗi "map map lỗi" ở summary và sample; bước 6 sai "DTO có @Valid" (@Valid nằm trên tham số controller) | Sửa 3 lỗi; viết lại mẫu 193 từ, thêm seq + idempotency key |

Kiểm tra:
- `node --check js/data/q-frontend.js` → OK
- `node scripts/build-light-index.js` → đã ghi `js/data/index-light.js`
- `node scripts/qtool.js check js/data/q-frontend.js` → `check: OK for q-frontend.js` (không lỗi ở file này)
- `node scripts/check-owned.js tasks/T4002-audit-q-frontend-1.md` → `check-owned: OK`
- `node scripts/verify-staged.sh HEAD` → `verify: OK (content-only, smoke skipped)`
- `node scripts/validate.js` → `OK — không có lỗi.` (chỉ cảnh báo `related-index.js`/`search-index.js` đã cũ, không phải lỗi)
Reviewed-by: kilo (T4002R)
