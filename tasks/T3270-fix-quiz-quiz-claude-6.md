# T3270 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-claude.js (phần 6)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-claude.js`
After: T3269

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-claude-146: độ dài: đúng 136 ký tự, sai TB 49
- qz-claude-147: độ dài: đúng 116 ký tự, sai TB 46
- qz-claude-149: độ dài: đúng 152 ký tự, sai TB 50
- qz-claude-150: độ dài: đúng 174 ký tự, sai TB 61
- qz-claude-151: độ dài: đúng 154 ký tự, sai TB 40
- qz-claude-152: độ dài: đúng 140 ký tự, sai TB 31
- qz-claude-154: độ dài: đúng 112 ký tự, sai TB 57
- qz-claude-155: độ dài: đúng 191 ký tự, sai TB 45
- qz-claude-156: độ dài: đúng 163 ký tự, sai TB 40
- qz-claude-157: độ dài: đúng 154 ký tự, sai TB 39
- qz-claude-158: độ dài: đúng 157 ký tự, sai TB 41
- qz-claude-159: độ dài: đúng 171 ký tự, sai TB 45
- qz-claude-160: độ dài: đúng 159 ký tự, sai TB 48
- qz-claude-161: độ dài: đúng 158 ký tự, sai TB 50
- qz-claude-162: độ dài: đúng 179 ký tự, sai TB 36
- qz-claude-163: độ dài: đúng 129 ký tự, sai TB 37
- qz-claude-166: độ dài: đúng 214 ký tự, sai TB 55
- qz-claude-168: độ dài: đúng 155 ký tự, sai TB 61
- qz-claude-169: độ dài: đúng 162 ký tự, sai TB 37
- qz-claude-170: độ dài: đúng 115 ký tự, sai TB 28
- qz-claude-171: độ dài: đúng 142 ký tự, sai TB 39
- qz-claude-172: độ dài: đúng 242 ký tự, sai TB 37
- qz-claude-173: độ dài: đúng 124 ký tự, sai TB 35
- qz-claude-176: độ dài: đúng 182 ký tự, sai TB 41
- qz-claude-177: độ dài: đúng 148 ký tự, sai TB 33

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
Đã sửa đủ 25/25 id, không bỏ sót, không id nào bị bỏ qua. Mỗi id đều lỗi độ dài (đáp án dài hơn hẳn các phương án sai), nên đã viết lại các phương án SAI dài tương đương đáp án (mọi option trong khoảng 0.8–1.2× độ dài đáp án, trung bình sai ≈ đúng), giữ nguyên đáp án và `answer`, không đổi thứ tự option, không option trùng. Cập nhật các dòng bullet trong `explain` khớp nội dung option mới (bằng nội dung, không nhắc A/B/C/D). Không thêm field, không đổi level, không thêm id.

Id đã sửa: qz-claude-146, 147, 149, 150, 151, 152, 154, 155, 156, 157, 158, 159, 160, 161, 162, 163, 166, 168, 169, 170, 171, 172, 173, 176, 177.

Kiểm tra: `node --check js/data/quiz-claude.js` OK; `node scripts/build-light-index.js` chạy xong; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3270-fix-quiz-quiz-claude-6.md` → `check-owned: OK`. Chỉ sửa `js/data/quiz-claude.js` và file task này; không git commit/push.
