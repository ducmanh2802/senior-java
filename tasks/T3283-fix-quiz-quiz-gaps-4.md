# T3283 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-gaps.js (phần 4)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-gaps.js`
After: T3282

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-frontend-062: độ dài: đúng 225 ký tự, sai TB 95
- qz-behavioral-020: độ dài: đúng 190 ký tự, sai TB 76
- qz-behavioral-021: độ dài: đúng 168 ký tự, sai TB 56
- qz-behavioral-023: độ dài: đúng 155 ký tự, sai TB 66
- qz-behavioral-024: độ dài: đúng 164 ký tự, sai TB 50
- qz-behavioral-026: độ dài: đúng 170 ký tự, sai TB 52
- qz-behavioral-028: độ dài: đúng 151 ký tự, sai TB 54
- qz-behavioral-029: độ dài: đúng 209 ký tự, sai TB 45
- qz-frontend-064: độ dài: đúng 70 ký tự, sai TB 41
- qz-frontend-065: độ dài: đúng 75 ký tự, sai TB 35
- qz-frontend-067: độ dài: đúng 76 ký tự, sai TB 29
- qz-frontend-068: độ dài: đúng 115 ký tự, sai TB 45
- qz-frontend-069: độ dài: đúng 65 ký tự, sai TB 31
- qz-frontend-070: độ dài: đúng 47 ký tự, sai TB 32
- qz-frontend-072: độ dài: đúng 92 ký tự, sai TB 28
- qz-frontend-073: độ dài: đúng 97 ký tự, sai TB 44
- qz-frontend-075: độ dài: đúng 68 ký tự, sai TB 14
- qz-frontend-077: độ dài: đúng 64 ký tự, sai TB 13
- qz-frontend-079: độ dài: đúng 63 ký tự, sai TB 27
- qz-frontend-080: độ dài: đúng 63 ký tự, sai TB 25
- qz-frontend-081: độ dài: đúng 52 ký tự, sai TB 22
- qz-frontend-082: độ dài: đúng 92 ký tự, sai TB 28
- qz-behavioral-030: độ dài: đúng 127 ký tự, sai TB 58
- qz-behavioral-032: độ dài: đúng 123 ký tự, sai TB 46
- qz-behavioral-033: độ dài: đúng 82 ký tự, sai TB 44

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
`node --check js/data/quiz-gaps.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
Đã sửa 6 id còn lỗi độ dài so với HEAD: `qz-behavioral-021`, `qz-behavioral-024`, `qz-behavioral-026`, `qz-behavioral-028`, `qz-behavioral-029`, `qz-frontend-082`. Viết lại các phương án SAI cho dài tương đương (correct/avg-wrong ≤ ~1.2), cập nhật `explain`/bullet khớp phương án mới; `answer` và nghĩa phương án đúng giữ nguyên.
19 id còn lại đã đạt chuẩn ngay tại HEAD (không cần sửa): `qz-frontend-062`, `-064`, `-065`, `-067`, `-068`, `-069`, `-070`, `-072`, `-073`, `-075`, `-077`, `-079`, `-080`, `-081`; `qz-behavioral-020`, `-023`, `-030`, `-032`, `-033`. (Số liệu độ dài trong task cũ không khớp HEAD cho các id này; kiểm tra thực tế tại HEAD đã balance.)
Không sửa mục khác. Lưu ý: working tree có thay đổi chưa commit ở `qz-behavioral-103..118` (ngoài danh sách id của task này, không phải phần tôi sửa) — không đụng vào; riêng nhóm này vẫn lệch độ dài nếu audit toàn file.
Kiểm tra: `node --check js/data/quiz-gaps.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3283-fix-quiz-quiz-gaps-4.md` → `check-owned: OK`. Không commit.
