# T3272 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-claude.js (phần 8)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-claude.js`
After: T3271

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-claude-210: độ dài: đúng 140 ký tự, sai TB 19
- qz-claude-211: độ dài: đúng 148 ký tự, sai TB 36
- qz-claude-213: độ dài: đúng 78 ký tự, sai TB 28
- qz-claude-215: độ dài: đúng 156 ký tự, sai TB 26
- qz-claude-217: độ dài: đúng 119 ký tự, sai TB 42
- qz-claude-218: độ dài: đúng 115 ký tự, sai TB 31
- qz-claude-220: độ dài: đúng 115 ký tự, sai TB 33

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

- Đã sửa 6 id: `qz-claude-210`, `qz-claude-211`, `qz-claude-213`, `qz-claude-215`, `qz-claude-217`, `qz-claude-218`.
  Viết lại 3 phương án sai cho dài tương đương phương án đúng (chênh ≤ ~20%, correct không còn là "đáp án dài nhất" rõ rệt),
  giữ nguyên answer/nghĩa đáp án đúng; cập nhật phần "Vì sao các phương án khác sai" trong `explain` theo nội dung mới
  (không nhắc A/B/C/D, ≥ 300 ký tự, nêu rõ từng phương án sai).
- `qz-claude-220`: bỏ qua vì file hiện tại đã ở trạng thái đạt chuẩn (options 97/115/98/93, correct 115, avgWrong 96,
  explain 816, content-based, không nhắc chữ cái) — có lẽ từ lần chạy trước bị gián đoạn; không sửa thêm để tránh regress.
- Kiểm tra: `node --check js/data/quiz-claude.js` OK; `node scripts/build-light-index.js` OK;
  `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3272-fix-quiz-quiz-claude-8.md` → `check-owned: OK`.
- Không commit, không branch, không sửa file khác (chỉ `js/data/quiz-claude.js` và file task này).
- Lưu ý: file có 220 mục; 219 mục còn lại không sửa theo phạm vi task (chỉ 7 id được liệt kê).
