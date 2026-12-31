# T3318 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz.js (phần 4)

Status: DONE
Agent: kilo
Owns: `js/data/quiz.js`
After: T3317

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-api-004: độ dài: đúng 184 ký tự, sai TB 90
- qz-api-005: độ dài: đúng 123 ký tự, sai TB 65
- qz-api-006: độ dài: đúng 153 ký tự, sai TB 73
- qz-api-007: độ dài: đúng 173 ký tự, sai TB 76
- qz-api-008: độ dài: đúng 96 ký tự, sai TB 66
- qz-security-001: độ dài: đúng 136 ký tự, sai TB 84
- qz-security-002: độ dài: đúng 163 ký tự, sai TB 97
- qz-security-003: độ dài: đúng 116 ký tự, sai TB 59
- qz-security-004: độ dài: đúng 175 ký tự, sai TB 84
- qz-security-005: độ dài: đúng 161 ký tự, sai TB 56
- qz-security-006: độ dài: đúng 121 ký tự, sai TB 60
- qz-security-007: độ dài: đúng 187 ký tự, sai TB 82
- qz-security-008: độ dài: đúng 144 ký tự, sai TB 79
- qz-behavioral-001: độ dài: đúng 461 ký tự, sai TB 119; explain nhắc chữ cái
- qz-behavioral-002: độ dài: đúng 392 ký tự, sai TB 129
- qz-behavioral-003: độ dài: đúng 418 ký tự, sai TB 100
- qz-behavioral-004: độ dài: đúng 448 ký tự, sai TB 108
- qz-behavioral-005: độ dài: đúng 398 ký tự, sai TB 156
- qz-behavioral-006: độ dài: đúng 403 ký tự, sai TB 144
- qz-behavioral-007: độ dài: đúng 434 ký tự, sai TB 122
- qz-behavioral-008: độ dài: đúng 461 ký tự, sai TB 138
- qz-english-001: độ dài: đúng 137 ký tự, sai TB 41
- qz-english-002: độ dài: đúng 85 ký tự, sai TB 37
- qz-english-003: độ dài: đúng 139 ký tự, sai TB 61
- qz-english-004: độ dài: đúng 92 ký tự, sai TB 55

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
- Đã sửa 25/25 id: qz-api-004..008, qz-security-001..008, qz-behavioral-001..008, qz-english-001..004.
- Viết lại các phương án sai cho dài tương đương phương án đúng (tỉ lệ độ dài đều trong khoảng ~0.84–1.14, đúng/phương án sai không trùng), giữ nguyên `answer` và nội dung phương án đúng; giữ nguyên `level`, ngôn ngữ từng câu.
- qz-behavioral-001: đổi nhãn STAR trong explain từ A/R sang Action/Result để không còn chữ cái đơn A dễ bị hiểu là phương án A khi options bị xáo.
- Giữ nguyên explain hiện có (đã ≥ 300 ký tự, không nhắc chữ cái phương án) và đã đối chiếu nội dung khớp với các phương án sai mới.
- Đã chạy: `node --check js/data/quiz.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` → OK — không có lỗi; `node scripts/check-owned.js tasks/T3318-fix-quiz-quiz-4.md` → check-owned: OK.
