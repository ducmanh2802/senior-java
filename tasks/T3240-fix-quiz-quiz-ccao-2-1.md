# T3240 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ccao-2.js (phần 1)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ccao-2.js`
After: T3147

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ccao-109: độ dài: đúng 106 ký tự, sai TB 70
- qz-ccao-112: độ dài: đúng 85 ký tự, sai TB 52
- qz-ccao-113: độ dài: đúng 108 ký tự, sai TB 45
- qz-ccao-115: độ dài: đúng 100 ký tự, sai TB 50
- qz-ccao-117: độ dài: đúng 96 ký tự, sai TB 47
- qz-ccao-118: độ dài: đúng 98 ký tự, sai TB 69
- qz-ccao-120: độ dài: đúng 99 ký tự, sai TB 46
- qz-ccao-121: độ dài: đúng 122 ký tự, sai TB 60
- qz-ccao-122: độ dài: đúng 113 ký tự, sai TB 59
- qz-ccao-123: độ dài: đúng 111 ký tự, sai TB 49
- qz-ccao-125: độ dài: đúng 101 ký tự, sai TB 42
- qz-ccao-126: độ dài: đúng 95 ký tự, sai TB 58
- qz-ccao-127: độ dài: đúng 70 ký tự, sai TB 36
- qz-ccao-130: độ dài: đúng 95 ký tự, sai TB 58
- qz-ccao-131: độ dài: đúng 89 ký tự, sai TB 47
- qz-ccao-132: độ dài: đúng 91 ký tự, sai TB 53
- qz-ccao-135: độ dài: đúng 96 ký tự, sai TB 49
- qz-ccao-136: độ dài: đúng 94 ký tự, sai TB 56
- qz-ccao-137: độ dài: đúng 123 ký tự, sai TB 22
- qz-ccao-139: độ dài: đúng 59 ký tự, sai TB 34
- qz-ccao-151: độ dài: đúng 72 ký tự, sai TB 49
- qz-ccao-152: độ dài: đúng 76 ký tự, sai TB 39
- qz-ccao-153: độ dài: đúng 15 ký tự, sai TB 9
- qz-ccao-155: độ dài: đúng 88 ký tự, sai TB 50
- qz-ccao-158: độ dài: đúng 96 ký tự, sai TB 21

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
`node --check js/data/quiz-ccao-2.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes

Sửa 23 id (viết lại phương án SAI sao cho dài tương đương đúng, chênh ≤ ~20%; giữ `answer` và nghĩa; cập nhật `explain` trích phương án mới; không nhắc chữ cái A/B/C/D; có dấu đầy đủ; không dùng `{{` lồng ngoặc nhọn):
qz-ccao-109, -112, -113, -115, -117, -121, -122, -123, -125, -126, -127, -130, -131, -132, -135, -136, -137, -139, -151, -152, -153, -155, -158.
Bỏ qua (kiểm tra đã đạt chuẩn, không can thiệp): qz-ccao-118, -120.
validate.js: lỗi còn lại chỉ ở `lessons-nextjs.js` (file không thuộc task này, untracked do agent khác) — không phải do file sở hữu gây ra. `node --check js/data/quiz-ccao-2.js` OK; `node scripts/build-light-index.js` OK. Không commit.
Reviewed-by: kilo (T3240R)
