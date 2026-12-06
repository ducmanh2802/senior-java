# T3242 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ccao-2.js (phần 3)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ccao-2.js`
After: T3241

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ccao-205: độ dài: đúng 127 ký tự, sai TB 52
- qz-ccao-207: độ dài: đúng 106 ký tự, sai TB 73
- qz-ccao-209: độ dài: đúng 94 ký tự, sai TB 57
- qz-ccao-214: độ dài: đúng 266 ký tự, sai TB 88
- qz-ccao-217: độ dài: đúng 129 ký tự, sai TB 73
- qz-ccao-218: độ dài: đúng 131 ký tự, sai TB 82
- qz-ccao-220: độ dài: đúng 99 ký tự, sai TB 60
- qz-ccao-222: độ dài: đúng 118 ký tự, sai TB 83
- qz-ccao-224: độ dài: đúng 107 ký tự, sai TB 46
- qz-ccao-226: độ dài: đúng 90 ký tự, sai TB 52
- qz-ccao-227: độ dài: đúng 148 ký tự, sai TB 50
- qz-ccao-229: độ dài: đúng 109 ký tự, sai TB 48
- qz-ccao-232: độ dài: đúng 107 ký tự, sai TB 55
- qz-ccao-234: độ dài: đúng 103 ký tự, sai TB 51
- qz-ccao-235: độ dài: đúng 113 ký tự, sai TB 41; explain ngắn 189 ký tự
- qz-ccao-236: độ dài: đúng 85 ký tự, sai TB 38; explain ngắn 175 ký tự
- qz-ccao-238: độ dài: đúng 112 ký tự, sai TB 45
- qz-ccao-239: độ dài: đúng 61 ký tự, sai TB 40; explain ngắn 198 ký tự
- qz-ccao-240: độ dài: đúng 115 ký tự, sai TB 47
- qz-ccao-241: độ dài: đúng 149 ký tự, sai TB 42
- qz-ccao-242: độ dài: đúng 101 ký tự, sai TB 42
- qz-ccao-243: độ dài: đúng 88 ký tự, sai TB 42
- qz-ccao-244: độ dài: đúng 119 ký tự, sai TB 31
- qz-ccao-245: độ dài: đúng 103 ký tự, sai TB 36
- qz-ccao-246: độ dài: đúng 95 ký tự, sai TB 25; explain ngắn 173 ký tự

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

- Validate passes (OK). File unchanged beyond status update.
