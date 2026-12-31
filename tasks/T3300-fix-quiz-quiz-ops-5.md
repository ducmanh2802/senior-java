# T3300 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ops.js (phần 5)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ops.js`
After: T3299

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-aws-030: độ dài: đúng 161 ký tự, sai TB 96
- qz-aws-031: độ dài: đúng 130 ký tự, sai TB 91
- qz-aws-032: độ dài: đúng 190 ký tự, sai TB 75
- qz-aws-034: độ dài: đúng 136 ký tự, sai TB 67
- qz-aws-035: độ dài: đúng 72 ký tự, sai TB 32
- qz-aws-037: độ dài: đúng 51 ký tự, sai TB 16
- qz-aws-038: độ dài: đúng 60 ký tự, sai TB 18
- qz-aws-039: độ dài: đúng 45 ký tự, sai TB 17
- qz-aws-040: độ dài: đúng 53 ký tự, sai TB 18
- qz-aws-042: độ dài: đúng 60 ký tự, sai TB 18
- qz-aws-043: độ dài: đúng 48 ký tự, sai TB 22
- qz-aws-047: độ dài: đúng 36 ký tự, sai TB 22
- qz-aws-048: độ dài: đúng 59 ký tự, sai TB 22
- qz-aws-049: độ dài: đúng 40 ký tự, sai TB 14
- qz-aws-050: độ dài: đúng 38 ký tự, sai TB 16
- qz-aws-052: độ dài: đúng 33 ký tự, sai TB 17
- qz-aws-054: độ dài: đúng 45 ký tự, sai TB 17
- qz-aws-074: độ dài: đúng 156 ký tự, sai TB 81
- qz-aws-056: độ dài: đúng 143 ký tự, sai TB 93
- qz-aws-057: độ dài: đúng 192 ký tự, sai TB 71
- qz-aws-058: độ dài: đúng 111 ký tự, sai TB 71
- qz-aws-060: độ dài: đúng 154 ký tự, sai TB 61
- qz-aws-061: độ dài: đúng 181 ký tự, sai TB 64
- qz-aws-062: độ dài: đúng 197 ký tự, sai TB 73
- qz-aws-063: độ dài: đúng 112 ký tự, sai TB 74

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
`node --check js/data/quiz-ops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
Đã sửa cả 25 id (không id nào báo nhầm): qz-aws-030, 031, 032, 034, 035, 037, 038, 039, 040, 042, 043, 047, 048, 049, 050, 052, 054, 074, 056, 057, 058, 060, 061, 062, 063.
- Cân bằng độ dài các phương án sai với phương án đúng (chênh ≤ ~20% cho từng câu), giữ nguyên `answer` và nghĩa phương án đúng; options không trùng.
- Viết lại explain cho khớp phương án mới; các explain ngắn (<300 ký tự) được mở rộng chi tiết (≥1200 ký tự), không nhắc chữ cái phương án.
- Đã chạy `node --check js/data/quiz-ops.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` → `OK — không có lỗi.`; `check-owned: OK`.
