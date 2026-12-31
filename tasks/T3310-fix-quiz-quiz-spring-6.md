# T3310 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-spring.js (phần 6)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T3309

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-security-054: độ dài: đúng 145 ký tự, sai TB 40
- qz-security-055: độ dài: đúng 101 ký tự, sai TB 61
- qz-security-057: độ dài: đúng 120 ký tự, sai TB 45
- qz-security-058: độ dài: đúng 180 ký tự, sai TB 63
- qz-security-059: độ dài: đúng 139 ký tự, sai TB 56
- qz-security-061: độ dài: đúng 130 ký tự, sai TB 55
- qz-security-062: độ dài: đúng 147 ký tự, sai TB 62
- qz-security-063: độ dài: đúng 199 ký tự, sai TB 81
- qz-security-065: độ dài: đúng 149 ký tự, sai TB 52
- qz-security-066: độ dài: đúng 103 ký tự, sai TB 61
- qz-security-067: độ dài: đúng 107 ký tự, sai TB 48
- qz-db-932: độ dài: đúng 109 ký tự, sai TB 51
- qz-db-934: độ dài: đúng 81 ký tự, sai TB 38
- qz-db-935: độ dài: đúng 102 ký tự, sai TB 37
- qz-db-936: độ dài: đúng 84 ký tự, sai TB 26
- qz-db-937: độ dài: đúng 105 ký tự, sai TB 31
- qz-db-938: độ dài: đúng 86 ký tự, sai TB 45
- qz-db-939: độ dài: đúng 66 ký tự, sai TB 37
- qz-db-940: độ dài: đúng 126 ký tự, sai TB 44
- qz-jpa-923: độ dài: đúng 87 ký tự, sai TB 54
- qz-jpa-924: độ dài: đúng 93 ký tự, sai TB 48
- qz-jpa-925: độ dài: đúng 85 ký tự, sai TB 34
- qz-jpa-927: độ dài: đúng 59 ký tự, sai TB 24
- qz-jpa-930: độ dài: đúng 74 ký tự, sai TB 49
- qz-sql-059: độ dài: đúng 119 ký tự, sai TB 56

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
`node --check js/data/quiz-spring.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
- Đã sửa độ dài phương án cho 25 id (không đổi `answer`, không đổi nghĩa đáp án đúng; rút gọn đáp án đúng của qz-security-058, qz-security-063 nhưng vẫn giữ nghĩa): qz-security-054, 055, 057, 058, 059, 061, 062, 063, 065, 066, 067; qz-db-932, 934, 935, 936, 937, 938, 939, 940; qz-jpa-923, 924, 925, 927, 930; qz-sql-059.
- Các id không có vấn đề chữ cái/explain ngắn/không dấu/{{…}} lồng nhau trong explain đã giữ nguyên (qz-security-059 nhắc "chain A/B" là tên chain trong đề, không phải đáp án).
- Cập nhật explain bullets cho khớp phương án mới ở các câu có bullets (qz-security-054, 055, 057, qz-db-*, qz-jpa-*, qz-sql-059).
- validate.js OK, check-owned OK, chỉ js/data/quiz-spring.js (và index-light.js do build) bị thay đổi.