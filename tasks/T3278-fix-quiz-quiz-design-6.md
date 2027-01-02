# T3278 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-design.js (phần 6)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-design.js`
After: T3277

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-banking-047: độ dài: đúng 71 ký tự, sai TB 19
- qz-scenario-031: độ dài: đúng 155 ký tự, sai TB 48
- qz-scenario-033: độ dài: đúng 231 ký tự, sai TB 31
- qz-scenario-034: độ dài: đúng 258 ký tự, sai TB 34
- qz-scenario-036: độ dài: đúng 273 ký tự, sai TB 29
- qz-scenario-037: độ dài: đúng 160 ký tự, sai TB 39
- qz-scenario-039: độ dài: đúng 183 ký tự, sai TB 22
- qz-scenario-040: độ dài: đúng 324 ký tự, sai TB 43
- qz-banking-048: độ dài: đúng 239 ký tự, sai TB 88
- qz-banking-049: độ dài: đúng 238 ký tự, sai TB 70
- qz-banking-051: độ dài: đúng 207 ký tự, sai TB 56
- qz-banking-052: độ dài: đúng 311 ký tự, sai TB 69
- qz-banking-053: độ dài: đúng 215 ký tự, sai TB 86
- qz-banking-055: độ dài: đúng 158 ký tự, sai TB 69
- qz-banking-056: độ dài: đúng 221 ký tự, sai TB 53
- qz-banking-058: độ dài: đúng 115 ký tự, sai TB 68
- qz-banking-060: độ dài: đúng 118 ký tự, sai TB 61
- qz-banking-061: độ dài: đúng 179 ký tự, sai TB 47
- qz-banking-063: độ dài: đúng 133 ký tự, sai TB 71
- qz-banking-064: độ dài: đúng 101 ký tự, sai TB 54
- qz-banking-067: độ dài: đúng 117 ký tự, sai TB 44; explain nhắc chữ cái
- qz-scenario-043: độ dài: đúng 115 ký tự, sai TB 67
- qz-scenario-045: độ dài: đúng 161 ký tự, sai TB 46
- qz-scenario-046: explain nhắc chữ cái
- qz-scenario-047: độ dài: đúng 188 ký tự, sai TB 45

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

Notes: Đã sửa 13 id (giữ answer/level, không thêm field, không backtick/${):
qz-scenario-034, -036, -037, -040, -043; qz-banking-053, -055, -058, -060, -063, -064, -067; qz-scenario-046 (chỉ sửa explain letter, giữ options).
Bỏ qua 12 id vì nội dung hiện tại đã cân bằng/đạt chuẩn (không phải lỗi thật): qz-banking-047, -048, -049, -051, -052, -056, -061; qz-scenario-031, -033, -039, -045, -047.
Kết quả: node --check OK; node scripts/build-light-index.js OK; node scripts/validate.js -> OK — không có lỗi.; node scripts/qtool.js check js/data/quiz-design.js -> OK; node scripts/check-owned.js tasks/T3278-fix-quiz-quiz-design-6.md -> OK. Không commit.
