# T3315 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz.js (phần 1)

Status: TODO
Agent: kilo
Owns: `js/data/quiz.js`
After: T3159

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-devops-001: độ dài: đúng 116 ký tự, sai TB 82
- qz-kotlin-001: độ dài: đúng 124 ký tự, sai TB 76
- qz-kotlin-002: độ dài: đúng 150 ký tự, sai TB 75
- qz-collections-001: độ dài: đúng 86 ký tự, sai TB 36; explain ngắn 173 ký tự
- qz-collections-003: độ dài: đúng 119 ký tự, sai TB 74
- qz-collections-006: độ dài: đúng 130 ký tự, sai TB 79
- qz-core-004: độ dài: đúng 130 ký tự, sai TB 82
- qz-modern-001: độ dài: đúng 106 ký tự, sai TB 74
- qz-modern-004: độ dài: đúng 151 ký tự, sai TB 80
- qz-modern-005: độ dài: đúng 130 ký tự, sai TB 83
- qz-modern-006: độ dài: đúng 124 ký tự, sai TB 75
- qz-concurrency-003: độ dài: đúng 164 ký tự, sai TB 78
- qz-concurrency-004: độ dài: đúng 139 ký tự, sai TB 88
- qz-concurrency-005: độ dài: đúng 145 ký tự, sai TB 85
- qz-jvm-001: độ dài: đúng 100 ký tự, sai TB 55
- qz-jvm-002: độ dài: đúng 155 ký tự, sai TB 80
- qz-jvm-003: độ dài: đúng 102 ký tự, sai TB 71
- qz-jvm-004: độ dài: đúng 138 ký tự, sai TB 80
- qz-jvm-005: độ dài: đúng 138 ký tự, sai TB 87
- qz-jvm-006: độ dài: đúng 130 ký tự, sai TB 78
- qz-spring-001: độ dài: đúng 108 ký tự, sai TB 72
- qz-spring-002: độ dài: đúng 148 ký tự, sai TB 86
- qz-spring-003: độ dài: đúng 129 ký tự, sai TB 62
- qz-spring-004: độ dài: đúng 124 ký tự, sai TB 80
- qz-spring-005: độ dài: đúng 117 ký tự, sai TB 59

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
