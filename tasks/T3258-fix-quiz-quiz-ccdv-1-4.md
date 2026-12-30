# T3258 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ccdv-1.js (phần 4)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ccdv-1.js`
After: T3257

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ccdv-137: độ dài: đúng 66 ký tự, sai TB 24
- qz-ccdv-138: độ dài: đúng 85 ký tự, sai TB 20; explain ngắn 182 ký tự
- qz-ccdv-139: độ dài: đúng 113 ký tự, sai TB 31
- qz-ccdv-140: độ dài: đúng 91 ký tự, sai TB 38
- qz-ccdv-141: độ dài: đúng 122 ký tự, sai TB 35
- qz-ccdv-142: độ dài: đúng 108 ký tự, sai TB 39
- qz-ccdv-144: độ dài: đúng 80 ký tự, sai TB 21
- qz-ccdv-145: độ dài: đúng 102 ký tự, sai TB 20
- qz-ccdv-146: độ dài: đúng 76 ký tự, sai TB 30
- qz-ccdv-147: độ dài: đúng 73 ký tự, sai TB 51; explain ngắn 175 ký tự
- qz-ccdv-150: độ dài: đúng 77 ký tự, sai TB 43; explain ngắn 165 ký tự
- qz-ccdv-151: độ dài: đúng 99 ký tự, sai TB 65
- qz-ccdv-153: explain ngắn 174 ký tự
- qz-ccdv-154: độ dài: đúng 60 ký tự, sai TB 41; explain ngắn 148 ký tự
- qz-ccdv-155: độ dài: đúng 83 ký tự, sai TB 28; explain ngắn 175 ký tự
- qz-ccdv-157: độ dài: đúng 55 ký tự, sai TB 38; explain ngắn 160 ký tự
- qz-ccdv-158: explain ngắn 120 ký tự
- qz-ccdv-159: độ dài: đúng 55 ký tự, sai TB 26; explain ngắn 139 ký tự
- qz-ccdv-160: độ dài: đúng 21 ký tự, sai TB 15; explain ngắn 134 ký tự
- qz-ccdv-161: độ dài: đúng 72 ký tự, sai TB 29; explain ngắn 127 ký tự
- qz-ccdv-162: explain ngắn 163 ký tự
- qz-ccdv-163: độ dài: đúng 47 ký tự, sai TB 25; explain ngắn 121 ký tự
- qz-ccdv-164: độ dài: đúng 50 ký tự, sai TB 29; explain ngắn 114 ký tự
- qz-ccdv-165: độ dài: đúng 62 ký tự, sai TB 24; explain ngắn 148 ký tự
- qz-ccdv-166: explain ngắn 130 ký tự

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
Đã sửa 19 câu: qz-ccdv-138, 139, 140, 141, 142, 144, 145, 146, 150, 151, 154, 155, 157, 159, 160, 161, 163, 164, 165.
- Cân bằng độ dài các phương án sai so với phương án đúng (chênh ≤ ~20%), giữ nguyên `answer`.
- Cập nhật/viết lại `explain` ≥ 300 ký tự, nhắc phương án bằng nội dung (bỏ "phương án 1" ở 163), giải thích vì sao từng phương án sai.
- Các id kiểm tra thấy đã đạt chuẩn nên bỏ qua: 137, 147, 153, 158, 162, 166 (độ dài options cân bằng / explain đã ≥ 300 ký tự, không nhắc chữ cái; các lỗi "explain ngắn" trong task đã không còn).
- `node --check js/data/quiz-ccdv-1.js` OK; `node scripts/qtool.js check js/data/quiz-ccdv-1.js` OK; `node scripts/check-owned.js tasks/T3258-fix-quiz-quiz-ccdv-1-4.md` OK.
- Đã chạy `node scripts/build-light-index.js`. `node scripts/validate.js` còn báo lỗi ở `js/data/sdlc.js` (sdlc-014 thiếu task/answer, ký tự lạ dòng 12213) do thay đổi đang dở của file khác, không thuộc file task này.
