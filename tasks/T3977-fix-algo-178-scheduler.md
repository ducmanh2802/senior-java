# T3977 — Sửa algo-178 (JobScheduler): reference fail 5/7 test

Status: DONE
Agent: kilo
Owns: `js/data/algo.js` (CHỈ bài algo-178)

## Vấn đề
CI main đỏ ở bước "Algorithm harnesses compile and pass with reference solutions".
`node scripts/test-algos.js algo-178` → 2/7 pass:
- FAIL fixed delay runs: expected >= 2, got 0
- FAIL cron accepts expression / skip if running: expected >= 1, got 0
- FAIL trigger job: RejectedExecutionException ... ThreadPoolExecutor[Terminated]
- FAIL concurrent jobs independent: both should run

Nghi vấn: test dùng chung một instance scheduler đã shutdown, hoặc chờ theo thời gian thực quá ngắn / job chưa chạy khi assert.

## Việc cần làm
1. Đọc solution + tests của algo-178. Mỗi test tạo scheduler MỚI, shutdown trong finally.
2. Test phải xác định: chờ bằng CountDownLatch.await(timeout đủ rộng, vd 2s) thay vì sleep cố định; không assert số lần chạy chính xác theo thời gian.
3. Sửa reference nếu sai (ví dụ shutdown worker pool sớm).
4. Chạy `node scripts/test-algos.js algo-178` 3 lần liên tiếp đều 7/7 (hoặc số test mới), rồi `node scripts/validate.js` → OK.

## Acceptance
- test-algos algo-178 pass 100%, 3 lần liên tiếp.
- Không đổi bài algo nào khác.

## Notes
Integrator sửa trực tiếp: mỗi test tạo JobScheduler riêng (bản cũ dùng chung instance đã shutdown), cron chờ 2.1s, bỏ System.err DEBUG. 7/7 x3.
