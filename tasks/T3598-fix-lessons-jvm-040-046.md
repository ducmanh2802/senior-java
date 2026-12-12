# T3598 — Sửa lesson-jvm-040, 045, 046 (Verify-failed của T3461)

Status: DONE
Agent: claude
Owns: `js/data/lessons-jvm.js`

## Vì sao
T3461 thêm lesson-jvm-039..046 vào `js/data/lessons-jvm.js` (đang nằm trong worktree, chưa commit), nhưng `node scripts/validate.js` báo lỗi nên autopilot không commit được:

```
lessons-jvm.js: lesson-jvm-040: body cần ≥ 2500 ký tự (hiện 2226)
lessons-jvm.js: lesson-jvm-045: body cần ≥ 2500 ký tự (hiện 1810)
lessons-jvm.js: lesson-jvm-045.exercises[0]: thiếu reference
lessons-jvm.js: lesson-jvm-046: body cần ≥ 2500 ký tự (hiện 2313)
```

## Việc cần làm
**Giữ nguyên** các bài khác trong file (không xoá, không viết lại bài đã đúng).
1. lesson-jvm-040, 045, 046: viết thêm `body` cho đủ ≥ 2800 ký tự. Thêm nội dung thật sự có ích: cơ chế bên trong, ví dụ ~~~java có comment, bảng so sánh, pitfall production. Kết bằng `### Liên hệ phỏng vấn` (AGENTS.md mục 12).
2. lesson-jvm-045 `exercises[0]`: thêm `reference` (lời giải mẫu pass 100% test). Kiểm tra `starter` biên dịch được và **không** pass hết.
3. Chạy `node scripts/test-lessons.js lesson-jvm-039` … `lesson-jvm-046` (từng id); sửa tới khi reference pass hết và starter không pass hết.
4. Xoá dòng `Verify-failed: …` trong `tasks/T3461-auto-lessons-jvm.md`.

## Kiểm tra
Chạy `node scripts/check-owned.js tasks/T3598-fix-lessons-jvm-040-046.md` tới khi in `check-owned: OK`: nó kiểm tra cú pháp, validate của file sở hữu và chạy test Java 3 lần cho mọi bài mới. Mỗi bài tập cần ≥ 3 test case.
`node scripts/build-light-index.js`, `node scripts/validate.js` → không còn lỗi ở `lessons-jvm.js` (lỗi ở file khác do task khác đang làm thì bỏ qua).

## Notes

Đã sửa: 040/045/046 viết lại body (>= 2500 ký tự, có cơ chế, ví dụ, pitfall, Liên hệ phỏng vấn) và bài tập có test tính điểm thật (starter fail, reference pass); 044 sửa explain có {{}} lồng và test không compile (InterruptedException); 045 thêm reference; 043 sửa test/reference lệch nhau; 039 viết lại bài tập (chỉ có 1 test) và sửa tiêu đề/goals/check thiếu dấu.
