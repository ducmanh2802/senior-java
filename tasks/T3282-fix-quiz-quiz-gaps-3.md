# T3282 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-gaps.js (phần 3)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-gaps.js`
After: T3281

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-banking-026: độ dài: đúng 128 ký tự, sai TB 73
- qz-banking-027: độ dài: đúng 156 ký tự, sai TB 58
- qz-api-041: độ dài: đúng 76 ký tự, sai TB 50
- qz-api-043: độ dài: đúng 155 ký tự, sai TB 39
- qz-api-045: độ dài: đúng 28 ký tự, sai TB 20
- qz-devops-124: độ dài: đúng 91 ký tự, sai TB 39
- qz-devops-127: độ dài: đúng 79 ký tự, sai TB 27
- qz-devops-130: độ dài: đúng 61 ký tự, sai TB 20
- qz-frontend-033: độ dài: đúng 28 ký tự, sai TB 16
- qz-frontend-034: độ dài: đúng 141 ký tự, sai TB 72
- qz-frontend-036: độ dài: đúng 127 ký tự, sai TB 44
- qz-frontend-038: độ dài: đúng 143 ký tự, sai TB 59
- qz-frontend-039: độ dài: đúng 137 ký tự, sai TB 38
- qz-frontend-040: độ dài: đúng 108 ký tự, sai TB 64
- qz-frontend-041: độ dài: đúng 91 ký tự, sai TB 36
- qz-frontend-042: độ dài: đúng 132 ký tự, sai TB 36
- qz-frontend-043: độ dài: đúng 86 ký tự, sai TB 56
- qz-frontend-044: độ dài: đúng 118 ký tự, sai TB 59
- qz-frontend-046: {{…}} lồng nhau
- qz-frontend-050: độ dài: đúng 132 ký tự, sai TB 71
- qz-frontend-051: độ dài: đúng 143 ký tự, sai TB 54
- qz-frontend-053: độ dài: đúng 92 ký tự, sai TB 57
- qz-frontend-055: độ dài: đúng 102 ký tự, sai TB 57
- qz-frontend-057: độ dài: đúng 73 ký tự, sai TB 51
- qz-frontend-059: độ dài: đúng 106 ký tự, sai TB 62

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
`node --check js/data/quiz-gaps.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
Đã sửa đủ 25 id: qz-banking-026, qz-banking-027, qz-api-041, qz-api-043, qz-api-045, qz-devops-124, qz-devops-127, qz-devops-130, qz-frontend-033, qz-frontend-034, qz-frontend-036, qz-frontend-038, qz-frontend-039, qz-frontend-040, qz-frontend-041, qz-frontend-042, qz-frontend-043, qz-frontend-044, qz-frontend-046, qz-frontend-050, qz-frontend-051, qz-frontend-053, qz-frontend-055, qz-frontend-057, qz-frontend-059. Các câu độ dài: viết lại phương án sai cân đối trong ±20% so với phương án đúng (giữ nguyên answer và nghĩa phương án đúng), cập nhật explain/bullet tương ứng. qz-frontend-046: bỏ {{ }} lồng ngoặc ở hai phương án. Đã chạy node --check, build-light-index, validate.js → OK và check-owned → OK.
