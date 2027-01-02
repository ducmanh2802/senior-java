# T3261 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ccdv-1.js (phần 7)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ccdv-1.js`
After: T3260

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ccdv-240: độ dài: đúng 158 ký tự, sai TB 49
- qz-ccdv-241: độ dài: đúng 153 ký tự, sai TB 47
- qz-ccdv-227: độ dài: đúng 173 ký tự, sai TB 63
- qz-ccdv-229: độ dài: đúng 154 ký tự, sai TB 63
- qz-ccdv-230: độ dài: đúng 178 ký tự, sai TB 62
- qz-ccdv-232: độ dài: đúng 136 ký tự, sai TB 49
- qz-ccdv-242: độ dài: đúng 121 ký tự, sai TB 53
- qz-ccdv-244: độ dài: đúng 160 ký tự, sai TB 44
- qz-ccdv-246: độ dài: đúng 177 ký tự, sai TB 60
- qz-ccdv-248: độ dài: đúng 149 ký tự, sai TB 54
- qz-ccdv-250: độ dài: đúng 129 ký tự, sai TB 65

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
`node --check js/data/quiz-ccdv-1.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
- 11 id được xử lý: qz-ccdv-240, qz-ccdv-241, qz-ccdv-227, qz-ccdv-229, qz-ccdv-230, qz-ccdv-232, qz-ccdv-242, qz-ccdv-244, qz-ccdv-246, qz-ccdv-248, qz-ccdv-250. Đếm id: 250 mục trước và sau, không mất mục nào; không đổi id/answer/level/topic, không thêm field, options không trùng.
- 10 id (240, 241, 227, 229, 230, 232, 242, 246, 248, 250) đã đạt chuẩn trong commit 7816ccee (lần chạy T3261 trước): các phương án SAI đã viết lại dài tương đương, explain nhắc bằng nội dung không chữ cái A–D, ≥ 300 ký tự, không lồng `{{`, không backtick/`${`. Chỉ kiểm tra lại, không sửa nội dung.
- qz-ccdv-244: phương án 3 còn 132 ký tự (lệch 20,6% so với đáp án 160). Đã nâng lên 153 ký tự ("after the file is already committed") và cập nhật đúng dòng explain tương ứng; lệch mới 1.15 (160 so với TB 139,7). `answer` vẫn 1, nghĩa không đổi.
- Kiểm tra định lượng từng id: ratio đáp án/trung bình phương án sai ≤ 1.19 (lớn nhất: qz-ccdv-241 = 1.19; 244 sau khi sửa = 1.15), explain 789–1098 ký tự, 0 lỗi chữ cái A–D trong explain, 0 lỗi markup. Đáp án đúng và `explain` khớp nội dung phương án (đã đọc lại toàn bộ 11 câu).
- Kết quả: `node --check js/data/quiz-ccdv-1.js` OK; `node scripts/build-light-index.js` OK (index-light.js đã tái sinh); `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3261-fix-quiz-quiz-ccdv-1-7.md` → `check-owned: OK`.
- Không commit/branch/tạo nhánh; chỉ sửa `js/data/quiz-ccdv-1.js` (id 244) và file task này. Các thay đổi chưa commit khác trong worktree (ids 097–238 của T3260, file khác) không do task này tạo ra và không bị revert.
