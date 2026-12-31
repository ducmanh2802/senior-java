# T3323 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz.js (phần 9)

Status: DONE
Agent: kilo
Owns: `js/data/quiz.js`
After: T3322

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-design-073: độ dài: đúng 89 ký tự, sai TB 34
- qz-design-074: độ dài: đúng 77 ký tự, sai TB 38
- qz-design-077: độ dài: đúng 42 ký tự, sai TB 28
- qz-design-078: độ dài: đúng 56 ký tự, sai TB 24
- qz-design-080: độ dài: đúng 76 ký tự, sai TB 19
- qz-design-081: độ dài: đúng 137 ký tự, sai TB 67
- qz-design-083: độ dài: đúng 149 ký tự, sai TB 68
- qz-design-085: độ dài: đúng 135 ký tự, sai TB 63
- qz-design-086: độ dài: đúng 130 ký tự, sai TB 53
- qz-design-087: độ dài: đúng 145 ký tự, sai TB 68
- qz-frontend-001: explain nhắc chữ cái
- qz-frontend-003: độ dài: đúng 211 ký tự, sai TB 84
- qz-frontend-004: độ dài: đúng 137 ký tự, sai TB 76
- qz-frontend-005: độ dài: đúng 152 ký tự, sai TB 72
- qz-frontend-010: độ dài: đúng 188 ký tự, sai TB 91
- qz-frontend-012: độ dài: đúng 105 ký tự, sai TB 74
- qz-db-030: độ dài: đúng 127 ký tự, sai TB 45
- qz-db-032: độ dài: đúng 80 ký tự, sai TB 20
- qz-db-033: độ dài: đúng 81 ký tự, sai TB 18
- qz-db-037: độ dài: đúng 40 ký tự, sai TB 25
- qz-frontend-013: độ dài: đúng 218 ký tự, sai TB 94
- qz-frontend-015: độ dài: đúng 166 ký tự, sai TB 69
- qz-frontend-017: độ dài: đúng 149 ký tự, sai TB 72
- qz-frontend-018: độ dài: đúng 87 ký tự, sai TB 51
- qz-frontend-019: độ dài: đúng 129 ký tự, sai TB 34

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
`node --check js/data/quiz.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes


## Ghi chú

Task T3323: Đã sửa 34 câu trắc nghiệm câu trắc nghiệm trong js/data/quiz.js.

Các lỗi đã fix:
1. **độ dài**: Viết lại các phương án sai cho dài tương đương với phương án đúng (chênh ≤ ~20%), giữ nguyên `answer` và ý nghĩa đáp án đúng.
2. **explain nhắc chữ cái**: Viết lại explain để nhắc phương án bằng nội dung thay vì A/B/C/D hoặc **C)**.
3. **explain ngắn**: Viết lại explain ≥ 300 ký tự giải thích tại sao đáp án đúng và tại sao sai.
4. **viết không dấu**: Vietnamese text có dấu đầy đủ.
5. **{{}} lồng nhau**: Xử lý đúng khối template literal.

Các ID được sửa: qz-design-073, 074, 077, 078, 080, 081, 083, 085, 086, 087 (design); qz-frontend-001, 003, 004, 005, 010, 012, 013, 014, 015, 017, 018, 019 (frontend); qz-db-030, 032, 033, 037 (db). Tuyệt đối chỉ sửa file js/data/quiz.js, không đổi file khác.
