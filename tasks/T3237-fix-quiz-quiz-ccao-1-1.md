# T3237 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ccao-1.js (phần 1)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ccao-1.js`
After: T3146

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ccao-004: độ dài: đúng 93 ký tự, sai TB 65
- qz-ccao-008: độ dài: đúng 87 ký tự, sai TB 62
- qz-ccao-009: độ dài: đúng 84 ký tự, sai TB 57
- qz-ccao-010: độ dài: đúng 105 ký tự, sai TB 58
- qz-ccao-012: độ dài: đúng 99 ký tự, sai TB 59
- qz-ccao-013: độ dài: đúng 95 ký tự, sai TB 58
- qz-ccao-015: độ dài: đúng 105 ký tự, sai TB 66
- qz-ccao-021: độ dài: đúng 93 ký tự, sai TB 54
- qz-ccao-023: độ dài: đúng 86 ký tự, sai TB 54
- qz-ccao-024: độ dài: đúng 83 ký tự, sai TB 45
- qz-ccao-025: độ dài: đúng 90 ký tự, sai TB 46
- qz-ccao-027: độ dài: đúng 88 ký tự, sai TB 41
- qz-ccao-029: độ dài: đúng 82 ký tự, sai TB 45
- qz-ccao-031: độ dài: đúng 120 ký tự, sai TB 68
- qz-ccao-033: độ dài: đúng 98 ký tự, sai TB 64
- qz-ccao-034: độ dài: đúng 89 ký tự, sai TB 57
- qz-ccao-035: độ dài: đúng 109 ký tự, sai TB 64
- qz-ccao-039: độ dài: đúng 74 ký tự, sai TB 49
- qz-ccao-041: độ dài: đúng 119 ký tự, sai TB 53
- qz-ccao-042: độ dài: đúng 78 ký tự, sai TB 54
- qz-ccao-043: độ dài: đúng 115 ký tự, sai TB 58
- qz-ccao-045: độ dài: đúng 125 ký tự, sai TB 63
- qz-ccao-046: độ dài: đúng 191 ký tự, sai TB 25
- qz-ccao-047: độ dài: đúng 119 ký tự, sai TB 44
- qz-ccao-050: độ dài: đúng 99 ký tự, sai TB 59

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
`node --check js/data/quiz-ccao-1.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
Reviewed-by: kilo (T3237R)
