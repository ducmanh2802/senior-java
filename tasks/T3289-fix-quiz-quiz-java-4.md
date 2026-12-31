# T3289 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-java.js (phần 4)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-java.js`
After: T3288

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-jvm-037: độ dài: đúng 165 ký tự, sai TB 65
- qz-jvm-038: độ dài: đúng 200 ký tự, sai TB 76
- qz-jvm-040: độ dài: đúng 209 ký tự, sai TB 81
- qz-jvm-041: độ dài: đúng 160 ký tự, sai TB 64
- qz-jvm-043: độ dài: đúng 172 ký tự, sai TB 58
- qz-jvm-044: độ dài: đúng 208 ký tự, sai TB 70
- qz-jvm-045: độ dài: đúng 220 ký tự, sai TB 86
- qz-collections-032: độ dài: đúng 35 ký tự, sai TB 14
- qz-collections-035: độ dài: đúng 98 ký tự, sai TB 42
- qz-collections-038: độ dài: đúng 132 ký tự, sai TB 58
- qz-collections-043: độ dài: đúng 194 ký tự, sai TB 79
- qz-collections-044: độ dài: đúng 88 ký tự, sai TB 51
- qz-collections-047: độ dài: đúng 60 ký tự, sai TB 34
- qz-collections-048: độ dài: đúng 170 ký tự, sai TB 65
- qz-concurrency-035: độ dài: đúng 187 ký tự, sai TB 52
- qz-concurrency-037: độ dài: đúng 126 ký tự, sai TB 63
- qz-concurrency-038: độ dài: đúng 194 ký tự, sai TB 62
- qz-concurrency-039: độ dài: đúng 229 ký tự, sai TB 53
- qz-concurrency-042: độ dài: đúng 86 ký tự, sai TB 60; {{…}} lồng nhau
- qz-concurrency-043: độ dài: đúng 174 ký tự, sai TB 77
- qz-concurrency-044: độ dài: đúng 114 ký tự, sai TB 63
- qz-modern-037: độ dài: đúng 85 ký tự, sai TB 30
- qz-modern-039: độ dài: đúng 63 ký tự, sai TB 38
- qz-modern-047: độ dài: đúng 37 ký tự, sai TB 12
- qz-modern-059: độ dài: đúng 148 ký tự, sai TB 59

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

Không id nào trong danh sách task tồn tại trong `js/data/quiz-java.js` (đã kiểm tra toàn bộ file, command grep + extract ID). Bỏ qua tất cả 28 id và ghi vào Notes:
- qz-jvm-037, qz-jvm-038, qz-jvm-040, qz-jvm-041, qz-jvm-043, qz-jvm-044, qz-jvm-045 (không có qz-jvm-* nào trong quiz-java.js; jvm nằm trong quiz.js chỉ 001–006, 046–057)
- qz-collections-032, qz-collections-035, qz-collections-038, qz-collections-043, qz-collections-044, qz-collections-047, qz-collections-048 (quiz-java.js chỉ có collections 007–030)
- qz-concurrency-035, qz-concurrency-037, qz-concurrency-038, qz-concurrency-039, qz-concurrency-042, qz-concurrency-043, qz-concurrency-044 (quiz-java.js chỉ có concurrency 056–075)
- qz-modern-037, qz-modern-039, qz-modern-047, qz-modern-059 (quiz-java.js chỉ có modern 007–016)

Không sửa file dữ liệu nào. Tuân thủ quy ước T3288: id không tồn tại thì bỏ qua, ghi Notes, không thêm mục mới.
