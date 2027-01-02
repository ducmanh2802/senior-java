# T3275 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-design.js (phần 3)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-design.js`
After: T3274

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-design-033: độ dài: đúng 156 ký tự, sai TB 69
- qz-design-035: độ dài: đúng 224 ký tự, sai TB 83
- qz-design-038: độ dài: đúng 162 ký tự, sai TB 61
- qz-design-042: độ dài: đúng 137 ký tự, sai TB 87
- qz-design-047: độ dài: đúng 202 ký tự, sai TB 65
- qz-design-048: độ dài: đúng 264 ký tự, sai TB 62
- qz-architecture-021: độ dài: đúng 141 ký tự, sai TB 46
- qz-architecture-023: độ dài: đúng 111 ký tự, sai TB 39
- qz-architecture-024: độ dài: đúng 43 ký tự, sai TB 26
- qz-architecture-025: độ dài: đúng 50 ký tự, sai TB 21
- qz-architecture-026: độ dài: đúng 101 ký tự, sai TB 36
- qz-architecture-027: độ dài: đúng 87 ký tự, sai TB 42
- qz-architecture-029: độ dài: đúng 67 ký tự, sai TB 20
- qz-architecture-030: độ dài: đúng 60 ký tự, sai TB 7
- qz-architecture-031: độ dài: đúng 62 ký tự, sai TB 14
- qz-architecture-032: độ dài: đúng 55 ký tự, sai TB 24
- qz-architecture-033: độ dài: đúng 55 ký tự, sai TB 14
- qz-architecture-034: độ dài: đúng 59 ký tự, sai TB 13
- qz-architecture-035: độ dài: đúng 25 ký tự, sai TB 15
- qz-architecture-036: độ dài: đúng 34 ký tự, sai TB 20
- qz-architecture-037: độ dài: đúng 61 ký tự, sai TB 20
- qz-architecture-038: độ dài: đúng 48 ký tự, sai TB 14
- qz-architecture-040: độ dài: đúng 71 ký tự, sai TB 10
- qz-architecture-041: độ dài: đúng 174 ký tự, sai TB 42
- qz-architecture-042: độ dài: đúng 240 ký tự, sai TB 69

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
`node --check js/data/quiz-design.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
- Đã sửa độ dài phương án sai (chênh ≤ 20% so với phương án đúng, giữ nguyên `answer` và nghĩa phương án đúng) cho 24 id: qz-design-035, qz-design-038, qz-design-042, qz-design-047, qz-design-048, qz-architecture-021, 023, 024, 025, 026, 027, 029, 030, 031, 032, 033, 034, 035, 036, 037, 038, 040, 041, 042.
- Bỏ qua qz-design-033: các phương án hiện tại đều đã dài tương đương (144/156/155/139 ký tự) nên đã đạt chuẩn, không cần sửa.
- Đã viết lại explain ≥ 300 ký tự cho các câu architecture (021, 023, 025, 026, 027, 029, 030, 031, 032, 033, 034, 035, 036, 037, 038, 040) để giải thích vì sao đúng và vì sao từng phương án sai, nhắc phương án bằng nội dung; giữ explain cũ của các câu design và architecture 024/041/042 vì đã khớp nội dung phương án mới.
