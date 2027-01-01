# T4806 — Màn chơi thật: viết steps cho 8 bài đầu track jvm

Status: DONE
Agent: kilo
After: T4802
Owns: `js/data/steps-jvm.js`

Thuộc dự án "Học như chơi game" (plan `docs/superpowers/plans/2026-12-31-game-learning.md`, Task 13; schema ở AGENTS.md mục 19 sau khi T4802 xong).

## Việc cần làm
1. Đọc AGENTS.md mục 19 (schema `window.LESSON_STEPS`, 4 type: predict, order, tapline, blank) và file mẫu `js/data/steps-core.js`.
2. Lấy 8 bài đầu của track jvm (theo `order`) **chưa có step** trong `js/data/steps-jvm.js`. Đọc từng bài: `node scripts/qtool.js show js/data/lessons-jvm.js <id>` (không đọc cả file).
3. Mỗi bài viết 2–6 step, gắn vào các mục `###` **chưa có câu kiểm tra (check) nói về nội dung đó**; `heading` chép nguyên văn dòng `###` (bỏ "### ").
4. Cả task phải có đủ 4 type. Đáp án `predict` rải đều 0–3. `explain` giải thích vì sao đúng và vì sao phương án sai là sai.
5. Code trong step đúng Java 17. Đoạn `predict` (đoán output) phải chạy thử bằng `"/c/Program Files/Java/jdk-17/bin/java"` (file tạm trong `.tmp/`) và ghi output thật.

## Luật
- Đọc AGENTS.md trước. Viết tiếng Việt CÓ DẤU, thuật ngữ giữ tiếng Anh. Không lẫn chữ Trung/Nhật/Hàn.
- Chỉ sửa `js/data/steps-jvm.js` (tạo mới nếu chưa có, theo mẫu steps-core.js). Không sửa lessons-*.js.
- Không backtick, không `${` trong template literal.

## Nghiệm thu
`node --check js/data/steps-jvm.js`; `node scripts/validate.js` → `OK — không có lỗi.` (không có cảnh báo heading mồ côi cho step của bạn); `node scripts/check-owned.js tasks/T4806-steps-jvm-1.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE` + Notes liệt kê bài và số step mỗi type.

## Notes

- Đã viết 32 step cho 8 bài đầu track jvm (mỗi bài 4 step, step-jvm-001..032) trong `js/data/steps-jvm.js`:
  - `lesson-jvm-001` (4): predict, tapline, order, blank
  - `lesson-jvm-002` (4): predict, blank, order, tapline
  - `lesson-jvm-003` (4): order, predict, blank, tapline
  - `lesson-jvm-004` (4): predict, order, blank, tapline
  - `lesson-jvm-005` (4): predict, blank, order, tapline
  - `lesson-jvm-006` (4): predict, blank, order, tapline
  - `lesson-jvm-007` (4): predict, blank, order, tapline
  - `lesson-jvm-008` (4): blank, predict, order, blank
- Tổng theo type: predict 8, order 8, blank 9, tapline 7. Đáp án predict rải đều 0–3 (mỗi index 2 lần).
- Mọi đoạn predict đã biên dịch/chạy thử bằng JDK 17 (`.tmp/t4806/p1..p8`), ghi đúng output thật.
- `node --check js/data/steps-jvm.js` OK; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4806-steps-jvm-1.md` → `check-owned: OK (js/data/steps-jvm.js)`. Không có cảnh báo heading mồ côi.
Reviewed-by: verify-only (code/UI task)
