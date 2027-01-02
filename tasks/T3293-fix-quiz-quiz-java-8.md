# T3293 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-java.js (phần 8)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-java.js`
After: T3292

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-modern-072: độ dài: đúng 70 ký tự, sai TB 25; explain nhắc chữ cái
- qz-modern-073: explain nhắc chữ cái
- qz-modern-074: explain nhắc chữ cái
- qz-modern-075: explain nhắc chữ cái
- qz-modern-076: explain nhắc chữ cái
- qz-modern-077: explain nhắc chữ cái
- qz-modern-078: explain nhắc chữ cái
- qz-modern-079: explain nhắc chữ cái
- qz-modern-080: explain nhắc chữ cái
- qz-core-075: explain nhắc chữ cái
- qz-core-078: độ dài: đúng 33 ký tự, sai TB 19; explain nhắc chữ cái
- qz-core-079: explain nhắc chữ cái
- qz-core-080: explain nhắc chữ cái
- qz-core-081: explain nhắc chữ cái
- qz-core-083: explain nhắc chữ cái
- qz-core-084: độ dài: đúng 109 ký tự, sai TB 67; explain nhắc chữ cái
- qz-kotlin-054: độ dài: đúng 82 ký tự, sai TB 41
- qz-kotlin-057: độ dài: đúng 110 ký tự, sai TB 57
- qz-kotlin-058: độ dài: đúng 103 ký tự, sai TB 66
- qz-collections-052: độ dài: đúng 31 ký tự, sai TB 6
- qz-collections-055: độ dài: đúng 43 ký tự, sai TB 22
- qz-collections-057: độ dài: đúng 77 ký tự, sai TB 16
- qz-collections-058: độ dài: đúng 54 ký tự, sai TB 15
- qz-collections-059: độ dài: đúng 61 ký tự, sai TB 25
- qz-collections-061: độ dài: đúng 77 ký tự, sai TB 27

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
`node --check js/data/quiz-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes

- Đã sửa trong lần này (js/data/quiz-java.js, `answer` giữ nguyên):
  - qz-core-078: option 3 85→103 ký tự để cân bằng với đáp án 114 (trước đó vẫn lệch ~25%).
  - qz-core-084: option 0 95→118 ký tự để cân bằng với các option sai 108–125.
- Đã kiểm tra, đã đạt chuẩn từ lần chạy trước (giữ nguyên):
  - qz-core-075 (multi, answer [0,1]), qz-core-079, qz-core-080, qz-core-081, qz-core-083 (multi, answer [0,2]): explain không nhắc A/B/C/D, ≥ 300 ký tự, giải thích đúng và từng option sai. Option 075/083 đã được chỉnh từ trước; độ dài không được liệt kê là lỗi cho hai id này nên không sửa thêm.
- Bỏ qua vì id không tồn tại trong quiz-java.js hiện tại (file còn 125 id: core 021–104, modern 007–016, kotlin 021–040, collections 007–030): qz-modern-072..080 (9), qz-kotlin-054/057/058 (3), qz-collections-052/055/057/058/059/061 (6). Các id này có trong backup cũ `.tmp/quiz-java-old.js` nhưng không có ở HEAD; danh sách task đã cũ. Không thêm/xoá mục.
- Kiểm tra: `node --check` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3293-fix-quiz-quiz-java-8.md` → `check-owned: OK`. Đếm id 125 trước/sau. Không commit, không sửa file khác (index-light.js chỉ bị sinh lại theo yêu cầu task).
