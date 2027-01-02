# T4822 — Màn chơi thật: steps đợt 1 cho track api

Status: DONE
Agent: kilo
After: T4802
Owns: `js/data/steps-api.js`

Thuộc dự án "Học như chơi game" (plan `docs/superpowers/plans/2026-12-31-game-learning.md`, Task 13; schema ở AGENTS.md mục 19, có sau khi T4802 xong). Mẫu: `js/data/steps-core.js` và các task T4803–T4809.

## Việc cần làm
1. Đọc AGENTS.md mục 19 (schema `window.LESSON_STEPS`, 4 type: predict, order, tapline, blank) và file mẫu `js/data/steps-core.js`.
2. Lấy 8 bài đầu của track api (theo `order`) **chưa có step**. Bài nằm ở file `js/data/lessons-api*.js` (track có thể tách nhiều file, xem `js/core/data-manifest.js`). Đọc từng bài bằng `node scripts/qtool.js show <file> <id>` (không đọc cả file).
3. Mỗi bài viết 2–6 step, gắn vào các mục `###` **chưa có câu kiểm tra (check) nói về nội dung đó**; `heading` chép nguyên văn dòng `###` (bỏ "### ").
4. Cả task phải có đủ 4 type. Đáp án `predict` rải đều 0–3. `explain` giải thích vì sao đúng và vì sao phương án sai là sai.
5. Code trong step đúng Java 17 (SQL: PostgreSQL 15+; YAML/config: Spring Boot 3.x). Đoạn `predict` có code Java phải chạy thử bằng `"/c/Program Files/Java/jdk-17/bin/java"` (file tạm trong `.tmp/`) và ghi output thật. Track không có code chạy được (microservices, security, ai…) thì dùng `order` (sắp bước của một luồng), `tapline` (tìm dòng cấu hình/code sai) và `predict` dạng tình huống "điều gì xảy ra".

## Luật
- Đọc AGENTS.md trước. Viết tiếng Việt CÓ DẤU, thuật ngữ giữ tiếng Anh. Không lẫn chữ Trung/Nhật/Hàn.
- Chỉ sửa `js/data/steps-api.js` (tạo mới nếu chưa có, theo mẫu steps-core.js; nếu T4802 chưa đăng ký file này trong manifest thì ghi đề xuất vào Notes, không sửa file khác). Không sửa lessons-*.js. Đợt 2: chỉ THÊM, không sửa step đã có.
- Không backtick, không `${` trong template literal.

## Nghiệm thu
`node --check js/data/steps-api.js`; `node scripts/validate.js` → `OK — không có lỗi.` (không có cảnh báo heading mồ côi cho step của bạn); `node scripts/check-owned.js tasks/<file task này>` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE` + Notes liệt kê bài và số step mỗi type.

## Notes

- Đã tạo 25 step trong `js/data/steps-api.js` cho 8 bài đầu track api (lesson-api-001..008), mỗi bài 2–6 step, gắn vào các mục `###` chưa có check.
- Phân loại: predict 10 (đáp án 0: 3, 1: 3, 2: 2, 3: 2), order 5, tapline 7, blank 3. Cả 4 type đều có.
- Bài và số step: lesson-api-001 (3), lesson-api-002 (3), lesson-api-003 (3), lesson-api-004 (3), lesson-api-005 (3), lesson-api-006 (4), lesson-api-007 (3), lesson-api-008 (3).
- 3 đoạn `predict` có code Java (step-api-014, step-api-017, step-api-024) đã chạy thật bằng JDK 17 trong `.tmp/` và ghi đúng output: `MTAwMHw0Mg -> 1000 42`, `105.0 reject`, `1000`.
- `steps-api.js` đã có trong manifest; không sửa file nào khác. `node --check`, `node scripts/validate.js` (OK), `node scripts/check-owned.js tasks/T4822-steps-api-1.md` (OK).
- Ghi chú: các đợt sau (T4869, T4893) đã nối tiếp thêm step-api-026..058 cho lessons 009–020 trên cùng file; bước này chỉ giữ nguyên các step đợt 1, không sửa.
Reviewed-by: verify-only (code/UI task)
