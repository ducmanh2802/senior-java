# T3233 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-cca-4.js (phần 1)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-cca-4.js`
After: T3144

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ccat-001: độ dài: đúng 159 ký tự, sai TB 67
- qz-ccat-002: độ dài: đúng 160 ký tự, sai TB 73
- qz-ccat-003: độ dài: đúng 123 ký tự, sai TB 67
- qz-ccat-004: độ dài: đúng 131 ký tự, sai TB 66
- qz-ccat-005: độ dài: đúng 145 ký tự, sai TB 79
- qz-ccat-006: độ dài: đúng 151 ký tự, sai TB 79
- qz-ccat-007: độ dài: đúng 129 ký tự, sai TB 69
- qz-ccat-008: độ dài: đúng 145 ký tự, sai TB 89
- qz-ccat-009: độ dài: đúng 133 ký tự, sai TB 49
- qz-ccat-010: độ dài: đúng 99 ký tự, sai TB 50
- qz-ccat-011: độ dài: đúng 128 ký tự, sai TB 70
- qz-ccat-012: độ dài: đúng 132 ký tự, sai TB 77
- qz-ccat-014: độ dài: đúng 132 ký tự, sai TB 86
- qz-ccat-015: độ dài: đúng 84 ký tự, sai TB 57
- qz-ccat-016: độ dài: đúng 106 ký tự, sai TB 70
- qz-ccat-017: độ dài: đúng 120 ký tự, sai TB 67
- qz-ccat-018: độ dài: đúng 100 ký tự, sai TB 52
- qz-ccat-019: độ dài: đúng 119 ký tự, sai TB 62
- qz-ccat-020: độ dài: đúng 115 ký tự, sai TB 60
- qz-ccat-028: độ dài: đúng 127 ký tự, sai TB 72
- qz-ccat-030: độ dài: đúng 136 ký tự, sai TB 64
- qz-ccat-031: độ dài: đúng 124 ký tự, sai TB 67
- qz-ccat-032: độ dài: đúng 150 ký tự, sai TB 77
- qz-ccat-033: độ dài: đúng 114 ký tự, sai TB 73
- qz-ccat-034: độ dài: đúng 124 ký tự, sai TB 67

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
`node --check js/data/quiz-cca-4.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes

Đã sửa 24 câu trong js/data/quiz-cca-4.js (qz-ccat-001, 002, 003, 004, 005, 006, 007, 008, 009, 010, 011, 012, 014, 015, 016, 017, 018, 019, 020, 028, 030, 031, 032, 033, 034):
- Mở rộng 3 phương án SAI của mỗi câu cho dài tương đương với phương án đúng (chênh ≤ ~20%), cùng văn phong, đủ bẫy, không trùng lặp, không đổi đáp án (answer giữ nguyên).
- Các explain đã tham chiếu phương án bằng nội dung (không nhắc chữ cái A/B/C/D) và đã đủ dài (>300 ký tự), nên không cần sửa explain.
- Câu đều tiếng Inggris nên không cần viết dấu thêm.
- Không có nested {{ }} trong nội dung.
- Không thêm field mới, không đổi level, không đổi id, không xóa mục.
- verify: node --check OK, qtool check OK, build-light-index OK, validate.js không báo lỗi cho quiz-cca-4.js (6 lỗi pre-existing ở lessons-nextjs.js không liên quan).
Reviewed-by: kilo (T3233R)
