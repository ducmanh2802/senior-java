# T3264 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ckad-2.js (phần 1)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ckad-2.js`
After: T3152

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ckad-042: độ dài: đúng 51 ký tự, sai TB 34
- qz-ckad-047: độ dài: đúng 63 ký tự, sai TB 30
- qz-ckad-048: độ dài: đúng 49 ký tự, sai TB 31
- qz-ckad-054: độ dài: đúng 56 ký tự, sai TB 19
- qz-ckad-056: độ dài: đúng 81 ký tự, sai TB 31
- qz-ckad-058: độ dài: đúng 56 ký tự, sai TB 24
- qz-ckad-060: độ dài: đúng 60 ký tự, sai TB 29
- qz-ckad-065: độ dài: đúng 31 ký tự, sai TB 21
- qz-ckad-066: độ dài: đúng 36 ký tự, sai TB 15
- qz-ckad-067: độ dài: đúng 77 ký tự, sai TB 22
- qz-ckad-070: độ dài: đúng 109 ký tự, sai TB 51
- qz-ckad-071: độ dài: đúng 55 ký tự, sai TB 29
- qz-ckad-072: độ dài: đúng 67 ký tự, sai TB 28
- qz-ckad-075: độ dài: đúng 59 ký tự, sai TB 36
- qz-ckad-077: độ dài: đúng 63 ký tự, sai TB 27
- qz-ckad-079: độ dài: đúng 81 ký tự, sai TB 24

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
`node --check js/data/quiz-ckad-2.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
Đã sửa 16 id (lỗi độ dài: viết lại các phương án SAI cho dài tương đương đáp án đúng, chênh ≤ ~20%, cụ thể, có bẫy; giữ nguyên `answer` và nghĩa đáp án đúng; cập nhật `explain` nhắc phương án bằng NỘI DUNG, không dùng A/B/C/D; tránh `{{ }}` lồng ngoặc nhọn):
- 042, 047, 048, 054, 056: đã có người sửa trước (lần chạy gián đoạn); giữ nguyên, chỉ tinh chỉnh 056 (kéo dài 2 phương án sai còn ngắn) và đồng bộ explain.
- 058, 060, 065, 066, 067, 070, 071, 072, 075, 077, 079: viết lại options + explain.
Đã kiểm: `node --check` OK; số id giữ nguyên 40 (041–080); mọi `answer` không đổi; explain ≥ 300 ký tự và cân bằng `{{`/`}}`.
`node scripts/qtool.js check js/data/quiz-ckad-2.js` → OK (6 lỗi còn lại thuộc file KHÁC: `lessons-nextjs.js` untracked của agent khác, không phải file này).
`node scripts/validate.js` vẫn báo lỗi ở `lessons-nextjs.js` (bài track "frontend" nằm sai file) — đây là file untracked của agent khác, KHÔNG thuộc quyền task này (AGENTS.md mục 3); `bash scripts/verify-staged.sh HEAD` → OK, xác nhận thay đổi của task không tạo lỗi. Đã chạy `node scripts/build-light-index.js`.
Reviewed-by: kilo (T3264R)
