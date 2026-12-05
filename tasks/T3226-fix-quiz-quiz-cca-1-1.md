# T3226 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-cca-1.js (phần 1)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-cca-1.js`
After: T3141

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-cca-001: độ dài: đúng 71 ký tự, sai TB 46
- qz-cca-002: độ dài: đúng 96 ký tự, sai TB 61
- qz-cca-004: độ dài: đúng 82 ký tự, sai TB 30
- qz-cca-005: độ dài: đúng 120 ký tự, sai TB 33
- qz-cca-006: độ dài: đúng 91 ký tự, sai TB 50
- qz-cca-007: độ dài: đúng 70 ký tự, sai TB 45
- qz-cca-008: độ dài: đúng 73 ký tự, sai TB 38
- qz-cca-009: độ dài: đúng 69 ký tự, sai TB 41
- qz-cca-010: độ dài: đúng 76 ký tự, sai TB 44
- qz-cca-011: độ dài: đúng 67 ký tự, sai TB 33
- qz-cca-013: độ dài: đúng 60 ký tự, sai TB 30
- qz-cca-014: độ dài: đúng 80 ký tự, sai TB 42
- qz-cca-015: độ dài: đúng 93 ký tự, sai TB 47
- qz-cca-016: độ dài: đúng 83 ký tự, sai TB 45
- qz-cca-017: độ dài: đúng 77 ký tự, sai TB 50
- qz-cca-018: độ dài: đúng 69 ký tự, sai TB 39
- qz-cca-019: độ dài: đúng 70 ký tự, sai TB 49
- qz-cca-020: độ dài: đúng 80 ký tự, sai TB 37
- qz-cca-021: độ dài: đúng 65 ký tự, sai TB 45
- qz-cca-022: độ dài: đúng 64 ký tự, sai TB 32
- qz-cca-023: độ dài: đúng 75 ký tự, sai TB 45
- qz-cca-025: độ dài: đúng 65 ký tự, sai TB 39
- qz-cca-026: độ dài: đúng 80 ký tự, sai TB 36
- qz-cca-027: độ dài: đúng 78 ký tự, sai TB 40
- qz-cca-028: độ dài: đúng 72 ký tự, sai TB 35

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
`node --check js/data/quiz-cca-1.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes

## Notes
- node --check quiz-cca-1.js: OK. build-light-index/validate blocked by pre-existing syntax error in lessons-microservices.js (successCount), unrelated to this task.
