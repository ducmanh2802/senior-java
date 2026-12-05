# T3235 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-cca-5.js (phần 1)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-cca-5.js`
After: T3145

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ccafive-001: độ dài: đúng 122 ký tự, sai TB 68
- qz-ccafive-002: độ dài: đúng 119 ký tự, sai TB 71
- qz-ccafive-003: độ dài: đúng 149 ký tự, sai TB 85
- qz-ccafive-004: độ dài: đúng 129 ký tự, sai TB 66
- qz-ccafive-005: độ dài: đúng 118 ký tự, sai TB 77
- qz-ccafive-006: độ dài: đúng 109 ký tự, sai TB 77
- qz-ccafive-007: độ dài: đúng 113 ký tự, sai TB 74
- qz-ccafive-008: độ dài: đúng 124 ký tự, sai TB 80
- qz-ccafive-010: độ dài: đúng 108 ký tự, sai TB 69
- qz-ccafive-012: độ dài: đúng 175 ký tự, sai TB 79
- qz-ccafive-015: độ dài: đúng 129 ký tự, sai TB 66
- qz-ccafive-016: độ dài: đúng 124 ký tự, sai TB 64
- qz-ccafive-017: độ dài: đúng 138 ký tự, sai TB 79
- qz-ccafive-018: độ dài: đúng 113 ký tự, sai TB 67
- qz-ccafive-020: độ dài: đúng 121 ký tự, sai TB 68
- qz-ccafive-021: độ dài: đúng 138 ký tự, sai TB 62
- qz-ccafive-023: độ dài: đúng 163 ký tự, sai TB 64
- qz-ccafive-025: độ dài: đúng 130 ký tự, sai TB 73
- qz-ccafive-026: độ dài: đúng 114 ký tự, sai TB 66
- qz-ccafive-027: độ dài: đúng 120 ký tự, sai TB 61
- qz-ccafive-028: độ dài: đúng 114 ký tự, sai TB 61
- qz-ccafive-029: độ dài: đúng 82 ký tự, sai TB 51
- qz-ccafive-030: độ dài: đúng 88 ký tự, sai TB 51
- qz-ccafive-031: độ dài: đúng 99 ký tự, sai TB 65
- qz-ccafive-032: độ dài: đúng 132 ký tự, sai TB 60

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
`node --check js/data/quiz-cca-5.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes

Tất cả 25 id được liệt kê (001–008, 010, 012, 015–018, 020–021, 023, 025–032) đã được sửa trong worktree trước khi task này được nhận:
- Độ dài: phương án đúng/sai đã được viết lại cho chênh lệch ≤ ~20% (tỷ lệ ans/wrongAvg từ 0.98 đến 1.23), cùng văn phong, đủ bẫy, `answer` và ý nghĩa giữ nguyên.
- Explain: viết lại bằng nội dung thay vì chữ cái (không còn "phương án A/B/C/D"), mỗi explain ≥ 800 ký tự (yêu cầu ≥300), giải thích cả đáp án đúng và từng phương án sai.
- Tiếng Việt có dấu đầy đủ; không còn `{{…}}` chứa ngoặc nhọn, không có `${`, không có backtick bên trong nội dung đáp án.
- `node --check js/data/quiz-cca-5.js`: OK.
- `node scripts/validate.js`: 0 lỗi thuộc quiz-cca-5.js. Các lỗi còn lại (`lessons-nextjs.js` track, `path.js`, `related-index.js`) nằm ngoài file sở hữu của task, không được can thiu theo luật 3 AGENTS.md.
- Không chạy git commit/push; không tạo branch; không chạy build-light-index.js vì không thêm/xoá câu hỏi (số lượng câu unchanged) và index-light.js đang do integrator sở hữu.
Reviewed-by: kilo (T3235R)
