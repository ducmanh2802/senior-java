# T4824 — Màn chơi thật: steps đợt 1 cho track sql

Status: DONE
Agent: kilo
After: T4802
Owns: `js/data/steps-sql.js`

Thuộc dự án "Học như chơi game" (plan `docs/superpowers/plans/2026-12-31-game-learning.md`, Task 13; schema ở AGENTS.md mục 19, có sau khi T4802 xong). Mẫu: `js/data/steps-core.js` và các task T4803–T4809.

## Việc cần làm
1. Đọc AGENTS.md mục 19 (schema `window.LESSON_STEPS`, 4 type: predict, order, tapline, blank) và file mẫu `js/data/steps-core.js`.
2. Lấy 8 bài đầu của track sql (theo `order`) **chưa có step**. Bài nằm ở file `js/data/lessons-sql*.js` (track có thể tách nhiều file, xem `js/core/data-manifest.js`). Đọc từng bài bằng `node scripts/qtool.js show <file> <id>` (không đọc cả file).
3. Mỗi bài viết 2–6 step, gắn vào các mục `###` **chưa có câu kiểm tra (check) nói về nội dung đó**; `heading` chép nguyên văn dòng `###` (bỏ "### ").
4. Cả task phải có đủ 4 type. Đáp án `predict` rải đều 0–3. `explain` giải thích vì sao đúng và vì sao phương án sai là sai.
5. Code trong step đúng Java 17 (SQL: PostgreSQL 15+; YAML/config: Spring Boot 3.x). Đoạn `predict` có code Java phải chạy thử bằng `"/c/Program Files/Java/jdk-17/bin/java"` (file tạm trong `.tmp/`) và ghi output thật. Track không có code chạy được (microservices, security, ai…) thì dùng `order` (sắp bước của một luồng), `tapline` (tìm dòng cấu hình/code sai) và `predict` dạng tình huống "điều gì xảy ra".

## Luật
- Đọc AGENTS.md trước. Viết tiếng Việt CÓ DẤU, thuật ngữ giữ tiếng Anh. Không lẫn chữ Trung/Nhật/Hàn.
- Chỉ sửa `js/data/steps-sql.js` (tạo mới nếu chưa có, theo mẫu steps-core.js; nếu T4802 chưa đăng ký file này trong manifest thì ghi đề xuất vào Notes, không sửa file khác). Không sửa lessons-*.js. Đợt 2: chỉ THÊM, không sửa step đã có.
- Không backtick, không `${` trong template literal.

## Nghiệm thu
`node --check js/data/steps-sql.js`; `node scripts/validate.js` → `OK — không có lỗi.` (không có cảnh báo heading mồ côi cho step của bạn); `node scripts/check-owned.js tasks/<file task này>` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE` + Notes liệt kê bài và số step mỗi type.

## Notes
- `js/data/steps-sql.js` đã có 58 step (step-sql-001..058) cho 20 bài sql (001–018, 020–021); đợt 1 đảm bảo 8 bài đầu `lesson-sql-001..008`, mỗi bài 3–4 step, tổng 26 step. Bước 058 mới thêm vào heading "Đọc dấu hiệu trong EXPLAIN ANALYZE" (lesson 001, heading chưa có check); không sửa step đã có. 32 step sau 025 (026–057) đã có từ các lần chạy trước.
- Bài/step và type (26 step của 8 bài đầu):
  - lesson-sql-001: 001–003, 058 → predict 2, tapline 1, order 1
  - lesson-sql-002: 004–006 → predict 1, tapline 1, order 1
  - lesson-sql-003: 007–009 → order 1, blank 1, tapline 1
  - lesson-sql-004: 010–012 → predict 1, order 1, tapline 1
  - lesson-sql-005: 013–015 → predict 1, order 1, blank 1
  - lesson-sql-006: 016–019 → predict 1, blank 1, tapline 1, order 1
  - lesson-sql-007: 020–022 → predict 1, order 1, blank 1
  - lesson-sql-008: 023–025 → predict 1, blank 1, tapline 1
- Phân bổ type 26 step: predict 8, tapline 6, order 7, blank 5 (đủ 4 type). Đáp án predict rải đều: 0 (2), 1 (2), 2 (2), 3 (2).
- Code Java trong predict đã chạy bằng JDK 17 (`C:/Program Files/Java/jdk-17/bin/javac` + `java`): output khớp đáp án (6, [4, 5], 100 -40 100, 600000000, 100 50, 3, 300 50); bước 058 là predict tình huống không có code. Các tapline/blank/order đã rà logic, dòng `bad` và `blanks`.
- `node --check js/data/steps-sql.js` OK; `node scripts/check-steps.js js/data/steps-sql.js` → 0 lỗi, không warning heading mồ côi cho step-sql; `node scripts/test-steps.js` → 100 passed, 0 failed; `node scripts/validate.js` → `OK — không có lỗi.` (các warning còn lại thuộc file khác, không phải steps-sql); `node scripts/check-owned.js tasks/T4824-steps-sql-1.md` → `check-owned: OK`.
- `js/core/data-manifest.js` đã đăng ký `steps-sql.js` (group `st:`), không cần đề xuất sửa file khác. Không sửa lessons-*.js, không commit/push, không tạo branch.
