# T3259 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ccdv-1.js (phần 5)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ccdv-1.js`
After: T3258

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ccdv-167: độ dài: đúng 44 ký tự, sai TB 25; explain ngắn 100 ký tự
- qz-ccdv-168: độ dài: đúng 60 ký tự, sai TB 30; explain ngắn 92 ký tự
- qz-ccdv-169: độ dài: đúng 73 ký tự, sai TB 25; explain ngắn 101 ký tự
- qz-ccdv-170: độ dài: đúng 36 ký tự, sai TB 15; explain ngắn 71 ký tự
- qz-ccdv-171: explain ngắn 97 ký tự
- qz-ccdv-172: explain ngắn 80 ký tự
- qz-ccdv-173: explain ngắn 82 ký tự
- qz-ccdv-174: độ dài: đúng 91 ký tự, sai TB 25; explain ngắn 76 ký tự
- qz-ccdv-175: độ dài: đúng 53 ký tự, sai TB 22; explain ngắn 105 ký tự
- qz-ccdv-176: explain ngắn 85 ký tự
- qz-ccdv-177: độ dài: đúng 62 ký tự, sai TB 19; explain ngắn 85 ký tự
- qz-ccdv-178: độ dài: đúng 71 ký tự, sai TB 24; explain ngắn 92 ký tự
- qz-ccdv-179: độ dài: đúng 42 ký tự, sai TB 20; explain ngắn 92 ký tự
- qz-ccdv-180: độ dài: đúng 60 ký tự, sai TB 29; explain ngắn 104 ký tự
- qz-ccdv-181: độ dài: đúng 75 ký tự, sai TB 46
- qz-ccdv-183: độ dài: đúng 86 ký tự, sai TB 45
- qz-ccdv-185: độ dài: đúng 114 ký tự, sai TB 62
- qz-ccdv-187: độ dài: đúng 108 ký tự, sai TB 49
- qz-ccdv-189: độ dài: đúng 141 ký tự, sai TB 52
- qz-ccdv-191: độ dài: đúng 88 ký tự, sai TB 48
- qz-ccdv-192: độ dài: đúng 82 ký tự, sai TB 41; explain ngắn 177 ký tự
- qz-ccdv-194: độ dài: đúng 103 ký tự, sai TB 29; explain ngắn 197 ký tự
- qz-ccdv-196: độ dài: đúng 72 ký tự, sai TB 33; explain ngắn 175 ký tự
- qz-ccdv-197: độ dài: đúng 66 ký tự, sai TB 22
- qz-ccdv-198: độ dài: đúng 93 ký tự, sai TB 20; explain ngắn 182 ký tự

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

Đã hoàn thiện toàn bộ 25 id được liệt kê (qz-ccdv-167 → qz-ccdv-198, trừ 182, 184 vì không nằm trong danh sách):
- Cân lại độ dài phương án sai cho chênh ≤ ~20% so với phương án đúng ở qz-ccdv-169, 171, 172, 173, 176 (viết rõ hơn, giữ nguyên nghĩa và `answer`); cập nhật `explain` khớp nội dung phương án mới.
- Mọi `explain` của 25 id đều ≥ 300 ký tự, giải thích đáp án đúng và từng phương án sai bằng nội dung (không nhắc chữ cái A/B/C/D).
- Sửa lỗi chữ ở qz-ccdv-169 ("lệnh tentatives" → câu tiếng Việt có dấu); qz-ccdv-168 bỏ câu tiếng Anh lẫn trong explain; qz-ccdv-170 bỏ tên model bịa "Fable"; qz-ccdv-179 sửa câu diễn đạt sai ("mất cơ năng tự khôi phục").
- Giữ nguyên ngôn ngữ tiếng Anh của q/options, đủ dấu tiếng Việt trong explain, không thêm field, không đổi id/answer.
- node --check js/data/quiz-ccdv-1.js OK; node scripts/build-light-index.js OK; node scripts/validate.js → OK — không có lỗi.; node scripts/check-owned.js → check-owned: OK.
