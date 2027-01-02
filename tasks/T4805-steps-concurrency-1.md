# T4805 — Màn chơi thật: viết steps cho 8 bài đầu track concurrency

Status: DONE
Agent: kilo
After: T4802
Owns: `js/data/steps-concurrency.js`

Thuộc dự án "Học như chơi game" (plan `docs/superpowers/plans/2026-12-31-game-learning.md`, Task 13; schema ở AGENTS.md mục 19 sau khi T4802 xong).

## Việc cần làm
1. Đọc AGENTS.md mục 19 (schema `window.LESSON_STEPS`, 4 type: predict, order, tapline, blank) và file mẫu `js/data/steps-core.js`.
2. Lấy 8 bài đầu của track concurrency (theo `order`) **chưa có step** trong `js/data/steps-concurrency.js`. Đọc từng bài: `node scripts/qtool.js show js/data/lessons-concurrency.js <id>` (không đọc cả file).
3. Mỗi bài viết 2–6 step, gắn vào các mục `###` **chưa có câu kiểm tra (check) nói về nội dung đó**; `heading` chép nguyên văn dòng `###` (bỏ "### ").
4. Cả task phải có đủ 4 type. Đáp án `predict` rải đều 0–3. `explain` giải thích vì sao đúng và vì sao phương án sai là sai.
5. Code trong step đúng Java 17. Đoạn `predict` (đoán output) phải chạy thử bằng `"/c/Program Files/Java/jdk-17/bin/java"` (file tạm trong `.tmp/`) và ghi output thật.

## Luật
- Đọc AGENTS.md trước. Viết tiếng Việt CÓ DẤU, thuật ngữ giữ tiếng Anh. Không lẫn chữ Trung/Nhật/Hàn.
- Chỉ sửa `js/data/steps-concurrency.js` (tạo mới nếu chưa có, theo mẫu steps-core.js). Không sửa lessons-*.js.
- Không backtick, không `${` trong template literal.

## Nghiệm thu
`node --check js/data/steps-concurrency.js`; `node scripts/validate.js` → `OK — không có lỗi.` (không có cảnh báo heading mồ côi cho step của bạn); `node scripts/check-owned.js tasks/T4805-steps-concurrency-1.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE` + Notes liệt kê bài và số step mỗi type.

## Notes
- 2027-01-02: 27 step cho 8 bài đầu track concurrency (lesson-concurrency-001..008) trong `js/data/steps-concurrency.js`, gắn vào các `###` chưa có check.
  - 001 JMM: 3 step (blank 1, order 1, tapline 1) — DCL cần volatile, chuỗi happens-before, cờ dừng không volatile.
  - 002 synchronized/lock/Atomic: 3 step (tapline 1, order 1, predict 1) — wait/notify phải while, invariant chuyển tiền, CAS AtomicReference.
  - 003 ExecutorService: 4 step (predict 1, order 1, tapline 1, blank 1) — shutdown/awaitTermination, sizing/Little, core>max, RejectedExecutionException.
  - 004 CompletableFuture: 4 step (predict 1, order 1, tapline 1, blank 1) — hộp complete/isDone, exception chain, stage bỏ handler, thenCombine.
  - 005 Virtual threads: 3 step (order 1, tapline 2) — mount/unmount, thread-per-request, thiếu giới hạn phía sau.
  - 006 CompletableFuture từ gốc: 4 step (predict 1, order 1, tapline 1, blank 1) — hộp isDone/join, thenCompose, orTimeout không dừng IO, executor mặc định.
  - 007 Rate limiter/Semaphore: 3 step (predict 1, order 1, tapline 1) — concurrency vs rate, sliding window, Thread.sleep flaky.
  - 008 Producer-consumer: 3 step (predict 1, tapline 1, blank 1) — size/peek bounded, queue unbounded OOM, poll null.
- Tổng: predict 6 (đáp án 0×2, 1×2, 2×1, 3×1), order 7, tapline 9, blank 5; đủ 4 type.
- 6 đoạn predict đã compile/run bằng JDK 17 (`/c/Program Files/Java/jdk-17`), output thật khớp lựa chọn đã chọn: 006 "true b / false b"; 007 "a done"; 011 "false true 95"; 018 "false true 42 false"; 022 "1.5"; 025 "2 1".
- `node --check js/data/steps-concurrency.js` OK; `node scripts/check-steps.js js/data/steps-concurrency.js` → 0 lỗi, không warning heading mồ côi cho concurrency; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4805-steps-concurrency-1.md` → `check-owned: OK`. Không commit.
