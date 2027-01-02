# T3299 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ops.js (phần 4)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ops.js`
After: T3298

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-security-024: độ dài: đúng 129 ký tự, sai TB 56
- qz-security-025: độ dài: đúng 120 ký tự, sai TB 80
- qz-security-026: độ dài: đúng 149 ký tự, sai TB 64
- qz-security-027: độ dài: đúng 126 ký tự, sai TB 69
- qz-security-028: độ dài: đúng 156 ký tự, sai TB 76
- qz-security-029: độ dài: đúng 151 ký tự, sai TB 64
- qz-security-030: độ dài: đúng 149 ký tự, sai TB 70
- qz-security-033: độ dài: đúng 144 ký tự, sai TB 69
- qz-security-035: độ dài: đúng 141 ký tự, sai TB 61
- qz-devops-074: độ dài: đúng 120 ký tự, sai TB 71
- qz-devops-075: độ dài: đúng 107 ký tự, sai TB 67
- qz-devops-076: độ dài: đúng 131 ký tự, sai TB 72
- qz-devops-078: độ dài: đúng 167 ký tự, sai TB 85
- qz-devops-079: độ dài: đúng 84 ký tự, sai TB 56
- qz-devops-080: độ dài: đúng 111 ký tự, sai TB 59
- qz-devops-082: độ dài: đúng 106 ký tự, sai TB 73
- qz-devops-083: độ dài: đúng 205 ký tự, sai TB 101
- qz-devops-085: độ dài: đúng 152 ký tự, sai TB 82
- qz-devops-086: độ dài: đúng 153 ký tự, sai TB 63
- qz-devops-088: độ dài: đúng 164 ký tự, sai TB 82
- qz-devops-089: độ dài: đúng 150 ký tự, sai TB 79
- qz-devops-090: độ dài: đúng 223 ký tự, sai TB 86
- qz-devops-091: độ dài: đúng 147 ký tự, sai TB 81
- qz-devops-092: độ dài: đúng 138 ký tự, sai TB 54
- qz-devops-093: độ dài: đúng 139 ký tự, sai TB 78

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
`node --check js/data/quiz-ops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes

Đã sửa 25/25 id (chỉ field `options`; `answer`/nội dung đúng giữ nguyên; `explain` không bịa lại vì nội dung phương án vẫn khớp và explain đã không nhắc chữ cái, ≥300 ký tự, có dấu đầy đủ):

- Độ dài: qz-security-024, 025, 026, 027, 028, 029, 030, 033, 035; qz-devops-074, 075, 076, 078, 079, 080, 082, 083, 085, 086, 088, 089, 090, 091, 092, 093.
- Cách làm: viết lại phương án SAI cho dài tương đương (thêm chi tiết/bẫy cụ thể), rút gọn phương án ĐÚNG khi dài quá; sau khi sửa mọi cặp nằm trong 1.02–1.20× (đáp án / trung bình phương án khác), dưới ngưỡng lint 1.5×; không đổi thứ tự/đáp án, không thêm field.
- Đã kiểm tra: `node --check js/data/quiz-ops.js`, `node scripts/qtool.js check` → OK, `node scripts/check-owned.js tasks/T3299-...md` → OK, `node scripts/build-light-index.js`, `node scripts/validate.js` → `OK — không có lỗi.`
- So HEAD vs working tree: đúng 25 id, chỉ đổi `options`, `answer` giống hệt, 496 id/đúng thứ tự, không mất mục.
- Bỏ qua: không có id nào trong danh sách đã đạt sẵn tại HEAD (025/079/082 vẫn được đưa về ~1.1–1.2× để cân bằng độ dài).
- Không sửa file nguồn khác; `js/data/index-light.js` (sinh ra) được rebuild theo yêu cầu nghiệm thu. Không commit/push/branch.
