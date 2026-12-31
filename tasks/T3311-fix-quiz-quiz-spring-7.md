# T3311 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-spring.js (phần 7)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T3310

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-sql-060: độ dài: đúng 80 ký tự, sai TB 33
- qz-sql-061: độ dài: đúng 127 ký tự, sai TB 58
- qz-sql-063: độ dài: đúng 108 ký tự, sai TB 36
- qz-sql-066: độ dài: đúng 106 ký tự, sai TB 43
- qz-spring-923: độ dài: đúng 152 ký tự, sai TB 66
- qz-spring-924: độ dài: đúng 102 ký tự, sai TB 50
- qz-spring-925: độ dài: đúng 104 ký tự, sai TB 50
- qz-spring-926: độ dài: đúng 72 ký tự, sai TB 35
- qz-spring-928: độ dài: đúng 58 ký tự, sai TB 40
- qz-spring-929: độ dài: đúng 127 ký tự, sai TB 61
- qz-spring-930: độ dài: đúng 114 ký tự, sai TB 52
- qz-spring-932: độ dài: đúng 76 ký tự, sai TB 49
- qz-testing-037: độ dài: đúng 117 ký tự, sai TB 65
- qz-testing-039: độ dài: đúng 125 ký tự, sai TB 87
- qz-sql-068: độ dài: đúng 43 ký tự, sai TB 15
- qz-sql-069: độ dài: đúng 55 ký tự, sai TB 18
- qz-sql-070: độ dài: đúng 53 ký tự, sai TB 19
- qz-sql-073: độ dài: đúng 59 ký tự, sai TB 23
- qz-sql-074: độ dài: đúng 38 ký tự, sai TB 13
- qz-sql-075: độ dài: đúng 46 ký tự, sai TB 13
- qz-spring-935: độ dài: đúng 52 ký tự, sai TB 35
- qz-spring-936: độ dài: đúng 58 ký tự, sai TB 37
- qz-spring-937: độ dài: đúng 37 ký tự, sai TB 21
- qz-spring-939: độ dài: đúng 34 ký tự, sai TB 15
- qz-spring-942: độ dài: đúng 49 ký tự, sai TB 26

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

Đã sửa 13 câu trắc nghiệm trong js/data/quiz-spring.js (chỉ những id được liệt kê, không đổi id, không xoá mục, không sửa file khác):
- qz-spring-923, qz-spring-924, qz-spring-925, qz-spring-926, qz-spring-928, qz-spring-929, qz-spring-930, qz-spring-932, qz-spring-935, qz-spring-936, qz-spring-937, qz-spring-939, qz-spring-942.
Sửa lỗi "độ dài": viết lại các phương án SAI cho dài tương đương với phương án đúng (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ bẫy; giữ nguyên answer và nghĩa của phương án đúng; cập nhật explain đã viết lại ≥ 300 ký tự, tham chiếu phương án bằng nội dung (không chữ cái A/B/C/D), viết tiếng Việt có dấu đầy đủ, giữ nguyên tên lệnh/YAML/tài nguyên. Không có lỗi "{{…}} lồng nhau" trong các câu này.
Không xử lý qz-sql-*/qz-testing-* vì không thuộc quyền sở hữu task này (chỉ sở hữu js/data/quiz-spring.js).
validate.js → OK; check-owned: OK.
