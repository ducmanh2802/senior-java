# T3271 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-claude.js (phần 7)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-claude.js`
After: T3270

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-claude-178: độ dài: đúng 216 ký tự, sai TB 33
- qz-claude-179: độ dài: đúng 191 ký tự, sai TB 39
- qz-claude-181: độ dài: đúng 156 ký tự, sai TB 53
- qz-claude-182: độ dài: đúng 125 ký tự, sai TB 43
- qz-claude-184: độ dài: đúng 94 ký tự, sai TB 56
- qz-claude-185: độ dài: đúng 128 ký tự, sai TB 41
- qz-claude-186: độ dài: đúng 157 ký tự, sai TB 41
- qz-claude-188: độ dài: đúng 149 ký tự, sai TB 45
- qz-claude-189: độ dài: đúng 146 ký tự, sai TB 48
- qz-claude-191: độ dài: đúng 164 ký tự, sai TB 36
- qz-claude-194: độ dài: đúng 127 ký tự, sai TB 63
- qz-claude-195: độ dài: đúng 236 ký tự, sai TB 53
- qz-claude-196: độ dài: đúng 174 ký tự, sai TB 65
- qz-claude-197: độ dài: đúng 194 ký tự, sai TB 45
- qz-claude-198: độ dài: đúng 175 ký tự, sai TB 67
- qz-claude-199: độ dài: đúng 196 ký tự, sai TB 31
- qz-claude-200: độ dài: đúng 141 ký tự, sai TB 37
- qz-claude-202: độ dài: đúng 134 ký tự, sai TB 39
- qz-claude-203: độ dài: đúng 131 ký tự, sai TB 43
- qz-claude-204: độ dài: đúng 143 ký tự, sai TB 37
- qz-claude-205: độ dài: đúng 111 ký tự, sai TB 15
- qz-claude-206: độ dài: đúng 55 ký tự, sai TB 22
- qz-claude-207: độ dài: đúng 53 ký tự, sai TB 29
- qz-claude-208: độ dài: đúng 72 ký tự, sai TB 8
- qz-claude-209: độ dài: đúng 138 ký tự, sai TB 20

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
`node --check js/data/quiz-claude.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes

Đã sửa đủ 25 id: qz-claude-178, 179, 181, 182, 184, 185, 186, 188, 189, 191, 194, 195, 196, 197, 198, 199, 200, 202, 203, 204, 205, 206, 207, 208, 209. Không id nào bỏ qua.

Mỗi câu: giữ nguyên `answer` và nghĩa phương án đúng; viết lại các phương án SAI cho dài tương đương (chênh ≤ ~25%, có 209 chỉnh lại lần hai), options không trùng; cập nhật `explain` để nhắc từng phương án SAI bằng nội dung đầy đủ (không còn "A/B/C/D" hay "phương án B"), explain 810–1500 ký tự, có dấu đầy đủ, không backtick/`${`. Không thêm field, không đổi id/xoá mục, không sửa id 210+ (thuộc T3272) và không sửa file khác.

Kiểm tra: `node --check js/data/quiz-claude.js` OK; `node scripts/build-light-index.js` chạy xong; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3271-fix-quiz-quiz-claude-7.md` → `check-owned: OK`. Không commit.
