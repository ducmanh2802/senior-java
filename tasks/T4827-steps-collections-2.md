# T4827 — Màn chơi thật: steps đợt 2 cho track collections

Status: DONE
Agent: kilo
After: T4804
Owns: `js/data/steps-collections.js`

Thuộc dự án "Học như chơi game" (plan `docs/superpowers/plans/2026-12-31-game-learning.md`, Task 13; schema ở AGENTS.md mục 19, có sau khi T4802 xong). Mẫu: `js/data/steps-core.js` và các task T4803–T4809.

## Việc cần làm
1. Đọc AGENTS.md mục 19 (schema `window.LESSON_STEPS`, 4 type: predict, order, tapline, blank) và file mẫu `js/data/steps-core.js`.
2. Lấy 8 bài **tiếp theo** của track collections chưa có step (sau các bài đợt 1 đã có trong `js/data/steps-collections.js`). Bài nằm ở file `js/data/lessons-collections*.js` (track có thể tách nhiều file, xem `js/core/data-manifest.js`). Đọc từng bài bằng `node scripts/qtool.js show <file> <id>` (không đọc cả file).
3. Mỗi bài viết 2–6 step, gắn vào các mục `###` **chưa có câu kiểm tra (check) nói về nội dung đó**; `heading` chép nguyên văn dòng `###` (bỏ "### ").
4. Cả task phải có đủ 4 type. Đáp án `predict` rải đều 0–3. `explain` giải thích vì sao đúng và vì sao phương án sai là sai.
5. Code trong step đúng Java 17 (SQL: PostgreSQL 15+; YAML/config: Spring Boot 3.x). Đoạn `predict` có code Java phải chạy thử bằng `"/c/Program Files/Java/jdk-17/bin/java"` (file tạm trong `.tmp/`) và ghi output thật. Track không có code chạy được (microservices, security, ai…) thì dùng `order` (sắp bước của một luồng), `tapline` (tìm dòng cấu hình/code sai) và `predict` dạng tình huống "điều gì xảy ra".

## Luật
- Đọc AGENTS.md trước. Viết tiếng Việt CÓ DẤU, thuật ngữ giữ tiếng Anh. Không lẫn chữ Trung/Nhật/Hàn.
- Chỉ sửa `js/data/steps-collections.js` (tạo mới nếu chưa có, theo mẫu steps-core.js; nếu T4802 chưa đăng ký file này trong manifest thì ghi đề xuất vào Notes, không sửa file khác). Không sửa lessons-*.js. Đợt 2: chỉ THÊM, không sửa step đã có.
- Không backtick, không `${` trong template literal.

## Nghiệm thu
`node --check js/data/steps-collections.js`; `node scripts/validate.js` → `OK — không có lỗi.` (không có cảnh báo heading mồ côi cho step của bạn); `node scripts/check-owned.js tasks/<file task này>` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE` + Notes liệt kê bài và số step mỗi type.

## Notes

- Đã thêm 22 step mới (id `step-collections-026` … `step-collections-047`) vào `js/data/steps-collections.js`, chỉ thêm không sửa các step đợt 1.
- Theo bài: `lesson-collections-009` (2: 1 predict, 1 order); `010` (2: 1 predict, 1 tapline); `011` (3: 1 predict, 1 order, 1 tapline); `012` (3: 1 predict, 1 order, 1 tapline); `013` (3: 1 predict, 1 tapline, 1 blank); `014` (3: 1 predict, 1 order, 1 blank); `015` (3: 2 predict, 1 order); `016` (3: 1 predict, 2 tapline).
- Tổng theo type: predict 9, order 5, tapline 6, blank 2; đáp án predict rải đều 0–3 (2/3/2/2).
- Code của các step predict/blank/tapline đã chạy thử bằng JDK 17 trong `.tmp/t4827/`; output ghi trong explain đúng thực tế (`2 9`, `[C, A, D]`, `[B, C, A]`…), tapline có exception đúng như mô tả (CME, IllegalStateException, 2 thay vì 4, size 1 do comparator).
- `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4827-steps-collections-2.md` → `check-owned: OK`.
Reviewed-by: verify-only (code/UI task)
