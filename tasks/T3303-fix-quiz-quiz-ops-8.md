# T3303 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ops.js (phần 8)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ops.js`
After: T3302

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-aws-092: độ dài: đúng 61 ký tự, sai TB 27
- qz-aws-093: độ dài: đúng 58 ký tự, sai TB 24
- qz-aws-094: độ dài: đúng 48 ký tự, sai TB 20; explain ngắn 62 ký tự
- qz-aws-095: độ dài: đúng 63 ký tự, sai TB 20; explain ngắn 51 ký tự
- qz-aws-096: độ dài: đúng 49 ký tự, sai TB 24; explain ngắn 68 ký tự
- qz-aws-097: explain ngắn 38 ký tự
- qz-aws-098: độ dài: đúng 39 ký tự, sai TB 23; explain ngắn 40 ký tự
- qz-aws-099: độ dài: đúng 50 ký tự, sai TB 19; explain ngắn 34 ký tự
- qz-aws-100: độ dài: đúng 58 ký tự, sai TB 26; explain ngắn 48 ký tự
- qz-aws-101: độ dài: đúng 61 ký tự, sai TB 18; explain ngắn 60 ký tự
- qz-aws-102: độ dài: đúng 51 ký tự, sai TB 33; explain ngắn 47 ký tự
- qz-aws-103: explain ngắn 38 ký tự
- qz-aws-104: độ dài: đúng 169 ký tự, sai TB 81
- qz-aws-106: độ dài: đúng 204 ký tự, sai TB 49
- qz-aws-107: độ dài: đúng 145 ký tự, sai TB 62
- qz-aws-109: độ dài: đúng 145 ký tự, sai TB 59
- qz-aws-110: độ dài: đúng 138 ký tự, sai TB 42
- qz-aws-112: độ dài: đúng 191 ký tự, sai TB 63
- qz-aws-113: độ dài: đúng 138 ký tự, sai TB 58
- qz-ai-061: độ dài: đúng 205 ký tự, sai TB 67
- qz-ai-062: độ dài: đúng 153 ký tự, sai TB 51
- qz-ai-064: độ dài: đúng 162 ký tự, sai TB 34
- qz-ai-065: độ dài: đúng 102 ký tự, sai TB 51
- qz-ai-067: độ dài: đúng 148 ký tự, sai TB 47
- qz-ai-068: độ dài: đúng 140 ký tự, sai TB 38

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
Đã sửa 25 id: qz-aws-092..096, 097, 098, 099, 100, 101, 102, 103, 104, 106, 107, 109, 110, 112, 113, qz-ai-061, 062, 064, 065, 067, 068. Cân bằng độ dài phương án sai (~±20% của phương án đúng), viết lại explain ≥ 300 ký tự, không nhắc chữ cái. validate.js → OK, check-owned → OK.
