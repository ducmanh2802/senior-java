# T3276 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-design.js (phần 4)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-design.js`
After: T3275

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-architecture-043: độ dài: đúng 220 ký tự, sai TB 44
- qz-architecture-044: độ dài: đúng 138 ký tự, sai TB 57
- qz-architecture-045: độ dài: đúng 193 ký tự, sai TB 41; explain nhắc chữ cái
- qz-architecture-047: độ dài: đúng 131 ký tự, sai TB 41
- qz-architecture-048: độ dài: đúng 176 ký tự, sai TB 39
- qz-architecture-050: độ dài: đúng 259 ký tự, sai TB 29
- qz-design-051: độ dài: đúng 88 ký tự, sai TB 36
- qz-design-052: {{…}} lồng nhau
- qz-design-053: độ dài: đúng 98 ký tự, sai TB 39
- qz-design-054: độ dài: đúng 91 ký tự, sai TB 42
- qz-design-055: {{…}} lồng nhau
- qz-design-056: độ dài: đúng 111 ký tự, sai TB 56
- qz-design-057: độ dài: đúng 119 ký tự, sai TB 45
- qz-design-059: độ dài: đúng 119 ký tự, sai TB 51
- qz-design-060: độ dài: đúng 116 ký tự, sai TB 40
- qz-design-062: độ dài: đúng 108 ký tự, sai TB 24
- qz-design-063: độ dài: đúng 96 ký tự, sai TB 44
- qz-design-065: độ dài: đúng 109 ký tự, sai TB 34
- qz-design-066: độ dài: đúng 98 ký tự, sai TB 39
- qz-design-067: độ dài: đúng 120 ký tự, sai TB 19
- qz-design-069: độ dài: đúng 91 ký tự, sai TB 46
- qz-design-070: độ dài: đúng 114 ký tự, sai TB 22
- qz-microservices-043: độ dài: đúng 75 ký tự, sai TB 44; explain nhắc chữ cái
- qz-microservices-044: explain nhắc chữ cái
- qz-microservices-045: độ dài: đúng 78 ký tự, sai TB 34; explain nhắc chữ cái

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

Đã sửa các id sau trong js/data/quiz-design.js:
- qz-architecture-043: độ dài (giãn các phương án sai), explain không nhắc chữ cái (đã dùng nội dung)
- qz-architecture-044: độ dài
- qz-architecture-045: độ dài
- qz-architecture-047: độ dài
- qz-architecture-048: độ dài
- qz-architecture-050: độ dài
- qz-design-051: độ dài
- qz-design-052: {{…}} lồng nhau (option 1 viết lại không có ngoặc nhọn trong inline code)
- qz-design-053: độ dài
- qz-design-054: độ dài
- qz-design-055: {{…}} lồng nhau (option 1 và 3 viết lại không có ngoặc nhọn trong inline code)
- qz-design-056: độ dài
- qz-design-057: độ dài
- qz-design-059: độ dài
- qz-design-060: độ dài
- qz-design-062: độ dài
- qz-design-063: độ dài
- qz-design-065: độ dài
- qz-design-066: độ dài
- qz-design-067: độ dài
- qz-design-069: độ dài
- qz-design-070: độ dài
- qz-microservices-043: độ dài + explain nhắc chữ cái (đổi A:/C:/D: thành mô tả nội dung)
- qz-microservices-044: explain nhắc chữ cái (đổi A:/C:/E: thành mô tả nội dung)
- qz-microservices-045: độ dài + explain nhắc chữ cái (đổi A:/C:/D: thành mô tả nội dung)

Tất cả explain đã viết bằng nội dung phương án thay vì chữ cái A/B/C/D, giữ nguyên answer, không thêm field mới, tiếng Việt có dấu đầy đủ.
`node --check js/data/quiz-design.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → OK — không có lỗi.; `node scripts/check-owned.js` → OK.
Reviewed-by: kilo (T3276R)
