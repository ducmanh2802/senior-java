# T3243 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ccao-2.js (phần 4)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ccao-2.js`
After: T3242

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ccao-248: độ dài: đúng 105 ký tự, sai TB 40
- qz-ccao-249: độ dài: đúng 115 ký tự, sai TB 36
- qz-ccao-250: độ dài: đúng 114 ký tự, sai TB 36
- qz-ccao-252: độ dài: đúng 129 ký tự, sai TB 50
- qz-ccao-253: độ dài: đúng 82 ký tự, sai TB 30; explain ngắn 196 ký tự
- qz-ccao-254: độ dài: đúng 116 ký tự, sai TB 37
- qz-ccao-256: độ dài: đúng 123 ký tự, sai TB 39; explain ngắn 198 ký tự
- qz-ccao-257: độ dài: đúng 102 ký tự, sai TB 32
- qz-ccao-258: độ dài: đúng 114 ký tự, sai TB 24
- qz-ccao-913: độ dài: đúng 93 ký tự, sai TB 60
- qz-ccao-916: độ dài: đúng 71 ký tự, sai TB 41
- qz-ccao-918: độ dài: đúng 83 ký tự, sai TB 57
- qz-ccao-920: độ dài: đúng 90 ký tự, sai TB 51
- qz-ccao-921: độ dài: đúng 92 ký tự, sai TB 54
- qz-ccao-928: độ dài: đúng 72 ký tự, sai TB 48
- qz-ccao-931: độ dài: đúng 100 ký tự, sai TB 60
- qz-ccao-933: độ dài: đúng 81 ký tự, sai TB 55
- qz-ccao-934: độ dài: đúng 147 ký tự, sai TB 56
- qz-ccao-936: độ dài: đúng 115 ký tự, sai TB 40
- qz-ccao-937: độ dài: đúng 94 ký tự, sai TB 58
- qz-ccao-939: độ dài: đúng 131 ký tự, sai TB 57
- qz-ccao-940: độ dài: đúng 132 ký tự, sai TB 51
- qz-ccao-942: độ dài: đúng 81 ký tự, sai TB 55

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
`node --check js/data/quiz-ccao-2.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
Đã sửa đủ 23 id: qz-ccao-248, 249, 250, 252, 253, 254, 256, 257, 258, 913, 916, 918, 920, 921, 928, 931, 933, 934, 936, 937, 939, 940, 942. Viết lại các phương án SAI cho dài tương đương phương án đúng (tỷ lệ dài sai/đúng khoảng 0,83–1,19; không đổi answer, nghĩa phương án đúng, topic, level, số lựa chọn; options không trùng). 253 và 256 viết lại explain ≥300 ký tự, nêu vì sao đáp án đúng và từng phương án sai bằng nội dung (không nhắc chữ cái). Không có id nào trong danh sách cần sửa dạng "viết không dấu" hoặc "{{...}} lồng nhau"; không bỏ qua id nào. Chỉ sửa `js/data/quiz-ccao-2.js`; đã chạy `node scripts/build-light-index.js` theo yêu cầu. `node --check` OK, `node scripts/check-owned.js tasks/T3243-fix-quiz-quiz-ccao-2-4.md` → `check-owned: OK`, `node scripts/validate.js` → `OK — không có lỗi.` (còn warning có sẵn ở file khác trong working tree: steps/path/assess/index, không phải lỗi quiz-ccao-2.js). Không commit.
