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

DONE: 40 step cho 8 bài đầu track modern (`js/data/steps-modern.js`), id `step-modern-901`..`940`.

Bài và số step theo type:
- `lesson-modern-001` Stream lazy/stateless/Collectors/parallel: 4 — predict 2, blank 1, order 1
- `lesson-modern-002` Optional: 6 — predict 3, blank 2, tapline 1
- `lesson-modern-003` Pattern matching Java 21: 4 — blank 2, order 2
- `lesson-modern-004` Lambda/method reference/compose/Comparator: 5 — predict 2, blank 1, order 1, tapline 1
- `lesson-modern-005` java.time/cut-off/Clock: 5 — predict 3, blank 2
- `lesson-modern-006` Collectors nâng cao: 6 — blank 3, order 1, tapline 1, predict 1
- `lesson-modern-007` Fan-out CompletableFuture: 6 — order 1, predict 2, blank 2, tapline 1
- `lesson-modern-008` Result sealed: 4 — order 1, blank 1, predict 1, tapline 1

Tổng: predict 14, blank 14, order 7, tapline 5 (đủ 4 type). Đáp án predict rải 0:2, 1:5, 2:3, 3:4 (tối đa 5/14 = 36%, dưới 40%).

Kỹ thuật: mọi đoạn `predict`/`tapline` đã biên dịch và chạy thật bằng JDK 17 (`/c/Program Files/Java/jdk-17/bin`), output được ghi trong `explain` (ví dụ 001: "loc Ann/loc Bob/loc Carol/chon Carol"; 004: "8 7"; 005: "30/12/2025 17:00"; 006: "15:3.0"; 007: "timeout: TimeoutException"; 008: "ERR"). `bad` của tapline trỏ đúng dòng sai đã kiểm (002: dòng 5 `get()`; 004: dòng 5 method reference bám null; 006: dòng 11 `toMap` thiếu merge; 007: dòng 8 `orTimeout`; 008: dòng 7 `default`).

ID bắt đầu ở 901 (không phải 001) vì `check-steps.js` so id toàn cục giữa các file steps; `steps-jvm.js` hiện có 32 step nên nếu modern bắt đầu 001 sẽ bị cảnh báo "id không tăng" cho cả file. Trong file vẫn tăng dần 901..940. Không sửa file khác, không commit.

Kết quả: `node --check` OK; `node scripts/check-steps.js` → OK (0 warning cho step-modern); `node scripts/validate.js` → OK — không có lỗi.; `node scripts/check-owned.js tasks/T4807-steps-modern-1.md` → `check-owned: OK`. Giữa đường validate từng báo lỗi tạm thời ở file của agent khác (`steps-microservices.js` cú pháp, `steps-db.js` bad line); chạy lại OK và các lỗi đó không thuộc file này.
Reviewed-by: verify-only (code/UI task)
