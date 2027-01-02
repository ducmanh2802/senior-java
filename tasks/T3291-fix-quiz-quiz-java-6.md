# T3291 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-java.js (phần 6)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-java.js`
After: T3290

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-concurrency-079: độ dài: đúng 254 ký tự, sai TB 68
- qz-concurrency-080: độ dài: đúng 231 ký tự, sai TB 88
- qz-concurrency-081: explain nhắc chữ cái
- qz-concurrency-082: độ dài: đúng 159 ký tự, sai TB 74
- qz-concurrency-083: explain nhắc chữ cái
- qz-concurrency-084: độ dài: đúng 274 ký tự, sai TB 67
- qz-concurrency-085: độ dài: đúng 198 ký tự, sai TB 61
- qz-jvm-068: độ dài: đúng 176 ký tự, sai TB 75
- qz-jvm-071: độ dài: đúng 238 ký tự, sai TB 63
- qz-jvm-072: độ dài: đúng 192 ký tự, sai TB 59
- qz-jvm-074: độ dài: đúng 179 ký tự, sai TB 68
- qz-jvm-076: độ dài: đúng 165 ký tự, sai TB 55
- qz-jvm-060: độ dài: đúng 56 ký tự, sai TB 14
- qz-jvm-063: explain nhắc chữ cái
- qz-jvm-064: độ dài: đúng 81 ký tự, sai TB 17
- qz-jvm-065: độ dài: đúng 59 ký tự, sai TB 34
- qz-jvm-067: độ dài: đúng 50 ký tự, sai TB 22
- qz-core-058: độ dài: đúng 30 ký tự, sai TB 10
- qz-core-060: độ dài: đúng 53 ký tự, sai TB 19
- qz-core-061: độ dài: đúng 36 ký tự, sai TB 24
- qz-core-062: độ dài: đúng 11 ký tự, sai TB 4
- qz-kotlin-031: độ dài: đúng 142 ký tự, sai TB 78
- qz-kotlin-032: độ dài: đúng 86 ký tự, sai TB 48
- qz-kotlin-035: độ dài: đúng 113 ký tự, sai TB 80
- qz-kotlin-036: độ dài: đúng 130 ký tự, sai TB 66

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

Đã sửa 8 id (diff riêng của task so với bản trước khi patch chỉ gồm đúng 8 id này):
- qz-core-058: options đã cân bằng (85/73/86/70) nên giữ nguyên; rewrite explain bỏ "A/C/B/D" → mô tả nội dung; sửa luôn typo "ném weiter" → "ném tiếp".
- qz-core-060: options 0/1/3 viết lại 119/115/114 vs đúng 136 (tối đa +17%); explain bỏ "C/A,B,D" → nội dung.
- qz-core-061: options 0/1/2 viết lại 126/118/120 vs đúng 124; explain bỏ "D/A/B/C" → nội dung.
- qz-core-062: options 1/2/3 viết lại 134/143/139 vs đúng 164; explain bỏ "A/B/C/D" → nội dung.
- qz-kotlin-031: options giữ (đúng 13 không phải phương án dài nhất; không còn lỗi độ dài hiện tại); explain bỏ "A/B/C/D" → nội dung.
- qz-kotlin-032: options giữ (đúng 5 không phải dài nhất); explain bỏ "A/B/C/D" → nội dung.
- qz-kotlin-035: options 0/2/3 viết lại 99/96/99 vs đúng 90; explain bỏ "A/B/C/D" → nội dung.
- qz-kotlin-036: options giữ (đúng 50 trong khoảng); explain bỏ "A/C/D" → nội dung.

Bỏ qua vì id không có trong quiz-java.js và cũng không có ở HEAD (file hiện chỉ có concurrency 056-075, không có topic jvm): qz-concurrency-079..085, qz-jvm-060,063,064,065,067,071,072,074,076. Không thêm/cắt id, không đổi level/field; qz-core-058 multi giữ answer [0,2] và "(Chọn 2)".

Kiểm tra: `node --check js/data/quiz-java.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → "OK — không có lỗi."; `node scripts/check-owned.js tasks/T3291-fix-quiz-quiz-java-6.md` → "check-owned: OK". Không commit.
