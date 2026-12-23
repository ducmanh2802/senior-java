# T3224 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-autotest.js (phần 2)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-autotest.js`
After: T3223

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-autotest-036: độ dài: đúng 98 ký tự, sai TB 25
- qz-autotest-038: độ dài: đúng 66 ký tự, sai TB 40
- qz-autotest-040: độ dài: đúng 133 ký tự, sai TB 52
- qz-autotest-041: độ dài: đúng 54 ký tự, sai TB 24
- qz-autotest-042: explain ngắn 141 ký tự
- qz-autotest-043: explain ngắn 119 ký tự
- qz-autotest-044: độ dài: đúng 110 ký tự, sai TB 36; explain ngắn 158 ký tự
- qz-autotest-045: explain ngắn 125 ký tự
- qz-autotest-046: độ dài: đúng 94 ký tự, sai TB 27; explain ngắn 170 ký tự
- qz-autotest-047: explain ngắn 138 ký tự
- qz-autotest-048: độ dài: đúng 105 ký tự, sai TB 36; explain ngắn 112 ký tự
- qz-autotest-049: độ dài: đúng 86 ký tự, sai TB 29; explain ngắn 131 ký tự
- qz-autotest-050: độ dài: đúng 71 ký tự, sai TB 24; explain ngắn 128 ký tự
- qz-autotest-051: độ dài: đúng 119 ký tự, sai TB 68
- qz-autotest-052: độ dài: đúng 104 ký tự, sai TB 66
- qz-autotest-053: độ dài: đúng 107 ký tự, sai TB 56
- qz-autotest-057: độ dài: đúng 107 ký tự, sai TB 54
- qz-autotest-058: độ dài: đúng 156 ký tự, sai TB 49
- qz-autotest-059: độ dài: đúng 158 ký tự, sai TB 59
- qz-autotest-063: độ dài: đúng 99 ký tự, sai TB 70
- qz-autotest-064: độ dài: đúng 86 ký tự, sai TB 61
- qz-autotest-067: explain nhắc chữ cái
- qz-autotest-069: độ dài: đúng 91 ký tự, sai TB 54
- qz-autotest-070: độ dài: đúng 106 ký tự, sai TB 57
- qz-autotest-071: độ dài: đúng 115 ký tự, sai TB 62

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
`node --check js/data/quiz-autotest.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes

Đã sửa đủ 25 id trong danh sách (chỉ `options`/`explain`, không đổi id/answer/level/multi, không thêm field):
- Độ dài options: 036, 038, 040, 041, 044, 046, 048, 049, 050, 051, 052, 053, 057, 058, 059, 063, 064, 069, 070, 071.
- Explain ngắn (viết lại ≥300 ký tự, nêu đúng + từng phương án sai bằng nội dung): 042, 043, 044, 045, 046, 047, 048, 049, 050.
- Explain nhắc chữ cái: 067 — viết lại dùng "test 1/test 2", bỏ A/B trong explain.
- 043/045/047: task chỉ nêu explain ngắn nên options giữ nguyên (đúng [0,1], vẫn "(Chọn 2)"). 067: task chỉ nêu explain chữ cái nên options giữ nguyên.

Kiểm tra:
- `node --check js/data/quiz-autotest.js` → OK.
- `node scripts/qtool.js check js/data/quiz-autotest.js` → OK (3 lỗi ở file khác, không phải của tôi).
- `node scripts/check-owned.js tasks/T3224-fix-quiz-quiz-autotest-2.md` → `check-owned: OK`.
- So HEAD vs working tree: 100 id, đúng 25 id thay đổi, chỉ `options`/`explain`, không id/field khác, không backtick/`${`.
- `node scripts/build-light-index.js` → đã ghi `js/data/index-light.js`.
- `node scripts/validate.js`: file của tôi không lỗi; validate toàn repo còn 3 lỗi trong `js/data/lessons-spring.js` (không thuộc sở hữu, có thay đổi uncommitted của agent khác): flow label 41 ký tự ở lesson-spring-043, thiếu explain ở lesson-spring-044, ký tự "배경" ở lesson-spring-044. `bash scripts/verify-staged.sh HEAD` → OK (content-only). Không commit.

Đề xuất cho owner `js/data/lessons-spring.js` (để validate toàn repo thành OK): rút nhãn flow dòng 9 của lesson-spring-043 từ 41 xuống ≤40 ký tự (ví dụ "BPP sau: postProcessAfter"); bổ sung `explain` cho `exercises[0]` của lesson-spring-044; thay "배경" bằng tiếng Việt (ví dụ "phần nền").
Reviewed-by: kilo (T3224R)
