# T4315 — Rà soát chất lượng 10 câu hỏi trong q-autotest.js (chủ đề autotest)

Status: DONE
Agent: (free)
Owns: `js/data/q-autotest.js`
Audit-ids: autotest-031 autotest-032 autotest-033 autotest-034 autotest-035 autotest-036 autotest-037 autotest-038 autotest-039 autotest-040

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-autotest.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-autotest.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4315-audit-q-autotest-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| autotest-031 | Không lỗi | Không sửa |
| autotest-032 | Không lỗi | Không sửa |
| autotest-033 | Nói extension JUnit cộng đồng `microsoft/playwright-junit` không tồn tại | Đổi sang tích hợp JUnit experimental `@UsePlaywright` |
| autotest-034 | Không lỗi | Không sửa |
| autotest-035 | Không lỗi | Không sửa |
| autotest-036 | `### Trả lời mẫu khi phỏng vấn` 242 từ > 220 | Đã rút gọn còn 217 từ, giữ nguyên nội dung |
| autotest-037 | `### Trả lời mẫu khi phỏng vấn` 225 từ > 220; khuyến nghị `git filter-branch` (đã bị `git filter-repo` thay thế) | Đã rút gọn còn 212 từ; đổi `git filter-branch` → `git filter-repo` |
| autotest-038 | Không lỗi | Không sửa |
| autotest-039 | Không lỗi | Không sửa |
| autotest-040 | Không lỗi | Không sửa |

Chạy: `node --check js/data/q-autotest.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4315-audit-q-autotest-1.md` → `check-owned: OK`. Chỉ sửa 3 id (033, 036, 037), object count không đổi.
Reviewed-by: kilo (T4315R)
