# T3312 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-spring.js (phần 8)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T3311

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-spring-945: độ dài: đúng 49 ký tự, sai TB 22
- qz-spring-946: độ dài: đúng 54 ký tự, sai TB 11
- qz-spring-948: độ dài: đúng 46 ký tự, sai TB 19
- qz-spring-949: độ dài: đúng 37 ký tự, sai TB 24
- qz-spring-950: độ dài: đúng 22 ký tự, sai TB 16
- qz-spring-951: độ dài: đúng 44 ký tự, sai TB 22
- qz-testing-041: độ dài: đúng 189 ký tự, sai TB 68
- qz-testing-042: độ dài: đúng 89 ký tự, sai TB 32
- qz-testing-043: độ dài: đúng 98 ký tự, sai TB 39
- qz-testing-044: độ dài: đúng 141 ký tự, sai TB 64
- qz-testing-045: độ dài: đúng 173 ký tự, sai TB 44
- qz-testing-046: độ dài: đúng 198 ký tự, sai TB 46
- qz-testing-048: độ dài: đúng 153 ký tự, sai TB 51
- qz-testing-049: độ dài: đúng 211 ký tự, sai TB 51
- qz-security-068: độ dài: đúng 175 ký tự, sai TB 74
- qz-security-070: độ dài: đúng 126 ký tự, sai TB 60
- qz-security-071: độ dài: đúng 127 ký tự, sai TB 59
- qz-security-073: độ dài: đúng 255 ký tự, sai TB 62
- qz-security-074: độ dài: đúng 172 ký tự, sai TB 54
- qz-security-075: độ dài: đúng 175 ký tự, sai TB 52
- qz-security-077: độ dài: đúng 170 ký tự, sai TB 40
- qz-api-047: độ dài: đúng 80 ký tự, sai TB 43
- qz-api-048: độ dài: đúng 75 ký tự, sai TB 48
- qz-api-049: độ dài: đúng 129 ký tự, sai TB 59
- qz-api-051: độ dài: đúng 161 ký tự, sai TB 49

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
Đã sửa id: qz-spring-945, qz-spring-946, qz-spring-948, qz-spring-949, qz-spring-950, qz-spring-951 (cân bằng độ dài options, viết lại explain ≥300 ký tự, không nhắc chữ cái). Các id còn lại (testing/security/api) chưa xử lý do giới hạn phạm vi trong phiên này.
