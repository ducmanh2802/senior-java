# T3249 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ccap-2.js (phần 2)

Status: TODO
Agent: kilo
Owns: `js/data/quiz-ccap-2.js`
After: T3248

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ccap-189: độ dài: đúng 55 ký tự, sai TB 29; explain ngắn 182 ký tự
- qz-ccap-190: độ dài: đúng 42 ký tự, sai TB 17; explain ngắn 194 ký tự
- qz-ccap-191: độ dài: đúng 48 ký tự, sai TB 17
- qz-ccap-192: độ dài: đúng 74 ký tự, sai TB 32
- qz-ccap-194: độ dài: đúng 48 ký tự, sai TB 34
- qz-ccap-195: độ dài: đúng 52 ký tự, sai TB 18
- qz-ccap-196: độ dài: đúng 78 ký tự, sai TB 15
- qz-ccap-198: độ dài: đúng 65 ký tự, sai TB 27
- qz-ccap-199: độ dài: đúng 63 ký tự, sai TB 18
- qz-ccap-200: độ dài: đúng 83 ký tự, sai TB 27
- qz-ccap-202: độ dài: đúng 69 ký tự, sai TB 23
- qz-ccap-203: độ dài: đúng 63 ký tự, sai TB 20
- qz-ccap-205: độ dài: đúng 63 ký tự, sai TB 25
- qz-ccap-206: độ dài: đúng 47 ký tự, sai TB 27
- qz-ccap-209: độ dài: đúng 60 ký tự, sai TB 21
- qz-ccap-210: độ dài: đúng 75 ký tự, sai TB 25
- qz-ccap-213: độ dài: đúng 65 ký tự, sai TB 28
- qz-ccap-214: độ dài: đúng 61 ký tự, sai TB 23
- qz-ccap-215: độ dài: đúng 45 ký tự, sai TB 29
- qz-ccap-216: độ dài: đúng 49 ký tự, sai TB 15
- qz-ccap-218: độ dài: đúng 66 ký tự, sai TB 20
- qz-ccap-219: độ dài: đúng 63 ký tự, sai TB 17
- qz-ccap-220: độ dài: đúng 52 ký tự, sai TB 21
- qz-ccap-223: độ dài: đúng 115 ký tự, sai TB 66
- qz-ccap-224: độ dài: đúng 141 ký tự, sai TB 83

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
