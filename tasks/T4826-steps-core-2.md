# T4826 — Màn chơi thật: steps đợt 2 cho track core

Status: DONE
Agent: claude
After: T4803
Owns: `js/data/steps-core.js`

Thuộc dự án "Học như chơi game" (plan `docs/superpowers/plans/2026-12-31-game-learning.md`, Task 13; schema ở AGENTS.md mục 19, có sau khi T4802 xong). Mẫu: `js/data/steps-core.js` và các task T4803–T4809.

## Việc cần làm
1. Đọc AGENTS.md mục 19 (schema `window.LESSON_STEPS`, 4 type: predict, order, tapline, blank) và file mẫu `js/data/steps-core.js`.
2. Lấy 8 bài **tiếp theo** của track core chưa có step (sau các bài đợt 1 đã có trong `js/data/steps-core.js`). Bài nằm ở file `js/data/lessons-core*.js` (track có thể tách nhiều file, xem `js/core/data-manifest.js`). Đọc từng bài bằng `node scripts/qtool.js show <file> <id>` (không đọc cả file).
3. Mỗi bài viết 2–6 step, gắn vào các mục `###` **chưa có câu kiểm tra (check) nói về nội dung đó**; `heading` chép nguyên văn dòng `###` (bỏ "### ").
4. Cả task phải có đủ 4 type. Đáp án `predict` rải đều 0–3. `explain` giải thích vì sao đúng và vì sao phương án sai là sai.
5. Code trong step đúng Java 17 (SQL: PostgreSQL 15+; YAML/config: Spring Boot 3.x). Đoạn `predict` có code Java phải chạy thử bằng `"/c/Program Files/Java/jdk-17/bin/java"` (file tạm trong `.tmp/`) và ghi output thật. Track không có code chạy được (microservices, security, ai…) thì dùng `order` (sắp bước của một luồng), `tapline` (tìm dòng cấu hình/code sai) và `predict` dạng tình huống "điều gì xảy ra".

## Luật
- Đọc AGENTS.md trước. Viết tiếng Việt CÓ DẤU, thuật ngữ giữ tiếng Anh. Không lẫn chữ Trung/Nhật/Hàn.
- Chỉ sửa `js/data/steps-core.js` (tạo mới nếu chưa có, theo mẫu steps-core.js; nếu T4802 chưa đăng ký file này trong manifest thì ghi đề xuất vào Notes, không sửa file khác). Không sửa lessons-*.js. Đợt 2: chỉ THÊM, không sửa step đã có.
- Không backtick, không `${` trong template literal.

## Nghiệm thu
`node --check js/data/steps-core.js`; `node scripts/validate.js` → `OK — không có lỗi.` (không có cảnh báo heading mồ côi cho step của bạn); `node scripts/check-owned.js tasks/<file task này>` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE` + Notes liệt kê bài và số step mỗi type.

## Notes
- Thêm 35 step (viết với id tạm 101..135; integrator đã đánh số lại thành step-core-039..073 khi gộp với đợt 1) cho 8 bài lesson-core-010..017; giữ nguyên step-core-001/002.
- Theo bài (predict/order/tapline/blank):
  - lesson-core-010: 1/1/1/1 (039–042)
  - lesson-core-011: 1/1/1/1 (043–046)
  - lesson-core-012: 2/1/1/0 (047–050)
  - lesson-core-013: 2/0/1/1 (051–054)
  - lesson-core-014: 2/1/1/1 (055–059)
  - lesson-core-015: 1/1/1/1 (060–063)
  - lesson-core-016: 2/1/1/1 (064–068)
  - lesson-core-017: 2/1/1/1 (069–073)
- Tổng theo type: predict 13, tapline 8, order 7, blank 7. Đáp án predict: 0→3, 1→4, 2→3, 3→3 (tối đa 31%).
- 13 predict đều đã biên dịch + chạy bằng JDK 17 (.tmp/step-core-NNN/Main.java), phương án đúng chép từ output thật; đoạn tapline/blank có thể chạy (divide, parseDouble, raw type, Email.equals, Objects.hash, choice) cũng đã chạy thử.
- Heading chép nguyên văn dòng ### (kể cả "Senior tip:", "Money record: equals, hashCode, compareTo nhất quá", "Viễn thực tế: chia tiền và lỗi 1 xu"); nội dung step tránh trùng các câu check có sẵn của bài.
- Nghiệm thu: node --check OK; node scripts/check-steps.js OK; node scripts/validate.js → "OK — không có lỗi." (không cảnh báo step-core); node scripts/check-owned.js → "check-owned: OK (js/data/steps-core.js)".
- 2027-01-01 integrator: viết + review đối kháng (workflow Claude), kiểm lại toàn bộ trong bản gộp: node --check, test-play 53/53 (cả TZ=America/New_York), test-game 32, test-sync 26, check-steps OK, validate OK, check-budget OK; predict chạy lại bằng JDK 17 29/29 khớp; UI #/play kiểm trình duyệt 360 tối + 1280 sáng, 0 lỗi console.
Reviewed-by: Claude adversarial review + integrator browser QA
