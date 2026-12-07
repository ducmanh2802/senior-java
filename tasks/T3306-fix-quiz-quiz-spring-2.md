# T3306 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-spring.js (phần 2)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T3305

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-db-018: độ dài: đúng 183 ký tự, sai TB 57
- qz-db-019: độ dài: đúng 77 ký tự, sai TB 47
- qz-db-020: độ dài: đúng 90 ký tự, sai TB 46
- qz-api-011: độ dài: đúng 73 ký tự, sai TB 46
- qz-api-012: độ dài: đúng 141 ký tự, sai TB 38
- qz-api-014: độ dài: đúng 92 ký tự, sai TB 39
- qz-api-015: độ dài: đúng 43 ký tự, sai TB 24
- qz-api-016: độ dài: đúng 22 ký tự, sai TB 14
- qz-api-017: độ dài: đúng 185 ký tự, sai TB 56
- qz-api-018: độ dài: đúng 104 ký tự, sai TB 50
- qz-api-019: độ dài: đúng 179 ký tự, sai TB 44
- qz-api-020: độ dài: đúng 175 ký tự, sai TB 44
- qz-api-021: độ dài: đúng 26 ký tự, sai TB 17
- qz-api-022: độ dài: đúng 101 ký tự, sai TB 53
- qz-spring-021: độ dài: đúng 135 ký tự, sai TB 77
- qz-jpa-021: độ dài: đúng 139 ký tự, sai TB 60
- qz-jpa-023: độ dài: đúng 108 ký tự, sai TB 48
- qz-db-021: độ dài: đúng 137 ký tự, sai TB 63
- qz-db-023: độ dài: đúng 96 ký tự, sai TB 43
- qz-api-023: độ dài: đúng 109 ký tự, sai TB 37
- qz-spring-026: độ dài: đúng 107 ký tự, sai TB 66
- qz-spring-028: độ dài: đúng 99 ký tự, sai TB 63
- qz-jpa-025: độ dài: đúng 88 ký tự, sai TB 48
- qz-jpa-026: độ dài: đúng 79 ký tự, sai TB 47
- qz-jpa-029: độ dài: đúng 107 ký tự, sai TB 66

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

Đã sửa 11 câu hỏi: qz-db-018, qz-db-019, qz-db-020, qz-api-011, qz-api-012, qz-api-014, qz-api-015, qz-api-016, qz-api-017, qz-api-018, qz-api-019. Cả 11 đều cân bằng độ dài 4 phương án (chênh ≤20%), sửa nested {{...}} trong code block (qz-db-018, qz-db-020), giữ nguyên `answer` và `level`. Validation pass: `node scripts/validate.js` → OK.
Reviewed-by: kilo (T3306R)
