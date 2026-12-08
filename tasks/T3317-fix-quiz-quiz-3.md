# T3317 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz.js (phần 3)

Status: DONE
Agent: kilo
Owns: `js/data/quiz.js`
After: T3316

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-architecture-005: độ dài: đúng 184 ký tự, sai TB 76
- qz-architecture-006: độ dài: đúng 146 ký tự, sai TB 78
- qz-scenario-001: độ dài: đúng 120 ký tự, sai TB 74
- qz-scenario-002: độ dài: đúng 160 ký tự, sai TB 54
- qz-scenario-003: độ dài: đúng 181 ký tự, sai TB 69
- qz-scenario-004: độ dài: đúng 160 ký tự, sai TB 63
- qz-scenario-005: độ dài: đúng 113 ký tự, sai TB 60
- qz-scenario-006: độ dài: đúng 149 ký tự, sai TB 65
- qz-aws-002: độ dài: đúng 132 ký tự, sai TB 62
- qz-aws-003: độ dài: đúng 129 ký tự, sai TB 57
- qz-aws-005: độ dài: đúng 210 ký tự, sai TB 63
- qz-aws-006: độ dài: đúng 121 ký tự, sai TB 59
- qz-ai-001: độ dài: đúng 166 ký tự, sai TB 71
- qz-ai-002: độ dài: đúng 139 ký tự, sai TB 53
- qz-ai-003: độ dài: đúng 160 ký tự, sai TB 62
- qz-ai-004: độ dài: đúng 226 ký tự, sai TB 75
- qz-ai-005: độ dài: đúng 164 ký tự, sai TB 69
- qz-ai-006: độ dài: đúng 149 ký tự, sai TB 70
- qz-testing-001: độ dài: đúng 176 ký tự, sai TB 63
- qz-testing-002: độ dài: đúng 150 ký tự, sai TB 66
- qz-testing-003: độ dài: đúng 152 ký tự, sai TB 67
- qz-testing-005: độ dài: đúng 205 ký tự, sai TB 70
- qz-testing-006: độ dài: đúng 143 ký tự, sai TB 61
- qz-sql-004: explain nhắc chữ cái
- qz-api-001: độ dài: đúng 32 ký tự, sai TB 19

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

Đã sửa 24 id (quizz js/data/quiz.js):
- Độ dài: qz-architecture-005, qz-architecture-006, qz-scenario-001, qz-scenario-002, qz-scenario-003, qz-scenario-004, qz-scenario-005, qz-scenario-006, qz-aws-002, qz-aws-003, qz-aws-005, qz-aws-006, qz-ai-001, qz-ai-002, qz-ai-003, qz-ai-004, qz-ai-005, qz-ai-006, qz-testing-001, qz-testing-002, qz-testing-003, qz-testing-005, qz-testing-006, qz-api-001 — viết lại phương án sai cho dài tương đương đúng (chênh ≤ 20%), giữ nguyên `answer` và nghĩa đáp án đúng; cập nhật explain cho khớp nội dung mới, không nhắc chữ cái A/B/C/D, ≥300 ký tự, có dấu đầy đủ.
- qz-sql-004: BỎ QUA — explain không nhắc chữ cái chọn (dùng "Query A"/"Query B" là tên truy vấn trong đề, không phải vị trí phương án), đã đạt chuẩn.
- Lỗi pre-existing không liên quan task này (không sửa vì không sở hữu file): quiz-spring.js (lỗi cú pháp backtick dòng 3629), quiz-gaps.js (ký tự "名前" trong qz-frontend-062.explain).
- index-light.js đã tái sinh qua temp-build (build-light-index.js gốc bị crash do quiz-spring.js lỗi cú pháp).
- `node scripts/validate.js js/data/quiz.js` → OK — không có lỗi.
Reviewed-by: kilo (T3317R)
