# T3236 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-cca-5.js (phần 2)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-cca-5.js`
After: T3235

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ccafive-036: độ dài: đúng 170 ký tự, sai TB 77
- qz-ccafive-037: độ dài: đúng 171 ký tự, sai TB 74
- qz-ccafive-039: độ dài: đúng 200 ký tự, sai TB 76
- qz-ccafive-040: độ dài: đúng 174 ký tự, sai TB 91
- qz-ccafive-041: độ dài: đúng 169 ký tự, sai TB 78
- qz-ccafive-042: độ dài: đúng 180 ký tự, sai TB 73
- qz-ccafive-043: độ dài: đúng 166 ký tự, sai TB 66
- qz-ccafive-044: độ dài: đúng 188 ký tự, sai TB 69
- qz-ccafive-045: độ dài: đúng 147 ký tự, sai TB 62
- qz-ccafive-046: độ dài: đúng 123 ký tự, sai TB 53
- qz-ccafive-048: độ dài: đúng 119 ký tự, sai TB 58
- qz-ccafive-049: độ dài: đúng 134 ký tự, sai TB 50
- qz-ccafive-050: độ dài: đúng 114 ký tự, sai TB 48
- qz-ccafive-052: độ dài: đúng 115 ký tự, sai TB 49
- qz-ccafive-054: độ dài: đúng 150 ký tự, sai TB 54
- qz-ccafive-055: độ dài: đúng 104 ký tự, sai TB 46
- qz-ccafive-056: độ dài: đúng 127 ký tự, sai TB 49
- qz-ccafive-057: độ dài: đúng 113 ký tự, sai TB 48
- qz-ccafive-059: độ dài: đúng 187 ký tự, sai TB 41
- qz-ccafive-061: độ dài: đúng 165 ký tự, sai TB 40
- qz-ccafive-062: độ dài: đúng 124 ký tự, sai TB 61
- qz-ccafive-063: độ dài: đúng 89 ký tự, sai TB 36
- qz-ccafive-066: độ dài: đúng 90 ký tự, sai TB 58
- qz-ccafive-067: độ dài: đúng 109 ký tự, sai TB 43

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
`node --check js/data/quiz-cca-5.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
Sửa 24 câu trong js/data/quiz-cca-5.js (mỗi id có lỗi "độ dài" từ commit HEAD):
qz-ccafive-036, 037, 039, 040, 041, 042, 043, 044, 045, 046, 048, 049, 050, 052, 054, 055, 056, 057, 059, 061, 062, 063, 066, 067.

Các thay đổi:
- Viết lại phương án SAI cho dài tương đương với phương án đúng (chênh ≤ ~20%), cụ thể, hợp lý, đủ bẫy; giữ nguyên `answer` và nghĩa của phương án đúng.
- Cập nhật `explain` trích phương án bằng nội dung (không dùng chữ số/ABC), ≥ 300 ký tự, giải thích lý do đúng và lý do từng sai là sai.
- Giữ nguyên tiếng Anh cho q/options, tiếng Việt có dấu đầy đủ cho explain.
- Không thêm field, giữ nguyên `level`, không đổi id.
- Id không trong danh sách (038, 047, 051, 053, 058, 060, 064, 065, 068) không bị động.
- node --check js/data/quiz-cca-5.js: OK
- node scripts/build-light-index.js: OK
- node scripts/validate.js: không báo lỗi về quiz-cca-5.js; lỗi pre-existing ở lessons-nextjs.js (không sở hữu file đó, không sửa).
Reviewed-by: kilo (T3236R)
