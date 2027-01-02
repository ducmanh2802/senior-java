# T3251 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ccap-2.js (phần 4)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ccap-2.js`
After: T3250

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ccap-262: độ dài: đúng 89 ký tự, sai TB 41
- qz-ccap-263: độ dài: đúng 104 ký tự, sai TB 48
- qz-ccap-264: độ dài: đúng 95 ký tự, sai TB 28
- qz-ccap-265: độ dài: đúng 103 ký tự, sai TB 45
- qz-ccap-267: độ dài: đúng 74 ký tự, sai TB 39
- qz-ccap-269: độ dài: đúng 77 ký tự, sai TB 49
- qz-ccap-271: độ dài: đúng 99 ký tự, sai TB 33
- qz-ccap-272: độ dài: đúng 81 ký tự, sai TB 34
- qz-ccap-274: độ dài: đúng 73 ký tự, sai TB 31
- qz-ccap-275: độ dài: đúng 43 ký tự, sai TB 18
- qz-ccap-277: độ dài: đúng 80 ký tự, sai TB 49
- qz-ccap-278: độ dài: đúng 96 ký tự, sai TB 35
- qz-ccap-280: độ dài: đúng 69 ký tự, sai TB 28
- qz-ccap-281: độ dài: đúng 160 ký tự, sai TB 74
- qz-ccap-283: độ dài: đúng 83 ký tự, sai TB 47
- qz-ccap-284: độ dài: đúng 134 ký tự, sai TB 51
- qz-ccap-286: độ dài: đúng 134 ký tự, sai TB 44
- qz-ccap-287: độ dài: đúng 97 ký tự, sai TB 49
- qz-ccap-289: độ dài: đúng 136 ký tự, sai TB 53
- qz-ccap-290: độ dài: đúng 109 ký tự, sai TB 41
- qz-ccap-292: độ dài: đúng 104 ký tự, sai TB 44
- qz-ccap-293: độ dài: đúng 123 ký tự, sai TB 45
- qz-ccap-295: độ dài: đúng 136 ký tự, sai TB 34
- qz-ccap-296: độ dài: đúng 160 ký tự, sai TB 57
- qz-ccap-298: độ dài: đúng 177 ký tự, sai TB 52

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

- Đã sửa đủ 25 id liệt kê bằng cách viết lại các phương án SAI cho dài tương đương phương án đúng (chênh ≤ ~20%), giữ nguyên `answer` và nghĩa phương án đúng; các phương án sai vẫn giữ từ khoá mà `explain` dẫn chiếu nên explain vẫn khớp (không có nhắc A/B/C/D, explain vẫn ≥ 300 ký tự, không `{{` lồng nhau, tiếng Anh đúng ngôn ngữ câu).
  - Danh sách id đã sửa: 262, 263, 264, 265, 267, 269, 271, 272, 274, 275, 277, 278, 280, 281, 283, 284, 286, 287, 289, 290, 292, 293, 295, 296, 298.
- Kiểm tra: `git diff HEAD -- js/data/quiz-ccap-2.js` chỉ đổi field `options` của đúng 25 id trên (không đổi id/q/answer/explain của mục khác); đếm id trước/sau 220/220.
- `node --check js/data/quiz-ccap-2.js` → sạch; `node scripts/build-light-index.js` → đã ghi `js/data/index-light.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3251-fix-quiz-quiz-ccap-2-4.md` → `check-owned: OK (js/data/quiz-ccap-2.js)`.
- Không git commit/push, không tạo branch. Không đổi file ngoài phạm vi task (chỉ `js/data/quiz-ccap-2.js` + file index-light do build sinh ra).
