# T3294 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-java.js (phần 9)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-java.js`
After: T3293

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-concurrency-086: độ dài: đúng 93 ký tự, sai TB 56
- qz-concurrency-088: độ dài: đúng 51 ký tự, sai TB 15
- qz-concurrency-089: độ dài: đúng 89 ký tự, sai TB 38
- qz-concurrency-090: độ dài: đúng 110 ký tự, sai TB 25
- qz-concurrency-091: độ dài: đúng 56 ký tự, sai TB 38
- qz-concurrency-092: độ dài: đúng 64 ký tự, sai TB 44
- qz-concurrency-094: độ dài: đúng 46 ký tự, sai TB 24
- qz-concurrency-095: độ dài: đúng 56 ký tự, sai TB 18
- qz-core-088: độ dài: đúng 39 ký tự, sai TB 10
- qz-core-089: độ dài: đúng 24 ký tự, sai TB 16
- qz-core-091: độ dài: đúng 11 ký tự, sai TB 4
- qz-kotlin-061: explain nhắc chữ cái
- qz-kotlin-062: độ dài: đúng 102 ký tự, sai TB 65; explain nhắc chữ cái
- qz-kotlin-065: độ dài: đúng 110 ký tự, sai TB 53; explain nhắc chữ cái
- qz-kotlin-066: explain nhắc chữ cái
- qz-kotlin-067: độ dài: đúng 88 ký tự, sai TB 39; explain nhắc chữ cái
- qz-kotlin-068: explain nhắc chữ cái
- qz-kotlin-069: độ dài: đúng 71 ký tự, sai TB 36; explain nhắc chữ cái
- qz-kotlin-070: độ dài: đúng 78 ký tự, sai TB 37; explain nhắc chữ cái
- qz-concurrency-096: explain nhắc chữ cái
- qz-concurrency-097: độ dài: đúng 132 ký tự, sai TB 47; explain nhắc chữ cái
- qz-concurrency-098: độ dài: đúng 114 ký tự, sai TB 60; explain nhắc chữ cái
- qz-concurrency-099: explain nhắc chữ cái
- qz-concurrency-100: độ dài: đúng 135 ký tự, sai TB 31; explain nhắc chữ cái
- qz-concurrency-101: độ dài: đúng 101 ký tự, sai TB 38; explain nhắc chữ cái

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

Không sửa gì trong js/data/quiz-java.js: kiểm tra toàn bộ id liệt kê tại HEAD:
- qz-concurrency-086, 088, 089, 090, 091, 092, 094, 095, 096, 097, 098, 099, 100, 101: không tồn tại (concurrency dừng ở 075), đã bị loại bỏ trong rewrite quiz-java.js của T4079 → bỏ qua.
- qz-kotlin-061, 062, 065, 066, 067, 068, 069, 070: không tồn tại (kotlin dừng ở 040), cùng lý do → bỏ qua.
- qz-core-088, 089, 091: tồn tại, đã đạt chuẩn — đáp án không dài hơn hẳn các sai (089 tất cả ~93 ký tự; 088 đáp án ngắn hơn các sai; 091 chênh 12%), explain nhắc phương án bằng nội dung không chữ cái, explain >300 ký tự, tiếng Việt có dấu đầy đủ, không có `{{` lồng `{}` → không sửa. Con số độ dài trong đặc tả lấy từ bản trước rewrite T4079, không khớp HEAD hiện tại.
