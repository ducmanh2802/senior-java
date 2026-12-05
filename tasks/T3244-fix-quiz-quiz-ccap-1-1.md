# T3244 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ccap-1.js (phần 1)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ccap-1.js`
After: T3148

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ccap-056: độ dài: đúng 115 ký tự, sai TB 81
- qz-ccap-057: độ dài: đúng 109 ký tự, sai TB 69
- qz-ccap-058: độ dài: đúng 132 ký tự, sai TB 68
- qz-ccap-060: độ dài: đúng 150 ký tự, sai TB 64
- qz-ccap-061: độ dài: đúng 119 ký tự, sai TB 81
- qz-ccap-062: độ dài: đúng 137 ký tự, sai TB 54
- qz-ccap-064: độ dài: đúng 110 ký tự, sai TB 59
- qz-ccap-066: độ dài: đúng 161 ký tự, sai TB 64
- qz-ccap-067: độ dài: đúng 106 ký tự, sai TB 59
- qz-ccap-068: độ dài: đúng 119 ký tự, sai TB 55
- qz-ccap-070: độ dài: đúng 125 ký tự, sai TB 64
- qz-ccap-071: độ dài: đúng 103 ký tự, sai TB 73
- qz-ccap-072: độ dài: đúng 107 ký tự, sai TB 62
- qz-ccap-073: độ dài: đúng 103 ký tự, sai TB 43
- qz-ccap-074: độ dài: đúng 125 ký tự, sai TB 55
- qz-ccap-076: độ dài: đúng 104 ký tự, sai TB 48
- qz-ccap-077: độ dài: đúng 139 ký tự, sai TB 45
- qz-ccap-079: độ dài: đúng 140 ký tự, sai TB 59
- qz-ccap-080: độ dài: đúng 162 ký tự, sai TB 57
- qz-ccap-082: độ dài: đúng 166 ký tự, sai TB 81
- qz-ccap-083: độ dài: đúng 144 ký tự, sai TB 67
- qz-ccap-085: độ dài: đúng 175 ký tự, sai TB 75
- qz-ccap-086: độ dài: đúng 107 ký tự, sai TB 58
- qz-ccap-088: độ dài: đúng 56 ký tự, sai TB 37
- qz-ccap-089: độ dài: đúng 53 ký tự, sai TB 23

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
`node --check js/data/quiz-ccap-1.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
