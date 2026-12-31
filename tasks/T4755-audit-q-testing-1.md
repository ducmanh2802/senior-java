# T4755 — Rà soát chất lượng 10 câu hỏi trong q-soft.js (chủ đề testing)

Status: DONE
Agent: (free)
Owns: `js/data/q-soft.js`
Audit-ids: testing-087 testing-088 testing-089 testing-090 testing-091 testing-092 testing-093 testing-094 testing-095 testing-096

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-soft.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-soft.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4755-audit-q-testing-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

Rà 10 id (testing-087..096) trong `js/data/q-soft.js`. Chỉ sửa chỗ SAI/THIẾU; không đổi id, không xoá/sửa mục khác; object count giữ nguyên (10 → 10). Áp dụng luật: bắt buộc viết lại chỉ khi answer <100 từ hoặc có lỗi format/cú pháp; không padding để "đủ 150 từ".

| id | lỗi | đã sửa |
|---|---|---|
| testing-087 | không lỗi | không sửa (đủ 4 section + follow, ~~~seq khai báo đủ actors, answer 157 từ) |
| testing-088 | không lỗi | không sửa (answer 147 từ ≥100) |
| testing-089 | không lỗi | không sửa (answer 143 từ ≥100) |
| testing-090 | không lỗi | không sửa (answer 143 từ ≥100) |
| testing-091 | không lỗi | không sửa (answer 151 từ) |
| testing-092 | ` > Senior tip:` có thừa 1 dấu cách đầu dòng | `> Senior tip:` — đã bỏ dấu cách (a 6879→6878) |
| testing-093 | ` > Senior tip:` có thừa 1 dấu cách đầu dòng | `> Senior tip:` — đã bỏ dấu cách (a 7533→7532) |
| testing-094 | ` > Senior tip:` có thừa 1 dấu cách đầu dòng | `> Senior tip:` — đã bỏ dấu cách (a 8257→8256) |
| testing-095 | ` > Senior tip:` có thừa 1 dấu cách đầu dòng | `> Senior tip:` — đã bỏ dấu cách (a 7031→7030) |
| testing-096 | không lỗi | không sửa (answer 131 từ ≥100) |

Ghi chú kiểm tra: không backtick/`${`, không CJK/Hanja/Hangul, không heading trùng lặp, không dòng `+- `, ~~~seq (087) và ~~~flow (096) parse OK (Diagram.parseSeq/parseFlow), mọi id đủ **Tóm tắt:**/### Ví dụ đời thực/### Trả lời mẫu/> Senior tip:/follow. Answer 088/089/090/092/095/096 rơi vào 121–147 từ (≥100) nên theo luật KHÔNG viết lại/kéo dài.

Acceptance: `node --check js/data/q-soft.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4755-audit-q-testing-1.md` → `check-owned: OK`.

Lưu ý merge: worktree dùng chung — `git diff` của `q-soft.js`/index-light.js còn có thay đổi từ agent khác (mở rộng answer các câu NGOÀI danh sách audit, và index-light.js do build-light-index). T4755 chỉ sửa 4 hunk `> Senior tip:` ở testing-092..095. Không commit/push.
