# T4807 — Màn chơi thật: viết steps cho 8 bài đầu track modern

Status: DONE
Agent: kilo
After: T4802
Owns: `js/data/steps-modern.js`

Thuộc dự án "Học như chơi game" (plan `docs/superpowers/plans/2026-12-31-game-learning.md`, Task 13; schema ở AGENTS.md mục 19 sau khi T4802 xong).

## Việc cần làm
1. Đọc AGENTS.md mục 19 (schema `window.LESSON_STEPS`, 4 type: predict, order, tapline, blank) và file mẫu `js/data/steps-core.js`.
2. Lấy 8 bài đầu của track modern (theo `order`) **chưa có step** trong `js/data/steps-modern.js`. Đọc từng bài: `node scripts/qtool.js show js/data/lessons-modern.js <id>` (không đọc cả file).
3. Mỗi bài viết 2–6 step, gắn vào các mục `###` **chưa có câu kiểm tra (check) nói về nội dung đó**; `heading` chép nguyên văn dòng `###` (bỏ "### ").
4. Cả task phải có đủ 4 type. Đáp án `predict` rải đều 0–3. `explain` giải thích vì sao đúng và vì sao phương án sai là sai.
5. Code trong step đúng Java 17. Đoạn `predict` (đoán output) phải chạy thử bằng `"/c/Program Files/Java/jdk-17/bin/java"` (file tạm trong `.tmp/`) và ghi output thật.

## Luật
- Đọc AGENTS.md trước. Viết tiếng Việt CÓ DẤU, thuật ngữ giữ tiếng Anh. Không lẫn chữ Trung/Nhật/Hàn.
- Chỉ sửa `js/data/steps-modern.js` (tạo mới nếu chưa có, theo mẫu steps-core.js). Không sửa lessons-*.js.
- Không backtick, không `${` trong template literal.

## Nghiệm thu
`node --check js/data/steps-modern.js`; `node scripts/validate.js` → `OK — không có lỗi.` (không có cảnh báo heading mồ côi cho step của bạn); `node scripts/check-owned.js tasks/T4807-steps-modern-1.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE` + Notes liệt kê bài và số step mỗi type.

## Notes

DONE: 40 step cho 8 bài đầu track modern (`js/data/steps-modern.js`), id `step-modern-901`..`940`. File có thêm 59 step cho bài 9-28 (941-999) từ lần chạy trước, giữ nguyên; 8 bài đầu là phạm vi task.

Bài và số step theo type:
- `lesson-modern-001` Stream lazy/stateless/Collectors/parallel: 4 — predict 2, blank 1, order 1
- `lesson-modern-002` Optional: 6 — predict 3, blank 2, tapline 1
- `lesson-modern-003` Pattern matching Java 21: 4 — blank 2, order 2
- `lesson-modern-004` Lambda/method reference/compose/Comparator: 5 — predict 2, blank 1, order 1, tapline 1
- `lesson-modern-005` java.time/cut-off/Clock: 5 — predict 3, blank 2
- `lesson-modern-006` Collectors nâng cao: 6 — blank 3, order 1, tapline 1, predict 1
- `lesson-modern-007` Fan-out CompletableFuture: 6 — order 1, predict 2, blank 2, tapline 1
- `lesson-modern-008` Result sealed: 4 — order 1, blank 1, predict 1, tapline 1

Tổng: predict 14, blank 14, order 7, tapline 5 (đủ 4 type), 40 step. Đáp án predict trong 8 bài rải 0:4, 1:3, 2:3, 3:4 (max 4/14 = 29%); toàn file 7/13/7/7 (13/34 = 38%, dưới 40%).

Kỹ thuật:
- 13 step `predict` có code đã biên dịch và chạy thật bằng JDK 17; output khớp `answer`: 001 "loc Ann/loc Bob/loc Carol/chon Carol", 002 "1", 005 "chua co", 007 "false empty", 010 "cache 1", 015 "8 7", 019 "b a c", 020 "2024-03-01 07:30", 022 "30/12/2025 17:00", 023 "2024-12-30", 030 "15:3.0", 036 "9", 039 "ERR". 932 là predict khái niệm không có code, đáp án đúng về logic (tuần tự ~600 ms, fan-out ~200 ms).
- 5 `tapline` trong 8 bài: `bad` trỏ đúng dòng sai đã kiểm bằng đếm dòng (002 dòng 5 `get()`, 004 dòng 5 method reference bám null, 006 dòng 11 `toMap` thiếu merge, 007 dòng 8 `orTimeout`, 008 dòng 7 `default`).

Sửa trong lần này:
- `step-modern-902` và `907`: đổi vị trí option để đáp án đúng ở index 0 (cùng nội dung, `explain` mô tả theo nội dung không theo vị trí), để file không còn cảnh báo predict lệch (15/34 = 44% → 13/34 = 38%).
- `step-modern-924`: bỏ đáp án blank "clock" không tồn tại (biến là `CLOCK`), chỉ còn `CLOCK`.

Kết quả: `node --check` OK; `node scripts/check-steps.js` → 0 lỗi, không warning heading mồ côi/step-modern; `node scripts/validate.js` → exit 0, `OK — không có lỗi.` (không có warning steps-modern; 12 warning còn lại là file của agent khác); `node scripts/check-owned.js tasks/T4807-steps-modern-1.md` → OK; `node scripts/test-steps.js` → 100 passed, 0 failed. Không commit, không sửa file khác.
