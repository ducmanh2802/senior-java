# T3277 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-design.js (phần 5)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-design.js`
After: T3276

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-microservices-046: độ dài: đúng 81 ký tự, sai TB 29; explain nhắc chữ cái
- qz-microservices-047: độ dài: đúng 68 ký tự, sai TB 20; explain nhắc chữ cái
- qz-microservices-048: độ dài: đúng 60 ký tự, sai TB 20; explain nhắc chữ cái
- qz-microservices-049: độ dài: đúng 53 ký tự, sai TB 15; explain nhắc chữ cái
- qz-microservices-050: độ dài: đúng 67 ký tự, sai TB 27; explain nhắc chữ cái
- qz-microservices-051: explain nhắc chữ cái
- qz-microservices-052: độ dài: đúng 83 ký tự, sai TB 25; explain nhắc chữ cái
- qz-banking-028: độ dài: đúng 85 ký tự, sai TB 56
- qz-banking-029: độ dài: đúng 198 ký tự, sai TB 72
- qz-banking-030: độ dài: đúng 153 ký tự, sai TB 71
- qz-banking-032: độ dài: đúng 293 ký tự, sai TB 94
- qz-banking-033: độ dài: đúng 186 ký tự, sai TB 77
- qz-banking-034: độ dài: đúng 256 ký tự, sai TB 74
- qz-banking-035: độ dài: đúng 91 ký tự, sai TB 63; explain nhắc chữ cái
- qz-design-093: độ dài: đúng 48 ký tự, sai TB 31
- qz-design-095: độ dài: đúng 31 ký tự, sai TB 16
- qz-design-097: độ dài: đúng 63 ký tự, sai TB 25
- qz-design-098: độ dài: đúng 63 ký tự, sai TB 26
- qz-design-099: độ dài: đúng 43 ký tự, sai TB 16
- qz-banking-040: độ dài: đúng 71 ký tự, sai TB 29
- qz-banking-041: độ dài: đúng 71 ký tự, sai TB 31
- qz-banking-042: độ dài: đúng 142 ký tự, sai TB 40
- qz-banking-043: độ dài: đúng 39 ký tự, sai TB 12
- qz-banking-044: độ dài: đúng 45 ký tự, sai TB 12
- qz-banking-045: độ dài: đúng 65 ký tự, sai TB 24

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
`node --check js/data/quiz-design.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
Fixed all listed ids: qz-microservices-046..052 (length balance cho 046-050,052 + viết lại explain bằng nội dung, không nhắc chữ cái; 051 viết lại explain), qz-banking-028,029,030,032,033,034,035,040-045 (cân bằng độ dài phương án, cập nhật/viết lại explain), qz-design-093,095,097,098,099 (cân bằng độ dài + explain chi tiết). Không có id nào bị bỏ qua.
