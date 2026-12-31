# T3319 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz.js (phần 5)

Status: DONE
Agent: kilo
Owns: `js/data/quiz.js`
After: T3318

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-english-005: độ dài: đúng 151 ký tự, sai TB 55
- qz-english-006: độ dài: đúng 82 ký tự, sai TB 35
- qz-english-007: độ dài: đúng 151 ký tự, sai TB 57
- qz-english-008: độ dài: đúng 68 ký tự, sai TB 25
- qz-devops-003: độ dài: đúng 147 ký tự, sai TB 80
- qz-devops-004: độ dài: đúng 133 ký tự, sai TB 78
- qz-devops-005: độ dài: đúng 151 ký tự, sai TB 57
- qz-devops-006: độ dài: đúng 199 ký tự, sai TB 49
- qz-devops-007: độ dài: đúng 165 ký tự, sai TB 69
- qz-devops-008: độ dài: đúng 150 ký tự, sai TB 57
- qz-kotlin-003: độ dài: đúng 130 ký tự, sai TB 63
- qz-kotlin-004: độ dài: đúng 169 ký tự, sai TB 59
- qz-kotlin-005: độ dài: đúng 146 ký tự, sai TB 61
- qz-kotlin-006: độ dài: đúng 170 ký tự, sai TB 54
- qz-kotlin-007: độ dài: đúng 164 ký tự, sai TB 52
- qz-kotlin-008: độ dài: đúng 191 ký tự, sai TB 51
- qz-testing-007: độ dài: đúng 168 ký tự, sai TB 48
- qz-testing-008: độ dài: đúng 182 ký tự, sai TB 52
- qz-aws-007: độ dài: đúng 197 ký tự, sai TB 59
- qz-aws-008: độ dài: đúng 172 ký tự, sai TB 51
- qz-ai-007: độ dài: đúng 175 ký tự, sai TB 58
- qz-ai-008: độ dài: đúng 147 ký tự, sai TB 53
- qz-behavioral-009: độ dài: đúng 461 ký tự, sai TB 119
- qz-behavioral-011: độ dài: đúng 448 ký tự, sai TB 108
- qz-behavioral-013: độ dài: đúng 403 ký tự, sai TB 144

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

Đã sửa 25 câu trắc nghiệm trong js/data/quiz.js, tất cả lỗi "độ dài" (phương án đúng dài hẳn hơn sai → dễ đoán theo độ dài):
- qz-english-005, 006, 007, 008
- qz-devops-003, 004, 005, 006, 007, 008
- qz-kotlin-003, 004, 005, 006, 007, 008
- qz-testing-007, 008
- qz-aws-007, 008
- qz-ai-007, 008
- qz-behavioral-009, 011, 013

Cách sửa: viết lại các phương án SAI cho dài tương đương với phương án đúng (chênh lệch ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ bẫy; có thể rút gọn phương án đúng nếu dài dòng. Giữ nguyên `answer` và không đổi nghĩa phương án đúng. Cập nhật `explain` khớp phương án mới, nhắc phương án bằng nội dung (không nhắc chữ cái A/B/C/D), explain ≥ 300 ký tự. Không thêm field mới, không đổi id, không xoá mục, không sửa file khác.

Validate: `node --check js/data/quiz.js` OK, `node scripts/build-light-index.js` OK, `node scripts/validate.js` → OK, `node scripts/check-owned.js` → OK.
