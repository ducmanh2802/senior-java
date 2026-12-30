# T3268 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-claude.js (phần 4)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-claude.js`
After: T3267

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-claude-082: độ dài: đúng 147 ký tự, sai TB 58
- qz-claude-083: độ dài: đúng 155 ký tự, sai TB 59
- qz-claude-084: độ dài: đúng 125 ký tự, sai TB 50
- qz-claude-085: độ dài: đúng 119 ký tự, sai TB 52
- qz-claude-086: độ dài: đúng 174 ký tự, sai TB 42
- qz-claude-087: độ dài: đúng 160 ký tự, sai TB 38
- qz-claude-089: độ dài: đúng 190 ký tự, sai TB 60
- qz-claude-090: độ dài: đúng 187 ký tự, sai TB 60
- qz-claude-091: độ dài: đúng 142 ký tự, sai TB 48
- qz-claude-092: độ dài: đúng 151 ký tự, sai TB 45
- qz-claude-094: độ dài: đúng 123 ký tự, sai TB 52
- qz-claude-095: độ dài: đúng 154 ký tự, sai TB 46
- qz-claude-096: độ dài: đúng 131 ký tự, sai TB 56
- qz-claude-097: độ dài: đúng 162 ký tự, sai TB 55
- qz-claude-099: độ dài: đúng 148 ký tự, sai TB 48
- qz-claude-100: độ dài: đúng 167 ký tự, sai TB 43
- qz-claude-102: độ dài: đúng 121 ký tự, sai TB 60
- qz-claude-103: độ dài: đúng 157 ký tự, sai TB 80
- qz-claude-104: độ dài: đúng 192 ký tự, sai TB 56
- qz-claude-106: độ dài: đúng 166 ký tự, sai TB 64
- qz-claude-107: độ dài: đúng 197 ký tự, sai TB 45
- qz-claude-108: độ dài: đúng 201 ký tự, sai TB 58
- qz-claude-110: độ dài: đúng 177 ký tự, sai TB 55
- qz-claude-111: độ dài: đúng 119 ký tự, sai TB 58
- qz-claude-112: độ dài: đúng 143 ký tự, sai TB 50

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
`node --check js/data/quiz-claude.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
Đã sửa độ dài phương án cho cả 25 id: qz-claude-082, 083, 084, 085, 086, 087, 089, 090, 091, 092, 094, 095, 096, 097, 099, 100, 102, 103, 104, 106, 107, 108, 110, 111, 112; giữ nguyên `answer`, viết lại phương án sai dài tương đương phương án đúng (lệch ≤ 20%) và cập nhật `explain` khớp nội dung mới (kèm qz-claude-092). Không có id nào bị bỏ qua. `node scripts/check-owned.js tasks/T3268-fix-quiz-quiz-claude-4.md` → OK. Lưu ý: `node scripts/validate.js` còn báo lỗi ở `js/data/sdlc.js` (sdlc-014) của task khác đang dở; file sở hữu `js/data/quiz-claude.js` không có lỗi.
