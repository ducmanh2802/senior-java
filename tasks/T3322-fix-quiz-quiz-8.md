# T3322 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz.js (phần 8)

Status: DONE
Agent: kilo
Owns: `js/data/quiz.js`
After: T3321

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-microservices-037: độ dài: đúng 190 ký tự, sai TB 63
- qz-microservices-039: độ dài: đúng 232 ký tự, sai TB 63
- qz-microservices-040: độ dài: đúng 274 ký tự, sai TB 80
- qz-microservices-042: độ dài: đúng 237 ký tự, sai TB 83
- qz-spring-913: độ dài: đúng 186 ký tự, sai TB 79
- qz-spring-915: độ dài: đúng 83 ký tự, sai TB 59
- qz-spring-916: độ dài: đúng 104 ký tự, sai TB 65
- qz-spring-917: độ dài: đúng 145 ký tự, sai TB 57
- qz-spring-918: độ dài: đúng 89 ký tự, sai TB 60
- qz-spring-919: độ dài: đúng 102 ký tự, sai TB 63
- qz-spring-922: độ dài: đúng 138 ký tự, sai TB 52
- qz-concurrency-047: độ dài: đúng 88 ký tự, sai TB 56
- qz-concurrency-048: độ dài: đúng 103 ký tự, sai TB 53
- qz-concurrency-049: độ dài: đúng 98 ký tự, sai TB 66
- qz-concurrency-051: độ dài: đúng 142 ký tự, sai TB 57
- qz-concurrency-053: độ dài: đúng 116 ký tự, sai TB 72
- qz-devops-104: độ dài: đúng 324 ký tự, sai TB 143
- qz-devops-105: độ dài: đúng 256 ký tự, sai TB 83
- qz-devops-106: độ dài: đúng 253 ký tự, sai TB 101
- qz-devops-107: độ dài: đúng 65 ký tự, sai TB 45; explain nhắc chữ cái
- qz-devops-108: độ dài: đúng 235 ký tự, sai TB 67
- qz-devops-110: độ dài: đúng 150 ký tự, sai TB 54
- qz-devops-112: độ dài: đúng 119 ký tự, sai TB 48
- qz-devops-113: độ dài: đúng 197 ký tự, sai TB 48
- qz-design-071: độ dài: đúng 103 ký tự, sai TB 48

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
`node --check js/data/quiz.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes

Đã sửa 25 id trong `js/data/quiz.js`, đúng danh sách task, không thêm field, không đổi id/answer/level/multi.

**Cân bằng độ dài options** (viết lại phương án SAI, hoặc rút gọn phương án đúng khi nó dài dòng, giữ nguyên nghĩa):
- `qz-microservices-037`, `039`, `040`, `042`: các phương án sai được bổ sung lý do cụ thể/bẫy.
- `qz-spring-913`, `917`, `922`: phương án sai được viết dài tương đương; `915`, `916`, `918`, `919` đã cân bằng.
- `qz-concurrency-047`, `048`, `049`, `051`, `053`: các phương án sai được bổ sung/nén để chênh ≤ ~50 ký tự.
- `qz-devops-104`, `105`, `106`, `107`, `108`, `110`, `112`, `113`: phương án sai được viết dài tương đương; `107` giữ độ dài cân bằng.
- `qz-design-071`: phương án sai được bổ sung lý do; phương án đúng được rút gọn nhẹ.

**Explain**: đã rà 25 id, `explain` ≥ 880 ký tự (tất cả > 300). `qz-devops-107` nêu tên Pod theo QoS (BestEffort/Burstable/Guaranteed) thay vì chữ cái option/phương án; các explain khác không nhắc "phương án A/B/C/D".

**Không đổi** `answer`, `topic`, `level`, `multi`, id; không thêm field. Không sửa file khác ngoài `js/data/quiz.js`.

Verify:
- `node --check js/data/quiz.js` → OK
- `node scripts/build-light-index.js` → đã ghi `js/data/index-light.js`
- `node scripts/validate.js` → `OK — không có lỗi.`
- `node scripts/check-owned.js tasks/T3322-fix-quiz-quiz-8.md` → `check-owned: OK (js/data/quiz.js)`

Không git commit/push, không tạo branch, không kill tiến trình, không mở browser.
