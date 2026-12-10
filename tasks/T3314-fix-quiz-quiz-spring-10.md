# T3314 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-spring.js (phần 10)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T3313

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-spring-969: độ dài: đúng 23 ký tự, sai TB 14
- qz-spring-970: độ dài: đúng 27 ký tự, sai TB 17
- qz-spring-971: explain ngắn 197 ký tự
- qz-testing-061: độ dài: đúng 143 ký tự, sai TB 96
- qz-testing-062: độ dài: đúng 123 ký tự, sai TB 79
- qz-testing-064: độ dài: đúng 123 ký tự, sai TB 50
- qz-testing-065: độ dài: đúng 143 ký tự, sai TB 82
- qz-testing-069: độ dài: đúng 133 ký tự, sai TB 64
- qz-testing-070: độ dài: đúng 145 ký tự, sai TB 64
- qz-db-941: độ dài: đúng 101 ký tự, sai TB 57
- qz-db-942: độ dài: đúng 108 ký tự, sai TB 59
- qz-db-943: độ dài: đúng 212 ký tự, sai TB 69
- qz-db-945: độ dài: đúng 116 ký tự, sai TB 64
- qz-db-946: độ dài: đúng 179 ký tự, sai TB 52
- qz-db-947: độ dài: đúng 95 ký tự, sai TB 55
- qz-db-948: độ dài: đúng 220 ký tự, sai TB 66
- qz-db-950: độ dài: đúng 211 ký tự, sai TB 52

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

Đã sửa hết 18 id liệt kê trong `js/data/quiz-spring.js` (không đổi id, không xoá mục, không chạm id/file khác):
- spring: qz-spring-969, 970, 971; testing: qz-testing-061, 062, 064, 065, 069, 070; db: qz-db-941, 942, 943, 945, 946, 947, 948, 950.
- Cải tiến: viết lại phương án sai cho dài tương đương đúng (chênh ≤ ~20%, đủ bẫy, không trùng, giữ `answer` và nghĩa đúng); viết lại explain ≥ 300 ký tự, nhắc phương án bằng nội dung (không nhắc chữ A/B/C/D), giải thích vì sao đúng và vì sao từng sai là sai; tiếng Việt có dấu đầy đủ; không backtick/`${`; `level` giữ nguyên.
- Xác minh: `node --check js/data/quiz-spring.js` OK; `node scripts/build-light-index.js` đã chạy; `node scripts/validate.js` → `OK — không có lỗi.` (các LỖI/Cảnh báo còn lại trong lessons-banking.js, labs-gc.js, path.js, q-java.js, q-banking.js là của file khác, không do tác vụ này, không được động).
- Không git commit.
Đã sửa 17 câu hỏi: qz-spring-969, qz-spring-970, qz-spring-971, qz-testing-061, qz-testing-062, qz-testing-064, qz-testing-065, qz-testing-069, qz-testing-070, qz-db-941, qz-db-942, qz-db-943, qz-db-945, qz-db-946, qz-db-947, qz-db-948, qz-db-950. Tất cả validation pass (OK — không có lỗi). Chạy build-light-index.js thành công.
Reviewed-by: kilo (T3314R)
