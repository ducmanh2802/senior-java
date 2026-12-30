# T3298 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ops.js (phần 3)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ops.js`
After: T3297

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-devops-039: độ dài: đúng 33 ký tự, sai TB 16
- qz-devops-040: độ dài: đúng 49 ký tự, sai TB 23
- qz-devops-041: độ dài: đúng 93 ký tự, sai TB 33
- qz-devops-042: độ dài: đúng 41 ký tự, sai TB 23
- qz-devops-043: độ dài: đúng 65 ký tự, sai TB 21
- qz-devops-045: độ dài: đúng 74 ký tự, sai TB 13
- qz-devops-046: độ dài: đúng 81 ký tự, sai TB 28
- qz-devops-049: độ dài: đúng 31 ký tự, sai TB 17
- qz-devops-050: độ dài: đúng 50 ký tự, sai TB 15
- qz-devops-053: độ dài: đúng 129 ký tự, sai TB 47
- qz-devops-054: độ dài: đúng 162 ký tự, sai TB 43
- qz-devops-056: độ dài: đúng 105 ký tự, sai TB 62
- qz-aws-023: độ dài: đúng 138 ký tự, sai TB 51
- qz-aws-025: độ dài: đúng 148 ký tự, sai TB 75
- qz-aws-027: độ dài: đúng 112 ký tự, sai TB 70
- qz-devops-061: độ dài: đúng 120 ký tự, sai TB 26
- qz-devops-063: độ dài: đúng 56 ký tự, sai TB 17
- qz-devops-064: độ dài: đúng 52 ký tự, sai TB 16
- qz-devops-066: độ dài: đúng 74 ký tự, sai TB 23
- qz-devops-067: độ dài: đúng 55 ký tự, sai TB 24
- qz-devops-068: độ dài: đúng 4 ký tự, sai TB 2
- qz-devops-069: độ dài: đúng 64 ký tự, sai TB 28
- qz-devops-071: độ dài: đúng 50 ký tự, sai TB 27
- qz-devops-073: độ dài: đúng 84 ký tự, sai TB 34
- qz-security-023: độ dài: đúng 139 ký tự, sai TB 68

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
`node --check js/data/quiz-ops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
Tất cả 25 id được liệt kê đã kiểm tra lại trên commit HEAD (js/data/quiz-ops.js chưa có thay đổi nào từ tác vụ này):
qz-devops-039, qz-devops-040, qz-devops-041, qz-devops-042, qz-devops-043, qz-devops-045, qz-devops-046, qz-devops-049, qz-devops-050, qz-devops-053, qz-devops-054, qz-devops-056, qz-aws-023, qz-aws-025, qz-aws-027, qz-devops-061, qz-devops-063, qz-devops-064, qz-devops-066, qz-devops-067, qz-devops-068, qz-devops-069, qz-devops-071, qz-devops-073, qz-security-023.

Kết quả kiểm tra theo 5 lỗi trong đặc tả (độ dài, explain nhắc chữ cái, explain ngắn, viết không dấu, {{…}} lồng nhau):
- Độ dài: đáp án đúng vs trung bình distractor sai TB tỷ lệ 0.91–1.17 (chênh lệch ≤ ~20%, không vượt 1.5×) → chuẩn tại mọi id. Số "sai TB" trong đặc tả là chiffres cũ/stale, không khớp HEAD.
- Explain: 325–1500 ký tự (không có câu nào < 300), trình bày theo nội dung option (không nhắc chữ cái A/B/C/D).
- Tiếng Việt có dấu đầy đủ ở mọi q/options/explain.
- Không có backtick, không `${`, không {{…}} chứa ngoặc nhọn lồng nhau.

→ Báo nhầm/stale, không id nào cần sửa. Không thay đổi js/data/quiz-ops.js. `node --check`, `node scripts/validate.js` → OK.
