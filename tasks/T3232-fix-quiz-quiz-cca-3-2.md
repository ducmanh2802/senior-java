# T3232 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-cca-3.js (phần 2)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-cca-3.js`
After: T3231

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ccap-034: độ dài: đúng 50 ký tự, sai TB 24
- qz-ccap-035: độ dài: đúng 24 ký tự, sai TB 10
- qz-ccap-036: độ dài: đúng 90 ký tự, sai TB 46
- qz-ccap-037: độ dài: đúng 65 ký tự, sai TB 27
- qz-ccap-038: độ dài: đúng 40 ký tự, sai TB 10
- qz-ccap-039: độ dài: đúng 33 ký tự, sai TB 21
- qz-ccap-040: độ dài: đúng 92 ký tự, sai TB 29
- qz-ccap-041: độ dài: đúng 141 ký tự, sai TB 56
- qz-ccap-042: explain nhắc chữ cái
- qz-ccap-043: explain nhắc chữ cái
- qz-ccap-044: explain nhắc chữ cái
- qz-ccap-045: explain nhắc chữ cái
- qz-ccap-046: độ dài: đúng 123 ký tự, sai TB 51
- qz-ccap-047: độ dài: đúng 87 ký tự, sai TB 57
- qz-ccap-048: độ dài: đúng 114 ký tự, sai TB 64
- qz-ccap-049: độ dài: đúng 106 ký tự, sai TB 72
- qz-ccap-050: độ dài: đúng 106 ký tự, sai TB 53
- qz-ccap-051: độ dài: đúng 98 ký tự, sai TB 50
- qz-ccap-053: độ dài: đúng 92 ký tự, sai TB 61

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
`node --check js/data/quiz-cca-3.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
Đã sửa toàn bộ 19 id liệt kê trong js/data/quiz-cca-3.js (không ids bỏ qua):
- Độ dài phương án sai được viết lại dài tương đương với phương án đúng (chênh lệch ≤ ~20%, không trùng, answer và ý nghĩa giữ nguyên): qz-ccap-034, 035, 036, 037, 038, 039, 040, 041, 046, 047, 048, 049, 050, 051, 053. explain đã được xem lại cho khớp (nghĩa không đổi).
- Explain nhắc chữ cái (A/B/C/D) được viết lại nhắc phương án bằng nội dung: qz-ccap-042, 043, 044, 045.
Không thêm field, không đổi id, không sửa câu khác, không sửa file khác. node --check OK; qtool check OK; node scripts/build-light-index.js OK; validate.js không báo lỗi nào về quiz-cca-3.js (các LỖI còn lại là lessons-nextjs.js của agent khác, không thuộc quyền sở hữu task này).
Reviewed-by: kilo (T3232R)
