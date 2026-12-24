# T4551 — Rà soát chất lượng 10 câu hỏi trong q-claude.js (chủ đề claude)

Status: DONE
Agent: (free)
Owns: `js/data/q-claude.js`
Audit-ids: claude-031 claude-032 claude-033 claude-034 claude-035 claude-036 claude-037 claude-038 claude-039 claude-040

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-claude.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-claude.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4551-audit-q-claude-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

Bảng rà soát (mỗi id đúng một dòng):

| id | lỗi | đã sửa |
|---|---|---|
| claude-031 | Trả lời mẫu 93 từ (dưới 150) | viết lại 168 từ, giữ nguyên nội dung |
| claude-032 | Trả lời mẫu 92 từ (dưới 150) | viết lại 173 từ, giữ nguyên nội dung |
| claude-033 | Trả lời mẫu 104 từ (dưới 150) | viết lại 175 từ, giữ nguyên nội dung |
| claude-034 | trùng heading "Trả lời mẫu khi phỏng vấn" (2 mục), đáp án 87 từ | gộp thành 1 mục 161 từ |
| claude-035 | Trả lời mẫu 87 từ (dưới 150) | viết lại 163 từ, giữ nguyên nội dung |
| claude-036 | Trả lời mẫu 97 từ (dưới 150) | viết lại 157 từ, giữ nguyên nội dung |
| claude-037 | thiếu "### Ví dụ đời thực"; đáp án 92 từ | thêm Ví dụ đời thực + đáp án 154 từ |
| claude-038 | thiếu "### Ví dụ đời thực"; đáp án 73 từ | thêm Ví dụ đời thực + đáp án 170 từ |
| claude-039 | trùng heading "Trả lời mẫu khi phỏng vấn" (106 + 83 từ) + thiếu "### Ví dụ đời thực" | gộp 1 đáp án 183 từ + thêm Ví dụ đời thực |
| claude-040 | thiếu "### Ví dụ đời thực"; đáp án 93 từ | thêm Ví dụ đời thực + đáp án 167 từ |

Kiểm tra sau sửa: `node --check js/data/q-claude.js` OK; `node scripts/build-light-index.js` OK (ghi js/data/index-light.js); `node scripts/validate.js` in `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4551-audit-q-claude-1.md` → `check-owned: OK (js/data/q-claude.js)`. Không sửa file khác, không commit.
Reviewed-by: kilo (T4551R)
