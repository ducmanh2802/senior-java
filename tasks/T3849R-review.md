# T3849R — Fact-check nội dung mới của T3849

Status: DONE
Agent: opencode
Owns: `js/data/labs-thread.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3849 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check 2 lab mới (`lab-thread-071`, `lab-thread-072`) trong `js/data/labs-thread.js`; chỉ sửa lỗi kiến thức/artifact, không thêm/xoá mục, không chỉnh văn phong.

- lab-thread-071:
  - Artifact tự mâu thuẫn: log ghi worker-2 đã ném exception trước `await()` lúc 17:05:01 nhưng dump 17:05:30 vẫn cho worker-2 RUNNABLE trong `executeUpdate` (DB) — đã sửa stack worker-2 thành WAITING tại `LinkedBlockingQueue.take` (task lỗi đã kết thúc, thread về pool), đồng bộ scenario + mục "Dẫn chứng"; bỏ cụm "p99 API nạp tiền timeout" không có cơ chế nhân quả với batch pool; chuyển mốc log phase sang 17:05:05 để khớp cảnh báo "still running after 25s" lúc 17:05:30; bổ sung frame `ThreadPoolExecutor.runWorker/Worker.run` còn thiếu cho worker-3.
  - Stack `CyclicBarrier` bịa cơ chế: dùng frame AQS shared (`acquireSharedInterruptibly`, `CyclicBarrier$1.await` — đó là kiểu của `CountDownLatch`). `CyclicBarrier` thật dùng `ReentrantLock` + `Condition`: sửa thành `ConditionObject.await` → `CyclicBarrier.dowait(CyclicBarrier.java:236)` → `await(CyclicBarrier.java:364)` (đối chiếu source JDK 21).
  - "Cách sửa 2" sai hướng: comment nói `barrier.reset()` "chỉ nên gọi khi chắc không còn party đang chờ" — ngược mục đích; `reset()` chính là để giải phóng party đang chờ (`BrokenBarrierException`). Đã viết lại: worker lỗi gọi `reset()` khi hủy phase, party chờ nhận `BrokenBarrierException`; bổ sung bắt `InterruptedException` (đặt lại interrupt) cho `await(timeout)` ở cách 1.
  - Sai cơ chế `CompletableFuture.allOf`: câu "một future lỗi → allOf ném exception, không treo mãi" sai — `allOf` chỉ hoàn thành khi TẤT CẢ future xong, một task treo mãi thì `join()` vẫn treo. Đã sửa thành `allOf(...).orTimeout(30, SECONDS).join()` + lưu ý phải timeout từng task/hủy task còn lại; đồng bộ hint, rubric.
  - Thuật ngữ tự chế "lỗi chờ phi vòng"/"barred-wait" → "chờ barrier thiếu party"/"barrier-wait".
- lab-thread-072:
  - Chữ nước ngoài lẫn vào: "**32 giães**" → "32 giây"; "bẫy für task I/O" (tiếng Đức) → "bẫy cho task I/O".
  - Đếm sai rejection policy: "một trong ba" → bốn policy mặc định; tách đúng `DiscardPolicy` (bỏ task mới) và `DiscardOldestPolicy` (bỏ task cũ nhất ở đầu queue rồi nộp lại task mới, đối chiếu source JDK 21); ghi rõ `AbortPolicy` là mặc định.
  - Frame stack sai số dòng/thiếu frame: `CallerRunsPolicy.rejectedExecution:2071` + `execute:1395` → đúng JDK 21 là `rejectedExecution:2053` (`r.run()`) → `ThreadPoolExecutor.reject:841` → `execute:1376` (đối chiếu source JDK 21).
  - Mâu thuẫn số liệu: scenario nói task "gọi nhà cung cấp ngoài 30s" trong khi artifact ghi provider p99 < 260ms — sửa thành "chặn chờ phản hồi (một số call treo tới timeout 30s)".
  - Cách sửa 2 mâu thuẫn với chính đáp án: vẫn để `CallerRunsPolicy` cho task gọi provider chặn 5s — đổi sang `AbortPolicy` (fail fast); bổ sung lưu ý kỹ thuật đúng: với queue hữu hạn, thread vượt core chỉ được tạo khi queue đầy nên `max=64` không có nghĩa lúc nào cũng dùng 64 thread.

Kiểm chứng: `node scripts/validate.js` → `OK — không có lỗi.` (còn 2 cảnh báo cũ `related-index.js`/`search-index.js` đã cũ và cảnh báo PATH — có từ trước khi review, thuộc file integrator, task này chỉ sở hữu `labs-thread.js`); `node scripts/check-owned.js tasks/T3849R-review.md` → `check-owned: OK`. Không chạy `test-lessons.js` vì phạm vi là lab, không phải bài học. Không git commit.
