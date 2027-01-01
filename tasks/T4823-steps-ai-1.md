# T4823 — Màn chơi thật: steps đợt 1 cho track ai

Status: DONE
Agent: kilo
After: T4802
Owns: `js/data/steps-ai.js`

Thuộc dự án "Học như chơi game" (plan `docs/superpowers/plans/2026-12-31-game-learning.md`, Task 13; schema ở AGENTS.md mục 19, có sau khi T4802 xong). Mẫu: `js/data/steps-core.js` và các task T4803–T4809.

## Việc cần làm
1. Đọc AGENTS.md mục 19 (schema `window.LESSON_STEPS`, 4 type: predict, order, tapline, blank) và file mẫu `js/data/steps-core.js`.
2. Lấy 8 bài đầu của track ai (theo `order`) **chưa có step**. Bài nằm ở file `js/data/lessons-ai*.js` (track có thể tách nhiều file, xem `js/core/data-manifest.js`). Đọc từng bài bằng `node scripts/qtool.js show <file> <id>` (không đọc cả file).
3. Mỗi bài viết 2–6 step, gắn vào các mục `###` **chưa có câu kiểm tra (check) nói về nội dung đó**; `heading` chép nguyên văn dòng `###` (bỏ "### ").
4. Cả task phải có đủ 4 type. Đáp án `predict` rải đều 0–3. `explain` giải thích vì sao đúng và vì sao phương án sai là sai.
5. Code trong step đúng Java 17 (SQL: PostgreSQL 15+; YAML/config: Spring Boot 3.x). Đoạn `predict` có code Java phải chạy thử bằng `"/c/Program Files/Java/jdk-17/bin/java"` (file tạm trong `.tmp/`) và ghi output thật. Track không có code chạy được (microservices, security, ai…) thì dùng `order` (sắp bước của một luồng), `tapline` (tìm dòng cấu hình/code sai) và `predict` dạng tình huống "điều gì xảy ra".

## Luật
- Đọc AGENTS.md trước. Viết tiếng Việt CÓ DẤU, thuật ngữ giữ tiếng Anh. Không lẫn chữ Trung/Nhật/Hàn.
- Chỉ sửa `js/data/steps-ai.js` (tạo mới nếu chưa có, theo mẫu steps-core.js; nếu T4802 chưa đăng ký file này trong manifest thì ghi đề xuất vào Notes, không sửa file khác). Không sửa lessons-*.js. Đợt 2: chỉ THÊM, không sửa step đã có.
- Không backtick, không `${` trong template literal.

## Nghiệm thu
`node --check js/data/steps-ai.js`; `node scripts/validate.js` → `OK — không có lỗi.` (không có cảnh báo heading mồ côi cho step của bạn); `node scripts/check-owned.js tasks/<file task này>` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE` + Notes liệt kê bài và số step mỗi type.

## Notes

- Đã viết đầy đủ `js/data/steps-ai.js` (bản trước chỉ còn stub 3 dòng) với 35 step cho 8 bài đầu track ai: lesson-ai-001 → 4 step, 002 → 4, 003 → 4, 004 → 4, 005 → 5, 006 → 5, 007 → 4, 008 → 5.
- Type: predict 12 (đáp án index 0/1/2/3 mỗi loại đúng 3), order 7, blank 8, tapline 8. Mỗi step gắn vào heading có thật trong body, không trùng nội dung 4 câu check của bài.
- 3 step predict có code Java 17 đã chạy thử bằng `/c/Program Files/Java/jdk-17/bin/java`: cosine a=[1,1,0], b=[1,0,1] in `0.4999999999999999`; chi phí 10.000 × (5.000/1M×3 + 500/1M×15) in `225.0`; hai vector toàn 0 in `NaN`. Các step còn lại là scenario/order/blank/tapline, không cần chạy.
- `node --check js/data/steps-ai.js` OK; `node scripts/check-steps.js` OK (không cảnh báo heading cho step-ai; cảnh báo "id không tăng" chỉ do id reset giữa từng file steps theo manifest, có sẵn từ trước); `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4823-steps-ai-1.md` → `check-owned: OK`.
- `steps-ai.js` đã được T4802 đăng ký trong group `steps` của `js/core/data-manifest.js` nên không sửa manifest. Không commit, không sửa file khác.
Reviewed-by: verify-only (code/UI task)
