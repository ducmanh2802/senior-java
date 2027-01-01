# T4830 — Màn chơi thật: steps đợt 2 cho track modern

Status: DONE
Agent: kilo
After: T4807
Owns: `js/data/steps-modern.js`

Thuộc dự án "Học như chơi game" (plan `docs/superpowers/plans/2026-12-31-game-learning.md`, Task 13; schema ở AGENTS.md mục 19, có sau khi T4802 xong). Mẫu: `js/data/steps-core.js` và các task T4803–T4809.

## Việc cần làm
1. Đọc AGENTS.md mục 19 (schema `window.LESSON_STEPS`, 4 type: predict, order, tapline, blank) và file mẫu `js/data/steps-core.js`.
2. Lấy 8 bài **tiếp theo** của track modern chưa có step (sau các bài đợt 1 đã có trong `js/data/steps-modern.js`). Bài nằm ở file `js/data/lessons-modern*.js` (track có thể tách nhiều file, xem `js/core/data-manifest.js`). Đọc từng bài bằng `node scripts/qtool.js show <file> <id>` (không đọc cả file).
3. Mỗi bài viết 2–6 step, gắn vào các mục `###` **chưa có câu kiểm tra (check) nói về nội dung đó**; `heading` chép nguyên văn dòng `###` (bỏ "### ").
4. Cả task phải có đủ 4 type. Đáp án `predict` rải đều 0–3. `explain` giải thích vì sao đúng và vì sao phương án sai là sai.
5. Code trong step đúng Java 17 (SQL: PostgreSQL 15+; YAML/config: Spring Boot 3.x). Đoạn `predict` có code Java phải chạy thử bằng `"/c/Program Files/Java/jdk-17/bin/java"` (file tạm trong `.tmp/`) và ghi output thật. Track không có code chạy được (microservices, security, ai…) thì dùng `order` (sắp bước của một luồng), `tapline` (tìm dòng cấu hình/code sai) và `predict` dạng tình huống "điều gì xảy ra".

## Luật
- Đọc AGENTS.md trước. Viết tiếng Việt CÓ DẤU, thuật ngữ giữ tiếng Anh. Không lẫn chữ Trung/Nhật/Hàn.
- Chỉ sửa `js/data/steps-modern.js` (tạo mới nếu chưa có, theo mẫu steps-core.js; nếu T4802 chưa đăng ký file này trong manifest thì ghi đề xuất vào Notes, không sửa file khác). Không sửa lessons-*.js. Đợt 2: chỉ THÊM, không sửa step đã có.
- Không backtick, không `${` trong template literal.

## Nghiệm thu
`node --check js/data/steps-modern.js`; `node scripts/validate.js` → `OK — không có lỗi.` (không có cảnh báo heading mồ côi cho step của bạn); `node scripts/check-owned.js tasks/<file task này>` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE` + Notes liệt kê bài và số step mỗi type.

## Notes
- Đã thêm 25 step mới (`step-modern-941` → `step-modern-965`) cho 8 bài: `lesson-modern-009` (4), `010` (3), `011` (3), `012` (3), `013` (3), `014` (3), `015` (3), `016` (3). Chỉ THÊM, không sửa step 901–940; chỉ sửa `js/data/steps-modern.js`.
- Type: predict 7, order 2, tapline 8, blank 8. Đáp án predict mới rải 0:1, 1:2, 2:2, 3:2. Mỗi step gắn vào heading `###` đã kiểm tra tồn tại trong body bài và không trùng nội dung check của bài.
- Kiểm tra: `node --check js/data/steps-modern.js` OK; `node scripts/check-steps.js` → `check-steps: OK` (không cảnh báo heading mồ côi cho 941–965); `node scripts/validate.js` → `OK — không có lỗi.` (có warn pre-existing `search-index.js: đã cũ` do dữ liệu khác, không phải step, không sửa file ngoài sở hữu); `node scripts/check-owned.js tasks/T4830-steps-modern-2.md` → `check-owned: OK`.
- Code Java 17 đã biên dịch/chạy bằng JDK 17 (`.tmp`, sau đó xóa): 941, 943, 944, 947, 948, 950, 954, 956, 961, 962 chạy OK — 944 in ra số phần tử ít hơn 1.000.000 (ArrayList không an toàn với parallel, đúng lỗi được tìm); 951/953 ném exception đúng chỗ cố ý. 945, 952, 957, 959, 960, 963, 965 biên dịch được (fragment/đã bọc class); 946 đã kiểm tay bằng bản hoàn chỉnh (`flatMap` + `var`) và in `Ok`.
- Không commit, không sửa file khác.
Reviewed-by: verify-only (code/UI task)
