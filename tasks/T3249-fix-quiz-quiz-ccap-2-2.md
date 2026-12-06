# T3249 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ccap-2.js (phần 2)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ccap-2.js`
After: T3248

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ccap-189: độ dài: đúng 55 ký tự, sai TB 29; explain ngắn 182 ký tự
- qz-ccap-190: độ dài: đúng 42 ký tự, sai TB 17; explain ngắn 194 ký tự
- qz-ccap-191: độ dài: đúng 48 ký tự, sai TB 17
- qz-ccap-192: độ dài: đúng 74 ký tự, sai TB 32
- qz-ccap-194: độ dài: đúng 48 ký tự, sai TB 34
- qz-ccap-195: độ dài: đúng 52 ký tự, sai TB 18
- qz-ccap-196: độ dài: đúng 78 ký tự, sai TB 15
- qz-ccap-198: độ dài: đúng 65 ký tự, sai TB 27
- qz-ccap-199: độ dài: đúng 63 ký tự, sai TB 18
- qz-ccap-200: độ dài: đúng 83 ký tự, sai TB 27
- qz-ccap-202: độ dài: đúng 69 ký tự, sai TB 23
- qz-ccap-203: độ dài: đúng 63 ký tự, sai TB 20
- qz-ccap-205: độ dài: đúng 63 ký tự, sai TB 25
- qz-ccap-206: độ dài: đúng 47 ký tự, sai TB 27
- qz-ccap-209: độ dài: đúng 60 ký tự, sai TB 21
- qz-ccap-210: độ dài: đúng 75 ký tự, sai TB 25
- qz-ccap-213: độ dài: đúng 65 ký tự, sai TB 28
- qz-ccap-214: độ dài: đúng 61 ký tự, sai TB 23
- qz-ccap-215: độ dài: đúng 45 ký tự, sai TB 29
- qz-ccap-216: độ dài: đúng 49 ký tự, sai TB 15
- qz-ccap-218: độ dài: đúng 66 ký tự, sai TB 20
- qz-ccap-219: độ dài: đúng 63 ký tự, sai TB 17
- qz-ccap-220: độ dài: đúng 52 ký tự, sai TB 21
- qz-ccap-223: độ dài: đúng 115 ký tự, sai TB 66
- qz-ccap-224: độ dài: đúng 141 ký tự, sai TB 83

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
`node --check js/data/quiz-ccap-2.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
Đã sửa 25 id (tất cả đều là câu tiếng Anh, topic `claude` → giữ nguyên tiếng Anh, không có câu tiếng Việt không dấu):
qz-ccap-189, 190, 191, 192, 194, 195, 196, 198, 199, 200, 202, 203, 205, 206, 209, 210, 213, 214, 215, 216, 218, 219, 220, 223, 224.

- **độ dài**: viết lại các phương án SAI cho dài tương đương phương án đúng (tỉ lệ correct/wrongAvg sau khi sửa nằm trong ~0.91–1.15, đạt yêu cầu ≤~20%), cụ thể, hợp lý, cùng văn phong, có "bẫy" hiểu nhầm. Giữ nguyên `answer` và nghĩa phương án đúng. Options không trùng nhau.
- **explain ngắn (189, 190)**: viết lại ≥ 300 ký tự (765 / 702 ký tự), nêu vì sao đáp án đúng VÀ vì sao từng phương án sai, nhắc phương án bằng NỘI DUNG (không dùng A/B/C/D).
- Các explain khác được cập nhật cho khớp phương án mới, cũng nhắc bằng nội dung.
- 223, 224: chỉ kéo dài các phương án sai (explain đã dài 1509/1524 ký tự, đã nhắc bằng nội dung, giữ nguyên).
- Không thêm field mới; không có câu `multi` trong danh sách; giữ nguyên `level`.
- Đếm id trước/sau: 220 → 220 (không mất mục).

Kiểm tra:
- `node --check js/data/quiz-ccap-2.js` → OK.
- `node scripts/qtool.js check js/data/quiz-ccap-2.js` → "OK for quiz-ccap-2.js (1 error(s) in OTHER files — not yours, ignore)".
- `node scripts/validate.js`: file của tôi KHÔNG có lỗi. Còn 2 lỗi NGOÀI phạm vi task, do file `js/data/labs-incident.js` của agent khác đang sửa dở (WIP chưa commit, lỗi cú pháp `{{...}}`/postfix) kéo theo `index-light.js` bị coi là cũ vì `build-light-index.js` không chạy được khi labs-incident.js lỗi. Không sửa file người khác (AGENTS.md mục 2–3). Khi agent kia hoàn tất, integrator chạy lại `node scripts/build-light-index.js` rồi `node scripts/validate.js` sẽ OK.
- Không commit, không mở trình duyệt, không kill tiến trình, không npm install.
Reviewed-by: kilo (T3249R)
