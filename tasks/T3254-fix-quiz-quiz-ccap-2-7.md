# T3254 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ccap-2.js (phần 7)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ccap-2.js`
After: T3253

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ccap-365: độ dài: đúng 74 ký tự, sai TB 22
- qz-ccap-366: độ dài: đúng 121 ký tự, sai TB 17
- qz-ccap-367: độ dài: đúng 89 ký tự, sai TB 25
- qz-ccap-369: độ dài: đúng 91 ký tự, sai TB 23
- qz-ccap-370: độ dài: đúng 93 ký tự, sai TB 16
- qz-ccap-371: độ dài: đúng 108 ký tự, sai TB 29
- qz-ccap-373: độ dài: đúng 125 ký tự, sai TB 32
- qz-ccap-375: độ dài: đúng 73 ký tự, sai TB 17
- qz-ccap-378: độ dài: đúng 152 ký tự, sai TB 21
- qz-ccap-379: độ dài: đúng 83 ký tự, sai TB 29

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
- Đã sửa độ dài phương án (viết lại 3 phương án sai cho dài tương đương phương án đúng, giữ nguyên answer và ý nghĩa phương án đúng; cập nhật explain khớp nội dung phương án mới):
  qz-ccap-365, qz-ccap-366, qz-ccap-367, qz-ccap-369, qz-ccap-370, qz-ccap-371, qz-ccap-373, qz-ccap-375, qz-ccap-378, qz-ccap-379.
- Không có id nào bỏ qua (cả 10 id đều có lỗi độ dài theo HEAD).
- Kiểm tra: `node --check js/data/quiz-ccap-2.js` OK; `node scripts/build-light-index.js` OK; `node scripts/qtool.js check js/data/quiz-ccap-2.js ...` → OK cho file này; `node scripts/check-owned.js tasks/T3254-fix-quiz-quiz-ccap-2-7.md` → OK. Lưu ý: `node scripts/validate.js` lúc chạy còn lỗi 15 mục ở `js/data/sdlc.js` (sdlc-014 do agent khác đang sửa, không thuộc file này; validate không báo lỗi nào ở quiz-ccap-2.js).
