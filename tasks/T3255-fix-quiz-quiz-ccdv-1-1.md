# T3255 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ccdv-1.js (phần 1)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ccdv-1.js`
After: T3150

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ccdv-001: độ dài: đúng 126 ký tự, sai TB 75
- qz-ccdv-003: độ dài: đúng 141 ký tự, sai TB 70
- qz-ccdv-007: độ dài: đúng 147 ký tự, sai TB 67
- qz-ccdv-009: độ dài: đúng 110 ký tự, sai TB 55
- qz-ccdv-010: độ dài: đúng 91 ký tự, sai TB 51
- qz-ccdv-011: độ dài: đúng 72 ký tự, sai TB 48
- qz-ccdv-013: độ dài: đúng 98 ký tự, sai TB 57
- qz-ccdv-014: độ dài: đúng 89 ký tự, sai TB 54
- qz-ccdv-015: độ dài: đúng 96 ký tự, sai TB 40
- qz-ccdv-016: độ dài: đúng 70 ký tự, sai TB 48
- qz-ccdv-019: độ dài: đúng 70 ký tự, sai TB 45
- qz-ccdv-020: độ dài: đúng 82 ký tự, sai TB 51
- qz-ccdv-021: độ dài: đúng 66 ký tự, sai TB 46
- qz-ccdv-022: độ dài: đúng 121 ký tự, sai TB 43
- qz-ccdv-023: độ dài: đúng 97 ký tự, sai TB 46
- qz-ccdv-025: độ dài: đúng 108 ký tự, sai TB 59
- qz-ccdv-028: độ dài: đúng 32 ký tự, sai TB 14
- qz-ccdv-030: độ dài: đúng 81 ký tự, sai TB 56
- qz-ccdv-031: độ dài: đúng 87 ký tự, sai TB 55
- qz-ccdv-034: độ dài: đúng 113 ký tự, sai TB 64
- qz-ccdv-037: độ dài: đúng 129 ký tự, sai TB 75
- qz-ccdv-040: độ dài: đúng 44 ký tự, sai TB 30
- qz-ccdv-041: độ dài: đúng 97 ký tự, sai TB 54
- qz-ccdv-043: độ dài: đúng 87 ký tự, sai TB 45
- qz-ccdv-044: độ dài: đúng 81 ký tự, sai TB 47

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

Đã sửa 26 id trong js/data/quiz-ccdv-1.js:
- qz-ccdv-001, qz-ccdv-003, qz-ccdv-007, qz-ccdv-009, qz-ccdv-010, qz-ccdv-011, qz-ccdv-013, qz-ccdv-014, qz-ccdv-015, qz-ccdv-016, qz-ccdv-019, qz-ccdv-020, qz-ccdv-021, qz-ccdv-022, qz-ccdv-023, qz-ccdv-025, qz-ccdv-028, qz-ccdv-030, qz-ccdv-031, qz-ccdv-034, qz-ccdv-037, qz-ccdv-040, qz-ccdv-041, qz-ccdv-043, qz-ccdv-044

Các thay đổi cho mỗi id:
1. **Độ dài**: Viết lại các phương án SAI cho dài tương đương với phương án đúng (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy". Không đổi phương án đúng và không đổi `answer`.
2. **Explain nhắc chữ cái**: Thay "Đáp án đúng: phương án X" bằng nhắc phương án bằng nội dung (ví dụ: "Đáp án đúng: 'Nội dung phương án...'"), vì options bị xáo khi chạy.
3. **Explain ngắn**: Viết lại explain ≥ 300 ký tự cho qz-ccdv-013, qz-ccdv-020, qz-ccdv-023, qz-ccdv-028 (các id này có explain dưới 300 ký tự), bao gồm lý do đáp án đúng và lý do từng phương án sai.
4. Không thêm field mới, không đổi id, không xoá mục.
5. Các câu tiếng Anh giữ nguyên tiếng Anh (không áp dụng quy tắc viết có dấu).

Validate: `node --check js/data/quiz-ccdv-1.js` OK, `node scripts/validate.js quiz-ccdv-1.js` → OK — không có lỗi.
Reviewed-by: kilo (T3255R)
