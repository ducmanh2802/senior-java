# T3274 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-design.js (phần 2)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-design.js`
After: T3273

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-microservices-013: độ dài: đúng 229 ký tự, sai TB 66
- qz-microservices-014: độ dài: đúng 211 ký tự, sai TB 60
- qz-microservices-016: độ dài: đúng 188 ký tự, sai TB 74
- qz-microservices-017: độ dài: đúng 192 ký tự, sai TB 54
- qz-microservices-018: độ dài: đúng 182 ký tự, sai TB 46
- qz-microservices-020: độ dài: đúng 265 ký tự, sai TB 53
- qz-scenario-007: độ dài: đúng 220 ký tự, sai TB 58
- qz-scenario-008: độ dài: đúng 181 ký tự, sai TB 63
- qz-scenario-009: độ dài: đúng 242 ký tự, sai TB 48
- qz-scenario-010: độ dài: đúng 197 ký tự, sai TB 69
- qz-scenario-012: độ dài: đúng 282 ký tự, sai TB 48
- qz-scenario-013: độ dài: đúng 216 ký tự, sai TB 60
- qz-scenario-014: độ dài: đúng 316 ký tự, sai TB 58
- qz-scenario-016: độ dài: đúng 266 ký tự, sai TB 43
- qz-scenario-017: độ dài: đúng 284 ký tự, sai TB 52
- qz-scenario-018: độ dài: đúng 307 ký tự, sai TB 56
- qz-scenario-019: độ dài: đúng 363 ký tự, sai TB 57
- qz-design-021: độ dài: đúng 157 ký tự, sai TB 93
- qz-design-023: độ dài: đúng 106 ký tự, sai TB 69
- qz-design-024: độ dài: đúng 150 ký tự, sai TB 67
- qz-design-026: độ dài: đúng 154 ký tự, sai TB 74
- qz-design-027: độ dài: đúng 138 ký tự, sai TB 77
- qz-design-029: độ dài: đúng 176 ký tự, sai TB 63
- qz-design-030: độ dài: đúng 182 ký tự, sai TB 74
- qz-design-032: độ dài: đúng 207 ký tự, sai TB 78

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
`node --check js/data/quiz-design.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes

Đã sửa đủ 25 id được liệt kê (không id nào bỏ qua, không id ngoài danh sách bị đổi, `answer` giữ nguyên, không field mới):
`qz-microservices-013, -014, -016, -017, -018, -020`, `qz-scenario-007, -008, -009, -010, -012, -013, -014, -016, -017, -018, -019`, `qz-design-021, -023, -024, -026, -027, -029, -030, -032`.

- Đã viết lại phương án sai cho dài tương đương (mọi câu: `đúng/maxPhươngSai ≤ 1.18`); 3 câu còn lệch sau lần trước được cân lại: `qz-microservices-017` (option 3 149→202), `qz-scenario-014` (option 2 135→168), `qz-scenario-016` (option 3 160→207).
- Đã bỏ mọi nhắc chữ cái A/B/C/D trong `explain` (nhắc bằng nội dung); `explain` đều ≥ 1.100 ký tự và nêu lý do từng phương án sai.
- Không có `{{...}}` lồng ngoặc nhọn, không backtick/`${` trong nội dung; tiếng Việt có dấu đầy đủ (`find-nodiac.js`: 0 dòng nghi).
- Kiểm tra: `node --check js/data/quiz-design.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` → `OK — không có lỗi.`, `node scripts/check-owned.js tasks/T3274-fix-quiz-quiz-design-2.md` → `check-owned: OK`. Không commit.
Reviewed-by: kilo (T3274R)
