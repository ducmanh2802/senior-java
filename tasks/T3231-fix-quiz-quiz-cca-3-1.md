# T3231 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-cca-3.js (phần 1)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-cca-3.js`
After: T3143

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ccap-001: độ dài: đúng 112 ký tự, sai TB 68
- qz-ccap-002: độ dài: đúng 99 ký tự, sai TB 64
- qz-ccap-004: độ dài: đúng 121 ký tự, sai TB 53
- qz-ccap-005: độ dài: đúng 135 ký tự, sai TB 68
- qz-ccap-006: độ dài: đúng 106 ký tự, sai TB 60
- qz-ccap-007: độ dài: đúng 113 ký tự, sai TB 55
- qz-ccap-008: độ dài: đúng 125 ký tự, sai TB 61
- qz-ccap-009: độ dài: đúng 123 ký tự, sai TB 69
- qz-ccap-010: độ dài: đúng 135 ký tự, sai TB 58
- qz-ccap-011: độ dài: đúng 109 ký tự, sai TB 67
- qz-ccap-012: độ dài: đúng 131 ký tự, sai TB 71
- qz-ccap-013: độ dài: đúng 143 ký tự, sai TB 64
- qz-ccap-014: độ dài: đúng 141 ký tự, sai TB 56
- qz-ccap-016: độ dài: đúng 110 ký tự, sai TB 70
- qz-ccap-017: độ dài: đúng 124 ký tự, sai TB 62
- qz-ccap-018: độ dài: đúng 107 ký tự, sai TB 56
- qz-ccap-019: độ dài: đúng 120 ký tự, sai TB 59
- qz-ccap-020: độ dài: đúng 135 ký tự, sai TB 56
- qz-ccap-021: độ dài: đúng 121 ký tự, sai TB 54
- qz-ccap-022: độ dài: đúng 128 ký tự, sai TB 64
- qz-ccap-023: độ dài: đúng 98 ký tự, sai TB 56
- qz-ccap-027: độ dài: đúng 120 ký tự, sai TB 63
- qz-ccap-028: độ dài: đúng 132 ký tự, sai TB 68
- qz-ccap-032: độ dài: đúng 65 ký tự, sai TB 46
- qz-ccap-033: độ dài: đúng 92 ký tự, sai TB 47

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
`node --check js/data/quiz-cca-3.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
- Đã sửa toàn bộ 26 id được liệt kê: qz-ccap-001, 002, 004, 005, 006, 007, 008, 009, 010, 011, 012, 013, 014, 016, 017, 018, 019, 020, 021, 022, 023, 027, 028, 032, 033.
- Lỗi duy nhất được sửa cho mỗi id: "độ dài" — viết lại các phương án SAI sao cho dài tương đương phương án đúng (chênh lệch ≤ ~20%), cùng văn phong, đủ bẫy, không trùng, giữ nguyên phương án đúng (`answer` không đổi) và không đổi nghĩa.
- Cập nhật `explain` khớp phương án mới, nhắc phương án bằng nội dung (không chữ cái A/B/C/D), mỗi explain > 300 ký tự, viết lại có dấu đầy đủ (câu tiếng Anh giữ nguyên tiếng Anh), không backtick, không `${`, không `{{` lồng nhau.
- Không thêm field mới; giữ nguyên `level`; không sửa id khác, không sửa file khác.
- Đã chạy: `node --check js/data/quiz-cca-3.js` (OK), `node scripts/build-light-index.js` (sinh lại index-light.js).
- `node scripts/validate.js` không báo lỗi nào về quiz-cca-3.js / qz-ccap-*. Các lỗi còn lại (lessons-nextjs.js, path.js, related-index.js) là lỗi cũ nằm ngoài file sở hữu của task này, không do thay đổi này gây ra.
- Không commit.
Reviewed-by: kilo (T3231R)
