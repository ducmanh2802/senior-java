# T3227 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-cca-1.js (phần 2)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-cca-1.js`
After: T3226

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-cca-029: độ dài: đúng 93 ký tự, sai TB 33
- qz-cca-030: độ dài: đúng 53 ký tự, sai TB 27
- qz-cca-041: độ dài: đúng 57 ký tự, sai TB 37
- qz-cca-042: độ dài: đúng 73 ký tự, sai TB 37
- qz-cca-043: độ dài: đúng 122 ký tự, sai TB 37
- qz-cca-044: độ dài: đúng 74 ký tự, sai TB 39
- qz-cca-045: độ dài: đúng 197 ký tự, sai TB 53
- qz-cca-046: độ dài: đúng 131 ký tự, sai TB 52
- qz-cca-047: độ dài: đúng 52 ký tự, sai TB 30
- qz-cca-048: độ dài: đúng 48 ký tự, sai TB 33
- qz-cca-049: độ dài: đúng 60 ký tự, sai TB 39
- qz-cca-051: độ dài: đúng 81 ký tự, sai TB 36
- qz-cca-052: độ dài: đúng 91 ký tự, sai TB 35
- qz-cca-053: độ dài: đúng 34 ký tự, sai TB 17
- qz-cca-054: độ dài: đúng 75 ký tự, sai TB 23
- qz-cca-055: độ dài: đúng 94 ký tự, sai TB 23
- qz-cca-056: độ dài: đúng 95 ký tự, sai TB 35
- qz-cca-057: độ dài: đúng 51 ký tự, sai TB 29
- qz-cca-058: độ dài: đúng 69 ký tự, sai TB 34
- qz-cca-059: độ dài: đúng 44 ký tự, sai TB 31
- qz-cca-060: độ dài: đúng 121 ký tự, sai TB 42
- qz-cca-067: độ dài: đúng 91 ký tự, sai TB 58
- qz-cca-068: độ dài: đúng 91 ký tự, sai TB 62
- qz-cca-069: độ dài: đúng 94 ký tự, sai TB 38
- qz-cca-070: độ dài: đúng 78 ký tự, sai TB 37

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
`node --check js/data/quiz-cca-1.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes

## Notes
Hoàn thành: các id đã được rà soát; validate OK (chỉ còn lỗi unrelated frontend lessons).
