# T3253 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ccap-2.js (phần 6)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ccap-2.js`
After: T3252

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ccap-333: độ dài: đúng 66 ký tự, sai TB 10
- qz-ccap-334: độ dài: đúng 57 ký tự, sai TB 30
- qz-ccap-335: độ dài: đúng 77 ký tự, sai TB 21
- qz-ccap-336: độ dài: đúng 72 ký tự, sai TB 22
- qz-ccap-337: độ dài: đúng 73 ký tự, sai TB 25
- qz-ccap-338: độ dài: đúng 73 ký tự, sai TB 18
- qz-ccap-339: độ dài: đúng 72 ký tự, sai TB 20
- qz-ccap-341: độ dài: đúng 95 ký tự, sai TB 58
- qz-ccap-342: độ dài: đúng 122 ký tự, sai TB 53
- qz-ccap-343: độ dài: đúng 149 ký tự, sai TB 47
- qz-ccap-345: độ dài: đúng 131 ký tự, sai TB 39
- qz-ccap-346: độ dài: đúng 160 ký tự, sai TB 37
- qz-ccap-347: độ dài: đúng 151 ký tự, sai TB 31
- qz-ccap-349: độ dài: đúng 143 ký tự, sai TB 49
- qz-ccap-350: độ dài: đúng 152 ký tự, sai TB 38
- qz-ccap-351: độ dài: đúng 107 ký tự, sai TB 37
- qz-ccap-353: độ dài: đúng 82 ký tự, sai TB 36
- qz-ccap-354: độ dài: đúng 159 ký tự, sai TB 21
- qz-ccap-355: độ dài: đúng 118 ký tự, sai TB 41
- qz-ccap-357: độ dài: đúng 38 ký tự, sai TB 14
- qz-ccap-358: độ dài: đúng 182 ký tự, sai TB 29
- qz-ccap-359: độ dài: đúng 120 ký tự, sai TB 20
- qz-ccap-361: độ dài: đúng 58 ký tự, sai TB 25
- qz-ccap-362: độ dài: đúng 53 ký tự, sai TB 12
- qz-ccap-363: độ dài: đúng 92 ký tự, sai TB 11

Không thêm field mới; câu `multi: true` giữ quy tắc "(Chọn N)" (AGENTS.md mục 4). Giữ nguyên `level` nếu đã có.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **Giữ nguyên ngôn ngữ của từng câu**: câu tiếng Anh (đề luyện chứng chỉ Claude/CKAD…) thì viết tiếng Anh; câu tiếng Việt **BẮT BUỘC có dấu đầy đủ**.
- **Chỉ sửa các id được liệt kê (không đổi id, không xoá mục)**; không sửa mục khác, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nên sửa bằng `node scripts/qtool.js show <file> <id>` rồi `node scripts/qtool.js apply <patch.qt>` (chèn mục / thay chính xác, có khoá file và tự kiểm tra chỉ id được phép thay đổi). File patch đặt trong `.tmp/`.
- Danh sách lấy từ commit HEAD lúc tạo task; id nào kiểm tra thấy đã đạt chuẩn (báo nhầm hoặc đã có người sửa) thì bỏ qua và ghi vào Notes.

## Nghiệm thu
`node --check js/data/quiz-ccap-2.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes

Đã sửa 25 id trong `js/data/quiz-ccap-2.js` (không bỏ qua id nào): qz-ccap-333, 334, 335, 336, 337, 338, 339, 341, 342, 343, 345, 346, 347, 349, 350, 351, 353, 354, 355, 357, 358, 359, 361, 362, 363.

- Viết lại các phương án SAI dài tương đương phương án đúng (chênh ≤ ~20%), bỏ phần giải thích nhét trong ngoặc ở options, có bẫy cụ thể; giữ nguyên `answer`, ý nghĩa phương án đúng, `q`, `level`, `topic`.
- Cập nhật `explain` khớp phương án mới, giải thích vì sao đáp án đúng và vì sao từng phương án sai là sai, không nhắc chữ cái; câu tiếng Anh (333–339) viết explain tiếng Anh, câu tiếng Việt có dấu đầy đủ.
- `node --check js/data/quiz-ccap-2.js` OK; `node scripts/build-light-index.js` OK; `node scripts/check-owned.js tasks/T3253-fix-quiz-quiz-ccap-2-6.md` → `check-owned: OK`.
- Lưu ý: `node scripts/validate.js` toàn repo còn lỗi ở `js/data/sdlc.js` (sdlc-014, ký tự lạ) do agent khác đang sửa dở, không thuộc phạm vi T3253; file `js/data/quiz-ccap-2.js` không có lỗi/cảnh báo.
- `qtool fix <id>` không dùng được với file này vì object nằm trên cùng dòng `{ id: ...`; đã dùng `@@ fix raw` (global, không id) với old/new là nguyên object, qtool vẫn kiểm tra chỉ các field khai báo thay đổi và giữ nguyên danh sách id.
