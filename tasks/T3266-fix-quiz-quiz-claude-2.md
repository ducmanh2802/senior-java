# T3266 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-claude.js (phần 2)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-claude.js`
After: T3265

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-claude-029: độ dài: đúng 112 ký tự, sai TB 27
- qz-claude-030: độ dài: đúng 83 ký tự, sai TB 32; explain ngắn 90 ký tự
- qz-claude-031: độ dài: đúng 95 ký tự, sai TB 34; explain ngắn 113 ký tự
- qz-claude-032: độ dài: đúng 54 ký tự, sai TB 15; explain ngắn 116 ký tự
- qz-claude-033: độ dài: đúng 64 ký tự, sai TB 21; explain ngắn 82 ký tự
- qz-claude-034: độ dài: đúng 58 ký tự, sai TB 18; explain ngắn 96 ký tự
- qz-claude-035: độ dài: đúng 102 ký tự, sai TB 38
- qz-claude-036: độ dài: đúng 43 ký tự, sai TB 20; explain ngắn 77 ký tự
- qz-claude-037: độ dài: đúng 71 ký tự, sai TB 19; explain ngắn 105 ký tự
- qz-claude-038: độ dài: đúng 37 ký tự, sai TB 19; explain ngắn 105 ký tự
- qz-claude-039: độ dài: đúng 82 ký tự, sai TB 34; explain ngắn 96 ký tự
- qz-claude-040: độ dài: đúng 64 ký tự, sai TB 20; explain ngắn 87 ký tự
- qz-claude-041: độ dài: đúng 74 ký tự, sai TB 8; explain ngắn 74 ký tự
- qz-claude-042: độ dài: đúng 68 ký tự, sai TB 28; explain ngắn 113 ký tự
- qz-claude-043: độ dài: đúng 41 ký tự, sai TB 22; explain ngắn 74 ký tự
- qz-claude-044: độ dài: đúng 91 ký tự, sai TB 25; explain ngắn 101 ký tự
- qz-claude-045: độ dài: đúng 72 ký tự, sai TB 19; explain ngắn 86 ký tự
- qz-claude-046: độ dài: đúng 51 ký tự, sai TB 18; explain ngắn 90 ký tự
- qz-claude-047: độ dài: đúng 45 ký tự, sai TB 17; explain ngắn 60 ký tự
- qz-claude-048: độ dài: đúng 35 ký tự, sai TB 16; explain ngắn 86 ký tự
- qz-claude-049: độ dài: đúng 43 ký tự, sai TB 20; explain ngắn 62 ký tự
- qz-claude-050: độ dài: đúng 61 ký tự, sai TB 25; explain ngắn 63 ký tự
- qz-claude-051: độ dài: đúng 44 ký tự, sai TB 28; explain ngắn 65 ký tự
- qz-claude-052: độ dài: đúng 119 ký tự, sai TB 40
- qz-claude-053: độ dài: đúng 45 ký tự, sai TB 22; explain ngắn 71 ký tự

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

Đã sửa 25 câu trong js/data/quiz-claude.js: qz-claude-029, 030, 031, 032, 033, 034, 035, 036, 037, 038, 039, 040, 041, 042, 043, 044, 045, 046, 047, 048, 049, 050, 051, 052, 053.
- Mỗi câu: giữ nguyên id/topic/level/answer, chỉ viết lại q, options, explain.
- Các phương án SAI được viết lại dài tương đương phương án đúng (chênh lệch ≤ ~20%) để loại lỗi đoán theo độ dài.
- explain viết lại ≥ 300 ký tự, nêu lý do đáp án đúng và lý do từng phương án sai bằng nội dung (không nhắc chữ A/B/C/D).
- Tiếng Việt có dấu đầy đủ, không backtick, không `${`, không {{ }} lồng nhau, options không trùng.
- node --check OK; build-light-index OK; validate.js → OK — không có lỗi. Không commit.
Reviewed-by: kilo (T3266R)
