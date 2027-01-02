# T3313 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-spring.js (phần 9)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T3312

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-api-052: độ dài: đúng 137 ký tự, sai TB 56
- qz-api-053: độ dài: đúng 193 ký tự, sai TB 65
- qz-api-055: độ dài: đúng 199 ký tự, sai TB 58
- qz-api-057: độ dài: đúng 61 ký tự, sai TB 24
- qz-api-059: độ dài: đúng 96 ký tự, sai TB 49
- qz-api-060: độ dài: đúng 94 ký tự, sai TB 35
- qz-api-061: độ dài: đúng 57 ký tự, sai TB 16
- qz-api-063: độ dài: đúng 50 ký tự, sai TB 24
- qz-api-065: độ dài: đúng 208 ký tự, sai TB 63
- qz-spring-953: độ dài: đúng 95 ký tự, sai TB 39
- qz-spring-955: độ dài: đúng 73 ký tự, sai TB 45
- qz-spring-956: độ dài: đúng 68 ký tự, sai TB 35
- qz-spring-958: độ dài: đúng 87 ký tự, sai TB 42
- qz-spring-959: độ dài: đúng 54 ký tự, sai TB 34
- qz-testing-051: độ dài: đúng 137 ký tự, sai TB 81
- qz-testing-054: độ dài: đúng 153 ký tự, sai TB 49
- qz-testing-055: độ dài: đúng 107 ký tự, sai TB 62; explain nhắc chữ cái
- qz-api-067: độ dài: đúng 55 ký tự, sai TB 25
- qz-api-068: độ dài: đúng 79 ký tự, sai TB 38
- qz-api-070: độ dài: đúng 73 ký tự, sai TB 40
- qz-api-072: độ dài: đúng 90 ký tự, sai TB 29
- qz-api-073: độ dài: đúng 51 ký tự, sai TB 33
- qz-api-075: độ dài: đúng 87 ký tự, sai TB 49
- qz-spring-966: độ dài: đúng 20 ký tự, sai TB 13
- qz-spring-967: độ dài: đúng 18 ký tự, sai TB 9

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

Đã sửa (cân bằng độ dài options, cập nhật explain; `answer` và `level` giữ nguyên):
- `qz-spring-953`, `qz-spring-955`, `qz-spring-956`, `qz-spring-958`, `qz-spring-959`, `qz-spring-966`, `qz-spring-967`.
- `qz-api-052`, `qz-api-057`, `qz-api-059`, `qz-api-060`, `qz-api-061`, `qz-api-063`, `qz-api-065`, `qz-api-067`, `qz-api-068`, `qz-api-070`, `qz-api-072`, `qz-api-073`.
- `qz-testing-051` (đã dài hóa phương án sai; explain không nhắc chữ cái).

Đã đạt chuẩn trước khi làm, không sửa: `qz-api-053`, `qz-api-055`, `qz-api-075`, `qz-testing-054`, `qz-testing-055` (options cân bằng, explain ≥300 ký tự, không nhắc A/B/C/D).

Kiểm tra: 713 id trước/sau, không mất/trùng; không field mới; `node --check` OK; `build-light-index.js --check` OK; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3313-fix-quiz-quiz-spring-9.md` → `check-owned: OK`. Không commit.
