# T3680R — Fact-check nội dung mới của T3680

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3680 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check toàn bộ phần mới của T3680 trong `js/data/q-concurrency-jvm.js` (`git diff HEAD`, các câu concurrency-041…050). Lỗi kỹ thuật đã sửa trực tiếp (chỉ trong phần mới):

- `concurrency-045` (mục Flag liên quan): câu mới "từ JDK 23 chế độ này được thay bằng cờ {{LockingMode}}" sai mốc. Cờ `LockingMode` có từ JDK 21 (JDK-8291555/8305999; mode 0 = heavy monitors thay `+UseHeavyMonitors`); JDK 23 chỉ đổi mặc định từ `LM_LEGACY` sang `LM_LIGHTWEIGHT` (đoạn khác trong cùng câu đã nêu đúng điều này, không sửa). Đã sửa thành "từ JDK 21 chế độ này chuyển sang cờ {{LockingMode}}".
- `concurrency-045` (Trả lời mẫu khi phỏng vấn): câu mới "inflation … nó **chỉ** xảy ra khi có tranh chấp thật" là khẳng định tuyệt đối sai và mâu thuẫn ngay trong cùng câu (gọi `identityHashCode`/log `toString()` cũng ép inflate khi không tranh chấp). Đã sửa thành "nó **thường** xảy ra khi có tranh chấp thật".

Không có lỗi kỹ thuật ở các phần mới còn lại (đã đối chiếu nguồn chính thức khi cần):

- `concurrency-041`: optimistic read `validate` fail thì rơi về `readLock()`; ghi liên tục làm mất lợi thế — đúng.
- `concurrency-042`: thread complete chạy `postComplete`, node không-Async chạy ngay trên thread hiện tại, `thenApplyAsync` gửi vào executor — đúng.
- `concurrency-043`: `interrupt()` synchronizes-with điểm phát hiện interrupt (JLS 17.4.4) nên suy ra happens-before (17.4.5) — đúng; ví dụ cờ `ready` trên x86/ARM — đúng định tính.
- `concurrency-044`: tiêu đề JEP 491 đã sửa đúng tên chính thức "Synchronize Virtual Threads without Pinning" (openjdk.org/jeps/491); native frame vẫn pin sau JDK 24 — đúng theo JEP 491.
- `concurrency-046`: `opaque` không hứa thứ tự với các biến khác — đúng.
- `concurrency-047`: bỏ số liệu "1/4 node" thành diễn đạt chung "càng lên tầng cao càng ít node" — đúng (JDK: khoảng 1/4 node có index, thưa dần theo tầng).
- `concurrency-048` / `049` / `050`: CopyOnWriteArrayList chép mảng khi ghi; SynchronousQueue fair dùng hàng đợi FIFO nội bộ, cached pool tạo thread mới khi không có thread rảnh; ExecutorCompletionService `take()`/`poll()` theo thứ tự hoàn thành, phải tự `get()`/đếm số lần `take` — đều đúng.
- Các thay đổi còn lại chỉ là dấu tiếng Việt, viết hoa đầu câu, rút gọn tên actor trong sơ đồ `~~~seq` — không chứa khẳng định kỹ thuật mới.

Đã chạy `node scripts/build-light-index.js`, `node scripts/validate.js` → `OK — không có lỗi.` (còn 3 cảnh báo cũ không liên quan: path/related-index/search-index), và `node scripts/check-owned.js tasks/T3680R-review.md` → `check-owned: OK`.
