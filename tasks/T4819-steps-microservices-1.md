# T4819 — Màn chơi thật: steps đợt 1 cho track microservices

Status: DONE
Agent: kilo
After: T4802
Owns: `js/data/steps-microservices.js`

Thuộc dự án "Học như chơi game" (plan `docs/superpowers/plans/2026-12-31-game-learning.md`, Task 13; schema ở AGENTS.md mục 19, có sau khi T4802 xong). Mẫu: `js/data/steps-core.js` và các task T4803–T4809.

## Việc cần làm
1. Đọc AGENTS.md mục 19 (schema `window.LESSON_STEPS`, 4 type: predict, order, tapline, blank) và file mẫu `js/data/steps-core.js`.
2. Lấy 8 bài đầu của track microservices (theo `order`) **chưa có step**. Bài nằm ở file `js/data/lessons-microservices*.js` (track có thể tách nhiều file, xem `js/core/data-manifest.js`). Đọc từng bài bằng `node scripts/qtool.js show <file> <id>` (không đọc cả file).
3. Mỗi bài viết 2–6 step, gắn vào các mục `###` **chưa có câu kiểm tra (check) nói về nội dung đó**; `heading` chép nguyên văn dòng `###` (bỏ "### ").
4. Cả task phải có đủ 4 type. Đáp án `predict` rải đều 0–3. `explain` giải thích vì sao đúng và vì sao phương án sai là sai.
5. Code trong step đúng Java 17 (SQL: PostgreSQL 15+; YAML/config: Spring Boot 3.x). Đoạn `predict` có code Java phải chạy thử bằng `"/c/Program Files/Java/jdk-17/bin/java"` (file tạm trong `.tmp/`) và ghi output thật. Track không có code chạy được (microservices, security, ai…) thì dùng `order` (sắp bước của một luồng), `tapline` (tìm dòng cấu hình/code sai) và `predict` dạng tình huống "điều gì xảy ra".

## Luật
- Đọc AGENTS.md trước. Viết tiếng Việt CÓ DẤU, thuật ngữ giữ tiếng Anh. Không lẫn chữ Trung/Nhật/Hàn.
- Chỉ sửa `js/data/steps-microservices.js` (tạo mới nếu chưa có, theo mẫu steps-core.js; nếu T4802 chưa đăng ký file này trong manifest thì ghi đề xuất vào Notes, không sửa file khác). Không sửa lessons-*.js. Đợt 2: chỉ THÊM, không sửa step đã có.
- Không backtick, không `${` trong template literal.

## Nghiệm thu
`node --check js/data/steps-microservices.js`; `node scripts/validate.js` → `OK — không có lỗi.` (không có cảnh báo heading mồ côi cho step của bạn); `node scripts/check-owned.js tasks/<file task này>` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE` + Notes liệt kê bài và số step mỗi type.

## Notes
Đã tạo `js/data/steps-microservices.js` với 31 step (id step-microservices-001..031) cho 8 bài đầu track microservices (`lesson-microservices-001`..`008`):
- `lesson-microservices-001`: 3 step (1 order, 1 predict, 1 blank)
- `lesson-microservices-002`: 4 step (1 order, 1 predict, 1 tapline, 1 blank)
- `lesson-microservices-003`: 4 step (1 order, 1 predict, 1 tapline, 1 blank)
- `lesson-microservices-004`: 3 step (1 order, 1 predict, 1 tapline)
- `lesson-microservices-005`: 4 step (1 order, 1 predict, 1 tapline, 1 blank)
- `lesson-microservices-006`: 4 step (1 order, 1 predict, 1 tapline, 1 blank)
- `lesson-microservices-007`: 4 step (1 order, 1 predict, 1 tapline, 1 blank)
- `lesson-microservices-008`: 5 step (1 order, 2 predict, 1 tapline, 1 blank)
Tổng theo type: predict 9 (đáp án rải 0:2, 1:3, 2:2, 3:2), order 8, tapline 7, blank 7. Mọi predict có code Java đều chạy thật bằng JDK 17 trong `.tmp/` và ghi đúng output. Đã chạy `node --check`, `node scripts/validate.js` (OK — không có lỗi., không có cảnh báo heading mồ côi cho step của task này) và `node scripts/check-owned.js tasks/T4819-steps-microservices-1.md` (check-owned: OK). File đã được đăng ký sẵn trong manifest group steps, không cần sửa file khác.
Reviewed-by: verify-only (code/UI task)
