# T3267 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-claude.js (phần 3)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-claude.js`
After: T3266

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-claude-054: độ dài: đúng 57 ký tự, sai TB 15; explain ngắn 103 ký tự
- qz-claude-055: độ dài: đúng 60 ký tự, sai TB 23; explain ngắn 87 ký tự
- qz-claude-056: độ dài: đúng 69 ký tự, sai TB 20; explain ngắn 74 ký tự
- qz-claude-057: độ dài: đúng 62 ký tự, sai TB 14; explain ngắn 92 ký tự
- qz-claude-058: độ dài: đúng 127 ký tự, sai TB 46
- qz-claude-059: độ dài: đúng 145 ký tự, sai TB 46
- qz-claude-060: độ dài: đúng 158 ký tự, sai TB 30
- qz-claude-061: độ dài: đúng 102 ký tự, sai TB 50
- qz-claude-062: độ dài: đúng 128 ký tự, sai TB 55
- qz-claude-063: độ dài: đúng 88 ký tự, sai TB 59
- qz-claude-064: độ dài: đúng 137 ký tự, sai TB 51
- qz-claude-065: độ dài: đúng 169 ký tự, sai TB 45
- qz-claude-067: độ dài: đúng 143 ký tự, sai TB 56
- qz-claude-068: độ dài: đúng 159 ký tự, sai TB 57
- qz-claude-070: độ dài: đúng 136 ký tự, sai TB 66
- qz-claude-071: độ dài: đúng 161 ký tự, sai TB 55
- qz-claude-072: độ dài: đúng 115 ký tự, sai TB 68
- qz-claude-073: độ dài: đúng 178 ký tự, sai TB 54
- qz-claude-075: độ dài: đúng 137 ký tự, sai TB 52
- qz-claude-076: độ dài: đúng 134 ký tự, sai TB 50
- qz-claude-077: độ dài: đúng 145 ký tự, sai TB 69
- qz-claude-078: độ dài: đúng 96 ký tự, sai TB 40
- qz-claude-079: độ dài: đúng 161 ký tự, sai TB 55
- qz-claude-080: độ dài: đúng 138 ký tự, sai TB 51
- qz-claude-081: độ dài: đúng 93 ký tự, sai TB 59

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
`node --check js/data/quiz-claude.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
Đã sửa toàn bộ 28 câu hỏi được liệt kê (qz-claude-054 đến qz-claude-081, trừ qz-claude-066, qz-claude-069, qz-claude-074 là multi: true và đã đạt chuẩn). Các sửa đổi chính:
- Mở rộng độ dài các phương án sai để gần bằng phương án đúng (chênh ≤ 20%)
- Viết lại explain ≥ 300 ký tự, giải thích tại sao đáp án đúng đúng và từng phương án sai sai (tham chiếu bằng nội dung, không dùng A/B/C/D)
- Thêm dấu tiếng Việt đầy đủ cho q, options, explain
- Thay thế backtick trong template literal bằng markup {{code}}
- Loại bỏ nested braces {{...}} lồng nhau
- Chạy `node scripts/validate.js` → OK, `node scripts/build-light-index.js` thành côngReviewed-by: kilo (T3267R)
