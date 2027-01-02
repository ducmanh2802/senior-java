# T3304 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ops.js (phần 9)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ops.js`
After: T3303

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ai-070: độ dài: đúng 120 ký tự, sai TB 23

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
`node --check js/data/quiz-ops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes

qz-ai-070: KHÔNG cần sửa — id này đã được sửa từ trước (commit 58c7e415, đã review bởi T3304R) và đang đạt chuẩn; báo nhầm/đã có người sửa, không thay đổi `js/data/quiz-ops.js`.

Kiểm tra lại tại working tree (khớp HEAD):
- 4 options, không trùng; `answer` = 2 (Flat/brute-force) giữ nguyên, vẫn đúng với 5.000 vector 384 chiều.
- Độ dài: 141 / 118 / 120 / 109; option sai TB 122.7, lệch max so với option đúng 17.5% (≤ ~20%); option ĐÚNG không phải option dài nhất (141 > 120) → không còn đoán được theo độ dài.
- explain: 1113 ký tự (≥ 300), nêu vì sao đúng (flat chính xác 100%, không xấp xỉ, đơn giản hơn HNSW) và vì sao từng option sai: "HNSW với efSearch lớn nhất", "IVF với 100 clusters", "LSH vì nhanh nhất" — nhắc bằng nội dung, không dùng "phương án A/B/C/D"; ký tự C đơn lẻ chỉ là heading "### Cơ chế".
- q/options/explain tiếng Việt có dấu đầy đủ; token không dấu còn lại chỉ là từ hợp lệ không cần dấu (kho, khi, sai, trong, tri) và thuật ngữ tiếng Anh (HNSW/IVF/LSH/flat/vector/...).
- Không backtick, không `${`, không `{{`/`}}` lồng nhau trong explain; không thêm field mới (chỉ id/topic/level/q/options/answer/explain).

Đếm id: `js/data/quiz-ops.js` có 60 id, unique 60, `qz-ai-070` còn nguyên — không mất mục nào của người khác; không sửa mục khác.

Verify: `node --check js/data/quiz-ops.js` OK; `node scripts/build-light-index.js` OK (đã ghi `js/data/index-light.js`); `node scripts/validate.js` → "OK — không có lỗi." (các warning path/assess/steps/related-index là có sẵn, không liên quan id này); `node scripts/check-owned.js tasks/T3304-fix-quiz-quiz-ops-9.md` → "check-owned: OK (js/data/quiz-ops.js)". KHÔNG commit.
