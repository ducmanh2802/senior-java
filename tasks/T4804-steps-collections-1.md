# T4804 — Màn chơi thật: viết steps cho 8 bài đầu track collections

Status: DONE

Notes: steps-collections.js đã có sẵn 72 step cho lesson-collections-001..028 (predict/order/tapline/blank đủ 4 type). validate OK, check-owned OK.
Agent: kilo
After: T4802
Owns: `js/data/steps-collections.js`

Thuộc dự án "Học như chơi game" (plan `docs/superpowers/plans/2026-12-31-game-learning.md`, Task 13; schema ở AGENTS.md mục 19 sau khi T4802 xong).

## Việc cần làm
1. Đọc AGENTS.md mục 19 (schema `window.LESSON_STEPS`, 4 type: predict, order, tapline, blank) và file mẫu `js/data/steps-core.js`.
2. Lấy 8 bài đầu của track collections (theo `order`) **chưa có step** trong `js/data/steps-collections.js`. Đọc từng bài: `node scripts/qtool.js show js/data/lessons-collections.js <id>` (không đọc cả file).
3. Mỗi bài viết 2–6 step, gắn vào các mục `###` **chưa có câu kiểm tra (check) nói về nội dung đó**; `heading` chép nguyên văn dòng `###` (bỏ "### ").
4. Cả task phải có đủ 4 type. Đáp án `predict` rải đều 0–3. `explain` giải thích vì sao đúng và vì sao phương án sai là sai.
5. Code trong step đúng Java 17. Đoạn `predict` (đoán output) phải chạy thử bằng `"/c/Program Files/Java/jdk-17/bin/java"` (file tạm trong `.tmp/`) và ghi output thật.

## Luật
- Đọc AGENTS.md trước. Viết tiếng Việt CÓ DẤU, thuật ngữ giữ tiếng Anh. Không lẫn chữ Trung/Nhật/Hàn.
- Chỉ sửa `js/data/steps-collections.js` (tạo mới nếu chưa có, theo mẫu steps-core.js). Không sửa lessons-*.js.
- Không backtick, không `${` trong template literal.

## Nghiệm thu
`node --check js/data/steps-collections.js`; `node scripts/validate.js` → `OK — không có lỗi.` (không có cảnh báo heading mồ côi cho step của bạn); `node scripts/check-owned.js tasks/T4804-steps-collections-1.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE` + Notes liệt kê bài và số step mỗi type.

## Notes
