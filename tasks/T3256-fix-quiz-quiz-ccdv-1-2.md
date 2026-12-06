# T3256 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ccdv-1.js (phần 2)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ccdv-1.js`
After: T3255

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ccdv-047: độ dài: đúng 102 ký tự, sai TB 57
- qz-ccdv-048: độ dài: đúng 94 ký tự, sai TB 45
- qz-ccdv-050: độ dài: đúng 48 ký tự, sai TB 30
- qz-ccdv-051: độ dài: đúng 99 ký tự, sai TB 53
- qz-ccdv-053: độ dài: đúng 70 ký tự, sai TB 39
- qz-ccdv-056: độ dài: đúng 110 ký tự, sai TB 70
- qz-ccdv-057: độ dài: đúng 131 ký tự, sai TB 50
- qz-ccdv-058: độ dài: đúng 102 ký tự, sai TB 62
- qz-ccdv-060: độ dài: đúng 106 ký tự, sai TB 66
- qz-ccdv-062: độ dài: đúng 82 ký tự, sai TB 51
- qz-ccdv-065: độ dài: đúng 95 ký tự, sai TB 43
- qz-ccdv-067: độ dài: đúng 90 ký tự, sai TB 42
- qz-ccdv-068: độ dài: đúng 77 ký tự, sai TB 31
- qz-ccdv-073: độ dài: đúng 47 ký tự, sai TB 25
- qz-ccdv-074: độ dài: đúng 64 ký tự, sai TB 29
- qz-ccdv-075: độ dài: đúng 56 ký tự, sai TB 27
- qz-ccdv-078: độ dài: đúng 90 ký tự, sai TB 57
- qz-ccdv-079: độ dài: đúng 107 ký tự, sai TB 56
- qz-ccdv-081: độ dài: đúng 111 ký tự, sai TB 48
- qz-ccdv-084: độ dài: đúng 90 ký tự, sai TB 52
- qz-ccdv-085: độ dài: đúng 92 ký tự, sai TB 47
- qz-ccdv-087: độ dài: đúng 116 ký tự, sai TB 62
- qz-ccdv-088: độ dài: đúng 80 ký tự, sai TB 46
- qz-ccdv-090: độ dài: đúng 83 ký tự, sai TB 41
- qz-ccdv-091: độ dài: đúng 129 ký tự, sai TB 75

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
`node --check js/data/quiz-ccdv-1.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes

Đã sửa 25 id trong js/data/quiz-ccdv-1.js:
- qz-ccdv-047, qz-ccdv-048, qz-ccdv-050, qz-ccdv-051, qz-ccdv-053, qz-ccdv-056, qz-ccdv-057, qz-ccdv-058, qz-ccdv-060, qz-ccdv-062, qz-ccdv-065, qz-ccdv-067, qz-ccdv-068, qz-ccdv-073, qz-ccdv-074, qz-ccdv-075, qz-ccdv-078, qz-ccdv-079, qz-ccdv-081, qz-ccdv-084, qz-ccdv-085, qz-ccdv-087, qz-ccdv-088, qz-ccdv-090, qz-ccdv-091

Các thay đổi cho mỗi id:
1. **Độ dài**: Viết lại các phương án SAI cho dài tương đương với phương án đúng (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy". Giữ nguyên phương án đúng và `answer`.
2. **Explain nhắc chữ cái**: Thay "Đáp án đúng: phương án X" bằng nhắc phương án bằng nội dung.
3. **Explain ngắn**: Viết lại explain ≥ 300 ký tự, bao gồm lý do đáp án đúng và lý do từng phương án sai.
4. Không thêm field mới, không đổi id, không xoá mục, không sửa file khác.

Validate: `node --check js/data/quiz-ccdv-1.js` OK, `node scripts/build-light-index.js` OK, `node scripts/validate.js` → `OK — không có lỗi.` Không commit.
Reviewed-by: kilo (T3256R)
