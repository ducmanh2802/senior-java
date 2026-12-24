# T4583 — Sửa khẳng định sai "JVM chờ thread non-daemon" sau SIGTERM trong lesson-devops-006

Status: TODO
Owns: `js/data/lessons-devops.js`

## Bối cảnh
Reviewer của T4576 (commit 234c5d7d) phát hiện lỗi trong bài cũ `lesson-devops-006`, mục "Bên trong JVM: Spring đóng context theo thứ tự nào?". Bước 5 viết: "Mọi thread non-daemon kết thúc → JVM thoát."

Câu này sai với trường hợp mà bài đang dạy (Pod nhận SIGTERM):
- SIGTERM (hoặc `System.exit`) khởi động shutdown sequence. Javadoc `Runtime.addShutdownHook` mô tả: JVM chạy mọi shutdown hook đồng thời, theo thứ tự không xác định; khi hook cuối cùng xong thì JVM **halt**. Thread daemon và non-daemon vẫn chạy trong lúc hook chạy, nhưng JVM **không chờ** chúng. Thread non-daemon còn sống sẽ bị dừng đột ngột, khối `finally` của nó không chạy.
- Spring Boot đóng context (graceful shutdown, `@PreDestroy`, đóng pool) **bên trong** shutdown hook (`SpringApplicationShutdownHook`). Vì vậy việc nào cần xong trước khi thoát phải được chờ trong lúc context đóng, không thể trông vào "chờ thread non-daemon".
- "JVM chờ mọi thread non-daemon" chỉ đúng khi thoát **bình thường**: `main` trả về và không ai gọi `System.exit`. Khi đó thread `DestroyJavaVM` chờ thread non-daemon cuối cùng. Bài gốc đã lẫn hai trường hợp này.
- Reviewer đã kiểm bằng JDK 17: gọi `System.exit(143)` khi còn một thread non-daemon đang chạy. Process thoát ngay với mã 143, thread kia không chạy xong.

## Việc cần làm
1. Đọc `node scripts/qtool.js show js/data/lessons-devops.js lesson-devops-006`. KHÔNG đọc cả file.
2. Sửa bước 5 cho đúng. Gợi ý: "Shutdown hook cuối cùng (trong đó Spring đóng context) chạy xong → JVM halt ngay, không chờ thread non-daemon còn lại. Việc chưa xong ở thread đó bị cắt ngang, finally không chạy." Có thể thêm một câu phân biệt với lúc `main` trả về bình thường.
3. Rà toàn bộ `lesson-devops-006` (body, explain của bài tập, check): chỗ nào nói hoặc ngụ ý JVM chờ thread non-daemon sau SIGTERM hoặc `System.exit` thì sửa luôn. Chỉ sửa trong `lesson-devops-006`.
4. Không đổi cấu trúc bài, không viết lại phần đúng, không đổi bài tập hay test (trừ khi explain của bài tập nói sai điều trên).

## Luật
- Chỉ sửa `js/data/lessons-devops.js`, chỉ trong id `lesson-devops-006`; ghi bằng `node scripts/qtool.js apply`. Đếm số object trước và sau (phải bằng nhau).
- Không backtick, không `${` trong template literal; tiếng Việt có dấu.
- KHÔNG git commit/push/stash/checkout/restore/reset/clean.

## Nghiệm thu
`node --check js/data/lessons-devops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4583-fix-lesson-devops-006-jvm-exit.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE`. Notes: ghi câu cũ → câu mới, và mọi chỗ khác đã sửa trong bài.

## Notes
