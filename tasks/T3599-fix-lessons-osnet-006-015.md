# T3599 — Sửa bài tập lesson-osnet-006..015 (Verify-failed của T3451)

Status: DONE
Agent: (free)
Owns: `js/data/lessons-osnet.js`

## Vì sao
T3451 thêm lesson-osnet-006..015 vào `js/data/lessons-osnet.js` (đang nằm trong worktree, chưa commit). `node scripts/validate.js` không báo lỗi ở file này, nhưng `node scripts/test-lessons.js` (JDK 17 thật) fail nên autopilot không commit được. Một số lỗi đã thấy:

```
FAIL multiple connections independent backpressure: java.lang.AssertionError: expected 2 got 0
lesson-osnet-008#1: starter đã pass hết test — test không kiểm tra gì
FAIL io_uring: ring buffer wrap-around: java.lang.AssertionError: submit 3
FAIL multiple sockets independent: java.lang.AssertionError: expected 1 got 2
symbol:   class InputStream          (lỗi biên dịch: thiếu import java.io.*)
bodyBuf.write('                       (lỗi biên dịch: char literal hỏng)
```

## Việc cần làm
**Giữ nguyên** lesson-osnet-001..005 và phần `body` đúng của các bài khác.
1. Chạy `node scripts/test-lessons.js lesson-osnet-006` … `lesson-osnet-015` (từng id), ghi lại lỗi.
2. Sửa từng bài cho tới khi: `reference` biên dịch và **pass 100%** test; `starter` biên dịch được và **không** pass hết (phần chưa làm `throw new UnsupportedOperationException("TODO")`).
   - Lỗi biên dịch: chỉ `java.util.*`, `java.util.function.*`, `java.util.stream.*`, `java.util.concurrent.*`, `java.math.*` được tự import. Cần `java.io`/`java.nio` thì viết tên đầy đủ (`java.io.InputStream`) hoặc mô phỏng bằng class tự viết.
   - Test phải xác định (deterministic), không phụ thuộc lập lịch thread hay thời gian thực (AGENTS.md mục 12).
   - Test sai kỳ vọng thì sửa test hoặc reference cho đúng với `prompt`, không nới test cho có.
3. Xoá dòng `Verify-failed: …` trong `tasks/T3451-auto-lessons-osnet.md`.

## Kiểm tra
Chạy `node scripts/check-owned.js tasks/T3599-fix-lessons-osnet-006-015.md` tới khi in `check-owned: OK`: nó kiểm tra cú pháp, validate của file sở hữu và chạy test Java 3 lần cho mọi bài mới. Mỗi bài tập cần ≥ 3 test case.
`node scripts/test-lessons.js lesson-osnet-0NN` cho cả 10 bài → OK. `node scripts/build-light-index.js`, `node scripts/validate.js` → không còn lỗi ở `lessons-osnet.js`.

## Notes

DONE: sửa bài tập lesson-osnet-006..015 (JDK 17 thật). 006 bỏ race tạo connection vượt maxSize; 007#2 viết lại bài backpressure/ET; 008 starter bỏ bớt lời giải; 009 sửa Router, HttpResponse mutable, test; 011 ring buffer free-running + test; 012 sửa test; 013 viết lại event loop + test; 014 viết lại bằng java.lang.reflect.Proxy; 015 viết lại decoder + handshake giả. check-owned: OK.
