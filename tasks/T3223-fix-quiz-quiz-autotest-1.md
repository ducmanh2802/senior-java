# T3223 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-autotest.js (phần 1)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-autotest.js`
After: T3140

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-autotest-001: độ dài: đúng 78 ký tự, sai TB 45
- qz-autotest-003: độ dài: đúng 80 ký tự, sai TB 33
- qz-autotest-005: độ dài: đúng 45 ký tự, sai TB 19
- qz-autotest-006: độ dài: đúng 57 ký tự, sai TB 22
- qz-autotest-008: độ dài: đúng 56 ký tự, sai TB 17
- qz-autotest-009: độ dài: đúng 67 ký tự, sai TB 22
- qz-autotest-010: độ dài: đúng 62 ký tự, sai TB 17
- qz-autotest-011: độ dài: đúng 43 ký tự, sai TB 17
- qz-autotest-012: độ dài: đúng 69 ký tự, sai TB 17
- qz-autotest-013: độ dài: đúng 28 ký tự, sai TB 10
- qz-autotest-014: độ dài: đúng 11 ký tự, sai TB 4
- qz-autotest-016: độ dài: đúng 125 ký tự, sai TB 62
- qz-autotest-017: độ dài: đúng 85 ký tự, sai TB 51
- qz-autotest-019: độ dài: đúng 118 ký tự, sai TB 53
- qz-autotest-020: độ dài: đúng 144 ký tự, sai TB 64
- qz-autotest-022: {{…}} lồng nhau
- qz-autotest-025: độ dài: đúng 204 ký tự, sai TB 63
- qz-autotest-026: độ dài: đúng 104 ký tự, sai TB 71
- qz-autotest-027: độ dài: đúng 94 ký tự, sai TB 62
- qz-autotest-028: độ dài: đúng 148 ký tự, sai TB 65
- qz-autotest-030: độ dài: đúng 131 ký tự, sai TB 66
- qz-autotest-031: độ dài: đúng 87 ký tự, sai TB 49
- qz-autotest-032: độ dài: đúng 79 ký tự, sai TB 34
- qz-autotest-033: độ dài: đúng 77 ký tự, sai TB 25
- qz-autotest-034: độ dài: đúng 75 ký tự, sai TB 31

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
`node --check js/data/quiz-autotest.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
- Đã sửa (từ lần chạy trước, đã xác nhận lại tại HEAD): qz-autotest-001 — đáp án đúng 78 ký tự, 3 phương án sai 76/66/63 (TB 68, chênh ~13%); explain 674 ký tự, nêu phương án theo nội dung, không nhắc A/B/C/D; `answer` vẫn 1.
- Đã bỏ qua vì đã đạt chuẩn tại HEAD (24 id): qz-autotest-003, 005, 006, 008, 009, 010, 011, 012, 013, 014, 016, 017, 019, 020, 022, 025, 026, 027, 028, 030, 031, 032, 033, 034. Toàn bộ 25 id đều đạt: ratio đáp án đúng/TB sai 1.00–1.16 (trong ~20%), explain ≥ 300 ký tự (min 359), không nhắc lựa chọn bằng A/B/C/D (các chữ cái còn lại nằm trong inline code/VD Java, không phải chỉ phương án), có dấu đầy đủ, 4 options/answer hợp lệ, không field lạ.
- qz-autotest-022: đã bỏ `{{...}}` lồng nhau (không còn `{{...{...}…}}`); options 76/86/101/124, đáp án 101 (TB sai 95, chênh ~6%).
- Đã chạy: `node --check js/data/quiz-autotest.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3223-fix-quiz-quiz-autotest-1.md` → `check-owned: OK`.
- Không commit, không sửa file khác, không đổi id/answer/level; không xoá mục.
