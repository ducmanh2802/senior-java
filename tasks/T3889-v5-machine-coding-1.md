# T3889 — 4 bài machine coding có yêu cầu mở rộng (IR-11 phần 1)

Status: DONE
Agent: kilo
Owns: `js/data/algo.js`

Làm theo đề xuất IR-11 trong docs/drafts/plan-v5/analyze-interview-rounds.md: 4 mục ALGOS pattern 'Machine coding', có starter + tests (xem AGENTS.md mục ALGOS, T18). Chạy thêm `node scripts/test-algos.js`.

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ.**
- Chỉ sửa file trong Owns. Cần đổi file khác (core, index.html, base.css, data-manifest) thì ghi đề xuất vào Notes, không tự sửa.
- File data: chỉ THÊM, không sửa/xoá mục có sẵn. Không backtick, không `${` trong template literal.
- Kiến thức phải đúng (Java 17/21/25, Spring Boot 3.x/4.x). Không chắc thì viết ở mức nguyên lý.
- KHÔNG commit, không git stash/checkout/reset.

## Nghiệm thu
`node --check` file sở hữu; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/<file này>` → `check-owned: OK`. KHÔNG commit.
Xong: đổi dòng `Status:` thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Đã thêm 4 bài machine coding:
- algo-175: Circuit Breaker Pattern (medium, fault-tolerance, resilience design, concurrency)
- algo-176: Distributed Lock with Redis Pattern (hard, distributed-lock, redis, coordination)
- algo-177: In-Memory Event Bus with Pub/Sub (medium, event-bus, pub-sub, observer, concurrency)
- algo-178: Cron-like Scheduled Task Executor (hard, scheduler, cron, quartz, concurrency)

Tất cả có starter, tests, hints, solution, follow-up questions. Sửa lại tests của algo-178: mỗi test tạo JobScheduler riêng (không chia sẻ instance đã shutdown giữa các test). Validate và check-owned đều OK.
Reviewed-by: verify-only (code/UI task)
