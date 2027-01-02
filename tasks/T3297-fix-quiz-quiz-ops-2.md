# T3297 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ops.js (phần 2)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ops.js`
After: T3296

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-aws-017: độ dài: đúng 108 ký tự, sai TB 45
- qz-aws-018: độ dài: đúng 157 ký tự, sai TB 58
- qz-aws-020: độ dài: đúng 154 ký tự, sai TB 55
- qz-aws-021: độ dài: đúng 99 ký tự, sai TB 58
- qz-security-009: độ dài: đúng 189 ký tự, sai TB 42
- qz-security-010: độ dài: đúng 163 ký tự, sai TB 55
- qz-security-012: độ dài: đúng 203 ký tự, sai TB 38
- qz-security-014: độ dài: đúng 169 ký tự, sai TB 55
- qz-security-015: độ dài: đúng 196 ký tự, sai TB 48
- qz-security-016: độ dài: đúng 215 ký tự, sai TB 67
- qz-security-017: độ dài: đúng 194 ký tự, sai TB 60
- qz-security-019: độ dài: đúng 189 ký tự, sai TB 52
- qz-security-020: độ dài: đúng 194 ký tự, sai TB 41
- qz-security-021: độ dài: đúng 124 ký tự, sai TB 62
- qz-primer-001: độ dài: đúng 186 ký tự, sai TB 47
- qz-primer-002: độ dài: đúng 149 ký tự, sai TB 56
- qz-primer-003: độ dài: đúng 125 ký tự, sai TB 42
- qz-primer-004: độ dài: đúng 168 ký tự, sai TB 43
- qz-primer-006: độ dài: đúng 150 ký tự, sai TB 36
- qz-primer-007: độ dài: đúng 183 ký tự, sai TB 40
- qz-primer-008: độ dài: đúng 167 ký tự, sai TB 60
- qz-primer-010: độ dài: đúng 227 ký tự, sai TB 64
- qz-devops-035: độ dài: đúng 90 ký tự, sai TB 50
- qz-devops-037: độ dài: đúng 86 ký tự, sai TB 28
- qz-devops-038: độ dài: đúng 81 ký tự, sai TB 33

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
`node --check js/data/quiz-ops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
Đã sửa đủ 25 id (không bỏ qua id nào): cân bằng độ dài các phương án sai theo phương án đúng (chênh ≤ ~20%), giữ nguyên đáp án đúng và `answer`; cập nhật `explain` theo nội dung phương án mới và mở rộng explain các câu devops cho đủ ý. Danh sách: qz-aws-017, qz-aws-018, qz-aws-020, qz-aws-021, qz-security-009, qz-security-010, qz-security-012, qz-security-014, qz-security-015, qz-security-016, qz-security-017, qz-security-019, qz-security-020, qz-security-021, qz-primer-001, qz-primer-002, qz-primer-003, qz-primer-004, qz-primer-006, qz-primer-007, qz-primer-008, qz-primer-010, qz-devops-035, qz-devops-037, qz-devops-038. Đã chạy build-light-index; node --check và validate.js OK.
