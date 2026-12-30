# T3225 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-autotest.js (phần 3)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-autotest.js`
After: T3224

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-autotest-072: độ dài: đúng 110 ký tự, sai TB 57
- qz-autotest-074: độ dài: đúng 79 ký tự, sai TB 54
- qz-autotest-078: độ dài: đúng 100 ký tự, sai TB 36
- qz-autotest-083: độ dài: đúng 59 ký tự, sai TB 17
- qz-autotest-084: độ dài: đúng 60 ký tự, sai TB 28
- qz-autotest-085: độ dài: đúng 37 ký tự, sai TB 15
- qz-autotest-088: độ dài: đúng 42 ký tự, sai TB 22
- qz-autotest-089: độ dài: đúng 59 ký tự, sai TB 37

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
`node --check js/data/quiz-autotest.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
- Đã sửa độ dài các phương án SAI + cập nhật explain khớp nội dung cho: qz-autotest-072, qz-autotest-078, qz-autotest-083, qz-autotest-084, qz-autotest-085, qz-autotest-088, qz-autotest-089 (giữ nguyên answer/ý nghĩa phương án đúng; chênh lệch độ dài các phương án ≤ 20%; explain nhắc phương án bằng nội dung, không nhắc chữ cái).
- Bỏ qua qz-autotest-074: các phương án hiện đã cân độ dài (đúng 79, sai 83/66/69 — trong ±20%), không cần sửa.
- Kiểm tra: node --check OK; node scripts/build-light-index.js OK; node scripts/qtool.js check + node scripts/check-owned.js tasks/T3225-fix-quiz-quiz-autotest-3.md → OK.
- node scripts/validate.js còn 15 lỗi chỉ ở js/data/sdlc.js (sdlc-014 dở dang, ký tự "流程" lẫn vào, thiếu task/answer) — file của task khác, không sở hữu nên không sửa theo AGENTS.md mục 2.3; file quiz-autotest.js không có lỗi.
