# T3285 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-gaps.js (phần 6)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-gaps.js`
After: T3284

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-frontend-106: độ dài: đúng 248 ký tự, sai TB 63
- qz-frontend-108: độ dài: đúng 158 ký tự, sai TB 51
- qz-frontend-109: độ dài: đúng 174 ký tự, sai TB 44
- qz-frontend-111: độ dài: đúng 188 ký tự, sai TB 42
- qz-frontend-112: độ dài: đúng 166 ký tự, sai TB 64
- qz-frontend-113: độ dài: đúng 121 ký tự, sai TB 58
- qz-frontend-114: độ dài: đúng 115 ký tự, sai TB 49
- qz-frontend-115: độ dài: đúng 107 ký tự, sai TB 57
- qz-frontend-116: độ dài: đúng 84 ký tự, sai TB 44
- qz-frontend-117: độ dài: đúng 129 ký tự, sai TB 57
- qz-frontend-118: độ dài: đúng 149 ký tự, sai TB 65
- qz-frontend-119: độ dài: đúng 124 ký tự, sai TB 33
- qz-behavioral-050: độ dài: đúng 166 ký tự, sai TB 88
- qz-behavioral-051: độ dài: đúng 136 ký tự, sai TB 70
- qz-behavioral-053: độ dài: đúng 172 ký tự, sai TB 67
- qz-behavioral-054: độ dài: đúng 226 ký tự, sai TB 45
- qz-behavioral-056: độ dài: đúng 189 ký tự, sai TB 52
- qz-behavioral-057: độ dài: đúng 126 ký tự, sai TB 57
- qz-behavioral-059: độ dài: đúng 149 ký tự, sai TB 73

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
`node --check js/data/quiz-gaps.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
- Đã sửa 16 id (chỉ `options` + `explain` của đúng id; `answer`/`level` giữ nguyên, không thêm field, không xoá mục):
  - `qz-frontend-111`, 112, 113, 114, 115, 116, 117, 118, 119
  - `qz-behavioral-050`, 051, 053, 054, 056, 057, 059
- Bỏ qua vì đã đạt chuẩn khi kiểm tra (độ dài lệch ≤ ~20%, explain ≥ 300 ký tự, không nhắc chữ cái, không `{{...}}` lồng): `qz-frontend-106` (3.0%), `qz-frontend-108` (12.9%), `qz-frontend-109` (8.7%).
- Mỗi id đã sửa: các phương án sai được viết lại dài cụ thể tương đương (lệch lớn nhất ~18% ở `qz-frontend-117`), `explain` cập nhật theo phương án mới; không đổi phương án nào là đúng.
- Kiểm tra: `node --check js/data/quiz-gaps.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3285-fix-quiz-quiz-gaps-6.md` → `check-owned: OK`.
- Không commit. File có thay đổi chưa commit ở một số id khác từ trước phiên này (không phải của phiên này); tôi không đụng vào chúng. Diff trong phiên này chỉ 16 id liệt kê trên.
