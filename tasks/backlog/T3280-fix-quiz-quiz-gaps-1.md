# T3280 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-gaps.js (phần 1)

Status: TODO
Agent: kilo
Owns: `js/data/quiz-gaps.js`
After: T3155

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-sql-009: độ dài: đúng 127 ký tự, sai TB 82
- qz-sql-011: độ dài: đúng 169 ký tự, sai TB 68
- qz-sql-012: độ dài: đúng 219 ký tự, sai TB 64
- qz-sql-013: độ dài: đúng 113 ký tự, sai TB 44
- qz-sql-014: độ dài: đúng 121 ký tự, sai TB 60
- qz-sql-015: độ dài: đúng 81 ký tự, sai TB 56
- qz-sql-019: độ dài: đúng 158 ký tự, sai TB 64
- qz-testing-009: độ dài: đúng 114 ký tự, sai TB 59
- qz-testing-010: độ dài: đúng 227 ký tự, sai TB 63
- qz-testing-012: độ dài: đúng 117 ký tự, sai TB 56
- qz-testing-015: độ dài: đúng 191 ký tự, sai TB 47
- qz-testing-016: độ dài: đúng 89 ký tự, sai TB 54
- qz-testing-019: độ dài: đúng 138 ký tự, sai TB 60
- qz-ai-009: độ dài: đúng 218 ký tự, sai TB 65
- qz-ai-010: độ dài: đúng 223 ký tự, sai TB 56
- qz-ai-011: độ dài: đúng 139 ký tự, sai TB 45
- qz-ai-012: độ dài: đúng 110 ký tự, sai TB 49
- qz-ai-013: độ dài: đúng 150 ký tự, sai TB 44
- qz-ai-016: độ dài: đúng 205 ký tự, sai TB 55
- qz-ai-017: độ dài: đúng 142 ký tự, sai TB 68
- qz-ai-019: độ dài: đúng 200 ký tự, sai TB 54
- qz-ai-020: độ dài: đúng 157 ký tự, sai TB 84
- qz-kotlin-010: độ dài: đúng 214 ký tự, sai TB 69
- qz-kotlin-012: độ dài: đúng 136 ký tự, sai TB 54
- qz-kotlin-013: độ dài: đúng 113 ký tự, sai TB 40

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
