# T3284 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-gaps.js (phần 5)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-gaps.js`
After: T3283

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-behavioral-035: độ dài: đúng 129 ký tự, sai TB 41
- qz-behavioral-036: độ dài: đúng 101 ký tự, sai TB 43
- qz-behavioral-037: độ dài: đúng 93 ký tự, sai TB 30
- qz-behavioral-038: độ dài: đúng 105 ký tự, sai TB 50
- qz-behavioral-039: độ dài: đúng 93 ký tự, sai TB 41
- qz-frontend-084: độ dài: đúng 94 ký tự, sai TB 58
- qz-frontend-086: độ dài: đúng 97 ký tự, sai TB 48
- qz-frontend-088: độ dài: đúng 151 ký tự, sai TB 63
- qz-frontend-089: độ dài: đúng 205 ký tự, sai TB 49
- qz-frontend-091: độ dài: đúng 165 ký tự, sai TB 53
- qz-frontend-092: độ dài: đúng 225 ký tự, sai TB 63
- qz-behavioral-040: độ dài: đúng 148 ký tự, sai TB 63
- qz-behavioral-042: độ dài: đúng 186 ký tự, sai TB 75; explain nhắc chữ cái
- qz-behavioral-044: độ dài: đúng 188 ký tự, sai TB 77
- qz-behavioral-046: độ dài: đúng 184 ký tự, sai TB 83
- qz-behavioral-047: độ dài: đúng 250 ký tự, sai TB 57
- qz-behavioral-048: explain nhắc chữ cái
- qz-behavioral-049: độ dài: đúng 219 ký tự, sai TB 58
- qz-frontend-095: độ dài: đúng 124 ký tự, sai TB 75
- qz-frontend-096: độ dài: đúng 106 ký tự, sai TB 48
- qz-frontend-097: độ dài: đúng 120 ký tự, sai TB 56
- qz-frontend-098: độ dài: đúng 196 ký tự, sai TB 61
- qz-frontend-102: độ dài: đúng 159 ký tự, sai TB 72
- qz-frontend-103: độ dài: đúng 200 ký tự, sai TB 60
- qz-frontend-105: độ dài: đúng 134 ký tự, sai TB 64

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

Đã sửa 12 id (chỉ phương án SAI + explain tương ứng, answer/level/q giữ nguyên):
qz-frontend-086, 088, 089, 091, 092, 095, 096, 097, 098, 102, 103, 105. Sau sửa, tỷ lệ độ dài đáp án đúng / TB sai nằm trong 1.01–1.19; explain ≥ 1280 ký tự; không nhắc chữ cái lựa chọn (095/096 chỉ còn A/B là tên khách hàng trong scenario, không phải label phương án).

Đã bỏ qua vì đã đạt chuẩn (đã có sửa trước đó/đã trong HEAD, không phải lỗi còn lại): qz-behavioral-035, 036, 037, 038, 039, 040, 042, 044, 046, 047, 049, qz-frontend-084 (tỷ lệ 0.91–1.22, explain không nhắc chữ cái lựa chọn).

qz-behavioral-048: explain đã dùng nội dung phương án (không còn A/B/C/D); độ dài phương án sai vẫn ngắn hơn đáp án đúng (~2.05) nhưng id này chỉ ghi lỗi explain, nên chưa sửa options theo luật "chỉ sửa đúng lỗi đó".

Kiểm tra: `node --check js/data/quiz-gaps.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3284-fix-quiz-quiz-gaps-5.md` → `check-owned: OK (js/data/quiz-gaps.js)`. Không commit, không sửa file khác.
