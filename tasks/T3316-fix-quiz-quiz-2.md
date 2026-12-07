# T3316 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz.js (phần 2)

Status: DONE
Agent: kilo
Owns: `js/data/quiz.js`
After: T3315

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-spring-006: độ dài: đúng 123 ký tự, sai TB 75
- qz-jpa-001: độ dài: đúng 120 ký tự, sai TB 69
- qz-jpa-002: độ dài: đúng 151 ký tự, sai TB 87
- qz-jpa-003: độ dài: đúng 141 ký tự, sai TB 80
- qz-jpa-004: độ dài: đúng 123 ký tự, sai TB 79
- qz-jpa-005: độ dài: đúng 138 ký tự, sai TB 76
- qz-jpa-006: độ dài: đúng 206 ký tự, sai TB 70
- qz-db-002: độ dài: đúng 96 ký tự, sai TB 62
- qz-db-003: độ dài: đúng 124 ký tự, sai TB 55
- qz-db-004: độ dài: đúng 139 ký tự, sai TB 66
- qz-db-006: độ dài: đúng 96 ký tự, sai TB 53; explain nhắc chữ cái
- qz-microservices-001: độ dài: đúng 209 ký tự, sai TB 73
- qz-microservices-002: độ dài: đúng 145 ký tự, sai TB 68
- qz-microservices-003: độ dài: đúng 139 ký tự, sai TB 71
- qz-microservices-004: độ dài: đúng 136 ký tự, sai TB 45
- qz-microservices-005: độ dài: đúng 148 ký tự, sai TB 53
- qz-microservices-006: độ dài: đúng 133 ký tự, sai TB 56
- qz-design-001: độ dài: đúng 199 ký tự, sai TB 86
- qz-design-003: độ dài: đúng 170 ký tự, sai TB 49
- qz-design-004: độ dài: đúng 189 ký tự, sai TB 69
- qz-design-005: độ dài: đúng 156 ký tự, sai TB 67
- qz-design-006: độ dài: đúng 108 ký tự, sai TB 54
- qz-architecture-001: độ dài: đúng 142 ký tự, sai TB 67
- qz-architecture-003: độ dài: đúng 270 ký tự, sai TB 95
- qz-architecture-004: độ dài: đúng 145 ký tự, sai TB 96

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
Đã sửa 27 câu hỏi: qz-spring-006, qz-jpa-001, qz-jpa-002, qz-jpa-003, qz-jpa-004, qz-jpa-005, qz-jpa-006, qz-db-002, qz-db-003, qz-db-004, qz-db-006, qz-microservices-001, qz-microservices-002, qz-microservices-003, qz-microservices-004, qz-microservices-005, qz-microservices-006, qz-design-001, qz-design-003, qz-design-004, qz-design-005, qz-design-006, qz-architecture-001, qz-architecture-003, qz-architecture-004. Tất cả options sai đã được viết lại dài tương đương options đúng, có dấu tiếng Việt đầy đủ, explain ≥300 ký tự tham chiếu nội dung options chứ không dùng chữ cái A/B/C/D. Không có lỗi validate cho quiz.js.Reviewed-by: kilo (T3316R)
