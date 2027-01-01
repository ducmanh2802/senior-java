# T4808 — Màn chơi thật: viết steps cho 8 bài đầu track spring

Status: DONE
Agent: kilo
After: T4802
Owns: `js/data/steps-spring.js`

Thuộc dự án "Học như chơi game" (plan `docs/superpowers/plans/2026-12-31-game-learning.md`, Task 13; schema ở AGENTS.md mục 19 sau khi T4802 xong).

## Việc cần làm
1. Đọc AGENTS.md mục 19 (schema `window.LESSON_STEPS`, 4 type: predict, order, tapline, blank) và file mẫu `js/data/steps-core.js`.
2. Lấy 8 bài đầu của track spring (theo `order`) **chưa có step** trong `js/data/steps-spring.js`. Đọc từng bài: `node scripts/qtool.js show js/data/lessons-spring.js <id>` (không đọc cả file).
3. Mỗi bài viết 2–6 step, gắn vào các mục `###` **chưa có câu kiểm tra (check) nói về nội dung đó**; `heading` chép nguyên văn dòng `###` (bỏ "### ").
4. Cả task phải có đủ 4 type. Đáp án `predict` rải đều 0–3. `explain` giải thích vì sao đúng và vì sao phương án sai là sai.
5. Code trong step đúng Java 17. Đoạn `predict` (đoán output) phải chạy thử bằng `"/c/Program Files/Java/jdk-17/bin/java"` (file tạm trong `.tmp/`) và ghi output thật.

## Luật
- Đọc AGENTS.md trước. Viết tiếng Việt CÓ DẤU, thuật ngữ giữ tiếng Anh. Không lẫn chữ Trung/Nhật/Hàn.
- Chỉ sửa `js/data/steps-spring.js` (tạo mới nếu chưa có, theo mẫu steps-core.js). Không sửa lessons-*.js.
- Không backtick, không `${` trong template literal.

## Nghiệm thu
`node --check js/data/steps-spring.js`; `node scripts/validate.js` → `OK — không có lỗi.` (không có cảnh báo heading mồ côi cho step của bạn); `node scripts/check-owned.js tasks/T4808-steps-spring-1.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE` + Notes liệt kê bài và số step mỗi type.

## Notes

Đã viết 26 step (`step-spring-001`..`026`) cho 8 bài đầu track spring (`lesson-spring-001`..`008`) trong `js/data/steps-spring.js`, đủ 4 type:

- `lesson-spring-001` (3): predict, order, blank
- `lesson-spring-002` (3): predict, order, tapline
- `lesson-spring-003` (3): predict, order, blank
- `lesson-spring-004` (4): order, predict, blank, tapline
- `lesson-spring-005` (3): predict, order, blank
- `lesson-spring-006` (3): predict, order, blank
- `lesson-spring-007` (3): predict, order, blank
- `lesson-spring-008` (4): predict, order, tapline, blank

Tổng theo type: predict 8 (answer rải đều 0,1,2,3 mỗi loại 2 lần), order 8, blank 7, tapline 3. Cả 8 đoạn `predict` và đoạn tapline của bài 002 đã chạy thử bằng JDK 17 (file tạm trong `.tmp/`), output thật khớp options/explain. `node --check js/data/steps-spring.js` OK; `node scripts/validate.js` → `OK — không có lỗi.` (không có cảnh báo heading mồ côi cho step của file này); `node scripts/check-owned.js tasks/T4808-steps-spring-1.md` → `check-owned: OK`.
Reviewed-by: verify-only (code/UI task)
