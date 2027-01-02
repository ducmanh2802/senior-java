# T3247 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ccap-1.js (phần 4)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ccap-1.js`
After: T3246

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ccap-389: độ dài: đúng 84 ký tự, sai TB 37
- qz-ccap-391: độ dài: đúng 118 ký tự, sai TB 41
- qz-ccap-392: độ dài: đúng 113 ký tự, sai TB 45
- qz-ccap-394: độ dài: đúng 104 ký tự, sai TB 26
- qz-ccap-395: độ dài: đúng 117 ký tự, sai TB 46
- qz-ccap-396: độ dài: đúng 124 ký tự, sai TB 44
- qz-ccap-398: độ dài: đúng 88 ký tự, sai TB 42
- qz-ccap-399: độ dài: đúng 98 ký tự, sai TB 37
- qz-ccap-401: độ dài: đúng 126 ký tự, sai TB 37
- qz-ccap-402: độ dài: đúng 68 ký tự, sai TB 18
- qz-ccap-403: độ dài: đúng 100 ký tự, sai TB 36
- qz-ccap-405: độ dài: đúng 109 ký tự, sai TB 54
- qz-ccap-406: độ dài: đúng 83 ký tự, sai TB 38
- qz-ccap-407: độ dài: đúng 145 ký tự, sai TB 35
- qz-ccap-409: độ dài: đúng 119 ký tự, sai TB 30
- qz-ccap-410: độ dài: đúng 101 ký tự, sai TB 43
- qz-ccap-413: độ dài: đúng 95 ký tự, sai TB 30
- qz-ccap-416: độ dài: đúng 87 ký tự, sai TB 24
- qz-ccap-417: độ dài: đúng 74 ký tự, sai TB 35
- qz-ccap-418: độ dài: đúng 145 ký tự, sai TB 36
- qz-ccap-420: độ dài: đúng 77 ký tự, sai TB 48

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
`node --check js/data/quiz-ccap-1.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
- Đã sửa độ dài cho toàn bộ 21 id trong danh sách (gồm cả qz-ccap-389 — câu này ở HEAD đúng 84 ký tự, sai trung bình ~90 sau lần trước nhưng lần sửa trước lại làm sai quá dài; nay giữ nguyên phương án đúng của HEAD và viết lại cả 3 phương án sai): qz-ccap-389, 391, 392, 394, 395, 396, 398, 399, 401, 402, 403, 405, 406, 407, 409, 410, 413, 416, 417, 418, 420.
- Với mỗi câu: giữ nguyên **nguyên văn phương án đúng** của HEAD, `answer`, `q`, `level`, `multi`; chỉ viết lại 3 phương án sai cho dài tương đương (tỉ lệ đáp án đúng / trung bình sai 0,88–1,13; từng phương án sai / đáp án đúng 0,84–1,18), cùng văn phong, giữ ý bẫy hiểu nhầm; options không trùng.
- Explain: cập nhật bullet cho khớp phương án mới (qz-ccap-398 đổi bullet ngưỡng 0 thành "mọi việc đều phải chờ người duyệt, hàng chờ nghẽn…"; qz-ccap-403 bỏ chữ "output" ở bullet cuối); các explain đều nhắc phương án bằng nội dung, không nhắc chữ cái, không backtick, không `${`, ≥ 300 ký tự.
- Sửa lại thụt lề `options:`/`explain:` của các mục bị lần chạy trước để lệch 4 space về 2 space chuẩn.
- Kiểm chứng: `node --check js/data/quiz-ccap-1.js` OK; `node scripts/build-light-index.js` chạy; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3247-fix-quiz-quiz-ccap-1-4.md` → `check-owned: OK`.
