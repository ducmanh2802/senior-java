# T3252 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ccap-2.js (phần 5)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ccap-2.js`
After: T3251

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ccap-300: độ dài: đúng 188 ký tự, sai TB 35
- qz-ccap-301: độ dài: đúng 126 ký tự, sai TB 42
- qz-ccap-303: độ dài: đúng 131 ký tự, sai TB 37
- qz-ccap-305: độ dài: đúng 157 ký tự, sai TB 47
- qz-ccap-306: độ dài: đúng 127 ký tự, sai TB 30
- qz-ccap-308: độ dài: đúng 144 ký tự, sai TB 46
- qz-ccap-309: độ dài: đúng 156 ký tự, sai TB 41
- qz-ccap-311: độ dài: đúng 100 ký tự, sai TB 45
- qz-ccap-312: độ dài: đúng 74 ký tự, sai TB 35
- qz-ccap-314: độ dài: đúng 112 ký tự, sai TB 32
- qz-ccap-315: độ dài: đúng 92 ký tự, sai TB 34
- qz-ccap-316: độ dài: đúng 74 ký tự, sai TB 25
- qz-ccap-317: độ dài: đúng 82 ký tự, sai TB 21
- qz-ccap-319: độ dài: đúng 77 ký tự, sai TB 30
- qz-ccap-320: độ dài: đúng 55 ký tự, sai TB 28
- qz-ccap-321: độ dài: đúng 68 ký tự, sai TB 12
- qz-ccap-322: độ dài: đúng 93 ký tự, sai TB 39
- qz-ccap-323: độ dài: đúng 96 ký tự, sai TB 25
- qz-ccap-325: độ dài: đúng 63 ký tự, sai TB 17
- qz-ccap-326: độ dài: đúng 68 ký tự, sai TB 26
- qz-ccap-327: độ dài: đúng 65 ký tự, sai TB 29
- qz-ccap-328: độ dài: đúng 62 ký tự, sai TB 27
- qz-ccap-329: độ dài: đúng 69 ký tự, sai TB 15
- qz-ccap-331: độ dài: đúng 49 ký tự, sai TB 32
- qz-ccap-332: độ dài: đúng 71 ký tự, sai TB 18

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

Sửa 24 id trong `js/data/quiz-ccap-2.js` (không bỏ qua id nào): qz-ccap-300, qz-ccap-301, qz-ccap-303, qz-ccap-305, qz-ccap-306, qz-ccap-308, qz-ccap-309, qz-ccap-311, qz-ccap-312, qz-ccap-314, qz-ccap-315, qz-ccap-316, qz-ccap-317, qz-ccap-319, qz-ccap-320, qz-ccap-321, qz-ccap-322, qz-ccap-323, qz-ccap-325, qz-ccap-326, qz-ccap-327, qz-ccap-328, qz-ccap-329, qz-ccap-331, qz-ccap-332.

Các thay đổi:
- q, options, explain viết lại tiếng Việt có dấu đầy đủ (giữ nguyên các thuật ngữ kỹ thuật kèm giải thích lần đầu xuất hiện cho dev ~4 năm chưa làm quen nhiều công nghệ).
- Viết lại phương án SAI cho dài tương đương với phương án đúng (chênh lệch ≤ ~20%), cụ thể, có bẫy; phương án đúng giữ nguyên `answer`, ý nghĩa và `level` không đổi.
- `explain` viết lại ≥ 300 ký tự: giải thích vì sao đáp án đúng và vì sao từng phương án sai, nhắc phương án bằng nội dung (không nhắc chữ cái A/B/C/D), kèm "Mẹo phỏng vấn".
- Không thêm field, không dùng backtick / `${` / `{{` lồng nhau trong template literal.
- Không sửa file khác, không sửa id ngoài danh sách.

Nghiệm thu: `node --check js/data/quiz-ccap-2.js` OK; `node scripts/qtool.js check js/data/quiz-ccap-2.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.` Không commit.
Reviewed-by: kilo (T3252R)
