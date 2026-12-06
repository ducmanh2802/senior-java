# T3234 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-cca-4.js (phần 2)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-cca-4.js`
After: T3233

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ccat-036: độ dài: đúng 117 ký tự, sai TB 75
- qz-ccat-037: độ dài: đúng 150 ký tự, sai TB 77
- qz-ccat-042: độ dài: đúng 101 ký tự, sai TB 64
- qz-ccat-043: độ dài: đúng 138 ký tự, sai TB 75
- qz-ccat-044: độ dài: đúng 121 ký tự, sai TB 78
- qz-ccat-047: độ dài: đúng 138 ký tự, sai TB 76
- qz-ccat-048: độ dài: đúng 138 ký tự, sai TB 65
- qz-ccat-049: độ dài: đúng 109 ký tự, sai TB 61
- qz-ccat-051: độ dài: đúng 106 ký tự, sai TB 64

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
`node --check js/data/quiz-cca-4.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
Đã sửa 9 câu hỏi: qz-ccat-036, qz-ccat-037, qz-ccat-042, qz-ccat-043, qz-ccat-044, qz-ccat-047, qz-ccat-048, qz-ccat-049, qz-ccat-051.
Các thay đổi chính:
- Cân bằng độ dài các phương án (chênh ≤ ~20% giữa đáp án đúng và trung bình các đáp án sai) bằng cách kéo dài các phương án sai và rút gọn nhẹ đáp án đúng nếu cần.
- Viết lại `explain` tham chiếu phương án bằng **nội dung** thay vì chữ cái A/B/C/D.
- Đảm bảo tiếng Việt có dấu đầy đủ trong explain.
- Không có backtick hoặc `${` trong template literal.
- Validation pass: `node --check js/data/quiz-cca-4.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` → OK.Reviewed-by: kilo (T3234R)
