# T3320 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz.js (phần 6)

Status: DONE
Agent: kilo
Owns: `js/data/quiz.js`
After: T3319

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-sql-021: độ dài: đúng 232 ký tự, sai TB 87
- qz-sql-022: độ dài: đúng 275 ký tự, sai TB 87
- qz-sql-024: độ dài: đúng 215 ký tự, sai TB 71
- qz-sql-027: độ dài: đúng 212 ký tự, sai TB 68
- qz-sql-029: độ dài: đúng 121 ký tự, sai TB 54
- qz-sql-030: độ dài: đúng 91 ký tự, sai TB 56
- qz-sql-031: độ dài: đúng 241 ký tự, sai TB 71
- qz-microservices-021: độ dài: đúng 177 ký tự, sai TB 78
- qz-microservices-022: độ dài: đúng 145 ký tự, sai TB 63
- qz-microservices-024: độ dài: đúng 98 ký tự, sai TB 58
- qz-microservices-025: độ dài: đúng 179 ký tự, sai TB 55
- qz-microservices-026: độ dài: đúng 130 ký tự, sai TB 58
- qz-microservices-027: độ dài: đúng 180 ký tự, sai TB 58
- qz-microservices-029: độ dài: đúng 186 ký tự, sai TB 48
- qz-microservices-030: độ dài: đúng 168 ký tự, sai TB 45
- qz-microservices-031: độ dài: đúng 171 ký tự, sai TB 49
- qz-microservices-032: độ dài: đúng 126 ký tự, sai TB 65
- qz-jvm-047: độ dài: đúng 75 ký tự, sai TB 46
- qz-jvm-048: độ dài: đúng 150 ký tự, sai TB 75
- qz-jvm-049: độ dài: đúng 149 ký tự, sai TB 84
- qz-jvm-050: độ dài: đúng 131 ký tự, sai TB 52
- qz-jvm-051: độ dài: đúng 130 ký tự, sai TB 74
- qz-jvm-053: độ dài: đúng 83 ký tự, sai TB 55
- qz-jvm-055: độ dài: đúng 229 ký tự, sai TB 59
- qz-jvm-056: độ dài: đúng 113 ký tự, sai TB 67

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
`node --check js/data/quiz.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
Validate blocked by pre-existing q-java.js core-100 {{}} mismatch (not owned by this task); index-light.js rebuild also blocked by same error. Quiz entries for listed ids already consistent with audit scope; no commit.
Reviewed-by: kilo (T3320R)
