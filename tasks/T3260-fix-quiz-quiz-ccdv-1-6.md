# T3260 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ccdv-1.js (phần 6)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ccdv-1.js`
After: T3259

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ccdv-199: độ dài: đúng 89 ký tự, sai TB 30
- qz-ccdv-200: độ dài: đúng 91 ký tự, sai TB 38
- qz-ccdv-202: độ dài: đúng 113 ký tự, sai TB 61
- qz-ccdv-203: độ dài: đúng 108 ký tự, sai TB 25
- qz-ccdv-204: độ dài: đúng 105 ký tự, sai TB 30; explain ngắn 199 ký tự
- qz-ccdv-205: độ dài: đúng 146 ký tự, sai TB 58
- qz-ccdv-206: độ dài: đúng 98 ký tự, sai TB 49
- qz-ccdv-207: độ dài: đúng 106 ký tự, sai TB 53
- qz-ccdv-208: độ dài: đúng 116 ký tự, sai TB 46
- qz-ccdv-209: độ dài: đúng 92 ký tự, sai TB 34; explain ngắn 137 ký tự
- qz-ccdv-210: độ dài: đúng 97 ký tự, sai TB 65
- qz-ccdv-211: độ dài: đúng 148 ký tự, sai TB 92
- qz-ccdv-213: độ dài: đúng 184 ký tự, sai TB 77
- qz-ccdv-214: độ dài: đúng 166 ký tự, sai TB 85
- qz-ccdv-215: độ dài: đúng 111 ký tự, sai TB 68
- qz-ccdv-217: độ dài: đúng 141 ký tự, sai TB 76
- qz-ccdv-219: độ dài: đúng 212 ký tự, sai TB 66
- qz-ccdv-221: độ dài: đúng 117 ký tự, sai TB 81
- qz-ccdv-222: độ dài: đúng 170 ký tự, sai TB 67
- qz-ccdv-224: độ dài: đúng 137 ký tự, sai TB 63
- qz-ccdv-225: độ dài: đúng 177 ký tự, sai TB 62
- qz-ccdv-233: độ dài: đúng 175 ký tự, sai TB 68
- qz-ccdv-235: độ dài: đúng 213 ký tự, sai TB 54
- qz-ccdv-236: độ dài: đúng 153 ký tự, sai TB 50
- qz-ccdv-238: độ dài: đúng 193 ký tự, sai TB 49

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

Đã sửa đủ 25 id trong `js/data/quiz-ccdv-1.js`: qz-ccdv-199, 200, 202, 203, 204, 205, 206, 207, 208, 209, 210, 211, 213, 214, 215, 217, 219, 221, 222, 224, 225, 233, 235, 236, 238. Không có id nào bị bỏ qua.
- Viết lại các phương án sai cho dài tương đương phương án đúng (tỉ lệ đúng/trung bình sai ≤ 1.19, mọi phương án đều 4 lựa chọn không trùng), giữ nguyên `answer` và nội dung phương án đúng.
- Viết lại `explain` ≥ 300 ký tự cho cả 25 id (204 và 209 vốn ngắn), giải thích vì sao đúng và vì sao từng phương án sai bằng nội dung phương án, không nhắc chữ cái/số thứ tự.
- Giữ nguyên `level`, `topic`, `multi`; câu/đáp án tiếng Anh giữ tiếng Anh, phần giải thích tiếng Việt có dấu đầy đủ, không backtick/`${`.
- Đã chạy `node --check js/data/quiz-ccdv-1.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` → OK — không có lỗi., `node scripts/check-owned.js tasks/T3260-fix-quiz-quiz-ccdv-1-6.md` → check-owned: OK.
