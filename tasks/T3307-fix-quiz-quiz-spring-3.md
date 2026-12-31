# T3307 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-spring.js (phần 3)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T3306

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-db-026: độ dài: đúng 81 ký tự, sai TB 54
- qz-db-027: độ dài: đúng 155 ký tự, sai TB 62
- qz-db-028: độ dài: đúng 125 ký tự, sai TB 51
- qz-db-029: độ dài: đúng 71 ký tự, sai TB 45
- qz-jpa-903: độ dài: đúng 62 ký tự, sai TB 26
- qz-jpa-904: độ dài: đúng 69 ký tự, sai TB 28
- qz-jpa-905: độ dài: đúng 56 ký tự, sai TB 26
- qz-jpa-909: độ dài: đúng 52 ký tự, sai TB 27
- qz-jpa-911: độ dài: đúng 70 ký tự, sai TB 50
- qz-jpa-912: độ dài: đúng 81 ký tự, sai TB 42
- qz-jpa-913: độ dài: đúng 75 ký tự, sai TB 47
- qz-jpa-916: độ dài: đúng 53 ký tự, sai TB 35
- qz-jpa-917: độ dài: đúng 78 ký tự, sai TB 38
- qz-jpa-919: độ dài: đúng 80 ký tự, sai TB 40
- qz-jpa-920: độ dài: đúng 61 ký tự, sai TB 36
- qz-spring-911: độ dài: đúng 65 ký tự, sai TB 38
- qz-spring-912: độ dài: đúng 63 ký tự, sai TB 40
- qz-spring-907: độ dài: đúng 51 ký tự, sai TB 30
- qz-spring-910: độ dài: đúng 43 ký tự, sai TB 24
- qz-api-026: {{…}} lồng nhau
- qz-api-029: độ dài: đúng 102 ký tự, sai TB 68
- qz-api-030: độ dài: đúng 97 ký tự, sai TB 69
- qz-api-031: độ dài: đúng 108 ký tự, sai TB 55
- qz-api-033: độ dài: đúng 122 ký tự, sai TB 71
- qz-api-034: độ dài: đúng 110 ký tự, sai TB 59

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

Đã sửa đủ 25 id (không bỏ qua id nào):
- Độ dài phương án + cập nhật explain (không đổi `answer`, không đổi nghĩa phương án đúng, explain nhắc phương án bằng nội dung): qz-db-026, qz-db-027, qz-db-028, qz-db-029, qz-jpa-903, qz-jpa-904, qz-jpa-905, qz-jpa-909, qz-jpa-911, qz-jpa-912, qz-jpa-913, qz-jpa-916, qz-jpa-917, qz-jpa-919, qz-jpa-920, qz-spring-911, qz-spring-912, qz-spring-907, qz-spring-910, qz-api-029, qz-api-030, qz-api-031, qz-api-033, qz-api-034.
- qz-api-026: bỏ ngoặc nhọn bên trong inline code `{{…}}` ở 4 phương án (dùng id ví dụ `/orders/123`), nghĩa phương án và explain giữ nguyên.
- Đã chạy `node --check js/data/quiz-spring.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` (OK — không có lỗi.), `node scripts/check-owned.js tasks/T3307-fix-quiz-quiz-spring-3.md` (OK).
