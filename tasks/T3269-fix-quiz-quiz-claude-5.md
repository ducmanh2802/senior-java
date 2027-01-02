# T3269 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-claude.js (phần 5)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-claude.js`
After: T3268

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-claude-115: độ dài: đúng 149 ký tự, sai TB 57
- qz-claude-116: độ dài: đúng 163 ký tự, sai TB 65
- qz-claude-117: độ dài: đúng 225 ký tự, sai TB 45
- qz-claude-118: độ dài: đúng 151 ký tự, sai TB 64
- qz-claude-120: độ dài: đúng 161 ký tự, sai TB 59
- qz-claude-122: độ dài: đúng 105 ký tự, sai TB 58
- qz-claude-123: độ dài: đúng 116 ký tự, sai TB 48
- qz-claude-124: độ dài: đúng 120 ký tự, sai TB 62
- qz-claude-126: độ dài: đúng 197 ký tự, sai TB 48
- qz-claude-127: độ dài: đúng 168 ký tự, sai TB 53
- qz-claude-129: độ dài: đúng 181 ký tự, sai TB 53
- qz-claude-131: độ dài: đúng 147 ký tự, sai TB 93
- qz-claude-132: độ dài: đúng 158 ký tự, sai TB 49
- qz-claude-133: độ dài: đúng 154 ký tự, sai TB 62
- qz-claude-134: độ dài: đúng 119 ký tự, sai TB 68
- qz-claude-135: độ dài: đúng 98 ký tự, sai TB 50
- qz-claude-137: độ dài: đúng 89 ký tự, sai TB 45
- qz-claude-138: độ dài: đúng 177 ký tự, sai TB 43
- qz-claude-139: độ dài: đúng 149 ký tự, sai TB 60
- qz-claude-140: độ dài: đúng 131 ký tự, sai TB 71
- qz-claude-141: độ dài: đúng 112 ký tự, sai TB 62
- qz-claude-142: độ dài: đúng 155 ký tự, sai TB 59
- qz-claude-143: độ dài: đúng 139 ký tự, sai TB 56
- qz-claude-144: độ dài: đúng 121 ký tự, sai TB 39
- qz-claude-145: độ dài: đúng 83 ký tự, sai TB 52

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
`node --check js/data/quiz-claude.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes

- Đã viết lại mảng `options` cho đủ 25 id: 115, 116, 117, 118, 120, 122, 123, 124, 126, 127, 129, 131, 132, 133, 134, 135, 137, 138, 139, 140, 141, 142, 143, 144, 145. Không id nào bỏ qua: cả 25 đều lệch độ dài (115 và 145 cũng lệch nếu đo theo TB phương án sai).
- `answer`, `q`, `level`, `explain` giữ nguyên nội dung/ý nghĩa; `explain` không nhắc A/B/C/D và đã khớp nội dung phương án mới (nhãn in đậm vẫn đúng). Không thêm field, không xoá mục: đếm id `qz-claude-*` trước/sau đều 220.
- Sau sửa: ratio (độ dài đáp án / TB độ dài 3 phương án sai) = 1.00–1.18 cho tất cả (mục tiêu ≤ ~1.2); không option trùng; `explain` dài 620–961 ký tự, không có `{{…{…}}…}`, không backtick/`${`.
- Cách làm: `node scripts/qtool.js apply` với patch trong temp; mỗi patch chỉ thay mảng `options` của id được liệt kê (qtool tự verify chỉ id đó đổi và file còn eval được).
- Nghiệm thu: `node --check js/data/quiz-claude.js` OK; `node scripts/build-light-index.js` đã chạy (cập nhật `js/data/index-light.js` theo luật AGENTS.md mục 6); `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3269-fix-quiz-quiz-claude-5.md` → `check-owned: OK`.
- Không commit, không branch, không `git checkout/reset/stash/clean`. Chỉ đổi `js/data/quiz-claude.js` và `js/data/index-light.js` (file sinh tự động).
