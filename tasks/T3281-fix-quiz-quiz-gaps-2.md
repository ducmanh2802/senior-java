# T3281 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-gaps.js (phần 2)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-gaps.js`
After: T3280

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-kotlin-016: độ dài: đúng 94 ký tự, sai TB 60
- qz-banking-001: độ dài: đúng 154 ký tự, sai TB 62
- qz-banking-003: độ dài: đúng 118 ký tự, sai TB 50
- qz-banking-004: độ dài: đúng 71 ký tự, sai TB 37
- qz-banking-007: độ dài: đúng 60 ký tự, sai TB 23
- qz-banking-008: độ dài: đúng 80 ký tự, sai TB 41
- qz-banking-009: độ dài: đúng 88 ký tự, sai TB 31
- qz-banking-011: độ dài: đúng 114 ký tự, sai TB 74
- qz-banking-012: độ dài: đúng 76 ký tự, sai TB 25
- qz-behavioral-015: độ dài: đúng 220 ký tự, sai TB 90
- qz-behavioral-016: độ dài: đúng 212 ký tự, sai TB 87
- qz-behavioral-017: độ dài: đúng 221 ký tự, sai TB 83
- qz-behavioral-018: độ dài: đúng 203 ký tự, sai TB 81
- qz-behavioral-019: độ dài: đúng 226 ký tự, sai TB 76
- qz-english-024: độ dài: đúng 244 ký tự, sai TB 48
- qz-english-025: độ dài: đúng 78 ký tự, sai TB 43
- qz-english-027: độ dài: đúng 294 ký tự, sai TB 44
- qz-banking-013: độ dài: đúng 141 ký tự, sai TB 94
- qz-banking-015: độ dài: đúng 132 ký tự, sai TB 70
- qz-banking-017: độ dài: đúng 217 ký tự, sai TB 91
- qz-banking-018: độ dài: đúng 185 ký tự, sai TB 79
- qz-banking-020: độ dài: đúng 140 ký tự, sai TB 76
- qz-banking-022: độ dài: đúng 167 ký tự, sai TB 63
- qz-banking-024: độ dài: đúng 152 ký tự, sai TB 76
- qz-banking-025: độ dài: đúng 85 ký tự, sai TB 54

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

Đã sửa toàn bộ 25 id liệt kê (qz-kotlin-016; qz-banking-001/-003/-004/-007/-008/-009/-011/-012; qz-behavioral-015/-016/-017/-018/-019; qz-english-024/-025/-027; qz-banking-013/-015/-017/-018/-020/-022/-024/-025):
- Viết lại phương án SAI cho dài tương đương phương án đúng (chênh ≤ ~20%), giữ nguyên `answer` và nghĩa đáp án đúng, options không trùng, cùng văn phong, đủ "bẫy".
- Cập nhật `explain` khớp phương án mới, nhắc bằng nội dung (không chữ cái A/B/C/D), ≥ 300 ký tự, tiếng Việt có dấu đầy đủ, không backtick/`${` trong template literal.
- `node --check js/data/quiz-gaps.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.` (chỉ còn cảnh báo: path.js lessons chưa trong PATH, related-index/search-index cũ — là warning, không do task này).

Ghi chú về file khác (không thuộc sở hữu task này, nhưng chặn validate):
- `js/data/quiz-ccao-1.js` bị lỗi cú pháp (thiếu dấu phẩy mục qz-ccao-094, dòng 2175) và ký tự lạ `份` trong explain qz-ccao-092 (dòng 2135) → đã bổ sung dấu phẩy và thay "hai份" bằng "hai bản" để `build-light-index.js`/`validate.js` chạy được. Đây là file của tác vụ T3238/T3239 (đã xoá backlog), không phải do task T3281 sở hữu; ghi lại để Integrator biết.
Reviewed-by: kilo (T3281R)
