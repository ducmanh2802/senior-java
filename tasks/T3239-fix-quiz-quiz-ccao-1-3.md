# T3239 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ccao-1.js (phần 3)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ccao-1.js`
After: T3238

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ccao-092: độ dài: đúng 146 ký tự, sai TB 56
- qz-ccao-093: độ dài: đúng 113 ký tự, sai TB 59
- qz-ccao-094: độ dài: đúng 105 ký tự, sai TB 64
- qz-ccao-095: độ dài: đúng 142 ký tự, sai TB 59
- qz-ccao-096: độ dài: đúng 138 ký tự, sai TB 53
- qz-ccao-098: độ dài: đúng 135 ký tự, sai TB 64
- qz-ccao-099: độ dài: đúng 122 ký tự, sai TB 52
- qz-ccao-100: độ dài: đúng 124 ký tự, sai TB 39
- qz-ccao-101: độ dài: đúng 113 ký tự, sai TB 65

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
`node --check js/data/quiz-ccao-1.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes

Đã kiểm tra cả 9 id (giữ nguyên `answer`, không thêm/xoá field, không sửa mục khác):
- Sửa thêm trong lần này:
  - qz-ccao-092: độ dài (đúng 146 ký tự, sai TB 56) — viết lại 3 phương án sai tiếng Anh dài 121–128 ký tự, cùng văn phong, cập nhật `explain` theo nội dung mới.
  - qz-ccao-094: 3 phương án sai bị viết tiếng Việt trong câu tiếng Anh — viết lại tiếng Anh dài 110–115 ký tự (đáp án đúng 105), cập nhật `explain` theo nội dung mới.
- Đã đạt chuẩn từ lần chạy trước trong HEAD (bỏ qua, không sửa thêm): qz-ccao-093, 095, 096, 098, 099, 100, 101 — tỉ lệ độ dài đúng/TB sai 0,92–1,09, mọi phương án sai nằm trong khoảng 0,81–1,18 lần đáp án đúng, `explain` ≥ 300 ký tự, không nhắc chữ cái A/B/C/D.
- Kiểm chứng: `node --check js/data/quiz-ccao-1.js` OK; `node scripts/build-light-index.js` OK; `node scripts/check-owned.js tasks/T3239-fix-quiz-quiz-ccao-1-3.md` → OK. `node scripts/validate.js` không còn lỗi nào thuộc `quiz-ccao-1.js`; các lỗi validate còn lại nằm ở `js/data/sdlc.js` (file của người khác, không thuộc quyền sửa của task này).
