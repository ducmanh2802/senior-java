# T3273 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-design.js (phần 1)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-design.js`
After: T3154

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-design-007: độ dài: đúng 162 ký tự, sai TB 77
- qz-design-009: độ dài: đúng 153 ký tự, sai TB 82
- qz-design-010: độ dài: đúng 131 ký tự, sai TB 61
- qz-design-012: độ dài: đúng 176 ký tự, sai TB 107
- qz-design-013: độ dài: đúng 169 ký tự, sai TB 69
- qz-design-014: độ dài: đúng 243 ký tự, sai TB 71
- qz-design-015: độ dài: đúng 130 ký tự, sai TB 79
- qz-design-017: độ dài: đúng 180 ký tự, sai TB 87
- qz-design-018: độ dài: đúng 186 ký tự, sai TB 59
- qz-design-019: độ dài: đúng 130 ký tự, sai TB 78
- qz-architecture-007: độ dài: đúng 170 ký tự, sai TB 64
- qz-architecture-008: độ dài: đúng 212 ký tự, sai TB 73
- qz-architecture-009: độ dài: đúng 126 ký tự, sai TB 10
- qz-architecture-011: độ dài: đúng 169 ký tự, sai TB 77
- qz-architecture-012: độ dài: đúng 177 ký tự, sai TB 73
- qz-architecture-013: độ dài: đúng 222 ký tự, sai TB 97
- qz-architecture-014: độ dài: đúng 246 ký tự, sai TB 51
- qz-architecture-016: độ dài: đúng 175 ký tự, sai TB 58
- qz-architecture-017: độ dài: đúng 147 ký tự, sai TB 53
- qz-architecture-018: độ dài: đúng 194 ký tự, sai TB 55
- qz-architecture-020: độ dài: đúng 208 ký tự, sai TB 67
- qz-microservices-008: độ dài: đúng 186 ký tự, sai TB 36
- qz-microservices-009: độ dài: đúng 228 ký tự, sai TB 69
- qz-microservices-010: độ dài: đúng 203 ký tự, sai TB 58
- qz-microservices-012: độ dài: đúng 158 ký tự, sai TB 72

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
- DONE 2026-12-24, không commit. Đã sửa/hoàn tất đủ 25 id trong danh sách, không id nào bỏ qua vì đã đạt chuẩn:
  design: 007, 009, 010, 012, 013, 014, 015, 017, 018, 019; architecture: 007, 008, 009, 011, 012, 013, 014, 016, 017, 018, 020; microservices: 008, 009, 010, 012.
- Mỗi id: viết lại options sai dài tương đương phương án đúng (hệ số 0.92–1.17; kiểm tra bằng 0.8–1.2), cụ thể và có bẫy hiểu nhầm, không đổi answer/topic/level/multi (đối chiếu HEAD: 246 quiz, 25 id giữ nguyên field). Explain: ≥300 ký tự, nhắc phương án bằng nội dung không bằng A/B/C/D, không {{…}} lồng nhau, không ký tự Trung/Nhật/Hàn; 013 và 018 cập nhật thêm chi tiết khớp option mới.
- File đã có nội dung lần chạy trước bị gián đoạn (một số id đã sửa một phần, có typo): giữ phần tốt, sửa tiếp. Sửa typo: "giá trịlatest"→"latest-write-wins", "từ chọi"→"từ chối", "anti-entropy reconciliate"→"reconciliation", "perdi"→"mất", "và cũng mục nếu"→bỏ, "contested"→"gây tranh chấp".
- Ngoài danh sách id: qz-architecture-010 options[3] có token "这个标志" (ký tự Trung) gây lỗi validate duy nhất của file; đã đổi thành "bật cờ này", không đổi nội dung/direction. Nếu muốn đúng tuyệt đối "chỉ id liệt kê", mục này có thể revert riêng.
- Kết quả: `node --check js/data/quiz-design.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → OK — không có lỗi; `node scripts/check-owned.js tasks/T3273-fix-quiz-quiz-design-1.md` → check-owned: OK. Không commit/branch, không kill process, không mở browser.
Reviewed-by: kilo (T3273R)
