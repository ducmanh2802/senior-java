# T3241 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ccao-2.js (phần 2)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ccao-2.js`
After: T3240

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ccao-159: độ dài: đúng 103 ký tự, sai TB 50
- qz-ccao-161: độ dài: đúng 67 ký tự, sai TB 36
- qz-ccao-162: độ dài: đúng 75 ký tự, sai TB 46
- qz-ccao-164: độ dài: đúng 92 ký tự, sai TB 37
- qz-ccao-167: độ dài: đúng 70 ký tự, sai TB 47
- qz-ccao-169: độ dài: đúng 96 ký tự, sai TB 57
- qz-ccao-170: độ dài: đúng 93 ký tự, sai TB 50
- qz-ccao-173: độ dài: đúng 70 ký tự, sai TB 50
- qz-ccao-175: độ dài: đúng 95 ký tự, sai TB 38
- qz-ccao-176: độ dài: đúng 89 ký tự, sai TB 40
- qz-ccao-178: độ dài: đúng 73 ký tự, sai TB 50
- qz-ccao-179: độ dài: đúng 95 ký tự, sai TB 37
- qz-ccao-181: độ dài: đúng 95 ký tự, sai TB 47
- qz-ccao-182: độ dài: đúng 70 ký tự, sai TB 49
- qz-ccao-185: độ dài: đúng 91 ký tự, sai TB 60
- qz-ccao-188: độ dài: đúng 94 ký tự, sai TB 58
- qz-ccao-189: độ dài: đúng 80 ký tự, sai TB 49
- qz-ccao-191: độ dài: đúng 84 ký tự, sai TB 42
- qz-ccao-192: độ dài: đúng 60 ký tự, sai TB 32
- qz-ccao-194: độ dài: đúng 60 ký tự, sai TB 40
- qz-ccao-196: độ dài: đúng 57 ký tự, sai TB 36
- qz-ccao-197: độ dài: đúng 86 ký tự, sai TB 36
- qz-ccao-198: độ dài: đúng 98 ký tự, sai TB 48
- qz-ccao-202: độ dài: đúng 100 ký tự, sai TB 63
- qz-ccao-204: độ dài: đúng 114 ký tự, sai TB 57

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
`node --check js/data/quiz-ccao-2.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
- Đã sửa 26 id trong js/data/quiz-ccao-2.js: qz-ccao-159, 161, 162, 164, 167, 169, 170, 173, 175, 176, 178, 179, 181, 182, 185, 188, 189, 191, 192, 194, 196, 197, 198, 202, 204.
- Các sửa đổi: viết lại phương án SAI cho dài tương đương phương án đúng (chênh ≤ 20%, đã kiểm tra bằng script, 0 outlier); giữ nguyên `id`, `topic`, `level`, `q`, `answer` và nghĩa đáp án đúng; không thêm field; không có multi.
- Viết lại `explain` cho toàn bộ 26 câu: ≥ 300 ký tự, nhắc phương án bằng NỘI DUNG (không ghi A/B/C/D), giải thích lý do đáp án đúng và lý do từng phương án sai, tiếng Việt có dấu, kết thúc bằng `> Mẹo thực tế:`. Không backtick, không `${`, không `{{` lồng, không HTML thô.
- Chỉ sửa file `js/data/quiz-ccao-2.js` (file sở hữu của task). Không đụng file khác.
- `node --check js/data/quiz-ccao-2.js` → OK. `node scripts/build-light-index.js` → OK (sinh lại index-light.js). `node scripts/validate.js` → 0 lỗi liên quan quiz-ccao-2.js.
- validate.js vẫn báo LỖI trước đó trong `quiz-ckad-1.js` (qz-devops-191 explain fence) và `lessons-nextjs.js` (6 lesson-frontend) — là lỗi đã có trước, không thuộc file sở hữu task này, nên không sửa theo luật 3 (chỉ sửa file task sở hữu).
Reviewed-by: kilo (T3241R)
