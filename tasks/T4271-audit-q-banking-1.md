# T4271 — Rà soát chất lượng 10 câu hỏi trong q-banking.js (chủ đề banking)

Status: DONE
Agent: (free)
Owns: `js/data/q-banking.js`
Audit-ids: banking-121 banking-122 banking-123 banking-124 banking-125 banking-126 banking-127 banking-128 banking-129 banking-130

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
`node --check js/data/q-banking.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4271-audit-q-banking-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

Audit 10 id banking-121..130. Lỗi duy nhất tìm thấy là độ dài phần "Trả lời mẫu khi phỏng vấn" dưới 150 từ ở 3 id; các id khác đã đúng 150–220 từ và không lỗi markup/kỹ thuật.

| id | lỗi | đã sửa |
|---|---|---|
| banking-121 | Trả lời mẫu 113 từ (<150) | viết lại 181 từ, bổ sung UNKNOWN/rollback/kế hoạch staging |
| banking-122 | Trả lời mẫu 135 từ (<150) | viết lại 179 từ, bổ sung tra soát timeout và circuit breaker |
| banking-123 | không lỗi | giữ nguyên |
| banking-124 | Trả lời mẫu 148 từ (<150) | viết lại 164 từ, bổ sung trạng thái PENDING_APPROVAL→APPROVED→APPLIED/REJECTED |
| banking-125 | không lỗi | giữ nguyên |
| banking-126 | không lỗi | giữ nguyên |
| banking-127 | không lỗi | giữ nguyên |
| banking-128 | không lỗi | giữ nguyên |
| banking-129 | không lỗi | giữ nguyên |
| banking-130 | không lỗi | giữ nguyên |

Kiểm tra: `node --check` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4271-audit-q-banking-1.md` → `check-owned: OK`. Không commit, không sửa file ngoài `js/data/q-banking.js`.
Reviewed-by: kilo (T4271R)
