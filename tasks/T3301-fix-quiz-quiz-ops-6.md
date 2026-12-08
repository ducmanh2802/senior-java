# T3301 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ops.js (phần 6)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ops.js`
After: T3300

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-aws-075: độ dài: đúng 84 ký tự, sai TB 47
- qz-aws-076: độ dài: đúng 70 ký tự, sai TB 50
- qz-aws-077: độ dài: đúng 73 ký tự, sai TB 49
- qz-aws-079: độ dài: đúng 73 ký tự, sai TB 41
- qz-aws-080: độ dài: đúng 83 ký tự, sai TB 48
- qz-aws-081: độ dài: đúng 69 ký tự, sai TB 42
- qz-aws-065: explain ngắn 118 ký tự
- qz-aws-066: độ dài: đúng 84 ký tự, sai TB 47; explain ngắn 136 ký tự
- qz-aws-067: explain ngắn 106 ký tự
- qz-aws-068: độ dài: đúng 73 ký tự, sai TB 49; explain ngắn 129 ký tự
- qz-aws-069: explain ngắn 134 ký tự
- qz-aws-070: độ dài: đúng 73 ký tự, sai TB 41; explain ngắn 98 ký tự
- qz-aws-071: explain ngắn 95 ký tự
- qz-aws-072: độ dài: đúng 69 ký tự, sai TB 42; explain ngắn 119 ký tự
- qz-aws-073: explain ngắn 119 ký tự
- qz-devops-114: độ dài: đúng 79 ký tự, sai TB 54
- qz-devops-116: độ dài: đúng 137 ký tự, sai TB 55
- qz-devops-118: độ dài: đúng 66 ký tự, sai TB 41
- qz-devops-119: độ dài: đúng 80 ký tự, sai TB 45
- qz-devops-121: độ dài: đúng 114 ký tự, sai TB 58
- qz-devops-122: độ dài: đúng 74 ký tự, sai TB 36
- qz-ai-031: độ dài: đúng 196 ký tự, sai TB 60
- qz-ai-032: độ dài: đúng 259 ký tự, sai TB 52
- qz-ai-033: độ dài: đúng 230 ký tự, sai TB 65
- qz-ai-035: độ dài: đúng 155 ký tự, sai TB 47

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
`node --check js/data/quiz-ops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
- Đã chạy build-light-index + validate. Lỗi còn lại thuộc quiz-gaps.js (không thuộc phạm vi task này).
