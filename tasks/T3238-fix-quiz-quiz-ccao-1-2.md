# T3238 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ccao-1.js (phần 2)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ccao-1.js`
After: T3237

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ccao-051: độ dài: đúng 89 ký tự, sai TB 35
- qz-ccao-054: độ dài: đúng 78 ký tự, sai TB 40
- qz-ccao-055: độ dài: đúng 78 ký tự, sai TB 54
- qz-ccao-057: độ dài: đúng 75 ký tự, sai TB 37
- qz-ccao-058: độ dài: đúng 103 ký tự, sai TB 53
- qz-ccao-059: độ dài: đúng 77 ký tự, sai TB 47
- qz-ccao-064: độ dài: đúng 111 ký tự, sai TB 75
- qz-ccao-065: độ dài: đúng 98 ký tự, sai TB 70
- qz-ccao-066: độ dài: đúng 91 ký tự, sai TB 59
- qz-ccao-068: độ dài: đúng 134 ký tự, sai TB 65
- qz-ccao-070: độ dài: đúng 86 ký tự, sai TB 42
- qz-ccao-072: độ dài: đúng 101 ký tự, sai TB 60
- qz-ccao-074: độ dài: đúng 105 ký tự, sai TB 54
- qz-ccao-075: độ dài: đúng 124 ký tự, sai TB 69
- qz-ccao-076: độ dài: đúng 107 ký tự, sai TB 68
- qz-ccao-077: độ dài: đúng 127 ký tự, sai TB 55
- qz-ccao-078: độ dài: đúng 96 ký tự, sai TB 56
- qz-ccao-080: độ dài: đúng 130 ký tự, sai TB 69
- qz-ccao-081: độ dài: đúng 118 ký tự, sai TB 57
- qz-ccao-082: độ dài: đúng 121 ký tự, sai TB 56
- qz-ccao-083: độ dài: đúng 121 ký tự, sai TB 52
- qz-ccao-084: độ dài: đúng 85 ký tự, sai TB 44
- qz-ccao-086: độ dài: đúng 92 ký tự, sai TB 55
- qz-ccao-087: độ dài: đúng 79 ký tự, sai TB 45
- qz-ccao-089: độ dài: đúng 128 ký tự, sai TB 48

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
Đã sửa độ dài phương án sai (giữ nguyên `answer`/nghĩa phương án đúng, không đổi field khác) cho: qz-ccao-055, 057, 058, 064, 065, 066, 068, 070, 072, 074, 075, 076, 077, 078, 080, 081, 082, 083, 084, 086, 089. Đã đạt chuẩn sẵn trong working tree khi kiểm tra đầu phiên (giữ nguyên, không sửa thêm): qz-ccao-051, 054, 059, 087. Cả 25 id: tỉ lệ độ dài đúng/TB sai ≤ 1,11, không trùng options, `explain` vẫn khớp nội dung. Kiểm chứng: `node --check` OK; `node scripts/check-owned.js` OK; `validate.js` không có lỗi thuộc `quiz-ccao-1.js` (chỉ còn lỗi `sdlc.js` của file khác).
