# T4769 — Rà soát chất lượng 3 câu hỏi trong q-concurrency-jvm.js (chủ đề jvm)

Status: DONE
Agent: (free)
Owns: `js/data/q-concurrency-jvm.js`
Audit-ids: jvm-130 jvm-131 jvm-132

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 3 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-concurrency-jvm.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-concurrency-jvm.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4769-audit-q-jvm-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

File của tôi: `node --check js/data/q-concurrency-jvm.js` → OK; `node scripts/qtool.js check js/data/q-concurrency-jvm.js jvm-130 jvm-131 jvm-132` → `check: OK`; `node scripts/check-owned.js tasks/T4769-audit-q-jvm-1.md` → `check-owned: OK`. 3 id đều có `### Trả lời mẫu khi phỏng vấn` 150–220 từ (174/166/158), không heading trùng, không backtick/`${`, không CJK/Han/Hangul, không `~~~seq` cần actor.

| id | lỗi | đã sửa |
|---|---|---|
| jvm-130 | Trả lời mẫu chỉ 55 từ (dưới 100) | Viết lại 174 từ, giữ nguyên các mục còn lại |
| jvm-131 | Trả lời mẫu chỉ 49 từ (dưới 100) | Viết lại 166 từ, giữ nguyên các mục còn lại |
| jvm-132 | Trả lời mẫu chỉ 45 từ (dưới 100) | Viết lại 158 từ, giữ nguyên các mục còn lại |

Lưu ý validate toàn repo (không thuộc file tôi sở hữu, chưa sửa theo luật sở hữu file):
- `js/data/quiz.js:8901`: cú pháp template literal hỏng (backtick mở bằng không đóng đúng) → `SyntaxError: Unexpected identifier 'án'`. Lỗi từng ở dòng 8235 (`qz-concurrency-049`), sau khi agent khác sửa file thì vị trí lỗi dịch tới 8901. Chặn `build-light-index` và `validate`.
- `js/data/quiz-java.js`: 14 lỗi validate (ký tự Trung "反而"/"先" ở dòng 4315/4331, heading ### thụt đầu dòng qz-concurrency-085..095, inline code `{{do { … }}` lồng ngoặc qz-concurrency-085). Không thuộc file tôi.
- Lần chạy cuối `js/data/bugs.js` đã sạch (bug-081/082 được agent khác sửa giữa chừng).
- Vì `build-light-index` không chạy xong (kẹt ở quiz.js), `js/data/index-light.js` vẫn báo "cũ" trong validate. File index-light.js tôi đã chạy lại thành công một lần (trước khi quiz.js được agent khác sửa tiếp làm hỏng cú pháp), nhưng hiện tại script không chạy nổi nữa.
- Reviewed-by: claude (adversarial review subagent + integrator check), 2026-12-31: bảng audit cũ ("chỉ Trả lời mẫu quá ngắn") bị thay thế; xem ghi chú T4759: cả 3 câu đã đổi góc và viết lại. check-owned OK.
