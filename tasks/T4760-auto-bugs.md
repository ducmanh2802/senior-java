# T4760 — 2 bài sửa bug production Java vào bugs.js

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial fact-check subagent + integrator check)
Owns: `js/data/bugs.js`
After: T4744

Thêm **2 bài** (bug-NNN nối tiếp) theo AGENTS.md mục 17, **đọc kỹ bug-001** và danh sách bài có sẵn để không trùng: (1) **Kafka consumer xử lý trùng sau rebalance**: commit offset sau khi xử lý xong cả batch, rebalance giữa chừng làm batch chạy lại, khách bị trừ điểm 2 lần — mô phỏng consumer + broker giả bằng Java thuần, sửa bằng idempotency key lưu bảng processed_event. (2) **Retry không backoff gây retry storm**: 3 tầng service mỗi tầng retry 3 lần → 27 lần gọi xuống DB khi DB chậm — mô phỏng với đồng hồ giả, sửa bằng retry ở một tầng + exponential backoff + jitter + budget.

> Vòng 14 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals, graceful shutdown / preStop / readiness-liveness probe (track devops đã có 12 bài, tới lesson-devops-035). Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Test phải **tái hiện bug một cách xác định** (latch/barrier, fake repository đếm query, Clock cố định…), reference pass 100% (≥ 3 test), starter biên dịch được và KHÔNG pass hết. Chỉ JDK chuẩn, không class public ngoài Main, Java 17. `related` là id câu hỏi có thật (dùng để hiện bài trên lộ trình).

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/bugs.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-bugs.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

### Claude (31/12/2026)
## Notes (T4760)

**Đã thêm 2 bài vào `js/data/bugs.js`:**

- **bug-079**: "Đổi điểm thưởng: batch Kafka chạy quá max.poll.interval.ms, pod khác xử lý lại, dedup trong RAM để khách bị trừ điểm hai lần"
  - Bán lẻ / Loyalty (Kafka consumer), senior, P1, 35 phút.
- **bug-080**: "Retry ở cả 3 tầng và không truyền deadline: app bỏ cuộc sau 3 giây, DB vẫn chạy 27 query cho mỗi request đã chết"
  - Thương mại điện tử / Microservices, lead, P1, 35 phút.

### Vì sao đổi góc so với gợi ý của task
- **Kafka xử lý trùng sau rebalance + processed_event:** đã có trong bug-042 (commit trước khi xử lý xong, lúc rebalance khi scale-up, cách sửa có processed-id store) và bug-011. bug-079 chọn góc chưa có:
  - Rebalance giữa batch xảy ra vì batch lâu hơn `max.poll.interval.ms`. Đây là nguyên nhân thật của kiểu rebalance này, vì rebalance do scale-up chỉ thu hồi partition trong `poll()`.
  - Consumer bị đá vẫn chạy tiếp (zombie), rồi `commitSync` ném `CommitFailedException`.
  - Team đã có chống trùng nhưng đặt sai chỗ: cache Caffeine trong RAM từng pod, lại không nguyên tử với transaction.
  - Cách sửa có 2 phần: `processed_event` (`INSERT ... ON CONFLICT DO NOTHING`) trong cùng transaction với việc trừ điểm, và chia batch theo ngân sách thời gian (`seek` về record chưa xử lý, commit phần đã xong).
  - Labs incident có max.poll.interval nhưng chỉ là bài đọc; chưa bug code nào có.
- **Retry storm 3 tầng:** bug-017 (backoff/jitter một tầng) và bug-050 (Retry-After, RetryBudget) đã có. Bảng trong bug-017 chỉ nhắc "27 lần". bug-080 đi sâu vào:
  - Retry nhân lên qua 3 tầng.
  - Timeout ngược chiều: tầng trong chạy lâu hơn tầng ngoài (inventory 3,2 giây, bff 9,8 giây, trong khi app chỉ đợi 3 giây).
  - Không truyền deadline, nên 25/27 query phục vụ request mà app đã bỏ cuộc.
  - Metastable failure: kill truy vấn báo cáo rồi hệ thống vẫn không tự hồi phục.
  - Cách sửa: chỉ retry ở inventory, truyền deadline qua `RequestContext`, không bắt đầu query khi thời gian còn lại nhỏ hơn statement_timeout, full jitter.
  - Circuit breaker và idempotency key cơ bản (đã bão hoà) chỉ được nhắc một dòng.

### Thiết kế test (xác định, không sleep thật, không dựa vào race)
- **bug-079:** broker, group coordinator và đồng hồ đều là đồ giả, chạy một luồng. Heartbeat thread giả đá member khi vượt 3000 ms. Rebalance được gọi tường minh qua hook `afterDeductCommit`. `PodKilled` kế thừa `Error` để code không thể nuốt nó.
  - 5 test: bình thường; risk chậm thì không bị đá khỏi group; risk chậm thì không trừ trùng; rebalance giữa batch; pod chết ngay sau COMMIT.
  - Đã thử các cách sửa nửa vời, cách nào cũng fail ít nhất 1 test: chỉ chuyển dedup xuống DB; dùng 2 transaction tách rời; chỉ giảm max.poll.records.
- **bug-080:** FakeClock, PostgreSQL giả chạy theo kịch bản, các lớp đếm số lần gọi ở từng tầng, `Random(7)`.
  - 6 test: DB ổn định; lỗi tạm thời vẫn phục hồi; DB lỗi liên tục thì tối đa 3 query; chỉ một tầng retry; không bắt đầu query khi không còn kịp trước deadline; backoff có jitter.

### Kết quả kiểm tra
- `node --check js/data/bugs.js`: OK.
- `node scripts/test-bugs.js bug-079` (NO_TEST_CACHE=1), chạy 3 lần: reference 5/5, starter 1/5, cả 3 lần giống nhau.
- `node scripts/test-bugs.js bug-080`, chạy 3 lần: reference 6/6, starter 2/6, cả 3 lần giống nhau.
- `node scripts/build-light-index.js`: đã chạy. `node scripts/validate.js`: "OK — không có lỗi." (chỉ còn các cảnh báo cũ của related-index/search-index/path/assess).
- Không có ký tự Trung/Nhật/Hàn/Nga, không có `${`. Backtick chỉ là dấu mở/đóng template literal.
- `related`: scenario-065, microservices-076, microservices-093, microservices-052, scenario-206 (bug-079); microservices-132, microservices-177, microservices-008, microservices-059, api-073 (bug-080).
- Script phụ và mã Java gốc nằm ở `D:/tmp-claude/wf-T4760/`. File task T4760 chưa được sửa (luật workflow); người tích hợp ghi `Status: DONE`.

### Review phản biện

| id | lỗi | đã sửa |
|---|---|---|
| bug-079 | The tests let two common half-fixes through. (H1) The fix checks isProcessed outside the transaction, then inserts into processed_event and deducts while ignoring the INSERT result. (H2) The fix writes processed_event in its own transaction before a separate deduct transaction. Both passed 5/5, because the afterDeductCommit hook only fired after a transaction that had deducted points, and no test let the zombie and the new owner overlap on the same record. The writer's note that splitting into 2 transactions fails a test is only true when the deduct comes first. | Infrastructure, changed the same way in starter and reference. PointsDb.afterDeductCommit becomes afterCommit and now fires once for every event_id the transaction wrote, whether to processed_event or to points_ledger. RiskClient gets a duringCheck hook. Test 5 now kills the pod right after the first commit that touches RDM-2, which catches H2 (RDM-2 is deducted 0 times) and the deduct-first variant (deducted 2 times). New test 6, zombie_va_pod_moi_cung_xu_ly_mot_record: while pod-a waits on risk-service for RDM-2, it is kicked and pod-b runs a full poll round, which catches H1. Results: reference 6/6, starter 1/6. H1 5/6, H2 5/6, deduct-first 4/6, DB dedup without a time budget 5/6, time budget with the RAM cache 3/6. |
| bug-079 | The SETNX row and the column header in the fix table were inaccurate. 'Pod chết sau COMMIT: Lệch (mất hoặc trùng)' is wrong: SETNX before the deduct can only lose a deduction, and only when the pod dies between SETNX and the DB COMMIT. | Header changed to 'Pod chết giữa chừng'. RAM cache row: 'Trùng (chết sau COMMIT, trước khi ghi cache)'. SETNX row: 'Mất (đã SETNX nhưng chưa kịp COMMIT trừ điểm)'. |
| bug-079 | The title said 'dedup trong RAM để khách bị trừ điểm hai lần', which reads as if the in-RAM dedup were there in order to deduct twice. | Changed to '... dedup chỉ nằm trong RAM nên khách bị trừ điểm hai lần'. |
| bug-079 | A reference comment claimed the longest gap between two polls is the budget plus one in-flight record, which always stays under max.poll.interval.ms. That only holds if a single record takes less than half the interval. The fix text also did not warn about the two half-fixes. | Added that condition to the comment (in production, a short timeout on risk-client). Fix point 1 now names both half-fixes and the test that catches each (test 6 and test 5). |
| bug-080 | The Grafana artifact said 'pg_stat_statements lúc 20:10: calls +48.5 nghìn/giây, mean_exec_time 998 ms'. That is wrong: pg_stat_statements does not record statements cancelled by an error such as statement_timeout. Executing 48.5k one-second queries per second would also need about 48k concurrent backends, far above any max_connections. The story and rootCause #3 likewise said the DB itself received or ran 49k queries per second. | Reworded so the 48,708/s are attempts counted at inventory-service: borrowing a HikariCP connection, then running SQL. These include failures from statement_timeout (57014) and from waiting longer than connection-timeout. Added the pool facts to the story and the yaml: 12 pods x maximum-pool-size 20 = 240 connections, connection-timeout 1000 ms. The artifact note now shows pg_stat_activity at 240/240 active, the Hikari 'Connection is not available, request timed out after 1000ms' failures, and why pg_stat_statements cannot count attempts. rootCause #3 now describes the self-sustaining loop: pool saturated, CPU at 100%, failures create more retries. The trace and all multipliers (3/9/27) are unchanged. |
| bug-080 | The story said the page was down 'tới 20:33, khi đội trực tắt retry'. Retry was actually turned off at 20:30:50 and recovery took about 2 minutes, matching the Grafana data and rootCause. | Now reads '... tới 20:33, hai phút sau khi đội trực tắt retry ở gateway và bff (20:30:50)'. Also replaced the second colon in that sentence with a semicolon. |
| bug-080 | The fix text said the Google SRE book chapter 'khuyên đúng ba điều'. The chapter (Addressing Cascading Failures) recommends more than that, including randomized exponential backoff and per-request retry limits. | Reworded to list the recommendations that overlap this exercise: randomized exponential backoff, per-request retry limits plus a server-wide retry budget, retrying at only one layer, and deadline propagation. |
| bug-080 | Exponential growth was never tested: a fix using full jitter with a constant 100 ms ceiling passed 6/6. backoff_co_jitter also required sleeps.size()==30, which fails a legitimate fix that skips a 0 ms sleep. | Relaxed the check to 20..30 sleeps. Added test 7, backoff_tang_luy_thua: 30 requests, each with 2 CONN_RESET before success. Each must return 200 after 3 queries, wait 1 in [0,100], wait 2 in [0,200], and at least 5 second waits above 100 ms. Results: reference 7/7, starter 2/7. Constant ceiling 6/7, deadline check only at remaining<=0 6/7, upper-layer retries removed only 4/7, skipping 0 ms sleeps 7/7. |

**Còn lưu ý (không chặn):**
- bug-079 artifact realism, not changed: in a 4-pod, 12-partition group, pod-a is assigned only partition 7, where the eager RangeAssignor would normally give 3 partitions. Partition 7's LOG-END-OFFSET (888655) is about 15k below the others (903k-906k). Key skew could explain it, but a sharp reader may ask.
- bug-080 load numbers are a teaching simplification. Tomcat thread limits and the queueing math (what share of attempts succeed against 240 connections, compared with gw_5xx 98%) are not modelled. The physically impossible claims are removed, but the numbers are not a full capacity model.
- bug-044 (worker exceeds its lease, task processed twice) is conceptually close to bug-079's zombie consumer. The mechanism differs (Kafka max.poll.interval.ms, CommitFailedException, offset replay) and so does the fix (processed_event in the same transaction plus a time budget), so I kept it.
- The task-file Notes the integrator writes must use the new test counts: bug-079 has 6 tests (reference 6/6, starter 1/6); bug-080 has 7 tests (reference 7/7, starter 2/7). The writer's notes say 5 and 6.
- I did not run check-owned.js, because the workflow forbids touching the task file. The integrator should run node scripts/check-owned.js tasks/T4760-auto-bugs.md in d:/Senior after merging.

**Số test cuối cùng (sau review, integrator chạy lại 31/12):** bug-079 6 test (reference 6/6, starter 1/6); bug-080 7 test (reference 7/7, starter 2/7).
