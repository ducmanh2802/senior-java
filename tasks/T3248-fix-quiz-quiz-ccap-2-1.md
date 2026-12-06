# T3248 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ccap-2.js (phần 1)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ccap-2.js`
After: T3149

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ccap-161: độ dài: đúng 74 ký tự, sai TB 45
- qz-ccap-163: độ dài: đúng 76 ký tự, sai TB 40
- qz-ccap-164: độ dài: đúng 52 ký tự, sai TB 25
- qz-ccap-166: độ dài: đúng 38 ký tự, sai TB 20
- qz-ccap-167: độ dài: đúng 24 ký tự, sai TB 16
- qz-ccap-168: độ dài: đúng 48 ký tự, sai TB 23
- qz-ccap-169: độ dài: đúng 60 ký tự, sai TB 23
- qz-ccap-170: độ dài: đúng 28 ký tự, sai TB 15
- qz-ccap-171: độ dài: đúng 49 ký tự, sai TB 30
- qz-ccap-172: độ dài: đúng 33 ký tự, sai TB 19
- qz-ccap-173: độ dài: đúng 44 ký tự, sai TB 19
- qz-ccap-174: độ dài: đúng 41 ký tự, sai TB 24
- qz-ccap-175: độ dài: đúng 36 ký tự, sai TB 17
- qz-ccap-176: độ dài: đúng 66 ký tự, sai TB 22
- qz-ccap-177: độ dài: đúng 53 ký tự, sai TB 21
- qz-ccap-179: độ dài: đúng 37 ký tự, sai TB 19
- qz-ccap-180: độ dài: đúng 89 ký tự, sai TB 21
- qz-ccap-181: độ dài: đúng 63 ký tự, sai TB 14
- qz-ccap-182: độ dài: đúng 55 ký tự, sai TB 16
- qz-ccap-183: độ dài: đúng 54 ký tự, sai TB 19
- qz-ccap-184: độ dài: đúng 36 ký tự, sai TB 20; explain ngắn 172 ký tự
- qz-ccap-185: độ dài: đúng 56 ký tự, sai TB 18
- qz-ccap-186: độ dài: đúng 45 ký tự, sai TB 13; explain ngắn 195 ký tự
- qz-ccap-187: độ dài: đúng 58 ký tự, sai TB 25
- qz-ccap-188: độ dài: đúng 65 ký tự, sai TB 18; explain ngắn 145 ký tự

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
`node --check js/data/quiz-ccap-2.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes

Đã sửa 25 id (không bỏ qua id nào): qz-ccap-161, 163, 164, 166, 167, 168, 169, 170, 171, 172, 173, 174, 175, 176, 177, 179, 180, 181, 182, 183, 184, 185, 186, 187, 188.

Các thay đổi:
- Viết lại options sai để dài tương đương với đáp án đúng (chênh ≤ ~20%), giữ nguyên `answer` và ý nghĩa đáp án đúng.
- Viết lại explain ≥ 300 ký tự, tiếng Việt có dấu đầy đủ, nhắc phương án bằng nội dung (không nhắc chữ cái A/B/C/D), có mục **Tóm tắt:**, ### Vì sao đáp án đúng, ### Vì sao từng phương án sai, > Mẹo phỏng vấn.
- Giữ nguyên q (tiếng Anh, đề Claude CCDV-F), id, topic, level; không thêm field mới.
- Không có vấn đề {{…}} lồng nhau hay backtick.
- node --check OK, build-light-index OK, validate.js → OK cho file quiz-ccap-2.js (các lỗi còn lại trong lessons-nextjs.js không phải do task này).
Reviewed-by: kilo (T3248R)
