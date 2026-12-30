# T3257 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ccdv-1.js (phần 3)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ccdv-1.js`
After: T3256

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ccdv-096: độ dài: đúng 119 ký tự, sai TB 50
- qz-ccdv-097: độ dài: đúng 138 ký tự, sai TB 58
- qz-ccdv-101: độ dài: đúng 74 ký tự, sai TB 47
- qz-ccdv-103: độ dài: đúng 91 ký tự, sai TB 52
- qz-ccdv-105: độ dài: đúng 108 ký tự, sai TB 39
- qz-ccdv-108: độ dài: đúng 110 ký tự, sai TB 70
- qz-ccdv-110: độ dài: đúng 102 ký tự, sai TB 62
- qz-ccdv-111: độ dài: đúng 76 ký tự, sai TB 47
- qz-ccdv-113: độ dài: đúng 83 ký tự, sai TB 52
- qz-ccdv-117: độ dài: đúng 118 ký tự, sai TB 49
- qz-ccdv-119: độ dài: đúng 183 ký tự, sai TB 57
- qz-ccdv-122: độ dài: đúng 56 ký tự, sai TB 23
- qz-ccdv-123: độ dài: đúng 77 ký tự, sai TB 25
- qz-ccdv-124: độ dài: đúng 110 ký tự, sai TB 30
- qz-ccdv-126: explain ngắn 170 ký tự
- qz-ccdv-127: độ dài: đúng 75 ký tự, sai TB 48
- qz-ccdv-128: explain ngắn 154 ký tự
- qz-ccdv-129: độ dài: đúng 92 ký tự, sai TB 36; explain ngắn 156 ký tự
- qz-ccdv-130: độ dài: đúng 61 ký tự, sai TB 26; explain ngắn 173 ký tự
- qz-ccdv-131: độ dài: đúng 91 ký tự, sai TB 33
- qz-ccdv-132: độ dài: đúng 82 ký tự, sai TB 32
- qz-ccdv-133: độ dài: đúng 77 ký tự, sai TB 28
- qz-ccdv-134: độ dài: đúng 116 ký tự, sai TB 32
- qz-ccdv-135: độ dài: đúng 71 ký tự, sai TB 51
- qz-ccdv-136: độ dài: đúng 72 ký tự, sai TB 32; explain ngắn 184 ký tự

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
Đã sửa 23 id: qz-ccdv-097, 101, 103, 105, 108, 110, 111, 113, 117, 119, 122, 123, 124, 126, 127, 128, 129, 130, 131, 132, 133, 134, 136.
- Viết lại phương án SAI cho dài tương đương phương án ĐÚNG (mọi phương án chênh ≤ 20%, tỉ lệ đúng/trung bình sai 0.88–1.16); rút gọn phương án đúng của qz-ccdv-119 và cập nhật explain quote tương ứng. Không đổi `answer`, `id`, `level`, `topic`; options không trùng.
- Explain giữ ≥ 300 ký tự (đều 800+), tham chiếu phương án bằng nội dung, không nhắc chữ cái; quote vẫn khớp phương án mới.
- Bỏ qua 2 id vì đã đạt chuẩn từ trước (báo nhầm/đã sửa): qz-ccdv-096 (tỉ lệ độ dài 1.01, explain 1305) và qz-ccdv-135 (tỉ lệ 1.02, explain 923); không có tham chiếu chữ cái.
- Lưu ý: `node scripts/validate.js` còn lỗi ở `sdlc.js` (ký tự Hán, sdlc-014 thiếu trường) do agent khác đang sửa, không thuộc file này; `node scripts/check-owned.js tasks/T3257-fix-quiz-quiz-ccdv-1-3.md` → OK; `node scripts/validate.js` không có lỗi nào cho quiz-ccdv-1.js.
