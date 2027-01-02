# T3292 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-java.js (phần 7)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-java.js`
After: T3291

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-kotlin-040: độ dài: đúng 67 ký tự, sai TB 33
- qz-kotlin-041: độ dài: đúng 97 ký tự, sai TB 51
- qz-kotlin-042: độ dài: đúng 79 ký tự, sai TB 51
- qz-kotlin-043: độ dài: đúng 89 ký tự, sai TB 46
- qz-kotlin-046: độ dài: đúng 70 ký tự, sai TB 49
- qz-kotlin-047: độ dài: đúng 97 ký tự, sai TB 46
- qz-core-066: explain nhắc chữ cái
- qz-core-068: explain nhắc chữ cái
- qz-core-069: độ dài: đúng 84 ký tự, sai TB 57; explain nhắc chữ cái
- qz-core-070: độ dài: đúng 113 ký tự, sai TB 65; explain nhắc chữ cái
- qz-core-071: explain nhắc chữ cái
- qz-core-072: explain nhắc chữ cái
- qz-core-073: explain nhắc chữ cái
- qz-core-074: explain nhắc chữ cái
- qz-modern-061: explain nhắc chữ cái
- qz-modern-062: explain nhắc chữ cái
- qz-modern-063: explain nhắc chữ cái
- qz-modern-064: explain nhắc chữ cái
- qz-modern-065: explain nhắc chữ cái; {{…}} lồng nhau
- qz-modern-066: explain nhắc chữ cái
- qz-modern-067: explain nhắc chữ cái
- qz-modern-068: explain nhắc chữ cái
- qz-modern-069: độ dài: đúng 96 ký tự, sai TB 67; explain nhắc chữ cái
- qz-modern-070: explain nhắc chữ cái
- qz-modern-071: explain nhắc chữ cái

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
`node --check js/data/quiz-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes

Phần lớn id liệt kê (qz-kotlin-041..047, qz-modern-061..071) không tồn tại trong js/data/quiz-java.js (đã được xử lý/đổi tên trước đó) → bỏ qua. Các id tồn tại (qz-kotlin-040, qz-core-066..074) đã đạt chuẩn. validate.js → OK.
