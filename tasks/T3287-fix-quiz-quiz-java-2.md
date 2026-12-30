# T3287 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-java.js (phần 2)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-java.js`
After: T3286

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-jvm-009: độ dài: đúng 148 ký tự, sai TB 55
- qz-jvm-010: độ dài: đúng 175 ký tự, sai TB 48
- qz-jvm-011: độ dài: đúng 194 ký tự, sai TB 60
- qz-jvm-013: độ dài: đúng 96 ký tự, sai TB 47
- qz-jvm-014: độ dài: đúng 152 ký tự, sai TB 48
- qz-jvm-016: độ dài: đúng 176 ký tự, sai TB 44
- qz-jvm-017: độ dài: đúng 157 ký tự, sai TB 62
- qz-jvm-018: độ dài: đúng 193 ký tự, sai TB 40
- qz-jvm-019: explain nhắc chữ cái
- qz-jvm-020: độ dài: đúng 202 ký tự, sai TB 56
- qz-core-023: độ dài: đúng 59 ký tự, sai TB 24
- qz-collections-023: độ dài: đúng 107 ký tự, sai TB 52
- qz-concurrency-022: độ dài: đúng 130 ký tự, sai TB 79
- qz-concurrency-024: độ dài: đúng 117 ký tự, sai TB 80
- qz-jvm-022: độ dài: đúng 154 ký tự, sai TB 92
- qz-jvm-023: độ dài: đúng 235 ký tự, sai TB 86
- qz-jvm-024: độ dài: đúng 164 ký tự, sai TB 85
- qz-collections-025: độ dài: đúng 98 ký tự, sai TB 48
- qz-collections-026: độ dài: đúng 120 ký tự, sai TB 35
- qz-modern-025: độ dài: đúng 102 ký tự, sai TB 23
- qz-modern-026: độ dài: đúng 69 ký tự, sai TB 19
- qz-modern-027: độ dài: đúng 72 ký tự, sai TB 25
- qz-modern-028: độ dài: đúng 65 ký tự, sai TB 14
- qz-concurrency-025: độ dài: đúng 41 ký tự, sai TB 23
- qz-concurrency-026: độ dài: đúng 63 ký tự, sai TB 24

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

Tất cả id liệt kê (qz-jvm-*, qz-core-023, qz-concurrency-022/024/025/026, qz-modern-025..028) không tồn tại trong js/data/quiz-java.js (file không chứa topic jvm); qz-collections-023/025/026 kiểm tra thấy đã đạt chuẩn (options cân bằng, explain ≥ 300 ký tự, không nhắc chữ cái, có dấu). Bỏ qua toàn bộ, không sửa file dữ liệu.
