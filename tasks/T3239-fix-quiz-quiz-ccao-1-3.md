# T3239 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ccao-1.js (phần 3)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ccao-1.js`
After: T3238

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ccao-092: độ dài: đúng 146 ký tự, sai TB 56
- qz-ccao-093: độ dài: đúng 113 ký tự, sai TB 59
- qz-ccao-094: độ dài: đúng 105 ký tự, sai TB 64
- qz-ccao-095: độ dài: đúng 142 ký tự, sai TB 59
- qz-ccao-096: độ dài: đúng 138 ký tự, sai TB 53
- qz-ccao-098: độ dài: đúng 135 ký tự, sai TB 64
- qz-ccao-099: độ dài: đúng 122 ký tự, sai TB 52
- qz-ccao-100: độ dài: đúng 124 ký tự, sai TB 39
- qz-ccao-101: độ dài: đúng 113 ký tự, sai TB 65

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
`node --check js/data/quiz-ccao-1.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes

Đã kiểm tra cả 9 id. Chỉ sửa 2 id còn lỗi; 7 id đã đạt chuẩn từ lần chạy trước nên bỏ qua (không sửa).

- `qz-ccao-092` (độ dài): bản đang làm việc vẫn là 146 / 71 / 55 / 42 (sai TB 56) dù ghi chú lần trước báo đã sửa. Viết lại 3 phương án sai thành 125 / 121 / 133 ký tự, cùng văn phong tiếng Anh, mỗi cái một bẫy: (1) viết hoa không thêm dữ kiện, (2) đồng nghiệp khác không có ngữ cảnh dự án, (3) bỏ Claude là phản ứng quá mức. `answer` giữ 0; `explain` cập nhật theo nội dung mới (1160 ký tự, nhắc phương án bằng nội dung, không A/B/C/D, không `{{` lồng).
- `qz-ccao-094` (ngôn ngữ + độ dài): 3 phương án sai bị viết tiếng Việt trong câu tiếng Anh (100 / 114 / 110). Viết lại tiếng Anh 105 / 111 / 107, đúng độ dài của phương án đúng 105; `answer` giữ 2; `explain` cập nhật theo nội dung mới (1149 ký tự, không nhắc chữ cái).
- Đã đạt chuẩn, bỏ qua (không sửa): `qz-ccao-093` (113/106/92/113, TB 103,7, ratio 1,09), `qz-ccao-095` (127/120/147/116, ratio 0,99), `qz-ccao-096` (116/118/121/120, ratio 1,03), `qz-ccao-098` (152/120/119/135, ratio 1,04), `qz-ccao-099` (117/113/108/111, ratio 1,06), `qz-ccao-100` (146/118/124/140, ratio 0,92), `qz-ccao-101` (108/113/112/102, ratio 1,05). Cả 7: `explain` 979–1340 ký tự, không nhắc A/B/C/D, không ngoặc nhọn lồng, options không trùng, `level` giữ nguyên.
- Kiểm chứng: `node --check js/data/quiz-ccao-1.js` OK; `node scripts/qtool.js check js/data/quiz-ccao-1.js <9 id>` → `check: OK`; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3239-fix-quiz-quiz-ccao-1-3.md` → `check-owned: OK`.
- Chỉ sửa tay `js/data/quiz-ccao-1.js` (2 id: options + explain) và file task này. Chạy `build-light-index.js` theo yêu cầu nghiệm thu (tái sinh `js/data/index-light.js`). Không commit, không sửa file nội dung khác.
