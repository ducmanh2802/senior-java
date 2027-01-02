# T3308 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-spring.js (phần 4)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T3307

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-jpa-030: độ dài: đúng 155 ký tự, sai TB 75
- qz-jpa-033: độ dài: đúng 117 ký tự, sai TB 52
- qz-jpa-034: độ dài: đúng 190 ký tự, sai TB 60
- qz-jpa-035: độ dài: đúng 166 ký tự, sai TB 81
- qz-jpa-038: độ dài: đúng 107 ký tự, sai TB 65
- qz-jpa-040: độ dài: đúng 197 ký tự, sai TB 63
- qz-spring-031: độ dài: đúng 219 ký tự, sai TB 79
- qz-spring-033: độ dài: đúng 149 ký tự, sai TB 49
- qz-spring-034: độ dài: đúng 105 ký tự, sai TB 42
- qz-spring-036: độ dài: đúng 140 ký tự, sai TB 60
- qz-spring-037: độ dài: đúng 145 ký tự, sai TB 41
- qz-spring-039: độ dài: đúng 121 ký tự, sai TB 54
- qz-spring-040: độ dài: đúng 115 ký tự, sai TB 48
- qz-spring-041: độ dài: đúng 213 ký tự, sai TB 60
- qz-spring-042: độ dài: đúng 151 ký tự, sai TB 71
- qz-spring-043: độ dài: đúng 146 ký tự, sai TB 63
- qz-spring-045: độ dài: đúng 136 ký tự, sai TB 86
- qz-spring-046: độ dài: đúng 219 ký tự, sai TB 71
- qz-spring-048: độ dài: đúng 115 ký tự, sai TB 75
- qz-spring-049: độ dài: đúng 196 ký tự, sai TB 83
- qz-spring-051: độ dài: đúng 145 ký tự, sai TB 67
- qz-spring-901: độ dài: đúng 148 ký tự, sai TB 74
- qz-spring-902: độ dài: đúng 126 ký tự, sai TB 76
- qz-spring-066: độ dài: đúng 116 ký tự, sai TB 68
- qz-spring-068: độ dài: đúng 133 ký tự, sai TB 49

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
`node --check js/data/quiz-spring.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes

- Đã sửa 25 id; không id nào bỏ qua (tất cả đều còn lỗi độ dài khi bắt đầu):
  qz-jpa-030, qz-jpa-033, qz-jpa-034, qz-jpa-035, qz-jpa-038, qz-jpa-040,
  qz-spring-031, qz-spring-033, qz-spring-034, qz-spring-036, qz-spring-037, qz-spring-039,
  qz-spring-040, qz-spring-041, qz-spring-042, qz-spring-043, qz-spring-045, qz-spring-046,
  qz-spring-048, qz-spring-049, qz-spring-051, qz-spring-901, qz-spring-902, qz-spring-066, qz-spring-068.
- Cách sửa: viết lại các phương án SAI dài tương đương phương án đúng (mỗi option nằm trong ±20% so với option đúng, đã kiểm tra per-option và theo trung bình); giữ nguyên `answer`, `level`, `topic`, không thêm field, không đổi id. Cập nhật `explain` của qz-jpa-033 để bổ sung ý EntityNotFoundException cho phương án mới (vẫn nhắc bằng nội dung, không nhắc chữ cái).
- Kiểm tra: `node --check js/data/quiz-spring.js` OK; `node scripts/build-light-index.js` OK; `node scripts/check-owned.js tasks/T3308-fix-quiz-quiz-spring-4.md` → `check-owned: OK`; `node .tmp/t3308-verify.js` (so `answer`/độ dài/markup với HEAD) → ALL OK cho 25 id.
- Lưu ý: `node scripts/validate.js` → `OK — không có lỗi.`; `check-owned` → OK. File `quiz-java.js` không thuộc task này (đang được task khác sửa) và tôi không sửa nó; khi chạy validate lần đầu có lỗi tạm ở `qz-concurrency-057` của file đó, sau khi agent đó xong validate OK. Không có lỗi nào ở `js/data/quiz-spring.js`. Đủ 25 id, không mất id nào.
- Không commit, không tạo branch, không sửa file ngoài quyền sở hữu.
