# T3250 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ccap-2.js (phần 3)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ccap-2.js`
After: T3249

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ccap-226: độ dài: đúng 150 ký tự, sai TB 53
- qz-ccap-227: độ dài: đúng 109 ký tự, sai TB 70
- qz-ccap-229: độ dài: đúng 125 ký tự, sai TB 63
- qz-ccap-231: độ dài: đúng 124 ký tự, sai TB 63
- qz-ccap-233: độ dài: đúng 107 ký tự, sai TB 63
- qz-ccap-234: độ dài: đúng 116 ký tự, sai TB 64
- qz-ccap-235: độ dài: đúng 109 ký tự, sai TB 43
- qz-ccap-237: độ dài: đúng 99 ký tự, sai TB 40
- qz-ccap-238: độ dài: đúng 134 ký tự, sai TB 36
- qz-ccap-239: độ dài: đúng 127 ký tự, sai TB 41
- qz-ccap-240: độ dài: đúng 127 ký tự, sai TB 51
- qz-ccap-241: độ dài: đúng 120 ký tự, sai TB 48
- qz-ccap-243: độ dài: đúng 119 ký tự, sai TB 42
- qz-ccap-244: độ dài: đúng 104 ký tự, sai TB 35
- qz-ccap-245: độ dài: đúng 122 ký tự, sai TB 31
- qz-ccap-247: độ dài: đúng 100 ký tự, sai TB 35
- qz-ccap-249: độ dài: đúng 114 ký tự, sai TB 51
- qz-ccap-250: độ dài: đúng 108 ký tự, sai TB 44
- qz-ccap-251: độ dài: đúng 153 ký tự, sai TB 69
- qz-ccap-253: độ dài: đúng 75 ký tự, sai TB 51
- qz-ccap-254: độ dài: đúng 126 ký tự, sai TB 48
- qz-ccap-257: độ dài: đúng 110 ký tự, sai TB 46
- qz-ccap-258: độ dài: đúng 74 ký tự, sai TB 47
- qz-ccap-259: độ dài: đúng 105 ký tự, sai TB 36
- qz-ccap-261: độ dài: đúng 72 ký tự, sai TB 26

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
`node --check js/data/quiz-ccap-2.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
- Đã sửa cả 25 id: qz-ccap-226, 227, 229, 231, 233, 234, 235, 237, 238, 239, 240, 241, 243, 244, 245, 247, 249, 250, 251, 253, 254, 257, 258, 259, 261. Giữ nguyên phương án đúng, `answer`, `level`, `explain` (explain đã ≥300 ký tự, không nhắc chữ cái, bullet vẫn khớp khái niệm phương án sai giữ nguyên); chỉ viết lại 3 phương án sai/câu cho dài tương đương phương án đúng (mọi phương án sai đạt 0.89–1.19× độ dài đáp án đúng, trong ±20%). Tổng số câu trong file giữ 220, diff đúng 25 dòng (25 object).
- Kiểm chứng: `node --check js/data/quiz-ccap-2.js` OK; `node scripts/check-owned.js tasks/T3250-fix-quiz-quiz-ccap-2-3.md` → `check-owned: OK`; `node scripts/build-light-index.js --check` → OK (không chạy ghi file vì task chỉ sở hữu quiz-ccap-2.js, và light index chỉ chứa id/topic/level nên không stale do thay đổi options); `node scripts/validate.js` không báo lỗi nào cho quiz-ccap-2.js — chỉ còn lỗi có sẵn ở file khác `sdlc.js` (ký tự lạ dòng 12213, sdlc-014 thiếu answer/task) trên working tree bẩn, không thuộc task này.
- Lưu ý kỹ thuật: `qtool apply` không dùng được cho file này (id nằm inline sau `{` nên qtool báo id not found); đã thay theo phạm vi từng object bằng script tạm trong `.tmp/`, có kiểm tra số lần xuất hiện, phương án đúng/answer/id không đổi.
