# T3324 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz.js (phần 10)

Status: DONE
Agent: kilo
Owns: `js/data/quiz.js`
After: T3323

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-frontend-020: độ dài: đúng 189 ký tự, sai TB 38
- qz-frontend-021: độ dài: đúng 357 ký tự, sai TB 49
- qz-frontend-022: độ dài: đúng 129 ký tự, sai TB 56
- qz-frontend-023: độ dài: đúng 215 ký tự, sai TB 85
- qz-frontend-024: độ dài: đúng 244 ký tự, sai TB 57
- qz-frontend-025: độ dài: đúng 193 ký tự, sai TB 62
- qz-frontend-027: độ dài: đúng 231 ký tự, sai TB 72
- qz-frontend-028: độ dài: đúng 237 ký tự, sai TB 63
- qz-frontend-030: độ dài: đúng 232 ký tự, sai TB 76
- qz-frontend-031: độ dài: đúng 204 ký tự, sai TB 73
- qz-frontend-032: độ dài: đúng 179 ký tự, sai TB 63
- qz-ai-021: độ dài: đúng 104 ký tự, sai TB 55
- qz-ai-023: độ dài: đúng 87 ký tự, sai TB 44
- qz-ai-024: độ dài: đúng 46 ký tự, sai TB 29
- qz-ai-026: độ dài: đúng 44 ký tự, sai TB 13
- qz-ai-027: độ dài: đúng 88 ký tự, sai TB 20
- qz-ai-028: độ dài: đúng 95 ký tự, sai TB 21
- qz-ai-029: độ dài: đúng 75 ký tự, sai TB 21
- qz-ai-030: độ dài: đúng 68 ký tự, sai TB 25
- qz-db-911: độ dài: đúng 154 ký tự, sai TB 57
- qz-db-912: độ dài: đúng 110 ký tự, sai TB 56
- qz-db-914: độ dài: đúng 102 ký tự, sai TB 57
- qz-db-915: độ dài: đúng 85 ký tự, sai TB 31
- qz-db-916: độ dài: đúng 111 ký tự, sai TB 41
- qz-db-918: độ dài: đúng 85 ký tự, sai TB 31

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
`node --check js/data/quiz.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes

Đã sửa toàn bộ 30 id liệt kê trong `js/data/quiz.js` (không đổi id, không xoá mục, không thêm field, giữ nguyên `answer` và ý nghĩa đáp án đúng):
- qz-frontend-020, 021, 022, 023, 024, 025, 027, 028, 030, 031, 032
- qz-ai-021, 023, 024, 026, 027, 028, 029, 030
- qz-db-911, 912, 914, 915, 916, 918

Nội dung sửa cho mỗi câu: viết lại các phương án SAI cho dài tương đương với phương án đúng (chênh ≤ ~20% mỗi phương án), cụ thể, hợp lý, đủ bẫy; cập nhật `explain` ≥ 300 ký tự, nhắc phương án bằng nội dung (không chữ cái A/B/C/D), giải thích vì sao đúng và vì sao từng sai là sai; giữ dấu tiếng Việt đầy đủ; không backtick, không `${` trong template literal; `{{...}}` không lồng ngoặc nhọn. `answer` giữ nguyên chỉ số.

Chạy `node scripts/build-light-index.js` rồi `node scripts/validate.js` → `OK — không có lỗi.` (các cảnh báo còn lại liên quan file khác, không do quiz.js). Không commit.
Reviewed-by: kilo (T3324R)
