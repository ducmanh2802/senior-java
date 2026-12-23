# T4509 — Rà soát chất lượng 10 câu hỏi trong q-english.js (chủ đề english)

Status: DONE
Agent: (free)
Owns: `js/data/q-english.js`
Audit-ids: english-081 english-082 english-083 english-084 english-085 english-086 english-087 english-088 english-089 english-090

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-english.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-english.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4509-audit-q-english-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| english-081 | Thiếu heading "### Trả lời mẫu khi phỏng vấn" (dùng "### Sample answer") và thiếu "### Ví dụ đời thực" | Đổi heading; thêm "### Ví dụ đời thực" (cache 2 GB không giới hạn → pause 180–260 ms, p99 900 ms → ~30 ms/~150 ms) |
| english-082 | Thiếu heading "Trả lời mẫu" và thiếu "### Ví dụ đời thực" | Đổi heading; thêm "### Ví dụ đời thực" (3 lựa chọn search, chọn option 1, migrate sau 2 tháng khi vượt ngưỡng) |
| english-083 | Thiếu heading "Trả lời mẫu" và thiếu "### Ví dụ đời thực" | Đổi heading; thêm "### Ví dụ đời thực" (22 engineer-days vs 14, 3 phương án, chọn 3, đúng hạn) |
| english-084 | Thiếu heading "Trả lời mẫu" và thiếu "### Ví dụ đời thực" | Đổi heading; thêm "### Ví dụ đời thực" (pipeline 12 phút, test 8 phút → fast/slow tier, ~90 giây) |
| english-085 | Heading sai; thiếu "### Ví dụ đời thực"; answer 148 từ (dưới 150) | Đổi heading; thêm "### Ví dụ đời thực" (PR amount=-100 → credit, comment Blocking, sửa 1 lần); thêm 1 câu → 164 từ |
| english-086 | 2 heading sai ("Sample answer", "Real-life example"); answer 140 từ | Đổi cả 2 thành "Trả lời mẫu khi phỏng vấn"/"Ví dụ đời thực"; thêm 1 câu → 159 từ |
| english-087 | Heading sai; thiếu "### Ví dụ đời thực" (answer 153 từ OK) | Đổi heading; thêm "### Ví dụ đời thực" (1 trang chứng minh, "budget frozen", mốc 3 tháng, promote) |
| english-088 | Heading sai; thiếu "### Ví dụ đời thực"; answer 132 từ | Đổi heading; thêm "### Ví dụ đời thực" (3 câu ~50 giây, xử lý lo ngại Kafka, email cảm ơn); thêm 1 câu → 150 từ |
| english-089 | Heading sai; thiếu "### Ví dụ đời thực" (answer 170 từ OK) | Đổi heading; thêm "### Ví dụ đời thực" (mất kết nối 2 giây, nhắc lại 1 lần, xác nhận lại) |
| english-090 | Heading sai; answer 223 từ (quá 220); thiếu "### Ví dụ đời thực" | Đổi heading; rút "Sure, let me follow..." → "Sure." (215 từ); thêm "### Ví dụ đời thực" (12.000 USD, idempotency, 202, callback ~40 giây, đối soát); seq actors đủ (App | Payments API | Ledger | Core banking), text mỗi bước ≤ 60 ký tự |

Kiểm tra: `node --check` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4509-audit-q-english-1.md` → `check-owned: OK`; `node scripts/check-i18n.js q-english-9` → OK (13 mục). Chỉ sửa field `a` của 10 id trong `js/data/q-english.js` (33 insertions, 15 deletions); `js/data/index-light.js` được sinh lại theo yêu cầu. Không commit, không sửa file khác.
Reviewed-by: kilo (T4509R)
