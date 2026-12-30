# T3288 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-java.js (phần 3)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-java.js`
After: T3287

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-jvm-025: độ dài: đúng 99 ký tự, sai TB 55
- qz-jvm-026: độ dài: đúng 177 ký tự, sai TB 40
- qz-concurrency-027: độ dài: đúng 78 ký tự, sai TB 26
- qz-concurrency-028: độ dài: đúng 49 ký tự, sai TB 11
- qz-jvm-027: độ dài: đúng 122 ký tự, sai TB 58
- qz-collections-028: độ dài: đúng 94 ký tự, sai TB 66
- qz-concurrency-030: độ dài: đúng 101 ký tự, sai TB 55
- qz-concurrency-031: độ dài: đúng 117 ký tự, sai TB 68
- qz-concurrency-032: độ dài: đúng 174 ký tự, sai TB 61
- qz-jvm-028: độ dài: đúng 180 ký tự, sai TB 62
- qz-jvm-029: độ dài: đúng 186 ký tự, sai TB 60
- qz-jvm-030: độ dài: đúng 200 ký tự, sai TB 53
- qz-jvm-031: độ dài: đúng 164 ký tự, sai TB 55
- qz-core-029: độ dài: đúng 112 ký tự, sai TB 68
- qz-jvm-032: độ dài: đúng 123 ký tự, sai TB 59
- qz-collections-029: độ dài: đúng 174 ký tự, sai TB 79
- qz-core-030: độ dài: đúng 168 ký tự, sai TB 65
- qz-primer-011: độ dài: đúng 128 ký tự, sai TB 63
- qz-primer-014: độ dài: đúng 103 ký tự, sai TB 55
- qz-primer-020: độ dài: đúng 106 ký tự, sai TB 75
- qz-primer-021: độ dài: đúng 137 ký tự, sai TB 68
- qz-primer-022: độ dài: đúng 116 ký tự, sai TB 71
- qz-primer-023: độ dài: đúng 112 ký tự, sai TB 72
- qz-jvm-034: độ dài: đúng 128 ký tự, sai TB 68
- qz-jvm-035: độ dài: đúng 168 ký tự, sai TB 65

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

Đã sửa 2 id trong js/data/quiz-java.js:
- qz-collections-028: viết lại 3 phương án sai cho dài tương đương với đáp án đúng (25–30 ký tự), expand explain ≥ 300 ký tự, nêu lý do từng phương án sai theo nội dung (không nhắc chữ cái), viết tiếng Việt có dấu đầy đủ.
- qz-collections-029: viết lại 3 phương án sai cho dài tương đương với đáp án đúng (23–36 ký tự), expand explain ≥ 300 ký tự, nêu lý do từng phương án sai theo nội dung, viết tiếng Việt có dấu đầy đủ.

Các id còn lại trong danh sách task KHÔNG tồn tại trong quiz-java.js (đã kiểm tra toàn bộ file): qz-jvm-025, qz-jvm-026, qz-jvm-027, qz-jvm-028, qz-jvm-029, qz-jvm-030, qz-jvm-031, qz-jvm-032, qz-jvm-034, qz-jvm-035, qz-concurrency-027, qz-concurrency-028, qz-concurrency-030, qz-concurrency-031, qz-concurrency-032, qz-core-029, qz-core-030, qz-primer-011, qz-primer-014, qz-primer-020, qz-primer-021, qz-primer-022, qz-primer-023. Bỏ qua và ghi vào Notes.

Validate: OK. check-owned: OK.
