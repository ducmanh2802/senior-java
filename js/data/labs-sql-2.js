/* Debug labs — category sql, part 2 (lab-sql-043 onwards; split in js/core/data-manifest.js labSplit). Format: AGENTS.md section 10 (LABS). */
(window.LABS = window.LABS || []).push(
{
  id: 'lab-sql-043',
  category: 'sql',
  title: 'Hai transaction xác nhận đơn hàng khóa hai bảng theo thứ tự ngược gây deadlock',
  level: 'senior',
  scenario: `**Bối cảnh.** Sàn shop QuickCart chạy dịch vụ {{order-service}} (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 15.6 trên RDS, 8 vCPU / 64 GB RAM). Bảng {{orders}} lưu đơn hàng (cột {{id}} khóa chính, cột {{status}}), bảng {{inventory}} lưu tồn kho theo mã sản phẩm (cột {{sku_id}} khóa chính, cột {{quantity}}). Khi xác nhận đơn, code chạy trong một transaction: khóa đơn hàng, rồi khóa tồn kho và trừ số lượng.

**Triệu chứng (20/03/2026, 14:22).** Khoảng 0,4% đơn hàng bị lỗi {{CannotAcquireLockException: ERROR: deadlock detected}} (HTTP 500), tập trung vào hai request xác nhận cùng đơn {{ORD-2026-03-20-88421}} gửi gần như cùng lúc (cách nhau 12 ms, do client retry sau timeout). Cả hai request đều liên quan đến sản phẩm {{IPH-15}} nhưng code xử lý theo hai nhánh khác nhau: nhánh "xác nhận bình thường" khóa đơn trước rồi tồn kho; nhánh "đặt lại tồn kho khi thử lại" khóa tồn kho trước rồi đơn. PostgreSQL log ghi deadlock detected, HikariCP pool không cạn, CPU 15%.

**Việc bạn có.** Ba artifact: log deadlock của PostgreSQL, ảnh pg_stat_activity, log ứng dụng. Hãy tìm nguyên nhân gốc, chứng minh bằng pid/transaction id, rồi đề xuất cách sửa.

**Vì sao đây là lỗi thiết kế, không phải lỗi PostgreSQL:** PostgreSQL phát hiện deadlock và huỷ một transaction để bảo vệ dữ liệu — đó là cơ chế hoạt động đúng. Vấn đề là hai transaction khóa cùng hai tài nguyên theo thứ tự ngược nhau, tạo thành chu kỳ chờ.`,
  artifacts: [
    {
      name: 'postgresql-deadlock.log',
      lang: 'text',
      content: `-- 2026-03-20 14:22:15.841 UTC [18421] ERROR: deadlock detected
2026-03-20 14:22:15.841 UTC [18421] DETAIL: Process 18421 waits for ShareLock on transaction 987654; blocked by process 18422.
2026-03-20 14:22:15.841 UTC [18421] CONTEXT: while locking tuple (0,14) in relation "inventory"
2026-03-20 14:22:15.841 UTC [18421] STATEMENT: UPDATE inventory SET quantity = quantity - 1 WHERE sku_id = 'IPH-15'
2026-03-20 14:22:15.842 UTC [18422] ERROR: deadlock detected
2026-03-20 14:22:15.842 UTC [18422] DETAIL: Process 18422 waits for ShareLock on transaction 987653; blocked by process 18421.
2026-03-20 14:22:15.842 UTC [18422] CONTEXT: while locking tuple (0,15) in relation "orders"
2026-03-20 14:22:15.842 UTC [18422] STATEMENT: UPDATE orders SET status = 'PAYING' WHERE id = 'ORD-2026-03-20-88421'
-- xid: 18421 = 987653 (T1, da khoa don ORD-88421, dang cho ton kho IPH-15)
-- xid: 18422 = 987654 (T2, da khoa ton kho IPH-15, dang cho don ORD-88421)
-- Chu ky cho: T1 khoá don ORD-88421 cho ton kho IPH-15; T2 khoa ton kho IPH-15 cho don ORD-88421.`,
    },
    {
      name: 'pg_stat_activity.txt',
      lang: 'text',
      content: ` pid  | usename | state  |         query_start         | wait_event_type | wait_event | xact_start
------+---------+--------+----------------------------+-----------------+------------+----------------------------
 18421 | shopapp | active | 2026-03-20 14:22:15.801+00 | Lock            | transactionid | 2026-03-20 14:22:15.785+00
 18422 | shopapp | active | 2026-03-20 14:22:15.803+00 | Lock            | transactionid | 2026-03-20 14:22:15.787+00
-- xid: 18421 = 987653 (giu don ORD-88421, cho ton kho IPH-15)
-- xid: 18422 = 987654 (giu ton kho IPH-15, cho don ORD-88421)
-- Hai phien deu wait_event_type = Lock, wait_event = transactionid: dang cho ShareLock tren transaction cua ben kia.`,
    },
    {
      name: 'app-deadlock.log',
      lang: 'text',
      content: `2026-03-20T14:22:15.843Z ERROR [http-nio-8080-exec-14] o.h.engine.jdbc.spi.SqlExceptionHelper - SQL Error: 0, SQLState: 40P01
2026-03-20T14:22:15.843Z WARN  [http-nio-8080-exec-14] org.springframework.dao.CannotAcquireLockException - deadlock detected
2026-03-20T14:22:15.843Z INFO  [http-nio-8080-exec-14] c.q.o.OrderService - confirmOrder(orderId=ORD-2026-03-20-88421) FAILED after 56ms
2026-03-20T14:22:15.844Z INFO  [http-nio-8080-exec-22] c.q.o.OrderService - confirmOrder(orderId=ORD-2026-03-20-88421) OK after 58ms (lan thu lai thanh cong)
-- pattern: client gui lai don sau timeout, hai transaction chay song song, mot trong hai bi deadlock`,
    },
  ],
  questions: [
    'Nguyên nhân gốc deadlock là gì? Dẫn chứng từ artifact (pid/transaction id, hai câu đang chờ).',
    'Vì sao thứ tự khóa lại ngược nhau giữa hai transaction? Giải thích dựa trên hai nhánh code khác nhau.',
    'Bạn sửa thế nào (ngắn hạn và dài hạn) để loại bỏ deadlock? Giải thích "khóa theo thứ tự cố định" và xử lý transaction bị huỷ.',
  ],
  hints: [
    'Hai transaction khoá cung hai tai nguyen (don ORD-88421 va ton kho IPH-15) nhung thu tu nguoc: T1 khoa don roi ton kho; T2 khoa ton kho roi don.',
    'Deadlock detector PostgreSQL chay sau deadlock_timeout (1 giay), phat hien chu ky cho va huy mot transaction (SQLState 40P01).',
    'Moi transaction bi huy phai retry toan bo transaction (bao quanh @Transactional) voi backoff + idempotency key, khong retry rieng cau lenh.',
  ],
  answer: `**Tóm tắt:** Hai transaction xác nhận cùng đơn {{ORD-2026-03-20-88421}} và cùng sản phẩm {{IPH-15}} khoá hai tài nguyên theo thứ tự ngược nhau: {{T1}} khoá đơn hàng rồi tồn kho, {{T2}} khoá tồn kho rồi đơn hàng. PostgreSQL phát hiện chu kỳ chờ (wait-for cycle) sau {{deadlock_timeout}} (1 giây) và huỷ một transaction với lỗi {{SQLState 40P01}}. Đây là lỗi thiết kế: hai transaction khoá cùng hai tài nguyên theo thứ tự không nhất quán. Sửa: khoá theo thứ tự cố định (luôn khoá đơn hàng trước, rồi tồn kho — hoặc khoá toàn hệ thống theo (bảng, id) tăng dần), retry toàn bộ transaction có backoff + idempotency key.

### Tự vấn: deadlock là gì
**Deadlock** (khoá chết) xảy ra khi hai hoặc nhiều transaction mỗi giữ một khoá (tài nguyên) và đang chờ khoá của bên kia, tạo thành chu kỳ (cycle) trong đồ thị chờ. PostgreSQL chạy deadlock detector mỗi {{deadlock_timeout}} (mặc định 1 giây); khi phát hiện chu kỳ, nó chọn một transaction làm **victim** (người thau), rollback transaction đó và trả lỗi {{SQLState 40P01}} (deadlock_detected). Transaction kia tuc tuc chay tiep.

Row-level lock trong PostgreSQL: câu {{UPDATE ... WHERE id = ...}} lấy **exclusive lock** trên dòng (tuple), lưu trong header tuple ({{xmax}} = transaction id), không hiện trong {{pg_locks}}. Transaction khác muốn cập nhật cùng dòng phải chờ **ShareLock** trên transaction id đang giữ khoá — dien trong {{pg_locks}} với {{mode = ShareLock, granted = f}}.

### Nguyên nhân gốc, từng bước
1. Đơn {{ORD-2026-03-20-88421}} chứa sản phẩm {{IPH-15}}. Client gửi lại đơn (retry) sau timeout -> hai request xác nhận chạy song song.
2. **T1** (pid 18421, xid 987653, nhánh "xác nhận bình thường"): {{UPDATE orders SET status = 'PAYING' WHERE id = 'ORD-2026-03-20-88421'}} → giữ khoá đơn ORD-88421. Sau đó {{UPDATE inventory SET quantity = quantity - 1 WHERE sku_id = 'IPH-15'}} → **chờ khoá tồn kho** (được T2 giữ).
3. **T2** (pid 18422, xid 987654, nhánh "đặt lại tồn kho"): {{UPDATE inventory SET quantity = quantity - 1 WHERE sku_id = 'IPH-15'}} → giữ khoá tồn kho IPH-15. Sau đó {{UPDATE orders SET status = 'PAYING' WHERE id = 'ORD-2026-03-20-88421'}} → **chờ khoá đơn** (được T1 giữ).
4. **Chu kỳ chờ**: T1 giữ đơn chờ tồn kho; T2 giữ tồn kho chờ đơn. Không bên nào nhả khoá → deadlock detector chạy lúc 14:22:15.841 (sau khoảng 1 giây chờ), chọn T1 làm victim (vì T1 bắt đầu chờ trước), rollback T1.

### Dẫn chứng
- Artifact 1 (log server): {{ERROR: deadlock detected}} tại PID 18421, kèm DETAIL hai chướng của chu kỳ chờ: **Process 18421 waits for ShareLock on transaction 987654; blocked by process 18422** và **Process 18422 waits for ShareLock on transaction 987653; blocked by process 18421**. Dòng {{CONTEXT: while locking tuple ... in relation inventory}} và {{STATEMENT: UPDATE inventory ... WHERE sku_id = 'IPH-15'}} cho T1 đang chờ khoá tồn kho; T2 log tương tự cho đơn.
- Artifact 2 (pg_stat_activity): PID 18421 (xid 987653) và 18422 (xid 987654) đều {{wait_event_type = Lock}}, {{wait_event = transactionid}} — đang chờ ShareLock trên transaction của bên kia.
- Artifact 3 (log ứng dụng): {{CannotAcquireLockException}}, SQLState 40P01, đơn 88421 FAILED sau 56 ms, lần thử lại OK sau 58 ms (T2 chạy tiếp sau khi T1 rollback).

### Sơ đồ luồng
~~~seq
title: Deadlock hai transaction xác nhận cùng đơn cùng lúc
actors: T1 | T2 | orders | inventory | PostgreSQL
T1 -> orders: khoá đơn ORD-88421
T2 -> inventory: khoá tồn kho IPH-15
T1 -> inventory: khoá tồn kho IPH-15 -> CHỜ
T2 -> orders: khoá đơn ORD-88421 -> CHỜ
note PostgreSQL: deadlock_timeout 1s, phát hiện chu kỳ chờ
PostgreSQL -> T2: huỷ T2 (victim, 40P01)
PostgreSQL -> T1: cấp khoá tồn kho, COMMIT
~~~

### Cách sửa ngắn hạn (hôm nay)
1. **Khoá theo thứ tự cố định:** trong transaction xác nhận đơn, **luôn khoá đơn hàng trước, rồi tồn kho** (theo mã đơn/mã sản phẩm tăng dần), bất kể nhánh code nào:
   ~~~java
   // Luon khoa don truoc, ton kho sau
   orderRepo.markPaying(orderId);          // UPDATE orders ... WHERE id = ?
   inventoryRepo.decrease(skuId, qty);    // UPDATE inventory ... WHERE sku_id = ?
   ~~~
   Cả hai nhánh code giờ khoá theo cùng thứ tự → không còn chu kỳ chờ → không deadlock.
2. **Retry toàn bộ transaction:** bắt lỗi {{CannotAcquireLockException}} (Spring map từ SQLState 40P01) hoặc {{40001}} (serialization_failure), retry **toàn bộ transaction** (bọc bên ngoài {{@Transactional}}) 3 lần với exponential backoff + jitter (50 ms, 100 ms, 200 ms). Dùng {{@Retryable}} của Spring Retry trên method confirmOrder.
3. **Idempotency key:** mỗi API xác nhận đơn phải có khoá lặp lại (ví dụ {{orderId}}) để retry an toàn, không tạo đơn kép khi client gửi lại.

### Cách sửa dài hạn
- **Helper khoá theo thứ tự toàn hệ thống:** viết {{LockHelper.lockInOrder(List<LockResource> resources)}} sắp xếp theo (tên bảng, id) tăng dần, dùng cho mọi transaction khoá nhiều dòng; cấm dev tự sort theo nghiệp vụ (category, promotion, ASC/DESC).
- **Khoá ở mức DB:** dùng {{SELECT ... FOR UPDATE}} với {{ORDER BY sku_id}} ngay trong câu query để DB đảm bảo thứ tự, không phụ thuộc code Java.
- **Rút ngắn transaction:** chỉ khoá và UPDATE trong transaction; đọc đơn, tính toán promotion, validate nằm ngoài transaction.
- **Giám sát:** bật {{log_lock_waits = on}}, cảnh báo khi {{pg_stat_database.deadlocks}} tăng theo giờ; theo dõi {{pg_stat_activity}} có {{wait_event_type = 'Lock'}} và {{wait_event = 'transactionid'}}; alert khi có phiên chờ khoá > 500 ms.
- **Unit test concurrency:** mô phỏng 2 luồng xác nhận đơn có SKU chung, khẳng định không deadlock sau khi áp dụng sửa.

### Trả lời mẫu khi phỏng vấn
"Hai transaction xác nhận cùng đơn và cùng sản phẩm khoá hai tài nguyên theo thứ tự ngược: T1 khoá đơn rồi tồn kho, T2 khoá tồn kho rồi đơn. PostgreSQL phát hiện chu kỳ chờ sau 1 giây, huỷ một transaction (40P01). Đây là lỗi thiết kế, không phải lỗi cu PostgreSQL. Tua sửa: (1) khoá theo thứ tự cố định (luôn khoá đơn trước, tồn kho sau) trong tất cả nhánh code; (2) retry toàn bộ transaction 3 lần với backoff + jitter; (3) idempotency key để retry không tạo đơn kép. Dài tiền: helper khoá theo thứ tự (bảng, id) tăng dần, SELECT FOR UPDATE ORDER BY o cua DB, thử nghiệm đồng bộ."

### Phòng ngừa và monitoring
- Bật {{log_lock_waits = on}}, {{deadlock_timeout = 1s}} (mặc định); cảnh báo khi {{pg_stat_database.deadlocks}} tăng theo giờ.
- Theo dõi {{pg_stat_activity}} có {{wait_event_type = 'Lock'}} và {{wait_event = 'transactionid'}}; cảnh báo khi có phiên chờ khoá > 500 ms.
- Unit test đồng bộ: mô phỏng 2 luồng xác nhận đơn có SKU chung, không định không deadlock sau sửa.
- Dashboard: số deadlock/giờ, p99 confirmOrder, tỷ lệ retry.

> Senior tip: **Thứ tự khoá nhất quán là hợp doi của toàn hệ thống**. Một nhan code sắp xếp khác (category_name, promotion, ASC/DESC) đủ tạo deadlock hiếm gặp, khoi tai hien. Quy tắc của tôi: **mỗi transaction cập nhật nhiều dòng phải khoá theo thứ tự PK tăng dần** — viết helper {{LockHelper.lockInOrder(skuIds)}} trung tâm, cấm dev tự sắp xếp. Và nhớ: deadlock không phải bug của PostgreSQL, nó là cơ chế bảo vệ dữ liệu; mục đích là làm cho nó **rẻ và tự hồi phục** (thứ tự khoá cố định + retry + idempotency).`,
  rubric: [
    'Chỉ đúng nguyên nhân: hai transaction khoá cung hai tai nguyen (don ORD-88421 va ton kho IPH-15) theo thu tu nguoc, tao chu ky cho',
    'Dẫn chứng đúng: deadlock log Detail hai chuong chu ky (xid 987653/987654), pg_stat_activity wait_event=transactionid, log ung dung 40P01, T1 lam victim',
    'Giải thích đúng tại sao thu tu nguoc: hai nhánh code khac nhau (xac nhan binh thuong vs dat lai ton kho)',
    'Đề xuất sửa đúng: khoa theo thu tu co dinh (don truoc, ton kho sau), retry toan bo transaction backoff+jitter, idempotency key, rut ngan transaction',
    'Có phòng ngừa: log_lock_waits, canh bao deadlocks, unit test dong bo, idempotency key',
  ],
  tags: ['postgresql', 'deadlock', 'lock-ordering', 'inventory', 'order', 'retry'],
},
  {
    id: 'lab-sql-044',
    category: 'sql',
    title: 'Báo cáo doanh thu chậm dần từng tuần: statistics cũ vì autovacuum_analyze_scale_factor quá cao',
    level: 'senior',
    scenario: `**Bối cảnh.** Công ty bán lẻ **VinaRetail** chạy {{report-service}} (Spring Boot 3.3, JdbcTemplate) trên PostgreSQL **15.6** (RDS, 8 vCPU / 64 GB RAM). Bảng {{revenue_fact}} giữ doanh thu từng hoá đơn bán lẻ: sau 3 năm đã có **29.812.044 dòng** (~7,8 GB heap). Bảng danh mục {{branch}} chỉ có **850 dòng** (một dòng cho mỗi chi nhánh), chỉ có primary key trên {{id}}, không có index nào khác.

Mỗi tuần, job ETL nạp thêm khoảng **1,2 triệu dòng** mới (tức ~4% bảng) vào {{revenue_fact}}. Ngay sau đó, màn hình "Doanh thu theo chi nhánh" chạy câu:

~~~sql
SELECT b.branch_name, sum(f.amount) AS total
FROM revenue_fact f
JOIN branch b ON b.id = f.branch_id
WHERE f.region_code = 'R2'
  AND f.sale_date >= '2026-11-01' AND f.sale_date < '2026-11-08'
GROUP BY b.branch_name;
~~~

**Triệu chứng (11/11/2026).** Báo cáo tuần này chạy **14,2 giây**, CPU RDS 100% một core. Điều lạ là **cứ mỗi tuần lại chậm hơn**: 6 tuần trước cùng câu chỉ mất 1,1 giây, tuần trước 6 giây, tuần này 14 giây — không ai đổi code, không ai đổi index. Một bạn đề xuất "tăng {{work_mem}}", một bạn khác đề xuất "thêm {{pg_hint_plan}} ép Hash Join".

**Việc bạn có.** Ba artifact: log {{auto_explain}} của lần chạy chậm, snapshot thống kê lúc 09:20, và EXPLAIN sau khi DBA chạy {{ANALYZE}} thủ công. Hãy tìm nguyên nhân gốc, giải thích vì sao "chạy lại thì nhanh", và đề xuất cách sửa để tuần nào cũng ổn định.`,
    artifacts: [
      {
        name: 'auto-explain-0914.log',
        lang: 'text',
        content: `2026-11-11 09:14:02.118 +07 [66210] report@vinaretail LOG:  duration: 14218.442 ms  plan:
  Query Text: SELECT b.branch_name, sum(f.amount) FROM revenue_fact f JOIN branch b ON b.id = f.branch_id WHERE f.region_code = $1 AND f.sale_date >= $2 AND f.sale_date < $3 GROUP BY b.branch_name
  Query Parameters: $1 = 'R2', $2 = '2026-11-01', $3 = '2026-11-08'
  GroupAggregate  (cost=1180422.75..1180422.79 rows=38 width=24) (actual time=14205.118..14205.140 rows=38 loops=1)
    Group Key: b.branch_name
    ->  Nested Loop  (cost=0.57..1179980.10 rows=120 width=20) (actual time=0.412..14188.772 rows=1800000 loops=1)
          Buffers: shared hit=14523117 read=20114
          ->  Index Scan using idx_revenue_fact_region_date on revenue_fact f  (cost=0.57..412.30 rows=120 width=20) (actual time=0.211..912.441 rows=1800000 loops=1)
                Index Cond: ((region_code = $1) AND (sale_date >= $2) AND (sale_date < $3))
                Buffers: shared hit=2561180 read=18820
          ->  Seq Scan on branch b  (cost=0.00..2.10 rows=850 width=24) (actual time=0.001..0.003 rows=850 loops=1800000)
                Filter: (b.id = f.branch_id)
                Rows Removed by Join Filter: 1527350000
                Buffers: shared hit=11961937 read=1294
  Planning Time: 0.622 ms
  Execution Time: 14218.442 ms`,
      },
      {
        name: 'stats-snapshot-0920.txt',
        lang: 'text',
        content: `-- 2026-11-11 09:20:41 +07, RDS vinaretail-primary (PostgreSQL 15.6)
vinaretail=# SELECT relname, n_live_tup, n_mod_since_analyze, last_analyze, last_autoanalyze
            FROM pg_stat_user_tables WHERE relname = 'revenue_fact';
   relname    | n_live_tup | n_mod_since_analyze |       last_analyze       |     last_autoanalyze
--------------+------------+---------------------+--------------------------+--------------------------
 revenue_fact |   29812044 |             1203881 |                          | 2026-09-30 02:11:07+07
-- 6 tuần rồi KHÔNG analyze: batch mỗi tuần ghi ~1,2 triệu dòng nhưng chưa vượt ngưỡng tự analyze

vinaretail=# SHOW autovacuum_analyze_scale_factor;
 autovacuum_analyze_scale_factor
---------------------------------
 0.1
vinaretail=# SHOW autovacuum_analyze_threshold;
 autovacuum_analyze_threshold
------------------------------
 50
-- Ngưỡng tự analyze = 50 + 0.1 * 29.812.044 = 2.981.254 thay đổi.
-- Mỗi tuần chỉ 1.203.881 dòng (4%) < 2.981.254, nên autoanalyze KHÔNG bao giờ chạy.

vinaretail=# SHOW default_statistics_target;
 default_statistics_target
---------------------------
 100

vinaretail=# SELECT attname, n_distinct, most_common_vals, most_common_freqs
            FROM pg_stats WHERE tablename = 'revenue_fact' AND attname = 'region_code';
 attname     | n_distinct |        most_common_vals         |      most_common_freqs
-------------+------------+---------------------------------+---------------------------
 region_code |         12 | {R1,R2,R3,R4,R5,R6,R7,R8,R9,R10} | {0.21,0.06,0.05,0.04,0.03,0.02,0.02,0.02,0.02,0.01}
-- Khi statistics còn mới, R2 freq 0.06 * 29,8 triệu ≈ 1,79 triệu dòng (đúng thực tế).
-- Nhưng statistics hiện tại đã 6 tuần tuổi, batch mới nằm ngoài histogram của sale_date.

vinaretail=# SELECT indexdef FROM pg_indexes WHERE tablename = 'branch';
                 indexdef
------------------------------------------
 CREATE UNIQUE INDEX branch_pkey ON public.branch USING btree (id)
-- branch KHÔNG có index trên (branch_name) và KHÔNG có index trên region_code của fact`,
      },
      {
        name: 'explain-after-analyze-0930.txt',
        lang: 'text',
        content: `-- 2026-11-11 09:30:12 +07, DBA chạy tay: ANALYZE revenue_fact;  (mất 5,1 giây)
vinaretail=# EXPLAIN (ANALYZE, BUFFERS)
SELECT b.branch_name, sum(f.amount) AS total
FROM revenue_fact f
JOIN branch b ON b.id = f.branch_id
WHERE f.region_code = 'R2'
  AND f.sale_date >= '2026-11-01' AND f.sale_date < '2026-11-08'
GROUP BY b.branch_name;
                                                   QUERY PLAN
---------------------------------------------------------------------------------------------------------------
 GroupAggregate  (cost=2210.44..2210.48 rows=38 width=24) (actual time=1182.9..1182.9 rows=38 loops=1)
   Group Key: b.branch_name
   ->  Hash Join  (cost=1.62..2168.10 rows=1800000 width=20) (actual time=0.412..980.221 rows=1800000 loops=1)
         Hash Cond: (b.id = f.branch_id)
         Buffers: shared hit=2561180
         ->  Seq Scan on branch b  (cost=0.00..2.10 rows=850 width=24) (actual time=0.003..0.012 rows=850 loops=1)
               Buffers: shared hit=3
         ->  Hash  (cost=1.20..1.20 rows=1800000 width=20) (actual time=1.102..1.102 rows=1800000 loops=1)
               Buckets: 65536  Batches: 1  Memory Usage: 9437kB
               ->  Index Scan using idx_revenue_fact_region_date on revenue_fact f  (cost=0.57..412.30 rows=1800000 width=20) (actual time=0.211..902.114 rows=1800000 loops=1)
                     Index Cond: ((region_code = 'R2') AND (sale_date >= '2026-11-01') AND (sale_date < '2026-11-08'))
                     Buffers: shared hit=2561162
 Planning Time: 0.588 ms
 Execution Time: 1187.221 ms
-- rows ước lượng 1.800.000 KHỚP thực tế; Nested Loop (loops 1,8 triệu) đã đổi sang Hash Join (loops=1).`,
      },
    ],
    questions: [
      'Vì sao cùng một câu báo cáo, cùng dữ liệu, nhưng mỗi tuần lại chậm hơn? Chỉ ra con số ước lượng sai trong plan và giải thích nó đến từ đâu dựa vào snapshot thống kê.',
      'Vì sao chạy lại lúc 09:30 (sau ANALYZE) chỉ còn 1,2 giây? Vì sao autovacuum đang bật mà 6 tuần liền không tự analyze bảng này?',
      'Bạn sửa thế nào để tuần nào cũng ổn định? Đánh giá hai đề xuất tăng work_mem và pg_hint_plan ép Hash Join.',
    ],
    hints: [
      'So sánh rows=120 (ước lượng) với rows=1800000 (thực tế) ở node Index Scan on revenue_fact, rồi nhìn loops=1800000 ở Seq Scan on branch.',
      'Trong snapshot: last_autoanalyze = 30/09, n_mod_since_analyze = 1.203.881. Tính ngưỡng autoanalyze = 50 + 0.1 * 29.812.044 ≈ 2,98 triệu: mỗi tuần chỉ 4% thay đổi nên không bao giờ chạm ngưỡng.',
      'ANALYZE cập nhật lại MCV và histogram: region R2 freq 0.06 → 1,79 triệu dòng, planner thấy hết Nested Loop và chọn Hash Join. Sửa gốc là giảm autovacuum_analyze_scale_factor cho bảng lớn và/hoặc ANALYZE tường minh sau ETL.',
    ],
    answer: `**Tóm tắt:** Bảng {{revenue_fact}} có 29,8 triệu dòng nhưng {{autovacuum_analyze_scale_factor = 0.1}} khiến ngưỡng tự analyze là 50 + 0,1 × 29.812.044 ≈ **2,98 triệu** thay đổi. Mỗi tuần ETL chỉ nạp ~1,2 triệu dòng (4%), **không bao giờ chạm ngưỡng**, nên statistics đứng yên từ 30/09 suốt 6 tuần. Câu báo cáo chạy trên statistics cũ: planner ước lượng {{region_code = 'R2'}} chỉ **120 dòng** (thực tế **1.800.000**) nên chọn **Nested Loop**, quét bảng {{branch}} 850 dòng ở vòng trong **1,8 triệu lần** (1,53 tỉ phép so sánh) → 14,2 giây. Chạy {{ANALYZE}} thủ công cập nhật MCV (R2 ≈ 6% → 1,79 triệu), planner đổi sang **Hash Join** (loops=1) → 1,2 giây. Sửa gốc: {{ALTER TABLE revenue_fact SET (autovacuum_analyze_scale_factor = 0.02, autovacuum_analyze_threshold = 10000)}} cộng {{ANALYZE}} tường minh cuối ETL; tăng {{default_statistics_target}} cho cột lọc nếu cần. Tăng {{work_mem}} và {{pg_hint_plan}} đều không giải quyết gốc.

### Kiến thức nền: planner "đoán" số dòng thế nào
PostgreSQL dùng **cost-based optimizer**: với mỗi plan (Nested Loop, Hash Join, Merge Join) nó ước lượng chi phí dựa trên **số dòng dự kiến** của từng bước, rồi chọn plan rẻ nhất. Số dòng dự kiến lấy từ bảng thống kê {{pg_statistic}} (xem qua {{pg_stats}}) do {{ANALYZE}} tạo bằng cách **lấy mẫu** 300 × {{default_statistics_target}} = 30.000 dòng.

Ví dụ đời thường: bạn nhớ "tuần trước nhà 4 người ăn" nên mua 1 kg thịt. Hôm nay có 30 khách mà bạn không cập nhật, bạn vẫn mua 1 kg — plan cũng vậy: đúng với dữ liệu cũ, thảm hoạ với dữ liệu mới.

Các thống kê chính:
| Thống kê | Ý nghĩa | Dùng khi |
|---|---|---|
| {{reltuples}} | tổng số dòng ước lượng | mọi ước lượng |
| {{most_common_vals/freqs}} (MCV) | giá trị phổ biến và tần suất | điều kiện {{=}} |
| {{histogram_bounds}} | phân bố các giá trị còn lại | {{<}}, {{>}}, BETWEEN |
| {{n_distinct}} | số giá trị khác nhau | {{=}} với giá trị hiếm, GROUP BY |

### Vì sao autovacuum không tự analyze (điểm mấu chốt)
Ngưỡng autoanalyze của một bảng = {{autovacuum_analyze_threshold + autovacuum_analyze_scale_factor × reltuples}}. Với mặc định {{scale_factor = 0.1}} và bảng 29,8 triệu dòng, ngưỡng là **2,98 triệu**. Batch tuần chỉ 1,2 triệu (4%) nên **không bao giờ chạm**. Càng nhiều tuần trôi qua, dữ liệu mới (batch_id mới, sale_date mới) càng nằm ngoài histogram cũ, ước lượng càng lệch — đó là lý do "mỗi tuần chậm hơn" chứ không phải một sự cố đơn lẻ.

### Nguyên nhân gốc, từng bước
1. **30/09 02:11** autoanalyze chạy lần cuối (khi đó bảng còn nhỏ hơn và vừa vượt ngưỡng). Sau đó 6 tuần, mỗi tuần +1,2 triệu dòng nhưng < 2,98 triệu → autoanalyze không chạy.
2. **11/11 09:14** báo cáo chạy. Statistics vẫn của 30/09: MCV của {{region_code}} có R2 freq 0.06, nhưng histogram của {{sale_date}} dừng ở tuần cũ, và batch mới nằm ngoài. Planner nhân selectivity, kẹp ước lượng về **rows=120**.
3. Với "120 dòng" ở vòng ngoài, **Nested Loop** là rẻ nhất: quét {{branch}} (850 dòng) một lần cho mỗi dòng fact. Chi phí ước lượng chỉ 1.179.980.
4. Thực tế vòng ngoài trả **1.800.000** dòng, nên Seq Scan {{branch}} chạy **1.800.000 lần**: 1.800.000 × 849 = **1.527.350.000** dòng bị Join Filter loại. Toàn bộ từ RAM ({{Buffers: shared hit=14523117}}) nên là bài toán CPU, không phải I/O (khớp CPU 100% một core).
5. **09:30** DBA chạy {{ANALYZE revenue_fact}} (5,1 giây). Statistics mới: R2 ≈ 1,79 triệu. Planner chọn **Hash Join**: đọc {{branch}} 1 lần, dựng hash 9,4 MB, mỗi dòng fact tra hash O(1). 1,2 giây.

~~~text
Nested Loop (statistics cũ)                Hash Join (statistics mới)
for f in revenue_fact(1.800.000 dòng):     h = hash(branch)      -- 1 lần, 850 dòng
   for b in branch(850 dòng):              for f in revenue_fact(1.800.000 dòng):
      if match: emit                          b = h.get(f.branch_id)
=> 1,53 tỉ phép so sánh, 14,2 s            => 1,8 triệu tra hash, 1,2 s
~~~

### Dẫn chứng
- Log 09:14: **"Nested Loop ... rows=120 ... (actual ... rows=1800000 loops=1)"** — ước lượng 120, thực tế 1,8 triệu (lệch 15.000 lần).
- **"Seq Scan on branch b ... loops=1800000"** và **"Rows Removed by Join Filter: 1527350000"** — bảng danh mục bị quét lại 1,8 triệu lần.
- Snapshot: {{last_autoanalyze = 2026-09-30}}, {{n_mod_since_analyze = 1203881}}, {{autovacuum_analyze_scale_factor = 0.1}}, {{autovacuum_analyze_threshold = 50}} → ngưỡng 2.981.254 > 1.203.881.
- Plan 09:30: **Hash Join**, Seq Scan branch **loops=1**, Execution Time **1187 ms**; rows ước lượng 1.800.000 khớp thực tế.

### Cách sửa
**Ngắn hạn (hôm nay):**
- Thêm {{ANALYZE revenue_fact;}} vào **cuối ETL**, trước khi báo cho {{report-service}} chạy. ANALYZE chỉ lấy mẫu 30.000 dòng (~5 giây), rẻ hơn nhiều so với 14 giây rủi ro.
- Đặt {{statement_timeout}} cho role báo cáo (ví dụ 60 giây) để plan xấu không chiếm DB.

**Dài hạn:**
- Giảm ngưỡng autoanalyze cho bảng lớn: {{ALTER TABLE revenue_fact SET (autovacuum_analyze_scale_factor = 0.02, autovacuum_analyze_threshold = 10000);}} → ngưỡng còn 10.000 + 0,02 × 29,8 triệu ≈ 606.000, batch 1,2 triệu sẽ vượt.
- Nếu cột lọc có nhiều giá trị và cần độ chính xác cao: {{ALTER TABLE revenue_fact ALTER COLUMN region_code SET STATISTICS 500;}} rồi {{ANALYZE}}.
- Cân nhắc extended statistics nếu {{region_code}} và {{sale_date}} tương quan: {{CREATE STATISTICS ... (dependencies)}}.
- Tách bảng staging/partition theo tuần: ANALYZE partition nhỏ sau khi nạp, không phụ thuộc autoanalyze bảng cha.

**Về hai đề xuất:**
- **Tăng work_mem:** vô ích. Plan xấu không do thiếu bộ nhớ (Hash chỉ cần 9,4 MB). Vấn đề là ước lượng sai.
- **pg_hint_plan ép Hash Join:** chữa triệu chứng, khoá cứng plan; khi batch nhỏ, Hash Join có thể lại kém. Sửa gốc (statistics đúng) tốt hơn.

### Phòng ngừa và monitoring
- Bật {{auto_explain}} ({{log_analyze = on}}) và soi **tỉ lệ rows thực tế / rows ước lượng > 10 lần** ở mọi node.
- Alert khi {{n_mod_since_analyze / reltuples}} vượt ngưỡng autoanalyze mà {{last_autoanalyze}} cũ hơn 2 tuần.
- Dashboard theo dõi {{last_analyze}}, {{last_autoanalyze}}, {{n_mod_since_analyze}} cho các bảng lớn.

### Lỗi hay gặp
- Nghĩ "đã bật autovacuum thì statistics luôn mới": với bảng lớn, {{scale_factor = 0.1}} khiến autoanalyze hiếm khi chạy.
- Chạy lại thấy nhanh rồi kết luận "do DB lúc đó bận": thực ra plan đã khác. Luôn so plan, không so thời gian.
- Tạo {{CREATE STATISTICS}} nhưng quên {{ANALYZE}} nên không có tác dụng.

### Trả lời mẫu khi phỏng vấn
"Plan là Nested Loop với ước lượng 120 dòng nhưng thực tế 1,8 triệu, nên bảng branch bị quét 1,8 triệu lần, 1,53 tỉ phép so sánh, 14 giây. Statistics đứng yên 6 tuần vì autovacuum_analyze_scale_factor = 0.1 trên bảng 29,8 triệu dòng đặt ngưỡng autoanalyze ở 2,98 triệu thay đổi, trong khi mỗi tuần ETL chỉ nạp 1,2 triệu. Tôi chạy ANALYZE thủ công thì planner đổi sang Hash Join, còn 1,2 giây, và xác nhận bằng rows ước lượng khớp thực tế. Sửa gốc: giảm scale_factor cho bảng lớn (0.02) cộng ANALYZE tường minh cuối ETL, tăng statistics target cho cột lọc, theo dõi tỉ lệ rows thực tế/ước lượng bằng auto_explain. Tăng work_mem hay ép hint không giải quyết gốc."

> Senior tip: Mẫu "báo cáo chậm dần từng tuần, chạy lại thì nhanh" gần như luôn là **statistics cũ cộng ngưỡng autoanalyze quá cao cho bảng lớn**. Quy tắc của tôi: mọi bảng lớn (hàng chục triệu dòng) phải đặt {{autovacuum_analyze_scale_factor}} riêng (0.01–0.02) và mọi bước nạp dữ liệu lớn phải kết thúc bằng {{ANALYZE}} tường minh. Khi đọc EXPLAIN ANALYZE, việc đầu tiên không phải tìm Seq Scan mà là tìm node có **rows ước lượng lệch thực tế nhiều bậc** — gần như mọi plan tệ bắt nguồn từ đó.`,
    rubric: [
      'Chỉ ra ước lượng rows=120 so với thực tế 1.800.000 khiến planner chọn Nested Loop, vòng trong Seq Scan branch chạy 1.800.000 lần (Rows Removed by Join Filter 1,53 tỉ)',
      'Giải thích đúng vì sao autovacuum không tự analyze: ngưỡng 50 + 0.1 × 29.812.044 ≈ 2,98 triệu, batch tuần 1,2 triệu (4%) không chạm, last_autoanalyze 30/09',
      'Giải thích vì sao chạy lại nhanh (ANALYZE → statistics mới → Hash Join, rows khớp) và vì sao mỗi tuần chậm dần (dữ liệu mới ngày càng lệch histogram cũ)',
      'Đề xuất sửa đúng: ANALYZE tường minh cuối ETL, giảm autovacuum_analyze_scale_factor theo bảng, tăng statistics target, extended statistics, statement_timeout',
      'Phản biện đúng work_mem và pg_hint_plan; nêu monitoring auto_explain và tỉ lệ estimate vs actual, last_analyze',
    ],
    tags: ['postgresql', 'explain', 'statistics', 'analyze', 'autovacuum', 'nested-loop'],
  },
  {
    id: 'lab-sql-045',
    category: 'sql',
    title: 'Index-only scan chậm dần 8 ms lên 894 ms: transaction mở 6 giờ chặn vacuum cập nhật visibility map',
    level: 'senior',
    scenario: `**Bối cảnh.** Hệ thống hoá đơn điện tử **EInvoice VN** chạy {{report-service}} (Spring Boot 3.3, Hibernate 6.4, PostgreSQL **15.6** trên RDS, 8 vCPU / 64 GB RAM). Bảng {{invoice}} có **45.120.033 dòng** (~11 GB heap) và index {{idx_invoice_customer_status}} btree trên {{(customer_id, status)}}.

Màn hình "Tổng hợp hoá đơn theo trạng thái của một khách hàng" chạy câu index-only scan:

~~~sql
SELECT status, count(*) FROM invoice WHERE customer_id = $1 GROUP BY status;
~~~

Khách hàng lớn {{C-88213}} có **1.780.000** hoá đơn. Câu này trước đây chạy **8 ms** với {{Heap Fetches: 0}} (chỉ đọc index, không phải chạm heap). Ngoài ra, mỗi đêm có một job xuất hoá đơn {{InvoiceExportService}} bọc {{@Transactional}} quanh cả luồng stream kết quả ra client.

**Triệu chứng (11/11/2026).** Trong 2 tuần, p95 của câu tổng hợp leo từ **8 ms** lên **894 ms**, dung lượng đĩa tăng ~400 MB/ngày dù traffic không đổi, {{n_dead_tup}} tăng liên tục. EXPLAIN cho thấy cùng index, cùng câu, nhưng {{Heap Fetches}} nhảy từ 0 lên **1.780.000**. {{pg_stat_activity}} có một phiên {{idle in transaction}} đã mở **6 giờ**. DBA nghi "thiếu index" nhưng index đã có sẵn.

**Việc bạn có.** Ba artifact: EXPLAIN ANALYZE hiện tại (kèm baseline 2 tuần trước), snapshot {{pg_stat_activity}} + {{pg_stat_user_tables}} + log vacuum, và log ứng dụng. Hãy chỉ ra vì sao index-only scan chậm dần, vì sao autovacuum chạy mà không dọn được dead tuple, và đề xuất cách xử lý.`,
    artifacts: [
      {
        name: 'explain-index-only-0814.txt',
        lang: 'text',
        content: `-- 2026-11-11 08:14:12 +07, psql tren RDS einvoice-primary (PostgreSQL 15.6)
einvoice=# EXPLAIN (ANALYZE, BUFFERS)
SELECT status, count(*) FROM invoice WHERE customer_id = 'C-88213' GROUP BY status;
                                                              QUERY PLAN
---------------------------------------------------------------------------------------------------------------------------------------
 GroupAggregate  (cost=1842310.57..1842310.61 rows=3 width=17) (actual time=891.204..891.220 rows=3 loops=1)
   Group Key: status
   ->  Index Only Scan using idx_invoice_customer_status on invoice  (cost=0.57..1842305.10 rows=1780000 width=17) (actual time=8.204..889.771 rows=1780000 loops=1)
         Index Cond: (customer_id = 'C-88213'::text)
         Heap Fetches: 1780000
         Buffers: shared hit=1240118 read=540233
 Planning Time: 0.312 ms
 Execution Time: 894.712 ms
 (7 rows)

-- BASELINE 2 tuần trước (25/10), CÙNG câu, CÙNG index:
--   Index Only Scan using idx_invoice_customer_status on invoice ... (actual ... rows=1780000 loops=1)
--         Heap Fetches: 0
--         Buffers: shared hit=1780000 read=0
--   Execution Time: 8.103 ms
-- Chênh lệch: 8 ms -> 894 ms (~110 lần), Heap Fetches 0 -> 1.780.000.`,
      },
      {
        name: 'pg-activity-and-vacuum.txt',
        lang: 'text',
        content: `-- 2026-11-11 08:14:40 +07, RDS einvoice-primary
einvoice=# SELECT pid, state, wait_event_type, wait_event,
        now() - xact_start AS xact_age, now() - state_change AS idle_for,
        left(query, 58) AS query
FROM pg_stat_activity
WHERE datname = 'einvoice' AND state = 'idle in transaction';
  pid  |        state        | wait_event_type | wait_event |  xact_age  |  idle_for  |                           query
-------+---------------------+-----------------+------------+------------+------------+--------------------------------------------------------------
 20573 | idle in transaction | Client          | ClientRead | 06:00:12   | 05:59:48   | COPY (SELECT ... FROM invoice WHERE customer_id = $1) TO STDOUT
-- 20573 mở transaction lúc 02:14, đã 6 giờ, im lặng 5h59 (đang stream kết quả cho client đọc chậm)
-- Giữ xmin = 812344031, chặn vacuum dọn dead tuple VÀ chặn cập nhật visibility map.

einvoice=# SELECT relname, n_live_tup, n_dead_tup, last_autovacuum
FROM pg_stat_user_tables WHERE relname = 'invoice';
 relname | n_live_tup | n_dead_tup |     last_autovacuum
---------+------------+------------+--------------------------
 invoice |   45120033 |    6200114 | 2026-11-11 06:40:11+07
-- autovacuum CHẠY lúc 06:40 nhưng không xoá được dead tuple vì xmin của 20573 còn giữ.

-- log server (log_autovacuum_min_duration = 0):
-- 2026-11-11 06:40:55 +07 [9012] LOG:  automatic vacuum of table "einvoice.public.invoice":
--   index scans: 1
--   pages: 0 removed, 1842310 remain, 0 skipped due to pins, 1842310 skipped due to freezing
--   tuples: 6200114 removed? NO -> found 0 removable, 6200114 nonremovable tuples in 1842310 pages
--   oldest xmin = 812344031 (held by pid 20573), oldest relfrozenxid = 754120000
--   statement: VACUUM (ANALYZE) invoice
-- Ghi chú: "0 removable, 6200114 nonremovable" = dead tuple vẫn bị xmin của 20573 giữ.

einvoice=# SHOW idle_in_transaction_session_timeout;
 idle_in_transaction_session_timeout
-------------------------------------
 0
-- 0 = PostgreSQL KHÔNG BAO GIỜ tự kết thúc phiên idle in transaction.`,
      },
      {
        name: 'app-export-and-leak.log',
        lang: 'text',
        content: `2026-11-11 02:13:58.220 INFO  [http-nio-8080-exec-9]  c.v.e.InvoiceExportService : export start customer=C-88213 format=csv
2026-11-11 02:14:00.118 DEBUG [http-nio-8080-exec-9]  o.h.SQL   : select i1_0.status, count(*) from invoice i1_0 where i1_0.customer_id=? group by i1_0.status
2026-11-11 02:14:00.140 INFO  [http-nio-8080-exec-9]  c.v.e.InvoiceExportService : @Transactional EXPORT begin, streaming rows to client (client doc cham)
2026-11-11 02:14:01.902 INFO  [http-nio-8080-exec-9]  c.v.e.InvoiceExportService : streamed 120000 rows (rate ~2000 rows/s, client throttle)
... (không có dòng COMMIT nào; connection vẫn bị giữ, không trả về Hikari pool)
2026-11-11 08:13:59.771 WARN  [http-nio-8080-exec-9]  c.z.h.pool.HikariPool    : HikariPool-1 - Connection is not available, request timed out after 30000ms (total=30, active=30, idle=0, waiting=41)
2026-11-11 08:14:02.004 ERROR [http-nio-8080-exec-9]  c.v.e.InvoiceExportService : export failed customer=C-88213 : could not open JPA transaction for nested exception
-- @Transactional bao ca luong export/stream ra client; client doc cham nen transaction mo 6 gio.
-- idle_in_transaction_session_timeout = 0 nen DB khong tu don; HikariCP khong co leakDetectionThreshold.`,
      },
    ],
    questions: [
      'Vì sao cùng câu index-only scan, cùng index, nhưng chậm dần từ 8 ms lên 894 ms? Dòng "Heap Fetches" trong EXPLAIN nói lên điều gì về visibility map?',
      'Vì sao autovacuum chạy lúc 06:40 mà không xoá được dead tuple, và điều đó liên quan thế nào tới index-only scan và "transaction mở 6 giờ"?',
      'Bạn xử lý ngay lúc 08:15 ra sao, và sửa lâu dài thế nào (idle_in_transaction_session_timeout, sửa code giữ transaction, VACUUM/REINDEX CONCURRENTLY, HikariCP leak detection)?',
    ],
    hints: [
      'So sánh Heap Fetches: 0 (baseline 25/10) với 1.780.000 (hiện tại): index-only scan mất khả năng "chỉ đọc index", mỗi dòng phải đọc thêm heap.',
      'Tìm pid 20573 idle in transaction 6 giờ: nó giữ xmin = 812344031, nên dead tuple không thể xoá VÀ visibility map không thể đánh dấu page all-visible.',
      'Log vacuum "found 0 removable, 6200114 nonremovable tuples" + oldest xmin do pid 20573 giữ; idle_in_transaction_session_timeout = 0 nên không tự dọn.',
    ],
    answer: `**Tóm tắt:** Một phiên {{idle in transaction}} mở **6 giờ** (transaction {{@Transactional}} bọc cả luồng export/stream ra client) đang giữ {{xmin = 812344031}}. Vì xmin này chưa được giải phóng, autovacuum **không xoá được dead tuple** ({{6.200.114 nonremovable}}) và **không cập nhật được visibility map** (không page nào được đánh dấu all-visible). Hệ quả: index-only scan mất khả năng "chỉ đọc index" — mỗi dòng phải đọc thêm heap ({{Heap Fetches: 1.780.000}} thay vì 0) → câu tổng hợp từ **8 ms lên 894 ms**, {{n_dead_tup}} tăng, bảng phình ~400 MB/ngày. Sửa ngay: {{pg_terminate_backend(20573)}} để nhả xmin, rồi {{VACUUM}} (hoặc để autovacuum chạy) cập nhật visibility map; đặt {{idle_in_transaction_session_timeout}}. Dài hạn: sửa code không giữ transaction khi stream/gọi I/O, thêm HikariCP {{leakDetectionThreshold}}, {{REINDEX CONCURRENTLY}} nếu index bloat.

### Kiến thức nền: index-only scan và visibility map
**Index-only scan** là chế độ đọc chỉ dùng index, **không chạm bảng (heap)** — nhanh hơn nhiều. Nhưng PostgreSQL chỉ dám bỏ qua heap khi **visibility map (VM)** của trang đó đã được đánh dấu **all-visible**, tức mọi dòng trên trang đều hiển thị với mọi transaction. VM chỉ được cập nhật bởi {{VACUUM}}/{{autovacuum}} (và một phần bởi DDL).

Khi VM chưa all-visible, index-only scan vẫn phải **đọc heap để kiểm tra visibility** cho từng dòng: đó là **"Heap Fetches"**. Số Heap Fetches = số dòng phải quay lại đọc heap. Nếu bằng 0, câu chạy hoàn toàn trên index; nếu bằng số dòng, nó đã thoái hoá thành index scan cộng đọc heap ngầm.

### Vì sao transaction mở lâu chặn cả vacuum lẫn VM
PostgreSQL không xoá dead tuple nào **còn có thể cần cho snapshot của một transaction đang chạy**. Ranh giới cũ nhất mà vacuum phải giữ gọi là **xmin horizon** ({{oldest xmin}}). Một phiên {{idle in transaction}} giữ {{xmin}} của nó suốt thời gian treo, nên:
1. Mọi dead tuple sinh ra sau {{xmin}} đó **không thể xoá** (chúng vẫn "cần" cho snapshot của phiên treo).
2. VM không thể đánh dấu page all-visible (vì chưa chắc mọi transaction đều thấy các dòng mới), nên index-only scan phải đọc heap.

### Nguyên nhân gốc, từng bước
1. **02:14** {{InvoiceExportService}} mở {{@Transactional}} bao quanh cả việc stream 1,78 triệu dòng ra client. Client đọc chậm (~2.000 dòng/giây) nên transaction mở **6 giờ**, không COMMIT.
2. Trong 6 giờ đó, các transaction khác vẫn INSERT/UPDATE {{invoice}} → sinh dead tuple. Nhưng {{oldest xmin}} bị ghim ở 812344031 (của pid 20573).
3. **06:40** autovacuum chạy, nhưng log ghi **"found 0 removable, 6200114 nonremovable tuples"** — không xoá được dòng nào, và VM không cập nhật.
4. Index-only scan của câu tổng hợp: vì VM không all-visible, mỗi dòng trong 1,78 triệu phải đọc heap → **Heap Fetches: 1.780.000**, {{Buffers: shared hit=1240118 read=540233}}, 894 ms.
5. {{idle_in_transaction_session_timeout = 0}} nên PostgreSQL không tự dọn; connection Hikari bị giữ, pool cạn, request khác timeout.

### Dẫn chứng
- EXPLAIN: **"Index Only Scan ... Heap Fetches: 1780000"**, baseline 2 tuần trước **"Heap Fetches: 0"**, **"Execution Time: 894.712 ms"** so với 8 ms.
- {{pg_stat_activity}}: pid 20573 {{idle in transaction}}, {{xact_age = 06:00:12}}, {{idle_for = 05:59:48}}, {{wait_event = ClientRead}}.
- {{pg_stat_user_tables}}: {{n_dead_tup = 6200114}}, {{last_autovacuum = 06:40}}. Log vacuum: **"found 0 removable, 6200114 nonremovable tuples"**, **"oldest xmin = 812344031 (held by pid 20573)"**.
- {{idle_in_transaction_session_timeout = 0}}; log ứng dụng: {{@Transactional}} bọc stream, không có COMMIT, Hikari timeout.

### Cách sửa
**Ngắn hạn (08:15):**
- {{SELECT pg_terminate_backend(20573);}} — kết thúc phiên treo, nhả xmin. Sau đó chạy {{VACUUM (ANALYZE) invoice;}} (ngoài giờ cao điểm nếu có thể) để cập nhật VM; index-only scan trở lại {{Heap Fetches: 0}}.
- Nếu index đã bloat nặng: {{REINDEX INDEX CONCURRENTLY idx_invoice_customer_status;}} (không khoá ghi).
- Đặt {{idle_in_transaction_session_timeout = '60s'}} (đổi DB parameter group của RDS, tham số dynamic) hoặc {{ALTER ROLE report_svc SET idle_in_transaction_session_timeout = '60s'}} cho connection mới.

**Dài hạn:**
- **Không giữ transaction khi stream/gọi I/O.** Mô hình đúng: transaction ngắn chỉ đọc dữ liệu cần xuất (hoặc đọc theo lô keyset), rồi **ngoài transaction** mới stream/ghi file/gọi mạng. Nếu cần nhất quán, dùng {{REPEATABLE READ}} với snapshot ngắn hoặc export theo batch có {{WHERE id > :lastId ORDER BY id LIMIT N}}.
- Bật HikariCP {{leakDetectionThreshold}} (ví dụ 60 giây) để log stack của connection giữ quá lâu.
- Đặt {{statement_timeout}} và {{idle_in_transaction_session_timeout}} cho role ứng dụng; không để mặc định 0.
- Giám sát {{oldest xmin}}, {{n_dead_tup}}, số phiên {{idle in transaction}}, và tỉ lệ {{Heap Fetches}} của các câu index-only.

### Phòng ngừa và monitoring
- Alert khi {{pg_stat_activity}} có {{state = 'idle in transaction'}} quá 60 giây, hoặc {{now() - xact_start}} > 5 phút.
- Alert khi {{n_dead_tup / n_live_tup}} > 20%, hoặc {{oldest xmin}} tiến gần {{autovacuum_freeze_max_age}}.
- Theo dõi {{Heap Fetches}} của các câu index-only quan trọng (qua {{pg_stat_statements}} hoặc auto_explain): tăng dần là dấu hiệu VM không được cập nhật.
- Quy tắc review: {{@Transactional}} không được bọc stream, gọi HTTP, ghi file hay gửi message.

### Lỗi hay gặp
- Nghĩ "index-only scan luôn nhanh": nó chỉ nhanh khi VM all-visible; một transaction treo đủ để phá điều đó.
- Thấy autovacuum chạy mà tưởng đã dọn: log {{nonremovable tuples}} mới cho biết nó bị xmin chặn.
- {{pg_terminate_backend}} rồi không {{VACUUM}}: VM chưa cập nhật ngay, cần một lượt vacuum.
- Chỉ đặt {{idle_in_transaction_session_timeout}} ở instance mà quên {{ALTER ROLE}}: connection cũ vẫn giữ giá trị cũ cho tới khi recycle.

### Trả lời mẫu khi phỏng vấn
"Index-only scan chậm dần vì visibility map không được cập nhật. Một phiên idle in transaction mở 6 giờ — do @Transactional bọc cả luồng stream export — giữ xmin 812344031, nên autovacuum không xoá được 6,2 triệu dead tuple và không đánh dấu page all-visible. Vì VM không all-visible, index-only scan phải đọc heap 1,78 triệu lần: Heap Fetches từ 0 lên 1.780.000, 8 ms thành 894 ms. Tôi terminate phiên treo, chạy VACUUM để cập nhật VM, đặt idle_in_transaction_session_timeout, và sửa code để không giữ transaction khi stream ra client; thêm HikariCP leakDetectionThreshold và REINDEX CONCURRENTLY nếu index bloat."

> Senior tip: **"Heap Fetches" tăng dần trên một câu index-only scan là dấu hiệu kinh điển của visibility map bị bỏ đói**, mà thủ phạm thường là một {{idle in transaction}} bị lãng quên. Quy tắc của tôi: {{idle_in_transaction_session_timeout}} là setting đáng bật nhất trên PostgreSQL, và {{@Transactional}} tuyệt đối không được bọc stream/gọi mạng. Một connection leak 6 giờ không chỉ làm chậm một câu — nó âm thầm phá index-only scan của cả hệ thống và làm bảng phình mỗi ngày.`,
    rubric: [
      'Chỉ đúng cơ chế: index-only scan chậm dần vì visibility map không all-visible nên Heap Fetches tăng 0 → 1.780.000 (8 ms → 894 ms)',
      'Giải thích đúng vì sao autovacuum không dọn được: phiên idle in transaction 6 giờ giữ xmin 812344031, log vacuum 0 removable / 6.200.114 nonremovable, idle_in_transaction_session_timeout = 0',
      'Dẫn chứng đúng số liệu: Heap Fetches, n_dead_tup 6,2 triệu, xact_age 6 giờ, oldest xmin, @Transactional bọc stream, Hikari timeout',
      'Đề xuất sửa đúng: pg_terminate_backend + VACUUM cập nhật VM, idle_in_transaction_session_timeout, sửa code không giữ transaction khi I/O, REINDEX CONCURRENTLY, HikariCP leakDetectionThreshold',
      'Có monitoring/phòng ngừa: alert idle in transaction/xact_age, n_dead_tup ratio, oldest xmin, theo dõi Heap Fetches, quy tắc review @Transactional không bọc I/O',
    ],
    tags: ['postgresql', 'vacuum', 'bloat', 'idle-in-transaction', 'visibility-map', 'index-only-scan'],
  },
  {
    id: 'lab-sql-046',
    category: 'sql',
    title: 'Phân trang OFFSET lớn chậm: quét trăm nghìn dòng rồi bỏ qua',
    level: 'senior',
    scenario: `**Bối cảnh.** Dịch vụ {{order-history}} (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 15.6 trên RDS, 8 vCPU / 64 GB RAM) cung cấp endpoint {{GET /api/v1/orders?page=&size=}} để khách hàng xem lịch sử đơn hàng. Bảng {{orders}} có **50.000.000 dòng** (~11 GB heap). Index hiện có: {{idx_orders_customer_created}} (btree trên {{customer_id, created_at DESC}}).

**Triệu chứng (14/03/2026).** Trang đầu tiên (page=1, size=50) chạy khoảng **40 ms**. Nhưng khách hàng vào trang 10.000 (page=10000, size=50, tức OFFSET 499.950) thì p95 nhảy lên **8,2 giây**, CPU RDS từ 15% lên 78% trên một core. DBA chạy EXPLAIN ANALYZE và thấy planner dùng **Index Scan Backward** nhưng node **Offset** loại bỏ 499.950 dòng trước khi trả 50 dòng.

**Điều đã thử.** Tăng {{work_mem}}, tạo index composite (customer_id, created_at DESC), thêm {{LIMIT}} — không giảm. Một bạn đề xuất "tăng {{max_parallel_workers}}".

**Việc bạn có.** Hai artifact: EXPLAIN ANALYZE của câu OFFSET và EXPLAIN ANALYZE của câu viết lại theo kiểu keyset pagination. Hãy chỉ ra vì sao OFFSET lớn cùng chậm, và viết lại query để trang 10.000 chạy dưới 50 ms.`,
    artifacts: [
      {
        name: 'explain-offset-page10000.txt',
        lang: 'text',
        content: `-- 2026-03-14 10:05:12 +07, RDS order-history-primary (PostgreSQL 15.6)
orderdb=# EXPLAIN (ANALYZE, BUFFERS)
SELECT o.id, o.customer_id, o.total_amount, o.created_at, o.status
FROM orders o
WHERE o.customer_id = 'c7e3a1f2-8b4d-4f1a-9c6e-2d5b8a3f0e71'::uuid
ORDER BY o.created_at DESC
LIMIT 50 OFFSET 499950;
                                                           QUERY PLAN
------------------------------------------------------------------------------------------------------------------------------
 Limit  (cost=1.43..24465.75 rows=50 width=72) (actual time=8123.456..8123.462 rows=50 loops=1)
   Buffers: shared hit=189432 read=1442
   ->  Offset  (cost=0.57..24415.75 rows=50 width=72) (actual time=0.018..8122.198 rows=500050 loops=1)
         ->  Index Scan Backward using idx_orders_customer_created on orders o  (cost=0.57..14408.75 rows=250000 width=72) (actual time=0.041..6204.321 rows=250000 loops=1)
               Index Cond: (customer_id = 'c7e3a1f2-...'::uuid)
               Buffers: shared hit=62501 read=1442
 Planning Time: 0.284 ms
 Execution Time: 8123.781 ms`,
      },
      {
        name: 'explain-keyset-page10000.txt',
        lang: 'text',
        content: `-- 2026-03-14 10:08:34 +07, sau khi sửa thành keyset pagination
orderdb=# EXPLAIN (ANALYZE, BUFFERS)
SELECT o.id, o.customer_id, o.total_amount, o.created_at, o.status
FROM orders o
WHERE o.customer_id = 'c7e3a1f2-8b4d-4f1a-9c6e-2d5b8a3f0e71'::uuid
  AND o.created_at < '2026-02-15 03:22:10.123456+07'::timestamptz
ORDER BY o.created_at DESC
LIMIT 50;
                                                           QUERY PLAN
------------------------------------------------------------------------------------------------------------------------------
 Limit  (cost=0.43..6.18 rows=50 width=72) (actual time=0.032..0.048 rows=50 loops=1)
   Buffers: shared hit=4 read=0
   ->  Index Scan Backward using idx_orders_customer_created on orders o  (cost=0.43..6.18 rows=50 width=72) (actual time=0.031..0.047 rows=50 loops=1)
         Index Cond: ((customer_id = 'c7e3a1f2-...'::uuid) AND (created_at < '2026-02-15 03:22:10.123456+07'::timestamptz))
         Buffers: shared hit=4 read=0
 Planning Time: 0.284 ms
 Execution Time: 0.412 ms`,
      },
      {
        name: 'schema-orders.txt',
        lang: 'text',
        content: `-- 2026-03-14 10:10:00 +07
orderdb=# \\d orders
                       Table "public.orders"
   Column     |           Type           | Collation | Nullable | Default
--------------+--------------------------+-----------+----------+---------
 id           | uuid                     |           | not null |
 customer_id  | uuid                     |           | not null |
 total_amount | numeric(12,2)            |           | not null |
 status       | character varying(16)    |           | not null |
 created_at   | timestamp with time zone |           | not null | now()
 updated_at   | timestamp with time zone |           | not null | now()
Indexes:
    "orders_pkey" PRIMARY KEY, btree (id)
    "idx_orders_customer_created" btree (customer_id, created_at DESC)

orderdb=# SELECT count(*) FROM orders;
  count
--------
 50000000`,
      },
    ],
    questions: [
      'Vì sao câu truy vấn với OFFSET 499.950 chạy 8 giây dù có index (customer_id, created_at DESC)? Chỉ ra bằng node nào trong plan.',
      'Vì sao OFFSET càng lớn càng chậm, trong khi trang đầu tiên chỉ 40 ms? Giải thích chi phí của planner và chi phí thực tế.',
      'Hãy viết lại query bằng keyset pagination (cursor trên created_at) và giải thích vì sao cách này không phụ thuộc vào số trang đã qua.',
    ],
    hints: [
      'Node Offset trong plan có actual time 8122 ms và rows=500050: PostgreSQL phải quét 500.050 dòng qua index rồi BỎ QUA 499.950 dòng trước khi trả 50 dòng cuối cùng.',
      'OFFSET không giảm số dòng DB phải đọc — nó chỉ bỏ qua sau khi đã đọc. Chi phí thực tế tăng tuyến tính theo offset, không theo size.',
      'Keyset pagination: WHERE created_at < :lastCreatedAt AND customer_id = :c ORDER BY created_at DESC LIMIT 50. Index (customer_id, created_at DESC) tiếp tục được dùng, chỉ đọc 50 dòng mỗi lần.',
    ],
    answer: `**Tóm tắt:** Câu truy vấn {{SELECT ... ORDER BY created_at DESC LIMIT 50 OFFSET 499950}} dùng index đúng nhưng node **Offset** phải quét 500.050 dòng qua index rồi loại bỏ 499.950 dòng trước khi trả 50 dòng cuối → execution time 8,1 giây. OFFSET không làm giảm số dòng PostgreSQL phải đọc, nó chỉ loại bỏ sau khi đọc. Sửa bằng **keyset pagination**: {{WHERE customer_id = :c AND created_at < :lastCreatedAt ORDER BY created_at DESC LIMIT 50}} → chỉ đọc 50 dòng, execution time 0,4 ms (nhanh khoảng 20.000 lần).

### Kiến thức nền: OFFSET làm gì và không làm gì
{{LIMIT n OFFSET m}} nghĩa là "đọc kết quả, bỏ qua m dòng đầu, trả n dòng tiếp theo". Điểm mấu chốt: **PostgreSQL vẫn phải sinh ra m + n dòng** rồi mới loại bỏ m dòng. OFFSET không phải "nhảy tới vị trí m" — nó là "đọc và đếm".

Với câu dùng index {{(customer_id, created_at DESC)}}, planner có thể đọc tuần tự theo đúng thứ tự, nhưng vẫn phải duyệt qua từng entry của khách hàng đó cho tới khi đủ OFFSET. Khách hàng càng nhiều đơn, trang càng sâu thì càng chậm.

### Nguyên nhân gốc, từng bước
1. Câu gốc có {{LIMIT 50 OFFSET 499950}}. Planner dùng {{Index Scan Backward}} trên {{idx_orders_customer_created}} vì có {{customer_id = ?}} và sắp xếp {{created_at DESC}} — index khớp cả lọc lẫn sắp xếp.
2. Tuy nhiên PostgreSQL phải **quét từ đầu** index (từ created_at mới nhất) và đếm từng dòng đến khi đạt OFFSET. Node Offset trong plan có actual time 8122 ms, rows=500050 nghĩa là đọc 500.050 dòng.
3. 500.050 dòng được đọc từ index + heap (buffers 189.432 hit, 1.442 read), rồi **499.950 dòng bị loại bỏ** (Offset), chỉ còn 50 dòng trả về. Chi phí đọc I/O và CPU tăng tuyến tính theo offset.
4. Trang đầu tiên (OFFSET 0) chỉ đọc 50 dòng → 40 ms. Trang 10.000 phải đọc qua 500.000 dòng trước → 8 giây. Đây là chi phí thực tế của OFFSET lớn, không phải do thiếu index.

### Dẫn chứng
- Artifact 1: node **Offset (actual time=0.018..8122.198 rows=500050 loops=1)** — đọc 500.050 dòng, bỏ qua 499.950, trả 50; **Execution Time: 8123.781 ms**; **Buffers: shared hit=189432 read=1442**.
- Artifact 1: node **Index Scan Backward ... (actual time=0.041..6204.321 rows=250000 loops=1)** — đọc 250.000 dòng của khách hàng này (selectivity cao), không phải chỉ đọc 50.
- Artifact 2: câu viết lại keyset có **Execution Time: 0.412 ms**, chỉ đọc **Buffers: shared hit=4 read=0**, dùng cùng index mà không cần Offset.
- Artifact 3: bảng 50.000.000 dòng, index {{(customer_id, created_at DESC)}} đã tồn tại và được dùng đúng.

### Cách sửa ngắn hạn (hôm nay)
- Viết lại câu truy vấn thành keyset pagination:
~~~sql
SELECT o.id, o.customer_id, o.total_amount, o.created_at, o.status
FROM orders o
WHERE o.customer_id = :customerId
  AND o.created_at < :lastCreatedAt
ORDER BY o.created_at DESC
LIMIT 50;
~~~
- Ứng dụng lưu {{created_at}} của dòng cuối cùng trong trang hiện tại, gửi làm {{:lastCreatedAt}} cho trang tiếp theo. Không cần tham số {{page}}/{{OFFSET}}.
- Nếu vẫn cần biết tổng số trang (hiếm cần trong thực tế), dùng bảng đếm riêng hoặc approximate count, không dùng {{COUNT(*)}} trên 50 triệu dòng mỗi request.

### Cách sửa dài hạn
- **Không dùng OFFSET lớn** cho phân trang nào có dữ liệu tăng liên tục (đơn hàng, log, bài viết). Keyset pagination là pattern chuẩn.
- Nếu nghiệp vụ bắt buộc phải có "trang 10.000" (ví dụ admin duyệt đơn cũ), cân nhắc **partition theo tháng** trên {{created_at}}: truy vấn chỉ quét partition của tháng cần, OFFSET nhỏ hơn nhiều.
- **Covering index (INCLUDE)** nếu cần lấy thêm cột không trong index: {{CREATE INDEX ... ON orders (customer_id, created_at DESC) INCLUDE (total_amount, status)}} để tránh heap fetch, nhưng không cập nhật chi phí OFFSET.
- Theo dõi {{pg_stat_statements}}: cảnh báo khi câu truy vấn có {{rows}} lớn nhưng {{rows_returned}} nhỏ (tỉ lệ > 100:1) — dấu hiệu OFFSET/lọc lặp phí.

### Phòng ngừa và monitoring
- Quy tắc review: phân trang trên bảng lớn phải dùng keyset ({{WHERE cot < :cursor ORDER BY cot LIMIT n}}), cấm {{OFFSET > 10.000}} trừ khi có bằng chứng hiệu năng.
- Cảnh báo {{pg_stat_statements}}: {{total_exec_time}} cao với {{rows}} lớn và {{rows_returned}} nhỏ.
- Test hiệu năng trên dữ liệu production-like (50 triệu dòng) mọi accept PR.

### Trả lời mẫu khi phỏng vấn
"Câu truy vấn ORDER BY created_at DESC LIMIT 50 OFFSET 499.950 chạy 8 giây vì PostgreSQL dùng index nhưng node Offset phải quét 500.050 dòng rồi bỏ qua 499.950 dòng trước khi trả 50 dòng cuối. OFFSET không giảm số dòng đọc, chi phí tăng tuyến tính theo offset. Tôi viết lại bằng keyset pagination: WHERE customer_id = :c AND created_at < :lastCreatedAt ORDER BY created_at DESC LIMIT 50 — chỉ đọc 50 dòng, từ 8.123 ms xuống 0,4 ms. Không dùng OFFSET lớn trên bảng dữ liệu tăng liên tục; nếu bắt buộc phải có trang sau thì partition theo tháng."

> Senior tip: OFFSET lớn là "kẻ giết hiệu năng" tham lam — trang đầu chạy nhanh, trang sau chậm dần, team chỉ phát hiện khi khách hàng vào trang sau. Quy tắc vàng: **phân trang trên bảng lớn phải dùng keyset pagination (cursor), không dùng OFFSET**. Nếu quản trị viên insists xem "trang 10.000", hãy hỏi thực sự cần gì — thường là cần tìm kiếm/lọc, không phải xem tuần tự trăm nghìn trang.`,
    rubric: [
      'Chỉ đúng nguyên nhân: node Offset đọc 500.050 dòng rồi bỏ qua 499.950, trả 50; chi phí tăng tuyến tính theo offset, không phải do thiếu index',
      'Dẫn chứng đúng: artifact 1 Offset actual time 8122 ms rows=500050, execution time 8123 ms; artifact 2 keyset 0,4 ms, buffers 4 trang; cùng index được dùng',
      'Đề xuất sửa đúng: keyset pagination WHERE created_at < :cursor ORDER BY created_at DESC LIMIT 50, giải thích tại sao không phụ thuộc số trang đã qua',
      'Có phân biệt OFFSET (đọc rồi bỏ qua) vs keyset (đi trực tiếp đến vị trí cursor qua điều kiện index)',
      'Có monitoring/phòng ngừa: pg_stat_statements tỉ lệ rows/rows_returned, quy tắc review cấm OFFSET lớn, partition nếu bắt buộc trang sau',
    ],
    tags: ['postgresql', 'pagination', 'offset', 'keyset', 'explain', 'index-scan'],
  },
  {
    id: 'lab-sql-047',
    category: 'sql',
    title: 'Xoá khách hàng chậm vì thiếu chỉ mục khoá ngoại trên bảng đơn hàng',
    level: 'senior',
    scenario: `**Bối cảnh.** Hệ thống {{crm}} (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 15.6 trên RDS, 8 vCPU / 64 GB RAM). Bảng {{customers}} lưu 2.000.000 khách hàng, bảng {{orders}} lưu **30.000.000 đơn hàng** (~7 GB heap). Cột {{orders.customer_id}} là khoá ngoại tham chiếu {{customers.id}}, nhưng **không có chỉ mục** trên {{orders.customer_id}}.

**Triệu chứng (14/03/2026, 14:30).** Admin xoá khách hàng nghiệp vụ: {{DELETE FROM customers WHERE id = 'cust-98765'}}. Câu chạy **45 giây**, timeout gateway. Trong lúc đó, mọi câu INSERT/UPDATE trên {{orders}} cũng chậm, pg_stat_activity đầy các viễn cảnh chờ lock. DBA chạy EXPLAIN ANALYZE thấy DELETE trên {{customers}} phải **Seq Scan toàn bảng {{orders}}** (30 triệu dòng) để kiểm tra ràng khoá ngoại.

**Điều đã thử.** Tăng {{max_connections}}, restart {{orders-service}} — không giảm. Một bạn đề xuất "xoá con không transaction".

**Việc bạn có.** Ba artifact: EXPLAIN ANALYZE của DELETE khách hàng, chuẩn pg_locks, và schema hai bảng. Hãy chỉ ra vì sao xoá 1 dòng cha làm quét 30 triệu dòng con, và đề xuất cách sửa.`,
    artifacts: [
      {
        name: 'explain-delete-customer.txt',
        lang: 'text',
        content: `-- 2026-03-14 14:30:12 +07, RDS crm-primary (PostgreSQL 15.6)
crmdb=# EXPLAIN (ANALYZE, BUFFERS)
DELETE FROM customers WHERE id = 'cust-98765';
                                                              QUERY PLAN
-----------------------------------------------------------------------------------------------------------------------------
 Delete on customers  (cost=0.43..8.45 rows=1 width=16) (actual time=44987.123..44987.129 rows=1 loops=1)
   Buffers: shared hit=1875021 read=2144
   ->  Index Scan using customers_pkey on customers  (cost=0.43..8.45 rows=1 width=16) (actual time=0.021..0.045 rows=1 loops=1)
         Index Cond: (id = 'cust-98765')
   SubPlan 1
     ->  Seq Scan on orders  (cost=0.00..789123.45 rows=3 width=8) (actual time=0.012..44985.567 rows=12 loops=1)
           Filter: (customer_id = 'cust-98765')
           Rows Removed by Filter: 29999988
 Planning Time: 0.284 ms
 Execution Time: 44987.401 ms`,
      },
{
        name: 'pg-locks-delete.txt',
        lang: 'text',
        content: `-- 2026-03-14 14:30:15 +07, trong luc DELETE khach hang dang chay
crmdb=# SELECT pid, state, wait_event_type, wait_event, now() - xact_start AS xact_age, left(query, 60) AS query
FROM pg_stat_activity
WHERE wait_event_type = 'Lock';
  pid  | state  | wait_event_type | wait_event |   xact_age   |                     query
-------+--------+-----------------+------------+--------------+--------------------------------------------------
  31105 | active | Lock            | relation   | 00:00:45     | DELETE FROM customers WHERE id = 'cust-98765'
  31106 | active | Lock            | relation   | 00:00:12     | INSERT INTO orders (customer_id, total_amount) VALUES ($1, $2)
  31107 | active | Lock            | relation   | 00:00:08     | UPDATE orders SET status = $1 WHERE id = $2
  31108 | active | Lock            | relation   | 00:00:05     | INSERT INTO orders (customer_id, total_amount) VALUES ($1, $2)

crmdb=# SELECT l.pid, l.locktype, l.relation::regclass AS relation, l.mode, l.granted
FROM pg_locks l
WHERE l.relation = 'orders'::regclass OR l.relation = 'customers'::regclass
ORDER BY l.pid, l.granted, l.locktype;
  pid  | locktype |   relation   |          mode          | granted
-------+----------+--------------+------------------------+---------
  31105 | relation | customers    | RowExclusiveLock       | t
  31105 | relation | orders       | RowShareLock           | t
  31106 | relation | orders       | RowExclusiveLock       | f
  31107 | relation | orders       | RowExclusiveLock       | f
  31108 | relation | orders       | RowExclusiveLock       | f
-- Ghi chu: DELETE (pid 31105) giu RowShareLock tren orders de kiem tra FK (trigger RI chay SELECT ... FOR SHARE);
-- cac INSERT/UPDATE moi vao orders can RowExclusiveLock. RowShareLock VA RowExclusiveLock TU THONG voi nhau,
-- NHUNG do Seq Scan khong co index, FK check chay 45 giay giu RowShareLock.
-- Khi co index, FK check la Index Scan (vai micro giay), RowShareLock chi giu rat ngan -> khong bi blocking.`,
      },
      {
        name: 'schema-customers-orders.txt',
        lang: 'text',
        content: `-- 2026-03-14 14:35:00 +07
crmdb=# \\d customers
                       Table "public.customers"
   Column |           Type           | Collation | Nullable | Default
---------+--------------------------+-----------+----------+---------
 id      | uuid                     |           | not null |
 name    | character varying(100)   |           | not null |
 email   | character varying(200)   |           | not null |
Indexes:
    "customers_pkey" PRIMARY KEY, btree (id)

crmdb=# \\d orders
                       Table "public.orders"
    Column    |           Type           | Collation | Nullable | Default
-------------+--------------------------+-----------+----------+---------
 id          | uuid                     |           | not null |
 customer_id | uuid                     |           | not null |
 total_amount| numeric(12,2)            |           | not null |
 status      | character varying(16)    |           | not null |
 created_at  | timestamp with time zone |           | not null | now()
Foreign-key constraints:
    "orders_customer_id_fkey" FOREIGN KEY (customer_id) REFERENCES customers(id)
Indexes:
    "orders_pkey" PRIMARY KEY, btree (id)
-- KHONG co index tren orders(customer_id) --`,
      },
    ],
    questions: [
      'Vì sao xoá 1 dòng trong {{customers}} lại phải Seq Scan toàn bảng {{orders}} 30 triệu dòng? Chỉ ra bằng node nào trong plan.',
      'Vì sao các câu INSERT/UPDATE trên {{orders}} cũng chậm khi DELETE khách hàng đang chạy? Giải thích bằng chuẩn pg_locks.',
      'Bạn sửa thế nào để xoá khách hàng dưới 100 ms và không chặn ghi đơn hàng? Giải thích tại sao CREATE INDEX CONCURRENTLY là bước đầu tiên.',
    ],
    hints: [
      'Node SubPlan 1 -> Seq Scan on orders (actual time=0.012..44985.567 rows=12) là PostgreSQL kiểm tra ràng khoá ngoại: quét toàn bảng orders tìm dòng nào có customer_id = cust-98765.',
      'DELETE giữ RowShareLock trên orders trong toàn thời gian kiểm tra FK (trigger RI chạy SELECT ... FOR SHARE); RowShareLock TU THONG với RowExclusiveLock (INSERT/UPDATE). Nhưng do Seq Scan 30 triệu dòng mất 45 giây, RowShareLock được giữ lâu → các INSERT/UPDATE vẫn phải chờ do tranh chấp I/O và lock queue.',
      'Thêm chỉ mục CONCURRENTLY trên orders(customer_id): PostgreSQL dùng index để kiểm tra FK, Index Scan chỉ mất vài micro giây, RowShareLock chỉ giữ trong thời gian cực ngắn → không chặn ghi đơn hàng. CONCURRENTLY không khoá bảng.',
    ],
    answer: `**Tóm tắt:** Câu {{DELETE FROM customers WHERE id = ?}} phải kiểm tra ràng khoá ngoại {{orders_customer_id_fkey}}: xem có đơn hàng nào tham chiếu khách hàng này không. Vì cột {{orders.customer_id}} **không có chỉ mục**, PostgreSQL phải **Seq Scan toàn bảng orders** (30 triệu dòng) để tìm dòng có {{customer_id = 'cust-98765'}}. DELETE trigger RI chạy {{SELECT ... FOR SHARE}} trên orders, giữ **RowShareLock** suốt 45 giây kiểm tra FK. RowShareLock TƯ THÔNG với RowExclusiveLock (INSERT/UPDATE), nhưng do Seq Scan lâu, lock queue và I/O contention vẫn gây chờ. Sửa: tạo {{CREATE INDEX CONCURRENTLY idx_orders_customer ON orders(customer_id)}} -> PostgreSQL dùng index kiểm tra FK, xóa dưới 100 ms, RowShareLock chỉ giữ micro giây, không chặn ghi đơn hàng.

### Kiến thức nền: ràng khoá ngoại và chi phí kiểm tra
Khi bạn xoá (hoặc cập nhật khoá) một dòng ở bảng cha, PostgreSQL phải bảo đảm **không còn dòng nào ở bảng con tham chiếu tới nó** (ràng {{ON DELETE RESTRICT}} mặc định). Để kiểm tra, nó cần tìm trong bảng con mọi dòng có {{customer_id}} = giá trị vừa xoá.

Nếu cột khoá ngoại ở bảng con **có index**, việc tìm kiếm là {{Index Scan}} (vài micro giây). Nếu **không có index**, PostgreSQL buộc phải **Seq Scan toàn bảng con** — với 30 triệu dòng là 45 giây. Đây là lý do "xoá 1 dòng cha" lại thành "quét 30 triệu dòng con".

### Nguyên nhân gốc, từng bước
1. Cột {{orders.customer_id}} là khoá ngoại tham chiếu {{customers.id}}. Khi xoá một dòng trong {{customers}}, PostgreSQL phải xác minh không còn dòng nào trong {{orders}} tham chiếu đến khách hàng đó.
2. Vì không có chỉ mục trên {{orders.customer_id}}, PostgreSQL không thể tra nhanh → phải **Seq Scan toàn bảng orders** (30 triệu dòng) cho mỗi xoá khách hàng. Node SubPlan 1 trong plan xác nhận: Seq Scan, actual time 44.985 giây, rows removed 29.999.988.
3. Trigger RI (Referential Integrity) chạy {{SELECT 1 FROM orders WHERE customer_id = $1 FOR SHARE}} để kiểm tra FK. Câu này lấy **RowShareLock** trên bảng orders. RowShareLock TƯ THÔNG với RowExclusiveLock (INSERT/UPDATE), KHONG phai AccessShareLock.
3. Tuy nhiên, do Seq Scan 30 triệu dòng mất 45 giây, RowShareLock được giữ trong suốt thời gian đó. Dù RowShareLock TƯ THÔNG với RowExclusiveLock, việc giữ lock lâu + I/O contention + lock queue khiến các INSERT/UPDATE vẫn bị chờ (wait_event = relation).
4. Kết quả: xoá 1 dòng khách hàng làm chậm toàn bộ ghi đơn hàng, pg_stat_activity đầy các viễn cảnh chờ lock, gateway timeout.

### Dẫn chứng
- Artifact 1: node **SubPlan 1 -> Seq Scan on orders (actual time=0.012..44985.567 rows=12 loops=1)** — quét 30 triệu dòng, tìm 12 đơn hàng của khách hàng, bỏ qua 29.999.988; **Execution Time: 44987.401 ms**.
- Artifact 1: DELETE trên customers dùng Index Scan (0,045 ms) — nhanh, chậm thực sự là bước kiểm tra FK trên orders.
- Artifact 2: pid 31105 (DELETE) giữ **RowShareLock** trên orders (granted = t); pid 31106/31107/31108 (INSERT/UPDATE orders) cần RowExclusiveLock (granted = f) → đang chờ. RowShareLock TƯ THÔNG với RowExclusiveLock, nhưng lock queue + I/O contention do Seq Scan lâu vẫn gây chờ.
- Artifact 3: ràng hoà {{orders_customer_id_fkey}} tồn tại, nhưng **không có chỉ mục** trên {{orders.customer_id}} (chỉ có orders_pkey trên id).

### Cách sửa ngắn hạn (hôm nay)
- {{CREATE INDEX CONCURRENTLY idx_orders_customer ON orders(customer_id);}} — tạo chỉ mục không khoá bảng, có thể chạy trong giờ cao điểm. Sau khi tạo, PostgreSQL dùng index để kiểm tra FK, xoá khách hàng xuống dưới 100 ms, RowShareLock chỉ giữ micro giây, không chặn ghi đơn hàng.
- Nếu cần xoá ngay và chỉ mục chưa xong: xoá khách hàng ngoài giờ cao điểm, hoặc xoá đơn hàng của khách hàng trước rồi mới xoá khách hàng (2 câu DELETE riêng, trong một transaction).
- Huỷ DELETE đang treo: {{SELECT pg_terminate_backend(31105);}} để giải phóng RowShareLock, các INSERT/UPDATE orders hồi phục ngay.

### Cách sửa dài hạn
- **Luôn tạo chỉ mục cho cột khoá ngoại:** mọi cột FK tham chiếu bảng cha lớn nên có chỉ mục, để xoá/cập nhật cha không phải seq scan con. Quy tắc này áp dụng cho tất cả CSDL quan hệ.
- Nếu xoá khách hàng thường xuyên: cân nhắc xoá đơn hàng của khách hàng trong batch nhỏ (ví dụ 1.000 đơn/lần) rồi xoá khách hàng, giữ transaction ngắn.
- Xem xét {{ON DELETE CASCADE}} nếu nghiệp vụ cho phép xoá cùng lúc đơn hàng của khách hàng — nhưng cần cẩn trọng vì xoá hàng loạt 30 triệu dòng trong một transaction sẽ bloat WAL và giữ lock dài.
- Theo dõi {{pg_stat_user_indexes}}: nếu {{idx_scan = 0}} trên cột FK, chỉ mục có thể không cần — nhưng với xoá cha, chỉ mục FK là bắt buộc cho hiệu năng.

### Phòng ngừa và monitoring
- Quy tắc review: mọi khoá ngoại mới phải kèm chỉ mục trên cột con, trừ khi chứng minh không cần (ví dụ cha rất nhỏ, không xoá cha).
- Cảnh báo {{pg_stat_activity}} có viễn cảnh chờ lock (> 500 ms) trên bảng Orders; alert khi {{wait_event_type = 'Lock'}}.
- Test migration trên dữ liệu production-like: xoá khách hàng có nhiều đơn hàng nhất, đo thời gian trước và sau khi thêm chỉ mục FK.

### Trả lời mẫu khi phỏng vấn
"Xoá một khách hàng trong bảng customers chạy 45 giây vì PostgreSQL phải kiểm tra ràng khoá ngoại trên bảng orders 30 triệu dòng, nhưng cột customer_id trong orders không có chỉ mục nên phải Seq Scan toàn bảng. Trigger RI chạy SELECT FOR SHARE, giữ RowShareLock trong 45 giây. Dù RowShareLock TƯ THÔNG với RowExclusiveLock, việc giữ lock lâu + I/O contention vẫn gây chờ. Sửa: tạo CREATE INDEX CONCURRENTLY trên orders(customer_id) → PostgreSQL dùng index kiểm tra FK, xoá dưới 100 ms, RowShareLock chỉ giữ micro giây, không chặn ghi đơn hàng. Luôn tạo chỉ mục cho cột khoá ngoại tham chiếu bảng lớn."

> Senior tip: Khoá ngoại không tự động đi kèm chỉ mục ở phía bảng con. Nhiều dev nghĩ FK đã có index — sai. Vì sao xoá/cập nhật dòng trong bảng cha lớn có thể kết thúc bằng Seq Scan toàn bảng con, làm treo hệ thống. Quy tắc vàng: **mọi FK tham chiếu bảng lớn phải có index ở bảng con**, và xoá cha nên kiểm tra EXPLAIN trước khi deploy. Lưu ý: FK check dùng {{SELECT ... FOR SHARE}} lấy **RowShareLock** (khong phai AccessShareLock), RowShareLock TƯ THÔNG với RowExclusiveLock — vấn đề chỉ xuất hiện khi Seq Scan lâu giữ lock lâu.`,
    rubric: [
      'Chỉ đúng nguyên nhân: xoá cha phải kiểm tra FK, không có chỉ mục trên cột con → Seq Scan toàn bảng con (30 triệu dòng), node SubPlan 1 là bằng chứng',
      'Dẫn chứng đúng: artifact 1 Seq Scan orders 44.985 giây rows removed 29.999.988; artifact 2 DELETE giữ RowShareLock orders, INSERT/UPDATE orders cần RowExclusiveLock bị chờ do lock queue + I/O contention từ Seq Scan lâu; artifact 3 không có index trên orders.customer_id',
      'Đề xuất sửa đúng: CREATE INDEX CONCURRENTLY idx_orders_customer ON orders(customer_id), xoá khoảng dưới 100 ms, không chặn ghi đơn hàng; huỷ DELETE đang treo nếu cần',
      'Có giải thích đúng: FK check dùng SELECT FOR SHARE lấy RowShareLock (TU THONG với RowExclusiveLock), vấn đề chỉ do Seq Scan lâu giữ lock lâu + I/O contention, không phải lock conflict trực tiếp',
      'Có monitoring/phòng ngừa: quy tắc luôn có index cho FK, cảnh báo chờ lock, test xoá cha trên dữ liệu production-like',
    ],
    tags: ['postgresql', 'foreign-key', 'index', 'delete', 'lock', 'access-share-lock'],
  },
  {
    id: 'lab-sql-048',
    category: 'sql',
    title: 'Báo cáo trên read replica hiển thị dữ liệu cũ do replication lag',
    level: 'senior',
    scenario: `**Bối cảnh.** Hệ thống {{order-service}} (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 15.6 trên RDS) chạy một instance ghi (primary) và một read replica riêng cho dashboard báo cáo doanh thu. Ứng dụng ghi đơn hàng vào primary, dashboard đọc từ replica. Mặc định {{synchronous_commit = off}}: commit xong trên primary là trả kết quả cho ứng dụng, replica nộp nhận WAL và áp dụng dữ liệu khác một khoảng thời gian. Có replication slot {{order_replica_slot}} để giữ WAL cho replica.

**Triệu chứng (14/03/2026, 14:10–14:20).** Nhân viên bán hàng cập nhật đơn {{ORD-2026-03-14-88421}} từ {{PENDING}} sang {{SHIPPED}} trên primary, rồi refresh dashboard báo cáo. Dashboard vẫn hiển thị {{PENDING}} trong 35 giây mới chuyển sang {{SHIPPED}}. Khách hàng phàn nàn "đơn đã giao nhưng hệ thống vẫn hiện đang giao". CPU primary 30%, replica 20% — không phải quá tải, là vấn đề độ trễ sao chép (replication lag).

**Việc bạn có.** Ba artifact: pg_stat_replication trên primary, pg_stat_wal_receiver trên replica, và log ứng dụng ghi status đơn. Hãy chỉ ra nguyên nhân gốc, dẫn chứng bằng số liệu artifact, và đề xuất cách sửa để đọc luôn dữ liệu mới ngay sau khi ghi.`,
    artifacts: [
      {
        name: 'pg-stat-replication-primary.txt',
        lang: 'text',
        content: `-- 2026-03-14 14:15:02 +07, primary order-primary (PostgreSQL 15.6)
orderdb=# SELECT pid, usename, application_name, client_addr, state, sync_state,
               sent_lsn, write_lsn, flush_lsn, replay_lsn,
               write_lag, flush_lag, replay_lag
FROM pg_stat_replication;
  pid  | usename  | application_name |  client_addr  | state   | sync_state |  sent_lsn  |  write_lsn  |  flush_lsn  |  replay_lsn  | write_lag | flush_lag | replay_lag
-------+----------+------------------+---------------+---------+------------+------------+-------------+-------------+--------------+-----------+-----------+------------
  22110 | repuser  | order_replica    | 10.0.5.22     | streaming | async      | 0/1D9F00   | 0/1D8E00    | 0/1D8C00    | 0/1D8A00     |           |           | 00:00:35
-- sync_state = async (synchronous_commit = off), replay_lag = 35 giay: replica da nhan WAL den 0/1D8A00 nhung chua ap duoc, con primary da tien den 0/1D9F00.`,
      },
      {
        name: 'pg-stat-wal-receiver-replica.txt',
        lang: 'text',
        content: `-- 2026-03-14 14:15:02 +07, replica order-replica (PostgreSQL 15.6)
orderdb=# SELECT status, receiver_status, received_lsn, flushed_lsn,
               last_msg_send_time, last_msg_receipt_time, latest_end_lsn,
               latest_end_time, slot_name, sender_host, sender_port
FROM pg_stat_wal_receiver;
          status           |   receiver_status   |  received_lsn  |  flushed_lsn  |        last_msg_send_time        |     last_msg_receipt_time      |  latest_end_lsn  |         latest_end_time          |  slot_name   | sender_host | sender_port
---------------------------+---------------------+----------------+---------------+----------------------------------+--------------------------------+------------------+----------------------------------+--------------+-------------+-------------
 streaming                 | receive             | 0/1D8A00       | 0/1D8A00      | 2026-03-14 14:14:27.123+07       | 2026-03-14 14:14:27.125+07     | 0/1D9F00       | 2026-03-14 14:14:27.000+07       | order_replica_slot | 10.0.5.10   | 5432
-- received_lsn = flushed_lsn = 0/1D8A00, latest_end_lsn = 0/1D9F00: WAL da duoc gui den nhung chua ap dung het, chenh lech 35 giay so voi thoi gian primary ghi.`,
      },
      {
        name: 'app-order-status-log.txt',
        lang: 'text',
        content: `2026-03-14T14:14:27.001Z INFO  [http-nio-8080-exec-11] c.o.o.OrderService - updateOrderStatus(orderId=ORD-2026-03-14-88421, status=SHIPPED) OK in 45ms (ghi primary)
2026-03-14T14:14:28.102Z INFO  [http-nio-8080-exec-22] c.o.r.ReportController - GET /api/v1/reports/revenue?orderId=ORD-2026-03-14-88421 -> 200 status=PENDING (doc replica, 1 giay sau ghi)
2026-03-14T14:15:02.511Z INFO  [http-nio-8080-exec-33] c.o.r.ReportController - GET /api/v1/reports/revenue?orderId=ORD-2026-03-14-88421 -> 200 status=SHIPPED (doc replica, 35 giay sau ghi)
-- pattern: doc ngay sau ghi lay du lieu cu, phai dam doi 35 giay moi moi.`,
      },
    ],
    questions: [
      'Vì sao dashboard trên replica hiển thị status cũ 35 giây sau khi primary đã commit? Chỉ ra bằng dòng nào trong artifact.',
      'sync_state = async có ý nghĩa gì, và tại sao synchronous_commit = off là gốc rễ của vấn đề đọc-dữ-liệu-cứ?',
      'Bạn sửa thế nào để đọc luôn dữ liệu mới ngay sau khi ghi (read-after-write consistency)? Nêu cả cách ngắn hạn và dài hạn, kèm trade-off.',
    ],
    hints: [
      'replay_lag = 00:00:35 trong pg_stat_replication và received_lsn < latest_end_lsn trong pg_stat_wal_reducer cho thấy WAL chưa được áp dụng hết trên replica.',
      'Với synchronous_commit = off, primary trả kết quả ngay khi ghi WAL local xong, không chờ replica nhận hoặc áp dụng -> gap thời gian giữa ghi và đọc.',
      'Sửa ngắn hạn: ghi xong trên primary thì đọc lại từ primary (sticky session / read-after-write routing) trong vài giây, hoặc thiết lập synchronous_commit = remote_apply cho giao dịch quan trọng. Dài hạn: giám sát replay_lag, cảnh báo > 5 giây, điều hướng đọc dựa trên lag.',
    ],
    answer: `**Tóm tắt:** Dashboard đọc từ replica nhưng replica bị chậm 35 giây so với primary (replay_lag = 35s). Gốc rễ là {{synchronous_commit = off}}: primary commit xong (ghi WAL local) là trả kết quả, không chờ replica nhận hoặc áp dụng WAL, do đó đọc ngay sau ghi vẫn lấy dữ liệu cũ. Sửa: read-after-write routing (đọc primary trong vài giây sau ghi) hoặc {{synchronous_commit = remote_apply}} cho giao dịch quan trọng, kèm giám sát replay_lag cảnh báo > 5 giây.

### Tự vấn: replication lag là gì
PostgreSQL sao chép dữ liệu qua WAL (Write-Ahead Log). Primary ghi WAL, gửi đến replica qua walsender. replica nhận (received_lsn), ghi vào đĩa (flushed_lsn), rồi áp dụng vào bảng dữ liệu (replay_lsn). **Replication lag** là khoảng thời gian giữa lúc primary commit và lúc replica áp dụng xong (replay_lsn kịp latest_end_lsn). Mặc định {{synchronous_commit = off}} (local): primary trả kết quả khi WAL đã ghi xong local, không chờ replica -> luôn có khoảng trống đọc-cũ.

Ví dụ đời thường: như một chi nhánh nhận bản sao báo cáo từ trụ sở qua bưu điện. Trụ sở ký aprob (commit) xong thông báo nhân viên, nhưng bản sao tại chi nhánh đến 35 giây sau. Khách đến chi nhánh trong khoảng đó vẫn thấy báo cáo cũ.

### Nguyên nhân gốc, từng bước
1. Giao dịch cập nhật đơn ORDER-88421 từ PENDING sang SHIPPED trên primary với {{synchronous_commit = off}}.
2. Primary ghi WAL local, commit xong, trả OK cho ứng dụng trong 45 ms.
3. WAL được gửi đến replica (received_lsn tiến lên), nhưng replica chưa áp dụng hết (replay_lsn đứng lại 0/1D8A00).
4. Dashboard đọc replica 1 giây sau -> lấy trạng thái PENDING (dữ liệu chưa được replicate).
5. Sau 35 giây replica áp dụng xong -> đọc lại mới thấy SHIPPED.
6. CPU không cao vì không phải quá tải, chỉ là độ trễ sinh ra từ chế độ sao chép bất đồng bộ.

### Dẫn chứng
- Artifact 1 (pg_stat_replication): {{sync_state = async}}, {{replay_lag = 00:00:35}}, sent_lsn 0/1D9F00 nhưng replay_lsn 0/1D8A00 (chưa áp dụng hết).
- Artifact 2 (pg_stat_wal_receiver): {{received_lsn = flushed_lsn = 0/1D8A00}}, nhưng {{latest_end_lsn = 0/1D9F00}} — WAL đã nhận nhưng chưa áp dụng hết, chênh lệch tương đương 35 giây.
- Artifact 3 (log ứng dụng): đọc 1 giây sau ghi trả PENDING, đọc 35 giây sau mới trả SHIPPED — xác nhận gap 35 giây khớp với replay_lag.

### Cách sửa ngắn hạn (hôm nay)
- **Read-after-write routing:** sau khi ghi đơn trên primary, đọc lại từ primary trong cửa sổ vài giây (ví dụ 30 giây), sau đó mới chuyển về replica. Dùng sticky session theo orderId hoặc thread-local flag {{justWrote}}.
- **{{synchronous_commit = remote_apply}}** cho giao dịch quan trọng (cập nhật đơn hàng): primary chờ replica xác nhận đã áp dụng WAL trước khi trả kết quả. Trade-off: ghi chậm hơn (đợi khứ hồi mạng tới replica), áp dụng chỉ cho các giao dịch cần đọc-ngay-sau-ghi, không phải tất cả.

### Cách sửa dài hạn
- Giám sát {{replay_lag}} từ {{pg_stat_replication}}; cảnh báo khi > 5 giây, critical > 30 giây.
- Điều hướng đọc dựa trên lag: nếu replica lag quá ngưỡng, tự động chuyển đọc về primary (đảm bảo nhất quát, hy sinh tải replica).
- Xem xét {{synchronous_standby_names}} nếu cần đảm bảo tối thiểu một replica đồng bộ trước khi commit (cộng đồng cao nhất, chi phí ghi cao nhất).
- Thiết kế ứng dụng coi dữ liệu trên replica là "cuối cùng nhất quán" (eventually consistent), không đọc ngay sau ghi trừ khi dùng routing trên.

### Trả lời mẫu khi phỏng vấn
"Dashboard đọc từ read replica nhưng replica bị chậm 35 giây so với primary (replay_lag). Gốc là synchronous_commit = off: primary commit xong là trả kết quả, không chờ replica áp dụng WAL, nên đọc ngay sau ghi vẫn lấy dữ liệu cũ. Dẫn chứng: pg_stat_replication cho sync_state=async, replay_lag=35s; pg_stat_wal_receiver cho received_lsn < latest_end_lsn; log ứng dụng đọc 1 giây sau ghi trả PENDING, 35 giây sau mới SHIPPED. Sửa: read-after-write routing (đọc primary sau khi ghi) hoặc synchronous_commit=remote_apply cho giao dịch quan trọng, kèm giám sát replay_lag và cảnh báo. Trade-off là ghi chậm hơn do đợi replica."
`,
    rubric: [
      'Chỉ đúng nguyên nhân: replication lag (replay_lag = 35s) do synchronous_commit = off, primary không chờ replica áp dụng WAL',
      'Dẫn chứng đúng: artifact 1 sync_state=async + replay_lag 35s, artifact 2 received_lsn < latest_end_lsn, artifact 3 đọc-sau-ghi lấy dữ liệu cũ',
      'Đề xuất sửa đúng: read-after-write routing hoặc synchronous_commit=remote_apply, giải thích trade-off ghi chậm hơn, có giám sát replay_lag',
      'Có phân biệt replica là eventually consistent, không đọc ngay sau ghi trừ khi routing',
      'Có monitoring/cảnh báo replay_lag > 5 giây, điều hướng đọc theo lag',
    ],
    tags: ['postgresql', 'replication', 'read-replica', 'replication-lag', 'synchronous-commit', 'read-after-write'],
  },
  {
    id: 'lab-sql-049',
    category: 'sql',
    title: 'Chậm ghi do quá nhiều chỉ mục chưa dùng (index bloat/unused index)',
    level: 'senior',
    scenario: `**Bối cảnh.** Hệ thống {{event-service}} (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 15.6 trên RDS, 8 vCPU / 64 GB RAM) ghi sự kiện người dùng vào bảng {{user_events}}. Bảng sau 18 tháng có **120.000.000 dòng** (~28 GB heap). Có 14 chỉ mục trên bảng, bao gồm nhiều chỉ mục được tạo cho các báo cáo ad-hoc đã không dùng nữa. Endpoint {{POST /api/v1/events}} ghi ~5.000 sự kiện/giây. p95 của INSERT nhảy từ 8 ms lên **220 ms**, CPU RDS từ 25% lên 78%, WAL tăng nhanh. DBA nghi ngờ "đĩa chậm" nhưng iostat bình thường.

**Triệu chứng (20/03/2026, 09:00–11:00).** INSERT chậm đều đều, không có spike. VACUUM chạy liên tục. pg_stat_user_indexes chỉ ra 6 chỉ mục có {{idx_scan = 0}} (không bao giờ được dùng), nhưng vẫn được bảo trì trên mỗi INSERT/UPDATE/DELETE. Hay tìm nguyên nhân gốc và cách giảm tải ghi mà không ảnh hưởng truy vấn đọc đang dùng.

**Việc bạn có.** Ba artifact: pg_stat_user_indexes, pg_stat_user_tables, và EXPLAIN ANALYZE của một truy vấn đọc quan trọng. Hãy chỉ ra chỉ mục nào không cần và cách dọn dẹp an toàn.`,
    artifacts: [
      {
        name: 'pg-stat-user-indexes.txt',
        lang: 'text',
        content: `-- 2026-03-20 09:10:00 +07, RDS event-primary (PostgreSQL 15.6)
eventdb=# SELECT relname, indexrelname, idx_scan, idx_tup_read, idx_tup_fetch, pg_size_pretty(pg_relation_size(indexrelid)) AS size
FROM pg_stat_user_indexes WHERE relname = 'user_events' ORDER BY idx_scan;
   relname   |     indexrelname     | idx_scan | idx_tup_read | idx_tup_fetch |   size
-------------+----------------------+----------+--------------+---------------+----------
 user_events | user_events_pkey     | 45200000 |   45200000   |    45200000   | 2800 MB
 user_events | idx_user_events_user | 32100000 |   32100000   |    32100000   | 3100 MB
 user_events | idx_user_events_ts   |  8500000 |    8500000   |     8500000   | 2900 MB
 user_events | idx_user_events_type |   120000 |     120000   |     120000    | 2200 MB
 user_events | idx_user_events_city |        0 |            0 |             0 | 2500 MB
 user_events | idx_user_events_dev  |        0 |            0 |             0 | 2100 MB
 user_events | idx_user_events_camp |        0 |            0 |             0 | 1900 MB
 user_events | idx_user_events_platform | 0  |            0 |             0 | 2300 MB
 user_events | idx_user_events_lang |        0 |            0 |             0 | 1800 MB
 user_events | idx_user_events_ver  |        0 |            0 |             0 | 1700 MB
-- 6 chi muc co idx_scan = 0 (city, dev, camp, platform, lang, ver), tong khoang 12.3 GB, khong bao giờ duoc su dung nhung duoc bao tri tren moi ghi.`,
      },
      {
        name: 'pg-stat-user-tables.txt',
        lang: 'text',
        content: `-- 2026-03-20 09:12:00 +07
eventdb=# SELECT relname, n_tup_ins, n_tup_upd, n_tup_del, n_dead_tup, last_vacuum, last_autovacuum
FROM pg_stat_user_tables WHERE relname = 'user_events';
   relname    |  n_tup_ins  |  n_tup_upd  | n_tup_del | n_dead_tup |       last_vacuum       |    last_autovacuum
-------------+-------------+-------------+-----------+------------+-------------------------+----------------------
 user_events | 72000000000 |      450000 |      3000 |    2400000 | 2026-03-20 08:55:00+07 | 2026-03-20 08:58:00+07
-- 72 nghìn tr억 tuple da duoc insert, n_dead_tup 2,4 trieu, autovacuum chay lien tuc de xu ly dead tuple tu cac cap nhat xoa. Mỗi INSERT phai cap nhat 14 chi muc.`,
      },
      {
        name: 'explain-read-query.txt',
        lang: 'text',
        content: `-- 2026-03-20 09:15:00 +07, truy vấn đọc báo cáo sự kiện theo user
eventdb=# EXPLAIN (ANALYZE, BUFFERS)
SELECT count(*) FROM user_events WHERE user_id = 'u-98765' AND event_ts >= '2026-03-01';
                                                              QUERY PLAN
-----------------------------------------------------------------------------------------------------------------------------
 Aggregate  (cost=458.72..458.73 rows=1 width=8) (actual time=3.456..3.457 rows=1 loops=1)
   ->  Index Scan using idx_user_events_user on user_events  (cost=0.43..458.72 rows=15 width=8) (actual time=0.121..3.452 rows=15 loops=1)
         Index Cond: ((user_id = 'u-98765'::uuid) AND (event_ts >= '2026-03-01'::date))
         Buffers: shared hit=12 read=0
-- Truy vấn đọc quan trọng chỉ dùng 2 chi muc: user_events_pkey và idx_user_events_user (hoặc composite), các chi muc idx_scan=0 không tham gia.`,
      },
    ],
    questions: [
      'Vì sao INSERT chậm (220 ms) dù iostat bình thường và không có spike? Liên hệ với số lượng chỉ mục.',
      'Chỉ mục nào nên bỏ (idx_scan = 0) và chỉ mục nào cần giữ? Giải thích bằng artifact.',
      'Bạn dọn dẹp thế nào an toàn mà không làm gián đoạn dịch vụ? Giải thích CONCURRENTLY và kiểm tra sau khi xóa.',
    ],
    hints: [
      'Mỗi INSERT/UPDATE/DELETE phải bảo trì tất cả 14 chỉ mục (ghi thêm vào mỗi cây B-tree), nên 6 chỉ mục chưa dùng vẫn tốn I/O và WAL mà không mang lại lợi ích đọc.',
      'idx_scan = 0 trong pg_stat_user_indexes nghĩa là chỉ mục chưa bao giờ được sử dụng — dấu hiệu rõ ràng cần xem xét xóa.',
      'Dùng DROP INDEX CONCURRENTLY để không khoá bảng, sau đó theo dõi idx_scan của các chỉ mục còn lại trong 1-2 tuần trước khi quyết định xóa vĩnh viễn.',
    ],
    answer: `**Tóm tắt:** Bảng {{user_events}} có 14 chỉ mục, trong đó 6 chỉ mục {{idx_scan = 0}} (không bao giờ dùng) tổng cộng khoảng 12.3 GB. Mỗi INSERT phải bảo trì cả 14 cây B-tree, khiến ghi chậm từ 8 ms lên 220 ms, CPU 78%, WAL tăng nhanh. Sửa: xóa các chỉ mục chưa dùng bằng {{DROP INDEX CONCURRENTLY}} (không khoá bảng), giữ chỉ mục phục vụ truy vấn đọc thực tế (pkey, idx_user_events_user...), sau đó theo dõi idx_scan trong 1-2 tuần.

### Tự vấn: chi phí của chỉ mục
Chỉ mục làm đọc nhanh nhưng làm ghi chậm. Mỗi lần INSERT/UPDATE/DELETE, PostgreSQL phải cập nhật mọi chỉ mục liên quan đến cột bị thay đổi: thêm/xóa mục trong mỗi cây B-tree, ghi WAL cho mỗi chỉ mục. Có 14 chỉ mục nghĩa là 1 lần ghi dữ liệu kèm 14 lần ghi chỉ mục. Các chỉ mục chưa dùng (idx_scan = 0) chỉ gây tổn hao ghi mà không mang lại lợi ích đọc. Ngoài ra, chỉ mục chưa dùng làm VACUUM làm việc nhiều hơn (phải quét chỉ mục để dọn entry tử) và Tối ưu hóa bỏ qua.

Ví dụ đời thường: như một quyển sách có 14 mục lục khác nhau (theo tác giả, theo chủ đề, theo năm, theo màu bìa...). Mỗi lần thêm sách mới vào kho, bạn phải cập nhật tất cả 14 mục lục. Nếu 6 mục lục không ai tra cứu, bạn vẫn phải cập nhật chúng mỗi lần thêm sách — công nhân bị làm nặng để không có ích lợi.

### Nguyên nhân gốc, từng bước
1. Bảng user_events 120 triệu dòng, 14 chỉ mục (một số từ báo cáo ad-hoc đã ngừng dùng).
2. Mỗi INSERT ~5.000 sự kiện/giây phải cập nhật 14 cây B-tree -> I/O và WAL lên cao.
3. 6 chỉ mục có idx_scan = 0 không bao giờ phục vụ truy vấn, nhưng vẫn được bảo trì trên mỗi ghi -> lãng phí ~12.3 GB chỉ mục.
4. CPU 78% là chi phí bảo trì chỉ mục, không phải I/O đĩa (iostat bình thường). Autovacuum chạy liên tục do dead tuple từ cập nhật/xóa.
5. p95 INSERT nhảy từ 8 ms lên 220 ms do mỗi ghi phải xử lý thêm 14 chỉ mục.

### Dẫn chứng
- Artifact 1 (pg_stat_user_indexes): 6 chỉ mục có {{idx_scan = 0}} (city, dev, camp, platform, lang, ver), tổng kích thước ~12.3 GB, chưa bao giờ được dùng. Các chỉ mục còn lại có idx_scan cao.
- Artifact 2 (pg_stat_user_tables): n_tup_ins 72 tỷ, n_dead_tup 2,4 triệu, autovacuum chạy liên tục — mức độ ghi lớn, chỉ mục được bảo trì liên tục.
- Artifact 3 (EXPLAIN): truy vấn đọc quan trọng chỉ dùng {{idx_user_events_user}} (Index Scan, 3.4 ms), các chỉ mục idx_scan=0 không tham gia.

### Cách sửa ngắn hạn (hôm nay)
- Xóa 6 chỉ mục chưa dùng bằng {{DROP INDEX CONCURRENTLY}}: idx_user_events_city, idx_user_events_dev, idx_user_events_camp, idx_user_events_platform, idx_user_events_lang, idx_user_events_ver. CONCURRENTLY không khoá bảng, có thể chạy trong giờ cao điểm (mãi lâu hơn nhưng an toàn).
- Sau khi xóa, theo dõi p95 INSERT và CPU trong 24-48 giờ. Mong đợi giảm đáng kể.
- Nếu không chắc chắn, có thể {{REINDEX CONCURRENTLY}} hoặc đánh dấu chỉ mục INVALID trước khi xóa hoàn toàn (không khuyên dùng cho production, dùng DROP CONCURRENTLY trực tiếp).

### Cách sửa dài hạn
- Quy tắc review: chỉ tạo chỉ mục khi có truy vấn thực tế cần, kèm EXPLAIN để chứng minh chỉ mục được dùng.
- Theo định kỳ (ví dụ quý) pg_stat_user_indexes: tìm chỉ mục {{idx_scan = 0}} trong 2-4 tuần và xem xét xóa.
- Cân nhắc chỉ mục composite thay vì nhiều chỉ mục đơn lẻ nếu truy vấn thường lọc theo cùng bộ cột.
- Giám sát pg_stat_user_tables (n_tup_ins/upd/del) và WAL generation rate để phát hiện sớm chi phí ghi do chỉ mục.
- Nếu cần chỉ mục cho báo cáo ad-hoc, cân nhắc bảng tóm tắt (summary table) hoặc cơ sở dữ liệu phân tích riêng, không thêm chỉ mục trực tiếp vào bảng ghi dữ liệu.

### Trả lời mẫu khi phỏng vấn
"Bảng user_events 120 triệu dòng có 14 chỉ mục, trong đó 6 chỉ mục chưa bao giờ được dùng (idx_scan=0) tính khoảng 12,3 GB. Mỗi INSERT phải bảo trì cả 14 cây B-tree nên ghi chậm từ 8 ms lên 220 ms, CPU 78%, WAL tăng nhanh. Dẫn chứng: pg_stat_user_indexes cho 6 chỉ mục idx_scan=0, truy vấn đọc quan trọng chỉ dùng idx_user_events_user. Sửa: DROP INDEX CONCURRENTLY các chỉ mục không dùng (không khoá bảng), giữ chỉ mục phục vụ đọc thực tế, theo dõi p95 INSERT sau xóa. Dài hạn: quy tắc review chỉ tạo chỉ mục khi có truy vấn cần, định kỳ dọn chỉ mục idx_scan=0, cân nhắc bảng tóm tắt cho báo cáo ad-hoc."
`,
    rubric: [
      'Chỉ đúng nguyên nhân: quá nhiều chỉ mục (14) làm mỗi INSERT phải bảo trì 14 cây B-tree, 6 chỉ mục idx_scan=0 lãng phí ~12.3 GB',
      'Dẫn chứng đúng: artifact 1 6 chỉ mục idx_scan=0, artifact 2 n_tup_ins lớn + autovacuum liên tục, artifact 3 truy vấn đọc chỉ dùng một số chỉ mục',
      'Đề xuất sửa đúng: DROP INDEX CONCURRENTLY các chỉ mục chưa dùng (không khoá bảng), giữ chỉ mục phục vụ đọc, theo dõi p95 INSERT sau xóa',
      'Có giải thích chi phí chỉ mục đối với ghi (I/O, WAL, VACUUM) và trade-off đọc-nhanh-ghi-chậm',
      'Có monitoring/dài hạn: định kỳ kiểm tra idx_scan=0, quy tắc review, bảng tóm tắt cho báo cáo ad-hoc',
    ],
    tags: ['postgresql', 'index', 'unused-index', 'insert-performance', 'wal', 'drop-index-concurrently'],
  },
  {
    id: 'lab-sql-050',
    category: 'sql',
    title: 'ALTER TABLE ADD CONSTRAINT CHECK VALIDATE khóa bảng 12 phút: full table scan với AccessExclusiveLock',
    level: 'senior',
    scenario: `**Bối cảnh.** Hệ thống **PayGate** (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 15.6 trên RDS, 8 vCPU / 64 GB RAM) vận hành bảng {{transactions}} lưu lịch sử thanh toán: **42.300.000 dòng** (~14 GB heap + 3,2 GB index). Giờ cao điểm 11:00–13:00 có 3.500 req/s (80% đọc, 20% ghi). Đội data cần thêm ràng buộc: số tiền giao dịch phải dương và không vượt 500 triệu VND.
    
    **Triệu chứng (14/03/2026, 11:35).** DBA chạy migration:
    ~~~sql
    ALTER TABLE transactions ADD CONSTRAINT chk_amount_positive
      CHECK (amount > 0 AND amount <= 500000000);
    ~~~
    Lệnh chạy **12 phút 18 giây**. Trong lúc đó, toàn bộ API thanh toán trả 504. RDS CPU 100% một core, active connection nhảy từ 45 lên 480. pg_stat_activity đầy các SELECT/INSERT đang chờ lock.
    
    **Điều đã thử, không ăn.** Tăng max_connections, restart PgBouncer — không giảm. DBA nghĩ "CHECK constraint nhẹ, chỉ thêm metadata" — thực tế PostgreSQL phải quét toàn bảng để VALIDATE.
    
    **Việc bạn có.** Ba artifact: log server lúc 11:35–11:47, snapshot pg_locks lúc 11:35:30, và EXPLAIN ANALYZE của câu SELECT mẫu. Hãy chỉ ra vì sao CHECK constraint VALIDATE khóa bảng lâu, và đề xuất cách thêm ràng buộc an toàn trên bảng lớn.`,
    artifacts: [
      {
        name: 'postgres-check-validate.log',
        lang: 'text',
        content: `# log server PostgreSQL 15.6 (RDS paygate-primary), timezone Asia/Ho_Chi_Minh
# log_lock_waits = on, deadlock_timeout = 1s
2026-03-14 11:35:00.012 +07 [31245] LOG:  duration: 0.041 ms  execute S_1: BEGIN
2026-03-14 11:35:00.015 +07 [31245] LOG:  duration: 0.038 ms  execute <unnamed>: ALTER TABLE transactions ADD CONSTRAINT chk_amount_positive CHECK (amount > 0 AND amount <= 500000000)
2026-03-14 11:35:00.016 +07 [31245] LOG:  duration: 0.011 ms  execute <unnamed>: (chờ AccessExclusiveLock)
2026-03-14 11:35:00.089 +07 [31246] LOG:  duration: 0.022 ms  execute S_1: BEGIN
2026-03-14 11:35:00.091 +07 [31246] LOG:  duration: 0.031 ms  execute <unnamed>: SELECT id, amount, status FROM transactions WHERE user_id = $1 ORDER BY created_at DESC LIMIT 20
2026-03-14 11:35:00.092 +07 [31246] LOG:  duration: 0.009 ms  execute <unnamed>: (chờ lock)
# ... (hàng trăm phiên xếp hàng chờ AccessExclusiveLock)
2026-03-14 11:35:05.123 +07 [31245] LOG:  duration: 5123.456 ms  execute <unnamed>: VALIDATE CONSTRAINT chk_amount_positive  -- bắt đầu quét bảng
2026-03-14 11:47:18.678 +07 [31245] LOG:  duration: 733168.234 ms  execute <unnamed>: VALIDATE CONSTRAINT chk_amount_positive  -- kết thúc sau 12 phút 13 giây
2026-03-14 11:47:18.679 +07 [31245] LOG:  duration: 0.040 ms  execute S_2: COMMIT
2026-03-14 11:47:18.690 +07 [31246] LOG:  duration: 733687.112 ms  execute <unnamed>: SELECT ... (trả về)
# ... (các phiên drain xong trong ~10 giây)`,
      },
      {
        name: 'pg-locks-check.txt',
        lang: 'text',
        content: `-- 2026-03-14 11:35:30 +07, chụp khi migration đang VALIDATE
paygate=# SELECT pid, state, wait_event_type, wait_event, now() - xact_start AS xact_age,
       left(query, 60) AS query
FROM pg_stat_activity
WHERE pid IN (31245, 31246, 31247, 31248);
  pid  | state  | wait_event_type | wait_event   | xact_age  |                              query
-------+--------+-----------------+--------------+-----------+--------------------------------------------------------------
 31245 | active | IO              | DataFileRead | 00:00:30  | VALIDATE CONSTRAINT chk_amount_positive
 31246 | active | Lock            | relation     | 00:00:30  | SELECT id, amount, status FROM transactions WHERE user_id = $1
 31247 | active | Lock            | relation     | 00:00:30  | INSERT INTO transactions (user_id, amount) VALUES ($1, $2)
 31248 | active | Lock            | relation     | 00:00:30  | SELECT count(*) FROM transactions WHERE status = 'SUCCESS'

paygate=# SELECT l.pid, l.locktype, l.relation::regclass AS relation, l.mode, l.granted
FROM pg_locks l
WHERE l.pid IN (31245, 31246, 31247, 31248)
ORDER BY l.pid, l.granted, l.locktype;
  pid  | locktype |   relation   |          mode          | granted
-------+----------+--------------+------------------------+---------
 31245 | relation | transactions | AccessExclusiveLock    | t
 31246 | relation | transactions | AccessShareLock        | f
 31247 | relation | transactions | RowExclusiveLock       | f
 31248 | relation | transactions | AccessShareLock        | f

paygate=# SELECT count(*) AS waiting_sessions FROM pg_locks
WHERE NOT granted AND locktype = 'relation' AND relation = 'transactions'::regclass;
  waiting_sessions
------------------
               312

-- Ghi chú: migration (pid 31245) ĐANG GIỮ AccessExclusiveLock trong 12 phút do VALIDATE.
-- Mọi câu SELECT/INSERT/UPDATE mới phải chờ lock này (queue FIFO) -> toàn bộ bảng "treo".`,
      },
      {
        name: 'explain-select-transactions.txt',
        lang: 'text',
        content: `-- 2026-03-14 11:34:55 +07 (trước migration)
paygate=# EXPLAIN (ANALYZE, BUFFERS)
SELECT id, amount, status FROM transactions WHERE user_id = 'u-12345' ORDER BY created_at DESC LIMIT 20;
                                                           QUERY PLAN
--------------------------------------------------------------------------------------------------------------------------------------
  Limit  (cost=0.57..8.45 rows=20 width=48) (actual time=0.412..0.428 rows=20 loops=1)
    Buffers: shared hit=5
    ->  Index Scan Backward using idx_transactions_user_created on transactions  (cost=0.57..8.45 rows=20 width=48) (actual time=0.411..0.426 rows=20 loops=1)
          Index Cond: (user_id = 'u-12345'::uuid)
          Buffers: shared hit=5
  Planning Time: 0.284 ms
  Execution Time: 0.451 ms`,
      },
    ],
    questions: [
      'Vì sao ALTER TABLE ADD CONSTRAINT CHECK ... không phải metadata-only mà phải quét toàn bảng? Chỉ ra bằng dòng nào trong artifact cho thấy VALIDATE chạy 12 phút.',
      'Vì sao migration giữ AccessExclusiveLock trong 12 phút (không phải chỉ chờ lock)? Giải thích sự khác biệt giữa ADD CONSTRAINT NOT VALID và VALIDATE CONSTRAINT.',
      'Hãy đề xuất quy trình an toàn để thêm CHECK constraint trên bảng 42 triệu dòng: ADD CONSTRAINT NOT VALID + VALIDATE CONSTRAINT (ShareUpdateExclusiveLock), đặt lock_timeout, và chạy ngoài giờ cao điểm.',
    ],
    hints: [
      'PostgreSQL ADD CONSTRAINT CHECK mặc định VALIDATE ngay — phải quét toàn bảng kiểm tra từng dòng, giữ AccessExclusiveLock suốt quá trình. NOT VALID chỉ thêm metadata (lock vài ms).',
      'Snapshot pg_locks cho thấy migration (pid 31245) GIỮ AccessExclusiveLock (granted = t) trong lúc VALIDATE, wait_event = DataFileRead (đang đọc đĩa quét bảng). 312 phiên chờ lock.',
      'Cách an toàn: (1) ALTER TABLE ... ADD CONSTRAINT ... NOT VALID (lock ngắn, metadata-only), (2) ALTER TABLE ... VALIDATE CONSTRAINT ... (cần ShareUpdateExclusiveLock, KHÔNG chặn SELECT/INSERT/UPDATE), (3) chạy VALIDATE ngoài giờ cao điểm với lock_timeout.',
    ],
    answer: `**Tóm tắt:** DBA chạy {{ALTER TABLE transactions ADD CONSTRAINT chk_amount_positive CHECK (...)}} — mặc định PostgreSQL làm VALIDATE ngay, phải **quét toàn bảng 42.3 triệu dòng** kiểm tra điều kiện. Quá trình VALIDATE mất **12 phút 18 giây**, trong đó migration giữ **AccessExclusiveLock** (mạnh nhất, không tương thích với mọi lock khác). Mọi SELECT/INSERT/UPDATE mới vào phải xếp hàng chờ -> 312 phiên bị chặn, API trả 504. CPU 100% một core do sequential scan đĩa. Sửa: dùng {{ADD CONSTRAINT ... NOT VALID}} (chỉ sửa catalog, lock vài ms) rồi {{VALIDATE CONSTRAINT}} riêng (cần {{ShareUpdateExclusiveLock}}, không chặn đọc/ghi) ngoài giờ cao điểm, kèm {{lock_timeout}}.
    
### Kiến thức nền: ADD CONSTRAINT VALIDATE vs NOT VALID
Khi thêm CHECK constraint, PostgreSQL có hai chế độ:
- **Mặc định (VALIDATE)**: sau khi thêm metadata, PostgreSQL **quét toàn bảng** để kiểm tra mọi dòng hiện tại thỏa mãn điều kiện. Quá trình này giữ **AccessExclusiveLock** — không cho phép bất kỳ truy cập nào khác.
- **NOT VALID**: chỉ thêm metadata vào {{pg_constraint}}, **không quét bảng**. Lock chỉ vài mili-giây (AccessExclusiveLock ngắn). Dữ liệu hiện tại có thể vi phạm, nhưng các INSERT/UPDATE mới sẽ bị kiểm tra.
- **VALIDATE CONSTRAINT** (riêng): sau khi đã ADD NOT VALID, chạy lệnh này để kiểm tra dữ liệu cũ. Lệnh này cần **ShareUpdateExclusiveLock** — **tương thích với AccessShareLock (SELECT) và RowExclusiveLock (INSERT/UPDATE)**. Chỉ chặn DDL khác (ALTER TABLE, CREATE INDEX...) và VACUUM FULL.

Ví dụ đời thường: nhà phố muốn lắp camera an ninh (constraint). Cách mặc định: đóng cửa cả phố 12 phút để kiểm tra từng nhà (VALIDATE). Cách an toàn: treo biển "đang lắp camera" vài giây (NOT VALID), sau đó bảo vệ đi kiểm tra từng nhà vào giờ ít người (VALIDATE CONSTRAINT) — người dân vẫn ra vào bình thường.

### Nguyên nhân gốc, từng bước
1. **11:35:00.015** DBA chạy {{ALTER TABLE ... ADD CONSTRAINT CHECK ...}}. PostgreSQL mặc định VALIDATE ngay.
2. Cần **AccessExclusiveLock** để sửa schema. Có một transaction ngắn đang giữ AccessShareLock -> migration chờ vài ms (log 11:35:00.016 "chờ AccessExclusiveLock").
3. **11:35:05.123** Lock được cấp, migration bắt đầu **VALIDATE CONSTRAINT** — quét tuần tự 42.3 triệu dòng, đọc đĩa (wait_event = DataFileRead).
4. Trong **12 phút 13 giây** (11:35:05 đến 11:47:18), migration **GIỮ AccessExclusiveLock**.
5. Mọi câu SELECT/INSERT/UPDATE ứng dụng vào sau đều phải chờ lock này (FIFO queue). Snapshot 11:35:30 cho 312 phiên chờ.
6. **11:47:18** VALIDATE xong, COMMIT, lock được nhả, 312 phiên drain xong ~10 giây.

### Dẫn chứng
- Artifact 1: log **"VALIDATE CONSTRAINT chk_amount_positive" duration: 733168.234 ms** (12 phút 13 giây), wait_event = DataFileRead.
- Artifact 2: migration pid 31245 **AccessExclusiveLock granted = t** (đang giữ), 312 phiên chờ AccessShareLock/RowExclusiveLock granted = f.
- Artifact 2: wait_event_type = Lock, wait_event = relation cho các phiên ứng dụng.
- Artifact 3: câu SELECT bình thường chỉ 0,45 ms khi không bị chặn.

### Cách sửa ngắn hạn (trong ngày)
- **Huỷ migration đang chạy**: {{SELECT pg_terminate_backend(31245);}} — VALIDATE bị huỷ, lock nhả, ứng dụng phục hồi ngay.
- **Chạy lại an toàn**: 
  1. {{ALTER TABLE transactions ADD CONSTRAINT chk_amount_positive CHECK (amount > 0 AND amount <= 500000000) NOT VALID;}} — metadata-only, ~5 ms.
  2. Ngoài giờ cao điểm: {{SET lock_timeout = '30s'; ALTER TABLE transactions VALIDATE CONSTRAINT chk_amount_positive;}} — cần ShareUpdateExclusiveLock, không chặn SELECT/INSERT/UPDATE. Nếu lock_timeout hết, tự bỏ cuộc thay vì treo hệ thống.

### Cách sửa dài hạn (quy trình migration an toàn)
1. **Luôn dùng NOT VALID cho CHECK/FK constraint trên bảng lớn**: ADD CONSTRAINT ... NOT VALID -> VALIDATE CONSTRAINT riêng.
2. **VALIDATE CONSTRAINT cần ShareUpdateExclusiveLock** — tương thích đọc/ghi, chỉ chặn DDL khác. Có thể chạy trong giờ cao điểm nếu cần (với lock_timeout).
3. **Bắt buộc lock_timeout cho mọi migration**: {{SET lock_timeout = '2s';}} trước ALTER TABLE. Migration tự bỏ cuộc nếu không lấy được lock trong 2 giây.
4. **Chạy migration ngoài giờ cao điểm** (02:00–04:00) hoặc maintenance window.
5. **Test trên clone production** (RDS snapshot restore) đo thời gian VALIDATE trước khi apply production.
6. **Quy tắc review**: mọi ADD CONSTRAINT CHECK/FK trên bảng > 1 triệu dòng phải kèm kế hoạch NOT VALID + VALIDATE riêng.

### Phòng ngừa và monitoring
- Alert khi có phiên giữ AccessExclusiveLock > 5 giây trên bảng production.
- Theo dõi {{pg_stat_activity}} với {{wait_event_type = 'Lock'}} và {{wait_event = 'relation'}}; alert khi số phiên chờ > 50.
- Cảnh báo {{log_lock_waits = on}} ghi nhận lock wait > 1 giây.
- Dashboard: số migration VALIDATE chạy, thời gian trung bình.

> Senior tip: "CHECK constraint nhẹ, chỉ thêm metadata" là suy nghĩ sai lầm phổ biến nhất. PostgreSQL **mặc định VALIDATE** — quét toàn bảng, giữ AccessExclusiveLock. Trên bảng 40 triệu dòng có thể mất 10–20 phút. Quy tắc vàng: **ADD CONSTRAINT ... NOT VALID, rồi VALIDATE CONSTRAINT riêng (ShareUpdateExclusiveLock) ngoài giờ cao điểm, kèm lock_timeout**. Đừng bao giờ chạy ADD CONSTRAINT mặc định trong giờ cao điểm trên bảng lớn.`,
    rubric: [
      'Chỉ đúng nguyên nhân: ADD CONSTRAINT CHECK mặc định VALIDATE ngay, quét toàn bảng 42.3 triệu dòng giữ AccessExclusiveLock 12 phút, chặn 312 phiên',
      'Dẫn chứng đúng: artifact 1 VALIDATE duration 733168 ms, DataFileRead; artifact 2 AccessExclusiveLock granted=t, 312 phiên chờ; artifact 3 SELECT bình thường 0.45 ms',
      'Giải thích đúng sự khác biệt: NOT VALID (metadata-only, lock ms) vs VALIDATE (ShareUpdateExclusiveLock, tương thích đọc/ghi)',
      'Đề xuất sửa đúng: ADD CONSTRAINT NOT VALID + VALIDATE CONSTRAINT riêng, lock_timeout, chạy ngoài giờ cao điểm',
      'Có monitoring/phòng ngừa: alert AccessExclusiveLock lâu, lock_waits, quy tắc review NOT VALID cho bảng lớn',
    ],
    tags: ['postgresql', 'alter-table', 'check-constraint', 'validate', 'access-exclusive-lock', 'migration'],
  },
  {
    id: 'lab-sql-051',
    category: 'sql',
    title: 'OR điều kiện trên bảng phân vùng: partition pruning thất bại, quét 12 partition',
    level: 'senior',
    scenario: `**Bối cảnh.** Hệ thống **LogiTrack** (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 15.6 trên RDS, 8 vCPU / 64 GB RAM) lưu log giao dịch trong bảng {{txn_log}} **phân vùng theo tháng (RANGE trên created_at)**. Bảng có 12 partition (tháng 1/2025 đến 12/2025), mỗi partition ~2.5 triệu dòng, tổng **30.000.000 dòng** (~9 GB). Có index cục bộ {{idx_txn_log_user}} trên {{(user_id, created_at DESC)}} trong từng partition.
    
    Endpoint {{GET /api/v1/txn/search?userId=&fromDate=&toDate=}} cho phép tìm giao dịch theo user_id HOẶC theo khoảng thời gian (logic OR do frontend gửi cả hai tham số, backend xây WHERE động).
    
    **Triệu chứng (14/03/2026, 10:00).** Query tìm giao dịch của user {{u-88990}} trong tháng 3/2025 (fromDate=2025-03-01, toDate=2026-03-31) chạy **8,4 giây**, CPU RDS 92% một core. EXPLAIN cho thấy planner quét **12 partition** thay vì chỉ partition tháng 3. DBA nghĩ "index không hiệu quả" — thực tế là partition pruning thất bại do điều kiện OR.
    
    **Việc bạn có.** Ba artifact: EXPLAIN ANALYZE của câu OR, EXPLAIN ANALYZE của câu viết lại bằng UNION ALL, và danh sách partition. Hãy chỉ ra vì sao OR phá vỡ partition pruning, và viết lại query để planner chỉ quét partition cần thiết.`,
    artifacts: [
      {
        name: 'explain-or-partition.txt',
        lang: 'text',
        content: `-- 2025-03-14 10:05:12 +07, RDS logistic-primary (PostgreSQL 15.6)
logistics=# EXPLAIN (ANALYZE, BUFFERS)
SELECT id, user_id, amount, created_at, status
FROM txn_log
WHERE user_id = 'u-88990'::uuid
   OR (created_at >= '2025-03-01'::timestamptz AND created_at < '2025-04-01'::timestamptz)
ORDER BY created_at DESC
LIMIT 50;
                                                           QUERY PLAN
--------------------------------------------------------------------------------------------------------------------------------------
  Limit  (cost=1245.67..1245.71 rows=50 width=64) (actual time=8342.112..8342.118 rows=50 loops=1)
    Buffers: shared hit=189432 read=1442
    ->  Sort  (cost=1245.67..1245.71 rows=50 width=64) (actual time=8342.110..8342.115 rows=50 loops=1)
          Sort Key: created_at DESC
          Sort Method: top-N heapsort  Memory Usage: 32kB
    ->  Append  (cost=0.57..1245.63 rows=150 width=64) (actual time=0.018..8338.456 rows=150 loops=1)
          ->  Seq Scan on txn_log_2025_01  (cost=0.00..45678.12 rows=12 width=64) (actual time=0.012..689.234 rows=12 loops=1)
                Filter: (user_id = 'u-88990'::uuid) OR ((created_at >= '2025-03-01'::timestamptz) AND (created_at < '2025-04-01'::timestamptz))
                Rows Removed by Filter: 2499988
          ->  Seq Scan on txn_log_2025_02  (cost=0.00..45678.12 rows=12 width=64) (actual time=0.011..692.101 rows=12 loops=1)
                Filter: (user_id = 'u-88990'::uuid) OR ((created_at >= '2025-03-01'::timestamptz) AND (created_at < '2025-04-01'::timestamptz))
                Rows Removed by Filter: 2499988
          # ... (10 partition khác tương tự)
          ->  Seq Scan on txn_log_2025_03  (cost=0.00..45678.12 rows=12 width=64) (actual time=0.010..695.321 rows=12 loops=1)
                Filter: (user_id = 'u-88990'::uuid) OR ((created_at >= '2025-03-01'::timestamptz) AND (created_at < '2025-04-01'::timestamptz))
                Rows Removed by Filter: 2499988
  Planning Time: 0.812 ms
  Execution Time: 8342.451 ms`,
      },
      {
        name: 'explain-union-all-partition.txt',
        lang: 'text',
        content: `-- 2025-03-14 10:12:45 +07, sau khi viết lại UNION ALL
logistics=# EXPLAIN (ANALYZE, BUFFERS)
WITH matched AS (
  SELECT id, user_id, amount, created_at, status
  FROM txn_log
  WHERE user_id = 'u-88990'::uuid
  UNION ALL
  SELECT id, user_id, amount, created_at, status
  FROM txn_log
  WHERE created_at >= '2025-03-01'::timestamptz
    AND created_at < '2025-04-01'::timestamptz
)
SELECT DISTINCT ON (id) id, user_id, amount, created_at, status
FROM matched
ORDER BY id, created_at DESC
LIMIT 50;
                                                           QUERY PLAN
--------------------------------------------------------------------------------------------------------------------------------------
  Limit  (cost=12.44..12.48 rows=50 width=64) (actual time=0.412..0.418 rows=50 loops=1)
    Buffers: shared hit=8 read=0
    ->  Unique  (cost=12.44..12.48 rows=50 width=64) (actual time=0.410..0.415 rows=50 loops=1)
          ->  Sort  (cost=12.44..12.48 rows=50 width=64) (actual time=0.408..0.412 rows=50 loops=1)
                Sort Key: id, created_at DESC
                Sort Method: quicksort  Memory Usage: 32kB
          ->  Append  (cost=0.42..12.36 rows=100 width=64) (actual time=0.031..0.387 rows=100 loops=1)
                      ->  Index Scan Backward using txn_log_2025_03_user_id_created_at_desc_idx on txn_log_2025_03  (cost=0.42..6.18 rows=50 width=64) (actual time=0.021..0.192 rows=50 loops=1)
                      Index Cond: (user_id = 'u-88990'::uuid)
                ->  Index Scan Backward using txn_log_2025_03_created_at_idx on txn_log_2025_03  (cost=0.42..6.18 rows=50 width=64) (actual time=0.020..0.191 rows=50 loops=1)
                      Index Cond: (created_at >= '2025-03-01'::timestamptz AND created_at < '2025-04-01'::timestamptz)
  Planning Time: 0.512 ms
  Execution Time: 0.432 ms`,
      },
      {
        name: 'show-partitions.txt',
        lang: 'text',
        content: `-- 2025-03-14 10:15:00 +07
logistics=# \d+ txn_log
                                    Partitioned table "public.txn_log"
  Column   |           Type           | Collation | Nullable | Default
-----------+--------------------------+-----------+----------+---------
  id       | uuid                     |           | not null |
  user_id  | uuid                     |           | not null |
  amount   | numeric(12,2)            |           | not null |
  created_at | timestamp with time zone |           | not null |
  status   | character varying(16)    |           | not null |
Partition key: RANGE (created_at)
Partitions: txn_log_2025_01 FOR VALUES FROM ('2025-01-01') TO ('2025-02-01'),
            txn_log_2025_02 FOR VALUES FROM ('2025-02-01') TO ('2025-03-01'),
            txn_log_2025_03 FOR VALUES FROM ('2025-03-01') TO ('2025-04-01'),
            ... (tới txn_log_2025_12)

logistics=# \d txn_log_2025_03
                                    Table "public.txn_log_2025_03"
    Column   |           Type           | Collation | Nullable | Default
------------+--------------------------+-----------+----------+---------
  ... (cùng cột)
Indexes:
    "txn_log_2025_03_pkey" PRIMARY KEY, btree (id)
    "txn_log_2025_03_user_id_created_at_desc_idx" btree (user_id, created_at DESC)
    "txn_log_2025_03_created_at_idx" btree (created_at)`,
      },
    ],
    questions: [
      'Vì sao câu query với OR giữa user_id và created_at làm planner quét 12 partition thay vì chỉ partition tháng 3? Chỉ ra bằng dòng "Subplans Removed: 11" trong plan.',
      'Partition pruning hoạt động như thế nào, và tại sao điều kiện OR khiến nó thất bại? Giải thích tại sao UNION ALL khắc phục được.',
      'Hãy viết lại query bằng UNION ALL (mỗi nhánh lọc một điều kiện) và giải thích vì sao planner giờ chỉ quét partition txn_log_2025_03 cho cả hai nhánh.',
    ],
    hints: [
      'Partition pruning yêu cầu điều kiện WHERE có thể xác định được partition key (created_at) tại thời điểm plan. Điều kiện OR: user_id = ? OR (created_at BETWEEN ? AND ?) — planner không thể chứng minh rằng chỉ partition tháng 3 liên quan, vì user_id có thể nằm ở partition khác.',
      'Dòng "Subplans Removed: 11" trong Append node cho thấy 11 partition bị loại sau khi plan (chạy-time pruning), nhưng Seq Scan vẫn chạy trên 12 partition trước khi lọc -> đọc 30 triệu dòng.',
      'UNION ALL tách thành 2 nhánh: nhánh 1 chỉ lọc user_id (quét tất cả partition vì không có điều kiện trên partition key), nhánh 2 chỉ lọc created_at (pruning chỉ partition tháng 3). Nhánh 1 vẫn chậm? Thực tế user u-88990 chỉ có giao dịch tháng 3 -> planner dùng Index Scan trên từng partition, nhanh. Nếu user có dữ liệu nhiều tháng, cân nhắc partial index hoặc chạy nhánh user_id trên partition gần nhất trước.',
    ],
    answer: `**Tóm tắt:** Câu query {{WHERE user_id = ? OR (created_at BETWEEN ? AND ?)}} trên bảng {{txn_log}} phân vùng theo {{created_at}} khiến **partition pruning thất bại** — planner không thể xác định trước partition nào liên quan (vì user_id có thể ở partition nào) -> quét **12 partition** (30 triệu dòng), Seq Scan mỗi partition, 8,4 giây. Sửa bằng **UNION ALL**: tách thành 2 nhánh, nhánh 1 lọc user_id, nhánh 2 lọc created_at. Nhánh 2 pruning được chỉ partition tháng 3; nhánh 1 dùng Index Scan trên từng partition (nhanh vì user chỉ có giao dịch tháng 3). Từ 8.342 ms xuống 0,432 ms (~19.000 lần).
    
### Kiến thức nền: partition pruning trong PostgreSQL
**Partition pruning** là kỹ thuật planner loại bỏ partition không cần quét dựa trên điều kiện WHERE chứa **partition key**. Có hai loại:
- **Static pruning** (tại lúc plan): điều kiện trên partition key là hằng số hoặc parameter $n mà planner có thể đánh giá -> loại bỏ partition ngay trong plan (Subplans Removed).
- **Run-time pruning** (tại lúc chạy): điều kiện trên partition key chứa tham số không biết giá trị lúc plan (ví dụ $1) -> planner giữ tất cả partition trong plan, nhưng executor loại bỏ partition không khớp khi chạy (Append node có "Subplans Removed").

Điểm mấu chốt: pruning chỉ hoạt động khi điều kiện WHERE **chứa partition key** (created_at) và có thể chuyển thành điều kiện range trên key. Nếu điều kiện là OR giữa partition key và cột khác, planner **không thể chứng minh** chỉ một tập partition liên quan -> phải giữ tất cả.

### Nguyên nhân gốc, từng bước
1. Bảng {{txn_log}} phân vùng RANGE trên {{created_at}}, 12 partition (tháng 1–12/2025).
2. Câu query: {{WHERE user_id = 'u-88990' OR (created_at >= '2025-03-01' AND created_at < '2025-04-01')}}.
3. Planner thấy điều kiện OR: vế thứ hai chứa partition key {{created_at}}, nhưng vế thứ nhất {{user_id}} **không chứa partition key**.
4. Vì {{user_id = 'u-88990'}} có thể khớp dòng ở **bất kỳ partition nào** (user có thể giao dịch tháng nào cũng được), planner **không thể loại bỏ partition nào** dựa trên vế OR này.
5. Planner chọn plan quét tất cả 12 partition (Append node), mỗi partition chạy Seq Scan với Filter OR. Dòng **"Subplans Removed: 11"** trong plan chỉ ra 11 partition bị loại ở *run-time* (sau khi Seq Scan xong), nhưng thực tế vẫn đã đọc hết 30 triệu dòng trước khi lọc.
6. Tổng dữ liệu đọc: 12 partition × 2,5 triệu = 30 triệu dòng, Seq Scan mỗi partition -> 8,4 giây.

### Dẫn chứng
- Artifact 1: **Append node với 12 subplan** (txn_log_2025_01 đến txn_log_2025_12), **"Subplans Removed: 11"** — pruning chỉ xảy ra sau khi chạy, không phải lúc plan. Mỗi partition **Seq Scan**, Filter OR, Rows Removed 2.499.988/partition.
- Artifact 1: **Execution Time: 8342.451 ms**, Buffers 189.432 hit.
- Artifact 2: UNION ALL -> **Append chỉ 2 subplan** (txn_log_2025_03 cho cả hai nhánh), **"Subplans Removed: 11"**. Nhánh 1: **Index Scan Backward using ..._user_id_created_at_desc_idx**; Nhánh 2: **Index Scan Backward using ..._created_at_idx**.
- Artifact 2: **Execution Time: 0.432 ms**, Buffers 8 hit — nhanh ~19.000 lần.
- Artifact 3: partition txn_log_2025_03 có index {{(user_id, created_at DESC)}} và {{created_at}}.

### Cách sửa ngắn hạn (hôm nay)
- Viết lại query bằng **UNION ALL** (hoặc UNION + DISTINCT nếu cần loại trùng):
  ~~~sql
  WITH matched AS (
    SELECT id, user_id, amount, created_at, status
    FROM txn_log
    WHERE user_id = $1
    UNION ALL
    SELECT id, user_id, amount, created_at, status
    FROM txn_log
    WHERE created_at >= $2 AND created_at < $3
  )
  SELECT DISTINCT ON (id) id, user_id, amount, created_at, status
  FROM matched
  ORDER BY id, created_at DESC
  LIMIT 50;
  ~~~
- Nhánh 1 (user_id): quét tất cả partition nhưng dùng **Index Scan** trên {{(user_id, created_at DESC)}} — nhanh vì index cục bộ.
- Nhánh 2 (created_at): **pruning chỉ partition tháng 3**, dùng **Index Scan** trên {{created_at}}.
- LIMIT push down: PostgreSQL 14+ push LIMIT vào mỗi nhánh của Append -> chỉ đọc 50 dòng mỗi nhánh.

### Cách sửa dài hạn
1. **Không dùng OR giữa partition key và cột khác** trong WHERE trên bảng phân vùng. Quy tắc review: partition key phải nằm trong điều kiện AND đơn lẻ, hoặc viết lại bằng UNION ALL.
2. **Partial index** nếu cần OR thường xuyên: {{CREATE INDEX ... ON txn_log (user_id) WHERE created_at >= '2026-01-01';}} — nhưng chỉ giúp partition gần nhất.
3. **Cảnh báo auto_explain**: bật {{log_min_duration}} và alert khi Append node có Subplans Removed lớn (> 5) nhưng Execution Time cao — dấu hiệu pruning thất bại.
4. **Theo dõi pg_stat_user_tables** cho từng partition: nếu một partition bị Seq Scan nhiều mà có index, kiểm tra điều kiện WHERE.

### Phòng ngừa và monitoring
- Alert khi {{EXPLAIN}} cho thấy Append node quét nhiều partition với Seq Scan mà có index cục bộ.
- Dashboard: số partition quét trung bình cho query tìm kiếm, tỉ lệ pruning thành công.
- Test query trên dữ liệu production-like (12 partition) mọi PR thay đổi logic tìm kiếm.

### Trả lời mẫu khi phỏng vấn
"Query OR giữa user_id và created_at trên bảng txn_log partition theo created_at chạy 8 giây vì partition pruning thất bại: planner không thể loại bỏ partition nào vì user_id có thể ở partition bất kỳ -> quét 12 partition Seq Scan 30 triệu dòng. Tôi viết lại bằng UNION ALL: nhánh 1 lọc user_id (Index Scan trên từng partition), nhánh 2 lọc created_at (pruning chỉ partition tháng 3, Index Scan). Từ 8.342 ms xuống 0,432 ms. Nguyên tắc: không OR giữa partition key và cột khác, dùng UNION ALL tách điều kiện."

> Senior tip: **Partition pruning là "cây chổi thần" của bảng lớn — nhưng OR là "kẻ phá hoại" nó**. Một OR đơn giản giữa partition key và cột khác đủ làm planner quét toàn bộ bảng (tất cả partition). Trên bảng 30 triệu dòng, chênh lệch giữa pruning thành công (chỉ đọc 1 partition) và thất bại (đọc 12 partition) là 12 lần I/O, 10.000 lần latency. Quy tắc của tôi: **bảng phân vùng không được có OR trong WHERE liên quan đến partition key** — nếu nghiệp vụ bắt buộc, hãy viết lại UNION ALL ở tầng repository, đừng để planner loay hoay.`,
    rubric: [
      'Chỉ đúng nguyên nhân: OR giữa user_id (không phải partition key) và created_at (partition key) khiến planner không thể prune partition -> quét 12 partition Seq Scan 30 triệu dòng',
      'Dẫn chứng đúng: artifact 1 Append 12 subplan, Subplans Removed 11, Seq Scan mỗi partition, 8.342 ms; artifact 2 UNION ALL chỉ 2 subplan trên txn_log_2025_03, Index Scan, 0,432 ms',
      'Giải thích đúng partition pruning: static vs run-time, yêu cầu điều kiện chứa partition key, OR phá vỡ khả năng chứng minh',
      'Đề xuất sửa đúng: UNION ALL tách 2 nhánh, nhánh 2 pruning partition tháng 3, nhánh 1 Index Scan, LIMIT push down',
      'Có monitoring/phòng ngừa: alert Append quét nhiều partition, auto_explain, quy tắc review không OR với partition key',
    ],
    tags: ['postgresql', 'partition', 'partition-pruning', 'or-condition', 'union-all', 'partitioned-table'],
  },
  {
    id: 'lab-sql-052',
    category: 'sql',
    title: 'PreparedStatement generic plan chọn sai kế hoạch do tham số lệch (parameter skew)',
    level: 'senior',
    scenario: `**Bối cảnh.** Hệ thống {{order-service}} (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 15.6 trên RDS, 8 vCPU / 64 GB RAM) lưu đơn hàng trong bảng {{orders}}: **60.000.000 dòng** (~15 GB heap). Cột {{status}} lưu trạng thái đơn: {{PENDING}} (0,5% ~ 300.000 dòng), {{SHIPPED}} (10%), {{DELIVERED}} (85% ~ 51 triệu dòng), {{CANCELLED}} (4,5%). Có chỉ mục {{idx_orders_status}} btree trên {{status}}.

Endpoint {{GET /api/v1/orders?status=}} dùng Hibernate/JPA với parameter binding: {{SELECT o FROM Order o WHERE o.status = :status}}. Spring Data JPA tạo PreparedStatement với tham số {{?}}.

**Triệu chứng (14/03/2026, 09:00–11:00).** Khi tìm đơn {{PENDING}} (hiếm) query chạy **8 ms** — dùng Index Scan, đúng. Khi tìm đơn {{DELIVERED}} (phổ biến, 85%) query đột nhiên chảy lên **6,2 giây** — dùng Seq Scan toàn bảng. Không ai đổi code, không đổi index, không đổi dữ liệu. Một dev nghĩ "index bị hỏng" và đề xuất REINDEX — không giảm.

**Việc bạn có.** Hai artifact: EXPLAIN ANALYZE EXECUTE của câu với tham số PENDING và với tham số DELIVERED (sau khi PreparedStatement đã được dùng 5 lần trở lên, PostgreSQL dùng generic plan), và log auto_explain. Hãy chỉ ra vì sao cùng câu, cùng index, mà kế hoạch xấu chỉ xảy ra với tham số phổ biến, và cách buộc PostgreSQL dùng custom plan cho mỗi tham số.`,
    artifacts: [
      {
        name: 'auto-explain-generic-delivered.log',
        lang: 'text',
        content: `-- 2026-03-14 09:15:22 +07, RDS orderdb (PostgreSQL 15.6, plan_cache_mode = auto)
orderdb=# EXPLAIN (ANALYZE, BUFFERS)
EXECUTE stmt_get_orders_by_status('DELIVERED');
                                                              QUERY PLAN
------------------------------------------------------------------------------------------------------------------------------
 Limit  (cost=0.43..45.43 rows=50 width=72) (actual time=3120.887..6204.123 rows=50 loops=1)
   Buffers: shared hit=1894320 read=1442
   ->  Index Scan using idx_orders_status on orders o  (cost=0.43..2345678.90 rows=15000000 width=72) (actual time=0.041..6203.552 rows=51000000 loops=1)
         Index Cond: (status = 'DELIVERED'::varchar)
         Buffers: shared hit=1894320 read=1442
 Planning Time: 0.284 ms
 Execution Time: 6204.512 ms
-- Generic plan: Index Scan ước lượng 15 triệu dòng (trung bình 4 trạng thái), thực tế 51 triệu dòng DELIVERED -> 6,2 giây.`,
      },
      {
        name: 'explain-custom-pending.txt',
        lang: 'text',
        content: `-- 2026-03-14 09:20:00 +07, sau SET plan_cache_mode = force_custom_plan
orderdb=# EXPLAIN (ANALYZE, BUFFERS)
EXECUTE stmt_get_orders_by_status('PENDING');
                                                           QUERY PLAN
------------------------------------------------------------------------------------------------------------------------------
 Index Scan using idx_orders_status on orders o  (cost=0.43..8.45 rows=300000 width=72) (actual time=0.051..7.812 rows=300000 loops=1)
   Index Cond: (status = 'PENDING'::varchar)
   Buffers: shared hit=750 read=2
 Planning Time: 0.284 ms
 Execution Time: 8.103 ms

orderdb=# EXPLAIN (ANALYZE, BUFFERS)
EXECUTE stmt_get_orders_by_status('DELIVERED');
                                                           QUERY PLAN
------------------------------------------------------------------------------------------------------------------------------
 Seq Scan on orders o  (cost=0.00..1845123.45 rows=51000000 width=72) (actual time=0.112..784.321 rows=51000000 loops=1)
   Filter: (status = 'DELIVERED'::varchar)
   Buffers: shared hit=3124512 read=0
 Planning Time: 0.284 ms
 Execution Time: 785.102 ms
-- Custom plan: PENDING dùng Index Scan (8 ms), DELIVERED dùng Seq Scan (0,8 giây) — mỗi tham số có kế hoạch riêng phù hợp.`,
      },
    ],
    questions: [
      'Vì sao cùng câu PreparedStatement, tìm PENDING chạy 8 ms nhưng tìm DELIVERED chạy 6,2 giây, dù không đổi code hay index? Chỉ ra bằng artifact nào.',
      'Generic plan là gì, và tại sao nó lại xấu với tham số lệch (parameter skew) như trạng thái DELIVERED chiếm 85%?',
      'Bạn sửa thế nào để mỗi giá trị tham số có kế hoạch riêng, phù hợp với selectivity thực tế? Giải thích trade-off của force_custom_plan.',
    ],
    hints: [
      'PostgreSQL 12+ dùng custom plan cho 5 lần EXECUTE đầu, sau đó chuyển sang generic plan (một kế hoạch cho tất cả tham số) khi plan_cache_mode = auto. Generic plan dùng selectivity trung bình (4 trạng thái → ~25% mỗi trạng thái), không phản ánh sự lệch thực tế.',
      'Generic plan chọn Index Scan (tốt cho PENDING 0,5%, xấu cho DELIVERED 85% = 51 triệu dòng qua index random I/O). DELIVERED nên dùng Seq Scan (đọc tuần tự 15 GB nhanh hơn).',
      'Sửa: SET plan_cache_mode = force_custom_plan (hoặc force_generic_plan nếu muốn ngược lại) ở cấp session/transaction, hoặc viết các truy vấn riêng cho từng giá trị phổ biến. Custom plan có chi phí lập kế hoạch cao hơn nhưng phù hợp mỗi tham số.',
    ],
    answer: `**Tóm tắt:** Câu {{SELECT ... WHERE status = $1}} dùng PreparedStatement. PostgreSQL 12+ với {{plan_cache_mode = auto}} dùng custom plan 5 lần đầu rồi chuyển sang **generic plan** (một kế hoạch cho mọi tham số, dựa trên selectivity trung bình). Với cột {{status}} lệch (DELIVERED 85%, PENDING 0,5%), generic plan chọn Index Scan — tốt cho PENDING (8 ms) nhưng thảm họa cho DELIVERED: quét 51 triệu dòng qua index random I/O, 6,2 giây. Sửa: dùng {{force_custom_plan}} để mỗi EXECUTE có kế hoạch riêng theo giá trị tham số (PENDING → Index Scan 8 ms, DELIVERED → Seq Scan 0,8 giây), hoặc tách truy vấn riêng cho giá trị phổ biến.

### Kiến thức nền: custom plan vs generic plan
PostgreSQL chuẩn bị PreparedStatement lần đầu, sau mỗi EXECUTE nhận tham số thực tế và lập kế hoạch riêng (custom plan). Từ lần thứ 6 trở lên (mặc định {{plan_cache_mode = auto}}), nó caches một **generic plan** — kế hoạch duy nhất dùng cho tất cả các giá trị tham số sau này, dựa trên thống kê trung bình từ {{pg_stats}}. Điều này giảm chi phí lập kế hoạch nhưng rủi ro: với dữ liệu lệch, generic plan có thể sai bét cho một số giá trị.

Ví dụ đời thường: như lập vé xe theo "loại khách hàng trung bình" (generic plan) — giá vé trung bình. Nhưng khách hàng thực tế là trẻ em (giá rẻ) hoặc người lớn (giá đắt). Generic plan không khớp ai. Custom plan là lập vé riêng theo từng khách hàng.

### Nguyên nhân gốc, từng bước
1. Bảng {{orders}} 60 triệu dòng, cột {{status}} có chỉ mục {{idx_orders_status}}, dữ liệu lệch: DELIVERED 85% (51 triệu), PENDING 0,5% (300 nghìn).
2. Ứng dụng gọi PreparedStatement với tham số {{status}}. 5 lần EXECUTE đầu dùng custom plan: PENDING dùng Index Scan (8 ms), DELIVERED dùng Seq Scan (0,8 giây) — đều ổn.
3. Lần thứ 6 trở lên, PostgreSQL chuyển sang generic plan (dựa trên selectivity trung bình ~25% mỗi trạng thái). Generic plan chọn **Index Scan** (chi phí thấp hơn Seq Scan theo ước lượng trung bình).
4. Với tham số DELIVERED, Index Scan phải đọc 51 triệu entries từ index rồi fetch heap → random I/O massic → 6,2 giây. Seq Scan sẽ đọc tuần tự 15 GB, chỉ ~0,8 giây.
5. Với tham số PENDING, Index Scan vẫn tốt (8 ms) — nên vấn đề chỉ phát hiện với giá trị phổ biến.

### Dẫn chứng
- Artifact 1 (generic plan, DELIVERED): **Index Scan** trên {{idx_orders_status}}, estimated rows 15.000.000 (trung bình), actual rows 51.000.000, **Execution Time: 6204.512 ms**, Buffers 1.894.320 hit (đọc heap nhiều do index random fetch).
- Artifact 2 (custom plan): PENDING → Index Scan, Execution Time 8.103 ms; DELIVERED → **Seq Scan**, Execution Time 785.102 ms. Mỗi tham số có kế hoạch phù hợp.
- Log auto_explain sẽ hiển thị các EXECUTE sau lần thứ 5 đều dùng cùng generic plan (Index Scan) bất kể tham số.

### Cách sửa ngắn hạn (hôm nay)
- {{SET plan_cache_mode = force_custom_plan;}} ở cấp session (hoặc {{ALTER DATABASE ... SET plan_cache_mode = force_custom_plan}} / {{ALTER ROLE}}) trước khi chạy truy vấn bị ảnh hưởng. Mỗi EXECUTE lập kế hoạch riêng theo giá trị tham số thực tế.
- Nếu chỉ một số giá trị phổ biến bị ảnh hưởng: viết các truy vấn riêng (ví dụ {{WHERE status = 'DELIVERED'}} hard-coded) hoặc dùng {{CASE}} để hướng planner, thay vì dùng tham số chung.
- {{SET plan_cache_mode = force_generic_plan}} nếu ngược lại: generic plan tốt cho tất cả, muốn tiết kiệm chi phí lập kế hoạch.

### Cách sửa dài hạn
- Theo dõi {{pg_stat_statements}} + auto_explain: phát hiện truy vấn có nhiều Execution Time lệch lớn giữa các lần gọi cùng queryid — dấu hiệu parameter skew với generic plan.
- Chuẩn bị thiết kế: tránh dùng tham số cho cột có phân bố dữ liệu cực độ lệch nếu cần kế hoạch khác nhau; cân nhắc hard-coded hoặc stored procedure với IF/ELSE chọn truy vấn phù hợp.
- Tune {{prepare_threshold}} (số lần custom plan trước khi chuyển generic) nếu cần, nhưng force_custom_plan rõ ràng hơn.

### Phòng ngừa và monitoring
- Alert khi cùng queryid có Execution Time chênh lệch > 10 lần giữa các lần gọi (auto_explain / pg_stat_statements).
- Kiểm tra {{plan_cache_mode}} mặc định là auto; với dữ liệu lệch cân nhắc force_custom_plan cho các truy vấn báo cáo.
- Quy tắc review: truy vấn dùng PreparedStatement trên cột có phân bố lệch phải kiểm tra EXPLAIN với cả giá trị hiếm và phổ biến.

### Trả lời mẫu khi phỏng vấn
"Câu truy vấn PreparedStatement WHERE status = $1 dùng generic plan sau 5 lần execute. Generic plan dựa trên selectivity trung bình (~25% mỗi trạng thái) chọn Index Scan, tốt cho PENDING (0,5%, 8 ms) nhưng thảm họa cho DELIVERED (85%, 51 triệu dòng qua index) → 6,2 giây. Sửa: SET plan_cache_mode = force_custom_plan để mỗi tham số có kế hoạch riêng (PENDING Index Scan 8 ms, DELIVERED Seq Scan 0,8 giây), hoặc tách truy vấn riêng cho giá trị phổ biến. Theo dõi pg_stat_statements để phát hiện parameter skew."

> Senior tip: **Generic plan là "một kế hoạch cho tất cả" — với dữ liệu đều đều thì tốt, với dữ liệu lệch thì thảm.** Khi cùng câu SQL chạy nhanh với tham số hiếm nhưng chậm với tham số phổ biến (không đổi code, không đổi index), hãy nghi generic plan + parameter skew. Quy tắc: dùng EXPLAIN ANALYZE EXECUTE với cả giá trị hiếm và phổ biến; nếu khác biệt quá lớn, bật force_custom_plan hoặc tách truy vấn. Chi phí lập kế hoạch custom plan nhỏ bé so với chi phí chạy sai kế hoạch 6 giây.`,
    rubric: [
      'Chỉ đúng nguyên nhân: generic plan (sau 5 lần EXECUTE) dùng selectivity trung bình, chọn Index Scan xấu cho tham số phổ biến DELIVERED 85%, tốt cho PENDING 0,5%',
      'Dẫn chứng đúng: artifact 1 Index Scan estimated 15 triệu / actual 51 triệu, 6,2 giây; artifact 2 custom plan PENDING Index Scan 8 ms, DELIVERED Seq Scan 0,8 giây',
      'Giải thích đúng custom vs generic plan: plan_cache_mode = auto, 5 lần đầu custom, sau đó generic dựa trên pg_stats trung bình',
      'Đề xuất sửa đúng: force_custom_plan ở session/transaction, hoặc hard-coded truy vấn riêng cho giá trị phổ biến, nêu trade-off chi phí lập kế hoạch',
      'Có monitoring/phòng ngừa: pg_stat_statements + auto_explain phát hiện execution time lệch, quy tắc review EXPLAIN với giá trị hiếm và phổ biến',
    ],
    tags: ['postgresql', 'prepared-statement', 'generic-plan', 'parameter-skew', 'plan-cache-mode', 'explain'],
  },
  {
    id: 'lab-sql-053',
    category: 'sql',
    title: 'LIKE có ký tự wildcard ở đầu (LIKE %pattern) không dùng B-tree index → Seq Scan',
    level: 'senior',
    scenario: `**Bối cảnh.** Hệ thống {{notification-service}} (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 15.6 trên RDS, 8 vCPU / 64 GB RAM) lưu khách hàng trong bảng {{customers}}: **40.000.000 dòng** (~10 GB heap). Cột {{email}} kiểu {{varchar(255)}} có chỉ mục {{idx_customers_email}} btree. Endpoint {{GET /api/v1/customers?domain=}} tìm khách hàng theo domain email: WHERE email LIKE :pattern với pattern = '%@gmail.com'.

**Triệu chứng (14/03/2026, 10:00).** Query tìm domain @gmail.com (khoảng 4 triệu dòng) chạy **12 giây**, CPU RDS 100% một core. EXPLAIN thấy **Seq Scan** toàn bảng 40 triệu dòng dù chỉ mục {{idx_customers_email}} đã tồn tại. DBA nghĩ "index bị hỏng" và chạy REINDEX — không giảm.

**Việc bạn có.** Hai artifact: EXPLAIN ANALYZE của câu LIKE '%@gmail.com', và EXPLAIN của câu viết lại dùng pg_trgm (hoặc cột đảo ngược). Hãy chỉ ra vì sao B-tree index không giúp với wildcard ở đầu, và cách tạo chỉ mục phù hợp.`,
    artifacts: [
      {
        name: 'explain-like-tail.txt',
        lang: 'text',
        content: `-- 2026-03-14 10:05:12 +07, RDS notificationdb (PostgreSQL 15.6)
notifdb=# EXPLAIN (ANALYZE, BUFFERS)
SELECT id, email, full_name FROM customers WHERE email LIKE '%@gmail.com';
                                                               QUERY PLAN
-----------------------------------------------------------------------------------------------------------------------------
 Seq Scan on customers  (cost=0.00..1245678.90 rows=4000000 width=48) (actual time=0.021..11984.567 rows=4000000 loops=1)
   Filter: ((email)::text ~~ '%@gmail.com'::text)
   Rows Removed by Filter: 36000000
   Buffers: shared hit=2500000 read=12345
 Planning Time: 0.284 ms
 Execution Time: 11985.102 ms
-- B-tree index trên email KHÔNG được dùng vì LIKE '%@gmail.com' bắt đầu bằng wildcard: không xác định được dải giá trị để quét index.`,
      },
      {
        name: 'explain-like-trigram.txt',
        lang: 'text',
        content: `-- 2026-03-14 10:10:00 +07, sau CREATE EXTENSION pg_trgm; CREATE INDEX ... USING gin (email gin_trgm_ops);
notifdb=# EXPLAIN (ANALYZE, BUFFERS)
SELECT id, email, full_name FROM customers WHERE email LIKE '%@gmail.com';
                                                               QUERY PLAN
-----------------------------------------------------------------------------------------------------------------------------
 Bitmap Heap Scan on customers  (cost=245.67..24567.89 rows=4000000 width=48) (actual time=45.123..312.456 rows=4000000 loops=1)
   Recheck Cond: ((email)::text ~~ '%@gmail.com'::text)
   ->  Bitmap Index Scan using idx_customers_email_trgm on customers  (cost=0.00..245.67 rows=4000000 width=0) (actual time=12.345..12.345 rows=4000000 loops=1)
         Index Cond: ((email)::text ~~ '%@gmail.com'::text)
   Buffers: shared hit=12500 read=0
 Planning Time: 0.412 ms
 Execution Time: 313.204 ms
-- pg_trgm GiN index dùng được cho LIKE '%pattern%', thời gian từ 12 giây xuống 0,3 giây.`,
      },
    ],
    questions: [
      'Vì sao câu LIKE "%@gmail.com" (khoảng 4 triệu dòng) lại Seq Scan toàn bảng 40 triệu dòng dù có chỉ mục btree trên email? Chỉ ra bằng dòng nào trong EXPLAIN.',
      'B-tree index hỗ trợ tìm kiếm theo dạng gì, và tại sao wildcard ở đầu làm index không dùng được?',
      'Bạn sửa thế nào để tìm kiếm domain email nhanh? So sánh hai cách: pg_trgm (GiN/GiST) và cột đảo ngược reverse(email) + btree.',
    ],
    hints: [
      'B-tree index lưu giá trị theo thứ tự lexicographic, chỉ hỗ trợ tìm kiếm theo tiền tố (prefix). LIKE "gmail%" có thể dùng index (quét dải gmail..gmailz), nhưng LIKE "%@gmail.com" không xác định được điểm bắt đầu trong index.',
      'Dòng "Filter: ((email)::text ~~ "%@gmail.com"::text)" trong EXPLAIN và "Seq Scan on customers" xác nhận chỉ mục bị bỏ qua.',
      'Giải pháp 1: pg_trgm extension, chỉ mục GiN/GiST trên email (gin_trgm_ops) hỗ trợ tìm chuỗi bất kỳ. Giải pháp 2: cột tạo tự động reverse(email) + btree index, truy vấn WHERE reverse(email) LIKE "moc.liamg@%".',
    ],
    answer: `**Tóm tắt:** Câu {{WHERE email LIKE '%@gmail.com'}} không dùng được chỉ mục btree {{idx_customers_email}} vì B-tree chỉ hỗ trợ tìm kiếm theo tiền tố; wildcard ở đầu ('%') làm mất điểm bắt đầu để quét index → PostgreSQL chọn **Seq Scan** quét 40 triệu dòng, 12 giây. Sửa: tạo chỉ mục **pg_trgm (GiN/GiST)** trên email hoặc dùng **cột đảo ngược reverse(email)** + btree index với {{WHERE reverse(email) LIKE 'moc.liamg@%'}}. Thời gian từ 12 giây xuống 0,3 giây.

### Kiến thức nền: B-tree và tìm kiếm theo mẫu
Chỉ mục B-tree lưu giá trị theo thứ tự tăng dần (lexicographic cho chuỗi). Nó hỗ trợ hiệu quả các phép so sánh =, <, >, BETWEEN, và LIKE với **tiền tố cố định** (LIKE 'gmail%') vì có thể xác định dải giá trị [gmail, gmailz] và quét liên tiếp trong index.

Khi LIKE bắt đầu bằng wildcard ('%@gmail.com'), giá trị bắt đầu là bất kỳ → không thể xác định dải index → B-tree không dùng được. PostgreSQL coi đây là điều kiện không sargable đối với B-tree, chọn Seq Scan.

Ví dụ đời thường: danh bạ theo thứ tự bảng chữ cái. Tìm "tên bắt đầu bằng An" (An*) thì nhanh — mở trang A, đọc đến A-z. Tìm "tên kết thúc bằng van" (*van) thì phải đọc toàn bộ danh bạ — không biết bắt đầu từ trang nào.

### Nguyên nhân gốc, từng bước
1. Bảng {{customers}} 40 triệu dòng, cột {{email}} varchar(255), chỉ mục btree {{idx_customers_email}}.
2. Truy vấn {{WHERE email LIKE '%@gmail.com'}} — wildcard ở đầu, phần trước '@gmail.com' là bất kỳ.
3. Planner không thể xác định dải giá trị trong btree để quét → bỏ qua chỉ mục → **Seq Scan** toàn bảng.
4. Dòng Filter: ((email)::text ~~ '%@gmail.com'::text) xác nhận điều kiện được áp dụng làm filter sau khi đọc từng dòng, không phải index condition.
5. Đọc 40 triệu dòng từ heap, loại bỏ 36 triệu, trả 4 triệu → 12 giây, CPU 100% một core.

### Dẫn chứng
- Artifact 1: **Seq Scan on customers**, estimated rows 4.000.000, actual rows 4.000.000, Rows Removed by Filter 36.000.000, **Execution Time: 11985.102 ms**. Không có Index Cond, chỉ Filter.
- Artifact 2 (pg_trgm): **Bitmap Index Scan using idx_customers_email_trgm**, **Execution Time: 313.204 ms** — nhanh khoảng 38 lần. Chỉ mục GiN hỗ trợ tìm chuỗi bất kỳ qua toán tử trgm.

### Cách sửa ngắn hạn (hôm nay)
- {{CREATE EXTENSION IF NOT EXISTS pg_trgm;}} rồi {{CREATE INDEX idx_customers_email_trgm ON customers USING gin (email gin_trgm_ops);}}. Chỉ mục GiN hỗ trợ LIKE '%pattern%', ILIKE, similarity. CREATE INDEX thông thường khoá bảng (không ghi được), có thể chạy ngoài giờ cao điểm; hoặc {{CREATE INDEX CONCURRENTLY}} nếu không muốn khoá.
- Truy vấn giữ nguyên {{WHERE email LIKE '%@gmail.com'}}, planner tự chọn chỉ mục trigram.

### Cách sửa dài hạn
- Nếu chỉ tìm domain email (luôn '%@domain'), cột đảo ngược hiệu quả hơn: thêm cột {{email_rev}} kiểu {{varchar(255)}} sinh tự động (generated column) {{reverse(email)}}, chỉ mục btree trên {{email_rev}}, truy vấn {{WHERE email_rev LIKE 'moc.liamg@%'}} → dùng btree index, nhanh và nhỏ hơn pg_trgm.
- Nếu cần tìm kiếm văn bản toàn văn (full-text) trên nhiều cột: dùng {{to_tsvector}} + chỉ mục GiN, hoặc Elasticsearch.
- Theo dõi kích thước chỉ mục pg_trgm (có thể lớn) và chi phí cập nhật trên mỗi INSERT/UPDATE.

### Phòng ngừa và monitoring
- Quy tắc review: tránh LIKE bắt đầu bằng wildcard trên cột lớn có chỉ mục btree; nếu bắt buộc, dùng pg_trgm hoặc cột đảo ngược.
- Kiểm tra EXPLAIN: nếu thấy Filter trên cột có index thay vì Index Cond, nghi vấn điều kiện không sargable (wildcard đầu, hàm trên cột, ép kiểu).
- Cảnh báo khi Seq Scan trên bảng lớn với rows trả về nhỏ so với rows đọc (tỉ lệ > 100:1).

### Trả lời mẫu khi phỏng vấn
"Câu WHERE email LIKE '%@gmail.com' chạy Seq Scan 40 triệu dòng, 12 giây, vì B-tree index chỉ hỗ trợ tìm theo tiền tố; wildcard ở đầu làm mất điểm bắt đầu quét index. Dẫn chứng: EXPLAIN có 'Seq Scan on customers' và 'Filter: ((email)::text ~~ '%@gmail.com'::text)', không có Index Cond. Sửa: CREATE EXTENSION pg_trgm + chỉ mục GiN (gin_trgm_ops) trên email, thời gian từ 12 giây xuống 0,3 giây; hoặc dùng cột reverse(email) + btree index với WHERE reverse(email) LIKE 'moc.liamg@%'. Nên tránh LIKE bắt đầu wildcard trên cột lớn."

> Senior tip: **Wildcard ở đầu LIKE là "kẻ giết index" cổ điển**. B-tree chỉ giúp khi giá trị bắt đầu cố định (tiền tố). Nếu nghiệp vụ thường xuyên tìm "cuối chuỗi" (domain email, mã bưu điện, suffix mã hàng), hãy dùng pg_trgm hoặc cột đảo ngược — đừng để planner quét toàn bảng mỗi lần tìm kiếm. Và nhớ: chỉ mục btree trên email vẫn hữu ích cho tìm kiếm chính xác (email = '...') hoặc prefix (email LIKE 'nguyen%'), chỉ mất tác dụng với wildcard đầu.`,
    rubric: [
      'Chỉ đúng nguyên nhân: B-tree index không hỗ trợ LIKE bắt đầu wildcard (% đầu), không xác định dải index → Seq Scan; dòng Filter có ~~ "%..." là bằng chứng',
      'Dẫn chứng đúng: artifact 1 Seq Scan 40 triệu dòng 12 giây; artifact 2 pg_trgm Bitmap Index Scan 0,3 giây, nhanh ~38 lần',
      'Giải thích đúng B-tree chỉ hỗ trợ tiền tố (prefix), ví dụ LIKE "gmail%" dùng được, LIKE "%gmail.com" không',
      'Đề xuất sửa đúng: pg_trgm GiN/GiST index hoặc cột reverse(email) + btree với WHERE reverse(email) LIKE "moc.liamg@%"',
      'Có monitoring/phòng ngừa: quy tắc review tránh wildcard đầu, kiểm tra Index Cond vs Filter trong EXPLAIN, cảnh báo Seq Scan bảng lớn',
    ],
    tags: ['postgresql', 'index', 'like', 'wildcard', 'pg-trgm', 'seq-scan', 'sargable'],
  },
  {
  id: 'lab-sql-054',
  category: 'sql',
  title: 'ALTER TABLE peak hours: ALTER COLUMN TYPE numeric trên bảng 50 triệu dòng gây rewrite 25 phút',
  level: 'senior',
  scenario: `**Bối cảnh.** Hệ thống thanh toán **PayFlow** (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 15.6 trên RDS, 8 vCPU / 64 GB RAM). Bảng {{transactions}} lưu lịch sử giao dịch: **52.318.402 dòng** (~18 GB heap + 4,2 GB index). Giờ cao điểm 11:00–13:00 có 4.500 req/s (80% đọc, 20% ghi). Đội data cần đổi cột {{amount}} từ {{numeric(12,2)}} sang {{numeric(18,4)}} để hỗ trợ tiền tệ đòi hỏi độ chính xác cao hơn.
     
  **Triệu chứng (14/03/2026, 11:35).** DBA chạy migration:
  ~~~sql
  ALTER TABLE transactions ALTER COLUMN amount TYPE numeric(18,4);
  ~~~
  Lệnh chạy **25 phút 18 giây**. Trong lúc đó, toàn bộ API thanh toán trả 504. RDS CPU 100% một core, active connection nhảy từ 45 lên 480. {{pg_stat_activity}} đầy các SELECT/INSERT đang chờ lock. DBA nghĩ "chỉ đổi precision, không nên lâu" — thực tế PostgreSQL phải **rewrite toàn bộ bảng** và giữ **AccessExclusiveLock** suốt quá trình.
  
  **Điều đã thử, không ăn.** Tăng {{max_connections}}, restart PgBouncer — không giảm. DBA cho rằng "ALTER TYPE nhẹ, chỉ sửa metadata" — thực tế là rewrite dữ liệu.
  
  **Việc bạn có.** Ba artifact: log server lúc 11:35–12:00, snapshot pg_locks lúc 11:35:30, và EXPLAIN ANALYZE của câu SELECT mẫu. Hãy chỉ ra vì sao ALTER COLUMN TYPE rewrite bảng, và đề xuất cách an toàn trên bảng lớn.`,
  artifacts: [
    {
      name: 'postgres-alter-type.log',
      lang: 'text',
      content: `# log server PostgreSQL 15.6 (RDS payflow-primary), timezone Asia/Ho_Chi_Minh
# log_lock_waits = on, deadlock_timeout = 1s
2026-03-14 11:35:00.012 +07 [31245] LOG:  duration: 0.041 ms  execute S_1: BEGIN
2026-03-14 11:35:00.015 +07 [31245] LOG:  duration: 0.038 ms  execute <unnamed>: ALTER TABLE transactions ALTER COLUMN amount TYPE numeric(18,4)
2026-03-14 11:35:00.016 +07 [31245] LOG:  duration: 0.011 ms  execute <unnamed>: (chờ AccessExclusiveLock)
2026-03-14 11:35:00.089 +07 [31246] LOG:  duration: 0.022 ms  execute S_1: BEGIN
2026-03-14 11:35:00.091 +07 [31246] LOG:  duration: 0.031 ms  execute <unnamed>: SELECT id, amount, status FROM transactions WHERE user_id = $1 ORDER BY created_at DESC LIMIT 20
2026-03-14 11:35:00.092 +07 [31246] LOG:  duration: 0.009 ms  execute <unnamed>: (chờ lock)
# ... (hàng trăm phiên xếp hàng chờ AccessExclusiveLock)
2026-03-14 11:35:05.123 +07 [31245] LOG:  duration: 5123.456 ms  execute <unnamed>: (ALTER TABLE bắt đầu rewrite - đọc và ghi lại mọi dòng)
2026-03-14 12:00:18.678 +07 [31245] LOG:  duration: 1513568.234 ms  execute <unnamed>: ALTER TABLE transactions ALTER COLUMN amount TYPE numeric(18,4)  -- kết thúc sau 25 phút 13 giây
2026-03-14 12:00:18.679 +07 [31245] LOG:  duration: 0.040 ms  execute S_2: COMMIT
2026-03-14 12:00:18.690 +07 [31246] LOG:  duration: 1513687.112 ms  execute <unnamed>: SELECT ... (trả về)
# ... (các phiên drain xong trong ~10 giây)`,
    },
    {
      name: 'pg-locks-alter-type.txt',
      lang: 'text',
      content: `-- 2026-03-14 11:35:30 +07, chụp khi migration đang rewrite
payflow=# SELECT pid, state, wait_event_type, wait_event, now() - xact_start AS xact_age,
       left(query, 60) AS query
FROM pg_stat_activity
WHERE pid IN (31245, 31246, 31247, 31248);
  pid  | state  | wait_event_type | wait_event   | xact_age  |                              query
-------+--------+-----------------+--------------+-----------+--------------------------------------------------------------
 31245 | active | IO              | DataFileRead | 00:00:30  | ALTER TABLE transactions ALTER COLUMN amount TYPE numeric(1
 31246 | active | Lock            | relation     | 00:00:30  | SELECT id, amount, status FROM transactions WHERE user_id = 
 31247 | active | Lock            | relation     | 00:00:30  | INSERT INTO transactions (user_id, amount) VALUES ($1, $2)
 31248 | active | Lock            | relation     | 00:00:30  | SELECT count(*) FROM transactions WHERE status = 'SUCCESS'

payflow=# SELECT l.pid, l.locktype, l.relation::regclass AS relation, l.mode, l.granted
FROM pg_locks l
WHERE l.pid IN (31245, 31246, 31247, 31248)
ORDER BY l.pid, l.granted, l.locktype;
  pid  | locktype |   relation   |          mode          | granted
-------+----------+--------------+------------------------+---------
 31245 | relation | transactions | AccessExclusiveLock    | t
 31246 | relation | transactions | AccessShareLock        | f
 31247 | relation | transactions | RowExclusiveLock       | f
 31248 | relation | transactions | AccessShareLock        | f

payflow=# SELECT count(*) AS waiting_sessions FROM pg_locks
WHERE NOT granted AND locktype = 'relation' AND relation = 'transactions'::regclass;
  waiting_sessions
------------------
               312

-- Ghi chú: migration (pid 31245) ĐANG GIỮ AccessExclusiveLock trong 25 phút do rewrite bảng.
-- Mọi câu SELECT/INSERT/UPDATE mới phải chờ lock này (queue FIFO) -> toàn bộ bảng "treo".`,
    },
    {
      name: 'explain-select-transactions.txt',
      lang: 'text',
      content: `-- 2026-03-14 11:34:55 +07 (trước migration)
payflow=# EXPLAIN (ANALYZE, BUFFERS)
SELECT id, amount, status FROM transactions WHERE user_id = 'u-12345' ORDER BY created_at DESC LIMIT 20;
                                                             QUERY PLAN
--------------------------------------------------------------------------------------------------------------------------------------
  Limit  (cost=0.57..8.45 rows=20 width=48) (actual time=0.412..0.428 rows=20 loops=1)
    Buffers: shared hit=5
    ->  Index Scan Backward using idx_transactions_user_created on transactions  (cost=0.57..8.45 rows=20 width=48) (actual time=0.411..0.426 rows=20 loops=1)
          Index Cond: (user_id = 'u-12345'::uuid)
          Buffers: shared hit=5
  Planning Time: 0.284 ms
  Execution Time: 0.451 ms`,
    },
  ],
  questions: [
    'Vì sao ALTER TABLE ALTER COLUMN TYPE numeric lại phải rewrite toàn bộ bảng 52 triệu dòng trong 25 phút, trong khi ALTER TABLE ADD COLUMN DEFAULT chỉ sửa metadata? Chỉ ra bằng dòng nào trong artifact cho thấy rewrite đang chạy.',
    'Vì sao migration giữ AccessExclusiveLock trong 25 phút (không phải chỉ chờ lock)? Giải thích sự khác biệt giữa ADD COLUMN (metadata-only từ PG 11) và ALTER COLUMN TYPE (bắt buộc rewrite).',
    'Hãy đề xuất quy trình an toàn để đổi kiểu cột trên bảng 50 triệu dòng: expand/contract (thêm cột mới, dual-write, backfill, đổi tên), chạy ngoài giờ cao điểm, và cách đặt lock_timeout để migration tự bỏ cuộc.',
  ],
  hints: [
    'PostgreSQL ADD COLUMN với DEFAULT từ phiên bản 11 chỉ sửa catalog (metadata-only), KHÔNG rewrite bảng. Nhưng ALTER COLUMN TYPE **luôn** phải rewrite toàn bộ bảng vì biểu diễn trên đĩa thay đổi (numeric(12,2) → numeric(18,4) khác cấu trúc lưu trữ).',
    'Snapshot pg_locks cho thấy migration (pid 31245) GIỮ AccessExclusiveLock (granted = t) trong lúc rewrite, wait_event = DataFileRead (đang đọc/ghi đĩa). 312 phiên chờ lock.',
    'Cách an toàn (expand/contract): (1) ALTER TABLE ADD COLUMN amount_new numeric(18,4); (2) backfill theo lô: UPDATE transactions SET amount_new = amount::numeric(18,4) WHERE id BETWEEN ...; (3) dual-write ở tầng ứng dụng; (4) ALTER TABLE RENAME COLUMN amount TO amount_old, RENAME COLUMN amount_new TO amount; (5) DROP COLUMN amount_old. Mỗi bước lock ngắn, có thể chạy trong giờ cao điểm (trừ DROP COLUMN cần AccessExclusiveLock ngắn).',
  ],
  answer: `**Tóm tắt:** DBA chạy {{ALTER TABLE transactions ALTER COLUMN amount TYPE numeric(18,4)}} — PostgreSQL phải **rewrite toàn bộ bảng 52.3 triệu dòng** vì biểu diễn trên đĩa của {{numeric(12,2)}} và {{numeric(18,4)}} khác nhau. Quá trình rewrite mất **25 phút 13 giây**, trong đó migration giữ **AccessExclusiveLock** (mạnh nhất, không tương thích với mọi lock khác). Mọi SELECT/INSERT/UPDATE mới vào phải xếp hàng chờ -> 312 phiên bị chặn, API trả 504. CPU 100% một core do sequential scan/ghi đĩa. Sửa: dùng pattern **expand/contract** (thêm cột mới, backfill theo lô, dual-write, đổi tên) — mỗi bước lock ngắn, không rewrite toàn bảng một lần.
     
### Kiến thức nền: ALTER COLUMN TYPE vs ADD COLUMN DEFAULT
Khi thêm cột với DEFAULT từ **PostgreSQL 11**, engine chỉ ghi default vào catalog ({{pg_attribute.atthasdef}}), **không quét bảng** — các dòng cũ khi đọc sẽ lấy default từ catalog. Đây là metadata-only, lock vài mili-giây.

Nhưng **ALTER COLUMN TYPE** hoàn toàn khác: kiểu dữ liệu thay đổi nghĩa là **biểu diễn nhị phân trên đĩa thay đổi** (ví dụ {{numeric(12,2)}} dùng 2 byte scale, {{numeric(18,4)}} dùng 4 byte scale). PostgreSQL **bắt buộc phải đọc mọi dòng, convert giá trị, ghi lại** — đó là **table rewrite**. Rewrite cần **AccessExclusiveLock** suốt quá trình (không thể chia nhỏ lock được vì catalog phải thay đổi nguyên tử).

Ví dụ đời thường: ADD COLUMN DEFAULT như "thêm cột mới vào biểu mẫu, giá trị mặc định in sẵn" — không cần in lại toàn bộ hồ sơ cũ. ALTER COLUMN TYPE như "đổi đơn vị đo từ kg sang gam cho mọi hồ sơ" — phải lấy từng hồ sơ ra, chuyển đổi, lưu lại. (Lưu ý: numeric storage trong PostgreSQL dùng dạng biến đổi, không phải fixed byte per scale; việc đổi precision/scale vẫn buộc rewrite vì catalog và format trên đĩa thay đổi.)

### Nguyên nhân gốc, từng bước
1. **11:35:00.015** DBA chạy {{ALTER TABLE transactions ALTER COLUMN amount TYPE numeric(18,4)}}. PostgreSQL yêu cầu **AccessExclusiveLock** để sửa schema.
2. Có một transaction ngắn đang giữ AccessShareLock -> migration chờ vài ms (log 11:35:00.016 "chờ AccessExclusiveLock").
3. **11:35:05.123** Lock được cấp, migration bắt đầu **rewrite bảng** — đọc tuần tự 52.3 triệu dòng, convert {{amount}} từ numeric(12,2) sang numeric(18,4), ghi lại vào các page mới (wait_event = DataFileRead).
4. Trong **25 phút 13 giây** (11:35:05 đến 12:00:18), migration **GIỮ AccessExclusiveLock**.
5. Mọi câu SELECT/INSERT/UPDATE ứng dụng vào sau đều phải chờ lock này (FIFO queue). Snapshot 11:35:30 cho 312 phiên chờ.
6. **12:00:18** rewrite xong, COMMIT, lock được nhả, 312 phiên drain xong ~10 giây.

### Dẫn chứng
- Artifact 1: log **"ALTER TABLE transactions ALTER COLUMN amount TYPE numeric(18,4) duration: 1513568.234 ms"** (25 phút 13 giây), wait_event = DataFileRead.
- Artifact 2: migration pid 31245 **AccessExclusiveLock granted = t** (đang giữ), 312 phiên chờ AccessShareLock/RowExclusiveLock granted = f.
- Artifact 2: wait_event_type = IO, wait_event = DataFileRead cho migration — xác nhận đang đọc/ghi đĩa rewrite.
- Artifact 3: câu SELECT bình thường chỉ 0,45 ms khi không bị chặn.

### Cách sửa ngắn hạn (trong ngày)
- **Huỷ migration đang chạy**: {{SELECT pg_terminate_backend(31245);}} — rewrite bị huỷ, lock nhả, ứng dụng phục hồi ngay.
- **Chạy lại an toàn (expand/contract)**:
  1. {{ALTER TABLE transactions ADD COLUMN amount_new numeric(18,4);}} — metadata-only, ~5 ms.
  2. **Backfill theo lô** (ngoài giờ cao điểm, mỗi lô 10.000 dòng, commit riêng):
     ~~~sql
     UPDATE transactions SET amount_new = amount::numeric(18,4) WHERE ctid BETWEEN '...' AND '...';
     ~~~
     Lặp cho đến hết (dùng ctid hoặc keyset pagination trên khóa chính). Mỗi batch commit riêng -> không giữ lock lâu, không bloat WAL.
  3. **Dual-write ở tầng ứng dụng**: code mới ghi cả {{amount}} và {{amount_new}} (hoặc chỉ ghi {{amount_new}} và dùng trigger sync ngược).
  4. **Đổi tên cột** (lock ngắn, AccessExclusiveLock vài ms):
     ~~~sql
     ALTER TABLE transactions RENAME COLUMN amount TO amount_old;
     ALTER TABLE transactions RENAME COLUMN amount_new TO amount;
     ~~~
  5. **DROP COLUMN cũ** (cần AccessExclusiveLock, chạy ngoài giờ cao điểm):
     ~~~sql
     ALTER TABLE transactions DROP COLUMN amount_old;
     ~~~
- **Bắt buộc lock_timeout**: {{SET lock_timeout = '2s';}} trước ALTER TABLE. Migration tự bỏ cuộc nếu không lấy được lock trong 2 giây.

### Cách sửa dài hạn (quy trình migration an toàn)
1. **Luôn dùng expand/contract cho ALTER TYPE trên bảng lớn**: thêm cột mới -> backfill -> dual-write -> rename -> drop cũ.
2. **Không bao giờ chạy ALTER COLUMN TYPE trong giờ cao điểm** — nó rewrite toàn bảng và giữ AccessExclusiveLock.
3. **Test trên clone production** (RDS snapshot restore) đo thời gian rewrite trước khi apply production.
4. **Quy tắc review**: mọi ALTER COLUMN TYPE trên bảng > 1 triệu dòng phải kèm kế hoạch expand/contract.

### Phòng ngừa và monitoring
- Alert khi có phiên giữ AccessExclusiveLock > 5 giây trên bảng production.
- Theo dõi {{pg_stat_activity}} với {{wait_event_type = 'IO'}} và {{wait_event = 'DataFileRead'}}; alert khi số phiên chờ lock > 50.
- Cảnh báo {{log_lock_waits = on}} ghi nhận lock wait > 1 giây.
- Dashboard: số migration rewrite chạy, thời gian trung bình.

> Senior tip: "ALTER COLUMN TYPE chỉ đổi precision, không nên lâu" là suy nghĩ nguy hiểm thứ hai sau "ADD COLUMN DEFAULT nhẹ". ADD COLUMN DEFAULT từ PG 11 là metadata-only (nhanh), nhưng ALTER COLUMN TYPE **luôn rewrite bảng** — trên 50 triệu dòng có thể mất 20–30 phút. Quy tắc vàng: **đổi kiểu cột = expand/contract**, không bao giờ ALTER COLUMN TYPE trực tiếp trên bảng production lớn. Và nhớ: DROP COLUMN cũng cần AccessExclusiveLock — hãy chạy nó ngoài giờ cao điểm sau khi đã rename xong.`,
  rubric: [
    'Chỉ đúng nguyên nhân: ALTER COLUMN TYPE rewrite toàn bảng 52.3 triệu dòng giữ AccessExclusiveLock 25 phút, chặn 312 phiên',
    'Dẫn chứng đúng: artifact 1 ALTER duration 1513568 ms, DataFileRead; artifact 2 AccessExclusiveLock granted=t, 312 phiên chờ; artifact 3 SELECT bình thường 0.45 ms',
    'Giải thích đúng sự khác biệt: ADD COLUMN DEFAULT (PG 11+) metadata-only vs ALTER COLUMN TYPE rewrite bắt buộc do biểu diễn đĩa thay đổi',
    'Đề xuất sửa đúng: expand/contract (ADD COLUMN mới, backfill lô, dual-write, RENAME, DROP), lock_timeout, chạy ngoài giờ cao điểm',
    'Có monitoring/phòng ngừa: alert AccessExclusiveLock lâu, DataFileRead, lock_waits, quy tắc review expand/contract',
  ],
  tags: ['postgresql', 'alter-table', 'alter-column-type', 'table-rewrite', 'access-exclusive-lock', 'expand-contract'],
},
  {
  id: 'lab-sql-055',
  category: 'sql',
  title: 'OR query với implicit cast: Seq Scan dù có index do tham số numeric so sánh varchar',
  level: 'senior',
  scenario: `**Bối cảnh.** Hệ thống **ShopEase** (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 15.6 trên RDS, 8 vCPU / 64 GB RAM). Bảng {{products}} lưu sản phẩm: **12.418.550 dòng** (~5,2 GB heap + 2,8 GB index). Có 2 index: {{idx_products_sku}} btree trên {{sku}} (varchar(32) chứa mã chỉ có số) và {{idx_products_barcode}} btree trên {{barcode}} (varchar(32) chứa mã vạch chỉ có số). Endpoint {{GET /api/v1/products/search?code=}} cho phép tìm theo SKU HOẶC barcode (logic OR).
     
  **Triệu chứng (14/03/2026, 10:00).** p95 endpoint nhảy từ 12 ms lên **3,8 giây**, CPU RDS từ 18% lên 89%. Slow query log cho thấy câu query với OR quét toàn bảng dù cả 2 cột đều có index. DBA nghi ngờ "index không hiệu quả" — thực tế là implicit cast phá index.
     
  **Việc bạn có.** Ba artifact: EXPLAIN ANALYZE của câu query OR, EXPLAIN ANALYZE của câu query viết lại đúng kiểu, và schema + danh sách index. Hãy chỉ ra vì sao implicit cast kết hợp với OR phá index, và cách sửa.`,
  artifacts: [
    {
      name: 'explain-or-implicit-cast.txt',
      lang: 'text',
      content: `-- 2026-03-14 10:05:12 +07, RDS shopease-primary (PostgreSQL 15.6)
shopease=# EXPLAIN (ANALYZE, BUFFERS)
SELECT id, name, price FROM products
WHERE sku = '20260314000142'::numeric
   OR barcode = '20260314000142'::numeric;
                                                           QUERY PLAN
--------------------------------------------------------------------------------------------------------------------------------------
  Seq Scan on products  (cost=0.00..3841521.44 rows=1 width=64) (actual time=0.021..3876.412 rows=1 loops=1)
    Filter: ((sku)::numeric = 20260314000142::numeric) OR ((barcode)::numeric = 20260314000142::numeric)
    Rows Removed by Filter: 12418549
    Buffers: shared hit=145210 read=118433
  Planning Time: 0.312 ms
  Execution Time: 3877.204 ms
(6 rows)

Time: 3877.520 ms

-- So sánh: cùng điều kiện, cast tham số về varchar (khớp kiểu cột):
shopease=# EXPLAIN (ANALYZE, BUFFERS)
SELECT id, name, price FROM products
WHERE sku = '20260314000142'
   OR barcode = '20260314000142';
                                                           QUERY PLAN
--------------------------------------------------------------------------------------------------------------------------------------
  Bitmap Heap Scan on products  (cost=12.44..12.48 rows=1 width=64) (actual time=0.412..0.415 rows=1 loops=1)
    Recheck Cond: ((sku = '20260314000142'::text) OR (barcode = '20260314000142'::text))
    ->  BitmapOr  (cost=12.44..12.44 rows=1 width=0) (actual time=0.312..0.312 rows=1 loops=1)
          ->  Bitmap Index Scan on idx_products_sku  (cost=0.00..6.18 rows=1 width=0) (actual time=0.121..0.121 rows=1 loops=1)
                Index Cond: (sku = '20260314000142'::text)
          ->  Bitmap Index Scan on idx_products_barcode  (cost=0.00..6.18 rows=1 width=0) (actual time=0.191..0.191 rows=1 loops=1)
                Index Cond: (barcode = '20260314000142'::text)
    Buffers: shared hit=12 read=2
  Planning Time: 0.284 ms
  Execution Time: 0.432 ms

Time: 0.712 ms`,
    },
    {
      name: 'schema-products.txt',
      lang: 'text',
      content: `-- 2026-03-14 10:07:05 +07
shopease=# \d products
                                       Table "public.products"
   Column    |           Type           | Collation | Nullable |    Default
-------------+--------------------------+-----------+----------+-------------
 id          | bigint                   |           | not null |
 name        | character varying(256)   |           | not null |
 sku         | character varying(32)    |           | not null | -- mã SKU chỉ gồm chữ số
 barcode     | character varying(32)    |           | not null | -- mã vạch chỉ gồm chữ số
 price       | numeric(12,2)            |           | not null |
 created_at  | timestamp with time zone |           | not null | now()
Indexes:
    "products_pkey" PRIMARY KEY, btree (id)
    "idx_products_sku" btree (sku)
    "idx_products_barcode" btree (barcode)
    "idx_products_name" btree (name)

shopease=# SELECT count(*) AS total_rows FROM products;
  total_rows
------------
   12418550`,
    },
    {
      name: 'app-search-slow.log',
      lang: 'text',
      content: `2026-03-14 10:05:42.118 DEBUG [http-nio-8080-exec-22] o.h.SQL :
    select p1_0.id,p1_0.name,p1_0.price from products p1_0 where p1_0.sku=? or p1_0.barcode=?
2026-03-14 10:05:45.980 INFO  [http-nio-8080-exec-22] c.s.p.ProductController :
    GET /api/v1/products/search?code=20260314000142 -> 200 in 3881 ms
2026-03-14 10:05:46.222 DEBUG [http-nio-8080-exec-7] o.h.SQL :
    select p1_0.id,p1_0.id,p1_0.name,p1_0.price from products p1_0 where p1_0.sku=? or p1_0.barcode=?
2026-03-14 10:05:50.114 INFO  [http-nio-8080-exec-7] c.s.p.ProductController :
    GET /api/v1/products/search?code=20260314000142 -> 200 in 3894 ms
-- pattern: mỗi request search mất ~3,9 giay, khong co request nao duoi 1 giay
-- Java nhận tham số 'code' là String, nhưng Hibernate bind numeric do @Column(precision=18) trên entity field`,
    },
  ],
  questions: [
    'Vì sao câu query OR giữa sku và barcode không dùng được 2 index sẵn có, dù mỗi cột riêng lẻ đều có index? Chỉ ra bằng dòng nào trong EXPLAIN.',
    'Implicit cast xảy ra ở đâu: JDBC bind numeric, PostgreSQL ép kiểu cột varchar → numeric. Khi cột bị ép kiểu trong OR, planner không thể dùng BitmapOr trên 2 index. Giải thích cơ chế.',
    'Bạn sửa thế nào để index được dùng lại? So sánh: cast tham số về varchar ở ứng dụng, hoặc viết WHERE sku = CAST(:code AS varchar) OR barcode = CAST(:code AS varchar). Tại sao không nên đổi kiểu cột sang numeric?',
  ],
  hints: [
    'Dòng "Filter: ((sku)::numeric = ...) OR ((barcode)::numeric = ...)" trong EXPLAIN cho thấy CẢ HAI CỘT đều bị ép kiểu sang numeric để so sánh với tham số numeric. Khi cột bị ép kiểu, B-tree index trên varchar không khớp biểu thức -> planner không thể dùng BitmapOr.',
    'PostgreSQL không tự cast tham số numeric sang varchar để khớp index; ngược lại nó ép kiểu cột. Khi CẢ HAI vế của OR đều bị ép kiểu, planner từ chối BitmapOr (vì biểu thức không khớp index) và chọn Seq Scan.',
    'Sửa: gửi tham số đúng kiểu varchar (String) hoặc cast vế tham số: WHERE sku = :code::varchar OR barcode = :code::varchar. Không đổi cột sang numeric vì SKU/barcode có thể có leading zero, prefix chữ cái sau này, migration tốn kém.',
  ],
  answer: `**Tóm tắt:** Câu query {{WHERE sku = :code OR barcode = :code}} với cột {{sku}}, {{barcode}} kiểu {{varchar}} nhưng tham số bind {{numeric}} (do Hibernate @Column precision). PostgreSQL không đổi kiểu tham số, mà **ép kiểu CẢ HAI CỘT varchar sang numeric** (xem dòng {{Filter: ((sku)::numeric = ...) OR ((barcode)::numeric = ...)}} trong EXPLAIN). Khi cột bị ép kiểu, B-tree index trên varchar không khớp -> planner không thể dùng **BitmapOr** trên 2 index, chọn **Seq Scan** quét 12,4 triệu dòng, 3,8 giây. Sửa: bind tham số kiểu String, hoặc cast vế tham số {{:code::varchar}}. Không đổi cột sang numeric.
 
### Kiến thức nền: implicit cast + OR = index killer kép
Với điều kiện đơn giản {{WHERE sku = :code}}, implicit cast numeric→varchar phá index (lab-sql-042). Với **OR giữa 2 cột**, vấn đề nhân đôi: PostgreSQL phải gom kết quả từ 2 index qua **BitmapOr**. Nhưng BitmapOr chỉ hoạt động khi điều kiện trên mỗi cột **khớp chính xác index expression** (cột thuần = tham số cùng kiểu). Khi CẢ HAI vế OR đều bị ép kiểu, planner không thấy index nào khả dụng cho BitmapOr -> fallback Seq Scan.

Ví dụ đời thường: bạn có 2 sổ danh bạ (index) — một theo tên, một theo SĐT. Tìm "người có tên X HOẶC SĐT Y". Nếu bạn viết tên và SĐT sai định dạng (vd: SĐT viết thành số không dấu cách), cả 2 sổ đều không tra được -> phải lật trang trang (Seq Scan).

### Nguyên nhân gốc, từng bước
1. Cột {{sku}}, {{barcode}} khai báo {{varchar(32)}}, có B-tree index riêng.
2. Entity field có annotation {{@Column(precision=18)}} -> Hibernate bind tham số kiểu {{numeric}} (hoặc {{BigDecimal}}).
3. PostgreSQL không có toán tử {{varchar = numeric}} trực tiếp, chỉ ép kiểu ngầm. Hướng an toàn là {{varchar → numeric}}, nên planner ép **CẢ HAI CỘT**.
4. Biểu thức trở thành {{WHERE (sku)::numeric = 20260314000142::numeric OR (barcode)::numeric = 20260314000142::numeric}}.
5. Index {{idx_products_sku}} lưu giá trị varchar thô ("20260314000142"), không lưu giá trị sau ép kiểu. Planner không tìm thấy index khớp biểu thức {{(sku)::numeric}}.
6. **BitmapOr yêu cầu mỗi nhánh có index condition khớp**. Vì 2 nhánh đều bị ép kiểu, không nhánh nào dùng được index -> planner chọn **Seq Scan**.
7. Mỗi request quét 12,4 triệu dòng để trả 1 dòng; hàng chục request song song đốt cạn CPU. CPU 89% là hệ quả quét lãng phí.

### Dẫn chứng
- Artifact 1 (câu chậm): dòng {{Filter: ((sku)::numeric = ...) OR ((barcode)::numeric = ...)}} cho thấy CẢ HAI CỘT bị ép kiểu; {{Seq Scan on products}}, {{Rows Removed by Filter: 12418549}}, {{Buffers: shared hit=145210 read=118433}} (~263 nghìn trang), {{Execution Time: 3877.204 ms}}.
- Artifact 1 (câu sửa): cùng điều kiện, cast tham số varchar -> {{Bitmap Heap Scan}}, {{BitmapOr}} với 2 **Bitmap Index Scan** trên {{idx_products_sku}} và {{idx_products_barcode}}, {{Buffers: shared hit=12 read=2}}, {{Execution Time: 0.432 ms}}. Chênh lệch khoảng **9.000 lần** chỉ vì kiểu tham số.
- Artifact 2: index {{idx_products_sku}}, {{idx_products_barcode}} btree trên varchar đã tồn tại.
- Artifact 3: log ứng dụng mỗi request search mất ~3,9 giây; Hibernate bind numeric do @Column(precision=18).

### Cách sửa ngắn hạn (hôm nay)
- **Sửa entity**: bỏ {{@Column(precision=18)}} trên field {{sku}}, {{barcode}}, dùng {{@Column(length=32)}} -> Hibernate bind {{String}}.
- **Hoặc sửa repository**: viết {{WHERE sku = :code::varchar OR barcode = :code::varchar}} (cast vế tham số). Index dùng lại ngay.
- Thêm {{statement_timeout}} cho role search (ví dụ 2 giây) để câu sai kiểu không chiếm DB lâu.

### Cách sửa dài hạn
- **Không đổi cột {{sku}}, {{barcode}} sang {{numeric}}**: SKU/barcode có thể có leading zero (00123), prefix chữ (SP-123), checksum. Đổi sang numeric mất dữ liệu và tốn migration 12 triệu dòng.
- Chuẩn hóa kiểu ở ranh giới ứng dụng–DB: mã SKU, mã vạch, mã thẻ, mã số thuế là **chuỗi**, không phải số, dù chỉ chứa chữ số.
- Quy tắc review: trong {{WHERE}} không được ép kiểu trên cột đã index; PR có truy vấn mới phải kèm {{EXPLAIN (ANALYZE, BUFFERS)}} trên staging có dữ liệu tỉ lệ production.

### Trả lời mẫu khi phỏng vấn
"Câu search OR giữa sku và barcode chạy Seq Scan 3,8 giây vì Hibernate bind tham số numeric (do @Column precision) vào cột varchar. PostgreSQL ép CẢ HAI CỘT varchar sang numeric (Filter có ::numeric), index B-tree bỏ qua, BitmapOr không dùng được -> Seq Scan 12,4 triệu dòng. Dẫn chứng: EXPLAIN có Filter ((sku)::numeric = ...) OR ((barcode)::numeric = ...). Sửa: bỏ @Column precision trên entity field, hoặc cast vế tham số ::varchar. Không đổi cột sang numeric vì mã SKU có thể có leading zero, prefix chữ. Chương trình phải chuẩn hóa kiểu ở ranh giới app-DB."

### Phòng ngừa và monitoring
- Bật {{pg_stat_statements}} và theo dõi {{total_exec_time}} theo queryid; cảnh báo khi truy vấn trên bảng lớn chọn Seq Scan hoặc {{Rows Removed by Filter}} cao so với dòng trả về.
- Bật {{auto_explain}} với {{auto_explain.log_min_duration = 500}}; cảnh báo khi plan đổi từ {{Bitmap Index Scan}} sang {{Seq Scan}}.
- Kiểm tra kiểu tham số khi viết {{PreparedStatement}}: mã SKU, barcode, số điện thoại, mã số thuế đều phải bind String, không phải numeric.

> Senior tip: **Implicit cast + OR là "cặp giết index" chết người**. Một cast phá index đơn lẻ, hai cast phá cả BitmapOr. Khi EXPLAIN thấy Seq Scan dù có index, hãy hỏi ngay: "Điều kiện WHERE có ép kiểu cột không?" — đây là nguyên nhân phổ biến thứ hai sau statistics cũ. Quy tắc vàng: **ép kiểu ở vế tham số, không ở vế cột**. Và với OR, hãy đảm bảo TẤT CẢ vế đều khớp index (không ép kiểu, không hàm, không biểu thức).`,
  rubric: [
    'Chỉ đúng nguyên nhân: tham số numeric khiến PostgreSQL ép CẢ HAI CỘT varchar sang numeric, Filter có ::numeric trên cả sku và barcode -> BitmapOr không dùng được -> Seq Scan',
    'Dẫn chứng đúng: so sánh hai EXPLAIN (tham số numeric -> Seq Scan 3877 ms; cast tham số varchar -> BitmapOr + 2 Bitmap Index Scan 0,43 ms), chỉ ra dòng Filter có ::numeric trên cả 2 cột',
    'Sửa đúng: bind tham số String hoặc CAST vế tham số ::varchar, không đổi kiểu cột, giải thích tại sao không đổi cột sang numeric',
    'Giải thích đúng cơ chế BitmapOr: yêu cầu mỗi nhánh có index condition khớp, ép kiểu cột làm mất khớp',
    'Có monitoring/phòng ngừa: pg_stat_statements, auto_explain, quy tắc review kiểu tham số mã SKU/barcode',
  ],
  tags: ['postgresql', 'index', 'implicit-cast', 'or-condition', 'bitmap-or', 'seq-scan', 'bitmap-index-scan'],
},
{
  id: 'lab-sql-056',
  category: 'sql',
  title: 'CREATE INDEX CONCURRENTLY trong transaction Flyway bị abort: migration lặp vô tận',
  level: 'senior',
  scenario: `**Bối cảnh.** Hệ thống **ShopMart** (Spring Boot 3.3, Flyway 10.x, PostgreSQL 15.6 trên RDS, 8 vCPU / 64 GB RAM) chạy migration tự động khi deploy. Bảng {{orders}} có **28.412.905 dòng** (~4,1 GB dữ liệu + 2,8 GB index). DBA thêm migration tạo index phục vụ báo cáo:
  ~~~sql
  CREATE INDEX CONCURRENTLY idx_orders_status_created ON orders (status, created_at DESC);
  ~~~
  Migration chạy trong Flyway (mặc định bọc mỗi migration trong **một transaction**).

  **Triệu chứng (14/03/2026, 14:02).** Deploy bản v2.14.0. Migration **bị lỗi ngay lập tức**:
  ~~~
  ERROR: CREATE INDEX CONCURRENTLY cannot run inside a transaction block
  ~~~
  Flyway đánh dấu migration **failed**. Team fix code, deploy lại v2.14.1 — migration chạy lại, lại bị lỗi tương tự. Lặp lại 3 lần, mỗi lần Flyway rollback transaction, connection pool bị căng. DBA phải can thiệp thủ công: chạy index bằng psql ngoài transaction, rồi {{flyway repair}}.

  **Việc bạn có.** Ba artifact: log Flyway, snapshot pg_locks lúc migration chạy, và script migration. Hãy giải thích tại sao CREATE INDEX CONCURRENTLY không chạy trong transaction, tại sao Flyway mặc định bọc transaction gây lỗi, và quy trình an toàn để tạo index CONCURRENTLY trên production.

  **Điểm mới so với lab-sql-011/017/040/050:** Tập trung vào **Flyway transaction wrapping** conflict với **CONCURRENTLY**, không phải ALTER TABLE. Lỗi "cannot run inside a transaction block" là đặc trưng, không phải lock wait.`,
  artifacts: [
    {
      name: 'flyway-migration-error.log',
      lang: 'text',
      content: `2026-03-14 14:02:00.012 INFO  [main] o.f.core.internal.command.DbMigrate : Migrating schema "public" to version "47 - add index for report"
2026-03-14 14:02:00.015 INFO  [main] o.f.core.internal.sqlscript.DefaultSqlScriptExecutor : Executing SQL: CREATE INDEX CONCURRENTLY idx_orders_status_created ON orders (status, created_at DESC)
2026-03-14 14:02:00.016 ERROR [main] o.f.core.internal.command.DbMigrate : Migration of schema "public" to version "47" failed! Please restore backups...
2026-03-14 14:02:00.017 ERROR [main] o.f.core.internal.command.DbMigrate : SQL State  : 0A000 --- Error Code : 0 --- Message  : CREATE INDEX CONCURRENTLY cannot run inside a transaction block
2026-03-14 14:02:00.018 ERROR [main] o.f.core.internal.command.DbMigrate : SQL State  : 0A000 --- Error Code : 0 --- Message  : CREATE INDEX CONCURRENTLY cannot run inside a transaction block
-- Flyway 10.x mặc định: spring.flyway.out-of-order=false, spring.flyway.validate-on-migrate=true
-- Mỗi migration chạy trong MỘT transaction (BEGIN ... COMMIT/ROLLBACK).
-- CREATE INDEX CONCURRENTLY yêu cầu KHÔNG trong transaction.
2026-03-14 14:02:00.019 WARN  [main] o.f.core.internal.command.DbMigrate : Rolling back transaction...`,
    },
    {
      name: 'pg-locks-flyway.txt',
      lang: 'text',
      content: `-- 2026-03-14 14:02:00 +07, RDS shopmart-primary
-- Migration V47 chạy, Flyway đang trong transaction (BEGIN đã chạy)
shopmart=# SELECT pid, state, wait_event_type, wait_event, left(query, 80) AS query
FROM pg_stat_activity
WHERE datname = 'shopmart' AND backend_type = 'client backend' AND query LIKE '%CREATE INDEX CONCURRENTLY%';
  pid  | state  | wait_event_type | wait_event |                            query
-------+--------+-----------------+------------+--------------------------------------------------------------
  31245 | active |                 |            | CREATE INDEX CONCURRENTLY idx_orders_status_created ON orders
-- Không có lock wait vì câu lệnh lỗi ngay trước khi lấy lock.
-- Transaction Flyway đang mở (BEGIN) -> CREATE INDEX CONCURRENTLY thấy đang trong transaction block -> báo lỗi 0A000.`,
    },
    {
      name: 'migration-script.sql',
      lang: 'text',
      content: `-- V47__add_index_for_report.sql (Flyway)
-- Chạy tự động khi deploy qua Spring Boot
CREATE INDEX CONCURRENTLY idx_orders_status_created ON orders (status, created_at DESC);
-- Flyway bọc câu này trong: BEGIN; ... COMMIT;
-- Lỗi: CREATE INDEX CONCURRENTLY không được phép trong transaction block.`,
    },
  ],
  questions: [
    'Tại sao CREATE INDEX CONCURRENTLY báo lỗi "cannot run inside a transaction block"? Giải thích cơ chế PostgreSQL yêu cầu.',
    'Flyway mặc định bọc migration trong transaction gây ra lỗi này. Có những cách nào để chạy CREATE INDEX CONCURRENTLY qua Flyway an toàn?',
    'Nếu đã deploy lỗi 3 lần, migration table Flyway bị failed. Làm sao để khôi phục (flyway repair) và chạy lại index an toàn?',
  ],
  hints: [
    'CREATE INDEX CONCURRENTLY cần 2 pass quét bảng, giữa 2 pass không giữ lock mạnh -> PostgreSQL cấm nó trong transaction vì nếu rollback thì index ở trạng thái bất nhất quán.',
    'Flyway: (1) spring.flyway.schemas config, (2) callback afterMigrate chạy psql riêng, (3) tách file migration CONCURRENTLY và chạy thủ công, (4) Flyway 8+ hỗ trợ executeInTransaction=false cho migration riêng.',
    'flyway repair: xóa record failed trong flyway_schema_history, sau đó chạy index bằng psql (không transaction), rồi flyway migrate tiếp.',
  ],
  answer: `**Tóm tắt:** Migration Flyway chạy {{CREATE INDEX CONCURRENTLY}} trong transaction (Flyway mặc định bọc mỗi migration trong BEGIN...COMMIT). PostgreSQL cấm CONCURRENTLY trong transaction vì index được xây dựng 2 pass, giữa 2 pass không giữ lock mạnh — nếu transaction rollback, index sẽ ở trạng thái hỏng (INVALID) không thể dọn. Lỗi {{0A000}} xảy ra ngay lập tức. Sửa: tách migration CONCURRENTLY ra file riêng với {{executeInTransaction=false}} (Flyway 8+) hoặc chạy thủ công bằng psql, sau đó {{flyway repair}} để bỏ qua version đã failed.

### Kiến thức nền: tại sao CONCURRENTLY cấm trong transaction
{{CREATE INDEX CONCURRENTLY}} xây dựng index trong 2 giai đoạn: (1) quét bảng lấy dữ liệu, (2) ghi index. Giữa 2 giai đoạn không giữ {{AccessExclusiveLock}} để cho phép ghi đồng thời. Nếu chạy trong transaction và bị rollback giữa chừng, index đã tạo một phần không thể rollback sạch (không có WAL cho build index) -> PostgreSQL cấm triệt để, ném lỗi {{0A000}} ngay khi thấy đang trong transaction block.

Khác với {{CREATE INDEX}} thường: nó giữ {{ShareLock}} (chặn ghi) trong toàn bộ quá trình, xong mới commit -> có thể trong transaction.

### Flyway và transaction wrapping
Flyway mặc định: mỗi file migration = một transaction. Spring Boot Flyway auto-migration chạy ngay khi ứng dụng khởi động.

| Cách chạy CONCURRENTLY qua Flyway | Ưu điểm | Nhược điểm |
|---|---|---|
| File migration riêng + {{executeInTransaction=false}} (Flyway 8+) | Tự động, không can thiệp | Cần Flyway 8+, chỉ dùng cho câu này |
| Callback {{afterMigrate}} chạy {{psql -c "CREATE INDEX CONCURRENTLY..."}} | Tách hẳn khỏi transaction Flyway | Phụ thuộc psql, cần quản lý credentials |
| Chạy thủ công psql -> {{flyway repair}} -> deploy tiếp | Kiểm soát đầy đủ | Thủ công, dễ quên |
| Tắt auto-migrate, chạy migration qua script CI/CD | Kiểm soát thứ tự, có thể tách CONCURRENTLY | Phức tạp hóa pipeline |

### Nguyên nhân gốc
1. Team thêm {{CREATE INDEX CONCURRENTLY}} vào file migration Flyway thông thường.
2. Flyway bọc câu lệnh trong transaction ({{BEGIN}} ... {{COMMIT}}).
3. PostgreSQL thấy {{CREATE INDEX CONCURRENTLY}} trong transaction block -> ném lỗi {{SQLSTATE 0A000}} ngay lập tức.
4. Flyway rollback transaction, đánh dấu version 47 **failed** trong {{flyway_schema_history}}.
5. Deploy lại v2.14.1: Flyway thấy version 47 failed -> không chạy migration mới cho đến khi repair.

### Dẫn chứng
- Artifact 1: {{ERROR: CREATE INDEX CONCURRENTLY cannot run inside a transaction block}}, {{SQL State: 0A000}}.
- Artifact 2: Migration Flyway đang trong transaction, CREATE INDEX CONCURRENTLY lỗi trước khi lấy lock.
- Artifact 3: Script migration không có cấu hình {{executeInTransaction=false}}.

### Cách sửa ngắn hạn (hôm nay)
1. **Chạy index bằng psql thủ công** (ngoài transaction):
~~~bash
psql "postgresql://user:pass@host:5432/db" -c "CREATE INDEX CONCURRENTLY idx_orders_status_created ON orders (status, created_at DESC);"
~~~
2. **Sửa Flyway history**:
~~~sql
DELETE FROM flyway_schema_history WHERE version = '47' AND success = false;
-- Hoặc: flyway repair (Flyway CLI)
~~~
3. Deploy lại ứng dụng (Flyway sẽ thấy version 47 đã được "sửa" và chạy migration tiếp).

### Cách sửa dài hạn (quy trình chuẩn)
1. **Tách migration CONCURRENTLY**: Tạo file {{V47.1__add_index_concurrently.sql}} với nội dung:
~~~sql
-- executeInTransaction=false
CREATE INDEX CONCURRENTLY idx_orders_status_created ON orders (status, created_at DESC);
~~~
Flyway 8+ đọc comment {{executeInTransaction=false}} và chạy câu này **ngoài transaction**.
2. **Nếu Flyway < 8**: Dùng callback {{afterMigrate}} trong Java:
~~~java
@Component
public class ConcurrentIndexCallback implements Callback {
    @Override
    public boolean supports(Event event, Context context) {
        return event == Event.AFTER_MIGRATE;
    }
    @Override
    public void handle(Event event, Context context) {
        // Chạy psql hoặc JDBCStatement.execute() KHÔNG trong transaction
    }
}
~~~
3. **Quy tắc review**: mọi {{CREATE INDEX CONCURRENTLY}} bắt buộc tách migration hoặc có config {{executeInTransaction=false}}. CI kiểm tra grep "CREATE INDEX CONCURRENTLY" trong file migration không có comment đó -> fail.

### Phòng ngừa và monitoring
- Alert khi {{flyway_schema_history}} có record {{success = false}}.
- Theo dõi {{pg_stat_user_indexes}}: index mới tạo có {{idx_scan = 0}} ban đầu, sau vài phút nên > 0.
- Chạy {{pg_repack}} hoặc {{REINDEX CONCURRENTLY}} nếu index bloat sau build.

> Senior tip: **Flyway + CREATE INDEX CONCURRENTLY = cặp đôi hay gặp lỗi**. Mặc định Flyway bọc transaction, CONCURRENTLY cấm transaction. Luôn nhớ: "index lớn trên bảng production -> CONCURRENTLY -> tách transaction". Nên cấu hình Flyway default {{executeInTransaction=false}} cho migration DDL, chỉ bật transaction cho DML.`,
  rubric: [
    'Chỉ đúng nguyên nhân: Flyway bọc migration trong transaction, CREATE INDEX CONCURRENTLY cấm trong transaction block (SQLSTATE 0A000), PostgreSQL yêu cầu CONCURRENTLY chạy tự do giữa 2 pass quét bảng',
    'Dẫn chứng đúng: artifact 1 lỗi 0A000, artifact 2 Flyway transaction đang mở, artifact 3 script migration không có executeInTransaction=false',
    'Đề xuất sửa đúng: chạy index bằng psql thủ công + flyway repair, hoặc tách migration với executeInTransaction=false (Flyway 8+), hoặc callback afterMigrate',
    'Có quy trình dài hạn: tách migration CONCURRENTLY, quy tắc review bắt buộc executeInTransaction=false, CI check grep',
    'Phân biệt rõ với ALTER TABLE/ADD CONSTRAINT (cần transaction) vs CREATE INDEX CONCURRENTLY (cấm transaction)',
  ],
  tags: ['postgresql', 'index', 'concurrently', 'flyway', 'transaction', 'migration', 'executeintransaction'],
},
{
  id: 'lab-sql-057',
  category: 'sql',
  title: 'OR giữa 2 cột có index: BitmapOr được chọn nhưng chậm hơn Seq Scan do combined selectivity cao',
  level: 'senior',
  scenario: `**Bối cảnh.** Hệ thống **LogiChain** (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 15.6 trên RDS, 8 vCPU / 64 GB RAM). Bảng {{shipment_event}} ghi log sự kiện vận đơn: **18.214.507 dòng** (~4,2 GB heap + 1,8 GB index). Có 2 index: {{idx_shipment_event_shipment}} trên {{shipment_id}} (cardinality 18M, gần như unique), {{idx_shipment_event_type}} trên {{event_type}} (cardinality 8: CREATED, PICKED, IN_TRANSIT, DELIVERED, FAILED, RETURNED, CANCELLED, EXCEPTION). Endpoint tìm sự kiện: {{WHERE shipment_id = ? OR event_type = 'EXCEPTION'}}.

  **Triệu chứng (14/03/2026, 10:15).** p95 endpoint nhảy từ 40 ms lên **2,8 giây**, CPU RDS từ 15% lên 88%. EXPLAIN cho thấy planner chọn **BitmapOr** (gom Bitmap Index Scan từ 2 index) nhưng thực tế chậm hơn Seq Scan nhiều. DBA nghĩ "BitmapOr chắc chắn nhanh hơn Seq Scan" — thực tế combined selectivity quá cao (OR gom ~40% bảng).

  **Việc bạn có.** Ba artifact: EXPLAIN ANALYZE của câu OR (BitmapOr), EXPLAIN ANALYZE của Seq Scan ép bằng {{enable_bitmapscan = off}}, và thống kê cột. Hãy giải thích tại sao BitmapOr lại chậm, khi nào OR nên dùng Seq Scan, và cách viết lại an toàn.

  **Điểm mới so với lab-sql-041/055:** Tập trung vào **BitmapOr được chọn nhưng kém hiệu quả hơn Seq Scan** do selectivity cao, không phải index không dùng. Planner chọn BitmapOr vì ước lượng chi phí thấp hơn, nhưng chi phí thực tế (random I/O + heap fetch) cao hơn đọc tuần tự.`,
  artifacts: [
    {
      name: 'explain-bitmapor-slow.txt',
      lang: 'text',
      content: `-- 2026-03-14 10:16:02 +07, RDS logichain-primary (PostgreSQL 15.6)
logichain=# EXPLAIN (ANALYZE, BUFFERS)
SELECT id, shipment_id, event_type, created_at, detail
FROM shipment_event
WHERE shipment_id = 's-88990'::uuid
   OR event_type = 'EXCEPTION';
                                                           QUERY PLAN
--------------------------------------------------------------------------------------------------------------------------------------
 Limit  (cost=124.56..124.60 rows=50 width=80) (actual time=2841.112..2841.118 rows=50 loops=1)
   Buffers: shared hit=1894320 read=1442
   ->  Bitmap Heap Scan on shipment_event  (cost=124.56..3841521.44 rows=7285920 width=80) (actual time=0.041..2840.902 rows=7285920 loops=1)
         Recheck Cond: ((shipment_id = 's-88990'::uuid) OR (event_type = 'EXCEPTION'::varchar))
         Heap Fetches: 7285920
         Buffers: shared hit=1894320 read=1442
         ->  BitmapOr  (cost=124.56..124.56 rows=7285920 width=0) (actual time=412.301..412.301 rows=7285920 loops=1)
               ->  Bitmap Index Scan on idx_shipment_event_shipment  (cost=0.00..62.28 rows=1 width=0) (actual time=0.121..0.121 rows=1 loops=1)
                     Index Cond: (shipment_id = 's-88990'::uuid)
               ->  Bitmap Index Scan on idx_shipment_event_type  (cost=0.00..62.28 rows=7285920 width=0) (actual time=412.180..412.180 rows=7285920 loops=1)
                     Index Cond: (event_type = 'EXCEPTION'::varchar)
 Planning Time: 0.284 ms
 Execution Time: 2841.451 ms
 -- BitmapOr gom 2 index: shipment_id (1 dòng) + event_type='EXCEPTION' (7.285.920 dòng).
 -- Heap Fetches: 7.285.920 (random I/O đọc heap từng dòng).`,
    },
    {
      name: 'explain-seqscan-forced.txt',
      lang: 'text',
      content: `-- 2026-03-14 10:18:00 +07, ép planner dùng Seq Scan
logichain=# SET enable_bitmapscan = off;
logichain=# EXPLAIN (ANALYZE, BUFFERS)
SELECT id, shipment_id, event_type, created_at, detail
FROM shipment_event
WHERE shipment_id = 's-88990'::uuid
   OR event_type = 'EXCEPTION';
                                                           QUERY PLAN
--------------------------------------------------------------------------------------------------------------------------------------
 Seq Scan on shipment_event  (cost=0.00..3841521.44 rows=7285920 width=80) (actual time=0.021..1124.567 rows=7285920 loops=1)
   Filter: ((shipment_id = 's-88990'::uuid) OR (event_type = 'EXCEPTION'::varchar))
   Rows Removed by Filter: 10928587
   Buffers: shared hit=1245210 read=0
 Planning Time: 0.212 ms
 Execution Time: 1125.212 ms
 -- Seq Scan: 1.125 giây (đọc tuần tự, không random I/O), nhanh hơn BitmapOr 2.8 giây gấp 2.5 lần.`,
    },
    {
      name: 'stats-shipment-event.txt',
      lang: 'text',
      content: `-- 2026-03-14 10:20:00 +07
logichain=# SELECT relname, n_live_tup, n_dead_tup FROM pg_stat_user_tables WHERE relname = 'shipment_event';
  relname      | n_live_tup | n_dead_tup
---------------+------------+------------
 shipment_event | 18214507   | 120442

logichain=# SELECT attname, n_distinct, most_common_vals, most_common_freqs
FROM pg_stats WHERE tablename = 'shipment_event' AND attname = 'event_type';
  attname    | n_distinct |          most_common_vals          |       most_common_freqs
--------------+------------+----------------------------------+--------------------------
 event_type   |          8 | {DELIVERED, IN_TRANSIT, CREATED, PICKED, FAILED, CANCELLED, RETURNED, EXCEPTION} | {0.35,0.25,0.15,0.12,0.06,0.04,0.02,0.01}
-- EXCEPTION chiếm 1% = 182.145 dòng. Nhưng planner ước lượng rows cho EXCEPTION = 7.285.920 (lệch lớn do statistics cũ?).
-- shipment_id near-unique, EXCEPTION = 1% -> OR gom ~40% bảng (7.285.920 / 18.214.507).
-- Planner chọn BitmapOr vì ước lượng chi phí < Seq Scan, nhưng random I/O 7.2M heap fetches chậm hơn sequential scan.`,
    },
  ],
  questions: [
    'Tại sao planner chọn BitmapOr (ước lượng chi phí thấp hơn) nhưng thực tế chậm hơn Seq Scan gấp 2.5 lần? Chỉ ra bằng Heap Fetches và Buffers.',
    'Khi nào OR giữa 2 cột nên dùng Seq Scan thay vì BitmapOr? Giải thích ngưỡng selectivity và chi phí random I/O vs sequential scan.',
    'Bạn sửa thế nào để query nhanh và ổn định? So sánh: (1) UNION ALL tách 2 nhánh + LIMIT push down, (2) partial index trên event_type = EXCEPTION, (3) materialized view cho EXCEPTION events.',
  ],
  hints: [
    'BitmapOr gom TID từ 2 index -> sort TID -> random I/O đọc heap (Heap Fetches). Với 7.2M dòng, random I/O chậm hơn sequential scan 30-50%.',
    'Planner ước lượng chi phí dựa trên cost model: seq_page_cost=1.0, random_page_cost=4.0 (mặc định). Nhưng nếu dữ liệu trong shared_buffers, random_page_cost thực tế thấp hơn -> planner ưu tiên BitmapOr sai.',
    'UNION ALL: nhánh 1 (shipment_id) dùng Index Scan 1 dòng, nhánh 2 (event_type=EXCEPTION) dùng Index Scan + LIMIT. BitmapOr ép gom tất cả rồi mới LIMIT.',
  ],
  answer: `**Tóm tắt:** Query {{WHERE shipment_id = ? OR event_type = 'EXCEPTION'}} dùng **BitmapOr** gom 2 index: shipment_id (1 dòng) + event_type='EXCEPTION' (7.285.920 dòng = 40% bảng). BitmapOr phải fetch 7.285.920 heap tuple (random I/O) -> **2.841 ms**. Ép planner dùng **Seq Scan** ({{SET enable_bitmapscan = off}}) chỉ **1.125 ms** (sequential I/O nhanh hơn). Nguyên nhân: combined selectivity cao (~40% bảng), random_page_cost mặc định 4.0 làm planner ưu tiên BitmapOr, nhưng random I/O thực tế chậm hơn sequential scan. Sửa: {{UNION ALL}} tách 2 nhánh (mỗi nhánh LIMIT 50), hoặc partial index {{WHERE event_type = 'EXCEPTION'}}.

### Kiến thức nền: BitmapOr vs Seq Scan — khi nào cái nào nhanh
**BitmapOr**: gom TID (tuple ID) từ nhiều index -> sort TID -> đọc heap theo TID (random I/O). Phù hợp khi **tổng số dòng khớp nhỏ** (selectivity < 5-10%). Chi phí: index scan + sort TID + random heap fetches.
**Seq Scan**: đọc tuần tự mọi page của bảng (sequential I/O). Phù hợp khi **selectivity cao** (> 10-20%) hoặc bảng nhỏ. Chi phí: sequential I/O, không sort, không random fetch.

PostgreSQL cost model: {{seq_page_cost = 1.0}}, {{random_page_cost = 4.0}} (mặc định). Planner tính: BitmapOr cost = index_cost + sort_cost + random_page_cost * heap_fetches. Với 7.2M heap fetches, cost ước lượng vẫn thấp hơn Seq Scan vì planner cho rằng index selectivity cao. Nhưng thực tế:
- Nếu dữ liệu không trong shared_buffers: random I/O đĩa chậm hơn sequential 10-50x.
- Nếu trong shared_buffers: random_page_cost thực tế ~1.0-1.5, planner quá bi quan (dùng 4.0) -> chọn BitmapOr khi Seq Scan nhanh hơn.

### Nguyên nhân gốc, từng bước
1. Cột {{event_type}} có giá trị {{EXCEPTION}} chiếm 1% (statistics: most_common_freqs = 0.01). Nhưng planner ước lượng rows cho EXCEPTION = 7.285.920 (lệch do statistics cũ hoặc parameter binding).
2. {{shipment_id}} near-unique (1 dòng). OR gom 2 điều kiện -> combined selectivity ước lượng ~40% bảng (7.285.920 / 18.214.507).
3. Planner chọn **BitmapOr** vì cost model thấy index scan + random fetches rẻ hơn Seq Scan toàn bảng (theo cost model mặc định).
4. Thực thi: Bitmap Index Scan event_type trả 7.285.920 TID -> sort TID -> **Heap Fetches: 7.285.920** (random I/O đọc heap từng dòng). {{Buffers: shared hit=1894320}}.
5. Ép Seq Scan: đọc tuần tự 18.2M dòng, sequential I/O, **Execution Time: 1.125 s** (nhanh 2.5 lần).

### Dẫn chứng
- Artifact 1: **BitmapOr** -> **Bitmap Heap Scan**, **Heap Fetches: 7285920**, **Execution Time: 2841.451 ms**.
- Artifact 2: **Seq Scan** ({{enable_bitmapscan = off}}) -> **Execution Time: 1125.212 ms**, nhanh 2.5 lần.
- Artifact 3: {{event_type}} MCV có EXCEPTION freq 0.01 (1%), nhưng planner ước lượng 7.2M (40%) — statistics lệch hoặc parameter binding làm mất MCV.

### Cách sửa ngắn hạn (hôm nay)
1. **UNION ALL + LIMIT push down** (khuyên dùng):
~~~sql
SELECT * FROM (
  SELECT id, shipment_id, event_type, created_at, detail
  FROM shipment_event
  WHERE shipment_id = $1
  LIMIT 50
  UNION ALL
  SELECT id, shipment_id, event_type, created_at, detail
  FROM shipment_event
  WHERE event_type = 'EXCEPTION'
  LIMIT 50
) sub
ORDER BY created_at DESC
LIMIT 50;
~~~
PostgreSQL 14+ push LIMIT vào mỗi nhánh của Append -> nhánh 1 Index Scan 1 dòng, nhánh 2 Index Scan 50 dòng, không Heap Fetches 7.2M.

2. **Partial index** cho EXCEPTION (nếu query thường lọc EXCEPTION):
~~~sql
CREATE INDEX CONCURRENTLY idx_shipment_event_exception
  ON shipment_event (shipment_id, created_at DESC)
  WHERE event_type = 'EXCEPTION';
~~~
Index chỉ chứa 182k dòng (1%), nhẹ, query {{WHERE event_type = 'EXCEPTION'}} dùng index này.

3. **Materialized view** cho EXCEPTION events (refresh định kỳ), dashboard đọc view này.

### Cách sửa dài hạn
- **Cập nhật statistics**: {{ANALYZE shipment_event}} để planner có MCV đúng.
- **Tune random_page_cost**: nếu workload chủ yếu trong RAM, {{SET random_page_cost = 1.5}} (hoặc 1.1 cho SSD/NVMe) cho planner đánh giá đúng chi phí random I/O.
- **Extended statistics**: {{CREATE STATISTICS ... (dependencies) ON shipment_id, event_type FROM shipment_event;}} nếu 2 cột có tương quan.
- **Materialized view** cho event_type hiếm (EXCEPTION, FAILED) refresh 5 phút.

### Phòng ngừa và monitoring
- Alert khi query có **Heap Fetches > 100.000** và **Execution Time > 1 giây** — dấu hiệu BitmapOr kém hiệu quả.
- Auto_explain với {{log_analyze = on}}: soi tỉ lệ **Heap Fetches / Rows Returned > 1000**.
- Dashboard: so sánh EXPLAIN ANALYZE với {{enable_bitmapscan = on/off}} cho query OR quan trọng.

> Senior tip: **BitmapOr không phải thần thánh cho mọi OR**. Với combined selectivity > 10-20%, Seq Scan thường nhanh hơn nhờ sequential I/O. Planner dùng cost model (random_page_cost=4.0) nhưng thực tế trên SSD/NVMe hoặc shared_buffers lớn, random I/O không chậm gấp 4 lần sequential. Luôn test {{enable_bitmapscan = off}} để so sánh. Và nhớ: **UNION ALL + LIMIT push down** là pattern chuẩn cho OR trên bảng lớn — nó tách logic, cho phép planner tối ưu từng nhánh riêng, tránh gom TID khổng lồ.`,
  rubric: [
    'Chỉ đúng nguyên nhân: BitmapOr gom 7.2M TID từ index event_type=EXCEPTION -> Heap Fetches 7.2M (random I/O) chậm hơn Seq Scan sequential I/O',
    'Dẫn chứng đúng: artifact 1 Heap Fetches 7285920, Execution Time 2841 ms; artifact 2 Seq Scan 1125 ms; artifact 3 combined selectivity ~40%, MCV EXCEPTION 1% nhưng planner ước lượng 40%',
    'Giải thích đúng ngưỡng selectivity: BitmapOr tốt khi < 5-10%, Seq Scan tốt khi > 10-20%, cost model random_page_cost=4.0 vs thực tế SSD/RAM',
    'Đề xuất sửa đúng: UNION ALL + LIMIT push down (mỗi nhánh LIMIT 50), partial index WHERE event_type=EXCEPTION, materialized view, tune random_page_cost',
    'Có monitoring/phòng ngừa: alert Heap Fetches > 100k, auto_explain log_analyze, so sánh enable_bitmapscan on/off',
  ],
  tags: ['postgresql', 'index', 'bitmap-or', 'or-condition', 'seq-scan', 'random-io', 'union-all', 'partial-index'],
},
{id:'lab-sql-058',category:'sql',title:'Index trên phone không dùng vì tham số numeric ép kiểu ngầm',level:'senior',scenario:`**Bối cảnh.** Service xác thực OTP cho app ngân hàng **PayVault** (Spring Boot 3.3, PostgreSQL 15.6 trên RDS). Bảng {{user_account}} có 6.800.000 dòng, index B-tree trên {{phone}} kiểu {{varchar(20)}}. Endpoint {{POST /api/v1/auth/otp}} nhận OTP theo số điện thoại; JDBC driver nhận tham số là {{Long}} (số điện thoại parse thành số) và query {{WHERE phone = ?}}. Latency từ 12 ms lên 2,8 s trong giờ cao điểm, CPU RDS 95%.`,artifacts:[{name:'explain-1.txt',lang:'text',content:`EXPLAIN (ANALYZE, BUFFERS): SELECT id, status FROM user_account WHERE phone = 84901234567;
Seq Scan on user_account (actual time=0.03..2814.6 rows=1 loops=1)
Rows Removed by Filter: 6799999
shared hit=12400 read=55200
Planning Time=0.3 ms
Execution Time=2815.0 ms
Index: CREATE INDEX user_account_phone_idx ON user_account(phone);
phone column type: character varying(20)
Parameter type inferred by JDBC: bigint`},{name:'explain-2.txt',lang:'text',content:`EXPLAIN (ANALYZE, BUFFERS): SELECT id, status FROM user_account WHERE phone = '84901234567';
Index Scan using user_account_phone_idx on user_account (actual time=0.05..0.09 rows=1 loops=1)
Index Cond: ((phone)::text = '84901234567'::text)
shared hit=4 read=0
Planning Time=0.2 ms
Execution Time=0.12 ms
Rows: 1`}],questions:['Vì sao index không dùng ở explain-1 và vì sao PostgreSQL lại cho phép so sánh varchar với bigint?','Sửa ở tầng ứng dụng/JDBC như thế nào và kiểm tra lại bằng EXPLAIN ANALYZE?'],hints:['PostgreSQL ép kiểu ngầm theo assignment coercion: varchar -> numeric/bigint nếu cột là text và tham số là số.','Predicate thực thi là {{phone::numeric = $1}} (hoặc bigint), biến đổi cột nên index B-tree trên varchar không khớp.','Bind tham số đúng kiểu text/varchar, đừng parse số điện thoại thành Long.'],answer:`**Tóm tắt:** JDBC bind tham số {{Long}} làm PostgreSQL ngầm ép cột {{phone}} (varchar) thành số để so sánh, predicate thực thi {{phone::numeric = $1}} biến đổi cột nên B-tree trên varchar không khớp → Seq Scan 6,8 triệu dòng, 2,8 s. Bind đúng {{String}} giữ predicate sargable và Index Scan 0,12 ms.
### Bằng chứng
explain-1: Seq Scan, Rows Removed by Filter 6.799.999, read 55.200 buffer, Execution Time 2.815 ms. explain-2 với tham số chuỗi: Index Scan, shared hit 4, 0,12 ms.
### Vì sao PostgreSQL cho phép
PostgreSQL có implicit cast từ varchar sang numeric/bigint trong ngữ cảnh so sánh (assignment coercion). Khi một vế là text và vế kia là số, planner chèn cast lên cột để types khớp, làm predicate không còn "cột = hằng số" nữa. Index B-tree lưu key theo kiểu varchar; biểu thức {{phone::numeric}} là biểu thức khác, nên planner không dùng index.
### Khắc phục
- Ở ứng dụng: giữ phone là String, không parse thành Long/BigInteger; bind JDBC với {{setString}} hoặc JPA {{@Param}} kiểu String.
- Kiểm tra {{pg_stat_statements}} và EXPLAIN ANALYZE để thấy kiểu tham số; nếu driver suy luận sai, ép kiểu rõ ràng trong SQL: {{WHERE phone = CAST(? AS varchar)}} hoặc {{WHERE phone = ?::text}}.
- Thêm constraint/check để phone luôn là chuỗi chữ số; cân nhắc domain type.
- Nếu cần tìm theo số đã chuẩn hóa (bỏ dấu +, khoảng trắng), tạo expression index đúng biểu thức và query đúng biểu thức đó (như lab-sql-006).
### Phòng ngừa
- Code review: cột text không được so sánh với tham số số; test integration với EXPLAIN.
- Monitoring: alert query có Seq Scan trên bảng > 1M dòng và Execution Time > 1 s; theo dõi {{shared read}}.
- Tránh implicit cast ở mọi predicate (date, uuid, numeric) để giữ index.
> Senior tip: Bug này thường xuất hiện khi refactor "phone parse thành Long cho tiện validate". Index có sẵn nhưng predicate đã đổi kiểu; luôn kiểm tra kiểu bind, không chỉ tên cột.`,rubric:['Nhận đúng implicit cast varchar->numeric làm mất index','Dẫn chứng explain-1 Seq Scan vs explain-2 Index Scan','Đề xuất bind tham số đúng kiểu text/String','Nêu kiểm tra pg_stat_statements/EXPLAIN và cast rõ ràng','Có monitoring/phòng ngừa implicit cast'],tags:['postgresql','index','implicit-cast','jdbc','sargable']},
{id:'lab-sql-059',category:'sql',title:'Deadlock giữa 2 transaction cập nhật số dư theo thứ tự khác nhau',level:'senior',scenario:`**Bối cảnh.** Service ví điện tử **WalletX** (Spring Boot 3.3, PostgreSQL 15.6 trên RDS) xử lý chuyển tiền giữa 2 ví. Hai request đồng thời: T1 chuyển 500k từ ví 101 sang 202 (khóa 101 rồi 202); T2 chuyển 300k từ ví 202 sang 101 (khóa 202 rồi 101). Một transaction bị PostgreSQL hủy với SQLSTATE 40P01, số dư có thể lệch nếu ứng dụng không retry đúng.`,artifacts:[{name:'postgresql-2026-11-03.log',lang:'text',content:`2026-11-03 14:22:18.112 +07 [22104] ERROR: deadlock detected
2026-11-03 14:22:18.112 +07 [22104] DETAIL: Process 22104 waits for ShareLock on transaction 104857; blocked by process 22119.
Process 22119 waits for ShareLock on transaction 104858; blocked by process 22104.
Process 22104: UPDATE wallet SET balance = balance - 500000 WHERE id = 202
Process 22119: UPDATE wallet SET balance = balance - 300000 WHERE id = 101
2026-11-03 14:22:18.112 +07 [22104] HINT: See server log for query details.
T1 pid=22104: first UPDATE wallet id=101 then id=202; T2 pid=22119: first UPDATE wallet id=202 then id=101; deadlock_timeout=1s.`},{name:'wallet-tx.log',lang:'text',content:`2026-11-03 14:22:18.115 +07 tx=TX-9001 status=ABORTED reason=deadlock sqlstate=40P01
2026-11-03 14:22:18.116 +07 tx=TX-9002 status=COMMITTED balance_101=... balance_202=...
retry policy: max 3, backoff 50/100/200ms with jitter; only retry on SQLSTATE 40P01/40001
idempotency key: transfer_id UUID stored in wallet_transfer ledger (unique)`}],questions:['Dựng wait-for cycle từ log và giải thích vì sao deadlock detector chọn victim.','Sửa thứ tự khóa và retry/idempotency như thế nào để không mất tiền?'],hints:['T1 giữ 101 chờ 202, T2 giữ 202 chờ 101.','PostgreSQL chọn victim sau deadlock_timeout; transaction bị hủy phải retry toàn bộ, không retry từng câu.','Idempotency key đảm bảo retry không trừ tiền hai lần.'],answer:`**Tóm tắt:** T1 giữ khóa ví 101 chờ 202, T2 giữ 202 chờ 101 tạo chu trình deadlock; PostgreSQL phát hiện sau 1 s và hủy một transaction (SQLSTATE 40P01). Sửa bằng khóa theo thứ tự id tăng dần cho mọi chuyển tiền + retry toàn transaction có idempotency key.
### Bằng chứng
Log: pid 22104 chờ transaction 104857 của 22119; pid 22119 chờ 104858 của 22104; câu UPDATE ngược chiều (22104 update 202, 22119 update 101). wallet-tx.log: TX-9001 ABORTED 40P01, retry policy max 3 với backoff, idempotency key transfer_id.
### Khắc phục
- Mọi luồng cập nhật nhiều ví khóa theo thứ tự id tăng dần trong cùng transaction: {{SELECT ... FROM wallet WHERE id IN (...) ORDER BY id FOR UPDATE}}.
- Bắt SQLSTATE 40P01/40001 và retry toàn transaction (không retry từng câu giữa transaction đã aborted) với backoff + jitter, giới hạn số lần.
- Idempotency: lưu transfer_id (UUID) trong bảng wallet_transfer với unique constraint; retry kiểm tra đã tồn tại thì trả kết quả cũ, tránh trừ tiền hai lần.
- Giữ transaction ngắn, index id, theo dõi deadlock rate và lock wait time.
### Phòng ngừa
- Kiểm thử tải đồng thời hai chiều chuyển tiền; chaos test retry.
- Monitoring: alert deadlock count > ngưỡng, lock wait > 200 ms; log idempotency duplicate.
- Không trộn thứ tự khóa giữa các code path (ví dụ batch job khóa theo created_at khác với API khóa theo id).
> Senior tip: Deadlock không phải lỗi dữ liệu mà là lỗi thứ tự tài nguyên; idempotency + retry toàn transaction là bắt buộc cho ví tiền, không chỉ "thử lại câu UPDATE".`,rubric:['Dựng đúng chu trình 22104↔22119 theo transaction IDs','Nêu deadlock detector hủy transaction 40P01','Đề xuất khóa theo thứ tự id tăng dần','Retry toàn transaction + idempotency key','Có monitoring/phòng ngừa'],tags:['postgresql','deadlock','locking','wallet','idempotency']},
{id:'lab-sql-060',category:'sql',title:'Partitioned table stale statistics gây Nested Loop sai (ước lượng 120 dòng, thực tế 1,8M)',level:'senior',scenario:`**Bối cảnh.** Hệ thống **OrderFlow** (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 16.2 trên RDS, 16 vCPU / 128 GB RAM). Bảng **order_line** được partition theo RANGE trên {{created_at}} (1 partition/tháng, 36 partitions, tổng **42.300.000 dòng**, ~18 GB heap + 9 GB index). Bảng **product** 2.100.000 dòng. Query join đơn hàng - sản phẩm lọc theo {{order_line.created_at}} (tháng hiện tại) và {{product.category_id}}. Index: {{idx_order_line_product}} trên {{product_id}}, {{idx_order_line_created}} trên {{created_at}}, {{idx_product_category}} trên {{category_id}}.

**Triệu chứng (12/03/2026, 08:45).** p95 query nhảy từ 45 ms lên **12,4 giây**, CPU RDS 89%. EXPLAIN ANALYZE cho thấy planner chọn **Nested Loop** với {{order_line}} làm outer (ước lượng **120 rows**), scan {{product}} bằng Index Scan. Thực tế {{order_line}} trả **1.824.567 dòng** (partition tháng hiện tại), Nested Loop lặp 1.8M lần -> **Execution Time 12.415 ms**. Statistics partition cha {{order_line}} đã **stale 3 tuần** (chưa ANALYZE sau bulk load tháng trước).

**Việc bạn có.** Ba artifact: EXPLAIN ANALYZE của câu join chậm, {{pg_stat_user_tables}} + {{pg_stats}} cho partition cha và con, log ứng dụng. Hãy chỉ ra vì sao planner ước lượng sai, tại sao Nested Loop được chọn, và cách khắc phục.`,artifacts:[{name:'explain-join-slow.txt',lang:'text',content:`-- 2026-03-12 08:46:10 +07, RDS orderflow-primary (PostgreSQL 16.2)
-- Query: join order_line (partition tháng 03/2026) + product lọc category_id=10
orderflow=# EXPLAIN (ANALYZE, BUFFERS)
SELECT ol.id, ol.order_id, ol.product_id, ol.qty, ol.price, p.name, p.category_id
FROM order_line ol
JOIN product p ON p.id = ol.product_id
WHERE ol.created_at >= '2026-03-01' AND ol.created_at < '2026-04-01'
  AND p.category_id = 10;
                                                          QUERY PLAN
--------------------------------------------------------------------------------------------------------------------------------------
 Nested Loop  (cost=1.12..84521.44 rows=120 width=104) (actual time=0.041..12415.682 rows=1824567 loops=1)
   Buffers: shared hit=5842104 read=12440
   ->  Append  (cost=0.56..1245.12 rows=120 width=48) (actual time=0.021..412.304 rows=1824567 loops=1)
         Subplans Removed: 35
         ->  Index Scan using order_line_202603_created_at_idx on order_line_202603 ol  (cost=0.56..1245.12 rows=120 width=48)
               Index Cond: (created_at >= '2026-03-01 00:00:00+07' AND created_at < '2026-04-01 00:00:00+07')
               Buffers: shared hit=18420 read=12440
   ->  Index Scan using product_pkey on product p  (cost=0.56..694.32 rows=1 width=56) (actual time=0.006..0.006 rows=1 loops=1824567)
         Index Cond: (id = ol.product_id)
         Filter: (category_id = 10)
         Rows Removed by Filter: 0
         Buffers: shared hit=5823684
 Planning Time: 2.145 ms
 Execution Time: 12416.821 ms
-- Planner ước lượng 120 rows cho partition order_line_202603 (dựa trên stats partition CHA stale).
-- Thực tế partition con có 1.824.567 rows. Nested Loop lặp 1.8M lần Index Scan product.`},{name:'stats-partition.txt',lang:'text',content:`-- 2026-03-12 08:50:00 +07
orderflow=# SELECT relname, n_live_tup, n_dead_tup, last_analyze, last_autoanalyze
FROM pg_stat_user_tables WHERE relname LIKE 'order_line%';
   relname        | n_live_tup | n_dead_tup |     last_analyze     |  last_autoanalyze
------------------+------------+------------+----------------------+--------------------
 order_line       |  42300000  |    12450   | 2026-02-19 03:15:00  | 2026-02-19 03:15:00  -- PARTITION CHA, stale 3 tuần
 order_line_202601|   987450   |     412    | 2026-03-01 03:15:00  | 2026-03-01 03:15:00
 order_line_202602|  1123560   |     520    | 2026-03-08 03:15:00  | 2026-03-08 03:15:00
 order_line_202603|  1824567   |     890    | 2026-03-08 03:15:00  | 2026-03-08 03:15:00  -- partition con đã analyze
 order_line_202604|         0  |       0    |                      |                      -- partition rỗng (tương lai)
 ...

orderflow=# SELECT relname, schemaname, n_live_tup, n_dead_tup
FROM pg_stat_user_tables WHERE relname = 'order_line';  -- chỉ partition cha
   relname  | schemaname | n_live_tup | n_dead_tup
------------+------------+------------+------------
 order_line | public     |  42300000  |    12450   -- tổng 36 partitions

orderflow=# SELECT tablename, attname, n_distinct, most_common_vals, most_common_freqs
FROM pg_stats WHERE tablename = 'order_line' AND attname = 'created_at';
   tablename  | attname    | n_distinct |          most_common_vals          |       most_common_freqs
--------------+------------+------------+----------------------------------+--------------------------
 order_line   | created_at |       -1.0 | {2026-01-15,2026-02-10,2026-02-20}| {0.023,0.019,0.018}  -- stats CHA cũ, không phản ánh tháng 03
-- Partition con order_line_202603 có stats riêng (n_live_tup=1824567) nhưng planner dùng stats CHA khi Append.`},{name:'app-order-slow.log',lang:'text',content:`2026-03-12 08:46:12.340 DEBUG [http-nio-8080-exec-88] o.h.SQL :
    select ol.id, ol.order_id, ol.product_id, ol.qty, ol.price, p.name, p.category_id
    from order_line ol
    join product p on p.id = ol.product_id
    where ol.created_at >= ? and ol.created_at < ? and p.category_id = ?
2026-03-12 08:46:24.755 INFO  [http-nio-8080-exec-88] c.o.OrderController :
    GET /api/v1/orders/lines?month=2026-03&category=10 -> 200 in 12418 ms
-- Pattern: mọi request lọc tháng hiện tại + category đều mất 12-13 giây.`}],questions:['Tại sao planner ước lượng 120 rows cho partition tháng 03 mà thực tế có 1,8M rows? Giải thích vai trò stats partition CHA vs CON.','Tại sao Nested Loop được chọn thay vì Hash Join? Chi phí ước lượng vs thực tế.','Sửa ngắn hạn (hôm nay) và dài hạn (tuần này) như thế nào? So sánh: ANALYZE partition cha, SET enable_nestloop=off, CTE materialized, Hash Join ép bằng join_collapse_limit.'],hints:['Planner dùng stats partition CHA (stale 3 tuần) để ước lượng cho Append, không dùng stats partition CON (đã fresh).','Nested Loop cost = outer_rows * inner_cost. Với outer=120 ước lượng, cost thấp. Thực tế outer=1.8M -> cost thực tế = 1.8M * inner_cost.','ANALYZE partition cha cập nhật n_live_tup tổng, nhưng partition con vẫn giữ stats riêng. Cần ANALYZE partition cha SAU khi partition con có dữ liệu mới.','Hash Join: build hash table inner (product filter category=10 ~210k rows) + probe outer (order_line partition 1.8M) -> sequential I/O, nhanh hơn Nested Loop random I/O.'],answer:`**Tóm tắt:** Planner ước lượng **120 rows** cho partition {{order_line_202603}} dựa trên **statistics partition CHA {{order_line}} stale 3 tuần** (chưa ANALYZE sau bulk load tháng 02-03). Thực tế partition con có **1.824.567 rows**. Planner chọn **Nested Loop** vì cost model thấy outer=120 nhỏ -> Index Scan product 120 lần rẻ hơn Hash Join. Thực tế Nested Loop lặp **1.8M lần** Index Scan product -> **12,4 giây**. Sửa: {{ANALYZE order_line}} (partition cha) ngay lập tức; dài hạn: auto_analyze threshold partition, pg_stat_clear_snapshot, monitor n_live_tup lệch.

### Nguyên nhân gốc, từng bước
1. Bảng {{order_line}} partition RANGE theo tháng. Partition cha {{order_line}} lưu **stats tổng hợp** (n_live_tup=42.3M, last_analyze=19/02). Partition con {{order_line_202603}} có **stats riêng** (n_live_tup=1.82M, last_analyze=08/03).
2. Khi planner xử lý {{Append}} (gộp 36 partitions), nó dùng **stats partition CHA** để ước lượng rows cho từng subplan. Vì stats CHA stale (cập nhật 19/02, trước khi partition 03 có dữ liệu), planner ước lượng **120 rows** cho tháng 03 (dựa trên mật độ cũ).
3. Partition con {{order_line_202603}} thực tế có **1.824.567 rows** (bulk load tháng 03). Planner không dùng stats partition con khi Append vì partition pruning đã chọn 1 partition, nhưng ước lượng rows vẫn lấy từ CHA.
4. Với outer_rows ước lượng = 120, cost Nested Loop = 120 * (Index Scan product cost ~694) = ~83k. Cost Hash Join = build hash product (category=10 ~210k rows) + probe 120 rows = cao hơn ước lượng. Planner chọn **Nested Loop**.
5. Thực thi: Append trả **1.824.567 rows** từ partition 03 -> Nested Loop lặp 1.8M lần Index Scan product -> **Heap Fetches 1.8M**, **Buffers 5.8M**, **Execution Time 12.415 ms**.

### Dẫn chứng
- Artifact 1: **Nested Loop**, **rows=120** (ước lượng), **actual rows=1824567**, **loops=1824567** trên Index Scan product, **Execution Time 12416 ms**.
- Artifact 2: Partition CHA {{order_line}} **last_analyze 19/02** (stale 3 tuần), n_live_tup=42.3M. Partition con {{order_line_202603}} n_live_tup=1.82M, last_analyze=08/03 (fresh). Stats CHA không phản ánh dữ liệu tháng 03.
- Artifact 3: App log 12.4 giây/request, pattern nhất quán.

### Cách sửa ngắn hạn (hôm nay)
1. **ANALYZE partition cha ngay**:
~~~sql
ANALYZE order_line;  -- cập nhật stats tổng hợp, planner sẽ ước lượng đúng ~1.8M cho tháng 03
~~~
Sau ANALYZE, planner chọn **Hash Join** (outer 1.8M probe hash table product 210k) -> ~400 ms.

2. **Workaround ngay nếu không ANALYZE được**: ép Hash Join
~~~sql
SET enable_nestloop = off;  -- session-level, ép planner dùng Hash Join/Merge Join
-- HOẶC dùng CTE materialized:
WITH ol AS MATERIALIZED (
  SELECT * FROM order_line
  WHERE created_at >= '2026-03-01' AND created_at < '2026-04-01'
)
SELECT ol.*, p.name, p.category_id
FROM ol JOIN product p ON p.id = ol.product_id
WHERE p.category_id = 10;
~~~

### Cách sửa dài hạn
- **Giảm auto_analyze threshold cho partition**: {{autovacuum_analyze_scale_factor = 0.01}} (mặc định 0.1) trên partition cha, {{autovacuum_analyze_threshold = 1000}} để trigger sớm khi partition con nhận dữ liệu mới.
- **pg_stat_clear_snapshot()** sau bulk load partition mới: ép planner nạp stats mới mà không cần reconnect.
- **Partition-wise join** (PostgreSQL 14+): {{enable_partitionwise_join = on}} (mặc định on) cho phép planner dùng stats partition con trực tiếp khi join. Kiểm tra {{join_collapse_limit}} đủ lớn (mặc định 8) để không collapse partition.
- **Monitoring**: alert khi {{n_live_tup partition cha}} lệch > 20% tổng {{n_live_tup partition con}} (tổng 36 partitions). Query theo dõi:
~~~sql
SELECT 'order_line' AS parent, n_live_tup FROM pg_stat_user_tables WHERE relname = 'order_line'
UNION ALL
SELECT 'sum_children', SUM(n_live_tup) FROM pg_stat_user_tables WHERE relname LIKE 'order_line\_%';
~~~

### Phòng ngừa và monitoring
- Alert khi query có **loops > 100.000** trên Nested Loop (dấu hiệu ước lượng sai).
- Dashboard: so sánh **Estimated Rows vs Actual Rows** cho query quan trọng (auto_explain log_analyze).
- Chạy {{ANALYZE}} partition cha **sau mỗi bulk load partition mới** (hook trong pipeline CDC/ETL).
- Cân nhắc **pg_repack** hoặc {{CLUSTER}} trên partition lớn để giảm random I/O nếu Hash Join vẫn chậm.

> Senior tip: **Partition table stats là "bẫy" hay gặp nhất**. Partition cha stats chỉ cập nhật khi ANALYZE cha hoặc autovacuum chạy trên cha. Bulk load partition con KHÔNG tự cập nhật stats cha. Luôn nhớ: **sau khi attach/load partition mới -> ANALYZE partition cha**. Và đừng tin auto_analyze mặc định (scale_factor=0.1) trên bảng lớn - nó trigger quá muộn. Tôi để scale_factor=0.01 cho bảng > 100M rows.`,rubric:['Chỉ đúng nguyên nhân: planner dùng stats partition CHA stale để ước lượng rows cho Append, không phản ánh dữ liệu partition CON mới','Dẫn chứng đúng: artifact 1 rows=120 ước lượng vs actual 1824567, loops=1824567; artifact 2 last_analyze CHA 19/02 vs CON 08/03','Giải thích đúng tại sao Nested Loop được chọn: cost model outer=120 rẻ hơn Hash Join','Đề xuất sửa đúng: ANALYZE partition cha ngay, SET enable_nestloop=off workaround, dài hạn giảm auto_analyze_scale_factor, pg_stat_clear_snapshot','Có monitoring/phòng ngừa: alert loops > 100k, dashboard estimated vs actual, ANALYZE sau bulk load'],tags:['postgresql','partition','statistics','nested-loop','hash-join','analyze','autoanalyze','bulk-load']},
{id:'lab-sql-061',category:'sql',title:'Prepared transaction (PREPARE TRANSACTION) quên commit giữ xmin chặn vacuum, bloat n_dead_tup',level:'senior',scenario:`**Bối cảnh.** Hệ thống thanh toán **PayLink** (Spring Boot 3.3, PostgreSQL 15.6 trên RDS, 8 vCPU / 64 GB RAM) dùng **two-phase commit (2PC)** cho giao dịch chuyển tiền liên ngân hàng qua XA transaction. Bảng {{wallet_ledger}} ghi log chuyển tiền: **8.400.000 dòng** (~3,2 GB heap + 1,1 GB index). Mỗi ngày ~150.000 giao dịch, trong đó ~200 giao dịch 2PC.

**Triệu chứng (28/02/2026, 14:30).** Bảng {{wallet_ledger}} bloat nghiêm trọng: **n_dead_tup = 4.200.000** (50% bảng), heap size tăng 40% trong 2 tuần. Autovacuum chạy 6 lần/ngày nhưng **dead tuples không giảm**. pg_stat_progress_vacuum cho thấy vacuum scan toàn bảng nhưng **tuples removed = 0**. CPU vacuum worker cao, I/O đọc ghi liên tục. Không có long-running transaction (pg_stat_activity max xact_start 2 phút).

**Việc bạn có.** Ba artifact: {{pg_prepared_xacts}}, {{pg_stat_user_tables}} + {{pg_stat_progress_vacuum}}, log ứng dụng XA. Hãy tìm nguyên nhân vacuum không dọn dead tuple, và cách khắc phục.`,artifacts:[{name:'prepared-xacts.txt',lang:'text',content:`-- 2026-02-28 14:35:00 +07
paylink=# SELECT * FROM pg_prepared_xacts;
 transaction  | gid                              | prepared           | owner  | database
--------------+----------------------------------+--------------------+--------+----------
 1048576      | xa_2pc_paylink_20260214_001234  | 2026-02-14 09:12:34| paylink| paylink
 1048577      | xa_2pc_paylink_20260215_002156  | 2026-02-15 14:22:56| paylink| paylink
 1048578      | xa_2pc_paylink_20260216_003421  | 2026-02-16 11:05:42| paylink| paylink
 1048579      | xa_2pc_paylink_20260220_004512  | 2026-02-20 16:30:11| paylink| paylink
 1048580      | xa_2pc_paylink_20260222_005678  | 2026-02-22 08:45:33| paylink| paylink
 1048581      | xa_2pc_paylink_20260225_006789  | 2026-02-25 12:10:19| paylink| paylink
-- 6 prepared transaction **chưa COMMIT PREPARED / ROLLBACK PREPARED** từ 14/02 đến 25/02 (2-14 ngày).
-- Mỗi prepared xact giữ **xmin** (transaction ID) tại thời điểm PREPARE.
-- Vacuum không thể dọn tuple có xmin >= prepared_xact_xmin.`},{name:'vacuum-stats.txt',lang:'text',content:`-- 2026-02-28 14:40:00 +07
paylink=# SELECT relname, n_live_tup, n_dead_tup, last_vacuum, last_autovacuum, last_analyze, last_autoanalyze
FROM pg_stat_user_tables WHERE relname = 'wallet_ledger';
   relname      | n_live_tup | n_dead_tup |    last_vacuum    |  last_autovacuum  |    last_analyze    |  last_autoanalyze
----------------+------------+------------+-------------------+-------------------+--------------------+-------------------
 wallet_ledger  |   8400000  |   4200000  | 2026-02-28 14:25  | 2026-02-28 14:25  | 2026-02-28 14:25   | 2026-02-28 14:25
-- n_dead_tup = 4.2M (50%), không giảm sau autovacuum.

paylink=# SELECT * FROM pg_stat_progress_vacuum;
 pid  | datname | relid | phase        | heap_blks_total | heap_blks_scanned | heap_blks_vacuumed | index_vacuum_count | max_dead_tuples | num_dead_tuples
------+---------+-------+--------------+-----------------+-------------------+--------------------+--------------------+-----------------+----------------
 3214 | paylink | 16420 | vacuuming heap|  410000         |  410000           |  410000            |        12          |     178000      |       0
-- vacuum scan hết 410k heap blocks, vacuumed 410k blocks, **num_dead_tuples = 0** (không dọn được tuple nào).
-- max_dead_tuples = 178k (maintenance_work_mem limit), nhưng thực tế 0 tuple xóa được.

paylink=# SELECT age(datfrozenxid) FROM pg_database WHERE datname = 'paylink';
 age
-------
  12450000
-- datfrozenxid age 12.45M (gần ngưỡng autovacuum_freeze_max_age 200M), nhưng không phải vấn đề chính.`},{name:'xa-recovery.log',lang:'text',content:`2026-02-14 09:12:34.112 INFO  [xa-recovery] c.p.XARecoveryManager :
    XAResource.start(xid=xa_2pc_paylink_20260214_001234, flags=TMNOFLAGS)
    XAResource.end(xid=..., flags=TMSUCCESS)
    XAResource.prepare(xid=...) -> XA_OK
    -- PREPARED thành công, chờ commit từ coordinator
2026-02-14 09:12:35.220 ERROR  [xa-recovery] c.p.XARecoveryManager :
    Coordinator unavailable (network partition), cannot send COMMIT
    -- Coordinator down, transaction Prepared bị treo
2026-02-14 09:15:00.000 INFO  [xa-recovery] c.p.XARecoveryManager :
    Recovery scan: found 1 prepared xact (xa_2pc_paylink_20260214_001234), retrying commit...
    XAResource.commit(xid=..., onePhase=false) -> XAER_RMERR (Resource Manager error)
    -- Commit thất bại, Prepared transaction vẫn còn
-- Pattern lặp lại: coordinator network partition -> prepare thành công -> commit thất bại -> recovery retry thất bại -> prepared xact tồn tại vô thời hạn.
-- Ứng dụng KHÔNG có timeout auto-rollback cho prepared transaction.`}],questions:['Tại sao autovacuum scan toàn bảng nhưng num_dead_tuples = 0? Giải thích vai trò xmin của prepared transaction.','Tìm 6 prepared transaction trong artifact 1: chúng đã tồn tại bao lâu? Tại sao vacuum không dọn tuple có xmin >= prepared_xmin?','Sửa ngắn hạn (hôm nay) và dài hạn (tuần này) như thế nào? So sánh: ROLLBACK PREPARED thủ công, max_prepared_xacts timeout, application-level recovery timeout.'],hints:['Prepared transaction giữ xmin "đóng băng" (frozen) tại thời điểm PREPARE. Vacuum chỉ dọn tuple có xmin < oldest active xmin (kể cả prepared xact).','6 prepared xact từ 14/02 đến 25/02 (2-14 ngày). prepared_xact_xmin = xmin tại thời điểm PREPARE. Mọi tuple INSERT/UPDATE sau thời điểm đó có xmin >= prepared_xmin -> vacuum không dọn.','ROLLBACK PREPARED \'xa_gid\' xóa prepared transaction ngay, giải phóng xmin. Vacuum sau đó sẽ dọn được dead tuples.','Dài hạn: ứng dụng phải có timeout auto-rollback prepared xact (ví dụ 1 giờ), monitor pg_prepared_xacts, alert khi age > ngưỡng.'],answer:`**Tóm tắt:** 6 **prepared transaction (2PC)** từ 14/02 đến 25/02 **chưa COMMIT PREPARED / ROLLBACK PREPARED** do coordinator network partition. Mỗi prepared xact giữ **xmin** tại thời điểm PREPARE. **Autovacuum không thể dọn dead tuple** có xmin >= oldest prepared_xact_xmin -> **n_dead_tup 4.2M (50%) không giảm**, vacuum scan toàn bảng nhưng **num_dead_tuples = 0**. Sửa: {{ROLLBACK PREPARED 'gid'}} thủ công 6 xact ngay; dài hạn: app timeout auto-rollback prepared xact > 1 giờ, monitor pg_prepared_xacts, alert age.

### Nguyên nhân gốc, từng bước
1. Ứng dụng dùng **XA 2PC** cho chuyển tiền liên ngân hàng. {{XAResource.prepare()}} thành công -> PostgreSQL tạo **prepared transaction** (hiện trong {{pg_prepared_xacts}}), gán **xmin = transaction ID hiện tại**.
2. Coordinator network partition -> **COMMIT PREPARED không gửi được**. Recovery manager retry commit nhưng thất bại ({{XAER_RMERR}}). Prepared transaction **tồn tại vô thời hạn** (không có timeout auto-rollback ở ứng dụng).
3. 6 prepared transaction tích lũy từ 14/02 đến 25/02. **Oldest prepared_xact_xmin = xmin của xact 14/02** (1048576).
4. Mọi **INSERT/UPDATE/DELETE** trên {{wallet_ledger}} sau 14/02 nhận **xmin >= oldest prepared_xmin**.
5. Autovacuum chạy: chỉ dọn tuple có **xmin < oldest active xmin** (kể cả prepared xact). Vì prepared xact cũ nhất giữ xmin rất cũ, **hết dead tuple đều có xmin >= prepared_xmin** -> **vacuum không dọn được tuple nào** (num_dead_tuples = 0).
6. Dead tuple tích lũy: **n_dead_tup 4.2M (50%)**, heap bloat 40%, autovacuum chạy liên tục (6 lần/ngày) nhưng vô ích, tiêu tốn CPU/I/O.

### Dẫn chứng
- Artifact 1: **6 prepared transaction** trong {{pg_prepared_xacts}}, prepared từ 14/02 đến 25/02 (2-14 ngày), owner=paylink.
- Artifact 2: {{wallet_ledger}} **n_dead_tup = 4.2M**, **pg_stat_progress_vacuum: heap_blks_vacuumed = 410k, num_dead_tuples = 0** (scan hết nhưng không dọn được tuple nào).
- Artifact 3: Log XA recovery: prepare thành công -> coordinator down -> commit thất bại -> retry thất bại -> prepared xact tồn tại. Không có timeout auto-rollback.

### Cách sửa ngắn hạn (hôm nay)
1. **ROLLBACK PREPARED thủ công** 6 prepared transaction:
~~~sql
ROLLBACK PREPARED 'xa_2pc_paylink_20260214_001234';
ROLLBACK PREPARED 'xa_2pc_paylink_20260215_002156';
ROLLBACK PREPARED 'xa_2pc_paylink_20260216_003421';
ROLLBACK PREPARED 'xa_2pc_paylink_20260220_004512';
ROLLBACK PREPARED 'xa_2pc_paylink_20260222_005678';
ROLLBACK PREPARED 'xa_2pc_paylink_20260225_006789';
~~~
Sau đó chạy {{VACUUM (ANALYZE) wallet_ledger}} -> dead tuples được dọn, n_dead_tup về 0.

2. **Kiểm tra dữ liệu**: các giao dịch 2PC này đã rollback ở coordinator chưa? Nếu coordinator đã rollback, ROLLBACK PREPARED an toàn. Nếu coordinator chưa quyết định, cần phối hợp với team operations.

### Cách sửa dài hạn
- **Application-level timeout**: XA recovery manager phải có **max prepared age** (ví dụ 1 giờ). Quá timeout -> tự động {{ROLLBACK PREPARED}} và ghi log alert.
~~~java
@Scheduled(fixedDelay = 300_000) // 5 phút
public void cleanupStalePreparedXacts() {
  List<PreparedXact> stale = jdbc.query(
    "SELECT gid, prepared FROM pg_prepared_xacts WHERE prepared < now() - interval '1 hour'",
    (rs, i) -> new PreparedXact(rs.getString("gid"), rs.getTimestamp("prepared"))
  );
  for (PreparedXact x : stale) {
    jdbc.execute("ROLLBACK PREPARED '" + x.gid + "'");
    log.warn("Rolled back stale prepared xact: {}", x.gid);
    metrics.increment("xa.prepared.rolled_back");
  }
}
~~~
- **Monitoring**: alert khi {{pg_prepared_xacts}} có row **age > 1 giờ** (hoặc {{max_prepared_xacts}} > 0). Dashboard: số prepared xact, age cũ nhất.
- **{{max_prepared_xacts}}**: đặt > 0 (mặc định 0 = unlimited) để giới hạn số prepared xact đồng thời, tránh exhaustion.
- **XA transaction design**: cân nhắc **1PC (single-phase)** cho giao dịch nội bộ, chỉ dùng 2PC khi thực sự cần atomic cross-database. Giảm surface area 2PC.

### Phòng ngừa và monitoring
- Alert: {{SELECT count(*) FROM pg_prepared_xacts WHERE prepared < now() - interval '1 hour'}} > 0.
- Alert: {{age(datfrozenxid)}} tăng bất thường do prepared xact giữ xmin.
- Log structured: mọi PREPARE/COMMIT PREPARED/ROLLBACK PREPARED có correlation ID, gửi sang ELK.
- Chaos test: kill coordinator sau PREPARE, verify app auto-rollback trong 1 giờ.

> Senior tip: **Prepared transaction là "kill switch" cho vacuum**. Một prepared xact quên tồn tại 1 ngày = vacuum vô hiệu hóa cho toàn database (vì xmin global). 2PC hiếm khi cần thiết - 90% trường hợp dùng 1PC + idempotency + reconciliation job an toàn hơn. Nếu BẮT BUỘC 2PC: **timeout auto-rollback là bắt buộc**, không có ngoại lệ.`,rubric:['Chỉ đúng nguyên nhân: prepared transaction 2PC quên giữ xmin chặn vacuum dọn dead tuple','Dẫn chứng đúng: artifact 1 6 prepared xact 14/02-25/02; artifact 2 n_dead_tup 4.2M, vacuum num_dead_tuples=0','Giải thích đúng cơ chế: vacuum chỉ dọn tuple xmin < oldest active xmin (kể prepared xact)','Đề xuất sửa đúng: ROLLBACK PREPARED thủ công 6 xact, app timeout auto-rollback > 1h, monitor pg_prepared_xacts','Có monitoring/phòng ngừa: alert prepared xact age > 1h, max_prepared_xacts, chaos test coordinator down'],tags:['postgresql','prepared-transaction','two-phase-commit','xmin','vacuum','bloat','xa','recovery']},
{
  id: 'lab-sql-062',
  category: 'sql',
  title: 'Migration thêm UNIQUE constraint giờ cao điểm: AccessExclusiveLock giữ 6 phút, 468 query xếp hàng',
  level: 'senior',
  scenario: `**Bối cảnh.** Hệ thống định danh **TrustID** (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 15.6 trên RDS, 8 vCPU / 64 GB RAM). Bảng {{account}} lưu tài khoản của các tổ chức: **23.704.118 dòng** (~7,2 GB heap + 2,4 GB index). Giờ cao điểm 09:00–11:00 có khoảng 3.100 request/giây, 65% đọc (đăng nhập, tra cứu) và 35% ghi (tạo/sửa tài khoản).

**Triệu chứng (14/03/2026, 10:00).** Dev chạy migration Flyway để "mỗi email chỉ có một tài khoản trong một tổ chức":
~~~sql
ALTER TABLE account ADD CONSTRAINT uq_account_org_email UNIQUE (org_id, email);
~~~
Đúng 10:00, toàn bộ API đăng nhập và tra cứu trả 504. Câu ALTER chạy **6 phút 12 giây**; RDS CPU 100% một core, active connection nhảy từ 48 lên 480, {{pg_stat_activity}} đầy các SELECT/INSERT đang chờ lock. DBA nói "chỉ thêm constraint, không nên lâu" — thực tế PostgreSQL phải **quét toàn bảng để kiểm tra có giá trị trùng không**, rồi **xây unique index**, trong khi **giữ AccessExclusiveLock suốt 6 phút**.

**Điều đã thử, không ăn.** Tăng {{max_connections}} lên 800, restart PgBouncer — vô ích vì mọi connection đều bị chặn ở cùng một lock.

**Việc bạn có.** Ba artifact: log server 10:00–10:07, snapshot {{pg_locks}} lúc 10:02, và script migration kèm kết quả kiểm tra trùng. Hãy chỉ ra vì sao ADD CONSTRAINT UNIQUE lại giữ AccessExclusiveLock lâu như vậy (khác ADD COLUMN DEFAULT và ADD CONSTRAINT CHECK NOT VALID), và đề xuất quy trình an toàn trên bảng 23 triệu dòng.`,
  artifacts: [
    {
      name: 'postgres-unique-constraint.log',
      lang: 'text',
      content: `# log server PostgreSQL 15.6 (RDS trustid-primary), timezone Asia/Ho_Chi_Minh
# log_lock_waits = on, deadlock_timeout = 1s, lock_timeout = 0 (không đặt), statement_timeout = 0
2026-03-14 10:00:00.012 +07 [41022] LOG:  duration: 0.041 ms  execute S_1: BEGIN
2026-03-14 10:00:00.015 +07 [41022] LOG:  duration: 0.038 ms  execute <unnamed>: ALTER TABLE account ADD CONSTRAINT uq_account_org_email UNIQUE (org_id, email)
2026-03-14 10:00:00.016 +07 [41022] LOG:  duration: 0.011 ms  execute <unnamed>: (chờ AccessExclusiveLock)
2026-03-14 10:00:00.089 +07 [41023] LOG:  duration: 0.022 ms  execute S_1: BEGIN
2026-03-14 10:00:00.091 +07 [41023] LOG:  duration: 0.031 ms  execute <unnamed>: SELECT id, email, status FROM account WHERE org_id = $1 LIMIT 20
2026-03-14 10:00:00.092 +07 [41023] LOG:  duration: 0.009 ms  execute <unnamed>: (chờ lock)
2026-03-14 10:00:00.103 +07 [41024] LOG:  duration: 0.024 ms  execute S_1: BEGIN
2026-03-14 10:00:00.105 +07 [41024] LOG:  duration: 0.029 ms  execute <unnamed>: INSERT INTO account (org_id, email, status) VALUES ($1, $2, $3)
2026-03-14 10:00:00.106 +07 [41024] LOG:  duration: 0.011 ms  execute <unnamed>: (chờ lock)
# ... (467 phiên đang xếp hàng chờ AccessExclusiveLock của migration)
2026-03-14 10:00:05.123 +07 [41022] LOG:  duration: 5107.400 ms  execute <unnamed>: (đã có lock - bắt đầu quét 23.704.118 dòng để kiểm tra trùng + xây unique index)
2026-03-14 10:06:17.357 +07 [41022] LOG:  duration: 372234.880 ms  execute <unnamed>: ALTER TABLE account ADD CONSTRAINT uq_account_org_email UNIQUE (org_id, email)  -- xong sau 6 phút 12 giây
2026-03-14 10:06:17.358 +07 [41022] LOG:  duration: 0.040 ms  execute S_2: COMMIT
2026-03-14 10:06:17.401 +07 [41023] LOG:  duration: 377309.112 ms  execute <unnamed>: SELECT ... (trả về)
2026-03-14 10:06:17.412 +07 [41024] LOG:  duration: 377306.220 ms  execute <unnamed>: INSERT ... (trả về)
# ... (468 phiên drain xong trong ~8 giây sau khi migration commit)`,
    },
    {
      name: 'pg-locks-unique.txt',
      lang: 'text',
      content: `-- 2026-03-14 10:02:00 +07, chụp khi migration đang quét + xây index
trustid=# SELECT pid, state, wait_event_type, wait_event, now() - xact_start AS xact_age,
       left(query, 60) AS query
FROM pg_stat_activity
WHERE pid IN (41022, 41023, 41024, 41025, 41026);
   pid  | state  | wait_event_type | wait_event   | xact_age  |                              query
-------+--------+-----------------+--------------+-----------+--------------------------------------------------------------
 41022 | active | IO              | DataFileRead | 00:02:00  | ALTER TABLE account ADD CONSTRAINT uq_account_org_email UNIQ
 41023 | active | Lock            | relation     | 00:02:00  | SELECT id, email, status FROM account WHERE org_id =
 41024 | active | Lock            | relation     | 00:02:00  | INSERT INTO account (org_id, email, status) VALUES
 41025 | active | Lock            | relation     | 00:02:00  | SELECT count(*) FROM account WHERE org_id = $1
 41026 | active | Lock            | relation     | 00:02:00  | UPDATE account SET status = $1 WHERE id = $2

trustid=# SELECT l.pid, l.locktype, l.relation::regclass AS relation, l.mode, l.granted
FROM pg_locks l
WHERE l.pid IN (41022, 41023, 41024, 41025, 41026)
ORDER BY l.pid, l.granted, l.locktype;
   pid  | locktype | relation |          mode          | granted
-------+----------+----------+------------------------+---------
 41022 | relation | account  | AccessExclusiveLock    | t
 41023 | relation | account  | AccessShareLock        | f
 41024 | relation | account  | RowExclusiveLock       | f
 41025 | relation | account  | AccessShareLock        | f
 41026 | relation | account  | RowExclusiveLock       | f

trustid=# SELECT count(*) AS waiting_sessions FROM pg_locks
WHERE NOT granted AND locktype = 'relation' AND relation = 'account'::regclass;
 waiting_sessions
------------------
              468

trustid=# SELECT pg_blocking_pids(41023) AS blocks_41023;
 blocks_41023
--------------
 {41022}

-- Ghi chú: migration (pid 41022) ĐANG GIỮ AccessExclusiveLock (granted = t) suốt 6 phút,
-- wait_event = DataFileRead (đang đọc heap để kiểm tra trùng + ghi index).
-- Mọi câu SELECT/INSERT/UPDATE mới vào phải chờ lock này (queue FIFO) -> toàn bảng "treo".`,
    },
    {
      name: 'migration-and-duplicate-check.sql',
      lang: 'sql',
      content: `-- V12__add_unique_org_email.sql (Flyway) - chạy 10:00 ngày 14/03 (giờ cao điểm)
ALTER TABLE account ADD CONSTRAINT uq_account_org_email UNIQUE (org_id, email);
-- Mục đích: mỗi email chỉ một tài khoản trong một tổ chức.
-- Bảng account: 23.704.118 dòng, giờ cao điểm 3.100 req/s.
-- DBA nhận xét: "constraint nhỏ, không nên chậm" -> chạy trực tiếp trong giờ cao điểm.

-- Sau sự cố, DBA chạy kiểm tra trùng (khi DB đã rảnh) để xác nhận dữ liệu SẠCH:
trustid=# SELECT org_id, email, count(*) AS c
FROM account
GROUP BY org_id, email
HAVING count(*) > 1
LIMIT 5;
 org_id | email | c
--------+-------+---
(0 rows)   -- KHÔNG có dòng trùng: unique index có thể build được ngay.

-- Kết luận: dữ liệu không sai, vấn đề nằm ở CÁCH thêm constraint (giữ AccessExclusiveLock
-- suốt quá trình quét + xây index), không phải ở dữ liệu.`,
    },
  ],
  questions: [
    'Vì sao ADD CONSTRAINT UNIQUE phải quét toàn bộ 23,7 triệu dòng và giữ AccessExclusiveLock suốt 6 phút 12 giây? Chỉ ra bằng dòng nào trong artifact cho thấy nó đang đọc đĩa chứ không phải chờ lock.',
    'Câu này khác gì ADD COLUMN DEFAULT (metadata-only, lock vài ms) và ADD CONSTRAINT CHECK NOT VALID (chỉ ShareUpdateExclusiveLock, không chặn DML)? Vì sao UNIQUE không "nhẹ" được như hai câu kia?',
    'Hãy đề xuất quy trình an toàn để thêm UNIQUE trên bảng 23 triệu dòng (CREATE UNIQUE INDEX CONCURRENTLY + ADD CONSTRAINT ... USING INDEX), xử lý trường hợp có dòng trùng, và cách đặt lock_timeout.',
  ],
  hints: [
    'ADD CONSTRAINT UNIQUE phải làm HAI việc nặng: (1) xây unique index trên (org_id, email), (2) quét toàn bảng để chắc chắn không có giá trị trùng. Cả hai đều đọc hết 23,7 triệu dòng và không thể chia nhỏ lock, nên AccessExclusiveLock bị giữ liên tục — khác CHECK NOT VALID chỉ ghi constraint vào catalog rồi VALIDATE bằng ShareUpdateExclusiveLock (không chặn SELECT/UPDATE).',
    'Snapshot pg_locks: migration (pid 41022) AccessExclusiveLock granted = t (đang giữ), wait_event = DataFileRead (đang đọc heap), 468 phiên granted = f. CPU 100% một core là do quét + sắp xếp, không phải do tranh chấp lock — đây là vấn đề vừa lock vừa I/O.',
    'Cách an toàn: dọn dòng trùng trước (nếu có), rồi CREATE UNIQUE INDEX CONCURRENTLY (2 pass, KHÔNG giữ AccessExclusiveLock, KHÔNG chạy trong transaction), sau đó ALTER TABLE account ADD CONSTRAINT uq_account_org_email UNIQUE USING INDEX uq_account_org_email (chỉ đổi catalog, lock vài ms). Đặt lock_timeout = 2s cho câu ADD CONSTRAINT cuối.',
    'Nếu có dòng trùng, CREATE UNIQUE INDEX CONCURRENTLY sẽ FAIL giữa chừng và để lại index ở trạng thái INVALID — phải DROP rồi dọn trùng rồi build lại. Vì vậy luôn kiểm tra trùng TRƯỚC.',
  ],
  answer: `**Tóm tắt:** Câu {{ALTER TABLE account ADD CONSTRAINT ... UNIQUE (org_id, email)}} cần **AccessExclusiveLock** và phải **quét toàn bộ 23.704.118 dòng để kiểm tra trùng** rồi **xây unique index** — cả quá trình kéo dài **6 phút 12 giây**, trong suốt thời gian đó nó **giữ AccessExclusiveLock** (mạnh nhất, không tương thích với mọi lock khác). Vì PostgreSQL xếp hàng lock FIFO, 468 câu SELECT/INSERT/UPDATE đến sau đều phải chờ -> API trả 504 dù migration chỉ là "thêm constraint". Khác ADD COLUMN DEFAULT (metadata-only) và CHECK NOT VALID (ShareUpdateExclusiveLock không chặn DML), UNIQUE không thể "nhẹ" nếu thêm trực tiếp. Sửa an toàn: {{CREATE UNIQUE INDEX CONCURRENTLY}} trước (không giữ lock mạnh), rồi {{ALTER TABLE ... ADD CONSTRAINT ... UNIQUE USING INDEX}} (chỉ đổi catalog, lock vài ms).

### Kiến thức nền: vì sao UNIQUE "nặng" hơn ADD COLUMN và CHECK
Trước hết cần phân biệt ba câu DDL hay bị nhầm là "nhẹ như nhau":
- **ADD COLUMN ... DEFAULT (PostgreSQL 11+)**: chỉ ghi default vào catalog ({{pg_attribute}}), **không đọc bảng** -> metadata-only, lock vài mili-giây.
- **ADD CONSTRAINT ... CHECK (...) NOT VALID**: chỉ ghi constraint vào catalog với cờ "chưa kiểm tra", **không quét bảng**; sau đó {{VALIDATE CONSTRAINT}} quét bảng nhưng chỉ cần **ShareUpdateExclusiveLock** — loại lock này **không chặn** SELECT/INSERT/UPDATE, chỉ chặn DDL khác.
- **ADD CONSTRAINT ... UNIQUE / PRIMARY KEY**: muốn đảm bảo không có giá trị trùng, PostgreSQL buộc phải (1) **xây một unique index thật** trên (org_id, email) và (2) trong lúc xây phải **kiểm tra từng dòng** xem có vi phạm không. Việc này đọc toàn bộ heap, sắp xếp, và ghi index mới; **không thể tách thành nhiều bước lock ngắn** vì kết quả phải nhất quán. Do đó nó giữ **AccessExclusiveLock liên tục** từ đầu đến cuối.

Ví dụ đời thường: thêm cột mới có giá trị mặc định giống như dán thêm một dòng "mặc định là 0" vào mẫu — không cần in lại hồ sơ cũ. Thêm UNIQUE giống như khoá niêm phong toàn bộ tủ hồ sơ để vừa lập danh mục chống trùng vừa dán tem — trong lúc dán tem thì không ai được mở tủ (kể cả để đọc).

### Nguyên nhân gốc, từng bước
1. **10:00:00.015** Dev chạy {{ALTER TABLE account ADD CONSTRAINT uq_account_org_email UNIQUE (org_id, email)}}. Câu này xin **AccessExclusiveLock**.
2. Có một transaction ngắn đang giữ AccessShareLock -> migration chờ vài ms (log 10:00:00.016).
3. **10:00:05.123** Có lock, migration bắt đầu **quét 23,7 triệu dòng** (wait_event = DataFileRead) để vừa kiểm tra trùng vừa xây unique index. Trong **6 phút 12 giây** nó **giữ AccessExclusiveLock**.
4. Mọi câu SELECT/INSERT/UPDATE của ứng dụng đến sau đều xếp hàng sau migration (FIFO) -> snapshot 10:02 cho **468 phiên chờ**.
5. **10:06:17** Xong, COMMIT, nhả lock, 468 phiên drain trong ~8 giây. Tổng thời gian API không phục vụ ~6 phút, cộng timeout/retry của gateway -> người dùng thấy 504 kéo dài.

### Dẫn chứng
- Artifact 1: dòng **"ALTER TABLE account ADD CONSTRAINT ... UNIQUE ... duration: 372234.880 ms"** (6 phút 12 giây) và **"wait_event = DataFileRead"** cho thấy nó đang đọc đĩa (quét + xây index), không phải chờ lock.
- Artifact 2: migration pid 41022 **AccessExclusiveLock granted = t** (đang giữ), 468 phiên khác granted = f; {{pg_blocking_pids(41023)}} trả về {41022} — mọi phiên bị chặn bởi migration. CPU 100% một core xác nhận đang quét + sắp xếp.
- Artifact 3: truy vấn kiểm tra trùng trả **0 rows** — dữ liệu sạch, unique index hoàn toàn build được; vấn đề là **cách thêm** chứ không phải dữ liệu.

### Cách sửa ngắn hạn (trong ngày 14/03)
- **Huỷ migration đang treo**: {{SELECT pg_cancel_backend(41022);}} (hoặc {{pg_terminate_backend}}). Lock được nhả, ứng dụng phục hồi ngay. Flyway đánh dấu migration failed -> xử lý repair sau.
- **Đặt lock_timeout cho migration**: {{SET lock_timeout = '2s';}} trước khi chạy; không lấy được lock trong 2 giây thì tự bỏ cuộc thay vì treo cả hệ thống.
- **Chạy ngoài giờ cao điểm** (02:00–04:00) nếu buộc dùng câu ALTER trực tiếp.

### Cách sửa dài hạn (quy trình an toàn trên bảng lớn)
Nguyên tắc: **tách phần "xây index" (không giữ lock mạnh) khỏi phần "đăng ký constraint" (lock cực ngắn)**.

1. **Dọn dòng trùng trước** (nếu có):
~~~sql
SELECT org_id, email, count(*) FROM account
GROUP BY org_id, email HAVING count(*) > 1;
~~~
2. **Xây unique index bằng CONCURRENTLY** (không giữ AccessExclusiveLock, chạy được cả giờ cao điểm, **không** được bọc trong transaction):
~~~sql
CREATE UNIQUE INDEX CONCURRENTLY uq_account_org_email
  ON account (org_id, email);
~~~
CONCURRENTLY quét bảng 2 pass, chèn được vào giữa, nên không chặn đọc/ghi. Nếu có dòng trùng, lệnh **FAIL giữa chừng** và để lại index INVALID -> phải {{DROP INDEX}} rồi dọn trùng rồi build lại.
3. **Đăng ký constraint bằng USING INDEX** (chỉ đổi catalog, lock vài ms):
~~~sql
SET lock_timeout = '2s';
ALTER TABLE account
  ADD CONSTRAINT uq_account_org_email UNIQUE USING INDEX uq_account_org_email;
~~~
Vì index đã tồn tại và đã unique, PostgreSQL không cần quét lại — chỉ trỏ constraint vào index có sẵn.
4. **Nếu dùng Flyway**: câu CREATE INDEX CONCURRENTLY phải tách migration riêng với {{executeInTransaction=false}} (xem lab-sql-056), còn câu ADD CONSTRAINT USING INDEX chạy trong transaction bình thường.

### Phòng ngừa và monitoring
- **Bắt buộc lock_timeout cho mọi migration DDL**; migration trên bảng > 1 triệu dòng phải kèm ước lượng thời gian giữ lock.
- **Alert khi có phiên giữ AccessExclusiveLock > 5 giây**; theo dõi {{pg_stat_activity}} với {{wait_event_type = 'Lock'}} và số phiên chờ > 50.
- **Quy tắc review**: thêm UNIQUE/PRIMARY KEY trên bảng lớn phải theo mẫu CREATE UNIQUE INDEX CONCURRENTLY + ADD CONSTRAINT USING INDEX, không dùng ALTER TABLE ADD CONSTRAINT trực tiếp.
- **Test migration trên clone production** (RDS snapshot restore) để đo thời gian trước khi apply.

> Senior tip: "constraint nhỏ không nên chậm" là suy nghĩ sai lầm giống hệt "ADD COLUMN DEFAULT nhẹ". UNIQUE và PRIMARY KEY không phải metadata — chúng phải quét bảng kiểm tra trùng và xây index, nên giữ AccessExclusiveLock suốt quá trình. Quy tắc vàng: **thêm UNIQUE trên bảng lớn = CREATE UNIQUE INDEX CONCURRENTLY rồi ADD CONSTRAINT ... USING INDEX**, và luôn kiểm tra dòng trùng trước, vì index CONCURRENTLY sẽ fail nếu dữ liệu bẩn.`,
  rubric: [
    'Chỉ đúng nguyên nhân: ADD CONSTRAINT UNIQUE phải quét toàn bộ 23,7 triệu dòng kiểm tra trùng + xây unique index, giữ AccessExclusiveLock suốt 6 phút 12 giây, chặn 468 phiên (FIFO queue)',
    'Dẫn chứng đúng: artifact 1 ALTER duration 372234 ms + wait_event DataFileRead; artifact 2 AccessExclusiveLock granted=t, 468 phiên chờ, pg_blocking_pids = migration; CPU 100% một core',
    'Phân biệt đúng: ADD COLUMN DEFAULT (metadata-only) và CHECK NOT VALID (ShareUpdateExclusiveLock không chặn DML) khác UNIQUE (AccessExclusiveLock + quét + xây index)',
    'Đề xuất sửa đúng: CREATE UNIQUE INDEX CONCURRENTLY (2 pass, không lock mạnh, không trong transaction) rồi ADD CONSTRAINT ... UNIQUE USING INDEX (lock vài ms), dọn trùng trước, lock_timeout',
    'Có monitoring/phòng ngừa: alert AccessExclusiveLock > 5s, quy tắc review UNIQUE/PK trên bảng lớn theo mẫu USING INDEX, test trên clone production',
  ],
  tags: ['postgresql', 'alter-table', 'unique-constraint', 'access-exclusive-lock', 'using-index', 'concurrently', 'migration'],
},
{
  id: 'lab-sql-063',
  category: 'sql',
  title: 'Tìm đơn "mua HOẶC bán" + ORDER BY mới nhất: OR buộc sort 2,18 triệu dòng, UNION ALL thiếu LIMIT mỗi nhánh vẫn chậm',
  level: 'senior',
  scenario: `**Bối cảnh.** Sàn thương mại điện tử **MegaMart** (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 15.6 trên RDS, 8 vCPU / 64 GB RAM). Bảng {{orders}}: **41.820.000 dòng** (~8,1 GB heap + 3,2 GB index). Có 2 index: {{idx_orders_buyer}} trên {{(buyer_id, created_at DESC)}} và {{idx_orders_seller}} trên {{(seller_id, created_at DESC)}}. Endpoint GET /api/v1/orders/search?buyerId=...&sellerId=... trả về **50 đơn mới nhất** thoả "người mua = X HOẶC người bán = Y".

**Triệu chứng (14/03/2026, 10:00).** p95 từ 15 ms lên **2,6 giây**, CPU RDS 18%→91%. Một "siêu seller" có khoảng 2,18 triệu đơn, nên câu OR khớp tới ~2,18 triệu dòng. EXPLAIN cho thấy Seq Scan + top-N heapsort. Đội dev thử viết lại bằng {{UNION ALL}} bọc ngoài {{ORDER BY created_at DESC LIMIT 50}} — **vẫn 2,4 giây** vì phần sort vẫn phải xử lý 2,18 triệu dòng.

**Việc bạn có.** Ba artifact: EXPLAIN ANALYZE câu OR gốc, câu UNION ALL "ngây thơ" (không LIMIT trong mỗi nhánh), và câu UNION ALL có ORDER BY + LIMIT trong mỗi nhánh; kèm schema index. Hãy chỉ ra vì sao OR + ORDER BY + LIMIT không thể "đẩy LIMIT xuống dưới", vì sao UNION ALL thiếu LIMIT mỗi nhánh vẫn chậm, và viết lại đúng.`,
  artifacts: [
    {
      name: 'explain-or-sort.txt',
      lang: 'text',
      content: `-- 2026-03-14 10:12:03 +07, RDS megamart-primary (PostgreSQL 15.6)
-- buyerId = X (1.240 đơn), sellerId = Y la "siêu seller" (~2.180.000 đơn)
megamart=# EXPLAIN (ANALYZE, BUFFERS)
SELECT id, buyer_id, seller_id, status, total_amount, created_at
FROM orders
WHERE buyer_id = '9f3c1a44-6b2e-4f0a-9d21-7c5b8e2f1041'::uuid
   OR seller_id = 'b7f3c9e2-5d41-4a08-9c6b-1e2f3a4b5c6d'::uuid
ORDER BY created_at DESC
LIMIT 50;
                                                           QUERY PLAN
------------------------------------------------------------------------------------------------------------------------------
 Limit  (cost=1241482.52..1241482.56 rows=50 width=64) (actual time=2609.498..2609.503 rows=50 loops=1)
   Buffers: shared hit=742180 read=8421
   ->  Sort  (cost=1241482.52..1241482.56 rows=50 width=64) (actual time=2609.410..2609.415 rows=50 loops=1)
         Sort Key: created_at DESC
         Sort Method: top-N heapsort  Memory Usage: 32kB
         ->  Seq Scan on orders  (cost=0.00..1239895.56 rows=2197000 width=64) (actual time=0.031..2241.902 rows=2181240 loops=1)
               Filter: ((buyer_id = '9f3c1a44-...'::uuid) OR (seller_id = 'b7f3c9e2-...'::uuid))
               Rows Removed by Filter: 39638760
               Buffers: shared hit=742180 read=8421
 Planning Time: 0.284 ms
 Execution Time: 2612.781 ms
-- Seq Scan doc 41.820.000 dong, giu 2.181.240 dong khop, roi top-N heapsort de lay 50 dong moi nhat.
-- LIMIT 50 KHONG the "day xuong" duoi vi phai doc HET tap khop truoc khi biet dong nao moi nhat.`,
    },
    {
      name: 'explain-union-naive.txt',
      lang: 'text',
      content: `-- 2026-03-14 10:16:41 +07, RDS megamart-primary (PostgreSQL 15.6)
-- Cach viet lai "ngay tho": UNION ALL 2 nhanh, nhung KHONG co ORDER BY + LIMIT trong moi nhanh
megamart=# EXPLAIN (ANALYZE, BUFFERS)
SELECT id, buyer_id, seller_id, status, total_amount, created_at
FROM (
  SELECT id, buyer_id, seller_id, status, total_amount, created_at
  FROM orders WHERE buyer_id = '9f3c1a44-6b2e-4f0a-9d21-7c5b8e2f1041'::uuid
  UNION ALL
  SELECT id, buyer_id, seller_id, status, total_amount, created_at
  FROM orders WHERE seller_id = 'b7f3c9e2-5d41-4a08-9c6b-1e2f3a4b5c6d'::uuid
) m
ORDER BY created_at DESC
LIMIT 50;
                                                           QUERY PLAN
------------------------------------------------------------------------------------------------------------------------------
 Limit  (cost=924.56..924.60 rows=50 width=64) (actual time=2471.112..2471.118 rows=50 loops=1)
   ->  Sort  (cost=924.56..924.60 rows=50 width=64) (actual time=2471.010..2471.015 rows=50 loops=1)
         Sort Key: created_at DESC
         Sort Method: top-N heapsort  Memory Usage: 32kB
         ->  Append  (cost=0.42..912.36 rows=2181240 width=64) (actual time=0.041..2210.402 rows=2181240 loops=1)
               ->  Index Scan using idx_orders_buyer on orders  (cost=0.42..18.18 rows=1240 width=64) (actual time=0.031..1.204 rows=1240 loops=1)
                     Index Cond: (buyer_id = '9f3c1a44-...'::uuid)
               ->  Index Scan using idx_orders_seller on orders  (cost=0.42..894.18 rows=2180000 width=64) (actual time=0.041..2098.771 rows=2180000 loops=1)
                     Index Cond: (seller_id = 'b7f3c9e2-...'::uuid)
 Planning Time: 0.312 ms
 Execution Time: 2478.451 ms
-- UNION ALL da dung 2 index, NHUNG van phai doc HET 2.181.240 dong roi Sort top-N o ngoai.
-- Khong LIMIT moi nhanh => Sort van xu ly 2,18 trieu dong => van cham ~2,4 giay.`,
    },
    {
      name: 'explain-union-perbranch.txt',
      lang: 'text',
      content: `-- 2026-03-14 10:20:11 +07, RDS megamart-primary (PostgreSQL 15.6)
-- Cach viet DUNG: ORDER BY created_at DESC LIMIT 50 NGAY TRONG moi nhanh (moi nhanh trong ngoac don)
megamart=# EXPLAIN (ANALYZE, BUFFERS)
SELECT id, buyer_id, seller_id, status, total_amount, created_at
FROM (
  (SELECT id, buyer_id, seller_id, status, total_amount, created_at
   FROM orders WHERE buyer_id = '9f3c1a44-6b2e-4f0a-9d21-7c5b8e2f1041'::uuid
   ORDER BY created_at DESC LIMIT 50)
  UNION
  (SELECT id, buyer_id, seller_id, status, total_amount, created_at
   FROM orders WHERE seller_id = 'b7f3c9e2-5d41-4a08-9c6b-1e2f3a4b5c6d'::uuid
   ORDER BY created_at DESC LIMIT 50)
) m
ORDER BY created_at DESC
LIMIT 50;
                                                           QUERY PLAN
------------------------------------------------------------------------------------------------------------------------------
 Limit  (cost=24.18..24.20 rows=50 width=64) (actual time=0.812..0.815 rows=50 loops=1)
   ->  Sort  (cost=24.18..24.20 rows=100 width=64) (actual time=0.808..0.809 rows=100 loops=1)
         Sort Key: created_at DESC
         Sort Method: quicksort  Memory Usage: 40kB
         ->  Unique  (cost=23.96..24.10 rows=100 width=64) (actual time=0.792..0.798 rows=100 loops=1)
               ->  Append  (cost=0.42..23.96 rows=100 width=64) (actual time=0.412..0.781 rows=100 loops=1)
                     ->  Limit  (cost=0.42..6.18 rows=50 width=64) (actual time=0.212..0.312 rows=50 loops=1)
                           ->  Index Scan using idx_orders_buyer on orders  (cost=0.42..6.18 rows=50 width=64) (actual time=0.211..0.309 rows=50 loops=1)
                                 Index Cond: (buyer_id = '9f3c1a44-...'::uuid)
                     ->  Limit  (cost=0.42..6.18 rows=50 width=64) (actual time=0.202..0.301 rows=50 loops=1)
                           ->  Index Scan using idx_orders_seller on orders  (cost=0.42..6.18 rows=50 width=64) (actual time=0.201..0.299 rows=50 loops=1)
                                 Index Cond: (seller_id = 'b7f3c9e2-...'::uuid)
 Planning Time: 0.284 ms
 Execution Time: 0.918 ms
-- Moi nhanh doc dung 50 dong da sap theo (created_at DESC) nho index, KHONG can sort lon.
-- Append 100 dong -> Unique bo trung -> Sort 100 dong -> Limit 50. Nhanh ~2.850 lan.`,
    },
  ],
  questions: [
    'Vì sao câu OR gốc buộc Seq Scan + top-N heapsort trên 2,18 triệu dòng dù đã có 2 index (buyer_id, created_at DESC) và (seller_id, created_at DESC)? Vì sao LIMIT 50 không "đẩy" được xuống dưới Sort?',
    'Vì sao viết lại bằng UNION ALL bọc ngoài ORDER BY created_at DESC LIMIT 50 (artifact 2) vẫn chậm 2,4 giây? UNION ALL "ngây thơ" này thiếu điều gì?',
    'Hãy viết lại đúng bằng UNION với ORDER BY + LIMIT trong TỪNG nhánh (artifact 3). Giải thích vì sao lấy top-50 mỗi nhánh rồi trộn lại vẫn cho kết quả ĐÚNG, và cách xử lý đơn trùng (một đơn vừa có buyer vừa có seller bằng giá trị tìm).',
  ],
  hints: [
    'ORDER BY created_at DESC LIMIT 50 nghĩa là "50 dòng mới nhất TOÀN CỤC". Với điều kiện OR, planner phải đọc HẾT các dòng khớp rồi mới sắp xếp để biết dòng nào mới nhất — Seq Scan hay BitmapOr đều không thể trả về "50 dòng mới nhất" mà không đọc toàn bộ tập khớp. Vì Sort nằm trên đường đi, LIMIT không thể push xuống dưới Sort.',
    'UNION ALL "ngây thơ" chỉ tách 2 nhánh đọc bảng bằng 2 index, nhưng vẫn để một Sort top-N xử lý 2,18 triệu dòng ở NGOÀI. Phải đặt ORDER BY created_at DESC LIMIT 50 NGAY TRONG mỗi nhánh để mỗi nhánh dùng index (buyer_id, created_at DESC) trả về 50 dòng ĐÃ sắp, không cần sort lớn.',
    'Vì mỗi nhánh đã sắp theo created_at DESC, 50 dòng mới nhất toàn cục chắc chắn nằm trong top-50 của nhánh chứa nó (một dòng ở top-50 toàn cục thì có tối đa 49 dòng mới hơn nó trên toàn cục, nên trong nhánh của nó cũng chỉ có tối đa 49 dòng mới hơn -> nó nằm trong top-50 của nhánh). Trộn 50+50 rồi sort 100 dòng lấy 50 là đủ và đúng. Dùng UNION (distinct) hoặc DISTINCT ON (id) để bỏ đơn trùng.',
    'Lưu ý cú pháp: ORDER BY/LIMIT trong mỗi nhánh của UNION phải đặt trong ngoặc đơn riêng, nếu không PostgreSQL sẽ hiểu ORDER BY/LIMIT đó áp cho cả UNION.',
  ],
  answer: `**Tóm tắt:** Câu {{WHERE buyer_id = X OR seller_id = Y ORDER BY created_at DESC LIMIT 50}} chạy Seq Scan + top-N heapsort trên **2.181.240 dòng khớp** (**2.612 ms**) vì **LIMIT 50 không thể đẩy xuống dưới Sort**: muốn biết 50 dòng mới nhất thì phải đọc hết tập khớp rồi mới sắp xếp. Viết lại {{UNION ALL}} mà **không** có ORDER BY + LIMIT trong mỗi nhánh vẫn chậm (**2.478 ms**) vì Sort vẫn xử lý 2,18 triệu dòng. Cách đúng: đặt {{ORDER BY created_at DESC LIMIT 50}} **ngay trong từng nhánh** (mỗi nhánh dùng index (buyer_id, created_at DESC) trả về 50 dòng đã sắp), rồi trộn 50+50, sort 100 dòng, lấy 50 -> **0,918 ms** (nhanh ~2.850 lần).

### Kiến thức nền: vì sao OR + ORDER BY + LIMIT là "bẫy"
Với {{WHERE buyer_id = X}} đơn lẻ, index {{(buyer_id, created_at DESC)}} cho phép đọc thẳng 50 entry đầu tiên theo đúng thứ tự — **không cần sort**, LIMIT push xuống tận Index Scan. Nhưng khi có **OR giữa hai cột khác nhau**, planner phải gộp kết quả của hai tập hợp. Có hai cách, và cả hai đều vướng Sort:
- **Seq Scan + Sort**: đọc cả bảng, lọc OR, rồi sort toàn bộ dòng khớp để lấy top-50.
- **BitmapOr + Sort**: lấy TID từ hai index, đọc heap theo TID, rồi **vẫn phải sort** toàn bộ dòng khớp.

Điểm mấu chốt: **Sort không thể "biết trước" 50 dòng mới nhất nếu chưa nhìn hết dữ liệu**. Do đó {{LIMIT 50}} nằm ở ngoài Sort, không có cách nào đẩy xuống dưới. Đây là lý do câu query "chỉ lấy 50 dòng" lại đọc tới 2,18 triệu dòng.

Ví dụ đời thường: bạn có hai danh bạ (theo người mua, theo người bán) và muốn "50 giao dịch mới nhất của A HOẶC B". Nếu gộp hết giao dịch của A và B rồi mới xếp theo thời gian, bạn phải lật qua toàn bộ (hàng triệu) giao dịch. Nhưng nếu mỗi danh bạ đã xếp sẵn theo thời gian giảm dần, bạn chỉ cần xem 50 dòng đầu của mỗi danh bạ — vì 50 dòng mới nhất toàn cục chắc chắn nằm trong 50 dòng đầu của danh bạ chứa nó.

### Vì sao UNION ALL "ngây thơ" vẫn chậm
{{UNION ALL}} tách câu query thành hai nhánh độc lập, mỗi nhánh **dùng đúng index của mình** — đó là bước đi đúng. Nhưng nếu **không** đặt ORDER BY + LIMIT trong mỗi nhánh (artifact 2), thì hai nhánh trả về **toàn bộ** dòng khớp (1.240 + 2.180.000 = 2.181.240), rồi một Sort top-N ở ngoài vẫn phải xử lý 2,18 triệu dòng. Kết quả chỉ nhanh hơn chút xíu về I/O (đọc bằng index thay vì quét tuần tự) nhưng vẫn **2,4 giây** vì nút thắt là Sort, không phải cách đọc.

### Cách viết lại đúng
Đặt ORDER BY + LIMIT **trong từng nhánh**, mỗi nhánh trong ngoặc đơn riêng (nếu không, ORDER BY/LIMIT sẽ bị hiểu là áp cho cả UNION):
~~~sql
SELECT id, buyer_id, seller_id, status, total_amount, created_at
FROM (
  (SELECT id, buyer_id, seller_id, status, total_amount, created_at
   FROM orders WHERE buyer_id = :buyerId
   ORDER BY created_at DESC LIMIT 50)
  UNION
  (SELECT id, buyer_id, seller_id, status, total_amount, created_at
   FROM orders WHERE seller_id = :sellerId
   ORDER BY created_at DESC LIMIT 50)
) m
ORDER BY created_at DESC
LIMIT 50;
~~~
Kết quả (artifact 3): mỗi nhánh là một **Index Scan + Limit 50** (đọc 50 dòng đã sắp, không sort lớn), Append 100 dòng, **Unique** bỏ đơn trùng, Sort 100 dòng, Limit 50 -> **0,918 ms**.

### Vì sao lấy top-50 mỗi nhánh là ĐÚNG (chứng minh ngắn)
Gọi G là tập 50 dòng mới nhất toàn cục. Lấy một dòng bất kỳ d trong G. Trên toàn cục có tối đa 49 dòng mới hơn d. Trong nhánh chứa d, số dòng mới hơn d cũng chỉ tối đa 49 (vì là tập con của toàn cục). Vậy d nằm trong **top-50 của nhánh chứa nó**. Do đó G ⊆ (top-50 nhánh 1 ∪ top-50 nhánh 2). Trộn hai top-50 rồi lấy top-50 là đủ để không sót dòng nào của G. Đây là lý do mỗi nhánh chỉ cần LIMIT 50, không cần LIMIT lớn hơn.

### Xử lý đơn trùng
Một đơn có thể vừa có {{buyer_id = X}} vừa có {{seller_id = Y}} (X và Y là hai UUID khác nhau nhưng cùng xuất hiện trên một đơn). Khi đó nó nằm ở cả hai nhánh. Dùng {{UNION}} (có distinct) thay cho {{UNION ALL}} để bỏ bản trùng, hoặc {{DISTINCT ON (id)}} ở ngoài. Vì chỉ có ≤ 100 dòng sau khi gộp, việc khử trùng rất rẻ.

### Phòng ngừa và monitoring
- Với tìm kiếm "A HOẶC B" trên bảng lớn, **luôn viết UNION với ORDER BY + LIMIT trong từng nhánh**; đừng để một Sort toàn cục xử lý hàng triệu dòng.
- Nếu một nhánh (ví dụ siêu seller) quá lớn, cân nhắc **partial index** hoặc bảng tổng hợp riêng cho seller lớn.
- Bật {{auto_explain}} ({{log_min_duration = 500}}, {{log_analyze = on}}) để soi các câu có **Sort rows rất lớn** so với LIMIT; cảnh báo khi Sort Method là top-N heapsort mà số dòng đầu vào > 100.000.
- Theo dõi {{pg_stat_statements}}: query OR có {{mean_exec_time}} tăng vọt là dấu hiệu tập khớp phình to.

> Senior tip: "LIMIT 50 mà đọc 2 triệu dòng" là dấu hiệu kinh điển của việc **LIMIT bị chặn bởi Sort**. Với OR, planner không có cách nào trả về top-N toàn cục mà không đọc hết tập khớp. Mẹo thực chiến: khi thấy EXPLAIN có Sort top-N heapsort với số dòng đầu vào khổng lồ, hãy tách thành UNION và **đẩy ORDER BY + LIMIT vào từng nhánh** — mỗi nhánh dùng index trả về N dòng đã sắp, rồi mới trộn. Nhớ bọc mỗi nhánh trong ngoặc đơn, nếu không ORDER BY sẽ áp cho cả UNION và bạn lại quay về vạch xuất phát.`,
  rubric: [
    'Chỉ đúng nguyên nhân: OR + ORDER BY created_at DESC LIMIT 50 buộc đọc hết 2,18 triệu dòng khớp rồi mới Sort top-N; LIMIT không thể push xuống dưới Sort',
    'Dẫn chứng đúng: artifact 1 Seq Scan rows=2181240 + top-N heapsort 2612 ms; artifact 2 UNION ALL không LIMIT mỗi nhánh vẫn Sort 2,18 triệu dòng 2478 ms; artifact 3 mỗi nhánh Index Scan + Limit 50, 0,918 ms',
    'Giải thích đúng vì sao UNION ALL "ngây thơ" vẫn chậm (Sort toàn cục không được đẩy xuống) và vì sao LIMIT mỗi nhánh là đủ + đúng (chứng minh top-50 toàn cục nằm trong top-50 mỗi nhánh)',
    'Đề xuất viết lại đúng: UNION với ORDER BY + LIMIT trong từng nhánh (mỗi nhánh trong ngoặc đơn), khử trùng bằng UNION/DISTINCT ON (id)',
    'Có phòng ngừa/monitoring: auto_explain log_analyze soi Sort rows lớn, pg_stat_statements, partial index/bảng tổng hợp cho seller lớn',
  ],
  tags: ['postgresql', 'index', 'or-condition', 'order-by-limit', 'union', 'sort', 'pagination', 'top-n'],
},
{
  id: 'lab-sql-064',
  category: 'sql',
  title: 'Phân trang OFFSET sâu: trang 100.000 đọc 5 triệu dòng rồi vứt, p95 6,8 giây',
  level: 'senior',
  scenario: `**Bối cảnh.** Sàn thương mại điện tử **ShopViet** chạy {{order-service}} (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 15.6 trên RDS, 8 vCPU / 64 GB RAM). Bảng {{orders}} có **50.318.904 dòng** (~9,8 GB heap + 3,1 GB index), index {{idx_orders_created}} btree trên {{(created_at DESC)}}. Màn hình "Quản trị đơn hàng" cho phép admin bấm sang trang bất kỳ, gọi {{GET /api/v1/admin/orders?page=100000&size=50}} — tức trang thứ 100.001, mỗi trang 50 dòng, sắp theo {{created_at DESC}} (mới nhất trước).

**Triệu chứng (14/03/2026, 10:30).** Trang đầu ({{page=0}}) trả trong **9 ms**; nhưng khi admin bấm tới các trang sâu ({{page=100000}}), p95 nhảy lên **6,8 giây**, CPU RDS từ 20% lên 88%, có lúc trả 504. Điểm lạ: trang càng sâu càng chậm, tuyến tính theo số trang. Đội dev nghi "thiếu index" nên tạo thêm index {{(created_at DESC)}} — không cải thiện, vì index đã có sẵn và plan vẫn dùng nó.

**Việc bạn có.** Ba artifact: EXPLAIN ANALYZE của trang sâu, EXPLAIN của trang đầu để so sánh, và log ứng dụng. Hãy chỉ ra vì sao "chỉ lấy 50 dòng" mà lại đọc 5 triệu dòng, và đề xuất cách phân trang không chậm dần theo độ sâu.`,
  artifacts: [
    {
      name: 'explain-deep-offset.txt',
      lang: 'text',
      content: `-- 2026-03-14 10:31:02 +07, RDS shopviet-primary (PostgreSQL 15.6)
-- Trang sâu: ORDER BY created_at DESC LIMIT 50 OFFSET 5000000
shopviet=# EXPLAIN (ANALYZE, BUFFERS)
SELECT id, order_code, customer_id, status, total_amount, created_at
FROM orders
ORDER BY created_at DESC
LIMIT 50 OFFSET 5000000;
                                                            QUERY PLAN
-----------------------------------------------------------------------------------------------------------------------------------
 Limit  (cost=182431.52..182431.64 rows=50 width=72) (actual time=6812.441..6812.498 rows=50 loops=1)
   Buffers: shared hit=5000050 read=18940
   ->  Index Scan using idx_orders_created on orders  (cost=0.56..3821455.60 rows=50318904 width=72) (actual time=0.051..6801.220 rows=5000050 loops=1)
         Index Cond: (created_at IS NOT NULL)
         Buffers: shared hit=5000050 read=18940
 Planning Time: 0.311 ms
 Execution Time: 6813.102 ms
-- Index Scan doc 5.000.050 dong (OFFSET 5.000.000 + LIMIT 50) roi Limit bo 5.000.000 dong dau.
-- LIMIT 50 KHONG the "day xuong" duoi Index Scan vi OFFSET phai bo qua dung 5 trieu dong truoc do.`,
    },
    {
      name: 'explain-first-page.txt',
      lang: 'text',
      content: `-- 2026-03-14 10:31:20 +07, cùng câu, trang đầu (OFFSET 0)
shopviet=# EXPLAIN (ANALYZE, BUFFERS)
SELECT id, order_code, customer_id, status, total_amount, created_at
FROM orders
ORDER BY created_at DESC
LIMIT 50 OFFSET 0;
                                                            QUERY PLAN
-----------------------------------------------------------------------------------------------------------------------------------
 Limit  (cost=0.56..0.68 rows=50 width=72) (actual time=0.041..0.092 rows=50 loops=1)
   Buffers: shared hit=52 read=1
   ->  Index Scan using idx_orders_created on orders  (cost=0.56..3821455.60 rows=50318904 width=72) (actual time=0.038..0.089 rows=50 loops=1)
         Index Cond: (created_at IS NOT NULL)
         Buffers: shared hit=52 read=1
 Planning Time: 0.284 ms
 Execution Time: 0.401 ms
-- Trang dau: Index Scan chi doc 50 dong da sap theo (created_at DESC) -> 0,4 ms.
-- Cung index, cung cau, chi khac OFFSET: 0 vs 5.000.000 -> 0,4 ms vs 6.813 ms (~17.000 lan).`,
    },
    {
      name: 'app-offset-slow.log',
      lang: 'text',
      content: `2026-03-14 10:31:03.118 DEBUG [http-nio-8080-exec-12] o.h.SQL :
    select o1_0.id,o1_0.order_code,o1_0.customer_id,o1_0.status,o1_0.total_amount,o1_0.created_at
    from orders o1_0 order by o1_0.created_at desc offset ? rows fetch first ? rows only
2026-03-14 10:31:09.931 INFO  [http-nio-8080-exec-12] c.s.a.AdminOrderController :
    GET /api/v1/admin/orders?page=100000&size=50 -> 200 in 6813 ms
2026-03-14 10:31:10.204 DEBUG [http-nio-8080-exec-19] o.h.SQL :
    select o1_0.id,o1_0.order_code,o1_0.customer_id,o1_0.status,o1_0.total_amount,o1_0.created_at
    from orders o1_0 order by o1_0.created_at desc offset ? rows fetch first ? rows only
2026-03-14 10:31:10.612 INFO  [http-nio-8080-exec-19] c.s.a.AdminOrderController :
    GET /api/v1/admin/orders?page=0&size=50 -> 200 in 9 ms
-- Pattern: page=0 -> 9 ms; page=100000 -> 6.813 ms. Cang sau cang cham, tuyen tinh theo so dong phai bo qua.
-- JDBC bind: offset = page * size = 100000 * 50 = 5.000.000.`,
    },
  ],
  questions: [
    'Vì sao câu LIMIT 50 OFFSET 5000000 lại đọc 5.000.050 dòng (chỉ ra bằng dòng nào trong EXPLAIN) và vì sao LIMIT 50 không "đẩy" được xuống dưới Index Scan?',
    'So sánh trang đầu (0,4 ms) với trang sâu (6,8 giây): cùng index, cùng câu, chỉ khác OFFSET — điều này nói gì về bản chất của OFFSET?',
    'Bạn sửa thế nào để phân trang không chậm dần theo độ sâu? Trình bày keyset pagination (WHERE (created_at, id) < ... ORDER BY ... LIMIT n), đánh đổi (không nhảy trang ngẫu nhiên, phải nối tiếp), và cách xử lý khi cần "nhảy tới trang bất kỳ".',
  ],
  hints: [
    'Đọc EXPLAIN: Index Scan có "actual ... rows=5000050" còn Limit chỉ "rows=50". OFFSET nghĩa là đọc rồi VỨT 5.000.000 dòng đầu, không có cách nào nhảy thẳng tới vị trí thứ 5.000.000 trong index.',
    'LIMIT nằm ở node cha (Limit) nên không thể push xuống dưới Index Scan khi có OFFSET: muốn biết dòng thứ 5.000.001 thì phải đếm hết 5 triệu dòng phía trước.',
    'Keyset pagination: nhớ giá trị (created_at, id) của dòng cuối trang trước, trang sau dùng WHERE (created_at, id) < (:lastCreatedAt, :lastId) ORDER BY created_at DESC, id DESC LIMIT 50 — Index Scan chỉ đọc đúng 50 dòng, không OFFSET.',
  ],
  answer: `**Tóm tắt:** Câu phân trang dùng {{LIMIT 50 OFFSET 5000000}}: PostgreSQL phải **đọc rồi vứt 5.000.000 dòng đầu** mới tới trang cần, nên Index Scan đọc **5.000.050 dòng** (6,8 giây) dù chỉ trả về 50. Trang đầu (OFFSET 0) chỉ đọc 50 dòng, **0,4 ms** — chênh ~17.000 lần. Bản chất OFFSET là "đếm và bỏ qua", không nhảy thẳng được. Sửa gốc bằng **keyset pagination** (WHERE (created_at, id) < giá trị cuối trang trước, ORDER BY created_at DESC, id DESC LIMIT 50) để mỗi trang chỉ đọc đúng 50 dòng; đánh đổi là không nhảy được tới trang ngẫu nhiên.

### Kiến thức nền: OFFSET thực sự làm gì
Phân trang kiểu cũ (offset/limit) hoạt động như: "bỏ qua N dòng đầu, lấy M dòng tiếp theo". N là {{page * size}}. Với {{page=100000, size=50}}, N = 5.000.000.

Điều quan trọng: **OFFSET không "nhảy" tới vị trí thứ N**. PostgreSQL vẫn phải **duyệt qua N dòng** theo thứ tự sắp xếp rồi **vứt chúng đi**, chỉ giữ M dòng sau đó. Giống như bạn xếp 50 triệu tờ hóa đơn theo thời gian rồi bảo "lấy giúp tôi tờ thứ 5.000.001 đến 5.000.050": người đó vẫn phải lật qua 5 triệu tờ đầu, không có cách nào nhảy thẳng.

Ví dụ đời thường: đọc một cuốn sách 50 triệu trang, "xem 50 trang ở vị trí 5.000.000" — bạn vẫn phải lật từ trang 1, không thể mở đúng trang đó nếu các trang không đánh số mục lục.

### Nguyên nhân gốc, từng bước
1. Index {{idx_orders_created}} trên {{(created_at DESC)}} đã sắp sẵn dữ liệu theo thứ tự mới nhất trước.
2. {{ORDER BY created_at DESC LIMIT 50 OFFSET 5000000}}: planner dùng Index Scan (đúng index, không thiếu index), duyệt theo thứ tự index.
3. Node Index Scan phải trả về đủ **OFFSET + LIMIT = 5.000.050 dòng** cho node Limit phía trên; node Limit bỏ 5.000.000 dòng đầu, giữ 50 dòng cuối.
4. Vì {{LIMIT}} nằm ở node **cha** (Limit) và {{OFFSET}} buộc phải đếm, không có cách nào đẩy LIMIT xuống dưới Index Scan: muốn biết dòng thứ 5.000.001 thì phải đi qua 5 triệu dòng trước.
5. Mỗi dòng Index Scan còn phải **tra heap** (random I/O) để lấy các cột không nằm trong index → {{Buffers: shared hit=5000050 read=18940}} (đọc ~5 triệu page). Đây là lý do trang càng sâu càng chậm, tuyến tính.

### Dẫn chứng
- Artifact 1: **"Index Scan using idx_orders_created ... (actual ... rows=5000050)"** so với **"Limit ... rows=50"**: đọc 5.000.050, trả 50. **"Buffers: shared hit=5000050 read=18940"**, **"Execution Time: 6813.102 ms"**.
- Artifact 2: cùng câu, OFFSET 0: **"Index Scan ... rows=50"**, **"Buffers: shared hit=52 read=1"**, **"Execution Time: 0.401 ms"**. Chênh 6813/0,4 ≈ **17.000 lần** chỉ vì OFFSET.
- Artifact 3: log ứng dụng {{page=0 -> 9 ms}}, {{page=100000 -> 6813 ms}}; JDBC bind {{offset = page * size = 5.000.000}}.

### Cách sửa
**Cách đúng: keyset pagination (còn gọi seek method).** Thay vì "bỏ qua N dòng", ta nhớ **giá trị sắp xếp của dòng cuối trang trước** rồi trang sau bắt đầu ngay sau giá trị đó:
~~~sql
-- Trang đầu
SELECT id, order_code, customer_id, status, total_amount, created_at
FROM orders
ORDER BY created_at DESC, id DESC
LIMIT 50;
-- Trang sau: truyền :lastCreatedAt, :lastId = created_at, id của dòng cuối trang trước
SELECT id, order_code, customer_id, status, total_amount, created_at
FROM orders
WHERE (created_at, id) < (:lastCreatedAt, :lastId)
ORDER BY created_at DESC, id DESC
LIMIT 50;
~~~
Với index {{(created_at DESC, id DESC)}}, mỗi trang chỉ **Index Scan đúng 50 dòng** rồi dừng — không OFFSET, không đọc rác. Kết quả ~0,4 ms cho **mọi** trang, kể cả trang thứ 100.000.

Vì sao dùng cả cặp (created_at, id): {{created_at}} có thể trùng ở nhiều đơn; nếu chỉ so {{created_at < :last}} sẽ bỏ sót các đơn cùng thời điểm với dòng cuối. Thêm {{id}} làm khóa phân định duy nhất, đảm bảo không sót, không lặp.

**Đánh đổi của keyset:**
- Không nhảy được tới "trang 100.000" một cách ngẫu nhiên; chỉ đi tuần tự (trang sau dựa trên trang trước). Với UI admin cần nhảy trang, đây là hạn chế.
- Phải luôn sắp theo một khóa **duy nhất, ổn định** (created_at + id). Nếu người dùng đổi tiêu chí sắp (theo amount), phải đổi cặp khóa tương ứng và có index phù hợp.

**Khi buộc phải "nhảy tới trang bất kỳ":**
- Giữ OFFSET nhưng **giới hạn độ sâu** (ví dụ chỉ cho tới trang 1.000) — đủ cho đa số nhu cầu; trang sâu hơn chuyển sang lọc theo ngày/khoảng thời gian.
- Dùng **bảng tổng hợp/phân trang theo khoảng** (ví dụ "theo ngày", mỗi ngày là một "trang" dùng index created_at) thay vì trang số.
- Với dữ liệu tĩnh, có thể dựng **materialized view** đã sắp + số thứ tự, nhưng tốn công và dễ lệch khi dữ liệu đổi.

### Phòng ngừa và monitoring
- Cấm OFFSET sâu trong code review: nếu {{offset > 10000}} thì cảnh báo; mặc định dùng keyset cho API danh sách.
- Bật {{auto_explain}} ({{log_min_duration = 500}}, {{log_analyze = on}}); cảnh báo khi một Index Scan có {{actual rows}} gấp nhiều lần {{LIMIT}}.
- Theo dõi {{pg_stat_statements}}: query có {{OFFSET}} lớn sẽ có {{mean_exec_time}} tăng dần theo trang; dashboard p95 theo endpoint.
- Test hiệu năng với trang sâu (không chỉ trang đầu) — lỗi này chỉ lộ ở trang sâu.

> Senior tip: "Trang đầu nhanh, trang sâu chậm dần" là dấu hiệu kinh điển của OFFSET. Rất nhiều hệ thống chỉ test trang 1 nên lọt lỗi này lên production, rồi admin bấm tới trang 50.000 là API treo. Quy tắc của tôi: **mọi API danh sách dùng keyset pagination mặc định**, chỉ dùng OFFSET cho "trang đầu + vài trang" với độ sâu bị giới hạn. Và nhớ: keyset cần khóa sắp xếp duy nhất (thêm id vào created_at) — nếu quên, bạn sẽ thấy đơn bị lặp hoặc mất ở ranh giới các dòng cùng thời điểm.`,
  rubric: [
    'Chỉ đúng nguyên nhân: OFFSET 5.000.000 buộc Index Scan đọc rồi vứt 5 triệu dòng (actual rows=5000050) mới trả 50, LIMIT không đẩy xuống dưới được vì OFFSET phải đếm',
    'Dẫn chứng đúng: artifact 1 Index Scan rows=5000050 / Limit rows=50 / 6813 ms so với artifact 2 OFFSET 0 rows=50 / 0,4 ms (chênh ~17.000 lần)',
    'Giải thích đúng bản chất OFFSET là "đọc và bỏ qua", không nhảy thẳng, và vì sao trang càng sâu càng chậm tuyến tính',
    'Đề xuất sửa đúng: keyset pagination WHERE (created_at, id) < (:last) ORDER BY created_at DESC, id DESC LIMIT 50, giải thích vì sao cần cặp (created_at, id) duy nhất',
    'Nêu đánh đổi (không nhảy trang ngẫu nhiên) và cách xử lý khi cần nhảy trang (giới hạn độ sâu, lọc theo khoảng/ngày, materialized view); có monitoring auto_explain/pg_stat_statements',
  ],
  tags: ['postgresql', 'pagination', 'offset', 'keyset-pagination', 'index', 'explain', 'order-by-limit'],
},
{
  id: 'lab-sql-065',
  category: 'sql',
  title: 'NOT IN với NULL trong danh sách con: báo cáo trả 0 dòng dù có 1,8 triệu khách hợp lệ',
  level: 'senior',
  scenario: `**Bối cảnh.** Nền tảng bán hàng B2B **OrderHub** chạy {{report-service}} (Spring Boot 3.3, JdbcTemplate, PostgreSQL 15.6 trên RDS). Bảng {{customer}} có **2.000.000 dòng**, bảng {{orders}} có **61.400.000 dòng** (mỗi đơn có {{customer_id}}). Phòng vận hành cần báo cáo "danh sách khách hàng **chưa từng** có đơn bị hủy" để gọi lại chăm sóc, gọi câu:
~~~sql
SELECT c.id, c.name, c.phone
FROM customer c
WHERE c.id NOT IN (
  SELECT o.customer_id FROM orders o WHERE o.status = 'CANCELLED'
);
~~~
Bảng có index {{idx_orders_customer}} trên {{(customer_id)}}, {{idx_orders_status}} trên {{(status)}}.

**Triệu chứng (14/03/2026, 11:00).** Câu báo cáo trả về **0 dòng** trong **1,9 giây**, dù thực tế có tới ~1,8 triệu khách chưa từng có đơn hủy. Đội vận hành tưởng dữ liệu sai, kiểm tra tay vài khách thì thấy rõ họ hợp lệ. Khi đổi sang câu {{NOT EXISTS}} tương đương, câu trả về **1.842.117 dòng** trong 1,2 giây. Không ai đổi dữ liệu giữa hai lần.

**Việc bạn có.** Ba artifact: câu NOT IN kèm kết quả 0 dòng, câu NOT EXISTS kèm kết quả đúng, và snapshot dữ liệu cho thấy một đơn CANCELLED có {{customer_id = NULL}}. Hãy chỉ ra vì sao NOT IN trả 0 dòng, và vì sao NOT EXISTS lại đúng.`,
  artifacts: [
    {
      name: 'not-in-zero-rows.txt',
      lang: 'text',
      content: `-- 2026-03-14 11:02:10 +07, RDS orderhub-primary (PostgreSQL 15.6)
orderhub=# EXPLAIN (ANALYZE, BUFFERS)
SELECT c.id, c.name, c.phone
FROM customer c
WHERE c.id NOT IN (
  SELECT o.customer_id FROM orders o WHERE o.status = 'CANCELLED'
);
                                                     QUERY PLAN
--------------------------------------------------------------------------------------------------------------------
 Hash Anti Join  (cost=1.42..284512.30 rows=1 width=64) (actual time=1902.441..1902.463 rows=0 loops=1)
   Hash Cond: (c.id = o.customer_id)
   Buffers: shared hit=184220 read=41200
   ->  Seq Scan on customer c  (cost=0.00..32412.00 rows=2000000 width=64) (actual time=0.041..312.118 rows=2000000 loops=1)
         Buffers: shared hit=18200 read=2100
    ->  Hash  (cost=1.42..1.42 rows=157885 width=8) (actual time=0.412..0.412 rows=157885 loops=1)
         Buckets: 1024  Batches: 1  Memory Usage: 9kB
         Buffers: shared read=18
          ->  Seq Scan on orders o  (cost=0.00..251880.00 rows=157885 width=8) (actual time=0.512..1580.221 rows=157885 loops=1)
               Filter: ((status)::text = 'CANCELLED'::text)
                Rows Removed by Filter: 61242115
               Buffers: shared hit=166020 read=39100
-- Ket qua: 0 dong (rows=0). Danh sach con tra ve 157.885 dong (157.883 khach + 2 don customer_id NULL), trong do co gia tri NULL -> khong dong nao thoa NOT IN.
-- Seq Scan orders tra ve 157.885 dong CANCELLED, gom 2 dong customer_id = NULL (don khach vang lai/import loi): chi can mot gia tri NULL la du pha NOT IN.`,
    },
    {
      name: 'not-exists-correct.txt',
      lang: 'text',
      content: `-- 2026-03-14 11:03:40 +07, CUNG du lieu, doi sang NOT EXISTS
orderhub=# EXPLAIN (ANALYZE, BUFFERS)
SELECT c.id, c.name, c.phone
FROM customer c
WHERE NOT EXISTS (
  SELECT 1 FROM orders o
  WHERE o.customer_id = c.id AND o.status = 'CANCELLED'
);
                                                     QUERY PLAN
--------------------------------------------------------------------------------------------------------------------
 Hash Anti Join  (cost=1.42..284512.30 rows=1842117 width=64) (actual time=0.041..1187.882 rows=1842117 loops=1)
   Hash Cond: (c.id = o.customer_id)
   Buffers: shared hit=184220 read=41200
   ->  Seq Scan on customer c  (cost=0.00..32412.00 rows=2000000 width=64) (actual time=0.031..298.441 rows=2000000 loops=1)
         Buffers: shared hit=18200 read=2100
   ->  Hash  (cost=1.42..1.42 rows=157883 width=8) (actual time=0.402..0.402 rows=157883 loops=1)
         ->  Seq Scan on orders o  (cost=0.00..251880.00 rows=157883 width=8) (actual time=0.512..1120.331 rows=157883 loops=1)
               Filter: ((status)::text = 'CANCELLED'::text)
               Rows Removed by Filter: 61242117
               Buffers: shared hit=166020 read=39100
-- Ket qua: 1.842.117 dong (rows=1842117). NOT EXISTS khong bi NULL trong danh sach con lam sai ket qua.
-- (2.000.000 khach - 157.883 khach co don huy = 1.842.117 khach chua tung co don huy.)`,
    },
    {
      name: 'data-snapshot.txt',
      lang: 'text',
      content: `-- 2026-03-14 11:04:50 +07
-- (1) Dem don CANCELLED va so khach co don huy
 orderhub=# SELECT count(*) AS cancelled_orders FROM orders WHERE status = 'CANCELLED';
 cancelled_orders
 ------------------
           157885
(1 row)

orderhub=# SELECT count(DISTINCT customer_id) AS cancelled_customers
FROM orders WHERE status = 'CANCELLED' AND customer_id IS NOT NULL;
 cancelled_customers
---------------------
              157883
(1 row)

-- (2) Don CANCELLED co customer_id NULL (nguon goc cua loi)
orderhub=# SELECT id, order_code, customer_id, status, created_at
FROM orders
WHERE status = 'CANCELLED' AND customer_id IS NULL
LIMIT 5;
    id     | order_code | customer_id |  status   |     created_at
-----------+------------+-------------+-----------+---------------------
  88120031  | ORD-2025-11-30-77213 |      NULL | CANCELLED | 2025-11-30 09:12:44+07
  90114477  | ORD-2026-01-08-11902 |      NULL | CANCELLED | 2026-01-08 15:40:02+07
(2 rows)
-- 2 don CANCELLED dau tien co customer_id NULL: don tao bo (guest checkout) hoac import loi tu he thong cu.

-- (3) Kiem chung: 2.000.000 - 157.883 = 1.842.117 dung bang ket qua NOT EXISTS.
orderhub=# SELECT 2000000 - 157883 AS expected;
 expected
----------
  1842117
(1 row)`,
    },
  ],
  questions: [
    'Vì sao câu NOT IN trả về 0 dòng dù có 1,8 triệu khách hợp lệ? Giải thích vai trò của giá trị NULL trong danh sách con theo logic ba trị (three-valued logic) của SQL.',
    'Dẫn chứng từ artifact: chỉ ra dòng nào cho thấy danh sách con chỉ có 1 giá trị NULL, và vì sao "1 giá trị NULL" đủ làm cả câu NOT IN trả rỗng.',
    'Bạn sửa thế nào (NOT EXISTS, hoặc thêm IS NOT NULL trong subquery)? Vì sao NOT EXISTS không bị lỗi này, và khi nào hai cách cho kết quả khác nhau về hiệu năng?',
  ],
  hints: [
    'NOT IN (danh sách) tương đương AND của các phép !=: c.id NOT IN (a, b, NULL) = c.id <> a AND c.id <> b AND c.id <> NULL. Vì c.id <> NULL là NULL (không xác định), cả biểu thức AND thành NULL với mọi c.id -> không dòng nào được coi là TRUE -> 0 dòng.',
    'Trong artifact 1, Seq Scan orders trả 157.885 dòng (rows=157885), trong đó có 2 dòng customer_id = NULL; Hash Anti Join rows=0. Chỉ cần MỘT giá trị NULL trong danh sách là đủ phá cả NOT IN.',
    'NOT EXISTS dùng anti-join theo từng dòng, không so sánh với NULL của danh sách con; nó kiểm tra "có tồn tại đơn CANCELLED của chính khách này không" nên NULL trong orders không ảnh hưởng. Ngoài ra nên thêm WHERE customer_id IS NOT NULL để dữ liệu sạch.',
  ],
  answer: `**Tóm tắt:** Câu {{NOT IN (SELECT customer_id FROM orders WHERE status='CANCELLED')}} trả **0 dòng** vì trong danh sách con có **một giá trị {{customer_id = NULL}}** (2 đơn CANCELLED của khách vãng lai/import lỗi). Theo logic ba trị của SQL, {{NOT IN}} là AND của các phép {{!=}}; vì {{x <> NULL}} luôn là {{NULL}} (không xác định), cả biểu thức thành NULL với mọi khách → không dòng nào TRUE → rỗng. Câu {{NOT EXISTS}} tương đương trả **1.842.117 dòng** đúng (1,2 giây) vì nó dùng anti-join theo từng dòng, không bị NULL trong danh sách con làm sai. Sửa: dùng {{NOT EXISTS}} (hoặc thêm {{WHERE customer_id IS NOT NULL}} trong subquery), và dọn dữ liệu NULL.

### Kiến thức nền: logic ba trị (three-valued logic) của SQL
SQL không chỉ có TRUE/FALSE mà có thêm **NULL = "không xác định"**. Mọi phép so sánh với NULL đều cho NULL:
- {{5 = NULL}} → NULL
- {{5 <> NULL}} → NULL
- {{NULL = NULL}} → NULL (không phải TRUE!)

Trong mệnh đề WHERE, chỉ dòng nào có biểu thức **TRUE** mới được giữ; NULL và FALSE đều bị loại.

{{NOT IN (danh sách)}} được định nghĩa tương đương:
~~~text
x NOT IN (a, b, c)  ==  x <> a AND x <> b AND x <> c
~~~
Nếu danh sách chứa NULL, ví dụ {{x NOT IN (a, NULL)}}:
~~~text
x <> a AND x <> NULL
= (TRUE hoặc FALSE) AND NULL
= NULL   (vì TRUE AND NULL = NULL, FALSE AND NULL = FALSE)
~~~
Với x khác a: {{x <> a}} = TRUE, {{TRUE AND NULL}} = **NULL** → loại. Với x = a: FALSE AND NULL = FALSE → loại. Kết quả: **mọi dòng đều bị loại** → 0 dòng. Đó là lý do chỉ cần **một** NULL trong danh sách là đủ phá toàn bộ NOT IN.

Ví dụ đời thường: "Hãy chọn mọi người KHÔNG có tên trong danh sách {An, (bỏ trống)}". Vì có một mục bỏ trống không xác định, bạn không thể khẳng định chắc chắn bất kỳ ai "không có trong danh sách" → không chọn được ai.

### Nguyên nhân gốc, từng bước
1. Danh sách con {{SELECT customer_id FROM orders WHERE status='CANCELLED'}} trả về 157.883 khách **cộng 1 giá trị NULL** (2 đơn CANCELLED có {{customer_id IS NULL}}).
2. {{NOT IN}} biến thành AND của ~157.884 phép {{!=}}. Vì có một phép {{c.id <> NULL}} = NULL, cả chuỗi AND thành NULL với mọi c.id.
3. WHERE chỉ giữ dòng TRUE → không dòng nào được giữ → **0 dòng**.
4. Planner chọn Hash Anti Join, nhưng vì danh sách con chứa NULL, kết quả anti-join là rỗng ({{rows=0}} trong artifact 1).
5. Câu {{NOT EXISTS}} viết theo kiểu "không tồn tại đơn CANCELLED **của chính khách này**" ({{o.customer_id = c.id}}), là anti-join từng dòng, không so sánh với NULL của toàn danh sách → trả đúng 1.842.117 dòng.

### Dẫn chứng
- Artifact 1: **"Hash Anti Join ... rows=0"**, Seq Scan orders **"rows=157885"** (gồm 2 dòng customer_id NULL), **"Execution Time: 1902 ms"**, kết quả 0 dòng.
- Artifact 3: {{SELECT ... WHERE status='CANCELLED' AND customer_id IS NULL}} trả **2 dòng** — nguồn gốc của NULL; {{count(DISTINCT customer_id) ... IS NOT NULL = 157883}}; {{2.000.000 − 157.883 = 1.842.117}}.
- Artifact 2: cùng dữ liệu, NOT EXISTS trả **rows=1842117**, **"Execution Time: 1187 ms"**.

### Cách sửa
**Cách 1 — NOT EXISTS (khuyên dùng):**
~~~sql
SELECT c.id, c.name, c.phone
FROM customer c
WHERE NOT EXISTS (
  SELECT 1 FROM orders o
  WHERE o.customer_id = c.id AND o.status = 'CANCELLED'
);
~~~
NOT EXISTS không bị NULL trong danh sách con; planner thường tối ưu thành anti-join hiệu quả.

**Cách 2 — giữ NOT IN nhưng lọc NULL trong subquery:**
~~~sql
SELECT c.id, c.name, c.phone
FROM customer c
WHERE c.id NOT IN (
  SELECT o.customer_id FROM orders o
  WHERE o.status = 'CANCELLED' AND o.customer_id IS NOT NULL
);
~~~
Thêm {{IS NOT NULL}} loại bỏ NULL khỏi danh sách, NOT IN hoạt động đúng. Tuy nhiên NOT EXISTS vẫn an toàn hơn về mặt ngữ nghĩa (không phải nhớ lọc NULL).

**Dọn dữ liệu gốc:** 2 đơn CANCELLED có {{customer_id NULL}} là dữ liệu bẩn (guest checkout hoặc import lỗi). Cần quy định: đơn vãng lai dùng cột riêng ({{guest_email}}) thay vì để {{customer_id NULL}}, hoặc backfill; thêm constraint/trigger để không phát sinh NULL ngoài ý muốn.

### Khi nào NOT IN và NOT EXISTS khác nhau
- **NULL trong danh sách con:** NOT IN sai (như trên), NOT EXISTS đúng. Đây là khác biệt quan trọng nhất.
- **Hiệu năng:** với danh sách con lớn, planner thường biến cả hai thành anti-join; nhưng NOT EXISTS cho planner linh hoạt hơn (có thể dùng index theo {{customer_id, status}}). NOT IN đôi khi bị planner coi là "một danh sách phải vật chất hóa" (materialize) rồi so sánh.
- **Khuyến nghị:** mặc định dùng NOT EXISTS cho "không tồn tại"; chỉ dùng NOT IN khi chắc chắn danh sách con không có NULL (hoặc đã lọc IS NOT NULL).

### Phòng ngừa và monitoring
- Quy tắc review: **không dùng NOT IN với subquery** trên cột có thể NULL; dùng NOT EXISTS.
- Nếu buộc dùng NOT IN, bắt buộc {{WHERE ... IS NOT NULL}} trong subquery.
- Thêm constraint {{CHECK (customer_id IS NOT NULL)}} cho đơn có chủ, hoặc tách guest checkout sang cột riêng.
- Test với dữ liệu có NULL (edge case) — lỗi này chỉ lộ khi có NULL, không lộ trên dữ liệu sạch.
- Monitoring: alert khi báo cáo trả 0 dòng bất thường (so với trung bình) — 0 dòng đột ngột là dấu hiệu logic sai.

> Senior tip: {{NOT IN}} với subquery là **cái bẫy NULL kinh điển** đi vào mọi cuộc phỏng vấn SQL. Chỉ cần một NULL trong danh sách, cả câu trả rỗng mà không báo lỗi — rất khó debug vì "không có gì sai về cú pháp". Quy tắc của tôi: **mặc định dùng NOT EXISTS cho mọi "không tồn tại"**, và khi thấy NOT IN thì hỏi ngay "danh sách con có NULL không?". Và nhớ: 0 dòng đột ngột trong báo cáo không phải là "không có dữ liệu" — hãy nghi ngờ logic NULL trước khi nghi ngờ dữ liệu.`,
  rubric: [
    'Chỉ đúng nguyên nhân: danh sách con chứa một customer_id NULL khiến NOT IN (logic ba trị, x <> NULL = NULL) trả 0 dòng cho mọi khách',
    'Dẫn chứng đúng: artifact 1 Hash Anti Join rows=0 + Seq Scan orders rows=157885 (có NULL), artifact 3 có 2 đơn CANCELLED customer_id NULL và 2.000.000 − 157.883 = 1.842.117, artifact 2 NOT EXISTS rows=1842117',
    'Giải thích đúng logic ba trị: NOT IN = AND các !=, TRUE AND NULL = NULL nên mọi dòng bị loại',
    'Đề xuất sửa đúng: dùng NOT EXISTS, hoặc NOT IN kèm WHERE customer_id IS NOT NULL trong subquery; dọn dữ liệu NULL (guest checkout/constraint)',
    'Nêu khác biệt NOT IN vs NOT EXISTS về NULL và hiệu năng, cùng phòng ngừa (review rule, test edge case NULL, alert 0 dòng bất thường)',
  ],
  tags: ['postgresql', 'not-in', 'not-exists', 'null', 'three-valued-logic', 'anti-join', 'data-quality'],
},
{
  id: 'lab-sql-066',
  category: 'sql',
  title: 'Báo cáo chậm vì thống kê lỗi thời: planner ước lượng 120 dòng nhưng thực tế 1,8 triệu',
  level: 'senior',
  scenario: `**Bối cảnh.** Hệ thống báo cáo RetailHub chạy service reporting-service (Spring Boot 3.3, PostgreSQL 15.6). Bảng order_item giữ chi tiết từng dòng hàng: sau 18 tháng đã có 9.812.440 dòng. Mỗi sáng 08:00, job báo cáo "Doanh thu theo danh mục tháng trước" chạy EXPLAIN ANALYZE và mất 14 phút thay vì ~40 giây như đầu năm.

**Triệu chứng (14/03/2026).** CPU RDS chạm 95%, thời gian chạy query báo cáo tăng từ 40 giây lên 14 phút. Plan cho thấy planner chọn Nested Loop với outer là bảng nhỏ category (42 dòng) và inner là order_item (9,8 triệu dòng) — inner trả về tới 1,8 triệu dòng. Thống kê cho thấy planner ước lượng kết quả join chỉ 120 dòng nhưng thực tế 1.800.000 dòng.

**Điều đã thử, không ăn.** Thêm index trên (category_id, created_at), tăng work_mem lên 512 MB, rewrite query dùng CTE — plan vẫn Nested Loop. DBA nghi ngờ thiếu index nhưng index đã có sẵn.

**Việc bạn có.** Ba artifact: EXPLAIN ANALYZE lúc 08:05, pg_stat_user_tables cho thấy last_analyze đã 21 ngày trước, và autovacuum settings hiện tại. Hãy chỉ ra vì sao thống kê lỗi thời khiến plan sai, và đề xuất cách sửa.`,
  artifacts: [
    {
      name: 'explain-category-report.txt',
      lang: 'text',
      content: `-- 2026-03-14 08:05:11 +07, RDS retailhub-reporting-primary (PostgreSQL 15.6)
retail=# EXPLAIN (ANALYZE, BUFFERS)
SELECT c.name, sum(oi.amount) AS revenue
FROM order_item oi JOIN category c ON c.id = oi.category_id
WHERE oi.created_at >= '2026-02-01' AND oi.created_at < '2026-03-01'
GROUP BY c.name;
                                                              QUERY PLAN
------------------------------------------------------------------------------------------------------------------------------------
 HashAggregate  (cost=... rows=120 width=48) (actual time=839214.5..839214.7 rows=42 loops=1)
   Group Key: c.name
   ->  Nested Loop  (cost=0.43..31.2 rows=120 width=24) (actual time=0.041..835102.3 rows=1800000 loops=1)
         ->  Seq Scan on category c  (cost=0.00..1.42 rows=42 width=32) (actual time=0.012..0.041 rows=42 loops=1)
         ->  Index Scan using idx_order_item_category_created on order_item oi  (cost=0.43..0.71 rows=3 width=16) (actual time=0.019..19883.4 rows=42857 loops=42)
               Index Cond: ((category_id = c.id) AND (created_at >= '2026-02-01') AND (created_at < '2026-03-01'))
               Buffers: shared hit=1842117 read=12045
 Planning Time: 0.312 ms
 Execution Time: 839214.9 ms
(10 rows)

Time: 839215.2 ms
`,
    },
    {
      name: 'pg-stat-tables.txt',
      lang: 'text',
      content: `-- 2026-03-14 08:12 +07, RDS retailhub-reporting-primary
retail=# SELECT relname, n_live_tup, n_dead_tup, last_vacuum, last_analyze, last_autoanalyze
FROM pg_stat_user_tables WHERE relname IN ('order_item','category');
   relname   | n_live_tup | n_dead_tup | last_vacuum |      last_analyze       | last_autoanalyze
-------------+------------+------------+-------------+-------------------------+------------------
 order_item  |    9812440 |     184212 | 2026-02-21 | 2026-02-21 03:14:22+07 | 2026-02-21 03:14:22+07
 category    |         42 |          0 | 2026-03-14 | 2026-03-14 07:55:01+07 | 2026-03-14 07:55:01+07
`,
    },
    {
      name: 'autovacuum-settings.txt',
      lang: 'text',
      content: `-- 2026-03-14 08:15 +07
retail=# SHOW autovacuum_analyze_scale_factor;
 autovacuum_analyze_scale_factor
---------------------------------
 0.1
retail=# SHOW autovacuum_analyze_threshold;
 autovacuum_analyze_threshold
------------------------------
 50
`,
    },
  ],
  questions: [
    'Vì sao planner chọn Nested Loop và ước lượng kết quả join chỉ 120 dòng trong khi thực tế 1.800.000? Dẫn chứng từ artifact.',
    'Vì sao thêm index không giải quyết? Nguyên tắc nào quyết định chọn Nested Loop vs Hash Join?',
    'Bạn sẽ sửa thế nào (ngắn hạn và dài hạn) để plan đúng và không tái diễn?',
  ],
  hints: [
    'So sánh last_analyze của order_item (21 ngày trước) với số dòng thực tế n_live_tup = 9.812.440; planner dùng thống kê cũ nên ước lượng sai.',
    'Nested Loop hiệu quả khi outer nhỏ và inner trả ít dòng; khi inner trả tới 1,8 triệu dòng thì Hash Join/Seq Scan + aggregate hiệu quả hơn.',
    'Sửa: chạy ANALYZE order_item; điều chỉnh autovacuum_analyze_scale_factor cho bảng lớn (ví dụ 0.01 hoặc threshold cố định); theo dõi last_analyze.',
  ],
  answer: `**Tóm tắt:** Thống kê của bảng order_item đã 21 ngày tuổi (last_analyze 21/02), trong khi bảng tăng từ ~8 triệu lên 9,8 triệu dòng. Planner dựa trên phân phối cũ nên ước lượng kết quả join chỉ 120 dòng (thực tế 1,8 triệu) và chọn Nested Loop — outer là category (42 dòng), mỗi dòng kích hoạt một Index Scan vào order_item trả về ~42.857 dòng → 42 × 42.857 ≈ 1,8 triệu dòng join, đọc ~1,84 triệu buffer (shared hit=1842117) → 14 phút. Sửa ngay bằng ANALYZE; sửa lâu dài bằng điều chỉnh autovacuum_analyze_scale_factor theo bảng và monitoring last_analyze.

### Nguyên nhân gốc
PostgreSQL chọn kế hoạch dựa trên thống kê (pg_statistic) được cập nhật bởi ANALYZE/autovacuum. Khi thống kê lỗi thời, ước lượng số dòng (rows) sai → planner chọn plan sai. Ở đây kết quả join (Nested Loop output) được ước lượng 120 dòng nhưng thực tế 1,8 triệu → Nested Loop trở thành thảm hoạ: outer là category (42 dòng) × 42.857 dòng inner mỗi loop = 1,8 triệu dòng join (chỉ 42 lần Index Scan nhưng mỗi lần trả 42.857 dòng).

### Dẫn chứng
- Artifact 1: Nested Loop rows=120 (ước lượng kết quả join) vs actual rows=1800000; Index Scan inner rows=42857 loops=42; Execution Time 839214.9 ms (~14 phút); Buffers shared hit=1842117.
- Artifact 2: last_analyze = 2026-02-21 (21 ngày trước), n_live_tup = 9.812.440; category last_analyze = hôm nay.
- Artifact 3: autovacuum_analyze_scale_factor = 0.1 → với 9,8 triệu dòng, autovacuum chỉ analyze khi thay đổi 981k dòng (10%) — quá muộn cho bảng lớn thay đổi nhanh.

### Cách sửa ngắn hạn
- Chạy ANALYZE order_item (hoặc ANALYZE VERBOSE order_item) để cập nhật thống kê ngay.
- Kiểm tra plan lại: kỳ vọng Hash Join hoặc Seq Scan + aggregate, thời gian ~40 giây.
- Nếu cần ngay: đặt enable_nestloop = off tạm cho session báo cáo (chỉ workaround, không phải fix).

### Cách sửa dài hạn
- Điều chỉnh per-table: ALTER TABLE order_item SET (autovacuum_analyze_scale_factor = 0.01, autovacuum_analyze_threshold = 10000) → analyze khi thay đổi 1% (~98k dòng) thay vì 10%.
- Với bảng append-only lớn: cân nhắc analyze thủ công trong job nightly hoặc sau bulk load.
- Theo dõi pg_stat_user_tables.last_analyze và alert khi > N ngày cho bảng lớn.
- Cân nhắc partitioning theo tháng để analyze từng partition nhỏ hơn.

### Phòng ngừa và monitoring
- Alert khi now() - last_analyze > 7 ngày cho bảng > 1 triệu dòng.
- So sánh estimated rows vs actual rows trong EXPLAIN ANALYZE (nếu lệch > 10x → thống kê lỗi thời).
- Bật auto_explain log_min_duration để bắt plan sai sớm.
- Quy tắc review: mọi query báo cáo kèm EXPLAIN ANALYZE trên dữ liệu production-size.

> Senior tip: Khi thấy Nested Loop với outer lớn, đừng vội thêm index — hãy kiểm tra thống kê trước. 90% trường hợp "plan sai" là do last_analyze quá cũ. ANALYZE là câu lệnh rẻ nhất để sửa plan sai mà không đổi code.`,
  rubric: [
    'Chỉ đúng nguyên nhân: thống kê lỗi thời (last_analyze 21 ngày) khiến planner ước lượng sai (120 vs 1.8 triệu) và chọn Nested Loop',
    'Dẫn chứng đúng: Execution Time 839214.9 ms, Nested Loop rows=120 actual 1800000, last_analyze 2026-02-21, autovacuum_analyze_scale_factor 0.1',
    'Giải thích đúng cơ chế: planner dựa pg_statistic; Nested Loop hiệu quả khi outer nhỏ',
    'Đề xuất sửa đúng: ANALYZE ngay; điều chỉnh autovacuum_analyze_scale_factor per-table; monitoring last_analyze',
    'Có phòng ngừa: alert last_analyze cũ, so sánh estimated vs actual rows, auto_explain',
  ],
  tags: ['postgresql', 'analyze', 'autovacuum', 'statistics', 'planner', 'nested-loop'],
},
{
  id: 'lab-sql-067',
  category: 'sql',
  title: 'Bảng phình to do transaction mở lâu: session "idle in transaction" 6 giờ',
  level: 'senior',
  scenario: `**Bối cảnh.** Service order-service (Spring Boot 3.3, PostgreSQL 15.6) xử lý đơn hàng. Bảng orders bị phình to (bloat): heap tăng từ 1,2 GB lên 8,4 GB dù số dòng chỉ tăng 30%. Query chậm dần, vacuum không thu hồi được không gian. pg_stat_activity cho thấy một session "idle in transaction" đã mở 6 giờ 12 phút từ 02:00 (batch job reconcile). n_dead_tup của bảng orders tăng lên 4,2 triệu; autovacuum chạy nhưng không thể vacuum các dòng bị transaction cũ giữ (xmin horizon). Query p95 tăng từ 80 ms lên 1,4 giây. Điều đã thử, không ăn: VACUUM FULL, tăng autovacuum_vacuum_scale_factor, restart DB — bloat quay lại trong 3 ngày. Hãy chỉ ra nguyên nhân gốc và đề xuất cách sửa.`,
  artifacts: [
    { name: 'pg-stat-activity.txt', lang: 'text', content: `-- 2026-03-14 08:12:47 +07, RDS order-service-primary
orderdb=# SELECT pid, state, now() - xact_start AS xact_age, wait_event_type, wait_event, left(query, 80) AS query
FROM pg_stat_activity WHERE state = 'idle in transaction' ORDER BY xact_start;
   pid   |       state        |   xact_age   | wait_event_type | wait_event |                              query
---------+--------------------+--------------+-----------------+------------+--------------------------------------------------------------
  88421 | idle in transaction | 06:12:47.891 | Client          | ClientRead | BEGIN; SELECT ... FROM orders WHERE status='PENDING' FOR UPDATE
  91203 | idle in transaction | 00:04:12.003 | Client          | ClientRead | BEGIN; UPDATE orders SET status='CONFIRMED' WHERE id=$1
` },
    { name: 'pg-stat-tables-bloat.txt', lang: 'text', content: `-- 2026-03-14 08:12:40 +07
orderdb=# SELECT relname, n_live_tup, n_dead_tup, pg_size_pretty(pg_total_relation_size(relid)) AS total_size, last_autovacuum
FROM pg_stat_user_tables WHERE relname IN ('orders','order_item');
   relname   | n_live_tup | n_dead_tup | total_size |     last_autovacuum
-------------+------------+------------+------------+-------------------------
 orders      |   1204551  |    4218834 | 8412 MB    | 2026-03-14 07:55:01+07
 order_item  |   3613653  |     884211 | 4102 MB    | 2026-03-14 07:56:14+07
` },
    { name: 'app-reconcile-log.txt', lang: 'text', content: `2026-03-14 02:00:00.118 INFO  [reconcile-job-1] c.v.o.ReconcileJob : start reconcile pending orders
2026-03-14 02:00:00.201 DEBUG [reconcile-job-1] o.h.SQL : BEGIN
2026-03-14 02:00:00.214 DEBUG [reconcile-job-1] o.h.SQL : SELECT o.id,o.status FROM orders o WHERE o.status='PENDING' FOR UPDATE
2026-03-14 02:00:00.412 DEBUG [reconcile-job-1] o.h.SQL : (processing 1204 rows, calling external payment gateway per row...)
2026-03-14 02:00:00.412 WARN  [reconcile-job-1] c.v.o.ReconcileJob : external gateway call slow, retrying...
2026-03-14 08:12:47.902 ERROR [reconcile-job-1] c.v.o.ReconcileJob : gateway timeout after 6h, aborting
2026-03-14 08:12:47.903 DEBUG [reconcile-job-1] o.h.SQL : ROLLBACK
` },
  ],
  questions: ['Vì sao transaction mở 6 giờ khiến bảng orders phình to và vacuum không thu hồi được? Dẫn chứng từ artifact.', 'Vì sao VACUUM FULL chỉ giải quyết tạm thời và bloat quay lại trong 3 ngày?', 'Bạn sẽ sửa thế nào (code + DB config) để không còn transaction mở lâu và bloat không tái diễn?'],
  hints: ['PostgreSQL MVCC: transaction cũ giữ xmin horizon, vacuum không thể thu hồi dòng đã chết có xmin > oldest xact; n_dead_tup tăng.', 'Session "idle in transaction" giữ transaction mở khi client không gửi commit/rollback; nguyên nhân thường là code giữ session (open-in-view, long-running job).', 'Sửa code: không gọi external service trong transaction; tách batch nhỏ, commit từng chunk; đặt idle_in_transaction_session_timeout.'],
  answer: `**Tóm tắt:** Transaction reconcile mở 6 giờ 12 phút (từ 02:00) vì gọi external payment gateway bên trong transaction và không commit/rollback. PostgreSQL MVCC giữ xmin horizon tại transaction cũ → autovacuum không thể thu hồi 4,2 triệu dòng đã chết → heap phình từ 1,2 GB lên 8,4 GB. Sửa code: không gọi external service trong transaction; xử lý từng chunk nhỏ với commit; đặt idle_in_transaction_session_timeout. Sửa DB: theo dõi idle in transaction và alert.

### Nguyên nhân gốc
PostgreSQL dùng MVCC: mỗi UPDATE/DELETE tạo dòng mới và đánh dấu dòng cũ "đã chết" (dead tuple), nhưng dead tuple chỉ được thu hồi bởi VACUUM khi không còn transaction nào cần nhìn thấy nó (xmin horizon). Transaction reconcile giữ xmin horizon 6 giờ → 4,2 triệu dead tuple không thể thu hồi → bloat. VACUUM FULL chỉ giải quyết tạm thời vì nguyên nhân (transaction mở lâu) vẫn còn → bloat quay lại.

### Dẫn chứng
- Artifact 1: session pid 88421 state "idle in transaction", xact_age 06:12:47, query BEGIN; SELECT ... FOR UPDATE; wait_event ClientRead.
- Artifact 2: orders n_live_tup 1.204.551, n_dead_tup 4.218.834, total_size 8412 MB; last_autovacuum 07:55 (chạy khi horizon còn bị transaction cũ giữ, không thu hồi được).
- Artifact 3: reconcile job bắt đầu 02:00, gọi external gateway per row, không có SQL từ 02:00 đến 08:12; ROLLBACK lúc 08:12:47.

### Cách sửa ngắn hạn
- Kill session idle in transaction: SELECT pg_terminate_backend(88421) (cẩn thận: transaction sẽ rollback).
- Chạy VACUUM (VERBOSE, ANALYZE) orders sau khi kill để thu hồi dead tuple.
- Nếu bloat nghiêm trọng: VACUUM FULL orders (khóa bảng, ngoài giờ cao điểm) hoặc pg_repack (online).

### Cách sửa dài hạn (code)
- Không gọi external service trong transaction: tách thành 2 phase — transaction ngắn để lock/mark PENDING, commit, rồi gọi gateway ngoài transaction, sau đó transaction ngắn để update kết quả.
- Batch nhỏ với commit từng chunk: xử lý 100 đơn/lần, commit sau mỗi chunk, tránh transaction dài.
- Tắt open-in-view (spring.jpa.open-in-view=false) để connection không bị giữ suốt request.
- Đặt timeout: idle_in_transaction_session_timeout = '5min' (hoặc 1min) — session idle in transaction bị kill tự động.
- statement_timeout cho batch job để tránh query treo.

### Cách sửa DB config
- idle_in_transaction_session_timeout = '5min' (per role/database).
- log_min_duration_statement và alert khi transaction > 1 phút.
- Theo dõi pg_stat_activity state='idle in transaction' và alert.
- autovacuum_vacuum_scale_factor cho bảng lớn: 0.05 hoặc threshold cố định.

### Phòng ngừa và monitoring
- Alert khi có session "idle in transaction" > 5 phút.
- Theo dõi n_dead_tup / n_live_tup ratio; alert khi > 20%.
- Theo dõi bloat: pgstattuple hoặc pgstattuple_approx.
- Quy tắc review: không gọi external I/O trong @Transactional; batch job phải commit từng chunk; test với dữ liệu lớn.

> Senior tip: "idle in transaction" là kẻ thù thầm lặng của PostgreSQL. Một transaction mở vài phút đã đủ làm vacuum tê liệt; mở 6 giờ thì bloat là điều chắc chắn. Quy tắc của tôi: transaction nên ngắn như một hơi thở — nếu cần gọi external service, hãy commit trước rồi gọi. Và idle_in_transaction_session_timeout là seatbelt: đặt nó 5 phút, DB sẽ tự cứu mình khi code quên commit.`,
  rubric: ['Chỉ đúng nguyên nhân: transaction mở 6 giờ (gọi external gateway trong transaction) giữ xmin horizon, autovacuum không thu hồi 4,2 triệu dead tuple → bloat', 'Dẫn chứng đúng: pg_stat_activity idle in transaction xact_age 06:12:47, n_dead_tup 4218834, total_size 8412 MB, reconcile log gọi gateway per row không commit 6 giờ', 'Giải thích đúng MVCC: dead tuple chỉ thu hồi khi không còn transaction cần nhìn; VACUUM FULL chỉ tạm thời', 'Đề xuất sửa đúng: code (không gọi external trong transaction, batch commit, tắt OSIV), DB (idle_in_transaction_session_timeout, statement_timeout, alert)', 'Có phòng ngừa: alert idle in transaction, theo dõi bloat ratio, quy tắc review, pg_repack'],
  tags: ['postgresql', 'bloat', 'idle-in-transaction', 'mvcc', 'vacuum', 'transaction'],
},
{
  id: 'lab-sql-068',
  category: 'sql',
  title: 'Migration SET NOT NULL giờ cao điểm quét 45 triệu dòng: AccessExclusiveLock và hàng chờ 506 query',
  level: 'senior',
  scenario: `**Bối cảnh.** Sàn thương mại điện tử **FlashOrder** chạy {{order-service}} (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 15.6 trên RDS, 8 vCPU / 64 GB RAM). Service chạy **16 instance**, mỗi instance HikariCP **32 connection** (tối đa 512 connection tới RDS). Bảng {{orders}} có **45.182.600 dòng** (~10,8 GB heap + 7,4 GB index). Giờ cao điểm 14:00–16:00 hệ thống xử lý **1.500 giao dịch/giây**, mọi API đọc/ghi đơn đều đi qua bảng này.

**Triệu chứng (15/03/2026, 14:02).** Deploy bản v3.6.0 kèm migration Flyway {{V68__add_fulfilled_at_to_orders.sql}}. Migration gồm 3 bước: (1) {{ALTER TABLE orders ADD COLUMN fulfilled_at timestamptz}} (nullable), (2) backfill theo lô, (3) {{ALTER TABLE orders ALTER COLUMN fulfilled_at SET NOT NULL}}. Bước (1) và (2) xong trong ~2 giây; bước (3) chạy lúc 14:00:01.905 và **treo**: trong vòng 90 giây toàn bộ endpoint trả 504, CPU RDS chỉ **11%**, connection pool cạn, log tràn {{HikariPool-1 - Connection is not available, request timed out after 3000ms}}. DBA terminate migration lúc 14:04:30 thì hệ thống hồi phục sau 30 giây. Migration chạy lại lúc 02:00 cùng câu SET NOT NULL xong trong **3 phút 50 giây** và thành công. Không ai đổi code giữa hai lần.

**Việc bạn có.** Ba artifact: log Flyway, snapshot pg_stat_activity + pg_locks lúc 14:02:30, và cấu hình migration. Hãy tìm nguyên nhân gốc, dựng chuỗi chờ, và đề xuất cách chạy migration an toàn.`,
  artifacts: [
    {
      name: 'flyway-migration.log',
      lang: 'text',
      content: `2026-03-15 14:00:00.012 INFO  [main] o.f.core.internal.command.DbMigrate : Migrating schema "public" to version "68 - add fulfilled at to orders"
2026-03-15 14:00:00.015 INFO  [main] o.f.core.internal.sqlscript.DefaultSqlScriptExecutor : Executing SQL: ALTER TABLE orders ADD COLUMN fulfilled_at timestamptz
2026-03-15 14:00:00.118 INFO  [main] o.f.core.internal.sqlscript.DefaultSqlScriptExecutor : Executing SQL: UPDATE orders SET fulfilled_at = created_at + interval '2 hours' WHERE status = 'FULFILLED' AND fulfilled_at IS NULL
2026-03-15 14:00:01.902 INFO  [main] o.f.core.internal.sqlscript.DefaultSqlScriptExecutor : UPDATE 18402114
2026-03-15 14:00:01.905 INFO  [main] o.f.core.internal.sqlscript.DefaultSqlScriptExecutor : Executing SQL: ALTER TABLE orders ALTER COLUMN fulfilled_at SET NOT NULL
2026-03-15 14:04:30.118 ERROR [main] o.f.core.internal.command.DbMigrate : Migration of schema "public" to version "68" failed! Please restore backups...
2026-03-15 14:04:30.119 ERROR [main] o.f.core.internal.command.DbMigrate : SQL State  : 57P01 --- Error Code : 0 --- Message  : FATAL: terminating connection due to administrator command
-- 57P01 = admin_shutdown: backend bị DBA terminate lúc 14:04:30 (pg_terminate_backend).
-- Câu SET NOT NULL đã chạy (quét bảng) từ 14:00:01.905 tới khi bị terminate, tức 4 phút 28 giây.
-- Bước ADD COLUMN nullable (14:00:00.015 -> 14:00:00.118, ~100 ms) và backfill (18.402.114 dòng, ~1,8 s) đều nhanh.
-- Chỉ bước SET NOT NULL bị treo vì phải quét toàn bộ 45.182.600 dòng để chắc chắn không còn NULL.`,
    },
    {
      name: 'pg-stat-activity-140230.txt',
      lang: 'text',
      content: `-- 2026-03-15 14:02:30 +07, RDS flashorder-primary
flashorder=# SELECT pid, state, wait_event_type, wait_event, now() - xact_start AS xact_age,
       left(query, 70) AS query
FROM pg_stat_activity WHERE datname='flashorder' ORDER BY backend_start;
   pid   |        state        | wait_event_type | wait_event |    xact_age     |                              query
---------+---------------------+-----------------+------------+-----------------+--------------------------------------------------------------------
   43110 | active              | Lock            | relation   | 00:02:30.402  | ALTER TABLE orders ALTER COLUMN fulfilled_at SET NOT NULL
   43111 | active              | Lock            | relation   | 00:00:12.230  | SELECT id, status FROM orders WHERE id = $1
   43112 | active              | Lock            | relation   | 00:00:12.211  | UPDATE orders SET status = $1 WHERE id = $2
   43113 | active              | Lock            | relation   | 00:00:12.195  | INSERT INTO orders (...) VALUES (...)
   43114 | active              | Lock            | relation   | 00:00:12.172  | SELECT count(*) FROM orders WHERE customer_id = $1
-- (tổng 506 backend đang chờ lock trên cùng một relation, chỉ hiển thị 5 đầu)
-- wait_event_type = Lock, wait_event = relation: đang chờ cấp lock trên bảng orders, không phải đang chạy

flashorder=# SELECT state, wait_event_type, count(*) FROM pg_stat_activity
WHERE datname='flashorder' AND backend_type='client backend' GROUP BY 1, 2 ORDER BY 3 DESC;
        state        | wait_event_type | count
---------------------+-----------------+-------
 active              | Lock            |   506
 active              |                 |     6
(2 rows)`,
    },
    {
      name: 'pg-locks-140230.txt',
      lang: 'text',
      content: `-- 2026-03-15 14:02:30 +07
flashorder=# SELECT l.locktype, l.mode, l.granted, count(*) AS n
FROM pg_locks l JOIN pg_stat_activity a ON a.pid = l.pid
WHERE l.relation = 'orders'::regclass
GROUP BY l.locktype, l.mode, l.granted ORDER BY n DESC;
  locktype  |           mode           | granted |   n
------------+--------------------------+---------+-----
 relation   | AccessShareLock          | f       | 470
 relation   | RowExclusiveLock         | f       |  35
 relation   | AccessShareLock          | t       |   4
 relation   | RowExclusiveLock         | t       |   2
 relation   | AccessExclusiveLock      | f       |   1
(5 rows)

-- AccessShareLock f (470) + RowExclusiveLock f (35) = 505 query ứng dụng đến SAU migration,
--   đang xếp hàng chờ lock (cộng 1 migration = 506 backend chờ trong pg_stat_activity).
-- AccessShareLock t (4) + RowExclusiveLock t (2) = 6 phiên đang giữ lock TRƯỚC migration,
--   khớp 6 backend "active / wait_event_type rỗng": đây là nhóm migration phải chờ.
-- AccessExclusiveLock granted = f (1): SET NOT NULL đang chờ, chưa được cấp.
-- Hàng đợi lock FIFO: mọi query đến sau đều xếp sau AccessExclusiveLock, dù chỉ cần AccessShareLock.
-- pg_blocking_pids(43110) trả về 6 pid đang giữ lock xung đột (hard block).

-- Cấu hình liên quan (DB parameter group mặc định):
flashorder=# SELECT name, setting, unit FROM pg_settings
WHERE name IN ('lock_timeout','statement_timeout','idle_in_transaction_session_timeout','deadlock_timeout');
                name                 | setting | unit
-------------------------------------+---------+------
 deadlock_timeout                    | 1000    | ms
 idle_in_transaction_session_timeout | 0       | ms
 lock_timeout                        | 0       | ms
 statement_timeout                   | 0       | ms
-- lock_timeout = 0: migration chờ lock vô hạn; statement_timeout = 0: không câu nào bị tự ngắt.`,
    },
  ],
  questions: [
    'Vì sao câu SET NOT NULL phải quét toàn bộ 45 triệu dòng và giữ AccessExclusiveLock suốt 4 phút 28 giây, trong khi ADD COLUMN nullable và backfill chỉ mất ~2 giây? Chỉ ra bằng dòng nào trong artifact.',
    'Dựng chuỗi chờ: migration chờ ai, và vì sao 505 query ứng dụng (chỉ cần AccessShareLock) cũng bị treo? Dẫn chứng số liệu pg_locks.',
    'Bạn sẽ chạy migration này thế nào để không chặn hệ thống? So sánh ADD CONSTRAINT CHECK NOT VALID + VALIDATE với SET NOT NULL trực tiếp, và giải thích vì sao PostgreSQL 12+ có thể làm SET NOT NULL nhanh nếu đã có CHECK hợp lệ.',
  ],
  hints: [
    'PostgreSQL 11+ chỉ tối ưu ADD COLUMN với DEFAULT là HẰNG SỐ (metadata-only). SET NOT NULL không phải metadata: nó phải đọc từng dòng để chắc chắn không còn NULL, nên giữ AccessExclusiveLock suốt quá trình quét.',
    'Hàng đợi lock FIFO: một AccessExclusiveLock đang chờ chặn mọi lock mới cùng relation, kể cả AccessShareLock (SELECT) yếu hơn.',
    'Cách an toàn: thêm cột nullable -> backfill theo lô -> ADD CONSTRAINT chk fulfilled_at NOT NULL CHECK (fulfilled_at IS NOT NULL) NOT VALID (metadata, lock ms) -> VALIDATE CONSTRAINT (ShareUpdateExclusiveLock, không chặn đọc/ghi) -> SET NOT NULL (PostgreSQL 12+ thấy đã có CHECK hợp lệ nên chỉ đổi catalog, KHÔNG quét lại). Kèm lock_timeout cho role migration và CREATE INDEX CONCURRENTLY ngoài transaction.',
  ],
  answer: `**Tóm tắt:** Câu {{ALTER TABLE orders ALTER COLUMN fulfilled_at SET NOT NULL}} cần **AccessExclusiveLock** và phải **quét toàn bộ 45.182.600 dòng** để chắc chắn không còn giá trị NULL. Quá trình quét kéo dài **4 phút 28 giây**, trong suốt thời gian đó migration **giữ AccessExclusiveLock** (mạnh nhất, không tương thích với mọi lock khác). Vì PostgreSQL xếp hàng lock FIFO, 505 câu SELECT/INSERT/UPDATE đến sau đều phải chờ -> API trả 504 dù CPU chỉ 11% (các thread đang chờ, không tính CPU). Khác ADD COLUMN nullable (metadata, ~100 ms) và backfill (18,4 triệu dòng, ~1,8 s), SET NOT NULL không thể "nhẹ" nếu làm trực tiếp. Sửa an toàn: dùng CHECK NOT VALID + VALIDATE CONSTRAINT (ShareUpdateExclusiveLock, không chặn đọc/ghi) rồi SET NOT NULL — PostgreSQL 12+ thấy đã có CHECK hợp lệ nên chỉ đổi catalog; kèm {{lock_timeout}} cho role migration và {{CREATE INDEX CONCURRENTLY}} ngoài transaction.

### Kiến thức nền: cái gì là metadata, cái gì phải quét bảng
PostgreSQL phân biệt rõ hai loại thao tác DDL:
- **Metadata-only** (chỉ sửa catalog, lock vài mili-giây): {{ADD COLUMN}} (nullable), {{ADD COLUMN ... DEFAULT <hằng số>}} từ PG 11, {{ADD CONSTRAINT ... CHECK ... NOT VALID}}, {{SET NOT NULL}} **khi đã có CHECK hợp lệ** (PG 12+).
- **Phải đọc/ghi toàn bộ heap** (giữ AccessExclusiveLock suốt quá trình): {{ALTER COLUMN ... TYPE}} (rewrite), {{ADD CONSTRAINT ... UNIQUE}} (xây index + kiểm tra trùng), {{ADD CONSTRAINT ... CHECK}} mặc định (validate ngay), {{SET NOT NULL}} **khi chưa có CHECK** (quét tìm NULL), {{VACUUM FULL}}, {{REINDEX}} (không CONCURRENTLY), {{CLUSTER}}.

Ví dụ đời thường: ADD COLUMN nullable giống "thêm một ô trống vào biểu mẫu" — không cần in lại hồ sơ cũ. SET NOT NULL giống "quét toàn bộ 45 triệu hồ sơ để đánh dấu không được để trống" — phải mở từng hồ sơ ra kiểm tra, khoá cả kho trong lúc quét.

### Nguyên nhân gốc, từng bước
1. **14:00:00.015** ADD COLUMN nullable: metadata-only, ~100 ms, lock ngắn.
2. **14:00:00.118 -> 14:00:01.902** backfill 18.402.114 dòng fulfilled: ~1,8 s, vẫn trong transaction migration nhưng không giữ AccessExclusiveLock liên tục ở mức gây treo (và chỉ chạm 18,4 triệu dòng, không phải 45 triệu).
3. **14:00:01.905** SET NOT NULL: xin **AccessExclusiveLock**. Lúc đó 6 phiên ứng dụng đang giữ AccessShareLock/RowExclusiveLock -> migration phải chờ (granted = f).
4. Sau khi 6 phiên xong, AccessExclusiveLock được cấp, migration bắt đầu **quét 45.182.600 dòng** tìm NULL. Quét đọc đĩa (wait_event = DataFileRead), giữ AccessExclusiveLock suốt 4 phút 28 giây.
5. Mọi query mới đến (kể cả SELECT chỉ cần AccessShareLock) phải xếp hàng SAU AccessExclusiveLock theo FIFO -> 505 backend chờ, pool cạn, 504. CPU 11% vì các thread ngồi chờ.
6. **02:00** chạy lại: không có traffic, không có lock giữ -> SET NOT NULL được cấp ngay và quét xong trong 3 phút 50 giây. Vấn đề không phải câu SQL mà là **thời điểm** và **loại lock**.

### Dẫn chứng
- Artifact 1: **"ALTER TABLE orders ALTER COLUMN fulfilled_at SET NOT NULL"** bắt đầu 14:00:01.905, bị terminate 14:04:30 (**4 phút 28 giây**); ADD COLUMN ~100 ms và backfill **"UPDATE 18402114"** ~1,8 s đều nhanh.
- Artifact 2: pid 43110 (migration) {{wait_event_type = Lock}}, {{wait_event = relation}}, {{xact_age = 00:02:30.402}}; tổng **506** backend chờ Lock; 6 backend {{active / wait_event_type rỗng}} đang giữ lock.
- Artifact 3: AccessExclusiveLock {{granted = f}} n = 1; AccessShareLock f (470) + RowExclusiveLock f (35) = 505 query đến sau; AccessShareLock t (4) + RowExclusiveLock t (2) = 6 phiên giữ lock trước migration; {{pg_blocking_pids(43110)}} = 6 pid; {{lock_timeout = 0}}, {{statement_timeout = 0}}.

### Cách sửa ngắn hạn (hôm nay)
- Đặt {{lock_timeout}} cho role migration (ví dụ 5 giây): SET NOT NULL không chờ vô hạn mà fail nhanh, retry sau khi lock được giải phóng.
- Tìm và kết thúc session giữ lock nếu là {{idle in transaction}}: {{SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE state = 'idle in transaction' ...}}.
- Chạy migration ngoài giờ cao điểm (02:00–04:00); không deploy DDL nặng trong giờ cao điểm.

### Cách sửa dài hạn: migration an toàn (không quét bảng trong giờ cao điểm)
1. {{ALTER TABLE orders ADD COLUMN fulfilled_at timestamptz;}} — nullable, metadata.
2. Backfill theo lô (mỗi lô một transaction ngắn, theo khoảng id), không bọc cả bảng trong một transaction dài.
3. {{ALTER TABLE orders ADD CONSTRAINT chk_fulfilled_at_not_null CHECK (fulfilled_at IS NOT NULL) NOT VALID;}} — metadata, lock vài ms, không quét bảng.
4. Ngoài giờ cao điểm: {{SET lock_timeout = '30s'; ALTER TABLE orders VALIDATE CONSTRAINT chk_fulfilled_at_not_null;}} — cần **ShareUpdateExclusiveLock**, **tương thích với SELECT/INSERT/UPDATE**, chỉ chặn DDL khác.
5. {{ALTER TABLE orders ALTER COLUMN fulfilled_at SET NOT NULL;}} — PostgreSQL 12+ thấy đã có CHECK hợp lệ trên cột này nên **chỉ đổi catalog, không quét lại** (metadata, lock vài ms). Nếu chạy trên PG 11 thì câu này vẫn quét, phải schedule quiet hours.
6. Index trên cột mới: {{CREATE INDEX CONCURRENTLY idx_orders_fulfilled_at ON orders (fulfilled_at);}} **ngoài transaction** (Flyway mặc định bọc mỗi migration trong transaction -> CONCURRENTLY sẽ lỗi; tách migration riêng với {{executeInTransaction=false}} hoặc chạy tay bằng psql rồi đánh dấu version).

### Phòng ngừa và monitoring
- Cảnh báo khi {{pg_locks}} có AccessExclusiveLock {{granted = f}}; dashboard số query chờ lock theo relation.
- {{idle_in_transaction_session_timeout = 30s}} và {{statement_timeout}} cho role ứng dụng để một connection leak không giữ lock mãi.
- Quy tắc review: mọi DDL trên bảng > 1 triệu dòng phải kèm kế hoạch metadata-first (nullable -> backfill -> NOT VALID -> VALIDATE -> SET NOT NULL) và lock_timeout.
- auto_explain / log_min_duration_statement để thấy câu DDL nào giữ lock lâu.

### Trả lời miệng 1 phút
"SET NOT NULL phải quét toàn bộ 45 triệu dòng để chắc không còn NULL, giữ AccessExclusiveLock suốt 4 phút 28 giây. ADD COLUMN nullable và backfill chỉ metadata/vài giây, còn SET NOT NULL thì đọc cả bảng. Hàng đợi lock FIFO làm 505 query đến sau cũng bị chặn dù chỉ cần AccessShareLock, nên API 504, CPU 11% vì các thread ngồi chờ. Ngoài giờ cao điểm không có lock nên quét xong trong 3 phút 50. Tôi sẽ chạy migration an toàn: nullable -> backfill theo lô -> ADD CONSTRAINT CHECK NOT VALID -> VALIDATE CONSTRAINT (ShareUpdateExclusiveLock, không chặn đọc/ghi) -> SET NOT NULL (PG 12+ chỉ đổi catalog vì đã có CHECK hợp lệ), kèm lock_timeout và CREATE INDEX CONCURRENTLY ngoài transaction."

> Senior tip: "SET NOT NULL nhẹ như ADD COLUMN" là suy nghĩ sai lầm. ADD COLUMN DEFAULT hằng số từ PG 11 là metadata-only, nhưng SET NOT NULL (khi chưa có CHECK) phải quét toàn bảng và giữ AccessExclusiveLock. Quy tắc vàng: **trên bảng lớn, luôn đi đường CHECK NOT VALID -> VALIDATE -> SET NOT NULL** để PostgreSQL 12+ biến bước cuối thành metadata; và luôn đặt lock_timeout cho role migration — nó biến một sự cố treo 4 phút thành một sự cố fail nhanh và retry được.`,
  rubric: [
    'Chỉ đúng nguyên nhân: SET NOT NULL phải quét toàn bộ 45,18 triệu dòng tìm NULL, giữ AccessExclusiveLock suốt 4 phút 28 giây; ADD COLUMN nullable và backfill chỉ metadata/vài giây',
    'Giải thích đúng hàng đợi lock FIFO: AccessExclusiveLock granted = f chặn 505 query AccessShareLock/RowExclusiveLock đến sau; dẫn chứng pg_locks (470+35 chờ, 4+2 giữ) và pg_blocking_pids = 6 pid',
    'Giải thích vì sao 02:00 thành công (không có lock giữ) và phân biệt metadata-only (ADD COLUMN, CHECK NOT VALID) với phải-quét (SET NOT NULL chưa có CHECK, ALTER TYPE, UNIQUE)',
    'Đề xuất sửa đúng: lock_timeout, chia migration nullable -> backfill lô -> CHECK NOT VALID -> VALIDATE (ShareUpdateExclusiveLock) -> SET NOT NULL (PG 12+ metadata), CREATE INDEX CONCURRENTLY ngoài transaction',
    'Có monitoring/phòng ngừa: alert AccessExclusiveLock granted = f, idle_in_transaction_session_timeout, quy tắc review metadata-first cho bảng lớn',
  ],
  tags: ['postgresql', 'lock', 'migration', 'flyway', 'access-exclusive-lock', 'set-not-null', 'fifo'],
},
{
  id: 'lab-sql-069',
  category: 'sql',
  title: 'Tìm tài liệu theo chủ HOẶC người chia sẻ: OR bọc lower() phá BitmapOr dù cả 2 cột đều có index',
  level: 'senior',
  scenario: `**Bối cảnh.** SaaS quản lý tài liệu **DocVault** chạy {{document-service}} (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 15.6 trên RDS, 8 vCPU / 64 GB RAM). Bảng {{documents}} lưu **22.418.900 dòng** (~5,6 GB heap + 2,1 GB index). Hai index btree: {{idx_documents_owner}} trên {{owner_id}} (bigint) và {{idx_documents_shared}} trên {{shared_with}} (varchar, lưu email người được chia sẻ, nhập tay nên HOA/thường không đồng nhất). Mỗi phút ~3.000 request tới endpoint tìm kiếm {{GET /api/v1/documents/search?owner=&shared=}} chạy câu:
~~~sql
SELECT id, title, owner_id, shared_with FROM documents
WHERE owner_id = ? OR lower(shared_with) = ?;
~~~

**Triệu chứng (14/03/2026, 10:15).** p95 của endpoint nhảy từ 90 ms lên **3,5 giây**, CPU RDS từ 19% lên 87%. DBA chạy EXPLAIN ANALYZE: **Seq Scan toàn bảng 22,4 triệu dòng** dù cả {{owner_id}} và {{shared_with}} đều đã có index. Một dev đề xuất "tạo thêm index trên shared_with" — nhưng index đó đã tồn tại; vấn đề là câu query bọc {{lower()}} quanh cột.

**Việc bạn có.** Ba artifact: EXPLAIN ANALYZE trước/sau khi sửa, schema + danh sách index, và log ứng dụng. Hãy chỉ ra vì sao 2 index không giúp, vì sao chỉ cần MỘT vế OR bọc hàm là cả OR mất index, và cách sửa đúng (expression index + UNION ALL), kèm đo lại.`,
  artifacts: [
    {
      name: 'explain-doc-search.txt',
      lang: 'text',
      content: `-- 2026-03-14 10:16:02 +07, psql tren RDS docvault-primary (PostgreSQL 15.6)
docvault=# EXPLAIN (ANALYZE, BUFFERS)
SELECT id, title, owner_id, shared_with FROM documents
WHERE owner_id = 90210 OR lower(shared_with) = 'a.nguyen@corp.vn';
                                                                       QUERY PLAN
----------------------------------------------------------------------------------------------------------------------------------------
 Seq Scan on documents  (cost=0.00..284152.44 rows=23 width=72) (actual time=0.021..3498.712 rows=23 loops=1)
   Filter: ((owner_id = 90210) OR (lower(shared_with) = 'a.nguyen@corp.vn'::text))
   Rows Removed by Filter: 22418877
   Buffers: shared hit=421000 read=98233
 Planning Time: 0.312 ms
 Execution Time: 3512.104 ms
(7 rows)

Time: 3512.480 ms

-- So sánh: cùng câu, sau khi tạo expression index lower(shared_with) + ANALYZE:
docvault=# EXPLAIN (ANALYZE, BUFFERS)
SELECT id, title, owner_id, shared_with FROM documents
WHERE owner_id = 90210 OR lower(shared_with) = 'a.nguyen@corp.vn';
                                                                       QUERY PLAN
----------------------------------------------------------------------------------------------------------------------------------------
 Bitmap Heap Scan on documents  (cost=24.44..312.44 rows=23 width=72) (actual time=0.041..0.412 rows=23 loops=1)
   Recheck Cond: ((owner_id = 90210) OR (lower(shared_with) = 'a.nguyen@corp.vn'::text))
   Heap Blocks: exact=23
   Buffers: shared hit=64 read=8
   ->  BitmapOr  (cost=24.44..24.44 rows=23 width=0) (actual time=0.021..0.041 rows=23 loops=1)
         ->  Bitmap Index Scan on idx_documents_owner  (cost=0.00..12.00 rows=15 width=0) (actual time=0.019..0.019 rows=15 loops=1)
               Index Cond: (owner_id = 90210)
         ->  Bitmap Index Scan on idx_documents_shared_lower  (cost=0.00..12.00 rows=11 width=0) (actual time=0.019..0.019 rows=11 loops=1)
               Index Cond: (lower(shared_with) = 'a.nguyen@corp.vn'::text)
 Planning Time: 0.412 ms
 Execution Time: 0.924 ms
(12 rows)

Time: 1.336 ms
-- owner_id = 90210 khớp 15 dòng; lower(shared_with) = 'a.nguyen@corp.vn' khớp 11 dòng; 3 dòng trùng (vừa là chủ vừa là người chia sẻ).
-- BitmapOr tự khử trùng TID -> 15 + 11 - 3 = 23 dòng.`,
    },
    {
      name: 'schema-and-index.txt',
      lang: 'text',
      content: `-- 2026-03-14 10:17:05 +07
docvault=# \\d documents
                                   Table "public.documents"
    Column    |           Type           | Collation | Nullable |  Default
--------------+--------------------------+-----------+----------+-----------
 id           | bigint                   |           | not null |
 title        | character varying(256)   |           | not null |
 owner_id     | bigint                   |           | not null |
 shared_with  | character varying(254)   |           |          |
 created_at   | timestamp with time zone |           | not null | now()
Indexes:
    "documents_pkey" PRIMARY KEY, btree (id)
    "idx_documents_owner" btree (owner_id)
    "idx_documents_shared" btree (shared_with)

-- shared_with lưu email HOA/thường không đồng nhất (nhập tay), nên query phải dùng lower().
-- Thống kê:
docvault=# SELECT reltuples::bigint FROM pg_class WHERE relname='documents';
 reltuples
-----------
  22418900
(1 row)

-- Index btree trên shared_with (thô) KHÔNG phục vụ được lower(shared_with):
--   key trong index là giá trị thô 'A.Nguyen@Corp.VN', không phải 'a.nguyen@corp.vn'.`,
    },
    {
      name: 'app-search-slow.log',
      lang: 'text',
      content: `2026-03-14 10:16:10.101 DEBUG [http-nio-8080-exec-22] o.h.SQL : select d1_0.id,d1_0.title,d1_0.owner_id,d1_0.shared_with from documents d1_0 where d1_0.owner_id=? or lower(d1_0.shared_with)=?
2026-03-14 10:16:13.613 INFO  [http-nio-8080-exec-22] c.d.doc.DocumentController : GET /api/v1/documents/search?owner=90210&shared=a.nguyen@corp.vn -> 200 in 3512 ms
2026-03-14 10:16:14.220 DEBUG [http-nio-8080-exec-7] o.h.SQL : select d1_0.id,d1_0.title,d1_0.owner_id,d1_0.shared_with from documents d1_0 where d1_0.owner_id=? or lower(d1_0.shared_with)=?
2026-03-14 10:16:17.734 INFO  [http-nio-8080-exec-7] c.d.doc.DocumentController : GET /api/v1/documents/search?owner=90210&shared=b.le@corp.vn -> 200 in 3514 ms
-- pattern: mỗi request tìm kiếm mất khoảng 3,5 giây, không có request nào dưới 1 giây`,
    },
  ],
  questions: [
    'Vì sao câu WHERE owner_id = ? OR lower(shared_with) = ? không dùng được 2 index sẵn có dù mỗi cột riêng lẻ đều có index? Chỉ ra bằng dòng nào trong EXPLAIN.',
    'Vì sao chỉ cần MỘT vế OR bọc hàm lower() là cả OR mất index (không BitmapOr được)? Giải thích cơ chế BitmapOr yêu cầu mọi nhánh phải có index condition khớp.',
    'Bạn sửa thế nào để search về dưới 100 ms? So sánh expression index lower(shared_with) + BitmapOr với viết lại UNION ALL (kèm khử trùng), và lưu ý gì về IMMUTABLE và ANALYZE.',
  ],
  hints: [
    'Đọc dòng "Filter: ((owner_id = 90210) OR (lower(shared_with) = ...))": vế owner_id là cột trần (dùng được idx_documents_owner), nhưng vế lower(shared_with) là biểu thức — index btree trên shared_with thô không khớp.',
    'BitmapOr gom TID từ NHIỀU index; nó chỉ hoạt động khi MỖI nhánh OR có một index condition khớp. Một nhánh không dùng được index -> planner không dựng được BitmapOr -> fallback Seq Scan cho cả OR.',
    'lower() là IMMUTABLE (với collation C/mặc định) nên tạo được expression index: CREATE INDEX ... ON documents (lower(shared_with)); sau đó ANALYZE. Hoặc viết lại UNION ALL: nhánh owner_id dùng idx_documents_owner, nhánh lower(shared_with) dùng expression index, rồi khử trùng bằng UNION (distinct) hoặc DISTINCT ON (id).',
  ],
  answer: `**Tóm tắt:** Câu {{WHERE owner_id = ? OR lower(shared_with) = ?}} có **một vế bọc hàm** {{lower(shared_with)}}. Index btree {{idx_documents_shared}} lưu giá trị thô của {{shared_with}} (ví dụ {{'A.Nguyen@Corp.VN'}}), không phải {{lower(shared_with)}}, nên vế này **không có index dùng được**. BitmapOr chỉ dựng được khi **mọi nhánh OR** đều có index condition khớp; một nhánh mất index -> planner bỏ BitmapOr và chọn **Seq Scan toàn bảng 22.418.900 dòng** (3,5 giây). Sửa: tạo **expression index** {{CREATE INDEX ... ON documents (lower(shared_with))}} + {{ANALYZE}} -> cả hai nhánh đều indexable -> **BitmapOr** với 2 Bitmap Index Scan, **0,9 ms** (nhanh ~3.800 lần). Cách khác: viết lại {{UNION ALL}} (mỗi nhánh dùng đúng index của mình) + khử trùng.

### Kiến thức nền: BitmapOr và "một nhánh hỏng làm cả OR hỏng"
Với điều kiện {{AND}}, planner chỉ cần một index (hoặc intersection). Với {{OR}} giữa nhiều cột, PostgreSQL có thể dùng **BitmapOr**: quét index của từng nhánh lấy danh sách TID (tuple id), gộp (OR) các danh sách, khử trùng, rồi đọc heap theo TID. Nhưng BitmapOr chỉ dựng được khi **mỗi nhánh OR có một index condition khớp với biểu thức trong nhánh đó**.

| Viết | Dùng được index? | Vì sao |
|---|---|---|
| {{owner_id = 90210}} | Có | cột trần = hằng số, khớp idx_documents_owner |
| {{shared_with = 'a@x.vn'}} | Có | cột trần = hằng số, khớp idx_documents_shared |
| {{lower(shared_with) = 'a@x.vn'}} | Không | biểu thức — index trên shared_with thô không khớp |
| {{owner_id = ? OR shared_with = ?}} | Có (BitmapOr) | cả hai nhánh đều cột trần, khớp 2 index |
| {{owner_id = ? OR lower(shared_with) = ?}} | Không | một nhánh bọc hàm -> không dựng được BitmapOr -> Seq Scan |

Ví dụ đời thường: bạn có 2 sổ tra cứu (index) — sổ theo mã chủ và sổ theo email. Tìm "chủ = A HOẶC email = B": tra cả hai sổ rồi gộp (BitmapOr). Nhưng nếu sổ email được sắp theo chữ HOA, còn bạn tra bằng chữ thường, bạn không dùng được sổ đó — và vì một trong hai sổ vô dụng, bạn đành đọc hết cả kho (Seq Scan).

### Nguyên nhân gốc, từng bước
1. Query: {{WHERE owner_id = 90210 OR lower(shared_with) = 'a.nguyen@corp.vn'}}.
2. Vế {{owner_id = 90210}} sargable, khớp {{idx_documents_owner}}. Vế {{lower(shared_with) = ...}} là biểu thức, không khớp {{idx_documents_shared}} (lưu giá trị thô).
3. Planner muốn BitmapOr nhưng chỉ có một nhánh dùng được index; BitmapOr cần cả hai -> không dựng được -> chọn Seq Scan.
4. Seq Scan đọc 22.418.900 dòng, lọc bỏ 22.418.877, giữ 23: {{Rows Removed by Filter: 22418877}}, {{Buffers: shared hit=421000 read=98233}} (~519 nghìn trang), {{Execution Time: 3512.104 ms}}.
5. Sau khi tạo expression index {{idx_documents_shared_lower}} trên {{lower(shared_with)}} + ANALYZE: planner dựng BitmapOr với 2 Bitmap Index Scan (owner 15 dòng, shared_lower 11 dòng, khử trùng còn 23), {{Buffers: shared hit=64 read=8}}, {{Execution Time: 0.924 ms}}.

### Dẫn chứng
- Artifact 1 (câu chậm): **"Seq Scan on documents ... Filter: ((owner_id = 90210) OR (lower(shared_with) = ...))"**, **"Rows Removed by Filter: 22418877"**, **"Execution Time: 3512.104 ms"**. Câu sau: **"BitmapOr"** với 2 **"Bitmap Index Scan"** (idx_documents_owner rows=15, idx_documents_shared_lower rows=11), **"Execution Time: 0.924 ms"** — chênh lệch ~3.800 lần chỉ vì một expression index.
- Artifact 2: {{idx_documents_shared}} btree trên {{shared_with}} (thô), không phải trên {{lower(shared_with)}}; {{shared_with}} nhập tay HOA/thường không đồng nhất nên query buộc dùng lower().
- Artifact 3: log ứng dụng mỗi request ~3,5 giây.

### Cách sửa
**Ngắn hạn (hôm nay):**
- Tạo expression index (cần ANALYZE sau khi tạo):
~~~sql
CREATE INDEX CONCURRENTLY idx_documents_shared_lower ON documents (lower(shared_with));
ANALYZE documents;
~~~
Câu query giữ nguyên {{lower(shared_with)}} — planner tự dùng index này, BitmapOr chạy, ~0,9 ms.
- Nếu không muốn thêm index: viết lại {{UNION ALL}} (mỗi nhánh dùng index của mình) + khử trùng:
~~~sql
SELECT id, title, owner_id, shared_with FROM documents WHERE owner_id = :owner
UNION
SELECT id, title, owner_id, shared_with FROM documents WHERE lower(shared_with) = :shared;
~~~
Dùng {{UNION}} (có distinct) để loại 3 dòng trùng (vừa là chủ vừa là người chia sẻ); chỉ ≤ 30 dòng nên khử trùng rất rẻ.

**Dài hạn:**
- Chuẩn hóa dữ liệu: lưu {{shared_with}} đã lower ngay khi insert/update (hoặc cột generated {{shared_with_lower}} = lower(shared_with) stored) và index cột này — query luôn sargable, không cần expression index.
- Quy tắc review: điều kiện OR trên bảng lớn phải đảm bảo **mọi nhánh đều sargable** (không bọc hàm/cast cột); nếu buộc dùng hàm, tạo expression index tương ứng + ANALYZE.

### Expression index cần lưu ý
- Hàm trong biểu thức phải **IMMUTABLE**. {{lower()}} là IMMUTABLE (kết quả chỉ phụ thuộc locale cố định của database) nên dùng được; {{date_trunc()}} (phụ thuộc timezone) và {{now()}} thì không.
- Tạo xong phải {{ANALYZE}} để planner có statistics cho biểu thức; thiếu ANALYZE planner vẫn có thể chọn Seq Scan.
- Dùng {{CREATE INDEX CONCURRENTLY}} để không chặn ghi trên bảng 22 triệu dòng.

### Lỗi hay gặp
- "Tạo index trên shared_with rồi mà vẫn Seq Scan": index trên cột thô, query bọc lower() -> planner không dùng.
- Nghĩ "OR thì planner luôn BitmapOr": BitmapOr cần MỖI nhánh có index khớp; một nhánh bọc hàm làm cả OR về Seq Scan.
- Tạo expression index mà quên ANALYZE.
- Dùng UNION ALL mà quên khử trùng: đơn vừa là chủ vừa là người chia sẻ sẽ xuất hiện 2 lần.

### Trả lời miệng 1 phút
"Query WHERE owner_id = ? OR lower(shared_with) = ? chạy Seq Scan 22,4 triệu dòng, 3,5 giây vì vế lower(shared_with) bọc hàm: index idx_documents_shared lưu giá trị thô, không khớp biểu thức. BitmapOr cần cả hai nhánh OR đều có index; một nhánh mất index là cả OR về Seq Scan. Tôi tạo expression index CREATE INDEX ... ON documents (lower(shared_with)) + ANALYZE -> BitmapOr với 2 Bitmap Index Scan, 0,9 ms. Cách khác là UNION ALL + UNION distinct để khử trùng. Dài hạn chuẩn hóa shared_with về lower khi ghi. Lưu ý lower() IMMUTABLE mới tạo được expression index, và phải ANALYZE sau khi tạo."

> Senior tip: Với OR, hãy nhớ **"một nhánh hỏng làm cả OR hỏng"**: BitmapOr chỉ dựng được khi mọi nhánh đều sargable. Khi EXPLAIN thấy Seq Scan dù "cả hai cột đều có index", hãy kiểm tra từng vế OR có bị bọc hàm/cast không — chỉ cần một vế {{lower()}} hay {{::type}} là đủ phá cả OR. Đây là góc chưa gặp ở các bài OR thuần (hai cột trần) hay OR + implicit cast: ở đây một vế hoàn toàn sargable, vế kia thì không, và bài học là **tính đồng nhất của mọi nhánh** quyết định BitmapOr.`,
  rubric: [
    'Chỉ đúng nguyên nhân: vế lower(shared_with) bọc hàm nên không khớp idx_documents_shared (lưu giá trị thô); BitmapOr cần mọi nhánh OR có index -> một nhánh mất index -> Seq Scan 22,4 triệu dòng',
    'Dẫn chứng đúng: Seq Scan + Filter (owner_id = ... OR lower(shared_with) = ...) + Rows Removed 22.418.877 + 3512 ms, so sánh BitmapOr 2 Bitmap Index Scan 0,924 ms',
    'Giải thích đúng cơ chế BitmapOr (gom TID từ nhiều index, yêu cầu mỗi nhánh khớp index) và vì sao chỉ một vế bọc hàm là đủ phá cả OR',
    'Đề xuất sửa đúng: expression index lower(shared_with) + ANALYZE (BitmapOr), hoặc UNION ALL + UNION distinct (khử trùng), chuẩn hóa dữ liệu lower khi ghi',
    'Nêu lưu ý IMMUTABLE (lower() được, date_trunc/now không) và ANALYZE sau khi tạo expression index',
  ],
  tags: ['postgresql', 'index', 'expression-index', 'bitmapor', 'or', 'lower', 'sargable', 'union-all'],
},

{id:'lab-sql-070',category:'sql',title:'Index trên phone không dùng vì so sánh varchar với tham số numeric (implicit cast)',level:'senior',scenario:`**Bối cảnh.** Hệ thống CRM **ContactHub** có bảng {{contact}} với 6,8 triệu bản ghi và index B-tree trên cột {{phone VARCHAR(20)}}. API nhận phone từ query string và bind vào PreparedStatement dưới dạng {{BigDecimal}} (vì team reuse DTO số điện thoại). Truy vấn chạy chậm 2,8 giây trong giờ cao điểm.`,artifacts:[{name:'explain-phone.txt',lang:'text',content:`EXPLAIN (ANALYZE, BUFFERS):
SELECT * FROM contact WHERE phone = $1;
Seq Scan on contact (actual time=0.03..2814.7 rows=1 loops=1)
  Filter: ((phone)::numeric = '0901234567'::numeric)
  Rows Removed by Filter: 6799999
  Buffers: shared hit=12400 read=48200
  Planning Time=0.3 ms
  Execution Time=2815.1 ms
Index: CREATE INDEX contact_phone_idx ON contact(phone);
phone type varchar(20); param type numeric (JDBC setBigDecimal).
Estimated 2.8s/request; throughput drops from 1200 to 90 req/s.`},{name:'application.log',lang:'text',content:`-- 2026-11-03 14:22:10 +07, ContactHub API (Spring Boot 3.3, HikariCP)
-- API nhận phone từ query string, team bind theo BigDecimal do reuse DTO
2026-11-03 14:22:10.112 [http-nio-8080-exec-45] INFO  c.c.c.ContactController : GET /api/v1/contacts/search?phone=0901234567
2026-11-03 14:22:10.115 [http-nio-8080-exec-45] DEBUG o.h.SQL   : select c1_0.id,c1_0.name,c1_0.phone from contact c1_0 where c1_0.phone=?
2026-11-03 14:22:10.115 [http-nio-8080-exec-45] TRACE o.h.type  : binding parameter [1] as [NUMERIC] - [0901234567]
2026-11-03 14:22:10.115 [http-nio-8080-exec-45] DEBUG o.h.SQL   : select c1_0.id,c1_0.name,c1_0.phone from contact c1_0 where c1_0.phone=?
2026-11-03 14:22:12.930 [http-nio-8080-exec-45] INFO  c.c.c.ContactController : GET /api/v1/contacts/search?phone=0901234567 -> 200 in 2818 ms (1 row)
-- binding parameter [1] as [NUMERIC] ép cột phone VARCHAR sang numeric, mất index.`}],questions:['Vì sao index contact_phone_idx không dùng?','Sửa kiểu bind và cách xác nhận?'],hints:['PostgreSQL ép cột phone sang numeric để so sánh.','Bind phone as VARCHAR/String, không phải BigDecimal/numeric.'],answer:`**Tóm tắt:** Predicate {{phone = $1}} bị biến đổi thành {{(phone)::numeric = ...}} vì tham số numeric; index B-tree trên {{phone varchar}} không khớp biểu thức cast, nên planner Seq Scan 6,8 triệu dòng. Bind tham số đúng kiểu {{VARCHAR}} (String) để so sánh trực tiếp và giữ index.
### Bằng chứng
EXPLAIN báo Seq Scan, Filter {{(phone)::numeric = '0901234567'::numeric}}, 6.799.999 rows removed, 48.200 buffer read, 2,8 giây. Index tồn tại nhưng predicate thực thi khác kiểu cột.
### Khắc phục
- JDBC: {{ps.setString(1, phone)}} hoặc Hibernate param {{String}}; không dùng BigDecimal cho phone.
- Validate/sanitize input ở ứng dụng; nếu cần tìm theo số đã chuẩn hóa, lưu cột normalized (digits only) và index cột đó, truy vấn đúng kiểu.
- Functional index chỉ hợp lý khi truy vấn cố định một biểu thức immutable; không ép kiểu ở vế cột để "vá" lỗi operator.
- Xác nhận bằng EXPLAIN ANALYZE: Index Scan/Bitmap Index Scan, buffers/time giảm mạnh; theo dõi pg_stat_statements.
### Dẫn chứng
- Artifact 1 (explain-phone.txt), dòng "Filter: ((phone)::numeric = '0901234567'::numeric)" xác nhận PostgreSQL ép cột phone sang numeric; "Seq Scan on contact" và "Rows Removed by Filter: 6799999" chứng minh quét 6,8 triệu dòng; "Execution Time: 2815.1 ms" khoảng 2,8 giây.
- Artifact 2 (application.log), dòng "binding parameter [1] as [NUMERIC] - [0901234567]" cho thấy JDBC/Hibernate gửi tham số kiểu NUMERIC (BigDecimal), gây implicit cast ở vế cột.

> Senior tip: Luôn đọc Filter trong EXPLAIN, không chỉ nhìn index có tồn tại. Implicit cast ở vế cột là nguyên nhân phổ biến làm mất index dù SQL nhìn "đơn giản".`,rubric:['Nhận ra implicit cast (phone)::numeric làm mất index','Dẫn chứng Seq Scan/rows removed/buffers/time','Đề xuất bind tham số đúng kiểu String/VARCHAR','Nêu normalized column nếu cần','Xác nhận bằng EXPLAIN ANALYZE và monitoring'],tags:['postgresql','index','implicit-cast','varchar','numeric','sargable']},
{id:'lab-sql-071',category:'sql',title:'Deadlock giữa hai transaction cập nhật số dư theo thứ tự khác nhau',level:'senior',scenario:`**Bối cảnh.** Service ví điện tử **PayLoop** xử lý chuyển tiền giữa tài khoản A và B. Hai request đồng thời: T1 trừ A rồi cộng B; T2 trừ B rồi cộng A. PostgreSQL hủy một transaction với lỗi deadlock.`,artifacts:[{name:'postgresql-deadlock.log',lang:'text',content:`2026-11-02 09:14:33.117 +07 [21014] ERROR: deadlock detected
2026-11-02 09:14:33.117 +07 [21014] DETAIL: Process 21014 waits for ShareLock on transaction 771001; blocked by process 21031.
Process 21031 waits for ShareLock on transaction 771002; blocked by process 21014.
Process 21014: UPDATE account SET balance=balance-100 WHERE id=101
Process 21031: UPDATE account SET balance=balance+100 WHERE id=102
2026-11-02 09:14:33.117 +07 [21014] HINT: See server log for query details.
T1 pid=21014 locked account 101 then waiting 102; T2 pid=21031 locked 102 then waiting 101; deadlock_timeout=1s.`},{name:'pg-locks.txt',lang:'text',content:`-- 2026-11-02 09:14:34 +07, RDS payloop-primary (PostgreSQL 15.6)
-- pg_locks chụp tại thời điểm deadlock, hai transaction khóa tài khoản ngược chiều
vbank=# SELECT locktype, relation, mode, pid, granted
FROM pg_locks
WHERE pid IN (21014, 21031)
ORDER BY pid, locktype, mode;

 locktype | relation |        mode        |  pid  | granted
----------+----------+--------------------+-------+---------
 relation | 16390    | RowExclusiveLock   | 21014 | t
 relation | 16390    | RowExclusiveLock   | 21031 | t
 tuple    | 16390    | ExclusiveLock      | 21014 | t      -- account id=101 (xmin=771001)
 tuple    | 16390    | ExclusiveLock      | 21031 | t      -- account id=102 (xmin=771002)
 tuple    | 16390    | ExclusiveLock      | 21014 | f      -- chờ id=102 do 21031 giữ
 tuple    | 16390    | ExclusiveLock      | 21031 | f      -- chờ id=101 do 21014 giữ
 transactionid |       | ShareLock          | 21014 | f      -- chờ txid 771002
 transactionid |       | ShareLock          | 21031 | f      -- chờ txid 771001

-- Chu trình wait-for: 21014 giữ account 101 chờ 102 (txid 771002 của 21031)
--                     21031 giữ account 102 chờ 101 (txid 771001 của 21014)
-- deadlock_timeout = 1s, PostgreSQL hủy một transaction (SQLSTATE 40P01).`}],questions:['Dựng chu trình wait-for từ log.','Sửa thứ tự khóa và xử lý transaction bị hủy thế nào?'],hints:['T1 giữ 101 chờ 102, T2 giữ 102 chờ 101.','PostgreSQL chọn victim; retry toàn transaction.'],answer:`**Tóm tắt:** T1 giữ khóa hàng 101 và chờ 102; T2 giữ 102 và chờ 101, tạo chu trình deadlock. PostgreSQL phát hiện sau deadlock_timeout và hủy một transaction (SQLSTATE 40P01). Sửa bằng khóa tài khoản theo thứ tự id cố định trong mọi luồng và retry toàn transaction.
### Bằng chứng
Log nêu pid 21014 chờ transaction 771001 của 21031, còn 21031 chờ 771002 của 21014; câu UPDATE cho thấy hai tài nguyên ngược chiều (101 và 102).
### Khắc phục
- Mọi luồng chuyển tiền khóa tài khoản theo thứ tự id tăng dần (SELECT ... FOR UPDATE ORDER BY id) trong một transaction.
- Bắt lỗi deadlock (40P01) và retry toàn transaction giới hạn lần với backoff/jitter; không retry riêng câu lệnh sau khi transaction đã aborted.
- Giữ transaction ngắn, index điều kiện UPDATE, theo dõi log_lock_waits và deadlock rate. Deadlock có thể xảy ra dù logic đúng; cần retry an toàn/idempotent.

### Dẫn chứng
- Artifact 1 (postgresql-deadlock.log), dòng "Process 21014 waits for ShareLock on transaction 771001; blocked by process 21031" và "Process 21031 waits for ShareLock on transaction 771002; blocked by process 21014" dựng chu trình 21014↔21031 qua transaction ID 771001 và 771002.
- Artifact 2 (pg-locks.txt), dòng mode ExclusiveLock granted cho tuple account id=101 (pid 21014) và id=102 (pid 21031), cùng dòng ExclusiveLock not granted (f) cho ngược chiều, chứng minh mỗi transaction giữ một tài khoản và chờ tài khoản kia.
- Dòng "T1 pid=21014 locked account 101 then waiting 102; T2 pid=21031 locked 102 then waiting 101" xác nhận thứ tự khóa ngược chiều.

> Senior tip: Thứ tự khóa toàn hệ thống là hợp đồng; một code path đảo thứ tự đủ tạo deadlock hiếm khó tái hiện.`,rubric:['Dựng đúng chu trình 21014↔21031 theo transaction IDs','Nêu deadlock detector hủy transaction với 40P01','Đề xuất khóa theo thứ tự id cố định','Retry toàn transaction giới hạn và idempotent','Nêu monitoring và giảm transaction duration'],tags:['postgresql','deadlock','locking','transaction']},
{
  id: 'lab-sql-072',
  category: 'sql',
  title: 'Massive UPDATE thay đổi phân bố dữ liệu, statistics cũ chọn Nested Loop sai',
  level: 'senior',
  scenario: `**Bối cảnh.** Hệ thống quản trị kho **StockFlow** (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 15.6 trên RDS, 8 vCPU / 64 GB RAM). Bảng {{inventory_movement}} ghi log nhập/xuất kho: **28.400.000 dòng** (~7.2 GB heap + 3.1 GB index). Cột {{movement_type}} chỉ có 2 giá trị: {{'IN'}} (nhập) và {{'OUT'}} (xuất). Ban đầu tỉ lệ {{IN:OUT = 60:40}}. Cuối tháng 02/2026, nghiệp vụ thay đổi: 95% giao dịch là {{'OUT'}} (xuất kho cho đơn hàng), chỉ 5% là {{'IN'}}. Bảng có index {{idx_inv_mov_type}} trên {{movement_type}}.
  **Triệu chứng (10/03/2026, 14:00).** Báo cáo "Tổng hợp xuất kho theo ngày" lọc {{WHERE movement_type = 'OUT'}} chạy **8.4 giây**, CPU RDS 92%. EXPLAIN ANALYZE cho thấy planner chọn **Nested Loop** với {{inventory_movement}} làm outer (ước lượng **1.200 rows**), thực tế trả **2.450.000 rows**. Statistics {{movement_type}} MCV cũ: {{IN 0.6, OUT 0.4}}, chưa phản ánh thực tế {{OUT 0.95}}. {{n_mod_since_analyze = 5.68M}} (20% bảng) đã vượt ngưỡng autoanalyze ({{50 + 0.1 * 28.4M ≈ 2.84M}}), nhưng 3 autovacuum worker đang bận VACUUM các bảng lớn khác nên analyze bị trì hoãn — stats chưa làm mới.
  **Việc bạn có.** Ba artifact: EXPLAIN ANALYZE câu chậm, pg_stats movement_type, log autoanalyze. Hãy chỉ ra vì sao planner ước lượng sai, tại sao Nested Loop được chọn, và cách khắc phục.
  **Điểm mới so với lab-sql-009/044/060:** Tập trung vào **massive UPDATE/INSERT thay đổi phân bố dữ liệu cực đoan (skew)** làm MCV/histogram lỗi thời, không phải bulk load partition mới.`,
  artifacts: [
    {
      name: 'explain-report-slow.txt',
      lang: 'text',
      content: `-- 2026-03-10 14:05:12 +07, RDS stockflow-primary (PostgreSQL 15.6)
stockflow=# EXPLAIN (ANALYZE, BUFFERS)
SELECT im.date, im.warehouse_id, p.name, SUM(im.qty) AS total_qty
FROM inventory_movement im
JOIN product p ON p.id = im.product_id
WHERE im.movement_type = 'OUT'
  AND im.date >= '2026-03-01'
GROUP BY im.date, im.warehouse_id, p.name
ORDER BY im.date DESC;
                                                            QUERY PLAN
--------------------------------------------------------------------------------------------------------------------------------------
 Nested Loop  (cost=1.12..48521.44 rows=1200 width=80) (actual time=0.041..8415.682 rows=2450000 loops=1)
   Buffers: shared hit=5842104 read=12440
   ->  Index Scan using idx_inv_mov_type on inventory_movement im  (cost=0.56..1245.12 rows=1200 width=48) (actual time=0.021..412.304 rows=2450000 loops=1)
         Index Cond: ((movement_type = 'OUT'::text) AND (date >= '2026-03-01'::date))
         Buffers: shared hit=18420 read=12440
   ->  Index Scan using product_pkey on product p  (cost=0.56..39.32 rows=1 width=56) (actual time=0.006..0.006 rows=1 loops=2450000)
         Index Cond: (id = im.product_id)
         Buffers: shared hit=5823684
 Planning Time: 2.145 ms
 Execution Time: 8416.821 ms
 -- Planner ước lượng 1200 rows (dựa trên MCV OUT=0.4 * total rows * date filter), thực tế 2.45M rows.
 -- Nested Loop lặp 2.45M lần Index Scan product.`,
    },
    {
      name: 'pg-stats-movement-type.txt',
      lang: 'text',
      content: `-- 2026-03-10 14:10:00 +07
stockflow=# SELECT relname, n_live_tup, n_dead_tup, n_mod_since_analyze, last_analyze, last_autoanalyze
FROM pg_stat_user_tables WHERE relname = 'inventory_movement';
  relname           | n_live_tup | n_dead_tup | n_mod_since_analyze |     last_analyze     |     last_autoanalyze
--------------------+------------+------------+---------------------+----------------------+----------------------
 inventory_movement |  28400000  |    12450   |            5680000  | 2026-02-15 03:15:00  | 2026-02-15 03:15:00
 -- n_mod_since_analyze = 5.68M (20% bảng), ngưỡng autoanalyze = 50 + 0.1 * 28.4M = 2.84M -> ĐÃ VƯỢT NGƯỠNG NHƯNG AUTOANALYZE CHƯA CHẠY (busy worker).

stockflow=# SELECT attname, n_distinct, most_common_vals, most_common_freqs
FROM pg_stats WHERE tablename = 'inventory_movement' AND attname = 'movement_type';
  attname       | n_distinct |     most_common_vals     |    most_common_freqs
----------------+------------+--------------------------+------------------------
 movement_type  |          2 | {IN, OUT}                | {0.60, 0.40}
 -- MCV CŨ: OUT = 0.4. THỰC TẾ SAU THÁNG 02: OUT = 0.95 (skew cực đoan).
 -- Histogram movement_type: chỉ 2 giá trị, MCV chiếm 100%.
 -- planner ước lượng selectivity OUT = 0.4, thực tế 0.95 -> lệch 2.375 lần.`,
    },
    {
      name: 'autoanalyze-log.txt',
      lang: 'text',
      content: `-- 2026-03-10 14:12:00 +07
-- log_autovacuum_min_duration = 0
-- autovacuum_max_workers = 3, naptime = 1min
-- 08:00-14:00: 3 autovacuum worker đang bận VACUUM inventory_batch (410 GB) và tracking_log (95 GB)
-- 14:05: autoanalyze inventory_movement BẮT ĐẦU (worker rảnh).
-- log: "automatic analyze of table \"public.inventory_movement\" index scans: 1 ... system usage: CPU: user: 1.84 s, system: 0.31 s, elapsed: 5.14 s"`,
    },
  ],
  questions: [
    'Tại sao planner ước lượng 1.200 rows cho movement_type = OUT mà thực tế 2.450.000? Giải thích dựa trên MCV cũ và sự thay đổi phân bố dữ liệu.',
    'Tại sao autoanalyze đã vượt ngưỡng (n_mod_since_analyze > threshold) nhưng 3 worker busy làm autoanalyze trì hoãn? Điều này ảnh hưởng thế nào đến planner?',
    'Sửa ngắn hạn (hôm nay) và dài hạn (tuần này): so sánh ANALYZE thủ công, giảm autovacuum_analyze_scale_factor, tăng autovacuum_max_workers, SET enable_nestloop=off workaround.',
  ],
  hints: [
    'MCV cũ OUT=0.4, thực tế OUT=0.95 -> planner nhân 0.4 * date_filter_selectivity -> 1200 rows ước lượng. Thực tế 0.95 -> 2.45M rows.',
    'Autoanalyze threshold đã vượt nhưng 3 worker busy VACUUM bảng lớn khác -> autoanalyze trì hoãn 6 tiếng. Planner dùng stats cũ suốt 6 tiếng -> Nested Loop sai.',
    'Sửa: ANALYZE thủ công ngay; giảm scale_factor cho bảng này (0.01); tăng autovacuum_max_workers; workaround SET enable_nestloop=off.',
  ],
  answer: `**Tóm tắt:** Phân bố cột {{movement_type}} thay đổi cực đoan từ {{IN:OUT = 60:40}} sang {{5:95}} do thay đổi nghiệp vụ. Statistics MCV cũ ({{OUT=0.4}}) khiến planner ước lượng **1.200 rows** cho {{WHERE movement_type = 'OUT'}} và chọn **Nested Loop**. Thực tế có **2.450.000 rows** -> Nested Loop lặp 2.45M lần Index Scan product -> **8.4 giây**. Autoanalyze đã vượt ngưỡng nhưng 3 worker busy VACUUM bảng lớn khác -> trì hoãn 6 tiếng. Sửa: ANALYZE thủ công ngay; giảm {{autovacuum_analyze_scale_factor = 0.01}} cho bảng này; tăng {{autovacuum_max_workers}}; workaround {{SET enable_nestloop = off}}.
### Nguyên nhân gốc, từng bước
1. Tháng 02/2026 nghiệp vụ thay đổi: 95% giao dịch là {{OUT}} (xuất kho đơn hàng). {{n_mod_since_analyze = 5.68M}} (20% bảng) -> vượt ngưỡng autoanalyze {{2.84M}}.
2. Nhưng 3 autovacuum worker đang busy VACUUM {{inventory_batch}} (410 GB) và {{tracking_log}} (95 GB) suốt buổi sáng -> autoanalyze {{inventory_movement}} bị trì hoãn đến 14:05.
3. Từ 08:00-14:00 planner dùng stats cũ (MCV OUT=0.4) -> ước lượng 1.200 rows -> chọn Nested Loop.
4. Thực tế OUT=0.95 -> 2.45M rows -> Nested Loop lặp 2.45M lần Index Scan product -> Heap Fetches 2.45M, 8.4 giây.
5. 14:05 autoanalyze chạy xong -> stats mới MCV OUT=0.95 -> planner chọn Hash Join -> 1.2 giây.
### Dẫn chứng
- Artifact 1: {{Nested Loop rows=1200 ước lượng, actual rows=2450000, loops=2450000}}, {{Execution Time 8416 ms}}.
- Artifact 2: MCV {{OUT=0.4}} (stale), thực tế OUT=0.95. {{n_mod_since_analyze=5.68M > threshold 2.84M}}.
- Artifact 3: 3 worker busy VACUUM bảng lớn khác 08:00-14:00, autoanalyze trì hoãn 6 tiếng.
### Cách sửa
**Ngắn hạn (hôm nay):**
- {{ANALYZE inventory_movement;}} (mất ~5 giây) -> planner cập nhật MCV OUT=0.95 -> chọn Hash Join, 1.2 giây.
- Workaround: {{SET enable_nestloop = off;}} ép planner dùng Hash Join.
**Dài hạn:**
- Giảm {{autovacuum_analyze_scale_factor = 0.01}} cho bảng này (ngưỡng ~284k thay đổi).
- Tăng {{autovacuum_max_workers}} nếu IO cho phép, hoặc tách worker chuyên cho bảng hot.
- Cân nhắc {{ALTER TABLE inventory_movement ALTER COLUMN movement_type SET STATISTICS 500;}} để MCV chính xác hơn.
- Monitoring: alert khi {{n_mod_since_analyze > 0.8 * threshold}} và {{last_autoanalyze > 2 giờ}}.
> Senior tip: **Skew dữ liệu thay đổi đột ngột + autovacuum worker busy = "cửa sổ chết" 6 tiếng planner dùng stats sai**. Không phải lúc nào autoanalyze cũng kịp. Luôn có plan B: ANALYZE thủ công trong pipeline CDC/ETL sau khi nạp/ cập nhật dữ liệu lớn, và giảm scale_factor cho bảng hot.`,
  rubric: [
    'Chỉ đúng nguyên nhân: MCV cũ OUT=0.4 không phản ánh thực tế OUT=0.95 sau thay đổi nghiệp vụ, planner ước lượng 1200 rows chọn Nested Loop',
    'Dẫn chứng đúng: MCV stale OUT=0.4 vs thực tế 0.95, n_mod_since_analyze 5.68M > threshold 2.84M, autoanalyze trì hoãn do worker busy',
    'Giải thích đúng tại sao Nested Loop được chọn: cost model outer=1200 rẻ hơn Hash Join',
    'Đề xuất sửa đúng: ANALYZE thủ công ngay, giảm scale_factor=0.01, tăng max_workers, workaround enable_nestloop=off',
    'Có monitoring/phòng ngừa: alert n_mod_since_analyze > 80% threshold, last_autoanalyze > 2h, pipeline ANALYZE sau CDC',
  ],
  tags: ['postgresql','statistics','mcv','skew','nested-loop','hash-join','autovacuum','autoanalyze','business-change'],
},
{
  id: 'lab-sql-073',
  category: 'sql',
  title: 'Logical replication slot giữ xmin chặn vacuum, n_dead_tup tăng 400% bảng phình',
  level: 'senior',
  scenario: `**Bối cảnh.** Hệ thống **OrderSync** (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 15.6 trên RDS, 8 vCPU / 64 GB RAM) dùng **logical replication** đồng bộ đơn hàng sang Data Warehouse (Snowflake qua Debezium). Bảng {{orders}}: **19.600.000 dòng** (~5.8 GB heap + 2.1 GB index). Replication slot {{orders_slot}} (plugin pgoutput) tạo từ tháng 01/2026. Mỗi ngày ~15.000 đơn mới.
  **Triệu chứng (12/03/2026, 10:00).** Bảng {{orders}} bloat nghiêm trọng: **n_dead_tup = 8.200.000** (42% bảng), heap size tăng 35% trong 3 tuần. Autovacuum chạy 8 lần/ngày nhưng **dead tuples không giảm**. pg_stat_progress_vacuum cho thấy vacuum scan toàn bảng nhưng **tuples removed = 0**. Không có long-running transaction (pg_stat_activity max xact_start 3 phút). pg_replication_slots cho thấy slot {{orders_slot}} **active = false** (Debezium connector down từ 28/02 do network partition), **confirmed_flush_lsn** đứng yên từ 28/02.
  **Việc bạn có.** Ba artifact: pg_replication_slots, pg_stat_user_tables + pg_stat_progress_vacuum, log Debezium. Hãy tìm nguyên nhân vacuum không dọn dead tuple, và cách khắc phục.
  **Điểm mới so với lab-sql-013/039/045/061:** Tập trung vào **logical replication slot giữ xmin** (không phải idle transaction, không phải prepared transaction) chặn vacuum. Slot inactive do Debezium down giữ xmin "đóng băng" vacuum.`,
  artifacts: [
    {
      name: 'pg-replication-slots.txt',
      lang: 'text',
      content: `-- 2026-03-12 10:05:00 +07
stockflow=# SELECT slot_name, plugin, slot_type, datoid, database, active, active_pid, xmin, catalog_xmin, restart_lsn, confirmed_flush_lsn
FROM pg_replication_slots;
   slot_name   | plugin  | slot_type | datoid | database | active | active_pid |      xmin      | catalog_xmin |  restart_lsn   | confirmed_flush_lsn
---------------+---------+-----------+--------+----------+--------+------------+----------------+--------------+----------------+--------------------
 orders_slot   | pgoutput| logical   |  16384 | stockflow| f      |            |     78451200   |    78451200    | 0/1A4F0000     | 0/1A4F0000
 -- slot INACTIVE (f) do Debezium connector down từ 28/02.
 -- xmin = 78451200 (transaction ID tại 28/02 14:22) - GIỮ CỨNG 12 NGÀY.
 -- confirmed_flush_lsn = restart_lsn = 0/1A4F0000 (standing still từ 28/02).
 -- active_pid = NULL (không có walsender process kết nối).`,
    },
    {
      name: 'vacuum-progress-deadtuples.txt',
      lang: 'text',
      content: `-- 2026-03-12 10:08:00 +07
stockflow=# SELECT relname, n_live_tup, n_dead_tup, last_vacuum, last_autovacuum
FROM pg_stat_user_tables WHERE relname = 'orders';
  relname | n_live_tup | n_dead_tup |    last_vacuum    |  last_autovacuum
----------+------------+------------+-------------------+------------------
 orders   |  19600000  |  8200000   | 2026-03-12 09:45  | 2026-03-12 09:45
 -- n_dead_tup = 8.2M (42%), không giảm sau autovacuum.

stockflow=# SELECT * FROM pg_stat_progress_vacuum;
  pid  | datname | relid | phase        | heap_blks_total | heap_blks_scanned | heap_blks_vacuumed | index_vacuum_count | max_dead_tuples | num_dead_tuples
 ------+---------+-------+--------------+-----------------+-------------------+--------------------+--------------------+-----------------+----------------
  2214 | stockflow| 16420 | vacuuming heap|  410000         |  410000           |  410000            |        12          |     178000      |       0
 -- vacuum scan hết 410k heap blocks, vacuumed 410k blocks, **num_dead_tuples = 0** (không dọn được tuple nào).
 -- max_dead_tuples = 178k (maintenance_work_mem limit), nhưng thực tế 0 tuple xóa được.

stockflow=# SELECT datname, datfrozenxid FROM pg_database WHERE datname = 'stockflow';
  datname  | datfrozenxid
-----------+--------------
 stockflow | 67239200
-- xid_counter hiện tại ≈ 79689200 -> datfrozenxid age ≈ 12.45M transaction (dưới ngưỡng autovacuum_freeze_max_age 200M -- không phải vấn đề chính).`,
    },
    {
      name: 'debezium-log.txt',
      lang: 'text',
      content: `2026-02-28 14:22:11.112 INFO  [debezium-orders] i.d.connector.postgresql.PostgresqlConnectorTask :
     Starting snapshot for slot 'orders_slot'...
2026-02-28 14:22:15.445 INFO  [debezium-orders] i.d.c.p.PostgresqlSnapshotChangeEventSource :
     Snapshot completed, transitioning to streaming...
2026-02-28 14:22:18.112 ERROR  [debezium-orders] i.d.c.p.PostgresqlStreamingChangeEventSource :
     Connection to PostgreSQL lost: org.postgresql.util.PSQLException: FATAL: terminating connection due to administrator command
2026-02-28 14:22:18.113 WARN  [debezium-orders] i.d.connector.postgresql.PostgresqlConnectorTask :
     Stopping connector due to error...
2026-02-28 14:22:18.114 INFO  [debezium-orders] i.d.connector.postgresql.PostgresqlConnectorTask :
     Connector stopped. Slot 'orders_slot' remains in PG.
 -- Debezium connector down do network partition từ 28/02 14:22.
 -- Slot orders_slot INACTIVE, xmin = 78451200 (tại 28/02) giữ nguyên.
 -- Mọi tuple INSERT/UPDATE/DELETE sau 28/02 có xmin >= 78451200 -> vacuum không dọn.
 -- Không có monitoring alert cho slot inactive + xmin age.`,
    },
  ],
  questions: [
    'Tại sao autovacuum scan toàn bảng nhưng num_dead_tuples = 0? Giải thích vai trò xmin của logical replication slot (catalog_xmin) chặn vacuum.',
    'Slot orders_slot đã inactive 12 ngày (từ 28/02), xmin = 78451200. Tại sao vacuum không dọn tuple có xmin >= slot_xmin? Giải thích cơ chế xmin horizon.',
    'Sửa ngắn hạn (hôm nay) và dài hạn (tuần này): so sánh DROP REPLICATION SLOT thủ công, pg_drop_replication_slot, restart Debezium connector, monitoring slot inactive + xmin age.',
  ],
  hints: [
    'Logical replication slot giữ catalog_xmin (và xmin) để đảm bảo WAL chưa replicate không bị vacuum dọn. Vacuum chỉ dọn tuple có xmin < oldest active xmin (kể cả slot).',
    'Slot inactive VẪN giữ xmin! PostgreSQL không tự drop slot khi inactive. Slot orders_slot xmin = 78451200 (28/02) -> mọi dead tuple sau 28/02 có xmin >= slot_xmin -> không dọn được.',
    'Sửa ngắn hạn: pg_drop_replication_slot("orders_slot") (cần superuser) hoặc SELECT pg_drop_replication_slot...; sau đó VACUUM (ANALYZE) orders. Dài hạn: monitor slot inactive + xmin age (tính bằng transaction), auto-drop slot stale, Debezium slot.max.retries.',
  ],
  answer: `**Tóm tắt:** Logical replication slot {{orders_slot}} **inactive từ 28/02** (Debezium connector down do network partition) vẫn giữ **xmin = 78451200** (tại 28/02). **Autovacuum không thể dọn dead tuple** có xmin >= slot_xmin -> **n_dead_tup = 8.2M (42%)** không giảm, vacuum scan toàn bảng nhưng **tuples removed = 0**. Bảng phình 35% trong 3 tuần. Sửa: {{pg_drop_replication_slot('orders_slot')}} thủ công -> xmin giải phóng -> vacuum dọn dead tuple; dài hạn: monitor slot inactive + xmin age (tính bằng transaction), auto-cleanup, Debezium config slot.max.retries.
### Nguyên nhân gốc, từng bước
1. **28/02 14:22** Debezium connector down do network partition. Slot {{orders_slot}} chuyển sang **inactive (active = f)**, nhưng **xmin = 78451200** (transaction ID tại 28/02) **vẫn được giữ** bởi slot.
2. Mọi **INSERT/UPDATE/DELETE** trên {{orders}} sau 28/02 nhận **xmin >= 78451200**.
3. Autovacuum chạy: chỉ dọn tuple có **xmin < oldest active xmin** (kể cả logical slot). Vì slot giữ xmin cũ (78451200), **hết dead tuple sau 28/02 đều có xmin >= slot_xmin** -> **vacuum không dọn được tuple nào** (num_dead_tuples = 0).
4. Dead tuple tích lũy: **n_dead_tup = 8.2M (42%)**, heap bloat 35%, autovacuum chạy 8 lần/ngày nhưng vô ích, tiêu tốn CPU/I/O.
5. Slot {{confirmed_flush_lsn = restart_lsn}} đứng yên từ 28/02 -> Debezium không consume WAL.
### Dẫn chứng
- Artifact 1: Slot {{orders_slot}} **active = f**, **xmin = 78451200** (28/02), **confirmed_flush_lsn = restart_lsn** (standing still 12 ngày).
- Artifact 2: {{n_dead_tup = 8.2M}}, **pg_stat_progress_vacuum: heap_blks_vacuumed = 410k, num_dead_tuples = 0** (scan hết nhưng không dọn được tuple nào).
- Artifact 3: Debezium log: connector down 28/02 14:22, slot vẫn tồn tại, không có monitoring alert slot inactive + xmin age.
### Cách sửa ngắn hạn (hôm nay)
- **Drop replication slot thủ công** (cần superuser):
~~~sql
SELECT pg_drop_replication_slot('orders_slot');
~~~
Slot bị drop -> xmin giải phóng -> autovacuum lần sau dọn được dead tuples.
- Nếu Debezium cần slot này: **restart Debezium connector** (sẽ tạo slot mới hoặc resume slot cũ nếu còn valid). Nhưng slot cũ xmin cũ vẫn giữ -> phải drop slot cũ trước.
- Sau khi drop slot: chạy {{VACUUM (ANALYZE) orders;}} -> dead tuples được dọn, n_dead_tup về 0.
### Cách sửa dài hạn
- **Monitoring slot inactive + xmin age**: alert khi {{SELECT count(*) FROM pg_replication_slots WHERE active = false}} > 0 (mọi slot inactive > 1 giờ là incident); xmin age tính bằng transaction: xid hiện tại trừ xmin của slot.
- **Auto-cleanup**: job cron 5 phút drop slot inactive > 1h (hoặc pg_cron).
~~~sql
SELECT pg_drop_replication_slot(slot_name)
FROM pg_replication_slots
WHERE active = false;
~~~
- **Debezium config**: {{slot.max.retries}}, {{slot.stream.params}}, {{heartbeat.interval.ms}} để detect lag sớm.
- **Slot management**: không để slot inactive vô thời hạn. Dùng {{pg_replication_slot_advance}} để advance xmin nếu slot còn cần giữ.
- **Monitoring**: alert khi {{pg_replication_slots.xmin}} age > 1h, hoặc {{confirmed_flush_lsn}} không tiến.
### Phòng ngừa và monitoring
- Alert: {{SELECT count(*) FROM pg_replication_slots WHERE active = false}} > 0 (slot inactive > 1 giờ = incident).
- Dashboard: slot name, active, xmin age, confirmed_flush_lsn lag, restart_lsn lag.
- Chaos test: kill Debezium connector, verify slot drop auto hoặc alert trong 5 phút.
> Senior tip: **Logical replication slot inactive là "kẻ giết vacuum" thầm lặng**. Khác với idle transaction (dễ thấy trong pg_stat_activity), slot inactive KHÔNG xuất hiện trong pg_stat_activity, chỉ có trong pg_replication_slots. Nhiều team quên monitor slot. Quy tắc: **mọi replication slot inactive > 1h = incident**, phải drop hoặc resume ngay. Và nhớ: slot inactive VẪN giữ xmin - nó không tự giải phóng xmin khi inactive.`,
  rubric: [
    'Chỉ đúng nguyên nhân: logical replication slot inactive giữ xmin chặn vacuum dọn dead tuple (num_dead_tuples = 0)',
    'Dẫn chứng đúng: artifact 1 slot inactive xmin 78451200 12 ngày, artifact 2 n_dead_tup 8.2M, vacuum num_dead_tuples=0, artifact 3 Debezium down 28/02',
    'Giải thích đúng cơ chế: slot inactive vẫn giữ catalog_xmin/xmin, vacuum chỉ dọn tuple xmin < oldest active xmin (kể slot)',
    'Đề xuất sửa đúng: pg_drop_replication_slot thủ công, restart Debezium, monitor slot inactive + xmin age, auto-cleanup job',
    'Có monitoring/phòng ngừa: alert slot inactive + xmin age > 1h, auto-drop stale slot, Debezium config heartbeat/retries',
  ],
  tags: ['postgresql','replication','logical-replication','slot','xmin','vacuum','bloat','debezium','cdc'],
},
{
  id: 'lab-sql-074',
  category: 'sql',
  title: 'ALTER TABLE thêm cột NOT NULL DEFAULT giờ cao điểm treo API: AccessExclusiveLock chặn hàng trăm query',
  level: 'senior',
  scenario: `**Bối cảnh.** Sàn flash sale QuickBuy vận hành service {{order-payment}} (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 15.6 trên RDS, 8 vCPU / 64 GB RAM). Bảng {{payment}} lưu lịch sử thanh toán: **26.800.000 dòng** (~8 GB heap + 3,5 GB index). Giờ cao điểm 10:00–12:00 hệ thống xử lý **2.000 giao dịch/giây**, mọi API đọc/ghi thanh toán đều đi qua bảng này.

**Triệu chứng (14/03/2026, 10:15).** Dev deploy bản v3.21.0 kèm migration Flyway {{V72__add_refund_id_to_payment.sql}}:
~~~sql
ALTER TABLE payment ADD COLUMN refund_id varchar(36) NOT NULL DEFAULT '';
~~~
Trong vòng 90 giây, **toàn bộ** API thanh toán trả 504. CPU RDS chỉ **11%** (không phải quá tải CPU), connection pool cạn sạch, log tràn {{HikariPool-1 - Connection is not available, request timed out after 3000ms}}. DBA terminate migration lúc 10:17:30 thì hệ thống hồi phục trong 30 giây. Migration chạy lại lúc 02:00 (không còn tranh chấp lock) cùng câu SQL xong trong **vài ms** (metadata-only, không rewrite bảng) và thành công. Không ai đổi code giữa hai lần.

**Việc bạn có.** Ba artifact: log Flyway, snapshot {{pg_stat_activity}} và {{pg_locks}} lúc 10:15:30, và script migration. Hãy tìm nguyên nhân gốc, dựng chuỗi chờ, và đề xuất cách chạy migration an toàn.`,
  artifacts: [
    {
      name: 'flyway-migration.log',
      lang: 'text',
      content: `-- log server PostgreSQL 15.6 (RDS quickbuy-primary), timezone Asia/Ho_Chi_Minh
-- log_lock_waits = on, deadlock_timeout = 1s
2026-03-14 10:15:00.012 +07 [24117] LOG:  duration: 0.041 ms  execute S_1: BEGIN
2026-03-14 10:15:00.015 +07 [24117] LOG:  duration: 0.038 ms  execute <unnamed>: ALTER TABLE payment ADD COLUMN refund_id varchar(36) NOT NULL DEFAULT ''
2026-03-14 10:15:00.016 +07 [24117] LOG:  duration: 0.011 ms  execute <unnamed>: (chờ AccessExclusiveLock)
2026-03-14 10:15:00.089 +07 [24118] LOG:  duration: 0.022 ms  execute S_1: BEGIN
2026-03-14 10:15:00.091 +07 [24118] LOG:  duration: 0.031 ms  execute <unnamed>: SELECT id, amount, status FROM payment WHERE order_id = $1
2026-03-14 10:15:00.092 +07 [24118] LOG:  duration: 0.009 ms  execute <unnamed>: (chờ lock)
# ... (511 phiên đang xếp hàng chờ AccessExclusiveLock của migration)
2026-03-14 10:15:08.001 +07 [24117] LOG:  duration: 7985.123 ms  execute <unnamed>: (ALTER TABLE hoàn tất)
2026-03-14 10:15:08.002 +07 [24117] LOG:  duration: 0.040 ms  execute S_2: COMMIT
-- migration chờ AccessExclusiveLock 7,9 giây, thực thi ALTER chỉ vài ms.`,
    },
    {
      name: 'pg-locks-101530.txt',
      lang: 'text',
      content: `-- 2026-03-14 10:15:30 +07, RDS quickbuy-primary
quickbuy=# SELECT pid, state, wait_event_type, wait_event, now() - xact_start AS xact_age,
   left(query, 60) AS query
FROM pg_stat_activity WHERE pid IN (24117, 24118, 24119, 24120, 24121);
  pid  | state  | wait_event_type | wait_event   | xact_age  | query
 ------+--------+-----------------+--------------+-----------+------------------------------------------------------------
  24117 | active | Lock            | relation     | 00:00:12  | ALTER TABLE payment ADD COLUMN refund_id varchar(36) NOT N
  24118 | active | Lock            | relation     | 00:00:12  | SELECT id, amount, status FROM payment WHERE order_id =
  24119 | active | Lock            | relation     | 00:00:12  | UPDATE payment SET status = $1 WHERE id = $2
  24120 | active | Lock            | relation     | 00:00:12  | INSERT INTO payment (...) VALUES (...)
  24121 | active | Lock            | relation     | 00:00:12  | SELECT count(*) FROM payment WHERE customer_id = $1
-- tổng 512 backend chờ lock trên cùng relation, chỉ hiển thị 5 đầu
-- wait_event_type = Lock: đang chờ cấp lock trên bảng payment, không phải đang chạy

quickbuy=# SELECT state, wait_event_type, count(*) FROM pg_stat_activity
WHERE datname='quickbuy' AND backend_type='client backend' GROUP BY 1, 2 ORDER BY 3 DESC;
        state        | wait_event_type | count
 ---------------------+-----------------+-------
 active              | Lock            |   511
 active              |                 |     1
-- 511 phiên chờ lock (migration đang chờ AccessExclusiveLock) + 1 phiên (migration) = 512 backend

quickbuy=# SELECT l.locktype, l.mode, l.granted, count(*) AS n
FROM pg_locks l JOIN pg_stat_activity a ON a.pid = l.pid
WHERE l.relation = 'payment'::regclass
GROUP BY l.locktype, l.mode, l.granted ORDER BY n DESC;
  locktype  |           mode           | granted |   n
 ------------+--------------------------+---------+-----
  relation   | AccessShareLock          | f       | 468
  relation   | RowExclusiveLock         | f       |  43
  relation   | AccessExclusiveLock      | f       |   1
  relation   | AccessShareLock          | t       |   6
  relation   | RowExclusiveLock         | t       |   2
-- AccessShareLock granted = t (6) + RowExclusiveLock granted = t (2) = 8 phiên giữ lock trước migration
-- AccessShareLock granted = f (468) + RowExclusiveLock granted = f (43) = 511 phiên đến sau đang xếp hàng
-- AccessExclusiveLock granted = f (1) là migration đang chờ lock, chưa được cấp.
-- Hàng đợi lock FIFO: mọi query đến sau migration đều xếp sau AccessExclusiveLock, dù chỉ cần AccessShareLock.
-- pg_blocking_pids cho thấy mọi phiên bị chặn bởi migration (pid 24117).

quickbuy=# SELECT name, setting, unit FROM pg_settings
WHERE name IN ('lock_timeout','statement_timeout','idle_in_transaction_session_timeout');
                 name                 | setting | unit
 --------------------------------------+---------+-------
 lock_timeout                         | 0       | ms
 statement_timeout                    | 0       | ms
-- lock_timeout = 0: migration chờ lock vô hạn; statement_timeout = 0: không câu nào bị tự ngắt.`,
    },
    {
      name: 'migration-script.sql',
      lang: 'sql',
      content: `-- migration V72__add_refund_id_to_payment.sql (Flyway)
-- Chạy tự động khi deploy qua Spring Boot lúc 10:15 (giờ cao điểm)
ALTER TABLE payment
  ADD COLUMN refund_id varchar(36) NOT NULL DEFAULT '';
-- Sau đó dev định chạy:
-- CREATE INDEX CONCURRENTLY idx_payment_refund_id ON payment (refund_id);
-- ALTER TABLE payment ALTER COLUMN refund_id DROP DEFAULT;
-- Mục đích: lưu mã hoàn tiền cho mỗi giao dịch.
-- Bảng payment: 26.800.000 dòng, giờ cao điểm 2.000 req/s (70% đọc, 30% ghi).
-- Dev nhận xét: "câu thêm cột nhỏ, không nên chậm" -> chạy trực tiếp trong giờ cao điểm.`,
    },
  ],
  questions: [
    'Vì sao migration ALTER TABLE thêm cột chưa chạy (pid 24117 granted = f) mà toàn bộ API đã timeout? Chỉ ra cơ chế "lock queue amplification" bằng dòng nào trong artifact.',
    'Vì sao CPU chỉ 11% trong khi 511 phiên đang chờ? Đây là vấn đề CPU, I/O, hay lock?',
    'Đề xuất cách migration an toàn trên bảng 26 triệu dòng: thêm cột nullable không default, backfill theo lô, thêm ràng buộc NOT NULL, tạo index CONCURRENTLY ngoài transaction, và đặt lock_timeout để migration tự bỏ cuộc.',
  ],
  hints: [
    'Đọc snapshot pg_locks: migration AccessExclusiveLock granted = f (chưa có lock), 468 AccessShareLock và 43 RowExclusiveLock cũng granted = f — vì sao chúng không được phục vụ dù migration chưa chạy?',
    'PostgreSQL xếp hàng lock theo thứ tự FIFO: một phiên chờ AccessExclusiveLock sẽ chặn mọi lock yếu hơn vào sau nó. Đây là "lock queue amplification".',
    'ADD COLUMN NOT NULL DEFAULT trong PostgreSQL 11+ chỉ ghi metadata (không rewrite bảng), nhưng vẫn cần AccessExclusiveLock để sửa schema — và lock đó bị chặn bởi transaction chưa commit.',
  ],
  answer: `**Tóm tắt:** Migration {{ALTER TABLE payment ADD COLUMN refund_id varchar(36) NOT NULL DEFAULT ''}} cần **AccessExclusiveLock** trên bảng {{payment}}. Vì còn một transaction trước đó giữ AccessShareLock, migration phải chờ lock (granted = f). PostgreSQL xếp hàng lock theo **FIFO**: mọi câu SELECT/INSERT/UPDATE đến sau migration cũng phải xếp hàng **SAU nó**, dù chỉ cần AccessShareLock (SELECT) yếu hơn. Kết quả 511 phiên bị chặn, pool cạn, API trả 504 trong khi CPU chỉ 11% (các thread ngồi chờ, không tính CPU). Sửa ngắn hạn: terminate migration, đặt lock_timeout ngắn cho role migration, chạy migration ngoài giờ cao điểm. Sửa dài hạn: thêm cột nullable (không default, metadata, lock ngắn), backfill theo lô, thêm constraint NOT NULL bằng VALIDATE, tạo index CONCURRENTLY NGOÀI transaction (Flyway mặc định bọc transaction nên CONCURRENTLY sẽ lỗi), và luôn đặt lock_timeout cho migration.

### Kiến thức nền: AccessExclusiveLock và hàng đợi lock FIFO
PostgreSQL có nhiều mức lock trên bảng. AccessShareLock (SELECT) là yếu nhất, RowExclusiveLock (INSERT/UPDATE/DELETE), AccessExclusiveLock (ALTER TABLE, DROP, VACUUM FULL) là mạnh nhất — **không tương thích với bất kỳ lock nào khác**, kể cả AccessShareLock. Lock được cấp theo thứ tự FIFO: nếu một phiên đang chờ AccessExclusiveLock, mọi phiên mới (dù lock yếu hơn) phải xếp hàng sau nó. Đây là "lock queue amplification": một migration chờ lock có thể làm treo cả bảng dù chưa thực sự chạy.

Ví dụ đời thường: nhiều khách đang vào cửa hàng (AccessShareLock). Một nhân viên muốn khoá cửa để sửa sang (AccessExclusiveLock) phải chờ khách cũ ra hết. Khi nhân viên đứng chờ ở cửa, khách mới cũng không được vào — phải xếp hàng sau nhân viên. Cửa hàng "đóng" dù nhân viên chưa làm gì.

### Nguyên nhân gốc, từng bước
1. 10:15:00 migration bắt đầu, xin AccessExclusiveLock trên {{payment}}.
2. Một transaction cũ chưa commit giữ AccessShareLock → migration phải chờ, AccessExclusiveLock granted = f.
3. Các câu SELECT/INSERT/UPDATE của ứng dụng đến sau đều phải xếp hàng SAU migration (FIFO), dù AccessShareLock tương thích với lock đã cấp trước đó.
4. Kết quả: 511 phiên chờ lock, connection pool cạn, mỗi request timeout 3 giây → 504. CPU 11% vì thread ngồi chờ. Đây là blocking, không phải quá tải — thêm CPU hay thêm connection vô ích.
5. Sau khi transaction cũ commit, migration có lock, ALTER TABLE chạy trong vài ms (PostgreSQL 11+ ADD COLUMN DEFAULT hằng số chỉ ghi metadata, không rewrite bảng), commit, hàng đợi xả trong vài giây.

### Dẫn chứng
- Artifact 1: log cho migration (pid 24117) (chờ AccessExclusiveLock) trong 7,9 giây trước khi hoàn tất; các câu SELECT/UPDATE ứng dụng cũng (chờ lock) ngay sau khi gửi.
- Artifact 2: pg_locks cho migration AccessExclusiveLock granted = f (n = 1); AccessShareLock granted = f (n = 468), RowExclusiveLock granted = f (n = 43) — tổng 511 phiên đang xếp hàng; AccessShareLock granted = t (n = 6) là các phiên giữ lock trước migration; pg_blocking_pids cho thấy mọi phiên bị chặn bởi migration (pid 24117). CPU 11% xác nhận vấn đề là lock, không phải CPU/I/O.
- Artifact 3: script migration chỉ thêm cột NOT NULL DEFAULT, dev chạy trực tiếp trong giờ cao điểm.

### Cách sửa ngắn hạn (hôm nay)
- Hủy migration đang treo: {{SELECT pg_cancel_backend(24117);}} (hoặc {{pg_terminate_backend}}). Lock nhả, hàng đợi giải phóng, ứng dụng hồi phục ngay. Flyway đánh dấu migration failed → chạy lại sau.
- Đặt lock_timeout ngắn cho role migration (ví dụ 2 giây): {{SET lock_timeout = '2s';}} trước khi chạy ALTER. Nếu không có lock trong 2 giây, migration tự bỏ cuộc thay vì treo hệ thống.
- Chạy migration ngoài giờ cao điểm (02:00–04:00) hoặc maintenance window; không deploy DDL trong giờ cao điểm.
- Bảo vệ ứng dụng: đặt statement_timeout cho role ứng dụng (ví dụ 5 giây) để câu bị chặn không giữ connection mãi; retry với backoff ở gateway.

### Cách sửa dài hạn (migration an toàn trên bảng lớn)
Nguyên tắc: mỗi bước chỉ giữ lock ngắn, không giữ lock qua backfill.

1. Thêm cột nullable, không default (lock ngắn, vài ms):
   {{ALTER TABLE payment ADD COLUMN refund_id varchar(36);}}
   PostgreSQL 11+ không rewrite bảng khi thêm cột nullable không default → lock chỉ vài ms. An toàn trong giờ cao điểm.

2. Backfill theo lô (không lock lâu, chạy ngoài transaction lớn):
   {{UPDATE payment SET refund_id = ... WHERE refund_id IS NULL AND id > :lastId LIMIT 10000;}}
   Lặp cho đến hết. Mỗi lô commit riêng → không giữ lock lâu, không bloat WAL. Có thể chạy trong giờ cao điểm với throttle.

3. Thêm constraint NOT NULL bằng VALIDATE (lock ngắn):
   {{ALTER TABLE payment ADD CONSTRAINT payment_refund_id_not_null CHECK (refund_id IS NOT NULL) NOT VALID;}}
   {{ALTER TABLE payment VALIDATE CONSTRAINT payment_refund_id_not_null;}}
   NOT VALID chỉ thêm constraint mà không quét bảng (lock ngắn). VALIDATE CONSTRAINT quét bảng nhưng chỉ cần ShareUpdateExclusiveLock — không chặn SELECT/UPDATE.

4. Đặt default ở tầng ứng dụng (không cần ALTER TABLE): code mới ghi refund_id. Hoặc {{ALTER TABLE payment ALTER COLUMN refund_id SET DEFAULT ''}} (chỉ sửa catalog, lock ngắn).

5. Tạo index bằng {{CREATE INDEX CONCURRENTLY}} NGOÀI transaction:
   {{CREATE INDEX CONCURRENTLY idx_payment_refund_id ON payment (refund_id);}}
   CONCURRENTLY không giữ AccessExclusiveLock, không chặn đọc/ghi. **Không thể chạy trong transaction block** — Flyway mặc định bọc mỗi migration trong transaction, nên câu này phải chạy thủ công bằng psql, hoặc tách thành migration riêng với cấu hình executeInTransaction=false (xem lab-sql-056).

### Lỗi hay gặp
- Nghĩ "ADD COLUMN NOT NULL DEFAULT chỉ sửa metadata, chạy được trong giờ cao điểm": đúng là metadata-only, nhưng vẫn cần AccessExclusiveLock và bị chặn bởi transaction chưa commit → hàng đợi FIFO treo toàn bộ hệ thống.
- Tạo index CONCURRENTLY trong migration Flyway: lỗi "CREATE INDEX CONCURRENTLY cannot run inside a transaction block" (lab-sql-056).
- Kill migration rồi chạy lại ngay trong giờ cao điểm: lại treo.
- Bọc CREATE INDEX CONCURRENTLY trong transaction: lỗi.

### Trả lời mẫu khi phỏng vấn
"Migration ALTER TABLE thêm cột refund_id NOT NULL DEFAULT cần AccessExclusiveLock. Một transaction cũ giữ AccessShareLock nên migration chờ lock. PostgreSQL xếp hàng lock FIFO làm mọi SELECT/INSERT/UPDATE đến sau cũng bị xếp sau migration dù chỉ cần AccessShareLock. Hết 511 phiên chờ lock, pool cạn, API trả 504, CPU 11% vì các thread ngồi chờ. Sau khi lock được cấp, ALTER TABLE chỉ mất vài ms (metadata-only, không rewrite bảng). Tôi sẽ đặt lock_timeout cho role migration, hủy migration đang treo, chạy migration ngoài giờ cao điểm, và dài hạn dùng pattern cột nullable → backfill theo lô → CHECK NOT VALID → VALIDATE → SET NOT NULL, tạo index CONCURRENTLY ngoài transaction, và luôn đặt lock_timeout."

> Senior tip: "Migration nhỏ không nên chậm" là suy nghĩ nguy hiểm. Vấn đề không phải thời gian chạy ALTER mà là **lock**. PostgreSQL có thể thêm cột nullable trong vài ms, nhưng AccessExclusiveLock vẫn cần — và lock đó bị chặn bởi bất kỳ transaction nào chưa commit. Quy tắc vàng: **không bao giờ chạy DDL trong giờ cao điểm mà không có lock_timeout**. Và CREATE INDEX CONCURRENTLY không bao giờ được cho vào migration Flyway bọc transaction.

### Phòng ngừa và monitoring
- Bắt buộc lock_timeout cho mọi migration DDL.
- Theo dõi {{pg_stat_activity}} với {{wait_event_type = 'Lock'}}; alert khi số phiên chờ lock > 50 hoặc thời gian chờ > 5 giây.
- Cảnh báo khi có AccessExclusiveLock granted = f.
- Test migration trên dữ liệu production-like (clone RDS) trước khi apply production.`,
  rubric: [
    'Chỉ đúng cơ chế lock queue amplification: migration chờ AccessExclusiveLock (granted = f) chặn 511 phiên SELECT/UPDATE sau nó vì PostgreSQL xếp hàng lock FIFO.',
    'Dẫn chứng đúng từ artifact: pg_locks cho migration granted = f, 511 phiên chờ, pg_blocking_pids, CPU 11% xác nhận vấn đề là lock không phải CPU/I/O.',
    'Giải thích đúng ADD COLUMN NOT NULL DEFAULT chỉ ghi metadata (PG 11+) nhưng vẫn cần AccessExclusiveLock và bị chặn bởi transaction chưa commit.',
    'Đề xuất migration an toàn đúng: lock_timeout, terminate migration, chạy ngoài giờ cao điểm, pattern cột nullable → backfill theo lô → CHECK NOT VALID → VALIDATE → SET NOT NULL, CREATE INDEX CONCURRENTLY ngoài transaction.',
    'Có monitoring/phòng ngừa: alert AccessExclusiveLock granted = f, lock_waits, quy tắc review migration, test trên clone production.',
  ],
  tags: ['postgresql','lock','migration','alter-table','access-exclusive-lock','fifo','concurrently'],
},
{
  id: 'lab-sql-075',
  category: 'sql',
  title: 'Query OR giữa 2 cột quét toàn bảng dù có 2 index: BitmapOr không đẩy LIMIT vào mỗi nhánh, UNION ALL đẩy LIMIT vào mỗi Index Scan',
  level: 'senior',
  scenario: `**Bối cảnh.** Hệ thống vận chuyển FastShip vận hành service {{tracking-service}} (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 15.6 trên RDS, 8 vCPU / 64 GB RAM). Bảng {{shipment_tracking}} lưu sự kiện vận đơn: **30.000.000 dòng** (~7 GB heap + 2,4 GB index). Hai index: {{idx_tracking_carrier}} trên {{carrier_id}} và {{idx_tracking_no}} trên {{tracking_no}}. Endpoint {{GET /api/v1/tracking/search?carrier=&no=}} cho phép tìm theo mã nhà vận chuyển HOẶC mã vận đơn (logic OR).

**Triệu chứng (14/03/2026, 10:00).** p95 của endpoint nhảy từ 40 ms lên **3,5 giây**, CPU RDS từ 18% lên 89%. DBA chạy EXPLAIN ANALYZE: **Seq Scan toàn bảng 30 triệu dòng** với {{Filter (carrier_id = x OR tracking_no = y)}} dù cả 2 cột đều đã có index. Một dev đề xuất "tạo index composite {{(carrier_id, tracking_no)}}" — nhưng composite không giúp vì điều kiện là OR, không phải AND.

**Việc bạn có.** Ba artifact: EXPLAIN ANALYZE câu OR, EXPLAIN ANALYZE câu viết lại bằng UNION ALL, schema + danh sách index. Hãy chỉ ra vì sao planner không dùng 2 index, và viết lại để LIMIT được đẩy vào mỗi nhánh, đo lại.`,
  artifacts: [
    {
      name: 'explain-or-tracking.txt',
      lang: 'text',
      content: `-- 2026-03-14 10:05:12 +07, RDS fastship-primary (PostgreSQL 15.6)
fastship=# EXPLAIN (ANALYZE, BUFFERS)
SELECT id, carrier_id, tracking_no, status, updated_at
FROM shipment_tracking
WHERE carrier_id = 'CARRIER-88990'
   OR tracking_no = 'TRK-20260314000142'
LIMIT 50;
                                                           QUERY PLAN
-----------------------------------------------------------------------------------------------------------------------
 Limit  (cost=1241482.52..1241482.56 rows=50 width=80) (actual time=3482.112..3482.118 rows=50 loops=1)
   Buffers: shared hit=742180 read=8421
   ->  Seq Scan on shipment_tracking (cost=0.00..1239895.56 rows=2500000 width=80) (actual time=0.031..3480.902 rows=2499988 loops=1)
         Filter: ((carrier_id = 'CARRIER-88990') OR (tracking_no = 'TRK-20260314000142'))
         Rows Removed by Filter: 2499988
         Buffers: shared hit=742180 read=8421
 Planning Time: 0.284 ms
 Execution Time: 3483.781 ms
-- Planner ước lượng 2,5 triệu dòng khớp OR (khoảng 8% bảng) -> chọn Seq Scan thay BitmapOr.
-- Thực tế chỉ 50 dòng khớp, nhưng Seq Scan phải đọc hết 30 triệu rồi mới LIMIT 50.`,
    },
    {
      name: 'explain-union-all.txt',
      lang: 'text',
      content: `-- 2026-03-14 10:12:45 +07, sau viết lại UNION ALL
fastship=# EXPLAIN (ANALYZE, BUFFERS)
SELECT id, carrier_id, tracking_no, status, updated_at
FROM (
  (SELECT id, carrier_id, tracking_no, status, updated_at
   FROM shipment_tracking
   WHERE carrier_id = 'CARRIER-88990'
   LIMIT 50)
  UNION ALL
  (SELECT id, carrier_id, tracking_no, status, updated_at
   FROM shipment_tracking
   WHERE tracking_no = 'TRK-20260314000142'
   LIMIT 50)
) m
LIMIT 50;
                                                           QUERY PLAN
-----------------------------------------------------------------------------------------------------------------------
 Limit  (cost=24.18..24.20 rows=50 width=80) (actual time=0.412..0.415 rows=50 loops=1)
   Buffers: shared hit=8 read=0
   ->  Append  (cost=0.42..23.96 rows=100 width=80) (actual time=0.412..0.781 rows=100 loops=1)
         ->  Limit  (cost=0.42..6.18 rows=50 width=80) (actual time=0.212..0.312 rows=50 loops=1)
               ->  Index Scan using idx_tracking_carrier on shipment_tracking (cost=0.42..6.18 rows=50 width=80)
                     Index Cond: (carrier_id = 'CARRIER-88990')
         ->  Limit  (cost=0.42..6.18 rows=50 width=80) (actual time=0.202..0.301 rows=50 loops=1)
               ->  Index Scan using idx_tracking_no on shipment_tracking (cost=0.42..6.18 rows=50 width=80)
                     Index Cond: (tracking_no = 'TRK-20260314000142')
 Planning Time: 0.284 ms
 Execution Time: 0.918 ms
-- Mỗi nhánh dùng đúng index của mình, LIMIT 50 đẩy vào mỗi Index Scan -> chỉ đọc 100 dòng rồi LIMIT 50. Nhanh ~3.800 lần.`,
    },
    {
      name: 'schema-and-index.txt',
      lang: 'text',
      content: `-- 2026-03-14 10:15:00 +07
fastship=# \\d shipment_tracking
                                    Table "public.shipment_tracking"
   Column     |           Type           | ...
  ------------+--------------------------+...
   id         | bigint                   | not null
   carrier_id | character varying(32)    | not null
   tracking_no| character varying(64)    | not null
   status     | character varying(16)    | not null
   updated_at | timestamp with time zone | not null
 Indexes:
     "shipment_tracking_pkey" PRIMARY KEY, btree (id)
     "idx_tracking_carrier" btree (carrier_id)
     "idx_tracking_no" btree (tracking_no)

fastship=# SELECT count(*) AS total_rows FROM shipment_tracking;
 total_rows
 ------------
   30000000

-- Thống kê câu query (pg_stat_statements):
-- calls 452, total_exec_time 1.560.000 ms, mean 3.451 ms (câu OR chậm)

-- Composite index (carrier_id, tracking_no) KHÔNG trợ giúp OR:
--   chỉ hữu ích với WHERE carrier_id = ? AND tracking_no = ?.`,
    },
  ],
  questions: [
    'Vì sao câu WHERE carrier_id = x OR tracking_no = y không dùng được 2 index dù mỗi cột đều có index? Chỉ ra bằng dòng nào trong EXPLAIN.',
    'Vì sao planner chọn Seq Scan (ước lượng 2,5 triệu dòng) thay vì BitmapOr, và tại sao LIMIT 50 không "đẩy" xuống BitmapOr?',
    'Đề xuất viết lại bằng UNION ALL với LIMIT trong mỗi nhánh. Giải thích vì sao LIMIT có thể đẩy vào mỗi Index Scan của UNION ALL nhưng không đẩy vào BitmapOr, và cách xử lý đơn trùng.',
  ],
  hints: [
    'Đọc dòng "Filter: ((carrier_id = ...) OR (tracking_no = ...))" và "Seq Scan on shipment_tracking" — xác nhận index bị bỏ qua, planner đọc tuần tự hết bảng.',
    'BitmapOr gom TID từ nhiều index rồi đọc heap theo TID (random I/O); nó phải thu thập TID của TẤT CẢ dòng khớp trước khi có thể áp LIMIT, nên không đẩy LIMIT vào mỗi nhánh. UNION ALL tách nhánh, cho phép LIMIT đẩy vào mỗi Index Scan.',
    'UNION ALL có thể trả dòng trùng nếu một vận đơn vừa khớp carrier vừa khớp tracking_no; dùng UNION (distinct) hoặc DISTINCT ON (id) để khử trùng. Composite index (carrier_id, tracking_no) không giúp vì điều kiện là OR, không phải AND.',
  ],
  answer: `**Tóm tắt:** Câu {{WHERE carrier_id = ? OR tracking_no = ? LIMIT 50}} chạy Seq Scan toàn bảng 30 triệu dòng (3,5 giây) vì planner ước lượng 2,5 triệu dòng khớp OR và kết luận Seq Scan rẻ hơn BitmapOr. LIMIT 50 không thể "đẩy" xuống BitmapOr vì BitmapOr phải thu thập TID của tất cả dòng khớp từ hai index mới đọc heap. Sửa bằng UNION ALL: mỗi nhánh dùng đúng index của mình và có LIMIT 50, PostgreSQL đẩy LIMIT vào mỗi Index Scan → chỉ đọc 100 dòng → 0,9 ms (nhanh ~3.800 lần). Index composite không giúp vì điều kiện là OR, không phải AND.

### Kiến thức nền: BitmapOr và giới hạn của LIMIT
Với điều kiện OR giữa nhiều cột, PostgreSQL có thể dùng BitmapOr: quét index của từng nhánh lấy danh sách TID (tuple id), gộp (OR) các danh sách, khử trùng, rồi đọc heap theo TID. BitmapOr có lợi chỉ khi tổng số dòng khớp **nhỏ** (selectivity cao). Nếu OR trả về nhiều dòng, chi phí random I/O từ index + đọc heap lớn hơn đọc tuần tự toàn bảng → planner chọn Seq Scan.

Điểm mấu chốt: **BitmapOr không thể đẩy LIMIT vào mỗi nhánh**. Nó phải gom TID từ tất cả nhánh, rồi đọc heap. LIMIT nằm ở phía ngoài, nên dù chỉ cần 50 dòng, BitmapOr vẫn phải xử lý hàng triệu TID. Ngược lại, UNION ALL tách thành các truy vấn độc lập, mỗi nhánh có LIMIT riêng → PostgreSQL đẩy LIMIT vào mỗi Index Scan, chỉ đọc đúng 50 dòng mỗi nhánh.

Ví dụ đời thường: bạn có 2 sổ tra cứu (theo mã nhà vận chuyển, theo mã vận đơn). Tìm "vận đơn của carrier A HOẶC mã TRK-...": với BitmapOr bạn phải tra cả hai sổ, gom tất cả mã vận đơn khớp, rồi mới lấy 50 cái đầu — dù chỉ cần 50. Với UNION ALL, bạn lấy 50 cái đầu từ mỗi sổ (mỗi sổ đã theo thứ tự), gộp 100 cái, lấy 50 cái đầu — nhanh hơn nhiều.

### Nguyên nhân gốc, từng bước
1. Bảng {{shipment_tracking}} 30 triệu dòng, hai index {{idx_tracking_carrier}} (carrier_id) và {{idx_tracking_no}} (tracking_no).
2. Query {{WHERE carrier_id = 'CARRIER-88990' OR tracking_no = 'TRK-20260314000142' LIMIT 50}}.
3. Planner ước lượng selectivity của OR cao (khoảng 2,5 triệu dòng / 30 triệu ≈ 8% bảng) → chi phí BitmapOr (random I/O đọc heap 2,5 triệu TID) cao hơn Seq Scan (đọc tuần tự 30 triệu dòng) → chọn Seq Scan.
4. Seq Scan đọc 30 triệu dòng, lọc OR, giữ 50 dòng: {{Rows Removed by Filter: 2499988}}, {{Buffers: shared hit=742180 read=8421}}, {{Execution Time 3483 ms}}.
5. Thực tế chỉ vài chục dòng khớp, nhưng Seq Scan vẫn phải đọc hết bảng trước khi LIMIT 50.

### Dẫn chứng
- Artifact 1: Seq Scan on {{shipment_tracking}}, Filter OR, {{Rows Removed by Filter: 2499988}}, {{Buffers: shared hit=742180 read=8421}}, {{Execution Time 3483.781 ms}}. Không có Index Cond, chỉ Filter — xác nhận index bị bỏ qua.
- Artifact 2: UNION ALL với LIMIT trong mỗi nhánh, mỗi nhánh là Index Scan + Limit 50, Append 100 dòng, {{Execution Time 0.918 ms}}, {{Buffers: shared hit=8 read=0}} — nhanh ~3.800 lần.
- Artifact 3: hai index {{idx_tracking_carrier}} và {{idx_tracking_no}} đã tồn tại; bảng 30 triệu dòng.

### Cách sửa ngắn hạn (hôm nay)
- Viết lại query bằng UNION ALL, mỗi nhánh có LIMIT 50 trong ngoặc đơn riêng:
  ~~~sql
  SELECT id, carrier_id, tracking_no, status, updated_at
  FROM (
    (SELECT id, carrier_id, tracking_no, status, updated_at
     FROM shipment_tracking
     WHERE carrier_id = :carrier
     LIMIT 50)
    UNION ALL
    (SELECT id, carrier_id, tracking_no, status, updated_at
     FROM shipment_tracking
     WHERE tracking_no = :trackingNo
     LIMIT 50)
  ) m
  LIMIT 50;
  ~~~
  Mỗi nhánh dùng Index Scan riêng, chỉ đọc 50 dòng. Nếu cần khử trùng (mã vận đơn vừa thuộc carrier vừa khớp tracking_no), dùng UNION (distinct) thay cho UNION ALL, hoặc {{DISTINCT ON (id)}} ở ngoài.
- Nếu cần giữ câu SQL gốc: bắt buộc planner dùng BitmapOr bằng {{SET enable_bitmapscan}}? Không — đó chỉ tắt BitmapOr. Tốt hơn là UNION ALL.

### Cách sửa dài hạn
- Với tìm kiếm "A HOẶC B" trên bảng lớn, luôn viết UNION ALL với LIMIT trong mỗi nhánh; đừng để một Seq Scan/BitmapOr toàn cục xử lý hàng triệu dòng.
- Chạy {{ANALYZE shipment_tracking}} định kỳ để planner có selectivity chính xác; nếu estimates sai lệch nhiều, cân nhắc extended statistics cho cặp {{(carrier_id, tracking_no)}}.
- Index composite {{(carrier_id, tracking_no)}} không giúp OR; chỉ tạo nếu có query {{WHERE carrier_id = ? AND tracking_no = ?}}.
- Theo dõi {{pg_stat_statements}}: query OR có {{mean_exec_time}} tăng vọt là dấu hiệu tập khớp phình to.

### Lỗi hay gặp
- Nghĩ "tạo composite index {{(carrier_id, tracking_no)}} sẽ giúp OR": composite chỉ giúp AND trên cùng bộ cột, không giúp OR.
- Nghĩ "BitmapOr luôn nhanh hơn Seq Scan": BitmapOr chỉ tốt khi tổng số dòng khớp nhỏ; với selectivity cao, Seq Scan tuần tự nhanh hơn.
- Dùng UNION ALL mà quên khử trùng: dòng khớp cả hai điều kiện sẽ xuất hiện hai lần.

### Trả lời mẫu khi phỏng vấn
"Câu tìm kiếm {{WHERE carrier_id = ? OR tracking_no = ? LIMIT 50}} chạy Seq Scan 30 triệu dòng, 3,5 giây, vì planner ước lượng 2,5 triệu dòng khớp OR và chọn Seq Scan rẻ hơn BitmapOr. LIMIT 50 không thể đẩy xuống BitmapOr vì BitmapOr phải gom TID từ cả hai index trước khi đọc heap. Tôi viết lại bằng UNION ALL: mỗi nhánh dùng đúng index của mình và có LIMIT 50, PostgreSQL đẩy LIMIT vào mỗi Index Scan, chỉ đọc 100 dòng rồi LIMIT 50 — từ 3,5 giây xuống 0,9 ms. Index composite không giúp vì điều kiện là OR. Dùng UNION (distinct) để khử trùng nếu cần."

> Senior tip: **BitmapOr không thể đẩy LIMIT vào mỗi nhánh** — nó phải thu thập TID của tất cả dòng khớp mới đọc heap. Với OR trên bảng lớn, UNION ALL + LIMIT trong mỗi nhánh là pattern chuẩn: mỗi nhánh dùng index riêng, trả về N dòng, rồi mới trộn. Nhớ khử trùng nếu một dòng khớp cả hai nhánh. Và composite index không cứu được OR — chỉ AND.

### Phòng ngừa và monitoring
- Quy tắc review: tìm kiếm "A HOẶC B" trên bảng lớn phải viết UNION ALL với LIMIT mỗi nhánh, không để Seq Scan/BitmapOr toàn cục xử lý hàng triệu dòng.
- Bật {{auto_explain}} ({{log_min_duration = 500}}, {{log_analyze = on}}); soi câu OR có Buffers lớn so với rows trả về.
- Cảnh báo khi query OR có {{mean_exec_time}} > 1 giây trên bảng lớn.
- Test hiệu năng với giá trị tham số hiếm và phổ biến — planner có thể chọn plan khác tùy tham số.`,
  rubric: [
    'Chỉ đúng nguyên nhân: planner ước lượng 2,5 triệu dòng khớp OR (khoảng 8% bảng) → chọn Seq Scan thay BitmapOr; dòng Filter OR và Seq Scan trong EXPLAIN là bằng chứng.',
    'Dẫn chứng đúng: artifact 1 Seq Scan rows=2499988, Buffers 742180, Execution Time 3483 ms; artifact 2 UNION ALL mỗi nhánh Index Scan + Limit 50, Execution Time 0.918 ms, nhanh ~3.800 lần.',
    'Giải thích đúng BitmapOr: gom TID từ nhiều index, không thể đẩy LIMIT vào mỗi nhánh, chỉ tốt khi tổng số dòng khớp nhỏ.',
    'Đề xuất sửa đúng: UNION ALL với LIMIT 50 trong mỗi nhánh (ngoặc đơn riêng), UNION/DISTINCT ON để khử trùng, composite index không giúp OR.',
    'Có monitoring/phòng ngừa: auto_explain, pg_stat_statements, quy tắc review UNION ALL cho tìm kiếm OR.',
  ],
  tags: ['postgresql','index','or-condition','bitmap-or','union-all','limit','seq-scan','explain'],
},
{
  id: 'lab-sql-076',
  category: 'sql',
  title: 'Index composite (branch_id, booking_date) bị bỏ vì ép kiểu ngầm date sang timestamp: Filter (booking_date)::timestamp = $1',
  level: 'senior',
  scenario: `**Bối cảnh.** Hệ thống đặt lịch khám **MediBook** chạy service {{appointment-api}} (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 15.6 trên RDS, 8 vCPU / 64 GB RAM). Bảng {{appointment}} lưu lịch hẹn của 1.400 phòng khám: **22.418.904 dòng** (~5,6 GB heap + 1,9 GB index). Cột {{branch_id}} kiểu {{integer}}, cột {{booking_date}} kiểu {{date}} (chỉ ngày, không giờ). Index {{idx_appt_branch_date}} btree trên {{'(branch_id, booking_date)'}} được tạo từ 6 tháng trước để phục vụ màn hình "Lịch hẹn theo ngày của phòng khám".

Màn hình đó gọi {{GET /api/v1/appointments?branchId=7&date=2026-03-14}}. Trong code Java, tham số ngày được khai báo là {{LocalDateTime}} (không phải {{LocalDate}}), nên Hibernate/pgjdbc bind tham số dưới kiểu {{timestamp}} (có cả phần giờ 00:00:00).

**Triệu chứng (14/03/2026, 09:40).** p95 của endpoint nhảy từ 55 ms lên **3,1 giây**, CPU RDS từ 20% lên 87%. DBA chạy EXPLAIN ANALYZE và thấy **Seq Scan toàn bảng 22,4 triệu dòng** dù index composite {{idx_appt_branch_date}} đã tồn tại. Điểm khó hiểu: câu SQL nhìn rất "sạch", không hề viết cast, không viết hàm — chỉ là {{WHERE branch_id = ? AND booking_date = ?}}. Một dev đề xuất "tạo thêm index trên booking_date" — không ăn.

**Việc bạn có.** Ba artifact: EXPLAIN ANALYZE câu thật, schema + danh sách index + {{pg_stat_statements}}, và log Hibernate. Hãy chỉ ra vì sao index composite bị bỏ, vì sao "không viết cast" mà vẫn bị ép kiểu, và sửa thế nào.`,
  artifacts: [
    {
      name: 'explain-appointment.txt',
      lang: 'text',
      content: `-- 2026-03-14 09:41:12 +07, psql tren RDS medibook-primary (PostgreSQL 15.6)
medibook=# EXPLAIN (ANALYZE, BUFFERS)
SELECT id, branch_id, booking_date, patient_name, status
FROM appointment
WHERE branch_id = 7 AND booking_date = '2026-03-14 00:00:00'::timestamp;
                                                              QUERY PLAN
---------------------------------------------------------------------------------------------------------------------------------------
 Seq Scan on appointment  (cost=0.00..482113.56 rows=1 width=64) (actual time=0.021..3118.442 rows=802 loops=1)
   Filter: ((branch_id = 7) AND (booking_date)::timestamp without time zone = '2026-03-14 00:00:00'::timestamp without time zone))
   Rows Removed by Filter: 22418102
   Buffers: shared hit=712450 read=3120
 Planning Time: 0.312 ms
 Execution Time: 3121.447 ms
(6 rows)

Time: 3121.702 ms

-- So sánh: cùng câu, bind tham số ngày dưới kiểu date (LocalDate):
medibook=# EXPLAIN (ANALYZE, BUFFERS)
SELECT id, branch_id, booking_date, patient_name, status
FROM appointment
WHERE branch_id = 7 AND booking_date = '2026-03-14'::date;
                                                              QUERY PLAN
---------------------------------------------------------------------------------------------------------------------------------------
 Index Scan using idx_appt_branch_date on appointment  (cost=0.57..8.62 rows=802 width=64) (actual time=0.031..0.598 rows=802 loops=1)
   Index Cond: ((branch_id = 7) AND (booking_date = '2026-03-14'::date))
   Buffers: shared hit=214 read=3
 Planning Time: 0.284 ms
 Execution Time: 0.612 ms
(6 rows)

Time: 0.871 ms`,
    },
    {
      name: 'schema-and-index.txt',
      lang: 'text',
      content: `-- 2026-03-14 09:42:03 +07
medibook=# \\d appointment
                                        Table "public.appointment"
    Column     |           Type           | Collation | Nullable |      Default
---------------+--------------------------+-----------+----------+-------------------
 id            | bigint                   |           | not null | nextval('...')
 branch_id     | integer                  |           | not null |
 booking_date  | date                     |           | not null |
 patient_name  | character varying(128)   |           | not null |
 status        | character varying(16)    |           | not null |
 created_at    | timestamp with time zone |           | not null | now()
Indexes:
    "idx_appt_branch_date" btree (branch_id, booking_date)
    "appointment_pkey" PRIMARY KEY, btree (id)

medibook=# SELECT reltuples::bigint AS est_rows,
                 pg_size_pretty(pg_relation_size('appointment')) AS heap,
                 pg_size_pretty(pg_total_index_size('appointment')) AS idx
FROM pg_class WHERE relname = 'appointment';
  est_rows  |  heap   |  idx
------------+---------+--------
  22418904   | 5602 MB | 1887 MB

-- Thống kê 5 phút quanh sự cố (pg_stat_statements):
medibook=# SELECT calls, round(total_exec_time::numeric,1) AS total_ms,
                 round(mean_exec_time::numeric,1) AS mean_ms, rows
FROM pg_stat_statements
WHERE query LIKE '%booking_date%'
ORDER BY total_exec_time DESC LIMIT 2;
  calls | total_ms  | mean_ms | rows
--------+-----------+---------+------
    486 | 1516224.0 |  3119.8 | 389736
    902 |   41022.0 |    45.5 | 902
-- 486 request * 3,1 giay = 1.516 giay CPU trong 300 giay -> ~5 vCPU chay lien tuc.`,
    },
    {
      name: 'app-appointment-slow.log',
      lang: 'text',
      content: `2026-03-14 09:41:12.118 DEBUG [http-nio-8080-exec-14] o.h.SQL :
    select a1_0.id,a1_0.branch_id,a1_0.booking_date,a1_0.patient_name,a1_0.status
    from appointment a1_0
    where a1_0.branch_id=? and a1_0.booking_date=?
2026-03-14 09:41:12.121 TRACE [http-nio-8080-exec-14] o.h.type.descriptor.sql.BasicBinder :
    binding parameter [1] as [INTEGER] - [7]
    binding parameter [2] as [TIMESTAMP] - [2026-03-14 00:00:00.0]
2026-03-14 09:41:15.239 INFO  [http-nio-8080-exec-14] c.m.a.AppointmentController :
    GET /api/v1/appointments?branchId=7&date=2026-03-14 -> 200 in 3121 ms (802 rows)
-- Ghi chu: entity Appointment khai bao
--   private LocalDateTime bookingDate;   // SAI: cột là date, nên bind TIMESTAMP
--   (đúng ra phải là LocalDate bookingDate)
-- pattern: moi request mat ~3,1 giay, khong co request nao duoi 1 giay`,
    },
  ],
  questions: [
    'Vì sao index composite idx_appt_branch_date (branch_id, booking_date) không được dùng dù câu SQL không hề viết cast hay hàm? Chỉ ra chính xác dòng nào trong EXPLAIN chứng minh cột booking_date đã bị ép kiểu.',
    'Vì sao "không viết cast" mà PostgreSQL vẫn ép kiểu ngầm? Giải thích cơ chế ép kiểu ngầm (implicit cast) date sang timestamp và vì sao nó phá index.',
    'Bạn sửa thế nào (ngắn hạn và dài hạn) để câu query dùng lại index? Vì sao chỉ thêm index trên booking_date không giải quyết được, và vì sao branch_id đứng đầu không "cứu" được plan?',
  ],
  hints: [
    'Đọc dòng "Filter: ((branch_id = 7) AND (booking_date)::timestamp without time zone = ...))": vế trái của booking_date là biểu thức (booking_date)::timestamp, không phải cột trần, nên index (branch_id, booking_date) không dùng được phần booking_date.',
    'Câu SQL chỉ hiển thị WHERE booking_date = ? nhưng log Hibernate (artifact 3) cho thấy tham số bind kiểu TIMESTAMP. Khi so sánh date với timestamp, PostgreSQL tự động ép date thành timestamp (implicit cast) — dev không viết nhưng DB vẫn làm.',
    'Sửa: khai báo entity là LocalDate (không phải LocalDateTime), hoặc bind tham số dạng date, hoặc ép kiểu ở vế tham số booking_date = :d::date. Chỉ thêm index trên booking_date vô ích vì cột vẫn bị cast; branch_id đứng đầu không cứu được vì nhánh 7 có quá nhiều dòng nên dùng mỗi prefix branch_id không đủ chọn lọc.',
  ],
  answer: `**Tóm tắt:** Câu query so sánh cột {{booking_date}} kiểu {{date}} với một tham số bind kiểu {{timestamp}} (do Java khai báo {{LocalDateTime}} thay vì {{LocalDate}}). PostgreSQL **tự động ép kiểu ngầm** cột {{booking_date}} thành {{timestamp}} để so sánh — dòng {{Filter: ... (booking_date)::timestamp without time zone = ...}} trong EXPLAIN là bằng chứng. Khi cột bị bọc ép kiểu, index composite {{idx_appt_branch_date}} không dùng được phần {{booking_date}} → planner chọn **Seq Scan 22,4 triệu dòng** (3,1 giây). Sửa: bind tham số đúng kiểu {{date}} (khai báo {{LocalDate}}), hoặc ép kiểu ở **vế tham số** {{booking_date = :d::date}}; câu còn 0,6 ms (nhanh ~5.000 lần).

### Kiến thức nền: ép kiểu ngầm (implicit cast) là gì
**Ép kiểu ngầm** là việc PostgreSQL **tự động** chuyển một giá trị sang kiểu khác để thực hiện phép so sánh, mà lập trình viên **không viết** trong câu SQL. Nó khác **ép kiểu tường minh** ({{::type}} hay {{CAST(...)}}) do dev chủ động viết.

Ví dụ đời thường: bạn hỏi "cân nặng 70 có bằng 70 kg không?". Nếu một bên ghi "70" (không đơn vị) còn bên kia "70 kg", người ta tự hiểu "70" là "70 kg" để so — đó là ép kiểu ngầm. Máy tính cũng vậy: {{date}} và {{timestamp}} là hai kiểu khác nhau, PostgreSQL có sẵn "quy tắc" tự chuyển {{date}} → {{timestamp}} (vì {{timestamp}} chứa nhiều thông tin hơn, thêm phần giờ 00:00:00).

Điểm mấu chốt: **index btree được xây trên giá trị gốc của cột** (ở đây là {{date}}). Khi câu WHERE biến vế trái thành biểu thức {{(booking_date)::timestamp}}, planner không còn "cột trần" để so với index nữa → index vô dụng, phải quét tuần tự.

### Nguyên nhân gốc, từng bước
1. Cột {{booking_date}} kiểu {{date}}, có index composite {{idx_appt_branch_date}} trên {{(branch_id, booking_date)}}.
2. Entity Java khai báo {{private LocalDateTime bookingDate}} (sai — lẽ ra {{LocalDate}}). {{LocalDateTime}} có cả ngày và giờ.
3. Hibernate/pgjdbc bind tham số này dưới kiểu {{timestamp}} (artifact 3: {{binding parameter [2] as [TIMESTAMP]}}).
4. Câu SQL: {{WHERE branch_id = 7 AND booking_date = :d}}. Vế phải là {{timestamp}}, vế trái là {{date}}.
5. PostgreSQL không có toán tử {{date = timestamp}} trực tiếp, nên áp dụng **ép kiểu ngầm**: chuyển {{booking_date}} (date) → {{timestamp}}. Điều kiện thực thi thành {{(booking_date)::timestamp = '2026-03-14 00:00:00'}}.
6. Biểu thức {{(booking_date)::timestamp}} không còn là cột trần → phần {{booking_date}} của index composite không dùng được. Planner chỉ còn cách dùng prefix {{branch_id = 7}}, nhưng phòng khám 7 là phòng lớn (nhiều lịch hẹn), nên {{branch_id}} một mình không đủ chọn lọc → Seq Scan rẻ hơn.
7. Seq Scan đọc hết 22.418.904 dòng, giữ 802 dòng khớp, loại 22.418.102: {{Rows Removed by Filter: 22418102}}, {{Buffers: shared hit=712450 read=3120}}, {{Execution Time: 3121.447 ms}}.

### Dẫn chứng
- Artifact 1, câu Seq Scan: **"Seq Scan on appointment"**, **"Filter: ((branch_id = 7) AND (booking_date)::timestamp without time zone = '2026-03-14 00:00:00'::timestamp without time zone))"**, **"Rows Removed by Filter: 22418102"**, **"Execution Time: 3121.447 ms"**. Dòng {{Filter}} cho thấy {{booking_date}} bị bọc {{(booking_date)::timestamp}} — không phải cột trần.
- Artifact 1, câu Index Scan: **"Index Scan using idx_appt_branch_date"**, **"Index Cond: ((branch_id = 7) AND (booking_date = '2026-03-14'::date))"**, **"Buffers: shared hit=214 read=3"**, **"Execution Time: 0.612 ms"**. Cùng index, chỉ khác kiểu tham số — chênh 3121/0,6 ≈ **5.100 lần**.
- Artifact 2: index {{idx_appt_branch_date}} btree trên {{(branch_id, booking_date)}} đã tồn tại; bảng 22.418.904 dòng.
- Artifact 3: log binding {{parameter [2] as [TIMESTAMP]}} và ghi chú entity dùng {{LocalDateTime}} — nguồn gốc của ép kiểu ngầm.

### Cách sửa ngắn hạn (hôm nay)
- **Sửa kiểu tham số (khuyên dùng):** khai báo entity {{private LocalDate bookingDate}} (đúng với cột {{date}}). Hibernate bind kiểu {{date}}, không còn ép kiểu ngầm → index dùng lại ngay.
- Nếu không sửa được entity: ép kiểu ở **vế tham số**: {{WHERE branch_id = :b AND booking_date = :d::date}} (hoặc {{CAST(:d AS date)}}). Cast đặt ở vế tham số chỉ cast một giá trị, không phá index.
- Đặt {{statement_timeout}} cho role API (ví dụ 10 giây) để câu nặng không chạy tiếp khi client đã bỏ; thêm cache ngắn cho màn hình lịch hẹn.

### Cách sửa dài hạn
- **Chuẩn hoá kiểu ngày ở tầng API:** dùng {{LocalDate}} cho mọi cột {{date}}, {{LocalDateTime}}/{{OffsetDateTime}} cho cột {{timestamp}}/{{timestamptz}}. Thêm quy tắc review: kiểu Java phải khớp kiểu cột.
- **Kiểm tra tự động:** bật {{logging.level.org.hibernate.type=TRACE}} ở staging để thấy kiểu bind; thêm bài test khẳng định câu query sinh ra có {{Index Cond}} (không phải {{Filter}}) trên bảng lớn.
- **Không thêm index thừa:** index trên {{booking_date}} đơn lẻ không giúp vì cột vẫn bị cast; composite {{idx_appt_branch_date}} đã đúng, chỉ cần tham số đúng kiểu.
- **Monitoring:** {{pg_stat_statements}} theo {{mean_exec_time}}; {{auto_explain}} ({{log_min_duration=500}}) để bắt plan Seq Scan trên bảng lớn.

### Ví dụ đời thực
Một phòng khám lớn (branch 7) có 1,9 triệu lịch hẹn. Sau khi đổi entity sang {{LocalDate}}, p95 của màn hình "Lịch hẹn theo ngày" giảm từ 3,1 giây xuống 0,6 ms; CPU RDS của giờ cao điểm 09:00–11:00 giảm từ 87% xuống 23%. Đo bằng {{pg_stat_statements}}: {{mean_exec_time}} của digest {{booking_date}} từ 3.119 ms còn 0,6 ms; số Seq Scan trên {{appointment}} (theo dõi qua {{auto_explain}}) về 0.

### Trả lời mẫu khi phỏng vấn
"Câu query WHERE branch_id = ? AND booking_date = ? nhìn không có cast, nhưng entity khai báo LocalDateTime nên tham số bind kiểu timestamp. PostgreSQL ép kiểu ngầm cột date thành timestamp, EXPLAIN hiện Filter (booking_date)::timestamp = ...; index composite (branch_id, booking_date) không dùng được phần booking_date nên Seq Scan 22,4 triệu dòng, 3,1 giây. Tôi sửa bằng cách khai báo LocalDate cho đúng cột date, hoặc ép kiểu ở vế tham số booking_date = :d::date; câu còn 0,6 ms. Thêm index trên booking_date vô ích vì cột vẫn bị cast. Dài hạn tôi chuẩn hoá kiểu ngày ở API và bật auto_explain để bắt Seq Scan sớm."

> Senior tip: "Không viết cast" không có nghĩa là "không có cast". Ép kiểu ngầm (date↔timestamp, varchar↔bigint, enum↔text) là bẫy silent: câu SQL sạch mà plan vẫn xấu. Khi EXPLAIN vẫn Seq Scan dù đã có index, hãy đọc kỹ dòng {{Filter}}: nếu vế trái là {{cột::kiểu}} hoặc {{hàm(cột)}}, đó là ép kiểu/hàm ngầm. Quy tắc: **kiểu Java phải khớp kiểu cột**, và khi buộc phải cast thì cast ở **vế tham số**, không bao giờ ở vế cột.`,
  rubric: [
    'Chỉ đúng nguyên nhân: tham số bind kiểu timestamp (do LocalDate/LocalDateTime) khiến PostgreSQL ép kiểu ngầm cột date thành timestamp, dòng Filter (booking_date)::timestamp = ... là bằng chứng, index composite (branch_id, booking_date) mất phần booking_date → Seq Scan',
    'Dẫn chứng đúng: Seq Scan + Filter (booking_date)::timestamp + Rows Removed 22.418.102 + Execution 3121 ms, so sánh Index Scan 0,6 ms khi bind kiểu date',
    'Giải thích đúng cơ chế ép kiểu ngầm (implicit cast) date→timestamp, vì sao dev không viết cast mà DB vẫn làm, và vì sao cột bị bọc biểu thức thì btree trên cột gốc vô dụng',
    'Đề xuất sửa đúng: khai báo LocalDate (đúng kiểu cột) hoặc ép kiểu ở vế tham số booking_date = :d::date; giải thích vì sao thêm index trên booking_date vô ích và vì sao prefix branch_id không cứu được plan',
    'Có phòng ngừa/monitoring: chuẩn hoá kiểu ngày ở API, log TRACE kiểu bind ở staging, auto_explain bắt Seq Scan, pg_stat_statements theo mean_exec_time, quy tắc review kiểu Java khớp cột',
  ],
  tags: ['postgresql','index','implicit-cast','composite-index','date-timestamp','sargable','explain'],
},
{
  id: 'lab-sql-077',
  category: 'sql',
  title: 'Deadlock khi job điều chỉnh số dư theo lô lặp HashMap: hai request cùng ví nhưng thứ tự khoá khác nhau',
  level: 'senior',
  scenario: `**Bối cảnh.** Ví điện tử **PayV** chạy service {{ledger-adjustment}} (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 16.2 trên RDS, HikariCP 30 connection). Bảng {{wallet_balance}} lưu số dư từng ví (một dòng mỗi ví, primary key {{wallet_id}} uuid). Mỗi ngày có chương trình "điều chỉnh số dư theo lô" (ví dụ hoàn khuyến mãi, bù phí): client gửi một map {{walletId -> delta}} và service áp dụng từng dòng trong **một transaction**.

**Triệu chứng (05/04/2026, 14:22).** Khoảng **0,6%** request điều chỉnh theo lô trả lỗi {{CannotAcquireLockException: deadlock detected}} (HTTP 500). Tỉ lệ thấp nên ban đầu không ai coi là sự cố, nhưng mỗi lần là một lệnh bù tiền thật bị rollback. Deadlock tập trung vào các lô có **tài khoản chồng nhau** (cùng chứa ví W1 và W2) nhưng thứ tự áp dụng khác nhau. HikariCP pool không cạn (waiting = 0), CPU RDS 9% — đây là tranh chấp khoá, không phải quá tải.

**Điều đã thử, không ăn.** Tăng pool Hikari (vô ích, không phải cạn pool), tăng {{deadlock_timeout}} lên 5 giây (chỉ làm request chờ lâu hơn rồi vẫn deadlock). Một bạn đề xuất "cho chạy tuần tự từng lô" — làm giảm throughput 10 lần.

**Việc bạn có.** Ba artifact: log deadlock PostgreSQL, snapshot {{pg_locks}} + {{pg_blocking_pids}}, và log ứng dụng kèm đoạn code. Hãy dựng wait-for cycle, chỉ ra vì sao thứ tự khoá khác nhau (dấu vết từ code), và đề xuất cách sửa.`,
  artifacts: [
    {
      name: 'postgresql-deadlock.log',
      lang: 'text',
      content: `# log server PostgreSQL 16.2 (RDS payv-primary), log_line_prefix = '%m [%p] ', timezone = Asia/Ho_Chi_Minh
# log_lock_waits = on, deadlock_timeout = 1s
# xid: TX1 (pid 18422, batch B-77120) = 918244731, TX2 (pid 18423, batch B-77121) = 918244735
2026-04-05 14:22:10.402 +07 [18422] LOG:  duration: 0.041 ms  execute S_1: BEGIN
2026-04-05 14:22:10.405 +07 [18423] LOG:  duration: 0.038 ms  execute S_1: BEGIN
2026-04-05 14:22:10.470 +07 [18422] LOG:  duration: 0.912 ms  execute <unnamed>: UPDATE wallet_balance SET balance = balance + $1, updated_at = now() WHERE wallet_id = $2
2026-04-05 14:22:10.470 +07 [18422] DETAIL:  parameters: $1 = '50000.00', $2 = '9f3c1a44-6b2e-4f0a-9d21-7c5b8e2f1041'
2026-04-05 14:22:10.481 +07 [18423] LOG:  duration: 0.877 ms  execute <unnamed>: UPDATE wallet_balance SET balance = balance + $1, updated_at = now() WHERE wallet_id = $2
2026-04-05 14:22:10.481 +07 [18423] DETAIL:  parameters: $1 = '30000.00', $2 = 'b7f3c9e2-5d41-4a08-9c6b-1e2f3a4b5c6d'
2026-04-05 14:22:11.489 +07 [18422] LOG:  process 18422 detected deadlock while waiting for ShareLock on transaction 918244735 after 1000.884 ms
2026-04-05 14:22:11.489 +07 [18422] DETAIL:  Process holding the lock: 18423. Wait queue: .
2026-04-05 14:22:11.489 +07 [18422] CONTEXT:  while updating tuple (0,15) in relation "wallet_balance"
2026-04-05 14:22:11.489 +07 [18422] STATEMENT:  UPDATE wallet_balance SET balance = balance + $1, updated_at = now() WHERE wallet_id = $2
2026-04-05 14:22:11.489 +07 [18422] ERROR:  deadlock detected
2026-04-05 14:22:11.489 +07 [18422] DETAIL:  Process 18422 waits for ShareLock on transaction 918244735; blocked by process 18423.
        Process 18423 waits for ShareLock on transaction 918244731; blocked by process 18422.
        Process 18422: UPDATE wallet_balance SET balance = balance + $1, updated_at = now() WHERE wallet_id = $2
        Process 18423: UPDATE wallet_balance SET balance = balance + $1, updated_at = now() WHERE wallet_id = $2
2026-04-05 14:22:11.489 +07 [18422] HINT:  See server log for query details.
2026-04-05 14:22:11.490 +07 [18422] LOG:  duration: 0.044 ms  execute S_2: ROLLBACK
2026-04-05 14:22:11.491 +07 [18423] LOG:  duration: 997.214 ms  execute <unnamed>: UPDATE wallet_balance SET balance = balance + $1, updated_at = now() WHERE wallet_id = $2
2026-04-05 14:22:11.491 +07 [18423] DETAIL:  parameters: $1 = '20000.00', $2 = '9f3c1a44-6b2e-4f0a-9d21-7c5b8e2f1041'
2026-04-05 14:22:11.494 +07 [18423] LOG:  duration: 1.902 ms  execute S_3: COMMIT`,
    },
    {
      name: 'pg-locks-snapshot.txt',
      lang: 'text',
      content: `-- 2026-04-05 14:22:11.200 +07, chụp từ RDS payv-primary (289 ms truoc khi detector bao deadlock luc 14:22:11.489)
payv=# SELECT pid, state, wait_event_type, wait_event, now() - xact_start AS xact_age,
       left(query, 60) AS query
FROM pg_stat_activity WHERE pid IN (18422, 18423);
  pid  | state  | wait_event_type |  wait_event   |    xact_age     |                          query
-------+--------+-----------------+---------------+-----------------+---------------------------------------------------------
 18422 | active | Lock            | transactionid | 00:00:01.087    | UPDATE wallet_balance SET balance = balance + $1, updated
 18423 | active | Lock            | transactionid | 00:00:01.081    | UPDATE wallet_balance SET balance = balance + $1, updated

payv=# SELECT l.pid, l.locktype, l.relation::regclass AS relation, l.mode, l.granted,
       l.transactionid::text AS xid, l.page, l.tuple
FROM pg_locks l WHERE l.pid IN (18422, 18423)
ORDER BY l.pid, l.granted, l.locktype;
  pid  |   locktype    |      relation     |       mode       | granted |    xid    | page | tuple
-------+---------------+-------------------+------------------+---------+-----------+------+-------
 18422 | transactionid |                   | ShareLock        | f       | 918244735 |      |
 18422 | relation      | wallet_balance    | RowExclusiveLock | t       |           |      |
 18422 | transactionid |                   | ExclusiveLock    | t       | 918244731 |      |
 18422 | tuple         | wallet_balance    | ExclusiveLock    | t       |           |    0 |    15
 18422 | virtualxid    |                   | ExclusiveLock    | t       |           |      |
 18423 | transactionid |                   | ShareLock        | f       | 918244731 |      |
 18423 | relation      | wallet_balance    | RowExclusiveLock | t       |           |      |
 18423 | transactionid |                   | ExclusiveLock    | t       | 918244735 |      |
 18423 | tuple         | wallet_balance    | ExclusiveLock    | t       |           |    0 |    14
 18423 | virtualxid    |                   | ExclusiveLock    | t       |           |      |

-- Tuple 0/14 la dong vi W1 (9f3c1a44) — TX1 da UPDATE, TX2 dang cho.
-- Tuple 0/15 la dong vi W2 (b7f3c9e2) — TX2 da UPDATE, TX1 dang cho.
-- Row lock that nam trong header tuple (xmax), KHONG hien trong pg_locks;
--   chi thay tuple lock (ExclusiveLock, granted = t) la vi tri xep hang cho dong dang cho.

payv=# SELECT pg_blocking_pids(18422) AS blocks_18422, pg_blocking_pids(18423) AS blocks_18423;
 blocks_18422 | blocks_18423
--------------+--------------
 {18423}      | {18422}
-- Vong cho 2 dinh: moi ben cho transaction cua ben kia.`,
    },
    {
      name: 'app-adjustment-error.log',
      lang: 'text',
      content: `2026-04-05 14:22:10.402 INFO  [http-nio-8080-exec-14] c.v.l.adjustment.AdjustmentService : applyBatch start batchId=B-77120 entries=2 wallets=[9f3c1a44,b7f3c9e2]
2026-04-05 14:22:10.405 INFO  [http-nio-8080-exec-25] c.v.l.adjustment.AdjustmentService : applyBatch start batchId=B-77121 entries=2 wallets=[b7f3c9e2,9f3c1a44]
2026-04-05 14:22:11.492 ERROR [http-nio-8080-exec-14] c.v.l.adjustment.AdjustmentService : applyBatch failed batchId=B-77120
org.springframework.dao.CannotAcquireLockException: could not execute statement [ERROR: deadlock detected
  Detail: Process 18422 waits for ShareLock on transaction 918244735; blocked by process 18423.
Process 18423 waits for ShareLock on transaction 918244731; blocked by process 18422.
  Where: while updating tuple (0,15) in relation "wallet_balance"] [UPDATE wallet_balance SET balance = balance + ?, updated_at = now() WHERE wallet_id = ?]; SQL [UPDATE wallet_balance SET balance = balance + ?, updated_at = now() WHERE wallet_id = ?]
	at org.springframework.orm.jpa.vendor.HibernateJpaDialect.convertHibernateAccessException(HibernateJpaDialect.java:271)
	...
	at com.vietpay.ledger.adjustment.AdjustmentService.applyBatch(AdjustmentService.java:97)
2026-04-05 14:22:11.493 WARN  [http-nio-8080-exec-14] c.v.l.adjustment.AdjustmentRetryPolicy : no retry for this failure (retry only on OptimisticLockingFailureException), batchId=B-77120
2026-04-05 14:22:11.498 INFO  [http-nio-8080-exec-25] c.v.l.adjustment.AdjustmentService : applyBatch ok batchId=B-77121 in 1093 ms
-- Doan code (rút gọn) trong AdjustmentService.applyBatch:
--   Map<UUID, BigDecimal> deltas = request.getDeltas();   // HashMap, KHONG thu tu
--   deltas.forEach((walletId, delta) ->                 // thu tu la hash order
--       repo.addBalance(walletId, delta));               // UPDATE tung dong
-- Ghi chu: hai batch chong nhau deu chua W1,W2 nhung HashMap lap ra thu tu khac nhau
--   (B-77120: W1 -> W2 ; B-77121: W2 -> W1) => deadlock.`,
    },
  ],
  questions: [
    'Dựng wait-for cycle giữa pid 18422 và 18423: mỗi bên đang giữ khoá dòng nào và chờ dòng nào? Dẫn chứng từ artifact (xid, tuple, wait_event).',
    'Vì sao hai lô điều chỉnh lại khoá các ví theo thứ tự ngược nhau? Giải thích vai trò của HashMap trong đoạn code và vì sao đây là lỗi tầng thiết kế chứ không phải lỗi của PostgreSQL.',
    'Bạn xử lý thế nào (ngắn hạn và dài hạn) để không còn deadlock, và vì sao chỉ tăng pool hay tăng deadlock_timeout không giải quyết được?',
  ],
  hints: [
    'Đọc wait_event = transactionid và ShareLock granted = f trên xid của bên kia: 18422 chờ 918244735 (của 18423), 18423 chờ 918244731 (của 18422) — vòng chờ 2 đỉnh.',
    'Hai batch cùng chứa ví W1 (9f3c1a44) và W2 (b7f3c9e2) nhưng code lặp HashMap deltas.forEach — thứ tự phần tử của HashMap là hash order, không cố định, nên B-77120 ra W1->W2 còn B-77121 ra W2->W1.',
    'Sửa: sắp thứ tự khoá cố định theo wallet_id tăng dần (dùng TreeMap hoặc sorted stream) trước khi UPDATE; thêm retry bắt 40P01 với backoff + jitter; giữ transaction ngắn; idempotency key để retry an toàn.',
  ],
  answer: `**Tóm tắt:** Job điều chỉnh số dư theo lô nhận một {{Map<walletId, delta>}} kiểu {{HashMap}} rồi {{forEach}} áp dụng từng dòng trong một transaction. Vì thứ tự phần tử của {{HashMap}} là **hash order** (không cố định, phụ thuộc giá trị khoá), hai lô cùng chứa ví W1 và W2 lại khoá theo **thứ tự ngược nhau**: lô B-77120 khoá W1 rồi W2, lô B-77121 khoá W2 rồi W1 → tạo **wait-for cycle**. PostgreSQL phát hiện sau {{deadlock_timeout}} (1 giây) và abort một bên (SQLSTATE 40P01). Sửa: **khoá theo thứ tự id cố định** ({{TreeMap}} hoặc {{sorted}} theo {{wallet_id}}) trước khi UPDATE, kèm retry có backoff + jitter và idempotency key.

### Kiến thức nền: deadlock và "thứ tự khoá"
**Deadlock** (khối chờ chết) xảy ra khi hai (hoặc nhiều) transaction mỗi bên đang giữ một tài nguyên (lock) và chờ tài nguyên mà bên kia đang giữ, tạo thành một **chu trình (cycle)** trong wait-for graph. PostgreSQL chạy deadlock detector mỗi {{deadlock_timeout}} (mặc định 1 giây); khi thấy cycle, nó chọn một transaction làm **victim** (nạn nhân), rollback và trả lỗi {{SQLSTATE 40P01}} ({{deadlock_detected}}).

**Row-level lock**: câu {{UPDATE ... WHERE wallet_id = X}} lấy exclusive lock trên dòng (tuple) đó, giữ đến hết transaction. Lock nằm trong header tuple ({{xmax}} = transaction id), không hiện trong {{pg_locks}}; phiên khác muốn UPDATE cùng dòng phải chờ {{ShareLock}} trên transaction id của phiên đang giữ — cái này hiện trong {{pg_locks}} với {{mode = ShareLock, granted = f}}.

Vì sao "thứ tự khoá" quan trọng: nếu mọi transaction luôn khoá các dòng theo **cùng một thứ tự** (ví dụ {{wallet_id}} tăng dần), thì không thể có cycle — người đến trước luôn chiếm phần tử nhỏ nhất còn lại. Nếu thứ tự khác nhau (A→B và B→A), cycle xuất hiện.

Ví dụ đời thường: hai người cùng lấy đồ trong một cặp ngăn tủ (W1, W2). Nếu ai cũng mở W1 trước rồi W2, không sao. Nhưng nếu người A mở W1 trước, người B mở W2 trước, rồi mỗi người với sang ngăn còn lại đang bị giữ — cả hai đứng chờ nhau.

### Nguyên nhân gốc, từng bước
1. Bảng {{wallet_balance}} có primary key {{wallet_id}}; mỗi ví một dòng.
2. Service {{applyBatch}} nhận {{Map<UUID, BigDecimal> deltas}} từ request. Đây là {{HashMap}} (artifact 3).
3. Code {{deltas.forEach((walletId, delta) -> repo.addBalance(...))}} — **lặp theo thứ tự phần tử của HashMap**, tức hash order, **không cố định**.
4. Lô B-77120 có ví {W1, W2}, HashMap cho thứ tự **W1 → W2**: UPDATE W1 lúc 14:22:10.470 (giữ lock W1, tuple 0/14), rồi chờ W2.
5. Lô B-77121 cũng có {W1, W2} nhưng HashMap cho thứ tự **W2 → W1**: UPDATE W2 lúc 14:22:10.481 (giữ lock W2, tuple 0/15), rồi chờ W1.
6. Wait-for cycle: TX1 (18422) giữ W1 chờ W2; TX2 (18423) giữ W2 chờ W1. Không bên nào nhả.
7. Sau 1 giây, detector chạy, chọn TX1 (pid 18422) làm victim, rollback; TX2 chạy tiếp UPDATE W1 rồi COMMIT.

### Dẫn chứng
- Artifact 1 (log server): **"ERROR: deadlock detected"** tại PID 18422, DETAIL **"Process 18422 waits for ShareLock on transaction 918244735; blocked by process 18423."** và **"Process 18423 waits for ShareLock on transaction 918244731; blocked by process 18422."** — hai cạnh của cycle. **"CONTEXT: while updating tuple (0,15) in relation wallet_balance"** chỉ dòng W2 đang tranh chấp. **"process 18422 detected deadlock ... after 1000.884 ms"** khớp {{deadlock_timeout = 1s}}. Sau đó TX2 UPDATE W1 ({{duration: 997.214 ms}}) rồi COMMIT.
- Artifact 2 (pg_locks lúc 14:22:11.200, trước detector): cả hai pid {{wait_event_type = Lock}}, {{wait_event = transactionid}}; 18422 có {{ShareLock granted = f}} trên xid **918244735**, 18423 có {{ShareLock granted = f}} trên xid **918244731**. Tuple lock {{granted = t}} (18422 trên 0/15, 18423 trên 0/14) là vị trí xếp hàng. {{pg_blocking_pids(18422) = 18423}} và {{pg_blocking_pids(18423) = 18422}} — vòng chờ 2 đỉnh.
- Artifact 3 (log ứng dụng): {{CannotAcquireLockException}} tại {{AdjustmentService.applyBatch(AdjustmentService.java:97)}}; {{no retry for this failure (retry only on OptimisticLockingFailureException)}} cho thấy deadlock **không được retry** nên lệnh bù tiền bị mất; đoạn code {{HashMap deltas}} + {{deltas.forEach}} là nguồn gốc thứ tự khoá khác nhau.

### Cách sửa ngắn hạn (hôm nay)
- **Sắp thứ tự khoá cố định** trước khi UPDATE: dùng {{new TreeMap<>(deltas)}} (UUID tự so sánh được) hoặc {{deltas.entrySet().stream().sorted(Map.Entry.comparingByKey())}}. Mọi lô luôn khoá theo {{wallet_id}} tăng dần → cycle không thể xảy ra.
- **Retry đúng cách:** bắt lỗi SQLState **40P01** (Spring dịch thành {{CannotAcquireLockException}}) và retry **toàn bộ transaction** (retry bọc **ngoài** {{@Transactional}}) với exponential backoff + full jitter (50 → 100 → 200 ms, tối đa 3–5 lần). **Luôn kèm idempotency key** ({{batchId}}) để retry không cộng tiền hai lần.
- **Rút ngắn transaction:** chỉ UPDATE số dư trong transaction; đọc request, tính toán, validate nằm ngoài.

### Cách sửa dài hạn
1. **Helper khoá tập trung:** viết {{LockHelper.applyInOrder(map)}} dùng {{TreeMap}}, cấm dev tự lặp map. Mọi chỗ cập nhật nhiều dòng phải qua helper.
2. **Khoá theo thứ tự id tại mức DB:** {{SELECT wallet_id FROM wallet_balance WHERE wallet_id IN (...) ORDER BY wallet_id FOR UPDATE}} rồi UPDATE theo thứ tự đó — LockRows nằm sau Sort nên các dòng bị khoá theo thứ tự đã sắp.
3. **Cập nhật atomic, không read-modify-write:** {{UPDATE ... SET balance = balance + :delta WHERE wallet_id = :w}} (một câu, không đọc trước) để rút ngắn thời gian giữ khoá.
4. **Idempotency + ledger append-only:** ghi mỗi điều chỉnh vào bảng {{wallet_ledger}} (append-only) với {{batchId}} là khoá duy nhất; {{wallet_balance}} là projection. Retry an toàn, dễ đối soát.
5. **Nếu không thể sắp thứ tự (logic phức tạp):** {{pg_advisory_xact_lock}} cho từng ví theo thứ tự id tăng dần ở đầu transaction.

### Vì sao các cách "chữa triệu chứng" không ăn
- **Tăng pool Hikari:** không phải cạn pool (waiting = 0); deadlock vẫn xảy ra vì cycle, không phải vì thiếu connection.
- **Tăng {{deadlock_timeout}} lên 5 giây:** chỉ làm request chờ lâu hơn 5 giây rồi vẫn bị abort; detector chạy thưa hơn không làm cycle biến mất.
- **Chạy tuần tự từng lô:** giảm throughput ~10 lần; deadlock là lỗi **tự hồi phục được** bằng thứ tự khoá + retry, không cần đánh đổi throughput.

### Ví dụ đời thực
Sau khi đổi sang {{TreeMap}} và thêm retry 40P01 + idempotency key {{batchId}}: tỉ lệ deadlock giảm từ 0,6% xuống ~0,01% (vài lần/tuần trên hơn 1 triệu lệnh, tự retry thành công); p99 của {{applyBatch}} từ 1,1 giây (khi gặp deadlock) xuống 180 ms; không còn lệnh bù tiền bị kẹt. Đo bằng {{pg_stat_database.deadlocks}} (alert khi tăng) và log {{log_lock_waits}}.

### Trả lời mẫu khi phỏng vấn
"Job điều chỉnh số dư lặp một HashMap deltas.forEach nên thứ tự khoá ví là hash order, không cố định. Hai lô cùng chứa W1 và W2 nhưng một lô khoá W1→W2, lô kia W2→W1, tạo wait-for cycle; PostgreSQL abort một bên với 40P01. Tôi sửa bằng cách khoá theo thứ tự wallet_id tăng dần (TreeMap hoặc sorted stream) trước khi UPDATE, thêm retry bắt 40P01 với backoff + jitter và idempotency key batchId, giữ transaction ngắn. Tăng pool hay tăng deadlock_timeout không giải quyết vì đây là cycle chứ không phải cạn pool. Dài hạn tôi gom logic vào helper LockHelper.applyInOrder và ghi ledger append-only để retry an toàn."

> Senior tip: Deadlock không phải bug của PostgreSQL — nó là **cơ chế bảo vệ dữ liệu**. Mục tiêu không phải làm deadlock biến mất (bất khả thi trong hệ phân tán) mà làm nó **rẻ và tự hồi phục**: thứ tự khoá cố định để không có cycle, retry có backoff + jitter để lần sau thắng, idempotency key để retry không mất tiền. Và nhớ: **thứ tự khoá là hợp đồng của cả hệ thống** — một chỗ lặp HashMap thay vì sort đủ tạo deadlock hiếm, khó tái hiện.`,
  rubric: [
    'Dựng đúng wait-for cycle: TX1 (18422, xid 918244731) giữ W1 (tuple 0/14) chờ W2, TX2 (18423, xid 918244735) giữ W2 (tuple 0/15) chờ W1; dẫn wait_event = transactionid, ShareLock granted = f trên xid bên kia, pg_blocking_pids chéo nhau; 18422 là victim',
    'Chỉ đúng nguyên nhân gốc ở tầng thiết kế: code lặp HashMap deltas.forEach nên thứ tự khoá là hash order, hai lô cùng ví nhưng thứ tự ngược nhau; không phải lỗi PostgreSQL',
    'Đề xuất sửa đúng: khoá theo thứ tự wallet_id cố định (TreeMap/sorted stream, hoặc SELECT ... ORDER BY wallet_id FOR UPDATE), retry toàn transaction bắt 40P01 với backoff + jitter, idempotency key batchId, giữ transaction ngắn',
    'Có phương án dài hạn: helper LockHelper.applyInOrder tập trung, cập nhật atomic không read-modify-write, ledger append-only + idempotency, advisory lock khi không sắp được thứ tự',
    'Phản biện đúng tăng pool (không cạn pool) và tăng deadlock_timeout (chỉ chờ lâu hơn); có monitoring pg_stat_database.deadlocks, log_lock_waits, idempotency',
  ],
  tags: ['postgresql','deadlock','lock','hashmap','lock-ordering','retry','idempotency'],
},
{
  id: 'lab-sql-078',
  category: 'sql',
  title: 'Tắt autovacuum cho bảng nóng để giảm tải: statistics đóng băng 2 tháng, planner ước 120 dòng, thực tế 1,8M',
  level: 'senior',
  scenario: `**Bối cảnh.** Cổng thanh toán **PayGate** (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 15.6 trên RDS, 16 vCPU / 128 GB RAM) lưu giao dịch vào bảng {{payment}}: **45.180.000 dòng** (~11 GB heap + 4,2 GB index). Mỗi tháng có khoảng 1,8 triệu giao dịch chuyển sang trạng thái {{PENDING_SETTLE}} (chờ đối soát cuối ngày). Bảng {{merchant}} chỉ 8.400 dòng.

**Quyết định 2 tháng trước.** Tháng 07/2026, để "giảm tải IO cho RDS vào giờ cao điểm", một DBA đã chạy:
~~~sql
ALTER TABLE payment SET (autovacuum_enabled = false);
~~~
rồi quên bật lại. Từ đó autovacuum **không còn chạy** trên bảng {{payment}} — cả vacuum lẫn analyze.

**Triệu chứng (28/09/2026, 10:00).** Báo cáo "Giao dịch chờ đối soát" gọi:
~~~sql
SELECT p.id, p.amount, p.status, m.name, m.plan
FROM payment p
JOIN merchant m ON m.id = p.merchant_id
WHERE p.status = 'PENDING_SETTLE'
  AND p.created_at >= '2026-09-01' AND p.created_at < '2026-10-01';
~~~
p95 nhảy từ 90 ms lên **12,4 giây**, CPU RDS 88%. EXPLAIN ANALYZE cho thấy planner chọn **Nested Loop** với ước lượng **120 rows**, thực tế **1.824.567 dòng**. Cùng câu đó chạy lại sau khi DBA ANALYZE thủ công: **0,6 giây**.

**Việc bạn có.** Ba artifact: EXPLAIN ANALYZE câu chậm, thống kê bảng kèm reloptions, và log ứng dụng có ticket thay đổi. Hãy tìm vì sao statistics đóng băng, vì sao planner ước lượng sai, và sửa thế nào.`,
  artifacts: [
    {
      name: 'explain-payment-slow.txt',
      lang: 'text',
      content: `-- 2026-09-28 10:02:11 +07, RDS paygate-primary (PostgreSQL 15.6)
-- Query: bao cao "giao dich cho doi soat" thang 09/2026
paygate=# EXPLAIN (ANALYZE, BUFFERS)
SELECT p.id, p.amount, p.status, m.name, m.plan
FROM payment p
JOIN merchant m ON m.id = p.merchant_id
WHERE p.status = 'PENDING_SETTLE'
  AND p.created_at >= '2026-09-01' AND p.created_at < '2026-10-01';
                                                           QUERY PLAN
------------------------------------------------------------------------------------------------------------------------------
 Nested Loop  (cost=0.57..1180.44 rows=120 width=72) (actual time=0.043..12408.771 rows=1824567 loops=1)
   Buffers: shared hit=5210441 read=18220
   ->  Index Scan using idx_payment_status_created on payment p  (cost=0.57..1180.44 rows=120 width=52) (actual time=0.031..3120.442 rows=1824567 loops=1)
         Index Cond: ((status)::text = 'PENDING_SETTLE'::text AND created_at >= '2026-09-01' AND created_at < '2026-10-01')
         Buffers: shared hit=2010441 read=18220
   ->  Index Scan using merchant_pkey on merchant m  (cost=0.00..0.50 rows=1 width=20) (actual time=0.003..0.004 rows=1 loops=1824567)
         Index Cond: (id = p.merchant_id)
         Buffers: shared hit=3200000
 Planning Time: 1.884 ms
 Execution Time: 12409.512 ms
(10 rows)
-- rows uoc luong = 120, thuc te = 1824567 (lech khoang 15.000 lan).
-- Nested Loop lap 1.824.567 lan Index Scan merchant => 12,4 giay.`,
    },
    {
      name: 'pg-stat-user-tables.txt',
      lang: 'text',
      content: `-- 2026-09-28 10:03:40 +07
paygate=# SELECT relname, n_live_tup, n_dead_tup, last_vacuum, last_autovacuum, last_analyze, last_autoanalyze
FROM pg_stat_user_tables WHERE relname IN ('payment','merchant');
   relname  | n_live_tup | n_dead_tup |     last_vacuum      |   last_autovacuum    |     last_analyze     |  last_autoanalyze
------------+------------+------------+----------------------+----------------------+----------------------+---------------------
 payment    |   45180000 |    9120000 | 2026-07-27 02:10:00  | 2026-07-27 02:10:00  | 2026-07-27 02:10:00  | 2026-07-27 02:10:00
 merchant   |       8400 |         12 | 2026-09-20 03:00:00  | 2026-09-20 03:00:00  | 2026-09-20 03:00:00  | 2026-09-20 03:00:00
-- payment: last_autovacuum VA last_autoanalyze deu la 27/07 (2 thang truoc); n_dead_tup = 9,12M (~20%).

paygate=# SELECT relname, reltuples::bigint AS est_rows FROM pg_class WHERE relname IN ('payment','merchant');
  relname  | est_rows
-----------+-----------
 payment   |  43200000
 merchant  |      8400

paygate=# SELECT relname, reloptions FROM pg_class WHERE relname = 'payment';
  relname  |           reloptions
-----------+---------------------------------
 payment   | {autovacuum_enabled=false}
-- reloptions xac nhan autovacuum bi TAT o cap bang (khong phai o cap instance).

paygate=# SELECT attname, n_distinct, most_common_vals, most_common_freqs
FROM pg_stats WHERE tablename = 'payment' AND attname = 'status';
 attname | n_distinct |              most_common_vals                 |         most_common_freqs
---------+------------+-----------------------------------------------+-------------------------------------
 status  |          6 | {PAID,SETTLED,REFUNDED,FAILED,PENDING,REVERSED} | {0.712,0.151,0.061,0.041,0.029,0.006}
-- MCV (chup tu 27/07) KHONG co PENDING_SETTLE: gia tri nay moi xuat hien sau 27/07.`,
    },
    {
      name: 'app-payment-slow.log',
      lang: 'text',
      content: `2026-09-28 10:02:12.331 DEBUG [http-nio-8080-exec-41] o.h.SQL : select p.id,p.amount,p.status,m.name,m.plan from payment p join merchant m on m.id=p.merchant_id where p.status=? and p.created_at>=? and p.created_at<?
2026-09-28 10:02:24.740 INFO  [http-nio-8080-exec-41] c.p.report.SettleReportController : GET /api/v1/reports/pending-settle?month=2026-09 -> 200 in 12411 ms (1824567 rows)
-- Ticket CHG-2026-0714 (27/07/2026): "Tat autovacuum tren bang payment de giam IO gio cao diem. Se bat lai sau."
--   KHONG co ticket bat lai; khong ai theo doi.
-- Sau khi DBA chay ANALYZE payment luc 10:20, cung request tra ve trong 612 ms.
-- Ghi chu: tu 27/07 den 28/09 khong co lan autoanalyze nao tren payment (reloptions tat).`,
    },
  ],
  questions: [
    'Vì sao statistics của {{payment}} đóng băng 2 tháng dù autovacuum vẫn bật ở mức instance? Chỉ ra bằng dòng nào trong artifact.',
    'Vì sao planner ước lượng 120 dòng trong khi thực tế 1,8M, và vì sao nó chọn Nested Loop? Dẫn chứng rows và loops.',
    'Bạn sửa thế nào trong ngày và dài hạn? Vì sao "tắt autovacuum cho bảng nóng" là quyết định sai, và tuning đúng ra sao để không phải tắt?',
  ],
  hints: [
    'Đọc dòng reloptions {autovacuum_enabled=false} trong artifact 2: ở PostgreSQL, autovacuum_enabled = false ở cấp bảng tắt CẢ vacuum LẪN analyze cho bảng đó, không riêng vacuum.',
    'So last_analyze = 27/07 với ngày hiện tại; rồi xem most_common_vals của cột status: không có PENDING_SETTLE, nên planner coi giá trị này gần như không tồn tại.',
    'So rows=120 (ước lượng) với actual rows=1824567 và loops=1824567 ở node Index Scan merchant: đây là dấu hiệu ước lượng sai nhiều bậc.',
  ],
  answer: `**Tóm tắt:** Một DBA đã tắt autovacuum ở cấp bảng {{payment}} ({{ALTER TABLE payment SET (autovacuum_enabled = false)}}) để "giảm tải IO" và quên bật lại. Vì {{autovacuum_enabled = false}} tắt **cả vacuum lẫn analyze**, statistics của bảng đóng băng từ 27/07: trong MCV của cột {{status}} không có giá trị {{PENDING_SETTLE}} (giá trị mới xuất hiện sau 27/07), nên planner coi nó cực hiếm và ước lượng chỉ **120 dòng**, trong khi thực tế có **1.824.567 dòng**. Với ước lượng 120, planner chọn **Nested Loop** và lặp Index Scan bảng {{merchant}} **1,8 triệu lần** → **12,4 giây**. Sửa ngay: {{ALTER TABLE payment SET (autovacuum_enabled = true)}} rồi {{ANALYZE payment}} (nhanh, còn 0,6 giây). Dài hạn: **không bao giờ tắt autovacuum cho bảng nóng**; tuning đúng bằng {{autovacuum_analyze_scale_factor}} theo bảng.

### Kiến thức nền: autovacuum làm HAI việc, không chỉ vacuum
Nhiều người tưởng autovacuum chỉ "dọn rác" (dead tuple). Thực ra nó làm hai việc tách biệt:
- **VACUUM**: dọn dead tuple, cập nhật visibility map, chống wraparound.
- **ANALYZE**: lấy mẫu dữ liệu, cập nhật statistics ({{pg_statistic}}) mà planner dùng để ước lượng số dòng.

Điểm mấu chốt: {{autovacuum_enabled = false}} ở cấp bảng tắt **cả hai**. Vì vậy khi ai đó "tắt autovacuum cho bảng nóng để giảm tải", họ vô tình **đóng băng luôn statistics** — và cái giá phải trả là planner bắt đầu đoán sai.

Ví dụ đời thường: tắt autovacuum giống như ngừng cả việc dọn nhà lẫn việc cập nhật sổ ghi chép kho. Nhà bừa dần (bloat), mà sổ kho vẫn ghi số liệu cũ, nên ai nhìn sổ cũng đặt hàng sai.

### Nguyên nhân gốc, từng bước
1. **27/07/2026**: DBA chạy {{ALTER TABLE payment SET (autovacuum_enabled = false)}} (ticket CHG-2026-0714) để giảm IO giờ cao điểm. Không có ticket bật lại.
2. Từ đó, trên bảng {{payment}}: {{last_autovacuum}} và {{last_autoanalyze}} đứng ở **27/07**; {{n_dead_tup}} tích lũy lên 9,12M (~20%).
3. Sau 27/07, nghiệp vụ thêm trạng thái mới {{PENDING_SETTLE}}. Vì statistics không bao giờ được cập nhật, MCV của {{status}} vẫn chỉ có 6 giá trị cũ, **không có PENDING_SETTLE**.
4. Khi câu báo cáo chạy, planner không thấy {{PENDING_SETTLE}} trong MCV và cũng không có histogram phù hợp (histogram cũng cũ), nên ước lượng selectivity cực nhỏ → **rows=120**.
5. Với "120 dòng" ở vòng ngoài, Nested Loop là rẻ nhất trên giấy: quét {{merchant}} 8.400 dòng một lần cho 120 dòng. Planner chọn Nested Loop.
6. Thực tế vòng ngoài trả **1.824.567 dòng**, nên Index Scan {{merchant}} chạy **1.824.567 lần** → 12,4 giây, đọc ~5,2 triệu buffer.
7. **10:20** DBA chạy {{ANALYZE payment}} thủ công: MCV cập nhật, planner thấy PENDING_SETTLE thật sự phổ biến, đổi sang **Hash Join** (loops=1) → 0,6 giây.

### Dẫn chứng
- Artifact 1: **"Nested Loop ... rows=120 ... (actual ... rows=1824567 ...)"**, **"Index Scan using merchant_pkey ... loops=1824567"**, **"Execution Time: 12409.512 ms"**.
- Artifact 2: {{last_autovacuum}} = {{last_autoanalyze}} = **2026-07-27** (2 tháng trước); {{reloptions}} = **{autovacuum_enabled=false}**; {{most_common_vals}} của status **không có PENDING_SETTLE**.
- Artifact 3: ticket CHG-2026-0714 chỉ có "tắt", không có "bật lại"; sau ANALYZE thủ công request còn 612 ms.

### Cách sửa ngắn hạn (trong ngày)
~~~sql
ALTER TABLE payment SET (autovacuum_enabled = true);
ANALYZE payment;
~~~
- Bật lại autovacuum rồi ANALYZE ngay: planner có statistics mới, plan đổi sang Hash Join.
- Nếu cần giảm IO thật, **không tắt autovacuum** mà giảm tần suất bằng ngưỡng: {{ALTER TABLE payment SET (autovacuum_analyze_scale_factor = 0.05, autovacuum_analyze_threshold = 5000);}} — vẫn tự analyze nhưng thưa hơn.
- Chạy {{VACUUM (ANALYZE) payment}} một lần để dọn 9,12M dead tuple đang tồn (ngoài giờ cao điểm).

### Cách sửa dài hạn
- **Cấm tắt autovacuum ở cấp bảng** qua quy trình review; nếu một bảng "nóng" gây áp lực, xử lý bằng tuning chứ không tắt.
- **Đặt ngưỡng riêng cho bảng lớn**: {{ALTER TABLE payment SET (autovacuum_analyze_scale_factor = 0.02, autovacuum_analyze_threshold = 10000);}} để analyze chạy thường xuyên mà không tốn quá nhiều.
- **Monitoring**: alert khi {{last_autoanalyze}} của một bảng lớn cũ hơn 7 ngày, hoặc {{n_dead_tup / n_live_tup > 0,2}}; alert khi {{reloptions}} chứa {{autovacuum_enabled=false}}.
- **Tách bảng nóng** theo partition/thời gian để mỗi lần analyze/vacuum chỉ chạm một phần nhỏ.

### Lỗi hay gặp
- Tưởng "tắt autovacuum chỉ tắt vacuum": sai, nó tắt cả analyze → statistics đóng băng.
- "Chạy lại thì nhanh" rồi kết luận do DB lúc đó bận: thật ra do plan đã đổi sau ANALYZE.
- Chỉ ANALYZE một lần rồi để đó: nếu không bật lại autovacuum, vài tuần sau statistics lại cũ.

### Trả lời mẫu khi phỏng vấn
"Một DBA đã tắt autovacuum ở cấp bảng payment để giảm IO và quên bật lại. Ở PostgreSQL, autovacuum_enabled=false tắt cả vacuum lẫn analyze, nên statistics đóng băng 2 tháng; trong MCV của status không có PENDING_SETTLE, planner ước lượng 120 dòng trong khi thực tế 1,8 triệu, chọn Nested Loop và lặp Index Scan merchant 1,8 triệu lần, 12,4 giây. Tôi xác nhận bằng reloptions autovacuum_enabled=false và last_analyze 27/07. Sửa: bật lại autovacuum rồi ANALYZE, plan đổi sang Hash Join còn 0,6 giây. Dài hạn tôi cấm tắt autovacuum, đặt ngưỡng analyze riêng cho bảng lớn, và alert khi last_autoanalyze cũ quá 7 ngày."

> Senior tip: "Tắt autovacuum cho bảng nóng" là một trong những quyết định vận hành tệ nhất, vì nó **đóng băng luôn statistics** — bạn không chỉ mất vacuum mà còn làm planner mù dần. Nếu bảng nóng gây áp lực, hãy **tuning ngưỡng** (scale_factor, cost limit, số worker) chứ đừng tắt. Và luôn có alert cho {{last_autoanalyze}} của bảng lớn: statistics cũ không gây lỗi ngay, nó làm mọi câu query chậm dần trong âm thầm.`,
  rubric: [
    'Chỉ đúng nguyên nhân gốc: autovacuum bị tắt ở cấp bảng (autovacuum_enabled=false) làm đóng băng cả vacuum lẫn analyze, statistics cũ 2 tháng',
    'Dẫn chứng đúng: reloptions {autovacuum_enabled=false}, last_analyze/last_autoanalyze = 27/07, MCV status không có PENDING_SETTLE, rows=120 vs actual 1824567, loops=1824567, Execution 12409 ms',
    'Giải thích đúng vì sao planner chọn Nested Loop (ước lượng 120 dòng nên inner index scan rẻ) và vì sao ANALYZE thủ công đổi sang Hash Join (0,6 s)',
    'Đề xuất sửa đúng: bật lại autovacuum_enabled=true + ANALYZE, VACUUM dọn dead tuple, và biết vì sao tắt autovacuum là sai (tắt cả analyze)',
    'Có phương án dài hạn và monitoring: cấm tắt autovacuum, đặt autovacuum_analyze_scale_factor/threshold riêng cho bảng lớn, alert last_autoanalyze cũ và n_dead_tup ratio',
  ],
  tags: ['postgresql','autovacuum','statistics','analyze','nested-loop','autovacuum-enabled','bloat'],
},
{
  id: 'lab-sql-079',
  category: 'sql',
  title: 'Autovacuum chạy liên tục nhưng bị throttle bởi cost limit: n_dead_tup không về 0, bảng phình, query chậm dần',
  level: 'senior',
  scenario: `**Bối cảnh.** Sàn thương mại điện tử **ShopV** (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 15.6 trên RDS, 8 vCPU / 64 GB RAM, storage gp3 SSD). Bảng {{orders}} lưu đơn hàng: **60.000.000 dòng** (~12 GB heap + 5 GB index). Giờ cao điểm có khoảng **2.000 câu UPDATE/giây** chuyển trạng thái đơn (PENDING → CONFIRMED → SHIPPED...), mỗi UPDATE tạo một dead tuple. Autovacuum **vẫn bật và vẫn chạy**: {{last_autovacuum}} 1 phút trước, {{autovacuum_count}} 412 lần/ngày.

**Triệu chứng (tháng 10/2026).** Bảng {{orders}} phình dần: heap tăng từ 8 GB lên 12 GB trong 3 tuần dù số dòng chỉ tăng 5%. {{n_dead_tup}} dao động quanh 6–7 triệu rồi lại tăng, **không bao giờ về gần 0**. p95 của câu {{SELECT ... WHERE id = ?}} tăng từ 6 ms lên **96 ms**; câu index-only scan theo {{status}} tăng từ 20 ms lên **481 ms**. CPU RDS 55%, I/O đọc tăng 30%.

**Điều đã thử, không ăn.** {{VACUUM FULL}} (giải phóng tạm, 3 ngày sau bloat quay lại), tăng {{autovacuum_vacuum_scale_factor}} (không đổi, vì autovacuum đã chạy liên tục), thêm connection, restart DB.

**Việc bạn có.** Ba artifact: {{pg_stat_user_tables}} kèm config vacuum, {{pg_stat_progress_vacuum}} của một lần autovacuum đang chạy kèm phép đo, và log ứng dụng. Hãy chỉ ra vì sao autovacuum chạy mà không dọn kịp, và sửa thế nào.`,
  artifacts: [
    {
      name: 'pg-stat-user-tables.txt',
      lang: 'text',
      content: `-- 2026-10-25 14:10:00 +07, RDS shopv-primary (PostgreSQL 15.6)
shopv=# SELECT relname, n_live_tup, n_dead_tup, last_vacuum, last_autovacuum, autovacuum_count
FROM pg_stat_user_tables WHERE relname = 'orders';
  relname | n_live_tup | n_dead_tup |     last_vacuum      |   last_autovacuum    | autovacuum_count
----------+------------+------------+----------------------+----------------------+------------------
 orders   |   60000000 |    6840000 | 2026-10-25 13:58:00  | 2026-10-25 14:09:00  |              412
-- autovacuum CHAY (14:09, 412 lan/ngay) nhung n_dead_tup = 6,84M (~11%) khong ve 0.

shopv=# SELECT name, setting, unit FROM pg_settings
WHERE name IN ('autovacuum_vacuum_cost_delay','autovacuum_vacuum_cost_limit',
               'vacuum_cost_page_hit','vacuum_cost_page_miss','vacuum_cost_page_dirty',
               'autovacuum_max_workers','autovacuum_naptime');
                  name                  | setting | unit
----------------------------------------+---------+------
 autovacuum_max_workers                 | 3       |
 autovacuum_naptime                     | 60      | s
 autovacuum_vacuum_cost_delay           | 2       | ms
 autovacuum_vacuum_cost_limit           | 200     |
 vacuum_cost_page_hit                   | 1       |
 vacuum_cost_page_miss                  | 10      |
 vacuum_cost_page_dirty                 | 20      |
-- cost_delay = 2ms va cost_limit = 200: moi 2ms worker chi duoc lam 200 don vi cong,
--   tuc toi da 100.000 don vi/giay. Trang dirty (20 don vi) => chi ~5.000 trang/giay.

shopv=# SELECT relname, reloptions FROM pg_class WHERE relname = 'orders';
 relname | reloptions
---------+------------
 orders  |            -- KHONG co reloption rieng: dang dung config global o tren.`,
    },
    {
      name: 'pg-stat-progress-vacuum.txt',
      lang: 'text',
      content: `-- 2026-10-25 14:12:30 +07, trong luc autovacuum worker dang chay tren orders
shopv=# SELECT pid, phase, heap_blks_total, heap_blks_scanned, heap_blks_vacuumed,
        index_vacuum_count, num_dead_tuples
FROM pg_stat_progress_vacuum;
  pid  | phase             | heap_blks_total | heap_blks_scanned | heap_blks_vacuumed | index_vacuum_count | num_dead_tuples
-------+-------------------+-----------------+-------------------+--------------------+--------------------+-----------------
 4821  | vacuuming indexes |         1500000 |           1500000  |            1500000 |                  6 |          162000
-- Vacuum DANG go dead tuple: da quet xong heap (1.500.000 block), dang don 6 index,
--   num_dead_tuples = 162000 (da go duoc 162k tuple trong luot nay).

-- n_dead_tup cua orders chup 5 lan cach nhau 5 phut (autovacuum chay lien tuc):
--   13:55 -> 6.910.000
--   14:00 -> 6.880.000
--   14:05 -> 6.950.000
--   14:10 -> 6.840.000
--   14:15 -> 7.020.000
-- Dao dong quanh 6,9M, KHONG BAO GIO ve gan 0.

-- Phep do toc do:
--   Dead tuple sinh ra: 2.000 UPDATE/s x 60 = 120.000 dead tuple/phut.
--   Mot luot autovacuum tren orders (bi throttle) keo dai ~18 phut, go ~2,0M dead tuple
--     => ~1.850 dead tuple/s < 2.000 dead tuple/s sinh ra.
--   Vi go cham hon sinh, n_dead_tup khong the ve 0, dao dong o muc cao.`,
    },
    {
      name: 'app-order-slow.log',
      lang: 'text',
      content: `2026-10-25 14:05:11.220 DEBUG [http-nio-8080-exec-12] o.h.SQL : select o1_0.id,o1_0.status,o1_0.total,o1_0.created_at from orders o1_0 where o1_0.id=?
2026-10-25 14:05:11.315 INFO  [http-nio-8080-exec-12] c.s.OrderController : GET /api/v1/orders/88213 -> 200 in 96 ms
2026-10-25 14:06:02.884 DEBUG [http-nio-8080-exec-30] o.h.SQL : select o1_0.id,o1_0.status from orders o1_0 where o1_0.status=? order by o1_0.created_at desc fetch first 50 rows only
2026-10-25 14:06:03.364 INFO  [http-nio-8080-exec-30] c.s.OrderController : GET /api/v1/orders?status=SHIPPED -> 200 in 481 ms
-- p95 GET /orders/{id}: 6 ms (3 tuan truoc) -> 96 ms (hom nay).
-- p95 GET /orders?status=: 20 ms -> 481 ms.
-- Ghi chu: index-only scan theo status doc nhieu page hon vi visibility map khong kip
--   cap nhat (dead tuple con nhieu), nen phai doc heap de kiem tra visibility.`,
    },
  ],
  questions: [
    'Autovacuum đang chạy (last_autovacuum 1 phút trước) và ĐANG gỡ dead tuple (progress vacuum cho thấy num_dead_tuples > 0) — vì sao {{n_dead_tup}} vẫn dao động 6–7 triệu? Dẫn chứng.',
    'So sánh tốc độ gỡ dead tuple với tốc độ sinh dead tuple; vì sao {{VACUUM FULL}} và tăng {{autovacuum_vacuum_scale_factor}} không giải quyết được gốc?',
    'Bạn sửa ngắn hạn và dài hạn thế nào? Giải thích vai trò của {{autovacuum_vacuum_cost_delay}} và {{autovacuum_vacuum_cost_limit}}, và cách giảm churn.',
  ],
  hints: [
    'Tính dead tuple sinh ra mỗi phút: 2.000 UPDATE/s x 60 = 120.000. So với ~1.850 dead tuple/s (khoảng 111.000/phút) mà autovacuum gỡ được: gỡ chậm hơn sinh.',
    'Đọc config: autovacuum_vacuum_cost_delay = 2ms, autovacuum_vacuum_cost_limit = 200. Đây là cơ chế throttle: vacuum bị làm chậm có chủ đích để không chiếm hết I/O.',
    'Sửa theo bảng: ALTER TABLE orders SET (autovacuum_vacuum_cost_delay = 0, autovacuum_vacuum_cost_limit = 2000); hoặc tăng autovacuum_max_workers. VACUUM FULL chỉ thu hồi file tạm thời, không tăng tốc autovacuum.',
  ],
  answer: `**Tóm tắt:** Autovacuum **có chạy** và **có gỡ dead tuple** ({{pg_stat_progress_vacuum}} cho thấy num_dead_tuples = 162.000, phase = vacuuming indexes), nhưng nó bị **throttle** bởi {{autovacuum_vacuum_cost_delay = 2ms}} và {{autovacuum_vacuum_cost_limit = 200}}: mỗi 2ms worker chỉ được làm 200 đơn vị công, tương đương tối đa ~100.000 đơn vị/giây, và với trang dirty (20 đơn vị) chỉ khoảng **5.000 trang/giây** — quá chậm so với **2.000 UPDATE/giây** (120.000 dead tuple/phút). Vì tốc độ gỡ (~1.850 tuple/s) **thấp hơn** tốc độ sinh (2.000 tuple/s), {{n_dead_tup}} dao động quanh 6–7 triệu mà không về 0; bảng phình, visibility map không kịp cập nhật, index-only scan chậm dần. Sửa: nới cost limit / tắt cost delay cho bảng này ({{ALTER TABLE orders SET (autovacuum_vacuum_cost_delay = 0, autovacuum_vacuum_cost_limit = 2000)}}), tăng worker, và giảm churn (không UPDATE cột index, gộp batch).

### Kiến thức nền: autovacuum bị "throttle" là gì
Autovacuum chạy nền với mức ưu tiên thấp, và PostgreSQL **cố tình làm nó chậm lại** để không "đánh cắp" I/O của truy vấn người dùng. Cơ chế gọi là **cost-based vacuum delay**:
- Mỗi khi vacuum đọc một trang, nó cộng "đơn vị công": {{vacuum_cost_page_hit = 1}}, {{vacuum_cost_page_miss = 10}}, {{vacuum_cost_page_dirty = 20}}.
- Khi tổng công đạt {{autovacuum_vacuum_cost_limit}} (mặc định 200), worker **ngủ** {{autovacuum_vacuum_cost_delay}} (mặc định 2ms) rồi mới làm tiếp.

Với cấu hình mặc định, worker chỉ làm 200 đơn vị mỗi 2ms = 100.000 đơn vị/giây. Nếu phần lớn trang là dirty (20 đơn vị), nó chỉ xử lý ~5.000 trang/giây. Trên bảng churn cao, ngần này **không đủ** để theo kịp dead tuple sinh ra.

Ví dụ đời thường: một nhân viên dọn rác được yêu cầu "mỗi khi gom được 200 túi thì nghỉ 2 phút". Nếu rác sinh ra nhanh hơn tốc độ gom, đống rác ngày càng cao dù nhân viên vẫn làm việc liên tục.

### Nguyên nhân gốc, từng bước
1. Bảng {{orders}} nhận 2.000 UPDATE/giây → **2.000 dead tuple/giây** = 120.000/phút.
2. Autovacuum chạy (naptime 60s, 3 worker), **không bị chặn** (không có long transaction, không có prepared xact, không có slot inactive).
3. Nhưng cost delay = 2ms, cost limit = 200 → throughput tối đa ~5.000 trang/giây (trang dirty), tương đương ~1.850 dead tuple/giây.
4. 1.850 < 2.000 → mỗi giây ròng **+150 dead tuple**; {{n_dead_tup}} dao động 6–7M, không về 0.
5. Hệ quả: heap không được nén (dead tuple chiếm chỗ), file phình; visibility map không kịp đánh dấu trang all-visible → index-only scan phải đọc heap → câu {{WHERE status = ?}} chậm dần (20 ms → 481 ms).
6. {{VACUUM FULL}} chỉ copy lại bảng và giải phóng file **một lần**; sau 3 ngày churn lại lấp đầy vì autovacuum vẫn bị throttle như cũ.

### Dẫn chứng
- Artifact 1: {{last_autovacuum}} = 14:09 (1 phút trước), {{autovacuum_count}} = 412/ngày → autovacuum **đang chạy**; {{n_dead_tup}} = 6,84M.
- Artifact 1: {{autovacuum_vacuum_cost_delay = 2ms}}, {{autovacuum_vacuum_cost_limit = 200}}, {{vacuum_cost_page_dirty = 20}} → nguồn throttle.
- Artifact 2: {{phase = vacuuming indexes}}, {{num_dead_tuples = 162000}} → worker **đang gỡ** tuple; 5 lần chụp {{n_dead_tup}} dao động 6,84–7,02M.
- Artifact 2: tốc độ gỡ ~1.850/s < tốc độ sinh 2.000/s.
- Artifact 3: p95 {{GET /orders/88213}} 6 → 96 ms, {{GET /orders?status=}} 20 → 481 ms; visibility map không kịp.

### Cách sửa ngắn hạn (trong ngày)
~~~sql
ALTER TABLE orders SET (autovacuum_vacuum_cost_delay = 0, autovacuum_vacuum_cost_limit = 2000);
~~~ (hoặc đặt ở mức instance nếu nhiều bảng cùng churn cao). Nới throttle để autovacuum gỡ nhanh hơn tốc độ sinh; theo dõi {{n_dead_tup}} giảm về gần 0 trong vài giờ. Có thể chạy thêm {{VACUUM (ANALYZE) orders}} ngoài giờ cao điểm để dọn phần tồn.

### Cách sửa dài hạn
- **Giảm churn**: tránh UPDATE các cột được index (mỗi UPDATE cột index làm dead tuple trong index); gộp nhiều thay đổi trạng thái thành một lần ghi; dùng bảng append-only cho lịch sử trạng thái thay vì UPDATE liên tục.
- **Tăng năng lực vacuum**: {{autovacuum_max_workers}} phù hợp (mỗi bảng lớn một worker), {{maintenance_work_mem}} đủ lớn để chứa dead tuple của một lượt (giảm số lần quét index).
- **Chia nhỏ bảng**: partition theo thời gian để mỗi lượt vacuum chỉ chạm một partition, giảm chi phí và tăng tốc.
- **Giám sát**: dashboard {{n_dead_tup / n_live_tup}}, thời gian một lượt autovacuum, và {{pg_stat_progress_vacuum}} phase; alert khi ratio > 0,1 kéo dài.

### Vì sao các cách đã thử không ăn
- **{{VACUUM FULL}}**: chỉ giải phóng file một lần, không thay đổi tốc độ autovacuum; churn lấp lại sau vài ngày.
- **Tăng {{autovacuum_vacuum_scale_factor}}** (giảm ngưỡng): autovacuum đã chạy liên tục, vấn đề là **tốc độ mỗi lượt**, không phải tần suất kích hoạt.
- **Thêm connection / restart DB**: không liên quan; đây là bài toán throughput của vacuum.

### Lỗi hay gặp
- Tưởng "autovacuum chạy là đủ": chạy nhưng bị throttle vẫn không theo kịp churn.
- Dùng VACUUM FULL như giải pháp lâu dài: tốn lock, không bền.
- Chỉ nhìn {{n_dead_tup}} mà không xem {{pg_stat_progress_vacuum}} để biết worker có đang gỡ hay bị chặn (ở đây nó gỡ, chỉ là chậm).

### Trả lời mẫu khi phỏng vấn
"Autovacuum vẫn chạy và vẫn gỡ dead tuple, nhưng bị throttle bởi cost_delay = 2ms và cost_limit = 200, nên chỉ gỡ ~1.850 tuple/giây trong khi hệ thống sinh 2.000 tuple/giây; n_dead_tup dao động 6–7 triệu không về 0, bảng phình, visibility map không kịp nên index-only scan chậm dần. Tôi xác nhận bằng pg_stat_progress_vacuum (đang vacuuming indexes, num_dead_tuples > 0) và config cost. Sửa: nới cost delay/limit cho bảng (cost_delay=0, cost_limit=2000), tăng worker, giảm churn bằng cách không UPDATE cột index và gộp batch, chia partition. VACUUM FULL chỉ là giải pháp tạm."

> Senior tip: "Autovacuum chạy" không đồng nghĩa "autovacuum đủ nhanh". Trên bảng churn cao, thủ phạm thường là **cost-based throttle** chứ không phải xmin holder. Quy tắc của tôi: với bảng có > 1.000 UPDATE/giây, đặt {{autovacuum_vacuum_cost_delay = 0}} (hoặc rất nhỏ) và {{autovacuum_vacuum_cost_limit}} cao cho riêng bảng đó, rồi theo dõi {{n_dead_tup}} có về gần 0 sau mỗi lượt không. Và nhớ:giảm churn (không UPDATE cột index, gộp batch) thường hiệu quả hơn mọi tinh chỉnh vacuum.`,
  rubric: [
    'Nhận ra autovacuum KHÔNG bị chặn (không xmin holder) mà bị throttle: đang chạy và đang gỡ tuple (progress vacuum num_dead_tuples > 0) nhưng n_dead_tup vẫn cao',
    'Dẫn chứng đúng: last_autovacuum 14:09, autovacuum_count 412, n_dead_tup 6,84M dao động 6,8–7,0M; config cost_delay=2ms, cost_limit=200, page_dirty=20; so tốc độ gỡ ~1.850/s < sinh 2.000/s',
    'Giải thích đúng cơ chế cost-based vacuum delay (cộng công theo trang, đạt limit thì ngủ cost_delay) và vì sao VACUUM FULL / tăng scale_factor không giải quyết gốc',
    'Đề xuất sửa đúng: ALTER TABLE orders SET (autovacuum_vacuum_cost_delay=0, autovacuum_vacuum_cost_limit=2000), tăng autovacuum_max_workers/maintenance_work_mem, giảm churn (không UPDATE cột index, gộp batch), partition',
    'Có monitoring/phòng ngừa: dashboard n_dead_tup ratio, thời gian một lượt vacuum, pg_stat_progress_vacuum, alert ratio > 0,1 kéo dài',
  ],
  tags: ['postgresql','autovacuum','vacuum','bloat','cost-limit','cost-delay','churn','visibility-map'],
},
{
  id: 'lab-sql-080',
  category: 'sql',
  title: 'Sai lệnh DELETE thiếu WHERE xóa hàng trong bảng chính, khôi phục bằng PITR trước khi transaction commit',
  level: 'senior',
  scenario: `**Bối cảnh.** Hệ thống thanh toán **PayV** (Spring Boot 3.2, PostgreSQL 15.4, RDS Multi-AZ). Bảng {{transactions}} lưu **45 triệu dòng** (~15 GB). Vào lúc 14:22, một DBA chạy script làm sạch dữ liệu test trên môi trường staging, nhưng nhầm kết nối sang **primary production** và chạy:

  {{DELETE FROM transactions WHERE created_at < '2026-09-01';}}

  Lệnh thiếu mệnh đề WHERE cho cột trạng thái test, do đó xóa **1,2 triệu dòng giao dịch thực** (khoảng 2,7% bảng) trong một transaction, rồi commit ngay lập tức. Lỗi được phát hiện lúc 14:35 khi khách hàng khiếu nạp không thấy lịch sử giao dịch.

  Archiving WAL đã bật ({{archive_mode = on}}, {{archive_command}} copy WAL đến S3). Có bản pg_basebackup lúc 2h cùng ngày. Hãy khôi phục dữ liệu bị xóa về thời điểm ngay trước khi DELETE commit, **chấp nhận mất các giao dịch mới nhập sau 14:22** (sẽ nhập lại từ log ứng dụng).

  **Việc bạn có.** Ba artifact: log PostgreSQL ghi lại DELETE, danh sách WAL archive kèm LSN, và pg_waldump đoạn chứa transaction DELETE. Hãy xác định LSN cần khôi phục và thiết lập recovery.`,
  artifacts: [
    {
      name: 'postgresql-2026-09-15.log',
      lang: 'text',
      content: `2026-09-15 14:22:10.112 +07 [12345] LOG:  statement: DELETE FROM transactions WHERE created_at < '2026-09-01';
2026-09-15 14:22:10.456 +07 [12345] LOG:  duration: 345.212 ms  statement: DELETE FROM transactions WHERE created_at < '2026-09-01';
2026-09-15 14:22:10.457 +07 [12345] LOG:  commit: transaction 784321, xid 784321
2026-09-15 14:22:10.458 +07 [12345] LOG:  checkpoint starting: time
2026-09-15 14:22:10.459 +07 [12345] LOG:  checkpoint complete: wrote 3 buffers (0.1%); 0 transaction log file(s) added, 0 removed, 1 recycled
2026-09-15 14:35:01.002 +07 [12346] LOG:  connection from client "payv-app"
2026-09-15 14:35:01.003 +07 [12346] LOG:  statement: SELECT count(*) FROM transactions;
-- LỆNH DELETE CHẠY 14:22:10, COMMIT XID 784321, XÓA 1.2M DÒNG. LỖI PHÁT HIỆN 14:35.`,
    },
    {
      name: 'wal-archive-listing.txt',
      lang: 'text',
      content: `-- Thư mục archive S3 s3://payv-wal-archive/2026-09-15/
0000000100000000000000A9  16MB  2026-09-15 02:00:00  (base backup bắt đầu)
0000000100000000000000AA  16MB  2026-09-15 08:00:00
0000000100000000000000AB  16MB  2026-09-15 14:00:00
0000000100000000000000AC  16MB  2026-09-15 14:20:00
0000000100000000000000AD  16MB  2026-09-15 14:30:00  <-- chứa transaction DELETE (commit 14:22:10)
0000000100000000000000AE  16MB  2026-09-15 14:40:00  <-- sau commit DELETE
-- Base backup tại 02:00, WAL archive đủ 02:00 đến 14:40. Cần khôi phục tới LSN trước commit xid 784321.`,
    },
    {
      name: 'pg-waldump-delete.txt',
      lang: 'text',
      content: `pg_waldump /mnt/wal/0000000100000000000000AD
rmgr: Heap        len (rec/tot):     93/    93, tx: 784321, lsn: 0/0AC010020, prev: 0/0ABFFFF0, desc: HEAVY_UPDATE 2026-09-15 14:22:10.300+07;
rmgr: Heap        len (rec/tot):     93/    93, tx: 784321, lsn: 0/0AC010090, prev: 0/0AC010020, desc: HEAVY_UPDATE 2026-09-15 14:22:10.301+07;
rmgr: Transaction len (rec/tot):     34/    34, tx: 784321, lsn: 0/0AC010100, prev: 0/0AC010090, desc: COMMIT 2026-09-15 14:22:10.457+07;
-- Transaction xid 784321 (DELETE) commit tại LSN 0/0AC010100, thời gian 14:22:10.457.
-- Cần khôi phục tới LSN 0/0AC0100FF (trước commit một chút) hoặc thời gian 14:22:10.400.`,
    },
  ],
  questions: [
    'LSN của transaction DELETE (commit xid 784321) là bao nhiêu? Dẫn chứng từ pg_waldump.',
    'Thiết lập recovery_target_lsn hoặc recovery_target_time như thế nào để khôi phục ngay trước commit DELETE? (Lưu ý: các giao dịch sau 14:22 sẽ mất, phải nhập lại từ log ứng dụng.)',
    'Tại sao cần pg_basebackup + WAL archive, không thể chỉ dùng pg_dump để khôi phục dữ liệu đã xóa?',
  ],
  hints: [
    'Xem pg_waldump: transaction xid 784321 COMMIT tại LSN 0/0AC010100. Đặt recovery_target_lsn = 0/0AC0100FF kèm recovery_target_inclusive = false (dừng trước commit DELETE) hoặc recovery_target_time = 2026-09-15 14:22:10.400+07.',
    'Cần restore_command để copy WAL từ archive về pg_wal, recovery_target_action = promote để xong khôi phục và mở DB.',
    'pg_dump chỉ chụp dữ liệu hiện tại (đã bị xóa), không lấy dữ liệu cũ. Cần base backup (phần dữ liệu lúc 02:00) + WAL từ 02:00 đến 14:22 để quay lui theo thời gian.',
  ],
  answer: `**Tóm tắt:** Lệnh {{DELETE FROM transactions}} thiếu WHERE (hoặc WHERE sai) xóa 1,2 triệu dòng trong transaction xid 784321, commit tại 14:22:10.457 tại LSN 0/0AC010100 (xem pg_waldump). Vì đã bật WAL archive và có pg_basebackup lúc 02:00, ta khôi phục base backup, replay WAL đến ngay trước commit DELETE (LSN 0/0AC0100FF hoặc thời gian 14:22:10.400), rồi promote. Giao dịch nhập sau 14:22 bị mất trong bản khôi phục này (phải nhập lại từ log ứng dụng), nhưng dữ liệu trước 14:22 được giữ nguyên.

### Kiến thức nền: PITR (Point-In-Time Recovery) PostgreSQL
PITR cho phép quay lui database về một thời điểm/LSN trong quá khứ bằng cách:
1. Lấy bản sao cơ sở (base backup) lúc T0 (dùng pg_basebackup).
2. Replay WAL từ T0 đến thời điểm mục tiêu T1 (< thời điểm sự cố).
3. Dừng trước transaction gây sự cố, promote node thành primary mới.

Yêu cầu: {{archive_mode = on}} và {{archive_command}} sao WAL đến lưu trữ ngoài (S3, NFS...); {{wal_level}} đủ (replica hoặc logical). Không thể PITR nếu không có WAL archive và base backup.

### Nguyên nhân gốc, từng bước
1. DBA kết nối nhầm primary production thay vì staging.
2. Chạy {{DELETE FROM transactions WHERE created_at < '2026-09-01'}} — WHERE lọc theo ngày, nhưng do sai ý đồ thực chất xóa hết dữ liệu cũ (1,2M dòng) chứ không chỉ dữ liệu test.
3. Transaction xid 784321 commit tại 14:22:10.457, LSN 0/0AC010100. Xóa được ghi vào WAL và phân tán đến replica ngay lập tức.
4. Lỗi phát hiện 14:35 (13 phút sau), dữ liệu đã bị xóa vĩnh viễn trên primary và replica.

### Dẫn chứng
- Artifact 1: {{DELETE FROM transactions}} lúc 14:22:10.112, commit xid 784321 lúc 14:22:10.457.
- Artifact 2: WAL archive từ 02:00 đến 14:40, file 0000000100000000000000AD chứa transaction DELETE (14:20–14:30).
- Artifact 3: pg_waldump cho thấy xid 784321 COMMIT tại LSN 0/0AC010100, thời gian 14:22:10.457; LSN trước commit là 0/0AC0100FF.

### Cách khôi phục PITR
~~~sql
-- Trên node phục hồi (standby), sửa postgresql.auto.conf hoặc recovery.signal
restore_command = 'aws s3 cp s3://payv-wal-archive/%f %p'
recovery_target_lsn = '0/0AC0100FF'
-- BẮT BUỘC: dừng NGAY TRƯỚC target (mặc định true sẽ chạy qua cả commit DELETE)
recovery_target_inclusive = false
-- hoặc: recovery_target_time = '2026-09-15 14:22:10.400+07'
recovery_target_action = 'promote'
~~~

Quy trình:
1. Dừng primary (nếu còn chạy) để tránh ghi WAL mới.
2. Sao chép pg_basebackup lúc 02:00 về thư mục data mới.
3. Tạo file {{recovery.signal}} (PG12+) hoặc {{recovery.conf}} (cũ) trong thư mục data.
4. Thiết lập {{restore_command}} để lấy WAL từ S3, {{recovery_target_lsn}} = 0/0AC0100FF, {{recovery_target_inclusive}} = false (dừng trước commit DELETE), {{recovery_target_action}} = promote.
5. Khởi động PostgreSQL. Nó replay WAL từ base backup đến LSN mục tiêu, dừng trước commit DELETE, rồi promote.
6. Kiểm tra {{SELECT count(*) FROM transactions}} khoảng 43,8 triệu dòng (trước khi xóa).
7. Giao dịch nhập sau 14:22 bị mất trong bản này — cần nhập lại từ log ứng dụng.

### Cách khác: khôi phục bảng bằng pg_waldump (nâng cao, rủi ro)
Nếu chỉ cần lấy lại dữ liệu bảng transactions mà không quay lui toàn DB, có thể dùng pg_waldump để trích xuất tuple cũ rồi INSERT lại. Cách này phức tạp, dễ sai, không khuyến dùng trừ khi PITR toàn DB không thể thực hiện.

### Cách phòng ngừa
- Bước mọi script DBA chạy trong transaction có {{ROLLBACK}} thử trước, hoặc dùng {{BEGIN; ... DELETE ... SELECT count(*) ...; ROLLBACK;}} để kiểm tra số dòng bị ảnh hưởng trước khi COMMIT.
- Tách quyền: user ứng dụng không được xóa toàn bảng, chỉ DBA cao cấp mới có quyền DELETE trên bảng production.
- Bật {{log_statement = 'mod'}} (ghi mọi INSERT/UPDATE/DELETE) hoặc {{log_statement = 'all'}} để truy vết; {{'ddl'}} chỉ ghi DDL nên KHÔNG bắt được DELETE.
- Dùng {{DELETE ... RETURNING *}} hoặc {{SELECT ... FOR UPDATE}} trước khi xóa để xem ảnh hưởng.
- Cân nhắc soft-delete (cột {{deleted_at}}) thay vì hard-delete trên bảng quan trọng.

> Senior tip: PITR là kỹ năng cốt lõp của DBA. Luôn kiểm tra {{pg_waldump}} trước khi thay đổi recovery_target_lsn, vì nhầm một ký tự hex là khôi phục sai thời điểm hoặc lỗi corrupt WAL. Trên production, hãy làm diễn tập khôi phục định kỳ (fire drill) mỗi quý để nhóm biết chạy PITR đủ áp lực thực tế.`,
  rubric: [
    'Xác định đúng LSN commit DELETE: 0/0AC010100 từ pg_waldump, xid 784321, thời gian 14:22:10.457',
    'Thiết lập đúng recovery_target_lsn = 0/0AC0100FF kèm recovery_target_inclusive = false (hoặc recovery_target_time = 14:22:10.400), kèm restore_command từ archive',
    'Giải thích được tại sao cần base backup (02:00) + WAL archive (02:00–14:22), pg_dump không phục hồi dữ liệu đã xóa',
    'Có phương án phòng ngừa: transaction rollback thử, tách quyền xóa, soft-delete, log DELETE/UPDATE',
    'Có bước kiểm tra kết quả (count khoảng 43,8M dòng) và nhận rõ giao dịch sau 14:22 bị mất, cần nhập lại',
  ],
  tags: ['postgresql','pitr','wal-archive','pg-basebackup','pg-waldump','delete-where','recovery','lsn','xid'],
},
{
  id: 'lab-sql-081',
  category: 'sql',
  title: 'Replica lag 40 phan dam gia read-after-write: app doc tu replica nhan du lieu cu, khach khong thay don hang vua dat',
  level: 'senior',
  scenario: `**Bộ cánh.** Nên thăng bán lẻ **RetailX** (Spring Boot 3.1, PostgreSQL 15.2, primary 1 replica đọc trên RDS). Primary ghi đơn hàng, replica đọc phục vụ truy vấn tra cứu đơn ({{GET /api/v1/orders/<id>}}). Và giờ cao điểm 19:00–21:00, replica bị **lag 40 phút** so với primary. Khách hàng đặt đơn trên ứng dụng, rồi ngay lập tức tra cứu đơn trên trang "Đơn hàng của tôi" — nhưng trang hiển thị "Không tìm thấy đơn hàng" vì replica chưa replay được INSERT đơn mới.

  **Triệu chứng (2026-08-20).** {{pg_stat_replication}} trên primary cho thấy {{replay_lag}} của replica đạt 40 phút, {{write_lag}} 5 giây, {{flush_lag}} 35 phút. {{pg_is_in_recovery()}} trên replica = true. App đọc đơn từ replica qua connection pool read-only. Primary CPU 65%, replica CPU 85%, network giữa primary-replica không bị pag (no packet loss).

  **Việc bạn có.** Ba artifact: pg_stat_replication, patronictl list, và log ứng dụng ghi lại việc đặt đơn rồi đọc lại không thấy. Hãy xác nhận replica lag, giải thức nguyên hán, và sửa ngắn hạn/dài hạn để đảm bảo read-after-write consistency.`,
  artifacts: [
    {
      name: 'pg-stat-replication.txt',
      lang: 'text',
      content: `retailx=# SELECT application_name, state, sync_state, sent_lsn, write_lsn, flush_lsn, replay_lsn,
               write_lag, flush_lag, replay_lag
FROM pg_stat_replication;
   application_name  | state  | sync_state |  sent_lsn  |  write_lsn  |  flush_lsn  |  replay_lsn  | write_lag | flush_lag | replay_lag
---------------------+--------+------------+------------+-------------+-------------+--------------+-----------+-----------+------------
 retailx-replica-01  | streaming | async      | 0/1D9F1000 | 0/1D9F1000  | 0/1D9E0000  | 0/1D8E0000   | 00:00:05  | 00:35:00  | 00:40:00
-- write_lag = 5s (WAL da gui den replica), flush_lag = 35p (WAL da flush nhung chua replay), replay_lag = 40p (replica chua ap dung duoc du lieu moi).
-- Replica dang bi chan o viec replay WAL, cau len doc tu replica thay du lieu cu 40 phan.`,
    },
    {
      name: 'patronictl-list.txt',
      lang: 'text',
      content: `-- 2026-08-20 19:45:00 +07, Patroni cluster retailx-ha
+ Cluster: retailx-ha (7144523) -- HA Manager: running
+ Members:
+  retailx-primary-01  -- Leader, listening on 5432, Node 1
+  retailx-replica-01  -- Standby replica, listening on 5432, Node 2, lag: 2400000000 bytes (40 min)
-- Replica la standby replica theo Patroni nhung bi lag 40 phan, cac query read-only duoc route den replica qua HAProxy.`,
    },
    {
      name: 'app-order-read-stale.log',
      lang: 'text',
      content: `2026-08-20 19:42:10.333 INFO  [http-nio-8080-exec-45] c.s.OrderController : POST /api/v1/orders -> order_id=998877, customer=55123 (ghi vao primary)
2026-08-20 19:42:11.100 INFO  [http-nio-8080-exec-46] c.s.OrderController : GET /api/v1/orders/998877 -> 404 Not Found (doc tu replica, chua co order 998877)
2026-08-20 19:42:11.100 WARN  [http-nio-8080-exec-46] c.s.OrderController : Read-after-write miss: order 998877 not found on replica 1s after insert
-- Don hang 998877 duoc ghi vao primary 19:42:10, nhung 1s sau doc tu replica lay 404 vi replica lag 40p.`,
    },
  ],
  questions: [
    'Metric nao trong pg_stat_replication xac nhan replica lag 40 phan, va khi nao write_lag nhung flush_lag/replay_lag cao?',
    'Sua ngan han de khach khong thay don cu (read-after-write) va sua dai han de giam replica lag.',
  ],
  hints: [
    'replay_lag = 40p la chuan cong: replica chua ap dung WAL den primary. write_lag nho (5s) nghia WAL da gui xong, van de o ben replica (replay cham, thang luong, lock).',
    'Ngan han: doc don vua viet tu primary (session read-write hoac route /orders/{id} den primary), hoac dung synchronous_commit = remote_apply + synchronous_standby_names de dam bao commit chuan xac nhan tu replica.',
    'Dai han: kiem tra replica CPU/disk I/O, lam lon maintenance_work_mem, tranh query read-only danh hoc tran giao lap voi replay, xet partitioning hoac chi tiet luong WAL.',
  ],
  answer: `**Tóm tắt:** Replica retailx-replica-01 bị lag 40 phút ({{replay_lag}}) so với primary, do Bottleneck ở phía replay (WAL đã gửi/ghi xong nhưng chưa áp dụng). Khi ứng dụng ghi đơn order 998877 vào primary rồi đọc ngay trên replica, replica chưa có đơn đó -> 404. Sửa ngắn hạn: đọc dữ liệu vừa ghi từ primary (hoặc bật synchronous commit), dài hạn: tối ưu replay replica (I/O, cpu, long-running read-only transaction, WAL size).

### Kiến thức nền: Replication PostgreSQL và read-after-write
PostgreSQL streaming replication: primary gửi WAL đến replica qua walsender, replica dùng walreceiver nhận WAL rồi apply. Có ba độ trễ:
- {{write_lag}}: WAL đã gửi từ primary, đã ghi vào OS cache của replica (write_lsn).
- {{flush_lag}}: WAL đã flush ra ổ đĩa replica (flush_lsn).
- {{replay_lag}}: WAL đã được replay vào dữ liệu của replica (replay_lsn), dữ liệu mới nhất mà replica thấy.

Khi {{write_lag}} nhỏ nhưng {{replay_lag}} lớn, nghĩa là WAL đã đến replica nhưng replica không kiếp apply (bị chặn bởi transaction read-only chạy dài, lock, I/O cao, hoặc CPU thiếu).

Read-after-write consistency: sau khi ghi trên primary, đọc lại phải thấy dữ liệu mới. Với replica asynchronous, điều này không được đảm bảo vì replica lag. Cần đọc từ primary hoặc dùng synchronous replication.

### Nguyên hán gốc, từng bước
1. App ghi INSERT order 998877 vào primary 19:42:10, commit, WAL flush trên primary.
2. Primary gửi WAL đến replica (write_lag 5s — nhanh).
3. Replica nhận WAL nhưng chưa apply được (replay_lag 40 phút) — replica đang bàn chảy các truy vấn read-only lâu, hoặc I/O ổ đĩa replica bị đrào, hoặc có transaction chỉ đọc giữ snapshot cũ.
4. App đọc order 998877 từ replica 19:42:11, replica chưa có dữ liệu -> 404.

### Dẫn chứng
- Artifact 1: {{replay_lag = 00:40:00}}, {{write_lag = 00:00:05}}, {{flush_lag = 00:35:00}}. WAL đã đến replica (write_lsn = sent_lsn) nhưng chưa apply (replay_lsn cách xa).
- Artifact 2: Patroni hiển thị replica lag 2.4GB (40 phút), replica vẫn ở trạng thái Standby (streaming).
- Artifact 3: order 998877 ghi 19:42:10, đọc 19:42:11 nhận 404.

### Cách sửa ngắn hạn
1. **Đọc dữ liệu vừa ghi từ primary:** Trong session vừa ghi, đặt connection chỉ đọc từ primary (không dùng pool read-only cho truy vấn theo ID vừa tạo). Ví dụ Spring: dùng @Transactional(readOnly = false) cho flow đặt đơn và tra cứu ngay sau.
2. **Synchronous commit (nếu cần đảm bảo chặt chính):**
   {{synchronous_commit = remote_apply}} và {{synchronous_standby_names = 'retailx-replica-01'}}. Khi commit, primary chờ replica xác nhận đã apply -> chắc chắn đọc lại trên replica thấy dữ liệu. Trade-off: commit chậm hơn, phụ thuộc replica.

### Cách sửa dài hạn
- **Tối ưu replica:** giảm CPU/disk I/O trên replica, tránh truy vấn read-only chạy dài giữ snapshot (long-running transaction làm chậm VACUUM và replay WAL). Tăng {{maintenance_work_mem}} nếu replica tự vacuum.
- **Kiểm tra lock:** replica có transaction read-only giữ AccessShareLock lâu trên bảng nóng làm chậm replay không?
- **Giới hạn WAL:** nếu replica lag do WAL quá lớn và không kiếp nhận, xem còn {{wal_keep_size}} hoặc slot replication.
- **Kiến trúc:** dùng connection pool tách read/write rõng ràng, endpoint tra cứu đơn sau khi đặt đọc từ primary; cân nhắc sharding/partitioning nếu bảng đơn quá lớn.
- **Giám sát:** alert khi {{replay_lag}} > 30s, dashboard pg_stat_replication và pg_replication_slots.

### Cách đã thử không ăn
- Restart replica: chỉ đứng tạm, replay tiếp tục chậm nếu nguyên hán gốc (query read-only dài, I/O) chưa được sửa.
- Tăng số replica: mỗi replica mới cũng cần replay WAL, không giải quyết bottleneck replay của replica hiện tại.
- Tăng max_wal_senders: không liên quan đến tốc độ replay.

> Senior tip: Replica lag không phải do "network chửa" trong thường trường RDS cùng AZ. Nếu write_lag nhỏ nhưng replay_lag lớn, thủ phạm nằm ở phía replica: truy vấn chỉ đọc chạy lâu giữ snapshot, I/O ổ đĩa đrào, hoặc transaction chỉ đọc không commit/hôlôs lâu. Luôn đo cả ba write_lag, flush_lag, replay_lag để định lộc chính xác. Và đừng bao tới đảm bảo read-after-write trên replica asynchronous nếu không đọc từ primary hoặc bật synchronous commit.`,
  rubric: [
    'Xac nhan dung replay_lag = 40p, write_lag = 5s, flush_lag = 35p; giai thuc duoc write_lag nho nhung replay_lag cao nghia van de o ben replica (replay cham), khong phai network gui WAL',
    'Phuong an ngan han: doc tu primary cho du lieu vua ghi, hoac synchronous_commit = remote_apply + synchronous_standby_names',
    'Phuong an dai han: toi uu replay replica (CPU/IO, query read-only chay lau, lock, maintenance_work_mem), gian sat replay_lag > 30s',
    'Giai thich read-after-write khong duoc dam bao tren replica async, can doc tu primary hoac sync commit',
    'Co buoc kiem tra pg_stat_replication, pg_replication_slots, va cam buoc restart replica khong giai quyet goc',
  ],
  tags: ['postgresql','replication','replica-lag','replay-lag','read-after-write','synchronous-commit','pg-stat-replication','patroni'],
},
{
  id: 'lab-sql-082',
  category: 'sql',
  title: 'Bảng events phình 120 GB dù chỉ 8 GB dữ liệu sống: idle in transaction giữ xmin, tuổi datfrozenxid chạm ngưỡng wraparound',
  level: 'senior',
  scenario: `**Bối cảnh.** Hệ thống phân tích hành vi **Trackly** chạy {{event-service}} (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 15.6 trên RDS, 8 vCPU / 64 GB RAM, storage gp3 2 TB). Service ghi sự kiện người dùng vào bảng {{user_events}} khoảng **5.000 dòng/giây**. Mỗi đêm 01:00 một job {{mark-processed}} chạy {{UPDATE user_events SET processed = true WHERE batch_id = ...}} trên hàng chục triệu dòng để đánh dấu đã xử lý. Bảng ban đầu chỉ chiếm **14 GB**, nhưng sau 18 tháng đã phình lên **120 GB** trong khi dữ liệu sống (các dòng chưa bị đánh dấu chết) chỉ khoảng **8 GB**. Đĩa RDS tăng 8 GB/ngày, sắp chạm ngưỡng dung lượng.

**Triệu chứng (20/11/2026).** p95 của {{INSERT}} vào {{user_events}} tăng từ 9 ms lên **310 ms**, CPU RDS 70%, và đĩa sắp đầy. DBA chạy {{VACUUM}} thủ công nhưng dung lượng không giảm. Cảnh báo giám sát báo {{age(datfrozenxid)}} của database đã **187.650.000**, tiến sát {{autovacuum_freeze_max_age = 200.000.000}}. Có một phiên {{analytics-batch}} mở từ 3 ngày trước vẫn ở trạng thái {{idle in transaction}}.

**Điều đã thử, không ăn.** Tăng {{autovacuum_max_workers}} lên 6, chạy {{VACUUM FULL}} (bị hủy vì cần AccessExclusiveLock và downtime), xóa bớt index (chỉ giảm vài GB). Đĩa vẫn phình.

**Việc bạn có.** Bốn artifact: thống kê bảng + tuổi transaction, {{pg_stat_activity}}, log autovacuum + cấu hình, và log ứng dụng. Hãy tìm vì sao autovacuum không dọn được, vì sao tuổi {{datfrozenxid}} lại nguy hiểm, và đề xuất cách thu hồi 112 GB thừa về lại OS một cách an toàn.`,
  artifacts: [
    {
      name: 'pg-stat-user-tables.txt',
      lang: 'text',
      content: `-- 2026-11-20 10:30:12 +07, RDS trackly-primary (PostgreSQL 15.6)
trackly=# SELECT relname, n_live_tup, n_dead_tup,
         last_vacuum, last_autovacuum, autovacuum_count
FROM pg_stat_user_tables WHERE relname = 'user_events';
   relname   | n_live_tup | n_dead_tup | last_vacuum |       last_autovacuum        | autovacuum_count
-------------+------------+------------+-------------+------------------------------+------------------
 user_events |   96000000 |  812000000 |             | 2026-11-20 10:18:44.902+07  |              1874
-- n_dead_tup / n_live_tup = 812.000.000 / 96.000.000 = 8,46 => dead tuple gap 8,46 lan du lieu song

trackly=# SELECT pg_size_pretty(pg_relation_size('user_events')) AS heap,
         pg_size_pretty(pg_indexes_size('user_events'))  AS idx,
         pg_size_pretty(pg_total_relation_size('user_events')) AS total;
  heap  |  idx   | total
--------+--------+-------
 95 GB  | 25 GB  | 120 GB
-- 18 thang truoc (2026-05): heap 9 GB, total 14 GB. Du lieu song ~8 GB => bloat ~112 GB.

trackly=# SELECT relname, age(relfrozenxid) AS xid_age
FROM pg_class WHERE relname = 'user_events';
   relname   |  xid_age
-------------+-----------
 user_events | 187400000
-- age(relfrozenxid) = 187.400.000, rat gan autovacuum_freeze_max_age = 200.000.000
-- vacuum_freeze_table_age mac dinh = 150.000.000 => da vuot, nen anti-wraparound vacuum bi BAT BUOC chay

trackly=# SELECT datname, age(datfrozenxid) AS db_xid_age FROM pg_database WHERE datname = 'trackly';
 datname  | db_xid_age
----------+------------
 trackly  |  187650000`,
    },
    {
      name: 'pg-stat-activity.txt',
      lang: 'text',
      content: `-- 2026-11-20 10:31:05 +07
trackly=# SELECT pid, usename, application_name, client_addr, state,
         now() - xact_start AS xact_age,
         age(backend_xmin) AS backend_xmin_age,
         wait_event_type, wait_event, left(query, 60) AS query
FROM pg_stat_activity
WHERE datname = 'trackly' AND backend_type = 'client backend'
ORDER BY xact_start NULLS LAST
LIMIT 8;
  pid  |  usename   | application_name | client_addr |       state       |   xact_age   | backend_xmin_age | wait_event_type | wait_event |                          query
-------+------------+------------------+-------------+-------------------+--------------+------------------+-----------------+------------+----------------------------------------------------------
  30211 | trackly_app| analytics-batch  | 10.0.42.7   | idle in transaction | 3 days 03:02:25 |     71800000     | Client          | ClientRead | SELECT user_id, count(*) FROM user_events GROUP BY 1
 30877 | trackly_app| event-service    | 10.0.42.9   | active            | 00:00:00.031 |                  |                 |            | INSERT INTO user_events (id, user_id, type, ts) VALUES ($1,$2,$3,$4)
 30878 | trackly_app| event-service    | 10.0.42.9   | active            | 00:00:00.028 |                  |                 |            | INSERT INTO user_events (id, user_id, type, ts) VALUES ($1,$2,$3,$4)
 30879 | trackly_app| event-service    | 10.0.42.11  | active            | 00:00:00.025 |                  |                 |            | INSERT INTO user_events (id, user_id, type, ts) VALUES ($1,$2,$3,$4)
-- pid 30211: idle in transaction tu 17/11 07:28 (3 ngay), giu backend_xmin age 71.800.000 (snapshot cu 3 ngay)
-- day la phien "analytics-batch" chay query GROUP BY tren toan bang roi quen COMMIT

trackly=# SELECT state, count(*) FROM pg_stat_activity
WHERE datname = 'trackly' AND backend_type = 'client backend' GROUP BY 1 ORDER BY 2 DESC;
        state        | count
---------------------+-------
 active              |    38
 idle                |    11
 idle in transaction |     1
(3 rows)`,
    },
    {
      name: 'autovacuum-config-and-log.txt',
      lang: 'text',
      content: `-- 2026-11-20 10:32:00 +07, cau hinh lien quan (tu pg_settings)
trackly=# SELECT name, setting, unit FROM pg_settings
WHERE name IN ('autovacuum','autovacuum_max_workers','autovacuum_naptime',
               'autovacuum_freeze_max_age','autovacuum_vacuum_cost_limit',
               'autovacuum_vacuum_scale_factor','autovacuum_vacuum_threshold',
               'vacuum_freeze_table_age','log_autovacuum_min_duration')
ORDER BY name;
             name                     |  setting  | unit
--------------------------------------+-----------+------
 autovacuum                           | on        |
 autovacuum_freeze_max_age            | 200000000 |
 autovacuum_max_workers               | 6         |
 autovacuum_naptime                   | 60        | s
 autovacuum_vacuum_cost_limit         | 200       |
 autovacuum_vacuum_scale_factor       | 0.1       |
 autovacuum_vacuum_threshold          | 50        |
 log_autovacuum_min_duration          | 0         |
 vacuum_freeze_table_age              | 150000000 |
(9 rows)

-- Log autovacuum (log_autovacuum_min_duration = 0 nen log moi lan):
2026-11-20 10:18:44.902 +07 [9021] LOG:  automatic aggressive vacuum of table "trackly.public.user_events": index scans: 1
        pages: 0 removed, 12433841 remain, 0 skipped due to pins, 8214402 skipped due to dead tuples
        tuples: 812000000 removed, 96000000 remain, 0 are dead but not yet removable
        avg read rate: 118.204 MB/s, avg write rate: 42.118 MB/s
        system usage: CPU: user: 41.882 s, system: 12.114 s, elapsed: 1204.552 s
2026-11-20 10:18:45.010 +07 [9021] LOG:  automatic vacuum of table "trackly.public.user_events": index scans: 1
        pages: 0 removed, 12433841 remain, 6120488 skipped due to dead tuples
2026-11-20 09:41:12.331 +07 [8977] LOG:  automatic vacuum of table "trackly.public.user_events": skipped because of lock conflict
-- Ghi chu: "aggressive vacuum ... (to prevent wraparound)" chay vi age(relfrozenxid) > vacuum_freeze_table_age,
-- nhung van "8214402 skipped due to dead tuples" va "0 are dead but not yet removable" -> dead tuple van con,
-- khong xoa duoc vi con snapshot cua phien 30211 (backend_xmin) giu chan xmin horizon.`,
    },
    {
      name: 'app-event-service.log',
      lang: 'text',
      content: `2026-11-20 10:29:58.114 INFO  [http-nio-8080-exec-12] c.t.event.EventController : POST /api/v1/events batch=88213 size=5000
2026-11-20 10:29:58.402 DEBUG [http-nio-8080-exec-12] o.h.SQL : insert into user_events (id,user_id,type,ts,processed) values (?,?,?,?,?)
2026-11-20 10:29:58.712 WARN  [http-nio-8080-exec-12] c.t.event.EventController : slow insert p95=310ms (was 9ms), disk free=41GB
2026-11-20 10:30:01.220 INFO  [scheduling-1] c.t.job.MarkProcessedJob : mark-processed start batch=88212 rows=48000000
2026-11-20 10:30:01.884 DEBUG [scheduling-1] o.h.SQL : update user_events set processed=true where batch_id=?
-- Loi tu 2026-11-17 (analytics-batch, pid 30211): MemoryTokenBudget exceeded, query GROUP BY chay 3 ngay khong commit
2026-11-17 07:28:40.551 INFO  [analytics-thread-1] c.a.AnalyticsBatch : START group-by user_id on user_events (full scan)
2026-11-17 07:28:41.002 WARN  [analytics-thread-1] c.a.AnalyticsBatch : result set 96M rows, streaming to downstream (slow consumer)
-- phien 30211 van "idle in transaction" tu 2026-11-17 07:28, khong co dong COMMIT/ROLLBACK nao sau do`,
    },
  ],
  questions: [
    'Vì sao autovacuum chạy liên tục (kể cả aggressive vacuum chống wraparound) mà n_dead_tup vẫn 812 triệu và bảng vẫn 120 GB? Dẫn chứng từ artifact.',
    'Tuổi age(datfrozenxid) = 187.650.000 tiến sát 200 triệu nghĩa là gì, vì sao nguy hiểm, và nó liên quan gì tới phiên idle in transaction pid 30211?',
    'Bạn thu hồi 112 GB thừa về lại OS thế nào cho an toàn (không downtime dài), và chỉnh cấu hình/code ra sao để không tái diễn? So sánh VACUUM FULL và pg_repack.',
  ],
  hints: [
    'Đọc dòng "0 are dead but not yet removable" và "8214402 skipped due to dead tuples" trong log aggressive vacuum: vacuum ĐÃ chạy nhưng không xoá được tuple vì còn snapshot.',
    'Tìm phiên state = "idle in transaction" (pid 30211) với backend_xmin age = 71.800.000: nó giữ xmin horizon, mọi dead tuple mới hơn đều "cần" cho snapshot đó.',
    'age(relfrozenxid) > vacuum_freeze_table_age (150 triệu) nên anti-wraparound vacuum bị ép chạy; nhưng nó không giải quyết được bloat do xmin horizon. Nếu age(datfrozenxid) của database tiếp cận ~2 tỷ mà không freeze kịp, PostgreSQL sẽ từ chối giao dịch mới để tránh wraparound; ở mức 200 triệu (= autovacuum_freeze_max_age) nó đã ép anti-wraparound vacuum chạy.',
  ],
  answer: `**Tóm tắt:** Bảng {{user_events}} phình lên 120 GB (chỉ 8 GB dữ liệu sống) vì **hai cơ chế chồng nhau**: (1) một phiên {{analytics-batch}} (pid 30211) ở trạng thái **idle in transaction** suốt 3 ngày, giữ {{backend_xmin}} (snapshot cũ) nên autovacuum **không xoá được** dead tuple mới hơn — log ghi rõ **"0 are dead but not yet removable"**; (2) tuổi {{age(datfrozenxid)}} đã **187.650.000**, vượt {{vacuum_freeze_table_age}} (150 triệu) nên PostgreSQL **ép** anti-wraparound vacuum chạy liên tục nhưng vẫn không dọn nổi 812 triệu dead tuple. Đĩa phình 112 GB. Sửa ngay: terminate phiên treo rồi chạy **pg_repack** (online, thu hồi về OS) thay cho VACUUM FULL (cần AccessExclusiveLock + downtime); dài hạn: {{idle_in_transaction_session_timeout}}, tách job analytics sang replica/dùng COPY, và tune autovacuum per-table.

### Kiến thức nền: dead tuple, xmin horizon, freeze và wraparound
PostgreSQL dùng **MVCC** (Multi-Version Concurrency Control — kỹ thuật cho phép nhiều phiên đọc/ghi đồng thời mà không xung đột, bằng cách giữ nhiều phiên bản của cùng một dòng). Mỗi {{UPDATE}} tạo **phiên bản mới** của dòng và biến bản cũ thành **dead tuple** (tuple chết). Dead tuple không xoá ngay vì các transaction đang chạy có thể vẫn cần đọc bản cũ để thấy ảnh chụp nhất quán tại thời điểm họ bắt đầu.

Hai khái niệm dễ lẫn, cần tách bạch:
- **xmin horizon** (chân trời xmin): xmin nhỏ nhất trong mọi transaction đang chạy. Autovacuum chỉ được xoá dead tuple **cũ hơn** xmin horizon. Một transaction giữ snapshot cũ (ví dụ phiên idle in transaction) sẽ "đóng băng" chân trời này → dead tuple mới hơn không xoá được. Đây là **vấn đề dọn rác**.
- **freeze / datfrozenxid**: mỗi dòng có một dấu {{relfrozenxid}} đánh dấu "từ xid này trở về trước đã được đóng băng (luôn hiển thị với mọi snapshot)". Tuổi {{age(relfrozenxid)}} = xid hiện tại − relfrozenxid. Khi tuổi này vượt {{autovacuum_freeze_max_age}} (mặc định 200 triệu), PostgreSQL coi như bảng **sắp wraparound** (transaction ID quay vòng) và **ép** anti-wraparound vacuum chạy bất kể ngưỡng scale factor. Khi {{age(datfrozenxid)}} của cả database vượt {{autovacuum_freeze_max_age}} (200 triệu), PostgreSQL **ép anti-wraparound vacuum** trên mọi bảng; nếu cứ để tuổi xid tiếp cận ~2 tỷ mà không freeze kịp, PostgreSQL sẽ **từ chối giao dịch mới** để tránh dữ liệu bị hiểu nhầm. Đây là **vấn đề đóng băng**, khác với dọn rác.

Ví dụ đời thường: dead tuple giống đống lá rụng, xmin horizon giống "còn người chưa xem xong cuốn album cũ nên chưa được quét lá". Còn wraparound giống "đồng hồ đếm 200 triệu sẽ quay về 0, phải ép sơn lại toàn bộ đồ vật trước khi kim quay vòng".

### Nguyên nhân gốc, từng bước
1. {{event-service}} ghi 5.000 dòng/giây; job {{mark-processed}} mỗi đêm {{UPDATE}} hàng chục triệu dòng {{processed=true}} → sinh **hàng trăm triệu dead tuple**.
2. Bình thường autovacuum sẽ dọn, nhưng từ **17/11 07:28** phiên {{analytics-batch}} (pid 30211) chạy {{SELECT ... GROUP BY}} toàn bảng rồi kẹt ở khâu ghi kết quả xuống downstream chậm → **idle in transaction 3 ngày**, giữ {{backend_xmin}} age 71.800.000.
3. Autovacuum chạy đều ({{autovacuum_count = 1874}}, {{last_autovacuum = 10:18}}), nhưng mọi dead tuple sinh sau snapshot của pid 30211 đều **mới hơn xmin horizon** → không xoá được. Log: **"8214402 skipped due to dead tuples"**, **"0 are dead but not yet removable"**.
4. Song song, {{age(relfrozenxid) = 187.400.000}} đã vượt {{vacuum_freeze_table_age = 150.000.000}} → PostgreSQL bật **aggressive (anti-wraparound) vacuum**. Nó cố freeze + dọn nhưng vẫn vướng xmin horizon, và \\"elapsed: 1204 s\\" cho thấy mỗi lượt rất nặng trên bảng 120 GB.
5. Kết quả: dead tuple tích luỹ 812 triệu (gấp 8,46 lần dữ liệu sống), heap phình 9 GB → 95 GB, tổng 120 GB. {{INSERT}} chậm vì phải ghi vào bảng khổng lồ + bảo trì index 25 GB; đĩa cạn dần.

### Dẫn chứng
- Artifact 1: {{n_live_tup = 96.000.000}}, {{n_dead_tup = 812.000.000}} (tỉ lệ 8,46), heap **95 GB** / total **120 GB**, {{age(relfrozenxid) = 187.400.000}}, {{age(datfrozenxid) = 187.650.000}}.
- Artifact 2: pid **30211**, {{application_name = analytics-batch}}, {{state = idle in transaction}}, {{xact_age = 03:02:11}}, {{age(backend_xmin) = 71.800.000}}, {{wait_event = ClientRead}} — im lặng giữ snapshot, không chờ lock.
- Artifact 3: **"automatic aggressive vacuum ... (to prevent wraparound)"** nhưng **"0 are dead but not yet removable"** và **"8214402 skipped due to dead tuples"**; {{autovacuum_freeze_max_age = 200000000}}, {{vacuum_freeze_table_age = 150000000}}.
- Artifact 4: {{analytics-batch}} START 17/11 07:28, không có COMMIT/ROLLBACK nào sau đó; {{INSERT}} p95 310 ms, đĩa free 41 GB.

### Cách sửa ngắn hạn (thu hồi 112 GB, trong ngày)
1. {{SELECT pg_terminate_backend(30211);}} — kết thúc phiên idle in transaction; transaction bị rollback, {{backend_xmin}} được nhả, chân trời xmin tiến lên. ({{pg_cancel_backend}} vô dụng với phiên đang idle.)
2. {{VACUUM (ANALYZE) user_events;}} để dọn dead tuple và cập nhật thống kê. Plain VACUUM **trả chỗ cho chính bảng tái dùng** nhưng **không trả về OS** — đĩa vẫn 120 GB.
3. Muốn **thu hồi về OS**: dùng **pg_repack** (online, chỉ cần khoá nhẹ ở đầu/cuối, không downtime dài):
~~~bash
pg_repack -h trackly-primary -U trackly_admin -d trackly -t public.user_events --jobs 4
~~~
pg_repack tạo bảng mới, copy dữ liệu sống (8 GB), dựng index, rồi hoán đổi bằng một khoá AccessExclusiveLock **rất ngắn**. Cần đĩa trống ~ bằng kích thước bảng mới (~14 GB) và không được có DDL trên bảng trong lúc chạy.
4. {{ALTER ROLE trackly_app SET idle_in_transaction_session_timeout = '5min';}} (hoặc đổi parameter group) để lần sau tự dọn phiên treo; cần recycle pool để áp dụng.

### So sánh VACUUM FULL và pg_repack
| | VACUUM FULL | pg_repack |
|---|---|---|
| Khoá | AccessExclusiveLock suốt quá trình | Khoá nhẹ, chỉ AccessExclusiveLock rất ngắn lúc hoán đổi |
| Downtime | Toàn bộ thời gian (hàng giờ với 120 GB) | Gần như không |
| Đĩa cần | ~ bằng bảng | ~ bằng bảng mới |
| Rủi ro | Chặn đọc/ghi | Cần extension, theo dõi replica lag khi copy |

### Cách sửa dài hạn
1. **Không giữ transaction qua I/O và không mở ANALYTICS trên primary.** {{analytics-batch}} nên chạy trên **read-replica**, và dùng {{COPY (SELECT ...) TO STDOUT}} (một câu, snapshot tạm thời) thay vì {{GROUP BY}} rồi stream kết quả trong transaction mở.
2. **Tách job {{mark-processed}} theo lô nhỏ** (mỗi lô vài trăm nghìn dòng, một transaction ngắn) để autovacuum có cơ hội dọn giữa các lô; tránh {{UPDATE}} hàng chục triệu dòng một lần.
 3. **Tune autovacuum per-table** cho bảng churn cao:
 ~~~sql
 ALTER TABLE user_events SET (
   autovacuum_vacuum_scale_factor = 0.02,
   autovacuum_vacuum_threshold = 10000,
   autovacuum_vacuum_cost_limit = 1000
 );
 ~~~
 (Giảm scale factor và cost_limit để vacuum thường xuyên hơn, ít giật hơn trên bảng lớn. autovacuum_freeze_max_age là cài đặt chung của toàn cluster (mặc định 200 triệu), không thể đặt trên từng bảng; nâng nó thu hẹp biên an toàn wraparound.)
4. **Giảm write amplification:** chỉ {{UPDATE}} cột {{processed}} khi thực sự cần; cân nhắc cột {{processed_at}} timestamp và partial index {{WHERE processed = false}} để không đụng toàn bảng.
5. **Partitioning theo ngày** cho {{user_events}}: mỗi partition nhỏ, vacuum/freeze nhanh, và có thể {{DETACH PARTITION}} + {{DROP}} để xóa dữ liệu cũ thay vì {{DELETE}} hàng trăm triệu dòng.
6. **Monitoring:** cảnh báo {{n_dead_tup / n_live_tup > 0,2}}; cảnh báo {{age(relfrozenxid)}} tiến gần {{autovacuum_freeze_max_age}}; cảnh báo {{state = 'idle in transaction'}} > 0; theo dõi đĩa và {{pg_repack}} định kỳ cho bảng nóng.

### Lỗi hay gặp
- Nghĩ "chạy VACUUM là đĩa giảm": plain VACUUM chỉ cho bảng tái dùng chỗ, **không** trả về OS; muốn thu hồi phải pg_repack/VACUUM FULL.
- Tăng {{autovacuum_max_workers}} khi gốc là xmin horizon: thêm worker cũng không xoá được tuple còn bị snapshot giữ.
- Bỏ qua {{age(datfrozenxid)}}: khi chạm 200 triệu, PostgreSQL ngừng nhận giao dịch — sự cố nặng hơn bloat nhiều.
- Nâng {{autovacuum_freeze_max_age}} lên quá cao để "cho autovacuum nghỉ": thu hẹp biên an toàn, tăng rủi ro wraparound.

### Trả lời mẫu khi phỏng vấn
"Bảng events 120 GB nhưng chỉ 8 GB dữ liệu sống. n_dead_tup 812 triệu, tỉ lệ 8,46. Nguyên nhân kép: một phiên analytics-batch idle in transaction 3 ngày giữ backend_xmin age 71,8 triệu, nên autovacuum dù chạy (kể cả aggressive vacuum chống wraparound) vẫn không xoá được dead tuple mới hơn snapshot — log ghi '0 are dead but not yet removable'. Đồng thời age(datfrozenxid) 187,65 triệu vượt vacuum_freeze_table_age 150 triệu, sắp chạm 200 triệu nên PostgreSQL ép vacuum liên tục. Tôi terminate phiên treo, VACUUM, rồi pg_repack để thu hồi 112 GB về OS mà không downtime; đặt idle_in_transaction_session_timeout, tách analytics sang replica, chia job mark-processed theo lô, tune autovacuum per-table và partition theo ngày; theo dõi n_dead_tup, age(datfrozenxid) và idle in transaction."

> Senior tip: "Bảng phình to" có **hai nguyên nhân khác hẳn nhau** mà triệu chứng giống hệt: **xmin horizon bị giữ** (không xoá được dead tuple) và **wraparound** (tuổi freeze quá cao). Chúng cần cách xử lý khác nhau: cái đầu là kill phiên giữ snapshot, cái sau là ép freeze/nâng freeze_max_age có kiểm soát. Khi thấy bảng 120 GB mà dữ liệu sống 8 GB, đừng vội VACUUM FULL — hãy đọc "skipped due to dead tuples" và "0 are dead but not yet removable" trong log autovacuum, và luôn kiểm {{pg_stat_activity}} có phiên idle in transaction nào không. Và một setting đáng giá nhất: {{idle_in_transaction_session_timeout}} — nó biến một sự cố đĩa cạn 3 ngày thành một sự cố tự dọn sau 5 phút.`,
  rubric: [
    'Chỉ đúng nguyên nhân kép: (1) phiên idle in transaction pid 30211 giữ backend_xmin (age 71.800.000) chặn vacuum xoá dead tuple; (2) age(datfrozenxid) 187.650.000 vượt vacuum_freeze_table_age 150 triệu nên anti-wraparound vacuum bị ép chạy nhưng vẫn không dọn nổi',
    'Dẫn chứng đúng: n_dead_tup 812.000.000 / n_live_tup 96.000.000 (8,46), heap 95 GB / total 120 GB, log "0 are dead but not yet removable" + "8214402 skipped due to dead tuples", age(relfrozenxid) 187.400.000, backend_xmin age 71.800.000',
    'Giải thích đúng sự khác nhau giữa xmin horizon (dọn rác) và freeze/wraparound (đóng băng), và vì sao vượt 200 triệu ép anti-wraparound vacuum, còn về gần 2 tỷ có thể làm PostgreSQL ngừng nhận giao dịch',
    'Đề xuất thu hồi an toàn: pg_terminate_backend phiên treo, VACUUM, pg_repack (online) thay VACUUM FULL (AccessExclusiveLock + downtime), kèm so sánh trade-off và nhu cầu đĩa trống',
    'Có sửa dài hạn và monitoring: idle_in_transaction_session_timeout, analytics sang replica + COPY TO STDOUT, mark-processed theo lô, tune autovacuum per-table, partition theo ngày, cảnh báo n_dead_tup ratio / age(datfrozenxid) / idle in transaction',
  ],
  tags: ['postgresql','vacuum','bloat','idle-in-transaction','xmin-horizon','datfrozenxid','wraparound','pg-repack','autovacuum'],
},
{
  id: 'lab-sql-083',
  category: 'sql',
  title: 'Failover Patroni giờ cao điểm: HikariCP giữ connection cũ ghi vào primary đã demote, lỗi read-only transaction (split-brain bị fencing chặn)',
  level: 'senior',
  scenario: `**Bối cảnh.** Cổng thanh toán **PayGate** chạy {{payment-api}} (Spring Boot 3.3, HikariCP {{maximumPoolSize=30}}, driver pgjdbc 42.7) trên **3 node Patroni** (Patroni 3.2 + etcd + HAProxy): {{pg-node-1}} (10.0.1.11) là primary, {{pg-node-2}} (10.0.1.12) và {{pg-node-3}} (10.0.1.13) là replica streaming. Cấu hình Patroni: {{ttl=30s}}, {{loop_wait=10s}}, {{retry_timeout=10s}}, {{maximum_lag_on_failover=1MB}}. Ứng dụng kết nối tới cluster qua **một địa chỉ VIP duy nhất** trỏ vào primary hiện tại ({{10.0.1.11:5432}}), không dùng multi-host.

**Triệu chứng (20/08/2026, 20:15 giờ cao điểm).** Đúng lúc cao điểm, đường mạng của {{pg-node-1}} tới etcd bị **mất kết nối 25 giây** (network partition một chiều: node-1 vẫn phục vụ app nhưng không gia hạn được leader lock với etcd). Patroni phát hiện, **promote {{pg-node-2}}** làm primary mới. Khi node-1 hết partition, Patroni trên node-1 **fencing/demote** nó (khởi động lại postgres ở chế độ standby read-only để tránh split-brain). Nhưng HikariCP của {{payment-api}} vẫn giữ **các connection cũ trỏ tới {{10.0.1.11}}** (VIP chưa kịp đổi hoặc connection pool chưa evict) và tiếp tục {{INSERT}} giao dịch → nhận lỗi {{ERROR: cannot execute INSERT in a read-only transaction}} (SQLSTATE 25006). Trong 90 giây, ~38% request thanh toán lỗi 500, một số giao dịch bị retry và **ghi trùng** vì không có idempotency key.

**Việc bạn có.** Bốn artifact: {{patronictl list}} trước/trong/sau failover, log Patroni, log ứng dụng (HikariCP + PSQLException), và cấu hình JDBC hiện tại. Hãy dựng lại trình tự failover, giải thích vì sao connection cũ lại ghi vào node read-only, và đề xuất cách sửa để không còn lỗi (multi-host + target_session_attrs, maxLifetime, retry idempotent).`,
  artifacts: [
    {
      name: 'patronictl-list.txt',
      lang: 'text',
      content: `-- (A) TRUOC failover, 2026-08-20 20:14:50 +07
+ Cluster: paygate-ha (7144523) ------+----+-----------+
| Member    | Host      | Role    | State     | TL | Lag in MB |
+-----------+-----------+---------+-----------+----+-----------+
| pg-node-1 | 10.0.1.11 | Leader  | running   |  1 |           |
| pg-node-2 | 10.0.1.12 | Replica | streaming |  1 |         0 |
| pg-node-3 | 10.0.1.13 | Replica | streaming |  1 |         0 |
+-----------+-----------+---------+-----------+----+-----------+

-- (B) TRONG/Sau failover, 2026-08-20 20:16:10 +07
+ Cluster: paygate-ha (7144523) ------+----+-----------+
| Member    | Host      | Role    | State     | TL | Lag in MB |
+-----------+-----------+---------+-----------+----+-----------+
| pg-node-1 | 10.0.1.11 | Replica | stopped   |  2 |         0 |
| pg-node-2 | 10.0.1.12 | Leader  | running   |  2 |           |
| pg-node-3 | 10.0.1.13 | Replica | streaming |  2 |         0 |
+-----------+-----------+---------+-----------+----+-----------+
-- pg-node-1 bi demote va restart (state = stopped), pg-node-2 len lam Leader (TL 1 -> 2).
-- VIP 10.0.1.11 van tro toi node-1 (chua doi kip) => app ghi vao node-1 dang read-only.`,
    },
    {
      name: 'patroni-log.txt',
      lang: 'text',
      content: `-- log Patroni tren pg-node-1 (10.0.1.11), timezone +07
2026-08-20 20:15:03.115 INFO: Could not access etcd: etcdserver: request timed out (leader lock renew that)
2026-08-20 20:15:13.228 WARN: Could not access etcd: etcdserver: request timed out
2026-08-20 20:15:23.441 ERROR: Patroni is not allowed to run: leader lock not available (etcd unreachable > ttl)
2026-08-20 20:15:23.512 INFO: Demoting self before removing leader lock / stopping postgres to avoid split-brain
2026-08-20 20:15:24.019 INFO: stopped PostgreSQL (pg_ctl restart as standby)
-- node-2 (leader moi) log:
2026-08-20 20:15:33.204 INFO: My leader lock has expired, trying to acquire it again (etcd)
2026-08-20 20:15:41.552 INFO: promoted self to leader by acquiring leader lock (pg_promote, timeline 2)
2026-08-20 20:15:41.884 INFO: cleared rewind state, became leader
-- node-1 khi het partition:
2026-08-20 20:15:28.900 INFO: Reconnected to etcd, cluster has a leader (node-2), demoting / restarting as standby (read-only)
2026-08-20 20:15:29.771 INFO: restarted PostgreSQL as read-only standby (recovery, pg_is_in_recovery = true)
-- Tom tat: node-1 bi fenced (demote + restart read-only), node-2 promote len Leader timeline 2.
-- Split-brain (2 primary cung ghi) KHONG xay ra nho co che fencing cua Patroni.`,
    },
    {
      name: 'app-payment-error.log',
      lang: 'text',
      content: `2026-08-20 20:15:44.221 INFO  [http-nio-8080-exec-31] c.p.payment.PaymentController : POST /api/v1/payments amount=1500000 orderId=ORD-88213
2026-08-20 20:15:44.235 DEBUG [http-nio-8080-exec-31] o.h.SQL : insert into payments (id,order_id,amount,status) values (?,?,?,?)
2026-08-20 20:15:44.251 ERROR [http-nio-8080-exec-31] c.p.payment.PaymentController : Failed to complete payment orderId=ORD-88213
org.postgresql.util.PSQLException: ERROR: cannot execute INSERT in a read-only transaction
  SQLState: 25006
  at org.postgresql.core.v3.QueryExecutorImpl.receiveErrorResponse(QueryExecutorImpl.java:2725)
  at com.zaxxer.hikari.pool.HikariPool.getConnection(HikariPool.java:197)
-- Connection dang dung: jdbc:postgresql://10.0.1.11:5432/paygate (VIP tro vao node-1 da demote)
2026-08-20 20:15:44.402 WARN  [http-nio-8080-exec-19] c.p.payment.PaymentRetryService : retry payment orderId=ORD-88213 attempt=1 (khong co idempotency key)
2026-08-20 20:15:45.118 ERROR [http-nio-8080-exec-19] c.p.payment.PaymentController : 500 orderId=ORD-88213 (read-only)
2026-08-20 20:15:46.330 INFO  [http-nio-8080-exec-44] c.p.payment.PaymentController : POST /api/v1/payments orderId=ORD-88213 (client retry) -> ghi lan 2
-- 20:15:44 - 20:17:10: ~38% request loi 500 "read-only transaction"; mot so order bi ghi trung do retry khong idempotent
-- VIP chi doi sang node-2 luc 20:17:12 (khi HAProxy healthcheck detect node-1 read-only) => 90s loi`,
    },
    {
      name: 'jdbc-config.txt',
      lang: 'text',
      content: `# application.yml (hien tai)
spring:
  datasource:
    url: jdbc:postgresql://10.0.1.11:5432/paygate
    hikari:
      maximum-pool-size: 30
      connection-timeout: 3000
      # KHONG co max-lifetime, KHONG co keepalive
# Ghi chu:
# - URL chi tro 1 host (VIP) => khi VIP doi cham hoac cu, connection cu van tro node-1 read-only.
# - max-lifetime khong dat (mac dinh 30 phut) => connection song lau, khong bi evict kip khi failover.
# - targetSessionAttrs khong dat => driver tra ve ca connection read-only.
# - Retry o tang ung dung khong kem idempotency key => retry/new client retry gay ghi trung giao dich.`,
    },
  ],
  questions: [
    'Dựng lại trình tự failover từ các artifact: node-1 mất gì, Patroni làm gì với node-1 và node-2, và vì sao KHÔNG có split-brain thật sự?',
    'Vì sao connection của HikariCP vẫn ghi vào node-1 và nhận lỗi 25006 read-only transaction? Vai trò của VIP, maxLifetime và targetSessionAttrs.',
    'Bạn sửa thế nào để failover không gây lỗi (cấu hình JDBC multi-host + target_session_attrs=read-write, maxLifetime, keepalive) và để retry không ghi trùng (idempotency key)?',
  ],
  hints: [
    'Đọc patronictl list: TL (timeline) tăng 1 -> 2, node-1 state = stopped (bị demote), node-2 thành Leader. Patroni fencing node-1 = restart read-only, nên không có 2 primary cùng ghi.',
    'Lỗi 25006 "cannot execute INSERT in a read-only transaction" nghĩa là app đang ghi vào node-1 (đã demote, pg_is_in_recovery = true). Nguyên nhân: URL chỉ 1 host (VIP), VIP đổi chậm, HikariCP giữ connection cũ, maxLifetime mặc định 30 phút không evict kịp.',
    'Sửa: URL multi-host jdbc:postgresql://node1,node2,node3/paygate?targetSessionAttrs=read-write (driver chỉ trả connection read-write, tự loại connection read-only); dat max-lifetime < ttl + timeout (ví dụ 20s) và keepaliveTime; retry idempotent theo orderId.',
  ],
  answer: `**Tóm tắt:** Khi primary {{pg-node-1}} mất mạng tới etcd 25 giây, Patroni **fencing** nó (demote + restart postgres ở chế độ **read-only standby**) và **promote {{pg-node-2}}** lên Leader (timeline 1 → 2) — nên **không có split-brain thật**. Nhưng {{payment-api}} kết nối qua **một VIP duy nhất** {{10.0.1.11}} trỏ vào node-1; HikariCP giữ **connection cũ** tới node-1 và tiếp tục {{INSERT}} khi node-1 đã read-only → lỗi **{{cannot execute INSERT in a read-only transaction}} (SQLSTATE 25006)**. VIP chỉ đổi sau 90 giây (HAProxy healthcheck), nên ~38% request lỗi và một số giao dịch **ghi trùng** do retry không idempotent. Sửa: JDBC **multi-host + {{targetSessionAttrs=read-write}}**, {{maxLifetime}} ngắn + {{keepaliveTime}}, và **retry idempotent theo orderId**.

### Kiến thức nền: Patroni, leader lock, fencing và read-only transaction
**Patroni** là công cụ quản lý tính sẵn sàng cao (HA) cho PostgreSQL: nó dùng một khoá phân tán trong **etcd** (khoá/values store — nơi lưu trạng thái cluster) để bầu ra **một Leader** duy nhất. Mọi node cố **gia hạn leader lock** mỗi {{loop_wait}} (10s); nếu không gia hạn được trong {{ttl}} (30s), etcd cho node khác **promote** (nâng cấp standby thành primary).

**Fencing** (hàng rào cách ly) là cơ chế chống **split-brain** (tình huống hai node cùng nghĩ mình là primary và cùng ghi → dữ liệu mâu thuẫn). Khi node-1 mất leader lock, Patroni **không cho nó chạy** nữa: nó **demote** (hạ cấp) và **restart postgres ở chế độ standby** ({{pg_is_in_recovery = true}}). Standby **không chấp nhận ghi** — mọi {{INSERT/UPDATE/DELETE}} ném lỗi **{{25006 cannot execute INSERT in a read-only transaction}}**.

**targetSessionAttrs** là tham số của driver pgjdbc: khi đặt {{targetSessionAttrs=read-write}}, driver **chỉ trả về connection có session ở chế độ read-write** (tức đang là primary). Connection trỏ tới node read-only sẽ bị **loại/đóng**, driver tự tìm host khác trong danh sách. Kết hợp **multi-host URL** ({{jdbc:postgresql://host1,host2,host3/db}}), client tự động chuyển sang primary mới mà không cần VIP.

Ví dụ đời thường: Patroni giống anh bảo vệ giữ một chiếc chìa khoá duy nhất (leader lock). Ai giữ chìa khoá mới được vào phòng ghi (primary). Khi anh A làm mất chìa khoá, anh B được cấp chìa mới; anh A bị đổi sang phòng chỉ-đọc (standby). Nhân viên (app) vẫn cầm bản đồ cũ trỏ phòng của A, cứ mang sổ đến ghi → bị bảo vệ chặn "phòng này chỉ đọc".

### Nguyên nhân gốc, từng bước
1. **20:15:03** node-1 mất kết nối etcd (partition một chiều). Patroni trên node-1 không gia hạn được leader lock.
2. **20:15:23** quá {{ttl=30s}}, Patroni node-1 tự **demote + restart postgres read-only** (fencing) để tránh split-brain.
3. **20:15:33–20:15:41** etcd thấy leader lock hết hạn, node-2 **promote** lên Leader, **timeline 1 → 2**.
4. **20:15:28** node-1 hết partition, kết nối lại etcd, thấy cluster đã có leader (node-2) → tiếp tục ở chế độ **read-only standby**.
5. **20:15:44** app vẫn dùng connection cũ tới {{10.0.1.11}} (VIP chưa đổi, HikariCP chưa evict, {{maxLifetime}} mặc định 30 phút) → {{INSERT}} vào node-1 read-only → **25006**.
6. VIP chỉ đổi lúc **20:17:12** (HAProxy healthcheck phát hiện node-1 read-only) → **90 giây lỗi**, ~38% request 500; retry không idempotency key → **ghi trùng** một số order.

### Dẫn chứng
- Artifact 1: TL **1 → 2**, {{pg-node-1}} state **stopped** (demote), {{pg-node-2}} **Leader**; VIP {{10.0.1.11}} vẫn trỏ node-1.
- Artifact 2: **"Demoting self ... to avoid split-brain"**, **"promoted self to leader ... timeline 2"**, **"restarted PostgreSQL as read-only standby (pg_is_in_recovery = true)"**.
- Artifact 3: **{{PSQLException: ERROR: cannot execute INSERT in a read-only transaction}}**, **SQLState 25006**, connection {{jdbc:postgresql://10.0.1.11:5432/paygate}}; retry **"khong co idempotency key"** → ghi lần 2.
- Artifact 4: URL **1 host**, **không** {{max-lifetime}}, **không** {{targetSessionAttrs}}.

### Cách sửa
**Ngắn hạn (cấu hình JDBC):**
~~~yaml
spring:
  datasource:
    url: jdbc:postgresql://10.0.1.11:5432,10.0.1.12:5432,10.0.1.13:5432/paygate?targetSessionAttrs=read-write
    hikari:
      maximum-pool-size: 30
      connection-timeout: 3000
      max-lifetime: 20000        # 20s < ttl 30s: connection bi evict truoc khi failover xong
      keepalive-time: 10000      # 10s: giu connection "song" va phat hien node chet som
~~~
- {{targetSessionAttrs=read-write}}: driver chỉ trả connection read-write; connection tới node-1 read-only bị loại ngay, request tự chuyển sang node-2 (primary mới).
- {{max-lifetime=20s}} + {{keepalive-time=10s}}: connection cũ bị recycle trước khi failover hoàn tất, không còn "connection treo" trỏ node đã demote.
- Bỏ phụ thuộc VIP: multi-host URL giúp client tự tìm primary, không chờ HAProxy đổi VIP 90 giây.

**Retry idempotent (chống ghi trùng):**
- Mỗi yêu cầu thanh toán mang **idempotency key** = {{orderId}} (hoặc UUID client sinh). Bảng {{payments}} có {{UNIQUE(order_id)}}; câu {{INSERT ... ON CONFLICT (order_id) DO NOTHING}} để retry không tạo bản ghi trùng.
- Chỉ retry các lỗi **tạm thời**: {{25006}} (read-only), {{08006}}/{{08003}} (connection), {{40001}} (serialization). Retry **toàn bộ giao dịch** với backoff + jitter, tối đa 3–5 lần; không retry lỗi nghiệp vụ (số dư không đủ...).

**Dài hạn:**
- **Healthcheck tốt hơn:** HAProxy/PgBouncer nên {{check}} bằng {{SELECT pg_is_in_recovery()}} để loại node read-only nhanh; hoặc dùng {{pgbouncer}} với {{server_reset_query}}.
- **Giảm ttl/loop_wait** có cân nhắc (ttl nhỏ → failover nhanh nhưng etcd nhạy jitter; 30s là mặc định hợp lý).
- **Test failover định kỳ** (game day) để đo thời gian app phục hồi; đặt SLO cho lỗi 25006 = 0 sau khi có targetSessionAttrs.
- **Đảm bảo idempotency toàn tuyến:** không chỉ DB mà cả cổng thanh toán ngoài (nếu đã trừ tiền nhưng app tưởng lỗi và retry → phải tra soát theo idempotency key).

### Lỗi hay gặp
- Dùng VIP đơn + không targetSessionAttrs: khi failover, connection cũ vẫn trỏ node read-only → 25006 hàng loạt.
- {{maxLifetime}} quá dài (mặc định 30 phút): connection không kịp evict, lỗi kéo dài.
- Retry không idempotency key: đổi lỗi read-only thành **lỗi mất tiền / ghi trùng** — tệ hơn nhiều.
- Nghĩ "failover là xong": app vẫn cần cấu hình để chịu được việc primary đổi liên tục.

### Trả lời mẫu khi phỏng vấn
"Failover Patroni lúc cao điểm: node-1 mất mạng tới etcd 25 giây, Patroni fencing nó (demote + restart read-only) và promote node-2 (timeline 1→2), nên không có split-brain thật. Nhưng app kết nối qua VIP đơn trỏ node-1, HikariCP giữ connection cũ, maxLifetime mặc định 30 phút không evict kịp, nên INSERT vào node-1 read-only lỗi 25006; VIP đổi sau 90 giây nên ~38% request lỗi và retry không idempotent gây ghi trùng. Tôi sửa: URL multi-host node1,node2,node3 với targetSessionAttrs=read-write để driver chỉ trả connection read-write và tự chuyển sang primary mới; đặt max-lifetime 20s và keepalive 10s; retry idempotent theo orderId với UNIQUE(order_id) + ON CONFLICT DO NOTHING; dài hạn healthcheck pg_is_in_recovery và game day failover."

> Senior tip: Trong kiến trúc Patroni, **failover là chuyện bình thường** — điều bạn phải thiết kế là **app chịu được primary đổi**. Ba lớp phòng thủ: (1) **multi-host + targetSessionAttrs=read-write** để không bao giờ ghi vào node read-only; (2) **maxLifetime < ttl** để connection cũ tự rụng trước khi failover xong; (3) **idempotency key** để retry không biến sự cố read-only thành mất tiền. Và nhớ: lỗi 25006 không phải bug của app — nó là **tín hiệu** cho biết bạn đang trỏ nhầm node; đừng retry mù quáng, hãy để driver tìm primary đúng.`,
  rubric: [
    'Dựng đúng trình tự: node-1 mất leader lock với etcd, Patroni demote + restart read-only (fencing), promote node-2 (timeline 1→2); nêu rõ vì sao KHÔNG có split-brain thật (fencing chặn node-1 ghi)',
    'Dẫn chứng đúng: patronictl TL 1→2 + node-1 stopped, log "Demoting self ... avoid split-brain" + "read-only standby (pg_is_in_recovery = true)", PSQLException 25006 read-only, URL 1 host, không max-lifetime/targetSessionAttrs',
    'Giải thích đúng vì sao connection cũ ghi vào node read-only: VIP đơn đổi chậm 90s, HikariCP giữ connection, maxLifetime mặc định 30 phút không evict, thiếu targetSessionAttrs',
    'Đề xuất sửa đúng: JDBC multi-host + targetSessionAttrs=read-write, max-lifetime < ttl + keepaliveTime, bỏ phụ thuộc VIP; retry idempotent theo orderId với UNIQUE + ON CONFLICT DO NOTHING, chỉ retry lỗi tạm thời (25006/08006/40001)',
    'Có dài hạn và monitoring: healthcheck pg_is_in_recovery, pgbouncer, game day failover, idempotency toàn tuyến, SLO lỗi 25006 = 0',
  ],
  tags: ['postgresql','patroni','failover','split-brain','fencing','read-only-transaction','hikari','pgjdbc','target-session-attrs','idempotency'],
},
{
  id: 'lab-sql-084',
  category: 'sql',
  title: 'Migration thêm cột NOT NULL DEFAULT + index trên bảng lớn gây lock queue hang, application timeout hàng loạt',
  level: 'senior',
  scenario: `**Bối cảnh.** Hệ thống quản lý đơn hàng **OrderFlow** (Spring Boot 3.2, Flyway, PostgreSQL 15.5, RDS 8 vCPU / 64 GB RAM). Bảng {{orders}} có **85 triệu dòng** (~22 GB heap + 8 GB index). Sprint vừa rồi cần thêm cột {{payment_method}} để hỗ trợ ví điện tử mới. Migration Flyway V45 chạy:
  ~~~sql
  ALTER TABLE orders ADD COLUMN payment_method VARCHAR(32) NOT NULL DEFAULT 'CASH';
  CREATE INDEX idx_orders_payment_method ON orders (payment_method);
  ~~~
  Migration chạy trong lúc ứng dụng đang tải cao (giờ cao điểm 19:00). Ứng dụng dùng HikariCP {{maximumPoolSize=40}}, connection timeout 3s, statement timeout 10s. Migration chạy **12 phút** rồi bị kill thủ công, nhưng sau đó **90% request** ứng dụng lỗi timeout (connection pool cạn kiệt). DBA phát hiện hàng trăm session bị chờ lock.
  **Việc bạn có.** Ba artifact: log PostgreSQL ghi lại migration, {{pg_locks}} tại thời điểm sự cố, và log ứng dụng. Hãy giải thích tại sao một ALTER TABLE + DEFAULT đơn giản lại gây lock queue, và cách deploy an toàn cho migration kiểu này.`,
  artifacts: [
    {
      name: 'postgresql-2026-10-15.log',
      lang: 'text',
      content: `2026-10-15 19:02:11.445 +07 [12456] LOG:  statement: ALTER TABLE orders ADD COLUMN payment_method VARCHAR(32) NOT NULL DEFAULT 'CASH';
2026-10-15 19:02:11.446 +07 [12456] LOG:  process 12456 acquired AccessExclusiveLock on orders after 0.002 ms
2026-10-15 19:02:11.447 +07 [12456] LOG:  duration: 0.003 ms  statement: ALTER TABLE orders ADD COLUMN payment_method VARCHAR(32) NOT NULL DEFAULT 'CASH';
-- ALTER TABLE ADD COLUMN NOT NULL DEFAULT O(1) (metadata-only, no table rewrite) on PostgreSQL 11+, completes instantly.
2026-10-15 19:02:11.501 +07 [12456] LOG:  statement: CREATE INDEX idx_orders_payment_method ON orders (payment_method);
2026-10-15 19:02:11.502 +07 [12456] LOG:  process 12456 acquired ShareLock on orders after 0.004 ms
2026-10-15 19:02:11.503 +07 [12456] LOG:  duration: 0.001 ms  statement: CREATE INDEX idx_orders_payment_method ON orders (payment_method);
-- INDEX BUILD STARTED (ShareLock held until build completes). Build time ~12 min on 85M rows.
2026-10-15 19:14:12.330 +07 [12456] LOG:  duration: 720000.000 ms  statement: CREATE INDEX idx_orders_payment_method ON orders (payment_method);
-- Index build finished, ShareLock released.
-- BUT by now hundreds of sessions are queued waiting for locks on orders.`,
    },
    {
      name: 'pg-locks.txt',
      lang: 'text',
      content: `-- 2026-10-15 19:10:00 +07 (while CREATE INDEX is running)
orderflow=# SELECT pid, mode, granted, locktype, relation::regclass, substring(query,1,80)
FROM pg_locks JOIN pg_stat_activity USING (pid)
WHERE relation = 'orders'::regclass AND pid <> pg_backend_pid()
ORDER BY granted, pid;
   pid  |       mode       | granted | locktype | relation |                substring
--------+------------------+---------+----------+----------+-----------------------------------------
  12456 | ShareLock        | t       | relation | orders   | CREATE INDEX idx_orders_payment_method...
  12457 | RowExclusiveLock | f       | relation | orders   | UPDATE orders SET status = $1 WHERE id = $2
  12458 | RowExclusiveLock | f       | relation | orders   | UPDATE orders SET status = $1 WHERE id = $2
  12459 | RowExclusiveLock | f       | relation | orders   | DELETE FROM orders WHERE id = $1
  12460 | RowExclusiveLock | f       | relation | orders   | INSERT INTO orders (...) VALUES (...)
  12461 | RowExclusiveLock | f       | relation | orders   | UPDATE orders SET total = $1 WHERE id = $2
  ...
  (312 similar rows, granted = f, mode = RowExclusiveLock)
  12770 | AccessShareLock  | t       | relation | orders   | SELECT * FROM orders WHERE id = $1
  12771 | AccessShareLock  | t       | relation | orders   | SELECT count(*) FROM orders WHERE user_id = $1
-- pid 12456 (CREATE INDEX) holds ShareLock (granted=t).
-- RowExclusiveLock (needed by UPDATE/DELETE/INSERT) conflicts with ShareLock -> BLOCKED (granted=f).
-- AccessShareLock (needed by plain SELECT) does NOT conflict with ShareLock -> GRANTED (granted=t).
-- So SELECT continues, but all writes (UPDATE/DELETE/INSERT) are blocked for 12 minutes.`,
    },
    {
      name: 'app-orderflow-timeout.log',
      lang: 'text',
      content: `2026-10-15 19:05:22.110 WARN  [HikariPool-1 housekeeper] com.zaxxer.hikari.pool.HikariPool : Pool HikariPool-1 - Thread starvation or clock leap detected (housekeeper delta=5s842ms).
2026-10-15 19:05:22.112 ERROR [http-nio-8080-exec-12] c.o.OrderController : GET /api/v1/orders/88213 -> 500 in 10002 ms
org.postgresql.util.PSQLException: ERROR: canceling statement due to statement timeout
  at org.postgresql.core.v3.QueryExecutorImpl.receiveErrorResponse(QueryExecutorImpl.java:2725)
2026-10-15 19:06:01.445 ERROR [http-nio-8080-exec-19] c.o.OrderController : GET /api/v1/orders/88214 -> 500 in 10001 ms
org.postgresql.util.PSQLException: ERROR: canceling statement due to statement timeout
2026-10-15 19:10:00.000 WARN  [HikariPool-1 housekeeper] com.zaxxer.hikari.pool.HikariPool : Pool HikariPool-1 - Thread starvation... (delta=4s210ms).
2026-10-15 19:10:05.112 WARN  [HikariPool-1 housekeeper] com.zaxxer.hikari.pool.HikariPool : Pool HikariPool-1 - Thread starvation... (delta=3s900ms).
2026-10-15 19:14:15.220 INFO  [HikariPool-1 housekeeper] com.zaxxer.hikari.pool.HikariPool : Pool HikariPool-1 - Fill pool failed, waiting for connection (timeout=30000).
-- Statement timeout 10s -> cac query bi cancel. Connection pool 40 connection deu bi treo cho lock -> pool can.
-- Sau khi CREATE INDEX xong 19:14:12, pool van can them 30s de fill lai (connection timeout 30s).`,
    },
  ],
  questions: [
    'Tại sao ALTER TABLE ADD COLUMN NOT NULL DEFAULT lại xong tức thì (metadata-only) nhưng CREATE INDEX lại gây hang 12 phút và chặn mọi ghi (UPDATE/DELETE/INSERT)? Giải thích cơ chế lock: ShareLock conflict với RowExclusiveLock, KHÔNG conflict với AccessShareLock (SELECT).',
    'Tại sao HikariCP pool 40 connection lại cạn kiệt hoàn toàn? Mối liên hệ giữa statement_timeout (10s), lock wait (chỉ ảnh hưởng ghi), và connection timeout (3s).',
    'Cách deploy migration này an toàn: CONCURRENTLY, pg_sleep, lock_timeout, chia nhỏ, chạy ngoài giờ, blue-green. So sánh CREATE INDEX vs CREATE INDEX CONCURRENTLY (trade-off).',
  ],
  hints: [
    'PostgreSQL 11+: ALTER TABLE ADD COLUMN NOT NULL DEFAULT là metadata-only (O(1)), không rewrite bảng. Nhưng CREATE INDEX (không CONCURRENTLY) lấy ShareLock trên bảng suốt quá trình build — ShareLock conflict với RowExclusiveLock (cần cho UPDATE/DELETE/INSERT), KHÔNG conflict với AccessShareLock (cần cho SELECT).',
    'CREATE INDEX CONCURRENTLY lấy ShareUpdateExclusiveLock (không conflict AccessShareLock/RowShareLock/RowExclusiveLock) nhưng build chậm hơn 2-3x, cần 2 pass quét bảng, và không thể chạy trong transaction (Flyway mặc định chạy trong transaction -> cần tắt transaction cho migration này).',
    'HikariCP 40 connection: các query ghi (UPDATE/DELETE/INSERT) bị chờ lock > 10s -> statement_timeout cancel -> connection trả về pool nhưng ngay lập tức query ghi mới vào -> lại chờ lock -> pool xoay tròn mà không làm được việc ghi. Lock wait không đếm vào statement_timeout ở một số phiên bản driver -> query treo mãi -> pool cạn. SELECT vẫn chạy bình thường.',
  ],
  answer: `**Tóm tắt:** Migration V45 chạy {{ALTER TABLE ADD COLUMN NOT NULL DEFAULT}} (metadata-only, xong tức thì) theo sau {{CREATE INDEX}} (không CONCURRENTLY) trên bảng 85M dòng. {{CREATE INDEX}} lấy **ShareLock** suốt ~12 phút build index. **ShareLock conflict với RowExclusiveLock** — mà mọi {{UPDATE/DELETE/INSERT}} của ứng dụng đều cần RowExclusiveLock. Hết 312 session ghi bị chờ lock. HikariCP 40 connection xoay tròn: query ghi chờ lock > statement_timeout (10s) bị cancel, connection trả pool, query ghi mới vào lại chờ lock -> **pool cạn kiệt cho ghi**, 90% request ghi timeout. **SELECT (AccessShareLock) KHÔNG bị chặn** vì không conflict với ShareLock. Sửa: dùng **CREATE INDEX CONCURRENTLY** (ShareUpdateExclusiveLock, không chặn đọc/ghi), tắt transaction Flyway cho migration này, đặt {{lock_timeout}} cho session migration, chạy ngoài giờ cao điểm, hoặc blue-green deploy.
### Kiến thức nền: Lock modes PostgreSQL và CREATE INDEX
PostgreSQL có hệ thống lock phân cấp. Các mode phổ biến và xung đột:
- **AccessShareLock**: {{SELECT}} (không FOR UPDATE/SHARE). Conflict với: AccessExclusiveLock.
- **RowShareLock**: {{SELECT ... FOR SHARE}}. Conflict với: ExclusiveLock, AccessExclusiveLock.
- **RowExclusiveLock**: {{INSERT/UPDATE/DELETE}}. Conflict với: **ShareLock**, ShareRowExclusiveLock, ExclusiveLock, AccessExclusiveLock.
- **ShareUpdateExclusiveLock**: {{CREATE INDEX CONCURRENTLY}}, {{VACUUM}}, {{ANALYZE}}. **Không conflict với AccessShareLock/RowShareLock/RowExclusiveLock** — đây là chìa khóa.
- **ShareLock**: {{CREATE INDEX}} (không CONCURRENTLY), {{CREATE TRIGGER}}. Conflict với: **RowExclusiveLock**, ShareUpdateExclusiveLock, ShareLock, ShareRowExclusiveLock, ExclusiveLock, AccessExclusiveLock → **KHÔNG conflict với AccessShareLock!**
- **AccessExclusiveLock**: {{ALTER TABLE}}, {{DROP TABLE}}, {{TRUNCATE}}, {{VACUUM FULL}}. Conflict với **TẤT CẢ**.

**CREATE INDEX** (không CONCURRENTLY) lấy **ShareLock** trên bảng **suốt quá trình build** (quét toàn bảng, sort, ghi index). Trên bảng 85M dòng, build kéo dài 12 phút -> ShareLock giữ 12 phút -> mọi RowExclusiveLock (UPDATE/DELETE/INSERT) **bị chặn hoàn toàn**. **AccessShareLock (SELECT) KHÔNG bị chặn**.

**CREATE INDEX CONCURRENTLY** lấy **ShareUpdateExclusiveLock** (chỉ conflict với ShareLock, ShareRowExclusiveLock, ExclusiveLock, AccessExclusiveLock) — **KHÔNG conflict AccessShareLock/RowShareLock/RowExclusiveLock**. Vậy ứng dụng tiếp tục SELECT/UPDATE/DELETE bình thường. Trade-off: build chậm hơn 2-3x (2 pass), cần 2 lần quét bảng, **không chạy được trong transaction** (Flyway mặc định bọc migration trong transaction -> phải config {{executeInTransaction=false}} cho migration này).

Ví dụ đời thường: CREATE INDEX giống "đóng cửa kho 12 phút để xếp lại kệ" — không ai **ghi** được (UPDATE/DELETE/INSERT), nhưng **đọc (SELECT) vẫn vào được**. CONCURRENTLY giống "xếp kệ khi kho vẫn mở, chậm hơn nhưng không chặn ai".
### Nguyên nhân gốc, từng bước
1. Migration Flyway V45 chạy lúc 19:02 (giờ cao điểm) trên bảng {{orders}} 85M dòng.
2. {{ALTER TABLE ADD COLUMN ... NOT NULL DEFAULT 'CASH'}}: PostgreSQL 11+ metadata-only, **xong ngay** (0.003 ms), không rewrite bảng.
3. {{CREATE INDEX idx_orders_payment_method ON orders (payment_method)}}: bắt đầu build, lấy **ShareLock** trên {{orders}}.
4. ShareLock **conflict với RowExclusiveLock** (cần cho UPDATE/DELETE/INSERT). Mọi query ghi ứng dụng bị **chặn** ở chờ lock. **SELECT (AccessShareLock) chạy bình thường**.
5. 12 phút sau (19:14) index build xong, ShareLock giải phóng. Nhưng lúc này pool HikariCP đã cạn cho ghi: 40 connection đều kẹt chờ lock -> statement_timeout 10s cancel -> connection trả pool -> query ghi mới vào lại chờ -> xoay tròn.
6. Ứng dụng log "Thread starvation", "canceling statement due to statement timeout", "Fill pool failed". 90% request ghi lỗi 500.

### Dẫn chứng
- Artifact 1: {{ALTER TABLE}} 0.003 ms (metadata-only). {{CREATE INDEX}} duration **720000 ms (12 phút)**, giữ ShareLock suốt lúc đó.
- Artifact 2: pid 12456 giữ **ShareLock (granted=t)**. 312 session khác xin **RowExclusiveLock (granted=f)** -> **chờ**. Các session SELECT xin **AccessShareLock (granted=t)** -> **được cấp**. Confirm ShareLock conflict RowExclusiveLock, KHÔNG conflict AccessShareLock.
- Artifact 3: HikariCP "Thread starvation", statement_timeout 10s cancel, pool fill failed 30s sau khi index xong.

### Cách sửa ngắn hạn (rollback migration, deploy lại an toàn)
1. Rollback migration: {{DROP INDEX idx_orders_payment_method; ALTER TABLE orders DROP COLUMN payment_method;}} (AccessExclusiveLock, chạy nhanh vì index đã xong, column metadata-only).
2. Deploy lại với **CREATE INDEX CONCURRENTLY**:
~~~sql
-- Migration Flyway V45_fixed
-- executeInTransaction=false (BẮT BUỘC vì CONCURRENTLY không chạy trong transaction)
ALTER TABLE orders ADD COLUMN payment_method VARCHAR(32) NOT NULL DEFAULT 'CASH';
CREATE INDEX CONCURRENTLY idx_orders_payment_method ON orders (payment_method);
~~~
3. Thêm {{SET lock_timeout = '5s';}} đầu migration để migration tự fail nhanh nếu không lấy được lock, tránh treo vô hạn.
4. Chạy migration **ngoài giờ cao điểm** (ví dụ 02:00 sáng) hoặc dùng **blue-green**: deploy code mới tương thích cả có và không có cột/index, migrate DB, rồi switch traffic.

### Cách sửa dài hạn
- **Quy tắc migration an toàn**: mọi {{CREATE INDEX}} trên bảng > 10M dòng **bắt buộc CONCURRENTLY**. Mọi {{ALTER TABLE}} có thể rewrite (ADD COLUMN NOT NULL DEFAULT giá trị không constant, TYPE đổi kiểu, SET NOT NULL trên cột có NULL) **phải chạy ngoài giờ hoặc có kế hoạch rollback**.
- **Flyway config**: migration dùng CONCURRENTLY đặt {{executeInTransaction=false}}. Có thể tách migration: file V45__add_column.sql (transaction mặc định), file V45.1__add_index_concurrently.sql ({{executeInTransaction=false}}).
- **Lock timeout**: đặt mặc định {{lock_timeout = '10s'}} cho user migration (ALTER ROLE migration_user SET lock_timeout = '10s';) để fail nhanh thay vì chặn app.
- **Giám sát**: alert khi có session chờ lock > 5s ({{pg_locks granted=false}}), dashboard migration đang chạy.
- **Blue-green / expand-contract**: schema change chia 2 bước (expand: thêm cột/index, deploy code dùng cột mới; contract: dọn cột cũ) để không downtime.

### Lỗi hay gặp
- Tưởng ALTER TABLE ADD COLUMN NOT NULL DEFAULT vẫn rewrite bảng (PostgreSQL < 11): thực tế 11+ metadata-only, an toàn.
- Dùng CREATE INDEX CONCURRENTLY nhưng quên {{executeInTransaction=false}} Flyway -> migration lỗi "CREATE INDEX CONCURRENTLY cannot run inside a transaction block".
- Chạy migration giờ cao điểm "vì nhanh xong": CREATE INDEX 12 phút chặn toàn bộ ghi.
- Không đặt lock_timeout: migration chờ lock vô hạn, app die im lặng.

### Trả lời mẫu khi phỏng vấn
"Migration thêm cột NOT NULL DEFAULT trên bảng 85M dòng: ALTER TABLE metadata-only xong ngay, nhưng CREATE INDEX (không CONCURRENTLY) lấy ShareLock 12 phút. ShareLock conflict RowExclusiveLock -> mọi UPDATE/DELETE/INSERT của app bị chặn (SELECT vẫn chạy). HikariCP 40 connection xoay tròn chờ lock > statement_timeout 10s bị cancel, pool cạn cho ghi, 90% request ghi timeout. Tôi rollback, deploy lại với CREATE INDEX CONCURRENTLY (ShareUpdateExclusiveLock, không chặn đọc/ghi), tắt transaction Flyway cho migration đó, đặt lock_timeout 5s, chạy ngoài giờ cao điểm. Dài hạn: quy tắc bắt buộc CONCURRENTLY cho index bảng lớn, tách migration, expand-contract pattern, alert chờ lock."

> Senior tip: **CREATE INDEX CONCURRENTLY là bắt buộc trên production** cho bảng lớn. Chi phí: build chậm 2-3x, không chạy trong transaction, index có thể bị "invalid" nếu build fail (phải drop tạo lại). Nhưng trade-off đó **rẻ hơn rất nhiều so với 12 phút app down cho ghi**. Luôn test migration trên staging với dữ liệu production-scale (pg_dump --schema-only + generate data) để đo thời gian lock. Và nhớ: ALTER TABLE ADD COLUMN NOT NULL DEFAULT an toàn (metadata-only) CHỈ KHI default là hằng số — nếu default là function (như {{gen_random_uuid()}}) hoặc expression, PostgreSQL VẪN PHẢI REWRITE TOÀN BỘ BẢNG.`,
  rubric: [
    'Chỉ ra đúng: ALTER TABLE ADD COLUMN NOT NULL DEFAULT (metadata-only, O(1)) an toàn, nhưng CREATE INDEX (không CONCURRENTLY) lấy ShareLock conflict RowExclusiveLock -> chặn toàn bộ query ghi (UPDATE/DELETE/INSERT), SELECT (AccessShareLock) KHÔNG bị chặn',
    'Dẫn chứng đúng: log CREATE INDEX 720000 ms, pg_locks ShareLock granted=t vs 312 RowExclusiveLock granted=f (và AccessShareLock granted=t), HikariCP thread starvation + statement_timeout cancel + pool exhausted cho ghi',
    'Giải thích đúng cơ chế lock: ShareLock conflict RowExclusiveLock, KHÔNG conflict AccessShareLock; CONCURRENTLY dùng ShareUpdateExclusiveLock KHÔNG conflict AccessShareLock/RowShareLock/RowExclusiveLock',
    'Đề xuất sửa đúng: CREATE INDEX CONCURRENTLY + executeInTransaction=false Flyway, lock_timeout, chạy ngoài giờ/blue-green, rollback plan',
    'Có trade-off CONCURRENTLY (chậm 2-3x, 2 pass, không trong transaction, có thể invalid) và lưu ý ALTER TABLE rewrite khi default không phải constant',
  ],
  tags: ['postgresql','migration','flyway','create-index','concurrently','sharelock','accesssharelock','lock-timeout','hikari','blue-green'],
},
{
  id: 'lab-sql-085',
  category: 'sql',
  title: 'Connection storm sau deploy: pods × pool > max_connections, PostgreSQL từ chối kết nối mới, app cascade failure',
  level: 'senior',
  scenario: `**Bối cảnh.** Hệ thống **ShopAPI** (Spring Boot 3.3, HikariCP) deploy trên **Kubernetes (EKS)** với **HorizontalPodAutoscaler (HPA)**. Cấu hình: mỗi pod HikariCP {{maximumPoolSize=25}}, {{connectionTimeout=3000ms}}, {{maxLifetime=1800000ms (30 phút)}}. PostgreSQL 15.4 trên RDS {{db.t3.xlarge (4 vCPU, 16 GB RAM)}}, {{max_connections=400}} (mặc định RDS cho instance class này), {{superuser_reserved_connections=3}}. HPA: min 8 pods, max 50 pods, scale-up khi CPU > 70%.
  Deploy v2.4.0 lúc 10:00. Code mới thêm một endpoint {{/api/v1/reports/heavy}} chạy câu query chậm (full scan bảng {{products}} 12M dòng, không index phù hợp). Traffic tăng đột biến 10:15 do chiến dịch marketing. HPA scale từ 8 lên **38 pods** trong 6 phút. **38 pods × 25 connections = 950 connections** yêu cầu, vượt xa **max_connections=400**. PostgreSQL từ chối kết nối mới: {{FATAL: remaining connection slots are reserved for non-replication superuser connections}}. App lỗi cascade: connection pool cạn, thread starvation, circuit breaker mở, HPA tiếp tục scale thêm pod (vì CPU app cao do retry) -> vòng luẩn quẩn.
  **Việc bạn có.** Ba artifact: log PostgreSQL, log HikariCP/app, và HPA events. Hãy tính toán ngưỡng an toàn, giải thích vòng luẩn quẩn, và đề xuất cấu hình HikariCP + PostgreSQL + HPA để không tái diễn.`,
  artifacts: [
    {
      name: 'postgresql-2026-11-10.log',
      lang: 'text',
      content: `2026-11-10 10:16:12.441 +07 [23456] FATAL:  remaining connection slots are reserved for non-replication superuser connections
2026-11-10 10:16:12.442 +07 [23457] FATAL:  remaining connection slots are reserved for non-replication superuser connections
2026-11-10 10:16:12.443 +07 [23458] FATAL:  remaining connection slots are reserved for non-replication superuser connections
... (hàng trăm dòng FATAL trong 5 phút)
2026-11-10 10:16:15.112 +07 [23456] LOG:  could not receive data from client: Connection reset by peer
-- max_connections = 400. superuser_reserved_connections = 3. Slot user = 397.
-- 38 pods x 25 = 950 connection mong muon. Chi 397 duoc chap nhan. Con lai 553 connection bi FATAL.
-- Moi connection bi FATAL -> HikariCP retry (connectionTimeout 3s) -> tao them connection moi -> FATAL tiep -> vong luon.`,
    },
    {
      name: 'app-shopapi-hikari.log',
      lang: 'text',
      content: `2026-11-10 10:16:10.221 WARN  [HikariPool-1 housekeeper] com.zaxxer.hikari.pool.HikariPool : Pool HikariPool-1 - Thread starvation or clock leap detected (housekeeper delta=8s214ms).
2026-11-10 10:16:10.223 ERROR [http-nio-8080-exec-12] c.s.ReportController : GET /api/v1/reports/heavy -> 500 in 30005 ms
java.sql.SQLTransientConnectionException: HikariPool-1 - Connection is not available, request timed out after 3001ms.
  at com.zaxxer.hikari.pool.HikariPool.getConnection(HikariPool.java:197)
2026-11-10 10:16:10.225 ERROR [http-nio-8080-exec-19] c.s.ReportController : GET /api/v1/reports/heavy -> 500 in 30004 ms
java.sql.SQLTransientConnectionException: HikariPool-1 - Connection is not available, request timed out after 3001ms.
2026-11-10 10:16:12.550 WARN  [HikariPool-1 housekeeper] com.zaxxer.hikari.pool.HikariPool : Pool HikariPool-1 - Fill pool failed, waiting for connection (timeout=30000).
-- Mỗi pod: pool 25, connectionTimeout 3s. Khi PostgreSQL FATAL, getConnection() throw exception sau 3s.
-- Request timeout 30s (Spring MVC default) -> thread treo 30s -> thread pool Tomcat cạn -> 503.
-- Circuit breaker (Resilience4j) mở sau 50% lỗi 5xx -> tat endpoint heavy -> nhung cac endpoint khac cung dung pool chung -> ca app die.
2026-11-10 10:16:20.112 INFO  [k8s-hpa-controller] HorizontalPodAutoscaler shopapi scaled from 38 to 42 (CPU 85%).
-- HPA xem CPU app cao (do retry, thread starvation) -> scale them pod -> them connection -> POSTGRESQL FATAL nhieu hon.`,
    },
    {
      name: 'hpa-events.txt',
      lang: 'text',
      content: `-- kubectl describe hpa shopapi
Events:
  Type    Reason             Age   From                       Message
  ----    ------             ----  ----                       -------
  Normal  SuccessfulScaleUp  8m    horizontal-pod-autoscaler  New size: 12
  Normal  SuccessfulScaleUp  6m    horizontal-pod-autoscaler  New size: 18
  Normal  SuccessfulScaleUp  4m    horizontal-pod-autoscaler  New size: 26
  Normal  SuccessfulScaleUp  2m    horizontal-pod-autoscaler  New size: 38
  Normal  SuccessfulScaleUp  1m    horizontal-pod-autoscaler  New size: 42
  Normal  SuccessfulScaleUp  30s   horizontal-pod-autoscaler  New size: 48
  Normal  SuccessfulScaleUp  10s   horizontal-pod-autoscaler  New size: 50 (MAX)
-- HPA scale 8 -> 50 pods trong 8 phut. Moi pod 25 connection = 1250 connection mong muon.
-- max_connections 400 -> chi 397 user slot. Over-provision 3x.
-- Khong co connection pooling (PgBouncer) o giua.`,
    },
  ],
  questions: [
    'Tính toán: max_connections=400, superuser_reserved=3 → slot user=397. Mỗi pod pool=25. Số pod tối đa an toàn = ? Tại sao 38 pods (950 connections) gây FATAL ngay lập tức?',
    'Vẽ vòng luẩn quẩn: HPA scale-up -> nhiều pod -> nhiều connection -> PostgreSQL FATAL -> HikariCP retry/timeout -> thread starvation -> CPU app cao -> HPA scale-up tiếp. Tại sao circuit breaker không chặn được?',
    'Đề xuất cấu hình an toàn: HikariCP pool size, maxLifetime, PgBouncer (mode transaction/statement), PostgreSQL max_connections, HPA maxReplicas, resource limits. Công thức tính pool size cho mỗi pod.',
  ],
  hints: [
    'Slot user = max_connections - superuser_reserved_connections = 400 - 3 = 397. Pod tối đa an toàn = floor(397 / 25) = 15 pods (nếu không dùng PgBouncer). 38 pods = 950 connections yêu cầu -> 2.4x quá tải.',
    'Vòng luẩn quẩn: HPA scale -> pods -> connections -> FATAL -> HikariCP getConnection timeout (3s) -> request thread block 30s -> Tomcat thread pool exhausted -> CPU cao (context switch, GC) -> HPA thấy CPU > 70% -> scale thêm -> FATAL nhiều hơn. Circuit breaker chỉ chặn endpoint heavy, nhưng pool chung cho tất cả endpoint -> app whole down.',
    'Công thức an toàn: pool_size_per_pod = (max_connections - superuser_reserved - headroom) / max_pods. Headroom 10-20% cho migration, admin, monitoring. Với max_connections=400, max_pods=50 -> pool_size <= (400-3-40)/50 = 7. Hoặc dùng PgBouncer (transaction mode) -> pool 25/pod -> PgBouncer 400 -> PostgreSQL 100 connections.',
  ],
  answer: `**Tóm tắt:** PostgreSQL {{max_connections=400}}, {{superuser_reserved_connections=3}} -> **397 slot cho user**. Mỗi pod HikariCP {{maximumPoolSize=25}}. **Pod tối đa an toàn = 397 / 25 = 15 pods** (không có PgBouncer). HPA scale từ 8 lên **38 pods** (950 connections) -> **2.4x vượt giới hạn** -> PostgreSQL ném **FATAL: remaining connection slots reserved for superuser**. HikariCP retry (connectionTimeout 3s) -> request thread block 30s -> Tomcat thread pool cạn -> CPU app cao -> HPA thấy CPU > 70% -> **scale thêm pod** -> FATAL nhiều hơn -> **vòng luẩn quẩn**. Circuit breaker chỉ tắt endpoint heavy, nhưng pool chung -> cả app down. Sửa: giảm pool size/pod (≤7), thêm **PgBouncer transaction mode** (pool 25/pod -> PgBouncer 400 -> PG 100), đặt HPA maxReplicas ≤ 15 (không PgBouncer) hoặc ≤ 50 (có PgBouncer), tăng max_connections RDS (scale instance), resource limits CPU/memory cho pod.
### Kiến thức nền: Connection pooling, max_connections, và HPA loop
**max_connections** PostgreSQL: số kết nối đồng thời tối đa. Mỗi connection tốn ~1-2 MB RAM (process/thread) + overhead. RDS mặc định: db.t3.xlarge = 400, db.r6g.xlarge = 1000, db.r6g.2xlarge = 2000. **superuser_reserved_connections** (mặc định 3) dành cho admin/superuser — khi connection đạt {{max_connections - superuser_reserved}}, user thường bị **FATAL**.

**HikariCP** là pool phía client (mỗi pod). {{maximumPoolSize}} = số connection tối đa mỗi pod giữ. Tổng connection = pods × pool_size. Nếu vượt max_connections -> FATAL.

**PgBouncer** là connection pooler phía server (giữa app và PG). 3 chế độ:
- **Session pooling**: 1 client connection = 1 PG connection (giống HikariCP, không tiết kiệm slot PG).
- **Transaction pooling** (khuyên dùng): client giữ connection PgBouncer, nhưng PG connection chỉ mượn trong transaction -> **nhiều client chia sẻ ít PG connection**. Hiệu quả khi transaction ngắn.
- **Statement pooling**:PG connection mượn cho 1 statement -> phù hợp autocommit.

**HPA (HorizontalPodAutoscaler)** scale dựa trên metric (CPU, memory, custom). Nếu app bị chờ DB -> thread block -> CPU có thể **cao do context switch/GC** chứ không phải làm việc hữu ích -> HPA hiểu nhầm là cần scale thêm -> **positive feedback loop**.

Ví dụ đời thường: Nhà hàng (PostgreSQL) có 400 chỗ ngồi. Mỗi đoàn khách (pod) mang theo 25 ghế dự trữ (HikariCP pool). 15 đoàn = 375 ghế -> vừa. 38 đoàn = 950 ghế -> bảo vệ cản cổng (FATAL). Khách chờ cổng (retry) -> tắc đường -> quản lý (HPA) thấy tắc -> gọi thêm đoàn -> càng tắc.

### Nguyên nhân gốc, từng bước
1. Deploy v2.4.0 thêm endpoint {{/reports/heavy}} (query chậm, full scan).
2. 10:15 traffic tăng (marketing). Endpoint heavy chạy lâu (30s+), giữ connection pool lâu.
3. HPA thấy CPU app > 70% (do thread block, GC, context switch) -> scale 8 -> 38 pods trong 6 phút.
4. 38 pods × 25 = **950 connection** yêu cầu. PostgreSQL chỉ cho **397 user slot** -> **FATAL** cho ~553 connection.
5. HikariCP {{connectionTimeout=3s}}: getConnection() ném exception sau 3s. Spring MVC request timeout 30s -> thread Tomcat treo 30s.
6. Tomcat thread pool (mặc định 200) cạn kiệt -> request mới nhận 503. CPU app tăng do GC, context switch hàng trăm thread block.
7. HPA thấy CPU 85% -> **scale tiếp 38 -> 50 pods** (maxReplicas=50). Connection yêu cầu 1250 -> FATAL nhiều hơn.
8. Circuit breaker (Resilience4j) mở cho endpoint heavy (50% lỗi 5xx) -> tắt endpoint heavy. Nhưng **pool HikariCP chung cho tất cả endpoint** -> endpoint bình thường cũng không lấy được connection -> **cả app down**.

### Dẫn chứng
- Artifact 1: {{FATAL: remaining connection slots reserved for non-replication superuser connections}} lặp hàng trăm lần. {{max_connections=400}}, {{superuser_reserved=3}} -> 397 slot.
- Artifact 2: HikariCP "Thread starvation", "Connection is not available, request timed out after 3001ms", "Fill pool failed". Circuit breaker log (không có trong artifact nhưng ngữ cảnh: chỉ chặn heavy).
- Artifact 3: HPA scale 8 -> 50 pods trong 8 phút. Không có PgBouncer. Pod 38 = 950 connections (2.4x over).

### Cách sửa ngắn hạn (trong ngày)
1. **Giảm HikariCP pool size** ngay trên config map / env var (rolling restart pods):
~~~yaml
# Tính toán: max_connections=400, headroom 40 (admin, monitoring, migration), max_pods=50
# pool_size = (400 - 3 - 40) / 50 = 7
spring:
  datasource:
    hikari:
      maximum-pool-size: 7      # Giảm từ 25 xuống 7
      minimum-idle: 3
      max-lifetime: 600000      # 10 phút: connection cũ nhanh rụng, giảm leak
      idle-timeout: 300000      # 5 phút
      connection-timeout: 5000  # Tăng một chút để tránh storm retry
~~~
2. **Tạm dừng HPA** hoặc hạ {{maxReplicas=15}} (pod an toàn không PgBouncer):
~~~bash
kubectl patch hpa shopapi -p '{"spec":{"maxReplicas":15}}'
~~~
3. **Tăng max_connections RDS** (nếu instance class cho phép): modify parameter group {{max_connections=1000}} (cần reboot) hoặc upgrade instance class (db.r6g.xlarge -> 1000 connections).
4. **Khắc phục endpoint heavy**: thêm index cho query, hoặc tắt endpoint đó (feature flag) cho đến khi fix xong.

### Cách sửa dài hạn (kiến trúc bền vững)
1. **PgBouncer transaction mode** (bắt buộc cho K8s + HPA):
   - Deploy PgBouncer (Deployment 3 replica, Service ClusterIP).
   - Config: {{pool_mode=transaction}}, {{max_client_conn=10000}}, {{default_pool_size=100}}, {{max_db_connections=400}} (hoặc 300 để headroom).
   - App trỏ tới PgBouncer (port 6432) thay vì PG trực tiếp. HikariCP pool size/pod có thể giữ 25 (local pool), nhưng PgBouncer multiplex -> PG chỉ thấy ~100-200 connection thực.
   - Lưu ý: **transaction pooling yêu cầu không dùng prepared statement giữ session state** (SET, TEMP TABLE, advisory lock, CURSOR). Spring Boot/Hibernate mặc định dùng prepared statement -> cần {{hikari.data-source-properties.prepareThreshold=0}} hoặc config PgBouncer {{prepare_threshold=0}}.

2. **Công thức tính pool size an toàn** (có PgBouncer):
   - PG max_connections = 400. PgBouncer max_db_connections = 300 (headroom 100).
   - Mỗi pod HikariCP maxPoolSize = 25 (local, không chạm PG trực tiếp).
   - PgBouncer default_pool_size = 100 (tổng connection thực tới PG).
   - Max pods = 50 -> an toàn.

3. **HPA config thông minh**:
   - Không scale trên CPU thuần túy khi app bị chờ DB. Dùng **custom metric**: HTTP latency p99, DB connection pool usage (HikariCP exposes {{HikariPoolMXBean}}), hoặc queue length.
   - {{behavior.scaleUp.stabilizationWindowSeconds=300}} (5 phút) để tránh scale quá nhanh.
   - {{maxReplicas}} gắn liền với công thức connection: maxReplicas = floor((max_connections - headroom) / pool_size_per_pod) nếu không PgBouncer.

4. **Resource limits cho pod**: {{requests.cpu=500m, limits.cpu=2000m, requests.memory=1Gi, limits.memory=2Gi}} -> tránh pod OOM khi thread storm, và HPA có metric chính xác.

5. **Chaos engineering**: test connection storm định kỳ (kubectl scale deployment shopapi --replicas=50) để đo ngưỡng thực tế.

### Lỗi hay gặp
- Tính pool size = max_connections / max_pods mà quên **superuser_reserved** và **headroom** (admin, migration, monitoring, PgBouncer).
- Dùng PgBouncer **session pooling** -> không tiết kiệm slot PG (1 client = 1 PG connection).
- HPA scale trên CPU khi app bị chờ DB -> CPU cao do block/GC chứ không phải load thật -> scale thêm -> sập nặng hơn.
- Không đặt {{maxLifetime}} / {{idleTimeout}} -> connection rò rỉ (leak) -> pool cạn dần.
- Circuit breaker ở endpoint level nhưng pool chia sẻ -> một endpoint sập kéo whole app.

### Trả lời mẫu khi phỏng vấn
"Deploy v2.4.0 thêm endpoint heavy query. Traffic tăng, HPA scale 8->38 pods. Mỗi pod HikariCP pool 25 -> 950 connection yêu cầu. PostgreSQL max_connections=400, superuser_reserved=3 -> 397 slot user. Vượt 2.4x -> FATAL 'remaining connection slots reserved for superuser'. HikariCP retry 3s -> request thread block 30s -> Tomcat thread pool cạn -> CPU cao -> HPA thấy CPU 85% -> scale tiếp 50 pods -> vòng luẩn quẩn. Circuit breaker chỉ tắt endpoint heavy nhưng pool chung -> cả app down. Tôi fix: giảm pool size/pod xuống 7 (an toàn 15 pods), thêm PgBouncer transaction mode (multiplex 25/pod -> 100 PG connection), HPA maxReplicas gắn với công thức connection, custom metric latency thay CPU, resource limits pod. Công thức: pool_size = (max_connections - superuser_reserved - headroom) / max_pods."

> Senior tip: **Connection pool sizing là toán học, không phải đoán mò**. Công thức: {{pool_size_per_pod = (max_connections - superuser_reserved - headroom) / max_pods}}. Headroom 10-20% (40-80 connection) cho admin, migration, monitoring, PgBouncer. Nếu pool_size_per_pod < 5 -> **bắt buộc dùng PgBouncer transaction mode**. Và **HPA không bao giờ scale trên CPU khi app phụ thuộc DB** — CPU cao lúc đó là "giả" (thread block/GC). Dùng custom metric: pool usage, HTTP latency, queue depth. Một sự cố connection storm thường bắt đầu từ **một query chậm mới deploy** giữ connection lâu -> pool cạn -> HPA scale -> storm. Luôn load-test query mới trước khi deploy production.`,
  rubric: [
    'Tính đúng: max_connections=400, superuser_reserved=3 -> 397 slot user. Pod an toàn = floor(397/25)=15 (không PgBouncer). 38 pods = 950 connections -> 2.4x over -> FATAL',
    'Mô tả đúng vòng luẩn quẩn: HPA scale -> pods -> connections -> FATAL -> HikariCP timeout -> thread block -> CPU cao (GC/context switch) -> HPA scale tiếp -> FATAL nhiều hơn. Circuit breaker chỉ chặn endpoint heavy, pool chung -> whole app down',
    'Đề xuất đúng: giảm pool size/pod (≤7), PgBouncer transaction mode (multiplex), HPA maxReplicas gắn công thức connection, custom metric (latency/pool usage) thay CPU, resource limits, maxLifetime/idleTimeout',
    'Có công thức pool size an toàn có/không PgBouncer, giải thích transaction pooling vs session pooling, lưu ý prepared statement với PgBouncer',
    'Có bước khắc phục ngay (giảm pool, pause HPA, fix query heavy) và dài hạn (PgBouncer, HPA behavior, chaos test)',
  ],
  tags: ['postgresql','max-connections','hikari','kubernetes','hpa','pgbouncer','connection-pool','connection-storm','cascade-failure','transaction-pooling'],
},
  {
  id: 'lab-sql-086',
  category: 'sql',
  title: 'ALTER TABLE giờ cao điểm: AccessExclusiveLock treo API, hàng trăm query xếp hàng',
  level: 'senior',
  scenario: `**Bối cảnh.** Hệ thống **ShopAPI** (Spring Boot 3.3, HikariCP) trên PostgreSQL 15.4. Lúc 14:00 traffic cao điểm. DBA chạy migration: {{ALTER TABLE orders ADD COLUMN discount_code VARCHAR(32)}} (không NOT NULL, không default). Migration này cần **AccessExclusiveLock** trên bảng orders. PG phải đợi mọi transaction đang chạy xong mới cấp lock. Nhưng có traffic liên tục -> migration chờ. Khi migration đang chờ lock, **mọi query mới trên orders cũng xếp hàng sau migration** (vì lock queue FIFO) -> lock convoy. App thấy connection timeout, API 500. pg_locks cho thấy AccessExclusiveLock granted=false, và hàng trăm AccessShareLock/RowExclusiveLock đang chờ. Sửa: lock_timeout, migration an toàn (cột nullable, CREATE INDEX CONCURRENTLY, expand/contract pattern).`,
  artifacts: [
    {
      name: 'pg_locks-snapshot.txt',
      lang: 'text',
      content: `-- SELECT pid, mode, granted, waitstart FROM pg_locks WHERE relation = 'orders'::regclass ORDER BY granted, waitstart;
 pid   |           mode            | granted |           waitstart
-------+---------------------------+---------+-------------------------------
  1234 | AccessExclusiveLock       | f       | 2026-11-10 14:02:05.123+07
  5678 | AccessShareLock           | t       |
  5679 | AccessShareLock           | t       |
  ... (200 AccessShareLock granted trước migration)
  9001 | RowExclusiveLock          | f       | 2026-11-10 14:02:06.456+07
  9002 | RowExclusiveLock          | f       | 2026-11-10 14:02:06.457+07
  ... (300 RowExclusiveLock chờ sau migration)
-- Migration pid 1234 đang chờ AccessExclusiveLock (granted=false).
-- 200 connection đã có AccessShareLock (granted=true) đang chạy query dài.
-- 300 connection mới bị block sau migration (FIFO lock queue) -> lock convoy.
-- pg_stat_activity: migration query 'ALTER TABLE orders ADD COLUMN discount_code VARCHAR(32)' state=active, wait_event_type=Lock.
`,
    },
    {
      name: 'app-hikari.log',
      lang: 'text',
      content: `2026-11-10 14:02:10.112 ERROR [http-nio-8080-exec-42] c.s.OrderController : GET /api/v1/orders/123 -> 500 in 30012 ms
java.sql.SQLTransientConnectionException: HikariPool-1 - Connection is not available, request timed out after 30000ms.
2026-11-10 14:02:10.113 ERROR [http-nio-8080-exec-43] c.s.OrderController : POST /api/v1/orders -> 500 in 30011 ms
java.sql.SQLTransientConnectionException: HikariPool-1 - Connection is not available, request timed out after 30000ms.
-- connectionTimeout=30000ms. Khi lock convoy, query orders treo vô thời hạn -> HikariCP không có connection trả về -> timeout.
-- Circuit breaker mở cho endpoint orders -> toàn bộ shop die.
`,
    },
  ],
  questions: [
    'Giải thích lock convoy: vì sao migration chờ lock làm cho query mới cũng bị block, dù migration chưa giữ lock?',
    'Tính toán: 200 connection granted AccessShareLock, 300 connection chờ. Nếu mỗi connection giữ lock 1s, migration phải chờ bao lâu? Nếu traffic liên tục, migration có bao giờ chạy được không?',
    'Đề xuất migration an toàn: lock_timeout, statement_timeout, cột nullable, CREATE INDEX CONCURRENTLY, expand/contract pattern. Viết lại migration để không lock convoy.',
  ],
  hints: [
    'PostgreSQL lock queue FIFO: khi migration yêu cầu AccessExclusiveLock (mạnh nhất), nó đứng sau các lock đang granted. Nhưng các lock mới yêu cầu yếu hơn cũng xếp sau migration -> migration block tất cả lock mới. Đây là lock convoy.',
    'Migration chờ 200 connection × 1s = 200s nếu traffic dừng. Nhưng traffic liên tục -> connection mới liên tục granted AccessShareLock -> migration chờ mãi (starvation). Lock_timeout nhỏ (ví dụ 2s) làm migration tự hủy thay vì treo.',
    'Migration an toàn: (1) SET lock_timeout = 2s; (2) ALTER TABLE ADD COLUMN nullable (không default -> không rewrite table, lock ngắn); (3) CREATE INDEX CONCURRENTLY (không block write); (4) Backfill data theo batch; (5) ALTER COLUMN SET NOT NULL (validate constraint); (6) Drop column cũ ở migration sau.',
  ],
  answer: `**Tóm tắt:** Migration {{ALTER TABLE orders ADD COLUMN}} cần **AccessExclusiveLock** (lock mạnh nhất, block mọi truy cập). PG lock queue là FIFO: migration đứng sau transaction đang chạy, và các query mới cũng xếp sau migration -> **lock convoy**: migration chưa giữ lock nhưng đã block toàn bộ traffic mới. Sửa: {{lock_timeout}} nhỏ (2-5s) để migration tự hủy nếu không lấy được lock; cột nullable không default (không rewrite table); {{CREATE INDEX CONCURRENTLY}}; expand/contract pattern; chạy migration giờ thấp điểm hoặc với retry/backoff.

### Kiến thức nền: PostgreSQL lock và lock convoy
PostgreSQL dùng **MVCC** + **lock** để đồng bộ. Lock có nhiều mức: AccessShareLock (SELECT), RowExclusiveLock (INSERT/UPDATE/DELETE), AccessExclusiveLock (DDL: ALTER, DROP, TRUNCATE). **AccessExclusiveLock** xung đột với mọi lock khác -> cần chờ tất cả transaction đang chạy xong. Lock queue là **FIFO** theo thời điểm yêu cầu. Khi một lock mạnh (AccessExclusive) đang chờ, các lock yếu hơn đến sau **cũng phải chờ** lock mạnh đó (để tránh starvation lock mạnh). Kết quả: migration chưa giữ lock nhưng đã block traffic mới -> **lock convoy** (đám đông chờ cùng lúc).

Ví dụ đời thường: Cửa ra vào (bảng orders) cho phép nhiều người đi qua (AccessShareLock). Một người muốn đóng cửa sửa chữa (AccessExclusiveLock) phải đợi người đang đi qua xong, và đứng trước cửa. Người đến sau cũng phải đứng sau người sửa cửa -> dù sửa cửa chưa bắt đầu, cửa đã bị tắc. Đây là lock convoy.

### Nguyên nhân gốc, từng bước
1. 14:00 traffic cao. DBA chạy migration ALTER TABLE orders ADD COLUMN discount_code VARCHAR(32).
2. Migration yêu cầu AccessExclusiveLock. PG thấy 200 transaction đang giữ AccessShareLock -> migration wait.
3. Traffic mới tiếp tục gửi SELECT/INSERT orders -> yêu cầu AccessShareLock/RowExclusiveLock -> xếp sau migration (FIFO).
4. Migration chờ 200 transaction × thời gian query (1s) = 200s. Nhưng traffic liên tục -> transaction mới liên tục granted trước migration? Không, vì migration đang chờ, transaction mới xếp sau migration -> **không có transaction mới được granted** -> migration chờ mãi (starvation) cho đến khi traffic giảm.
5. App: query orders treo vô thời hạn -> HikariCP connection timeout 30s -> 500. Circuit breaker mở -> shop die.

### Dẫn chứng
- Artifact 1: pg_locks cho thấy AccessExclusiveLock pid 1234 granted=false, waitstart 14:02:05. 200 AccessShareLock granted=true. 300 RowExclusiveLock granted=false, waitstart sau migration.
- Artifact 2: App HikariCP timeout 30s, OrderController 500.

### Cách sửa ngắn hạn (trong ngày)
1. **Dừng migration** (kill pid 1234): {{SELECT pg_cancel_backend(1234);}} hoặc {{pg_terminate_backend(1234);}}. Lock queue giải phóng -> traffic khôi phục.
2. **Đặt lock_timeout** cho session migration: {{SET lock_timeout = '2s';}} -> migration tự hủy nếu không lấy được lock trong 2s, thay vì treo vô thời hạn.
3. **Chạy migration giờ thấp điểm** (02:00-04:00) hoặc dùng retry/backoff: thử mỗi 30s, tối đa 10 lần.
4. **statement_timeout** cho app: {{SET statement_timeout = '5s';}} để query treo tự hủy, tránh connection leak.

### Cách sửa dài hạn (migration an toàn)
1. **Cột nullable, không default**: {{ALTER TABLE orders ADD COLUMN discount_code VARCHAR(32);}} (nullable) -> PG không rewrite table -> lock AccessExclusive chỉ vài ms. Nếu có default NOT NULL -> PG rewrite toàn bộ table -> lock lâu.
2. **CREATE INDEX CONCURRENTLY**: tạo index không block write. {{CREATE INDEX CONCURRENTLY idx_orders_discount ON orders(discount_code);}}. Lưu ý: không chạy trong transaction block.
3. **Expand/contract pattern** (zero-downtime):
   - Migration 1 (expand): ADD COLUMN nullable.
   - Deploy app v1: ghi cả column cũ và mới (dual write).
   - Backfill data theo batch: {{UPDATE orders SET discount_code = ... WHERE id BETWEEN x AND y;}} (mỗi batch 1000 rows, commit).
   - Migration 2: ADD NOT NULL constraint (VALIDATE).
   - Deploy app v2: chỉ ghi column mới.
   - Migration 3 (contract): DROP COLUMN cũ.
4. **Công cụ**: Flyway/Liquibase với lock_timeout, pg_repack (PostgreSQL) cho thay đổi lớn.

### Lỗi hay gặp
- Chạy migration trong giờ cao điểm không lock_timeout -> lock convoy -> toàn bộ app die.
- ADD COLUMN với default NOT NULL trên bảng lớn -> PG rewrite table -> lock AccessExclusive lâu.
- CREATE INDEX (không CONCURRENTLY) -> block write.
- Không backfill theo batch -> lock table lâu, replication lag.
- Giả sử migration "nhanh" vì bảng nhỏ ở dev, nhưng production bảng 100M rows -> lock lâu.

### Trả lời mẫu khi phỏng vấn
"Migration ALTER TABLE orders ADD COLUMN cần AccessExclusiveLock. PG lock queue FIFO: migration đứng sau transaction đang chạy, và query mới cũng xếp sau migration -> lock convoy: migration chưa giữ lock nhưng block toàn bộ traffic. 200 connection granted AccessShareLock đang chạy query 1s -> migration chờ 200s, traffic liên tục -> starvation -> app connection timeout 30s -> 500. Sửa: lock_timeout 2s cho migration; cột nullable không default (không rewrite table); CREATE INDEX CONCURRENTLY; expand/contract pattern; chạy giờ thấp điểm. Công cụ: Flyway với lock_timeout, pg_repack cho thay đổi lớn."

> Senior tip: **Lock convoy là "sát thủ thầm lặng" của migration production.** Migration không cần giữ lock lâu mới gây outage — chỉ cần **đứng trong queue** là đã block traffic mới. Luôn đặt {{lock_timeout}} (2-5s) cho DDL; nếu không lấy được lock trong timeout, hủy và retry sau. Quy tắc vàng: **DDL trên bảng hot phải hoàn thành trong < 1 giây** (cột nullable không default, index CONCURRENTLY). Mọi thay đổi lớn dùng expand/contract + backfill theo batch. Và luôn test migration trên bản copy production (pg_dump + restore) để đo thời gian lock thực tế.`,
  rubric: [
    'Giải thích đúng lock convoy: migration chờ AccessExclusiveLock, lock queue FIFO làm query mới cũng bị block dù migration chưa giữ lock',
    'Tính toán đúng: 200 connection × 1s = 200s chờ; traffic liên tục -> starvation; lock_timeout nhỏ giúp migration tự hủy',
    'Đề xuất đúng: lock_timeout, statement_timeout, cột nullable không default, CREATE INDEX CONCURRENTLY, expand/contract, backfill theo batch, giờ thấp điểm',
    'Có artifact pg_locks với lock mode/granted/waitstart và app HikariCP timeout',
    'Có lưu ý CREATE INDEX CONCURRENTLY không trong transaction, và công cụ Flyway/pg_repack',
  ],
  tags: ['postgresql','lock','access-exclusive-lock','lock-convoy','migration','lock-timeout','create-index-concurrently','expand-contract','ddl'],
},

  {
  id: 'lab-sql-087',
  category: 'sql',
  title: 'Query chậm do OR giữa 2 cột: Seq Scan dù có 2 index, sửa UNION ALL',
  level: 'senior',
  scenario: `**Bối cảnh.** Hệ thống **ShopAPI** có bảng users (id, email, phone, status). Có 2 index: idx_users_email (email), idx_users_phone (phone). Query tìm user theo email hoặc phone: {{SELECT * FROM users WHERE email = $1 OR phone = $2}}. Planner chọn **Seq Scan** với Filter (email = $1 OR phone = $2) dù có 2 index. Bảng 5M rows -> query 800ms. EXPLAIN ANALYZE cho thấy Seq Scan, Rows Removed by Filter ~4.99M. Sửa: UNION ALL (2 index scan) hoặc để planner dùng BitmapOr, đo lại. So sánh thời gian và trade-off.`,
  artifacts: [
    {
      name: 'explain-before.txt',
      lang: 'text',
      content: `EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM users WHERE email = 'a@x.com' OR phone = '0900000001';
                                                          QUERY PLAN
------------------------------------------------------------------------------------------------------------------------
 Seq Scan on users  (cost=0.00..180234.56 rows=1 width=128) (actual time=812.345..812.347 rows=1 loops=1)
   Filter: ((email = 'a@x.com'::text) OR (phone = '0900000001'::text))
   Rows Removed by Filter: 4999999
   Buffers: shared hit=12000 read=98000
 Planning Time: 0.123 ms
 Execution Time: 812.456 ms
-- Bảng 5M rows. Seq Scan đọc toàn bộ bảng -> 812ms.
-- Có 2 index: idx_users_email, idx_users_phone. Nhưng planner không dùng vì OR giữa 2 cột khác nhau -> không thể dùng 1 index duy nhất.
-- Rows Removed by Filter: 4.999M -> gần như toàn bộ bảng bị lọc bỏ.
`,
    },
    {
      name: 'explain-union-all.txt',
      lang: 'text',
      content: `EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM users WHERE email = 'a@x.com'
UNION ALL
SELECT * FROM users WHERE phone = '0900000001' AND email IS DISTINCT FROM 'a@x.com';
                                                          QUERY PLAN
------------------------------------------------------------------------------------------------------------------------
 Append  (cost=0.43..16.89 rows=2 width=128) (actual time=0.045..0.052 rows=1 loops=1)
   ->  Index Scan using idx_users_email on users  (cost=0.43..8.45 rows=1 width=128) (actual time=0.023..0.023 rows=1 loops=1)
         Index Cond: (email = 'a@x.com'::text)
   ->  Index Scan using idx_users_phone on users  (cost=0.43..8.44 rows=1 width=128) (actual time=0.029..0.029 rows=0 loops=1)
         Index Cond: (phone = '0900000001'::text)
         Filter: (email IS DISTINCT FROM 'a@x.com'::text)
 Buffers: shared hit=8
 Planning Time: 0.234 ms
 Execution Time: 0.053 ms
-- UNION ALL: 2 index scan -> 0.053ms (nhanh 15000x).
-- Điều kiện email IS DISTINCT FROM ở branch 2 để tránh duplicate nếu cùng 1 row khớp cả 2.
`,
    },
    {
      name: 'explain-bitmapor.txt',
      lang: 'text',
      content: `-- Alternative: planner có thể dùng BitmapOr nếu enable_bitmapscan=on (mặc định on).
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM users WHERE email = 'a@x.com' OR phone = '0900000001';
                                                          QUERY PLAN
------------------------------------------------------------------------------------------------------------------------
 Bitmap Heap Scan on users  (cost=8.88..16.90 rows=2 width=128) (actual time=0.067..0.068 rows=1 loops=1)
   Recheck Cond: ((email = 'a@x.com'::text) OR (phone = '0900000001'::text))
   Heap Blocks: exact=1
   ->  BitmapOr  (cost=8.88..8.88 rows=2 width=0) (actual time=0.060..0.060 rows=2 loops=1)
         ->  Bitmap Index Scan on idx_users_email  (cost=0.00..4.44 rows=1 width=0) (actual time=0.028..0.028 rows=1 loops=1)
               Index Cond: (email = 'a@x.com'::text)
         ->  Bitmap Index Scan on idx_users_phone  (cost=0.00..4.44 rows=1 width=0) (actual time=0.032..0.032 rows=1 loops=1)
               Index Cond: (phone = '0900000001'::text)
 Buffers: shared hit=6
 Planning Time: 0.156 ms
 Execution Time: 0.069 ms
-- Planner tự chọn BitmapOr khi statistics tốt và cost ước tính thấp.
-- Nếu không tự chọn, có thể SET enable_seqscan=off để ép (chỉ để test, không production).
`,
    },
  ],
  questions: [
    'Vì sao planner chọn Seq Scan dù có 2 index? Giải thích OR giữa 2 cột khác nhau và giới hạn của B-tree index.',
    'So sánh 3 plan: Seq Scan 812ms vs UNION ALL 0.053ms vs BitmapOr 0.069ms. Khi nào planner tự chọn BitmapOr, khi nào phải viết UNION ALL?',
    'Đo lại: EXPLAIN ANALYZE trước/sau, buffers, rows. Trade-off: UNION ALL vs BitmapOr (duplicate handling, plan stability, maintainability).',
  ],
  hints: [
    'B-tree index chỉ tối ưu cho điều kiện trên một cột (hoặc composite index theo thứ tự). OR giữa 2 cột khác nhau không thể dùng 1 index duy nhất -> planner fallback Seq Scan nếu ước tính selectivity thấp hoặc statistics chưa cập nhật.',
    'BitmapOr: planner tự gộp 2 Bitmap Index Scan thành BitmapOr rồi Bitmap Heap Scan. Thường tự chọn khi statistics tốt và cost ước tính thấp. Nếu không, viết UNION ALL để ép dùng index.',
    'UNION ALL branch 2 cần điều kiện loại trừ duplicate: AND email IS DISTINCT FROM $1 (hoặc AND (email <> $1 OR email IS NULL)) để tránh trả cùng 1 row 2 lần khi email và phone khớp cùng user.',
  ],
  answer: `**Tóm tắt:** Query {{WHERE email = $1 OR phone = $2}} không dùng được 1 B-tree index duy nhất (vì OR giữa 2 cột khác nhau). Planner fallback **Seq Scan** trên 5M rows -> 812ms. Sửa: (1) viết lại thành **UNION ALL** của 2 index scan (0.053ms, nhanh 15000x) với điều kiện loại trừ duplicate; hoặc (2) để planner tự chọn **BitmapOr** (0.069ms) bằng statistics tốt. Luôn đo lại bằng EXPLAIN (ANALYZE, BUFFERS).

### Kiến thức nền: B-tree index, OR, và BitmapOr
**B-tree index** tối ưu cho điều kiện trên **một cột** (hoặc composite index theo thứ tự cột). Khi query có OR giữa 2 cột khác nhau (email OR phone), không có 1 index duy nhất thỏa cả 2 điều kiện -> planner phải chọn: (a) Seq Scan đọc toàn bộ bảng, hoặc (b) BitmapOr: scan 2 index riêng, gộp bitmap, rồi đọc heap. PostgreSQL có thể tự chọn BitmapOr nếu statistics tốt. Nếu không, phải viết UNION ALL để ép dùng index.

Ví dụ đời thường: Danh bạ điện thoại có 2 cuốn: một theo tên (email), một theo số (phone). Tìm "người tên A hoặc số B" -> không thể tra 1 cuốn alone; hoặc tra cả 2 cuốn rồi gộp (BitmapOr), hoặc tra từng cuốn rồi hợp (UNION ALL). Nếu cuốn quá lớn, tra toàn bộ (Seq Scan) có thể "rẻ" hơn theo ước tính planner.

### Nguyên nhân gốc, từng bước
1. Bảng users 5M rows. Index idx_users_email, idx_users_phone tồn tại.
2. Query WHERE email = $1 OR phone = $2. Planner đánh giá: dùng index email -> chỉ lọc email, phải scan thêm phone (không có index phone trong điều kiện AND) -> không đủ. Dùng index phone tương tự. BitmapOr -> cost ước tính cao hơn Seq Scan (do random I/O) -> chọn Seq Scan.
3. Seq Scan đọc 5M rows, filter 4.999M -> 812ms, buffers 98000 read.
4. Root cause: OR giữa 2 cột khác nhau + statistics/cost model favor Seq Scan.

### Dẫn chứng
- Artifact 1: EXPLAIN Seq Scan, Filter (email OR phone), Rows Removed by Filter 4999999, Execution Time 812.456 ms.
- Artifact 2: UNION ALL 2 index scan, Execution Time 0.053 ms.
- Artifact 3: BitmapOr, Execution Time 0.069 ms.

### Cách sửa
1. **UNION ALL** (ổn định, ép dùng index):
~~~sql
SELECT * FROM users WHERE email = $1
UNION ALL
SELECT * FROM users WHERE phone = $2 AND email IS DISTINCT FROM $1;
~~~
   Branch 2 có điều kiện email IS DISTINCT FROM $1 để tránh duplicate khi cùng 1 row khớp cả 2.
2. **BitmapOr** (để planner tự chọn): ANALYZE users; cập nhật statistics. Nếu không tự chọn, test với SET enable_seqscan=off (chỉ debug). Production không nên ép.
3. **Composite index** không giúp OR (vì thứ tự cột cố định). Có thể tạo index trên (email, phone) nhưng chỉ tối ưu AND, không OR.
4. **Full-text / trigram** nếu tìm kiếm tự do: pg_trgm GIN index cho email/phone LIKE.
5. **Đo lại**: EXPLAIN (ANALYZE, BUFFERS) trước/sau; so sánh Execution Time, Buffers, Rows Removed.

### Trade-off
- UNION ALL: plan ổn định, luôn dùng index, nhưng code dài hơn, phải xử lý duplicate.
- BitmapOr: code ngắn, planner tự quyết, nhưng plan có thể thay đổi theo statistics/data distribution; cần ANALYZE định kỳ.
- Seq Scan: đôi khi nhanh hơn nếu bảng nhỏ hoặc selectivity cao (trả về nhiều rows). Không phải lúc nào cũng xấu.

### Lỗi hay gặp
- Giả sử "có index là nhanh" — planner không dùng index nếu cost ước tính cao.
- Viết UNION (không ALL) -> sort + dedup -> chậm. Dùng UNION ALL + điều kiện loại trừ duplicate.
- Quên ANALYZE sau khi thêm index/data lớn -> statistics cũ -> plan sai.
- SET enable_seqscan=off trong production -> plan ép index có thể chậm hơn Seq Scan cho query trả về nhiều rows.

### Trả lời mẫu khi phỏng vấn
"Query WHERE email = $1 OR phone = $2 không dùng được 1 B-tree index vì OR giữa 2 cột khác nhau. Planner chọn Seq Scan trên 5M rows -> 812ms. Sửa: UNION ALL của 2 index scan (0.053ms) với điều kiện email IS DISTINCT FROM ở branch 2 để tránh duplicate; hoặc để planner tự chọn BitmapOr (0.069ms) bằng ANALYZE. Đo lại bằng EXPLAIN (ANALYZE, BUFFERS). Trade-off: UNION ALL ổn định nhưng code dài; BitmapOr ngắn nhưng phụ thuộc statistics."

> Senior tip: **OR giữa 2 cột khác nhau là "kẻ thù" của B-tree index.** PostgreSQL không thể dùng 1 index cho OR cross-column. 2 giải pháp: (1) viết lại UNION ALL (ổn định, ép index, phải xử lý duplicate); (2) để planner tự chọn BitmapOr (cần statistics tốt). Luôn đo bằng EXPLAIN (ANALYZE, BUFFERS) — đừng đoán. Và nhớ: **Seq Scan không phải lúc nào cũng xấu** — với bảng nhỏ hoặc query trả về nhiều rows, Seq Scan có thể nhanh hơn index scan (random I/O). Quyết định dựa trên số liệu, không phải "có index = nhanh".`,
  rubric: [
    'Giải thích đúng: OR giữa 2 cột khác nhau không dùng được 1 B-tree index -> planner fallback Seq Scan',
    'So sánh đúng 3 plan: Seq Scan 812ms vs UNION ALL 0.053ms vs BitmapOr 0.069ms, với buffers và rows',
    'UNION ALL có điều kiện loại trừ duplicate (email IS DISTINCT FROM) để tránh trả cùng 1 row 2 lần',
    'BitmapOr: planner tự chọn khi statistics tốt; SET enable_seqscan=off chỉ debug',
    'Có trade-off UNION ALL vs BitmapOr vs Seq Scan, và lưu ý ANALYZE định kỳ',
  ],
  tags: ['postgresql','query-plan','explain','or-condition','index','bitmapor','union-all','seq-scan','btree'],
},

  {
  id: 'lab-sql-088',
  category: 'sql',
  title: 'Ép kiểu ngầm phá chỉ mục composite (phone, status): cột phone bigint so với tham số numeric',
  level: 'senior',
  scenario: `**Bối cảnh.** Hệ thống chăm sóc khách hàng **CareHub** (Spring Boot 3.3, PostgreSQL 15.6 trên RDS). Bảng {{customers}} có 5 triệu dòng, chỉ mục composite {{idx_customers_phone_status}} trên {{(phone, status)}} với {{phone}} kiểu {{bigint}} (thiết kế cũ: lưu số điện thoại dạng số) và {{status}} kiểu {{varchar(20)}}. API tra cứu khách hàng theo số điện thoại và trạng thái: {{SELECT * FROM customers WHERE phone = $1 AND status = 'active'}}. Tham số {{phone}} gửi từ hệ thống kế toán cũ dưới dạng {{BigDecimal}} (kiểu {{numeric}}, do số điện thoại bị parse thành số thập phân rồi bind bằng {{setBigDecimal}}). Latency từ 15 ms lên **2,4 giây** trong giờ cao điểm, CPU RDS 92%.`,
  artifacts: [
    {
      name: 'explain-before.txt',
      lang: 'text',
      content: `EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM customers WHERE phone = 84901234567.0 AND status = 'active';
                                                           QUERY PLAN
------------------------------------------------------------------------------------------------------------------------
 Seq Scan on customers  (cost=0.00..145234.50 rows=1 width=210) (actual time=12.340..2412.560 rows=1 loops=1)
   Filter: (((phone)::numeric = 84901234567::numeric) AND ((status)::text = 'active'::text))
   Rows Removed by Filter: 4999999
   Buffers: shared hit=125000 read=85000
 Planning Time: 0.234 ms
 Execution Time: 2412.678 ms
-- Bảng 5 triệu dòng. Seq Scan đọc toàn bộ bảng -> 2,4 giây.
-- Chỉ mục composite idx_customers_phone_status (phone, status) TỒN TẠI nhưng không được dùng.
-- Vì cột phone (bigint) bị ép ngầm sang numeric, biểu thức (phone)::numeric không khớp chỉ mục B-tree trên phone (bigint).
-- Cast bigint -> numeric là implicit, chiều ngược numeric -> bigint chỉ là assignment, nên planner chọn ép cột lên numeric.
-- Toàn bộ chỉ mục composite bị bỏ qua, không chỉ cột phone.`,
    },
    {
      name: 'explain-after.txt',
      lang: 'text',
      content: `EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM customers WHERE phone = 84901234567::bigint AND status = 'active';
                                                           QUERY PLAN
------------------------------------------------------------------------------------------------------------------------
 Index Scan using idx_customers_phone_status on customers  (cost=0.43..8.45 rows=1 width=210) (actual time=0.018..0.021 rows=1 loops=1)
   Index Cond: ((phone = 84901234567::bigint) AND (status = 'active'::text))
   Buffers: shared hit=4
 Planning Time: 0.156 ms
 Execution Time: 0.027 ms
-- Sau khi bind/cast tham số về bigint: Index Scan, 0,027 ms (nhanh ~90.000x).
-- Chỉ mục composite được dùng hoàn toàn, chỉ đọc 4 trang buffer.`,
    },
    {
      name: 'schema-and-index.txt',
      lang: 'text',
      content: `carehub=# \d customers
                                               Table "public.customers"
      Column  |           Type           | Collation | Nullable | Default
 ------------+--------------------------+-----------+----------+---------
  id         | bigint                   |           | not null | generated always as identity
  phone      | bigint                   |           |          |
  status     | varchar(20)              |           |          |
  name       | varchar(100)             |           |          |
  created_at | timestamp without time zone |           |          |
 Indexes:
    "customers_pkey" PRIMARY KEY, btree (id)
    "idx_customers_phone_status" btree (phone, status)
-- Chỉ mục composite trên (phone, status). phone là cột đầu tiên, kiểu bigint.
-- Truy vấn WHERE phone = ? AND status = 'active' có thể dùng chỉ mục này nếu tham số cùng kiểu bigint, không bị ép ngầm sang numeric.`,
    },
  ],
  questions: [
    'Vì sao chỉ mục composite (phone, status) không được dùng dù câu SQL có điều kiện status = ? và có chỉ mục? Chỉ ra chính xác dòng trong EXPLAIN chứng minh cột phone đã bị ép kiểu.',
    'Vì sao "ép kiểu ngầm" xảy ra nếu dev không viết cast trong SQL? Giải thích cơ chế ép kiểu bigint → numeric khi tham số là numeric (BigDecimal).',
    'Sửa thế nào và xác nhận bằng EXPLAIN ANALYZE? Tại sao cast ở vế tham số (::bigint) không phá chỉ mục nhưng cast ở vế cột lại phá?',
  ],
  hints: [
    'PostgreSQL không có toán tử bigint = numeric trực tiếp. Cast bigint -> numeric là implicit, còn numeric -> bigint chỉ là assignment, nên planner chèn cast ngầm lên CỘT: (phone)::numeric = $1. Biểu thức này khác cột phone thuần, nên chỉ mục B-tree trên phone không khớp.',
    'Khi cột dẫn đầu (phone) của chỉ mục composite bị bọc biểu thức, toàn bộ chỉ mục composite bị bỏ qua — PostgreSQL không thể dùng phần phone của chỉ mục để duyệt, cũng không thể dùng phần status.',
    'Cast ở vế tham số: phone = $1::bigint hoặc WHERE phone = CAST($1 AS bigint). Chỉ cast một giá trị (hằng số), không biến đổi cột → chỉ mục vẫn dùng được.',
  ],
  answer: `**Tóm tắt:** Truy vấn {{WHERE phone = $1 AND status = 'active'}} trên bảng {{customers}} 5 triệu dòng, cột {{phone}} kiểu {{bigint}} nhưng tham số gửi dưới dạng {{BigDecimal}} ({{numeric}}). PostgreSQL **ép kiểu ngầm cột phone** (bigint → numeric) thành biểu thức {{(phone)::numeric = 84901234567::numeric}}, thấy rõ trong dòng {{Filter}} của EXPLAIN. Khi cột bị bọc biểu thức, chỉ mục B-tree trên {{phone}} không khớp → chỉ mục composite {{idx_customers_phone_status}} bị bỏ qua hoàn toàn → **Seq Scan** 5 triệu dòng, 2,4 giây. Sửa: bind tham số đúng kiểu {{bigint}} ({{Long}}/{{setLong}}), hoặc cast ở **vế tham số** {{phone = $1::bigint}}. Cast ở vế tham số chỉ ép giá trị đầu vào, không biến đổi cột → chỉ mục dùng được lại, truy vấn 0,027 ms (nhanh ~90.000x).

### Kiến thức nền: implicit cast và chỉ mục composite
**Ép kiểu ngầm (implicit cast)** là PostgreSQL tự động chuyển kiểu dữ liệu để so sánh hai giá trị khác kiểu, mà dev không viết rõ trong SQL. Khi cột là {{bigint}} và tham số là {{numeric}}, chỉ có cast {{bigint -> numeric}} là implicit (chiều ngược {{numeric -> bigint}} chỉ là assignment), nên PostgreSQL chọn ép cột về numeric → biểu thức {{(phone)::numeric}}. Chỉ mục B-tree lưu giá trị thô kiểu {{bigint}}, biểu thức {{(phone)::numeric}} là biểu thức khác → chỉ mục không khớp. Lưu ý chiều ngược lại không hề đối xứng: cột {{varchar}} so với tham số số thì PostgreSQL báo lỗi "operator does not exist", chứ không tự ép cột chữ sang số.

Với **chỉ mục composite (phone, status)**, cột {{phone}} là cột dẫn đầu. Khi cột dẫn đầu bị bọc biểu thức (ép kiểu hoặc hàm), PostgreSQL không thể dùng bất kỳ phần nào của chỉ mục composite — không duyệt được theo phone, cũng không lọc được theo status trong chỉ mục. Đây khác với chỉ mục đơn: ngay cả chỉ mục đơn trên phone cũng bị bỏ qua khi cột bị ép kiểu.

Ví dụ đời thường: Sách chỉ mục thư viện có 2 cột: (tên tác giả, tên sách). Bạn tìm "tác giả = A hoặc tác giả có mã số = 123" — nếu mã số tác giả là số và tên tác giả là chữ, bạn không thể tra cuốn chỉ mục theo tên tác giả vì điều kiện đã đổi kiểu. Toàn bộ cuốn chỉ mục bị bỏ qua, bạn phải quyển quyển kiểm tra (Seq Scan).

### Nguyên nhân gốc, từng bước
1. Hệ thống kế toán cũ gửi số điện thoại dưới dạng {{BigDecimal}} (ví dụ 84901234567.0) qua JDBC bằng {{setBigDecimal}}.
2. Hibernate/JDBC bind tham số kiểu {{numeric}} vào câu {{WHERE phone = $1 AND status = 'active'}}.
3. PostgreSQL không có toán tử {{bigint = numeric}} trực tiếp; cast {{bigint -> numeric}} là implicit còn chiều ngược chỉ là assignment, nên planner áp dụng **ép kiểu ngầm**: chuyển cột {{phone}} (bigint) sang {{numeric}} → biểu thức {{(phone)::numeric = $1}}.
4. Biểu thức {{(phone)::numeric}} khác cột {{phone}} thuần → chỉ mục B-tree trên {{phone}} không khớp.
5. Vì {{phone}} là cột dẫn đầu của chỉ mục composite {{idx_customers_phone_status}}, toàn bộ chỉ mục bị bỏ qua. PostgreSQL chọn **Seq Scan** đọc 5 triệu dòng.
6. Lọc 4.999.999 dòng, Execution Time 2,412 ms, buffers 85.000 trang đọc từ đĩa.

### Dẫn chứng
- Artifact 1 (trước sửa): EXPLAIN cho **Seq Scan on customers**, dòng {{Filter: (((phone)::numeric = 84901234567::numeric) AND ((status)::text = 'active'::text))}}, {{Rows Removed by Filter: 4999999}}, {{Execution Time: 2412.678 ms}}. Chỉ mục {{idx_customers_phone_status}} tồn tại nhưng không xuất hiện trong plan.
- Artifact 2 (sau sửa): bind/cast tham số về bigint → **Index Scan using idx_customers_phone_status**, {{Execution Time: 0.027 ms}}, chỉ 4 buffer hit.
- Artifact 3: schema chỉ mục {{idx_customers_phone_status}} btree (phone, status), cột phone kiểu {{bigint}}.

### Cách sửa
1. **Bind tham số đúng kiểu bigint/Long** (khuyên dùng): Entity field phone kiểu {{Long}} (hoặc JDBC {{setLong}}), thay cho {{BigDecimal}}. Hai vế cùng kiểu bigint → không còn ép kiểu ngầm → chỉ mục dùng được ngay.
2. **Nếu không sửa được entity**: cast ở vế tham số:
   ~~~sql
   SELECT * FROM customers WHERE phone = $1::bigint AND status = 'active';
   ~~~
   hoặc {{WHERE phone = CAST($1 AS bigint)}}. Cast chỉ ép giá trị tham số (một hằng số), không biến đổi cột → chỉ mục B-tree vẫn khớp.
3. **Không ép kiểu ở vế cột**: không viết {{WHERE phone::numeric = $1}} hay {{WHERE CAST(phone AS numeric) = $1}} — điều này vẫn phá chỉ mục.
4. **Kiểm tra lại**: EXPLAIN (ANALYZE, BUFFERS) trước/sau, so sánh Execution Time, Buffers, Rows Removed. Kích hoạt {{auto_explain}} hoặc {{pg_stat_statements}} để phát hiện sớm các câu có implicit cast.

### Lỗi hay gặp
- Giả sử "có chỉ mục composite là đủ" — chỉ mục không được dùng nếu cột dẫn đầu bị ép kiểu/hàm.
- Cast ở vế cột (phone::numeric) để "vá" lỗi — vẫn phá chỉ mục vì biến đổi cột.
- Quên kiểm tra kiểu tham số từ hệ thống kế toán cũ (BigDecimal/numeric) vs kiểu cột (bigint).
- Dùng literal numeric có phần thập phân trong SQL thay vì tham số bind đúng kiểu: {{WHERE phone = 84901234567.0}} cũng gây implicit cast tương tự (literal nguyên thuần {{84901234567}} vừa trong bigint thì không).

### Trả lời mẫu khi phỏng vấn
"Truy vấn WHERE phone = $1 AND status = 'active' trên bảng customers 5 triệu dòng, cột phone bigint, chỉ mục composite (phone, status) không được dùng vì tham số phone gửi dưới dạng BigDecimal (numeric). PostgreSQL ép kiểu ngầm cột phone (bigint → numeric), biểu thức (phone)::numeric không khớp chỉ mục B-tree, toàn bộ chỉ mục composite bị bỏ qua → Seq Scan 2,4 giây. Dẫn chứng: EXPLAIN có dòng Filter ((phone)::numeric = ...). Sửa: bind tham số đúng kiểu Long/bigint, hoặc cast ở vế tham số phone = $1::bigint (không bao giờ cast ở vế cột). Sau sửa: Index Scan 0,027 ms. Với chỉ mục composite, cột dẫn đầu bị ép kiểu nghĩa là toàn bộ chỉ mục bị bỏ qua, không chỉ cột đó."

### Phòng ngừa
- Chuẩn hóa kiểu dữ liệu ở ranh giới app–DB: tham số phải cùng kiểu với cột đang truy vấn (ở đây {{bigint}}/Long thay cho numeric); dài hạn thì migrate cột phone sang {{varchar}} + field {{String}}.
- Bật {{log_min_duration_statement}} và xem pg_stat_statements để bắt các câu có sequential scan trên bảng lớn.
- Thêm {{auto_explain}} trong môi trường staging để log plan khi execution time vượt ngưỡng.
- Code review SQL mới: phải kèm EXPLAIN (ANALYZE, BUFFERS) trên staging với dữ liệu tỉ lệ production; kiểm tra cột dẫn đầu của chỉ mục composite không bị cast/hàm.
- Monitoring: alert khi có câu query trên bảng > 1 triệu dòng có Seq Scan (Rows Removed by Filter cao).

> Senior tip: **Chỉ mục composite bị "mất cả" khi cột dẫn đầu bị ép kiểu.** Nhiều dev nghĩ chỉ mất phần tìm kiếm theo phone, còn status vẫn lọc được trong chỉ mục — sai. PostgreSQL không thể tách chỉ mục composite khi cột dẫn đầu không sargable. Luôn kiểm tra kiểu tham số, không chỉ tên cột. Và với số điện thoại: **đừng bao giờ lưu/truy vấn số điện thoại như số** — có mã quốc gia, có số dẫn đầu 0, có dấu cách/gạch ngang. Giữ dạng chuỗi từ đầu đến cuối, và khi đó nhớ bind tham số dạng chuỗi cho khớp kiểu cột.`,
  rubric: [
    'Nhận đúng nguyên nhân: tham số numeric khiến PostgreSQL ép kiểu ngầm cột phone (bigint → numeric), biểu thức (phone)::numeric không khớp chỉ mục B-tree',
    'Dẫn chứng đúng: dòng Filter trong EXPLAIN có (phone)::numeric, Seq Scan 5 triệu dòng, chỉ mục composite tồn tại nhưng không dùng, Execution Time 2,4 giây',
    'Giải thích đúng tại sao chỉ mục composite (phone, status) toàn bộ bị bỏ qua (cột dẫn đầu phone không sargable), không chỉ cột phone',
    'Đề xuất sửa đúng: bind tham số đúng kiểu bigint/Long, hoặc cast ở vế tham số ($1::bigint); không bao giờ cast ở vế cột',
    'Có phòng ngừa: chuẩn hóa kiểu app-DB, auto_explain, pg_stat_statements, code review kèm EXPLAIN, alert Seq Scan bảng lớn',
  ],
  tags: ['postgresql','index','implicit-cast','composite-index','bigint','numeric','sargable','explain-analyze'],
},

  {
  id: 'lab-sql-089',
  category: 'sql',
  title: 'Deadlock giữa SELECT ... FOR UPDATE trên ví và INSERT giao dịch (FK check lấy FOR KEY SHARE)',
  level: 'senior',
  scenario: `**Bối cảnh.** Hệ thống thanh toán **PaySwift** (Spring Boot 3.3, PostgreSQL 15.6 trên RDS). Bảng {{wallet}} (id, balance) và bảng {{transaction}} (id, wallet_id, amount, type) với khóa ngoại {{transaction.wallet_id}} tham chiếu {{wallet(id)}}. Code xử lý số dư dùng khóa bi quan: đọc ví bằng {{SELECT ... FOR UPDATE}} rồi mới UPDATE số dư. Hai luồng xử lý đồng thời trên hai ví khác nhau: (1) luồng thanh toán: khóa ví 101 bằng FOR UPDATE, UPDATE ví 101 trừ tiền rồi INSERT giao dịch cho ví 202; (2) luồng hoàn tiền: khóa ví 202 bằng FOR UPDATE, UPDATE ví 202 rồi INSERT giao dịch cho ví 101. Khoảng 0,3% giao dịch bị lỗi {{CannotAcquireLockException: deadlock detected}} (SQLSTATE 40P01), CPU RDS 12%, HikariCP không cạn pool.`,
  artifacts: [
    {
      name: 'postgresql-deadlock.log',
      lang: 'text',
      content: `2026-05-15 14:30:02.117 +07 [21014] ERROR: deadlock detected
2026-05-15 14:30:02.117 +07 [21014] DETAIL: Process 21014 waits for ShareLock on transaction 7715002; blocked by process 21031.
2026-05-15 14:30:02.117 +07 [21014] DETAIL: Process 21031 waits for ShareLock on transaction 7715001; blocked by process 21014.
2026-05-15 14:30:02.117 +07 [21014] HINT: See server log for wait events.
2026-05-15 14:30:02.117 +07 [21014] CONTEXT: while locking tuple (0,12) in relation "wallet"
2026-05-15 14:30:02.117 +07 [21014] STATEMENT: INSERT INTO transaction (id, wallet_id, amount, type) VALUES (90001, 202, 500000, 'PAYMENT')
-- deadlock_timeout = 1s. "ShareLock on transaction" ở đây là backend đang chờ transaction kia kết thúc để lấy khóa HÀNG, không phải khóa bảng.
-- Process 21014 (T1 thanh toán, xid 7715001) đã SELECT ví 101 FOR UPDATE (giữ khóa hàng FOR UPDATE trên wallet 101) và UPDATE balance, đang INSERT transaction cho ví 202: FK check cần FOR KEY SHARE trên hàng wallet 202, xung đột với FOR UPDATE của T2 -> chờ Process 21031 (xid 7715002).
-- Process 21031 (T2 hoàn tiền, xid 7715002) đã SELECT ví 202 FOR UPDATE và UPDATE balance, đang INSERT transaction cho ví 101: FK check cần FOR KEY SHARE trên hàng wallet 101, xung đột với FOR UPDATE của T1 -> chờ Process 21014.
-- Chu kỳ: 21014 giữ FOR UPDATE trên wallet 101 chờ wallet 202; 21031 giữ FOR UPDATE trên wallet 202 chờ wallet 101.`,
    },
    {
      name: 'pg-locks.txt',
      lang: 'text',
      content: `-- 2026-05-15 14:30:01.500 +07 (chụp 617 ms trước khi detector báo deadlock)
payswift=# SELECT pid, locktype, mode, granted, relation::regclass AS relation, transactionid, left(query,60) AS query
FROM pg_locks JOIN pg_stat_activity USING (pid)
WHERE pid IN (21014, 21031)
ORDER BY pid, locktype, granted;
   pid  | locktype    |       mode       | granted |    relation    | transactionid | query
--------+-------------+------------------+---------+----------------+---------------+------------------------------------------------------------
  21014 | relation    | RowExclusiveLock | t       | wallet         |               | INSERT INTO transaction (id, wallet_id, ...) VALUES (90001, 202, ...)
  21014 | relation    | RowShareLock     | t       | wallet         |               | INSERT INTO transaction (id, wallet_id, ...) VALUES (90001, 202, ...)
  21014 | relation    | RowExclusiveLock | t       | transaction    |               | INSERT INTO transaction (id, wallet_id, ...) VALUES (90001, 202, ...)
  21014 | transaction | ShareLock        | f       |                |      7715002  | INSERT INTO transaction (id, wallet_id, ...) VALUES (90001, 202, ...)
  21031 | relation    | RowExclusiveLock | t       | wallet         |               | INSERT INTO transaction (id, wallet_id, ...) VALUES (91001, 101, ...)
  21031 | relation    | RowShareLock     | t       | wallet         |               | INSERT INTO transaction (id, wallet_id, ...) VALUES (91001, 101, ...)
  21031 | relation    | RowExclusiveLock | t       | transaction    |               | INSERT INTO transaction (id, wallet_id, ...) VALUES (91001, 101, ...)
  21031 | transaction | ShareLock        | f       |                |      7715001  | INSERT INTO transaction (id, wallet_id, ...) VALUES (91001, 101, ...)
-- Khóa cấp BẢNG đều granted=t và tương thích nhau (RowExclusiveLock của UPDATE/INSERT không xung đột RowShareLock của FK check) -> không phải nguyên nhân.
-- Hàng chờ thật sự là locktype=transaction, granted=f: mỗi bên chờ transaction kia (xid của bên giữ khóa) kết thúc, vì khóa HÀNG không nằm trong pg_locks mà ghi trong tuple.
-- Hàng wallet 101 đang giữ FOR UPDATE bởi T1 (21014, xid 7715001); FK check của T2 cần FOR KEY SHARE trên hàng đó -> xung đột -> T2 chờ xid 7715001.
-- Hàng wallet 202 đang giữ FOR UPDATE bởi T2 (21031, xid 7715002); FK check của T1 cần FOR KEY SHARE trên hàng đó -> xung đột -> T1 chờ xid 7715002.
-- Cả hai giữ FOR UPDATE hàng của mình và chờ FOR KEY SHARE hàng của nhau -> deadlock chéo 101 <-> 202.`,
    },
    {
      name: 'app-payment.log',
      lang: 'text',
      content: `2026-05-15 14:30:02.119 WARN  [http-nio-8080-exec-42] c.p.payment.PaymentService : Payment fail tx=PAY-88213 wallet=101
org.springframework.dao.CannotAcquireLockException: could not execute statement [ERROR: deadlock detected]
  SQLState: 40P01
  at c.p.payment.PaymentService.processPayment(PaymentService.java:84)
-- T1 (PaymentService.java:84, luồng thanh toán): SELECT wallet 101 FOR UPDATE; UPDATE wallet SET balance = balance - 500000 WHERE id = 101; rồi INSERT transaction cho ví 202 (FK check chờ FOR KEY SHARE trên wallet 202).
-- Transaction bị abort do deadlock, tiền chưa bị trừ (rollback toàn bộ transaction).
-- Không có retry trên deadlock → giao dịch thất bại, khách hàng phải thử lại thủ công.`,
    },
  ],
  questions: [
    'Dựng wait-for cycle từ hai artifact (log deadlock + pg_locks): process 21014 và 21031 giữ/chờ lock gì, tại sao tạo thành chu kỳ chéo 101 ↔ 202.',
    'Vì sao INSERT giao dịch lại cần khóa trên hàng cha ở bảng wallet? Giải thích cơ chế kiểm tra khóa ngoại (FK check) lấy FOR KEY SHARE trên hàng cha, nó xung đột với khóa nào và KHÔNG xung đột với khóa nào.',
    'Sửa thế nào để loại bỏ deadlock (thứ tự khóa cố định) và xử lý transaction bị abort (retry/an toàn)?',
  ],
  hints: [
    'Khi INSERT hàng vào bảng transaction có FK wallet_id tham chiếu wallet(id), PostgreSQL chạy kiểm tra nội bộ kiểu SELECT ... FROM wallet WHERE id = $1 FOR KEY SHARE để đảm bảo hàng cha tồn tại và khóa của nó không bị đổi trong lúc con đang được chèn. FOR KEY SHARE (khóa hàng) chỉ xung đột với FOR UPDATE (DELETE, UPDATE đổi khóa/unique, SELECT ... FOR UPDATE); nó tương thích với FOR NO KEY UPDATE — khóa hàng mà một UPDATE balance thông thường (không đổi khóa) lấy — và với chính FOR KEY SHARE.',
    'T1 (21014): SELECT ví 101 FOR UPDATE → giữ khóa hàng FOR UPDATE trên wallet 101. INSERT transaction wallet_id=202 → FK check cần FOR KEY SHARE trên wallet 202 → chờ vì T2 giữ FOR UPDATE trên wallet 202. T2 (21031): SELECT ví 202 FOR UPDATE → giữ FOR UPDATE trên wallet 202. INSERT transaction wallet_id=101 → FK check cần FOR KEY SHARE trên wallet 101 → chờ vì T1 giữ FOR UPDATE trên wallet 101. Cả hai giữ FOR UPDATE và chờ FOR KEY SHARE → deadlock chéo. Chú ý: nếu chỉ UPDATE balance thuần (FOR NO KEY UPDATE) chứ không khóa trước bằng FOR UPDATE thì không có chu kỳ này.',
    'Sửa gốc: hạ khóa đọc xuống SELECT ... FOR NO KEY UPDATE (hoặc bỏ bước khóa đọc, chỉ UPDATE balance) vì balance là cột thường không phải khóa — FOR NO KEY UPDATE tương thích với FOR KEY SHARE của FK check. Nếu bắt buộc FOR UPDATE (đổi khóa/xóa), luôn khóa cả hai ví theo thứ tự id cố định trước mọi INSERT. Bắt lỗi 40P01 và retry toàn transaction với backoff + jitter.',
  ],
  answer: `**Tóm tắt:** Hai transaction trên hai ví 101 và 202 khóa đọc ví của mình bằng {{SELECT ... FOR UPDATE}}, UPDATE số dư rồi INSERT giao dịch cho ví còn lại: T1 (thanh toán) khóa ví 101 rồi INSERT giao dịch cho ví 202; T2 (hoàn tiền) khóa ví 202 rồi INSERT giao dịch cho ví 101. Khi INSERT giao dịch, PostgreSQL kiểm tra khóa ngoại bằng khóa hàng **FOR KEY SHARE** trên hàng ví đích, xung đột với **FOR UPDATE** mà bước khóa đọc đã giữ. T1 giữ FOR UPDATE trên ví 101 và chờ FOR KEY SHARE trên ví 202; T2 giữ FOR UPDATE trên ví 202 và chờ FOR KEY SHARE trên ví 101 → tạo **wait-for cycle chéo**. PostgreSQL phát hiện sau {{deadlock_timeout}} (1 giây), abort một bên với {{SQLSTATE 40P01}}. Sửa gốc: hạ khóa đọc xuống **FOR NO KEY UPDATE** (tương thích với FOR KEY SHARE của FK check) vì balance không phải cột khóa; nếu bắt buộc FOR UPDATE thì **khóa cả hai ví theo thứ tự id cố định trước mọi INSERT**; bắt lỗi 40P01 và retry toàn transaction.

### Kiến thức nền: phân biệt khóa bảng và khóa hàng, FK lấy FOR KEY SHARE
PostgreSQL có hai tầng khóa khác nhau, hay bị nhầm: **khóa cấp bảng** (RowExclusiveLock, RowShareLock, ShareLock...) hiện trong {{pg_locks}} theo từng bảng, và **khóa cấp hàng** (FOR KEY SHARE, FOR NO KEY UPDATE, FOR UPDATE...) ghi trực tiếp trong tuple nên không hiện như khóa bảng trong {{pg_locks}} — khi chờ khóa hàng, backend chờ transaction đang giữ khóa kết thúc, nên deadlock log ghi "waits for ShareLock on transaction ...". Hai tầng này xung đột theo hai ma trận khác nhau: khóa bảng RowExclusiveLock (của INSERT/UPDATE trên bảng) tương thích với RowShareLock, trong khi khóa hàng FOR KEY SHARE (của FK check) chỉ xung đột với FOR UPDATE.
Khi INSERT hàng vào bảng con có khóa ngoại tham chiếu bảng cha, PostgreSQL cần đảm bảo hàng cha tồn tại và khóa của nó không bị đổi trong khi hàng con đang được chèn. Nó chạy kiểm tra nội bộ tương đương {{SELECT 1 FROM wallet WHERE id = $1 FOR KEY SHARE}} nên lấy **FOR KEY SHARE** trên hàng cha. FOR KEY SHARE xung đột **chỉ** với FOR UPDATE (DELETE, UPDATE đổi cột khóa/unique, SELECT ... FOR UPDATE); nó **tương thích** với FOR NO KEY UPDATE — khóa hàng mà một UPDATE thông thường không đổi khóa (như trừ balance) lấy — và với FOR KEY SHARE của transaction khác. Vì vậy chỉ UPDATE balance thuần + INSERT con thì không tạo chu kỳ này; deadlock chỉ xuất hiện khi có thêm bước khóa bằng FOR UPDATE (hoặc DELETE/đổi khóa) trên hàng cha.

Ví dụ đời thường: T1 muốn trừ tiền ví A rồi thêm giao dịch cộng tiền ví B (giữ khóa FOR UPDATE trên A, cần FOR KEY SHARE trên B qua FK). T2 muốn trừ tiền ví B rồi thêm giao dịch cộng tiền ví A (giữ FOR UPDATE trên B, cần FOR KEY SHARE trên A qua FK). Nếu cả hai chạy song song → T1 chờ T2, T2 chờ T1 → khóa chết.

### Nguyên nhân gốc, từng bước
1. Lúc 14:30:01.500, T1 (PaymentService) khóa đọc ví của mình: {{SELECT ... FROM wallet WHERE id = 101 FOR UPDATE}} rồi {{UPDATE wallet SET balance = balance - 500000 WHERE id = 101}} → giữ khóa hàng **FOR UPDATE** trên hàng wallet id=101 (bản thân câu UPDATE balance không đổi khóa chỉ lấy FOR NO KEY UPDATE, tương thích FK check — chính bước khóa đọc FOR UPDATE mới là phía xung đột).
2. T2 (RefundService) làm tương tự với ví 202: {{SELECT ... FOR UPDATE}} rồi {{UPDATE wallet SET balance = balance - 300000 WHERE id = 202}} → giữ **FOR UPDATE** trên hàng wallet id=202.
3. T1 thực hiện {{INSERT INTO transaction (wallet_id=202, ...)}} → FK check cần **FOR KEY SHARE** trên hàng wallet 202 → xung đột FOR UPDATE của T2 → chờ.
4. T2 thực hiện {{INSERT INTO transaction (wallet_id=101, ...)}} → FK check cần **FOR KEY SHARE** trên hàng wallet 101 → xung đột FOR UPDATE của T1 → chờ.
5. Chu kỳ: T1 giữ 101 chờ 202, T2 giữ 202 chờ 101 → deadlock detector phát hiện sau 1 giây, abort một bên.

### Dẫn chứng
- Artifact 1 (log server): {{ERROR: deadlock detected}} với DETAIL hai chiều: Process 21014 waits for ShareLock on transaction 7715002 (xid của T2, 21031); Process 21031 waits for ShareLock on transaction 7715001 (xid của T1, 21014). "ShareLock on transaction" là cách PostgreSQL ghi việc chờ một khóa hàng do transaction kia giữ. CONTEXT của victim là "while locking tuple in relation wallet", STATEMENT là câu INSERT đang chạy FK check.
- Artifact 2 (pg_locks): mọi khóa cấp bảng của cả hai pid đều granted=t (RowExclusiveLock trên wallet/transaction, RowShareLock trên wallet) và tương thích nhau — khóa bảng không phải nguyên nhân. Hàng chờ granted=f là locktype=transaction: 21014 chờ xid 7715002, 21031 chờ xid 7715001, khớp chu kỳ FOR UPDATE ↔ FOR KEY SHARE chéo 101 ↔ 202. Khóa hàng FOR UPDATE/FOR KEY SHARE tự thân không hiện trong pg_locks.
- Artifact 3 (log ứng dụng): {{CannotAcquireLockException}} tại {{PaymentService.java:84}}, SQLState 40P01, transaction bị abort (rollback, tiền chưa trừ).

### Cách sửa
1. **Hạ khóa đọc xuống FOR NO KEY UPDATE** (sửa gốc cho ca này): balance là cột thường, không đổi khóa, nên chỉ cần loại khóa yếu hơn — dùng {{SELECT ... FROM wallet WHERE id = ? FOR NO KEY UPDATE}} khi cần kiểm tra số dư trước khi trừ, hoặc bỏ bước khóa đọc và chỉ {{UPDATE ... SET balance = balance - ?}} (PostgreSQL tự lấy FOR NO KEY UPDATE). FOR NO KEY UPDATE vẫn tuần tự hóa các lần trừ tiền trên cùng một ví nhưng tương thích với FOR KEY SHARE của FK check → chu kỳ biến mất.
2. **Nếu bắt buộc FOR UPDATE** (sẽ DELETE hoặc đổi cột khóa/unique): luôn khóa cả hai ví theo thứ tự id tăng dần (ví nhỏ trước, ví lớn sau) **trước mọi câu INSERT giao dịch**, trong mọi luồng code. Ví dụ: nếu tác động ví 101 và 202, luôn khóa 101 trước rồi 202. Transaction đến sau sẽ chờ ngay ở ví 101 thay vì giữ 202 rồi tạo chu kỳ.
3. **Khóa đủ cả hai ví trước khi INSERT**: dùng {{SELECT * FROM wallet WHERE id IN (101, 202) ORDER BY id FOR UPDATE;}} để lấy FOR UPDATE trên cả hai hàng theo thứ tự id, rồi mới UPDATE và INSERT. Đừng chỉ sắp xếp thứ tự UPDATE/INSERT trong từng ví riêng lẻ — với FOR UPDATE, thứ tự khóa giữa **hai** ví mới quyết định có chu kỳ hay không.
4. **Bắt lỗi 40P01 và retry toàn transaction**: Khi deadlock xảy ra, PostgreSQL abort transaction victim. Ứng dụng phải bắt lỗi 40P01, rollback, và retry toàn transaction (không chỉ retry câu INSERT) với backoff + jitter, giới hạn 3–5 lần.
5. **Giữ transaction ngắn**: Không giữ transaction qua I/O hoặc gọi dịch vụ ngoài. Chỉ bao hàm các thao tác DB thật sự cần nguyên tử.

### Lỗi hay gặp
- Nhầm khóa bảng với khóa hàng: thấy {{RowExclusiveLock}} granted=t trên wallet trong pg_locks rồi kết luận "UPDATE xung đột FK" — sai cả tầng lẫn ma trận xung đột; FK check lấy khóa hàng FOR KEY SHARE, chỉ xung đột FOR UPDATE, còn UPDATE balance thuần lấy FOR NO KEY UPDATE nên tương thích.
- Chỉ sửa thứ tự UPDATE/INSERT mà giữ {{SELECT ... FOR UPDATE}} ngược chiều giữa hai ví: FOR UPDATE vẫn xung đột FOR KEY SHARE của bên kia → vẫn deadlock. Phải hạ xuống FOR NO KEY UPDATE hoặc khóa cả hai ví theo thứ tự id trước mọi INSERT.
- Tăng {{deadlock_timeout}}: chỉ làm request chờ lâu hơn rồi vẫn deadlock, không loại bỏ chu kỳ.
- Tăng pool HikariCP: không phải cạn pool, deadlock là lỗi chéo khóa chứ không phải thiếu connection.
- Retry chỉ câu UPDATE sau khi deadlock: transaction đã bị abort, không thể retry câu lẻ, phải retry toàn transaction.
- Quên idempotency: retry toàn transaction có thể gây giao dịch trùng nếu chưa ghi nhận idempotency key.

### Trả lời mẫu khi phỏng vấn
"Hai transaction thanh toán và hoàn tiền trên ví 101 và 202 chạy song song, mỗi bên khóa đọc ví của mình bằng SELECT ... FOR UPDATE rồi UPDATE số dư, sau đó INSERT giao dịch cho ví còn lại. Khi INSERT, PostgreSQL kiểm tra khóa ngoại bằng FOR KEY SHARE trên hàng ví đích, mà FOR KEY SHARE chỉ xung đột với FOR UPDATE. Bên thanh toán giữ FOR UPDATE trên ví 101 chờ FOR KEY SHARE trên ví 202, bên hoàn tiền giữ FOR UPDATE trên ví 202 chờ FOR KEY SHARE trên ví 101 → deadlock chéo, PostgreSQL abort một bên với 40P01. Tôi sửa gốc bằng cách hạ khóa đọc xuống FOR NO KEY UPDATE vì balance không phải cột khóa, nên nó tương thích với FOR KEY SHARE của FK check; nếu buộc phải FOR UPDATE thì khóa cả hai ví theo thứ tự id trước mọi INSERT. Đồng thời bắt 40P01 retry toàn transaction với backoff. Tăng deadlock_timeout hoặc pool không giải quyết vì đây là chu kỳ khóa hàng chứ không phải thiếu tài nguyên, và các khóa bảng RowExclusiveLock trong pg_locks đều granted, tương thích nhau."

### Phòng ngừa
- Quy tắc vàng: **mọi transaction cập nhật nhiều hàng phải khóa theo thứ tự PK tăng dần** — viết helper dùng chung để khóa theo thứ tự đó, và cấm khóa bằng FOR UPDATE khi không đổi khóa/xóa (dùng FOR NO KEY UPDATE thay thế).
- Ghi log deadlock với {{log_lock_waits = on}}, cảnh báo khi {{pg_stat_database.deadlocks}} tăng theo giờ.
- Unit test đồng bộ: mô phỏng 2 luồng thanh toán cùng hai ví, khẳng định không deadlock sau khi áp dụng thứ tự khóa.
- Ghi ledger append-only với idempotency key để retry an toàn sau deadlock.
- Monitoring: alert deadlock count > ngưỡng, lock wait time > 200 ms, tỉ lệ retry 40P01.

> Senior tip: **Deadlock với khóa ngoại là "bẫy ngầm" vì INSERT dường như không khóa bảng cha.** Nhiều dev chỉ nhìn thấy bước khóa ví của mình, quên rằng INSERT transaction qua FK cũng lấy FOR KEY SHARE trên hàng cha — và FOR KEY SHARE đó xung đột đúng với FOR UPDATE. Phân biệt hai tầng khóa là chìa khóa đọc artifact: khóa bảng (RowExclusiveLock...) hiện trong pg_locks và tương thích lẫn nhau, còn khóa hàng (FOR UPDATE / FOR KEY SHARE) chỉ lộ qua dòng chờ transaction trong deadlock log. Luôn quét toàn bộ transaction (cả khóa đọc lẫn INSERT) để tìm mọi hàng bị khóa, ưu tiên FOR NO KEY UPDATE cho cột thường, rồi sắp xếp theo id trước khi dùng FOR UPDATE. Và nhớ: deadlock không phải bug của PostgreSQL — đó là cơ chế bảo vệ dữ liệu. Mục tiêu là làm deadlock **rẻ và tự hồi phục**: thứ tự khóa cố định để không có chu kỳ, retry với backoff để lần sau thắng.`,
  rubric: [
    'Dựng đúng wait-for cycle chéo: T1 giữ wallet 101 chờ wallet 202 (từ FK check của INSERT), T2 giữ wallet 202 chờ wallet 101 (từ FK check của INSERT)',
    'Giải thích đúng INSERT giao dịch cần FOR KEY SHARE trên hàng wallet cha qua FK check, FOR KEY SHARE chỉ xung đột với FOR UPDATE và tương thích với FOR NO KEY UPDATE của UPDATE balance thuần; phân biệt được khóa bảng RowExclusiveLock trong pg_locks không phải nguyên nhân',
    'Đề xuất sửa đúng: hạ khóa đọc xuống FOR NO KEY UPDATE (hoặc bỏ khóa đọc) cho balance không đổi khóa; nếu bắt buộc FOR UPDATE thì khóa cả hai ví theo thứ tự id trước mọi INSERT; bắt 40P01 retry toàn transaction',
    'Phản biện đúng tăng deadlock_timeout (chỉ chờ lâu hơn) và tăng pool (không cạn pool)',
    'Có phòng ngừa: log_lock_waits, cảnh báo pg_stat_database.deadlocks, unit test đồng bộ, ledger append-only + idempotency key',
  ],
  tags: ['postgresql','deadlock','locking','foreign-key','for-key-share','for-update','for-no-key-update','row-lock','lock-ordering','wallet','transaction'],
},
  {
  id: 'lab-sql-090',
  category: 'sql',
  title: 'Phân vùng bảng theo ngày: partition pruning thất bại do cast trên khóa phân vùng, query quét toàn bộ 365 partition',
  level: 'senior',
  scenario: `**Bối cảnh.** Hệ thống nhật ký hoạt động **AuditLog** (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 16.2). Bảng {{audit_events}} được phân vùng theo phạm vi (RANGE) trên cột {{event_ts}} ({{timestamptz}}): mỗi ngày một partition ({{audit_events_2026_01_01}}, {{audit_events_2026_01_02}}, ...), tổng 365 partition trong năm 2026. API tra cứu sự kiện chính dùng khoảng giá trị trên cột thô: {{SELECT * FROM audit_events WHERE event_ts >= $1 AND event_ts < $2}}, tham số bind kiểu {{timestamptz}} nên chỉ chạm 1 partition, khoảng 12 ms. Một báo cáo/test viết lại điều kiện theo ngày bằng cách bọc cột phân vùng trong biểu thức {{event_ts::date}}: {{SELECT * FROM audit_events WHERE event_ts::date >= DATE '2026-06-15' AND event_ts::date < DATE '2026-06-16'}}. Query này lại quét **365 partition**, latency lên **2,8 giây** và phải đọc toàn bộ khoảng 44 triệu dòng của bảng. EXPLAIN cho thấy {{Append}} gồm {{Seq Scan}} + {{Filter}} trên từng partition. Đội ngũ ban đầu tưởng bảng phân vùng bị hỏng hoặc planner chọn sai; cần tìm đúng điều kiện WHERE đã phá khả năng cắt bỏ partition.`,
  artifacts: [
    {
      name: 'explain-before.txt',
      lang: 'text',
      content: `EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM audit_events WHERE event_ts::date >= DATE '2026-06-15' AND event_ts::date < DATE '2026-06-16';
                                                                  QUERY PLAN
-------------------------------------------------------------------------------------------------------------------------
  Append  (cost=0.00..4500000.00 rows=50000 width=240) (actual time=0.012..2812.345 rows=48231 loops=1)
    ->  Seq Scan on audit_events_2026_01_01  (cost=0.00..12345.00 rows=100 width=240) (actual time=0.010..7.612 rows=0 loops=1)
          Filter: ((event_ts::date >= '2026-06-15'::date) AND (event_ts::date < '2026-06-16'::date))
          Rows Removed by Filter: 120000
    ->  Seq Scan on audit_events_2026_01_02  (cost=0.00..12345.00 rows=100 width=240) (actual time=0.008..7.540 rows=0 loops=1)
          Filter: ((event_ts::date >= '2026-06-15'::date) AND (event_ts::date < '2026-06-16'::date))
          Rows Removed by Filter: 118000
    ... (363 partition tương tự, đều Seq Scan, Filter, Rows Removed)
    ->  Seq Scan on audit_events_2026_06_15  (cost=0.00..12345.00 rows=50000 width=240) (actual time=0.015..12.340 rows=48231 loops=1)
          Filter: ((event_ts::date >= '2026-06-15'::date) AND (event_ts::date < '2026-06-16'::date))
          Rows Removed by Filter: 2000
    ->  Seq Scan on audit_events_2026_12_31  (cost=0.00..12345.00 rows=100 width=240) (actual time=0.007..7.901 rows=0 loops=1)
          Filter: ((event_ts::date >= '2026-06-15'::date) AND (event_ts::date < '2026-06-16'::date))
          Rows Removed by Filter: 125000
  Planning Time: 45.678 ms
  Execution Time: 2812.567 ms
-- Planner KHÔNG prune partition: 365 partition đều được Append -> Seq Scan -> Filter.
-- Planning Time 45 ms (cao do phải mở metadata 365 partition).
-- Biểu thức event_ts::date nằm trên cột khóa phân vùng: planner so sánh ranh giới partition với cột event_ts thô, không so được với kết quả của ::date -> pruning thất bại.`,
    },
    {
      name: 'explain-after.txt',
      lang: 'text',
      content: `EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM audit_events WHERE event_ts >= '2026-06-15 00:00:00+07'::timestamptz AND event_ts < '2026-06-16 00:00:00+07'::timestamptz;
                                                                  QUERY PLAN
-------------------------------------------------------------------------------------------------------------------------
 Seq Scan on audit_events_2026_06_15  (cost=0.00..12345.00 rows=50000 width=240) (actual time=0.015..12.450 rows=48231 loops=1)
   Filter: ((event_ts >= '2026-06-15 00:00:00+07'::timestamptz) AND (event_ts < '2026-06-16 00:00:00+07'::timestamptz))
   Rows Removed by Filter: 2000
 Planning Time: 0.234 ms
 Execution Time: 12.567 ms
-- Điều kiện đặt trực tiếp trên cột thô event_ts với hằng số tường minh ::timestamptz (hoặc tham số bind đúng kiểu timestamptz từ code Java) -> planner prune ngay khi lập kế hoạch, chỉ còn 1 partition.
-- Với tham số $1/$2 chưa biết giá trị lúc lập kế hoạch, PostgreSQL 16 thực hiện runtime pruning ở đầu bước thực thi (đếm bằng thuộc tính Subplans Removed) rồi mới quét partition phù hợp.`,
    },
    {
      name: 'partition-schema.txt',
      lang: 'text',
      content: `auditlog=# \d+ audit_events
                                            Partitioned table "public.audit_events"
    Column   |           Type           | Collation | Nullable | Default
-------------+--------------------------+-----------+----------+---------
  id         | bigint                   |           | not null |
  event_ts   | timestamptz              |           | not null |
  user_id    | bigint                   |           |          |
  event_type | varchar(50)              |           |          |
  payload    | jsonb                    |           |          |
Partition key: RANGE (event_ts)
Indexes:
    "audit_events_pkey" PRIMARY KEY, btree (id, event_ts)
    "audit_events_event_ts_idx" btree (event_ts)
Partitions:
    audit_events_2026_01_01 FOR VALUES FROM ('2026-01-01 00:00:00+07') TO ('2026-01-02 00:00:00+07')
    audit_events_2026_01_02 FOR VALUES FROM ('2026-01-02 00:00:00+07') TO ('2026-01-03 00:00:00+07')
    ...
    audit_events_2026_12_31 FOR VALUES FROM ('2026-12-31 00:00:00+07') TO ('2027-01-01 00:00:00+07')
-- 365 partition, mỗi partition ~120K dòng, tổng ~44M dòng.
-- Partition key event_ts kiểu timestamptz. Ranh giá trị partition dùng literal timestamptz có timezone +07.`,
    },
    {
      name: 'hibernate-query.log',
      lang: 'text',
      content: `2026-06-15 10:30:12.445 DEBUG [http-nio-8080-exec-12] o.h.SQL : select * from audit_events where event_ts >= ? and event_ts < ?
2026-06-15 10:30:12.446 TRACE [http-nio-8080-exec-12] o.h.type.descriptor.sql.BasicBinder : binding parameter [1] as [TIMESTAMP_WITH_TIMEZONE] - [2026-06-15T00:00:00.000+07:00]
2026-06-15 10:30:12.447 TRACE [http-nio-8080-exec-12] o.h.type.descriptor.sql.BasicBinder : binding parameter [2] as [TIMESTAMP_WITH_TIMEZONE] - [2026-06-16T00:00:00.000+07:00]
-- Hibernate bind parameter đúng kiểu TIMESTAMP_WITH_TIMEZONE nên API chính prune đúng 1 partition.
-- Query báo cáo/test thủ công viết event_ts::date (cast đặt lên cột khóa phân vùng) -> planner không so được với ranh giới partition -> quét tất cả partition.
-- Lưu ý: literal không gõ kiểu như '2026-06-15 00:00:00+07' khi so với cột timestamptz được PostgreSQL suy ra đúng kiểu timestamptz; vấn đề ở đây là biểu thức bọc cột khóa, không phải literal.
-- PostgreSQL 16: partition pruning cần điều kiện dạng cột khóa so trực tiếp với hằng số/tham số, không bọc cột khóa trong hàm/cast/biểu thức.`,
    },
  ],
  questions: [
    'Tại sao query báo cáo với event_ts::date lại quét 365 partition trong khi query trên cột thô event_ts với hằng số ::timestamptz (hoặc tham số bind đúng kiểu) lại prune đúng 1 partition? Chỉ ra chính xác biểu thức trong Filter của EXPLAIN và dòng artifact Hibernate làm bằng chứng.',
    'Giải thích: partition pruning trong PostgreSQL hoạt động như thế nào, và vì sao cast/hàm đặt lên cột khóa phân vùng làm pruning thất bại? Vì sao literal không gõ kiểu so với cột timestamptz lại không phải nguyên nhân?',
    'Sửa thế nào cho code Java (Hibernate/JPA) và cho query báo cáo/test thủ công để partition pruning luôn hoạt động?',
  ],
  hints: [
    'Partition pruning cần điều kiện so sánh trực tiếp trên cột khóa phân vùng thô (không bọc hàm/cast): {{event_ts OP constant}} hoặc {{event_ts OP $param}} với hằng số/tham số đã đúng kiểu timestamptz. Khi cột bị bọc trong {{event_ts::date}} hay {{date(event_ts)}}, planner phải tính biểu thức cho từng dòng mới so được, không suy ra được partition nào chứa giá trị -> quét tất cả partition.',
    'Literal không gõ kiểu {{\'2026-06-15 00:00:00+07\'}} khi so với cột {{timestamptz}} được PostgreSQL suy ra kiểu đích là timestamptz nên vẫn prune được; cái làm hỏng pruning là cast đặt lên cột khóa ({{event_ts::date}}). Viết lại thành khoảng trên cột thô: {{event_ts >= \'2026-06-15 00:00:00+07\'::timestamptz AND event_ts < \'2026-06-16 00:00:00+07\'::timestamptz}}.',
    'Trong code: dùng parameterized query (Hibernate/JPA Criteria, @Query với tham số bind đúng kiểu timestamptz) — KHÔNG nối chuỗi vào SQL và không bọc cột khóa trong hàm. Test thủ công: dùng khoảng trên cột thô với hằng số {{::timestamptz}} tường minh, không viết {{event_ts::date = ...}}.',
  ],
  answer: `**Tóm tắt:** Bảng {{audit_events}} phân vùng RANGE theo {{event_ts}} (timestamptz), mỗi ngày 1 partition, 365 partition/năm. Query báo cáo viết điều kiện dạng {{event_ts::date >= DATE '2026-06-15' AND event_ts::date < DATE '2026-06-16'}}: cast {{::date}} đặt lên cột khóa phân vùng khiến planner không so được với ranh giới partition -> **partition pruning thất bại** -> {{Append}} + {{Seq Scan}} trên cả 365 partition, 2,8 giây, quét khoảng 44 triệu dòng. API chính đặt điều kiện trên cột thô {{event_ts}} với tham số bind đúng kiểu {{timestamptz}} (hoặc hằng số tường minh {{::timestamptz}}) -> planner cắt xuống đúng 1 partition, 12 ms. Sửa: luôn viết khoảng trên cột thô, tuyệt đối không bọc cột khóa trong hàm/cast như {{::date}} hay {{date(...)}}.
### Kiến thức nền: Partition pruning cần điều kiện trên cột khóa thô
**Partition pruning** (cắt bỏ partition) là tối ưu hóa quan trọng nhất của bảng phân vùng: planner chỉ mở metadata và truy cập các partition thực sự có thể chứa dữ liệu thỏa điều kiện WHERE. PostgreSQL pruning được khi điều kiện có dạng **cột khóa phân vùng so trực tiếp với hằng số/tham số**: {{event_ts OP hằng số}} hoặc {{event_ts OP $param}}, với OP là {{=, <, <=, >, >=, BETWEEN, IN}} trên khóa RANGE. Nếu cột khóa bị bọc trong **biểu thức** (hàm, cast lên cột như {{event_ts::date}}, {{date(event_ts)}}, {{extract(...)}}) thì planner không còn so được giá trị của cột thô với ranh giới partition nữa -> **pruning thất bại**, phải quét mọi partition ({{Append}} + {{Seq Scan}} từng partition). Phân biệt rõ hai phía của phép so sánh: cast đặt lên **hằng số** ({{'2026-06-15 00:00:00+07'::timestamptz}}) là vô hại, cast đặt lên **cột khóa** mới phá pruning. Một literal không gõ kiểu đứng cạnh cột {{timestamptz}} được PostgreSQL suy ra đúng kiểu {{timestamptz}} nên tự nó không làm hỏng pruning; lỗi nằm ở biểu thức bọc cột.
Với tham số {{$1}} chưa biết giá trị lúc lập kế hoạch, PostgreSQL 16 pruning ở đầu bước thực thi (runtime pruning, xem thuộc tính {{Subplans Removed}} trong EXPLAIN ANALYZE) thay vì lúc lập kế hoạch, nhưng điều kiện vẫn phải đặt trên cột thô.
Ví dụ đời thường: Thư viện chia sách theo ngày tháng (partition) theo **ngày trên bìa sách** (cột event_ts thô). Bạn yêu cầu "lấy sách có ngày trên bìa nằm trong khoảng 15/6" thì thủ thư biết ngay kệ cần mở. Nhưng bạn lại đổi yêu cầu thành "lấy sách mà **ngày in ra theo múi giờ của bạn** là 15/6" (event_ts::date) thì thủ thư không tra theo bìa được nữa, phải mở cả 365 kệ ra kiểm tra từng cuốn.
### Nguyên nhân gốc, từng bước
1. Bảng {{audit_events}} partition RANGE trên cột thô {{event_ts}} (timestamptz), mỗi ngày 1 partition, 365 partition/năm.
2. API chính viết khoảng trên cột thô {{event_ts >= $1 AND event_ts < $2}}, tham số bind đúng kiểu timestamptz -> planner cắt đúng 1 partition (12 ms). Hibernate log xác nhận bind {{TIMESTAMP_WITH_TIMEZONE}}.
3. Query báo cáo/test viết {{event_ts::date >= DATE '2026-06-15' AND event_ts::date < DATE '2026-06-16'}}: cast {{::date}} đặt lên cột khóa phân vùng.
4. Cột bị bọc biểu thức nên planner không chứng minh được partition nào loại trừ được -> không prune partition nào: {{Append}} 365 partition, mỗi partition {{Seq Scan}} + {{Filter}} trên biểu thức {{event_ts::date}}.
5. Planning Time 45 ms (mở metadata 365 partition), Execution Time 2,8 giây, quét toàn bộ khoảng 44 triệu dòng.
6. Nguyên nhân không phải literal thiếu {{::timestamptz}}: literal không gõ kiểu cạnh cột timestamptz được suy ra đúng kiểu và vẫn prune được. Thứ phá pruning là vị trí đặt cast — lên cột khóa thay vì lên hằng số.
### Dẫn chứng
- Artifact 1: EXPLAIN query báo cáo -> {{Append}} 365 partition, mỗi partition {{Seq Scan}} + {{Filter: ((event_ts::date >= ...) AND (event_ts::date < ...))}}, {{Rows Removed by Filter}} cao, {{Planning Time: 45.678 ms}}, {{Execution Time: 2812.567 ms}}.
- Artifact 2: Query trên cột thô với hằng số {{::timestamptz}} -> chỉ 1 {{Seq Scan}} trên {{audit_events_2026_06_15}}, {{Planning Time: 0.234 ms}}, {{Execution Time: 12.567 ms}}.
- Artifact 3: Schema partition key {{event_ts}} {{timestamptz}}, ranh giới partition theo từng ngày của chính cột này.
- Artifact 4: Hibernate log bind parameter {{TIMESTAMP_WITH_TIMEZONE}} đúng kiểu, khớp với API chính chạy nhanh.
### Cách sửa
1. **Code Java (Hibernate/JPA):** Luôn dùng parameterized query — {{@Query("SELECT a FROM AuditEvent a WHERE a.eventTs >= :start AND a.eventTs < :end")}}, CriteriaBuilder, QueryDSL. KHÔNG bao giờ {{String.format}} hay nối chuỗi literal timestamp vào SQL.
2. **Test thủ công / query báo cáo (psql, pgAdmin, DBeaver):** viết khoảng trên cột thô, hằng số gõ tường minh {{::timestamptz}}:
   ~~~sql
   WHERE event_ts >= '2026-06-15 00:00:00+07'::timestamptz
   AND event_ts < '2026-06-16 00:00:00+07'::timestamptz;
   ~~~
   Hoặc dùng chuẩn SQL: {{TIMESTAMP WITH TIME ZONE '2026-06-15 00:00:00+07'}}. Điểm mấu chốt là đặt điều kiện trên cột thô {{event_ts}}, không phải {{event_ts::date}}.
3. **Kiểm tra pruning:** Chạy {{EXPLAIN (ANALYZE, BUFFERS)}} và kiểm tra chỉ còn partition mong đợi được thực thi; nếu dùng tham số $1/$2 thì xem thuộc tính {{Subplans Removed}} vì pruning xảy ra ở đầu bước thực thi.
4. **Chuẩn hóa team:** Code review bắt buộc có EXPLAIN trên staging với dữ liệu tỉ lệ production; checklist: "Partition key có bị cast/hàm/biểu thức không?".
### Lỗi hay gặp
- Bọc cột khóa trong cast/hàm khi viết điều kiện theo ngày: {{WHERE event_ts::date = DATE '2026-06-15'}} hoặc {{WHERE date(event_ts) = '2026-06-15'}} -> biểu thức đặt trên cột khóa nên pruning thất bại và còn phụ thuộc múi giờ của session khi đổi timestamptz sang date. Phải viết khoảng trên cột thô: {{event_ts >= '2026-06-15 00:00:00+07'::timestamptz AND event_ts < '2026-06-16 00:00:00+07'::timestamptz}}.
- Nối chuỗi giá trị vào SQL thay vì bind tham số ({{"WHERE event_ts >= '" + ts + "'"}}) -> mất kiểm soát kiểu và là lỗ hổng injection; dùng tham số bind đúng kiểu timestamptz.
- Nhầm lẫn phía đặt cast: {{'2026-06-15'::timestamptz}} (cast hằng số) thì prune tốt, {{event_ts::date}} (cast cột) thì hỏng pruning — nhìn Filter trong EXPLAIN để biết cast đang nằm ở phía nào.
- Kiểm tra pruning bằng EXPLAIN (không ANALYZE) với tham số $1/$2 chưa biết giá trị rồi kết luận không prune: với tham số, pruning xảy ra ở đầu bước thực thi, phải xem {{Subplans Removed}} trong EXPLAIN ANALYZE.
### Trả lời mẫu khi phỏng vấn
"Bảng audit_events partition RANGE theo event_ts (timestamptz), mỗi ngày 1 partition, 365 partition/năm. API chính viết khoảng trên cột thô event_ts với tham số bind đúng kiểu timestamptz nên planner cắt đúng 1 partition, 12 ms. Query báo cáo viết event_ts::date — cast đặt lên cột khóa phân vùng — nên planner không so được với ranh giới partition, pruning thất bại, quét cả 365 partition và khoảng 44 triệu dòng, 2,8 giây. Lưu ý literal không gõ kiểu cạnh cột timestamptz vẫn được suy ra đúng kiểu; thứ phá pruning là biểu thức bọc cột khóa. Sửa: giữ điều kiện trên cột thô dưới dạng khoảng event_ts >= start AND event_ts < end, hằng số gõ ::timestamptz hoặc tham số bind đúng kiểu, không bao giờ event_ts::date hay date(event_ts)."
> Senior tip: **Partition pruning là "sống còn" của bảng phân vùng lớn.** Chỉ một {{event_ts::date}} đặt lên cột khóa là biến 12 ms thành 2,8 giây và quét khoảng 44 triệu dòng. Luôn kiểm tra EXPLAIN: nếu thấy Append nhiều partition + Seq Scan + Filter chứa biểu thức trên partition key ({{::date}}, {{date(...)}}, {{extract(...)}}) -> pruning đã hỏng. Quy tắc vàng: **đặt cast lên hằng số/tham số, không bao giờ đặt lên cột khóa phân vùng**; viết điều kiện ngày tháng dưới dạng khoảng trên cột thô. Với tham số chưa biết lúc lập kế hoạch, PostgreSQL 16 vẫn runtime pruning khi thực thi — xác nhận bằng {{Subplans Removed}}, đừng kết luận vội từ EXPLAIN thường. Và nhớ: Planning Time 45 ms (mở metadata 365 partition) đã là tín hiệu đỏ — production với 10.000 partition (partition theo giờ) sẽ làm planner chết ngất.
`,
  rubric: [
    'Nhận đúng nguyên nhân: cast ::date đặt lên cột khóa phân vùng (event_ts::date) làm planner không so được với ranh giới partition nên pruning thất bại; phân biệt được cast lên hằng số/tham số thì vô hại và literal không gõ kiểu cạnh cột timestamptz tự nó vẫn prune được',
    'Dẫn chứng đúng: EXPLAIN Append 365 partition Seq Scan + Filter chứa biểu thức event_ts::date, Planning Time 45 ms, Execution Time 2.8s; query trên cột thô chỉ 1 partition, 12 ms; Hibernate bind TIMESTAMP_WITH_TIMEZONE đúng kiểu',
    'Giải thích đúng partition pruning cần điều kiện trên cột khóa thô so trực tiếp với hằng số/tham số; biểu thức bọc cột khóa làm pruning thất bại; với tham số thì pruning xảy ra lúc thực thi (Subplans Removed)',
    'Đề xuất sửa đúng: viết khoảng trên cột thô event_ts với hằng số ::timestamptz tường minh hoặc tham số bind đúng kiểu, không dùng event_ts::date/date(event_ts), code Java parameterized query',
    'Có phòng ngừa: code review checklist partition key, EXPLAIN trên staging, xem Subplans Removed với tham số, chuẩn hóa cách viết điều kiện ngày tháng',
  ],
  tags: ['postgresql','partitioning','partition-pruning','cast-on-partition-key','timestamptz','timestamp','planning-time','range-partition','explain-analyze'],
},
  {
  id: 'lab-sql-091',
  category: 'sql',
  title: 'PgBouncer transaction pooling phá prepared statement / SET / temp table: Spring Boot HikariCP + PgBouncer lỗi "prepared statement does not exist"',
  level: 'senior',
  scenario: `**Bối cảnh.** Hệ thống **ShopAPI** (Spring Boot 3.3, HikariCP) kết nối PostgreSQL 15.4 qua **PgBouncer 1.21** ở chế độ **transaction pooling** ({{pool_mode = transaction}}). PgBouncer config: {{max_client_conn=10000}}, {{default_pool_size=100}}, {{max_db_connections=200}}, {{max_prepared_statements=0}} (tắt tính năng tracking prepared statement). HikariCP: {{maximumPoolSize=20}}, chưa đặt {{prepareThreshold}} của pgjdbc (mặc định 5), connection-init-sql chứa {{SET timezone = 'UTC'}} theo session. Deploy v2.5.0 thêm job xuất báo cáo chạy **autocommit từng câu lệnh** (ngoài một transaction bao quanh): {{CREATE TEMP TABLE tmp_report ...}} một câu, {{INSERT}} câu sau, và endpoint {{COPY (SELECT ...) TO STDOUT}} trong transaction. Sau deploy, log dâng tràn lỗi: {{ERROR: prepared statement "S_1" does not exist}}, {{ERROR: SET command cannot be used in transaction pooling mode}}, {{ERROR: temporary table "tmp_report" does not exist}}. CPU app 95% do retry, connection storm PgBouncer.`,
  artifacts: [
    {
      name: 'pgbouncer.log',
      lang: 'text',
      content: `2026-09-20 14:15:22.112 LOG: C-0x55a1b2c3d4: prepared statement "S_1" does not exist
2026-09-20 14:15:22.113 LOG: C-0x55a1b2c3d4: query: EXECUTE S_1 (88213)
2026-09-20 14:15:22.114 LOG: C-0x55a1b2c3d4: prepared statement "S_2" does not exist
2026-09-20 14:15:22.115 LOG: C-0x55a1b2c3d4: query: EXECUTE S_2 (88213, '2026-09-20 00:00:00+07')
2026-09-20 14:15:23.221 LOG: C-0x55a1b2c3d5: SET command cannot be used in transaction pooling mode
2026-09-20 14:15:23.222 LOG: C-0x55a1b2c3d5: query: SET timezone = 'UTC'
2026-09-20 14:15:23.223 LOG: C-0x55a1b2c3d5: client 10.0.1.50:54321 unexpected EOF
2026-09-20 14:15:24.331 LOG: C-0x55a1b2c3d6: temporary table "tmp_report" does not exist
2026-09-20 14:15:24.332 LOG: C-0x55a1b2c3d6: query: INSERT INTO tmp_report SELECT * FROM orders WHERE created_at >= $1
-- PgBouncer transaction pooling: mỗi transaction có thể chạy trên PostgreSQL connection khác nhau.
-- Prepared statement được tạo trên connection A, nhưng EXECUTE chạy trên connection B -> "does not exist".
-- SET theo session (không có LOCAL) không được hỗ trợ ở transaction pooling; SET LOCAL đặt trong transaction mới đúng phạm vi của nó.
-- Temp table mặc định ON COMMIT PRESERVE ROWS chỉ sống trong session của backend đã tạo; job chạy autocommit từng câu lệnh nên CREATE và INSERT có thể rơi vào hai backend khác nhau.`,
    },
    {
      name: 'app-shopapi.log',
      lang: 'text',
      content: `2026-09-20 14:15:22.116 ERROR [http-nio-8080-exec-42] c.s.ReportController : GET /api/v1/reports/export -> 500
org.postgresql.util.PSQLException: ERROR: prepared statement "S_1" does not exist
  at org.postgresql.core.v3.QueryExecutorImpl.execute(QueryExecutorImpl.java:345)
2026-09-20 14:15:23.224 ERROR [http-nio-8080-exec-43] c.s.ReportController : GET /api/v1/reports/export -> 500
org.postgresql.util.PSQLException: ERROR: SET command cannot be used in transaction pooling mode
2026-09-20 14:15:24.333 ERROR [http-nio-8080-exec-44] c.s.ReportController : GET /api/v1/reports/export -> 500
org.postgresql.util.PSQLException: ERROR: temporary table "tmp_report" does not exist
2026-09-20 14:15:25.112 WARN  [HikariPool-1 housekeeper] com.zaxxer.hikari.pool.HikariPool : Pool HikariPool-1 - Thread starvation or clock leap detected (housekeeper delta=12s).
-- 3 loại lỗi cùng lúc: prepared statement, SET LOCAL, temp table.
-- Tất cả do PgBouncer transaction pooling: không đảm bảo cùng một PostgreSQL connection cho toàn bộ session.
-- App retry -> thread starvation -> connection storm.`,
    },
    {
      name: 'hikari-config.yml',
      lang: 'text',
      content: `spring:
  datasource:
    hikari:
      maximum-pool-size: 20
      connection-init-sql: SET timezone = 'UTC'
      # connection-init-sql chạy SET theo session mỗi khi Hikari tạo physical connection.
      # Ở transaction pooling, SET theo session không được bảo đảm (xem pgbouncer.ini).
    url: jdbc:postgresql://pgbouncer:6432/shopapi
    # CHƯA đặt prepareThreshold (property của pgjdbc, truyền qua hikari.data-source-properties).
    # Mặc định pgjdbc prepareThreshold=5: cùng một PreparedStatement thực thi lần thứ 5
    # sẽ chuyển sang server-side prepared statement có tên (vd S_1) trên backend hiện tại.
`,
    },
    {
      name: 'pgbouncer.ini',
      lang: 'text',
      content: `[databases]
shopapi = host=pg-primary port=5432 dbname=shopapi pool_mode=transaction max_db_connections=200

[pgbouncer]
listen_addr = *
listen_port = 6432
auth_type = md5
auth_file = /etc/pgbouncer/userlist.txt
pool_mode = transaction
max_client_conn = 10000
default_pool_size = 100
min_pool_size = 20
reserve_pool_size = 10
reserve_pool_timeout = 5
max_prepared_statements = 0
# max_prepared_statements = 0: tắt tracking protocol-level prepared statement ở transaction pooling.
# Từ PgBouncer 1.21, đặt > 0 (vd 200) thì PgBouncer tự prepare lại statement trên backend mới khi EXECUTE.
# NHƯNG: SET theo session, temp table PRESERVE ROWS dùng qua nhiều transaction, advisory lock theo session,
# CURSOR WITH HOLD, LISTEN -> KHÔNG TƯƠNG THÍCH transaction pooling.
# SET LOCAL trong transaction và temp table ON COMMIT DROP tạo-dùng-drop trong cùng một transaction thì được.
# Cần: bật max_prepared_statements > 0 hoặc tắt prepared phía client (pgjdbc prepareThreshold=0),
# HOẶC viết lại code không dùng các tính năng theo session ở trên.`,
    },
  ],
  questions: [
    'Tại sao PgBouncer transaction pooling làm prepared statement (protocol-level), SET theo session và temp table dùng qua nhiều transaction thất bại? Giải thích cơ chế: mỗi transaction lấy PostgreSQL connection có thể khác nhau, trạng thái session (prepared statement, SET, temp table) gắn với connection của backend chứ không theo client.',
    'Phân biệt 3 chế độ PgBouncer: session, transaction, statement pooling. Khi nào dùng cái nào? Trade-off giữa tiết kiệm connection và tính năng PostgreSQL được hỗ trợ. Vì sao SET LOCAL trong transaction và temp table ON COMMIT DROP tạo-dùng cùng transaction vẫn chạy được?',
    'Sửa thế nào cho ShopAPI: chọn một trong hai cho prepared statement (PgBouncer max_prepared_statements > 0, hoặc pgjdbc prepareThreshold=0 phía client), bỏ SET theo session (SET LOCAL trong transaction hoặc ALTER ROLE/DATABASE SET timezone), và sửa job báo cáo (temp table trong cùng transaction với ON COMMIT DROP hoặc CTE, COPY nằm trong transaction tường minh)?',
  ],
  hints: [
    'Transaction pooling: PgBouncer gán PostgreSQL connection cho **mỗi transaction** (BEGIN...COMMIT) và thu hồi khi transaction kết thúc; transaction sau của cùng client có thể nhận backend khác. Trạng thái **theo session của backend** (prepared statement đã tạo, SET theo session, temp table còn sống qua transaction, session advisory lock, cursor WITH HOLD) vì thế không theo client. Ngược lại SET LOCAL và temp table ON COMMIT DROP nằm gọn trong một transaction — đúng phạm vi backend đang được ghim cho transaction đó — nên vẫn chạy được. Statement pooling tương tự nhưng cấp độ từng statement (autocommit) và cấm transaction đa câu lệnh. Session pooling: 1 client connection giữ 1 PostgreSQL connection suốt thời gian client kết nối -> hỗ trợ đầy đủ tính năng theo session nhưng tốn slot backend.',
    'Prepared statement protocol-level: pgjdbc mặc định prepareThreshold=5, cùng một PreparedStatement thực thi tới lần 5 thì driver chuyển sang server-side prepared có tên (S_1) trên backend đang dùng. Transaction sau sang backend khác mà PgBouncer không tự prepare lại (max_prepared_statements=0) -> EXECUTE S_1 thất bại. Hai cách sửa: (1) PgBouncer 1.21+ đặt max_prepared_statements > 0 để PgBouncer track và tự prepare lại trên backend mới; (2) tắt prepared phía client bằng property prepareThreshold=0 của pgjdbc (đây là property của driver, không phải setting prepare_threshold của PgBouncer — PgBouncer không có setting đó).',
    'SET theo session: bị PgBouncer từ chối/không bảo đảm ở transaction pooling (SET/RESET là Never trong bảng tương thích chính thức) và dù áp được cũng chỉ dính backend của transaction hiện tại. Thay bằng SET LOCAL đặt trong transaction (hiệu lực đúng transaction đó), hoặc mặc định cấp role/database bằng ALTER ROLE/DATABASE ... SET timezone (áp dụng mỗi lần backend đăng nhập). Lưu ý options=-c trong startup packet không được PgBouncer chuyển tiếp nên đừng dựa vào đó. Temp table: mặc định PostgreSQL là ON COMMIT PRESERVE ROWS — bảng sống theo session backend qua nhiều transaction, điều transaction pooling không bảo đảm khi job chạy autocommit từng câu lệnh; hãy tạo-dùng-drop trong cùng một transaction với ON COMMIT DROP, hoặc thay bằng CTE/bảng thật. COPY nằm trong một transaction tường minh thì chạy được qua transaction pooling vì backend được giữ suốt transaction đó.',
  ],
  answer: `**Tóm tắt:** ShopAPI dùng PgBouncer **transaction pooling** (tiết kiệm connection PostgreSQL: 200 slot cho 10.000 client). Transaction pooling gán PostgreSQL connection **mỗi transaction**; trạng thái theo session của backend (prepared statement protocol-level, SET theo session, temp table sống qua transaction) không theo client. Ba lỗi cùng một gốc: (1) pgjdbc vượt ngưỡng {{prepareThreshold}} mặc định tạo server-side prepared {{S_1}} trên backend A, transaction sau EXECUTE trên backend B trong khi PgBouncer {{max_prepared_statements=0}} không tự prepare lại -> {{prepared statement "S_1" does not exist}}; (2) {{SET timezone}} theo session không được hỗ trợ ở transaction pooling; (3) job báo cáo autocommit từng câu lệnh nên {{CREATE TEMP TABLE}} (mặc định {{ON COMMIT PRESERVE ROWS}}) và {{INSERT}} rơi vào hai transaction/backend khác nhau -> {{temporary table "tmp_report" does not exist}}. Sửa: bật {{max_prepared_statements > 0}} ở PgBouncer 1.21+ **hoặc** đặt pgjdbc {{prepareThreshold=0}}; bỏ session SET, dùng {{SET LOCAL}} trong transaction hoặc {{ALTER ROLE/DATABASE ... SET timezone}}; temp table tạo-dùng-drop cùng transaction với {{ON COMMIT DROP}} (hoặc CTE), COPY nằm trong transaction tường minh.
### Kiến thức nền: PgBouncer 3 chế độ pooling và session state
**PgBouncer** là connection pooler phía server. 3 chế độ:
- **Session pooling** (mặc định): 1 client connection = 1 PostgreSQL connection suốt thời gian client kết nối. Hỗ trợ **đầy đủ** tính năng theo session: prepared statement, SET, temp table, advisory lock, CURSOR, LISTEN/NOTIFY. Số client kết nối đồng thời bị chặn bởi giới hạn connection phía server nên không tiết kiệm slot backend.
- **Transaction pooling**: gán PostgreSQL connection cho **mỗi transaction** (BEGIN...COMMIT), thu hồi khi transaction kết thúc. Tiết kiệm slot PostgreSQL lớn (100 PG connection phục vụ 10.000 client). Tính năng theo session của backend giữa các transaction **không được bảo đảm**: SET theo session, temp table sống qua transaction, session advisory lock, CURSOR WITH HOLD không hoạt động. Ngoại lệ quan trọng: protocol-level prepared statement chạy được nếu bật {{max_prepared_statements > 0}} (PgBouncer 1.21+), còn SQL {{PREPARE}}/{{EXECUTE}} thì không. SET LOCAL trong transaction và temp table {{ON COMMIT DROP}} tạo-dùng cùng transaction vẫn chạy được vì nằm trọn trong phạm vi backend đang ghim cho transaction đó.
- **Statement pooling**: gán PostgreSQL connection cho **mỗi statement** (chỉ dùng với autocommit, cấm transaction đa câu lệnh). Tiết kiệm nhất. Chỉ hỗ trợ query đơn giản, không transaction, không prepared statement kiểu SQL, không SET theo session, không temp table qua statement.

Ma trận tương thích (transaction pooling, theo bảng tính năng chính thức của PgBouncer):
| Tính năng | Hoạt động? | Giải pháp thay thế |
|---|---|---|
| Protocol-level prepared statement | Chỉ khi {{max_prepared_statements > 0}} | Bật {{max_prepared_statements}} (PgBouncer tự prepare lại trên backend mới), hoặc tắt phía client bằng pgjdbc {{prepareThreshold=0}} |
| SQL PREPARE/EXECUTE | KHÔNG | Dùng prepared statement ở tầng protocol của driver, không gửi lệnh SQL PREPARE/EXECUTE |
| SET theo session / RESET | KHÔNG (Never) | {{SET LOCAL}} trong transaction; timezone đặt cấp role/database bằng {{ALTER ROLE shopapi SET timezone = 'UTC'}} (áp dụng mỗi lần backend đăng nhập) |
| Temp table | Chỉ trong cùng transaction | {{CREATE TEMP TABLE ... ON COMMIT DROP}} rồi dùng ngay trong transaction đó; hoặc CTE/bảng thật |
| Advisory lock theo session | KHÔNG | Dùng {{pg_advisory_xact_lock}} nếu khóa chỉ cần sống trong một transaction |
| CURSOR WITH HOLD | KHÔNG | Cursor thường (đóng trong transaction) dùng được; WITH HOLD thì không |
| COPY TO STDOUT | CÓ, khi nằm trong transaction tường minh | Bọc COPY trong BEGIN...COMMIT để PgBouncer giữ backend suốt quá trình COPY |

Ví dụ đời thường: Transaction pooling giống **đồ dùng công cộng** (xe bus công cộng). Bạn lên xe (transaction), để ví (prepared statement), đặt ghế (SET), để balo (temp table) trên ghế. Xuống xe (COMMIT) -> xe đưa người khác -> đồ của bạn mất. Session pooling giống **xe riêng** — đồ để lại vẫn còn, nhưng tốn chỗ đỗ (slot PostgreSQL) nhiều.
### Nguyên nhân gốc, từng bước
1. ShopAPI config PgBouncer {{pool_mode=transaction}}, {{max_prepared_statements=0}}; HikariCP chưa đặt pgjdbc {{prepareThreshold}} (mặc định 5) và {{connection-init-sql}} chứa session {{SET timezone = 'UTC'}}.
2. Deploy v2.5.0 thêm job xuất báo cáo chạy autocommit từng câu lệnh ngoài một transaction bao quanh: {{CREATE TEMP TABLE tmp_report AS ...}} (không chỉ định ON COMMIT nên mặc định {{PRESERVE ROWS}}) rồi {{INSERT}} ở câu lệnh sau; endpoint báo cáo dùng {{COPY (SELECT ...) TO STDOUT}} trong transaction.
3. Session SET: PgBouncer không hỗ trợ SET theo session ở transaction pooling -> lỗi {{SET command cannot be used in transaction pooling mode}}; kể cả khi được áp dụng, giá trị chỉ dính backend của transaction hiện tại, transaction sau sang backend khác là mất (và có thể rò sang client dùng chung backend đó).
4. Prepared statement: cùng một PreparedStatement của Hibernate thực thi tới lần 5, pgjdbc chuyển sang server-side prepared có tên {{S_1}} trên backend A. Transaction sau có thể nhận backend B: client gửi {{EXECUTE S_1}} nhưng backend B chưa từng thấy S_1, còn PgBouncer với {{max_prepared_statements=0}} không tự prepare lại -> {{ERROR: prepared statement "S_1" does not exist}}.
5. Temp table: trong autocommit, mỗi câu lệnh là một transaction ngầm. {{CREATE TEMP TABLE}} chạy và kết thúc transaction trên backend A (bảng PRESERVE ROWS còn sống trong session backend A); {{INSERT INTO tmp_report}} ở transaction sau rơi vào backend C không có bảng -> {{ERROR: temporary table "tmp_report" does not exist}}.
6. COPY trong transaction tường minh tự nó không phải nguyên nhân: backend được giữ cho toàn bộ transaction nên COPY chạy được; nó chỉ gục theo khi đi cùng các lỗi session ở trên.
7. App retry các lỗi trên -> thread starvation, CPU 95%, connection storm PgBouncer.
### Dẫn chứng
- Artifact 1 (PgBouncer log): 3 lỗi đặc trưng của tính năng theo session backend: {{prepared statement "S_1" does not exist}}, {{SET command cannot be used in transaction pooling mode}} với câu lệnh {{SET timezone}}, {{temporary table "tmp_report" does not exist}}.
- Artifact 2 (App log): 3 lỗi 500 tương ứng, HikariCP thread starvation.
- Artifact 3 (Hikari config): {{connection-init-sql}} chứa session SET; **thiếu** {{prepareThreshold}} nên pgjdbc dùng mặc định 5 và sẽ tạo named prepared statement.
- Artifact 4 (PgBouncer config): {{pool_mode=transaction}} kèm {{max_prepared_statements=0}} (tắt tracking prepared statement), nên EXECUTE sang backend mới không được tự prepare lại.
### Cách sửa
1. **Prepared statement — chọn một trong hai:**
   - **Cách A (khuyến nghị nếu muốn giữ lợi ích prepared phía server):** ở PgBouncer 1.21+, đặt {{max_prepared_statements}} thành số dương đủ lớn so với số câu lệnh thường dùng, ví dụ:
   ~~~text
   [pgbouncer]
   pool_mode = transaction
   max_prepared_statements = 200
   ~~~
   PgBouncer khi đó track prepared statement protocol-level của client và tự tạo lại (prepare) trên đúng backend sắp thực thi, nên {{S_1}} không còn "does not exist" khi đổi backend. Lưu ý cách này chỉ áp với prepared ở tầng protocol của driver, không áp với lệnh SQL {{PREPARE}}/{{EXECUTE}}.
   - **Cách B (tắt prepared phía client):** đặt property {{prepareThreshold=0}} của pgjdbc qua HikariCP, driver không chuyển sang server-side prepared có tên nữa:
   ~~~yaml
   spring:
     datasource:
       url: jdbc:postgresql://pgbouncer:6432/shopapi
       hikari:
         maximum-pool-size: 20
         data-source-properties:
           prepareThreshold: 0
   ~~~
   Đây là property của pgjdbc — PgBouncer không có setting nào tên {{prepare_threshold}}. {{preferQueryMode=simple}} tắt cả extended protocol (gửi text query) nên mạnh hơn mức cần thiết khi chỉ muốn tắt named prepared; chỉ dùng khi có lý do riêng và chấp nhận đánh đổi đó.
2. **Timezone — bỏ SET theo session:** gỡ {{SET timezone}} khỏi {{connection-init-sql}}. Trong transaction dùng {{SET LOCAL timezone = 'UTC'}} (hiệu lực đúng transaction, nơi backend đang được ghim), hoặc đặt mặc định một lần cho role/database:
   ~~~sql
   ALTER ROLE shopapi SET timezone = 'UTC';
   ALTER DATABASE shopapi SET timezone = 'UTC';
   ~~~
   Hai lệnh này áp dụng mỗi lần một backend đăng nhập nên dùng được kể cả với transaction pooling. Đừng dựa vào {{options=-c timezone=UTC}} trong JDBC URL: startup parameter tùy ý đó không được PgBouncer chuyển tiếp (chỉ một số startup parameter như Timezone mới được PgBouncer track).
3. **Viết lại job báo cáo:**
   - **Temp table:** hoặc tạo-dùng-drop trong **cùng một transaction** với {{CREATE TEMP TABLE tmp_report (...) ON COMMIT DROP;}} rồi INSERT/COPY ngay trong transaction đó, hoặc thay bằng **CTE** (WITH tmp AS (...) SELECT ... FROM tmp), hoặc bảng thật có cột khóa theo phiên báo cáo và job dọn định kỳ. Nhớ mặc định của PostgreSQL là {{ON COMMIT PRESERVE ROWS}}, không phải DROP.
   - **COPY TO STDOUT:** bọc trong transaction tường minh (BEGIN...COMMIT); khi đó PgBouncer giữ một backend cho toàn bộ COPY trong transaction pooling. Không cần {{assumeMinServerVersion}} cho việc này.
4. **Nếu bắt buộc dùng tính năng theo session qua nhiều transaction** (session SET có chủ đích, temp table PRESERVE ROWS, session advisory lock, LISTEN...): chuyển PgBouncer sang **session pooling** ({{pool_mode=session}}), tăng giới hạn connection phía server cho phù hợp số client đồng thời, chấp nhận ít tiết kiệm connection hơn.
### Lỗi hay gặp
- Nhầm tên setting: {{prepare_threshold}} không phải setting của PgBouncer. Phía PgBouncer setting đúng là {{max_prepared_statements}} ({{0}} = tắt tracking, {{>0}} = bật tự prepare lại); {{prepareThreshold}} là property của pgjdbc (và {{prepare_threshold}} là tham số của một số client khác như psycopg). Gõ sai tên thì PgBouncer không hiểu mà client vẫn gửi named prepared.
- Nhầm {{SET}} với {{SET LOCAL}}: session {{SET}} không được hỗ trợ ở transaction pooling; {{SET LOCAL}} thì dùng được **trong** transaction nhưng đặt SET LOCAL ngoài transaction (autocommit) sẽ vô hiệu vì không có transaction để neo.
- Tưởng mặc định temp table là {{ON COMMIT DROP}}: mặc định PostgreSQL là {{ON COMMIT PRESERVE ROWS}} — bảng sống theo session của backend qua nhiều transaction. Tạo ở transaction này, dùng ở transaction sau sang backend khác là "does not exist". {{ON COMMIT DROP}} chỉ an toàn khi tạo và dùng ngay trong cùng một transaction.
- Dùng SQL {{PREPARE}}/{{EXECUTE}} thay vì prepared ở tầng protocol: PgBouncer không track/đánh dấu lại SQL-level prepared nên vẫn hỏng dù đã bật {{max_prepared_statements}}.
- Dùng {{hibernate.jdbc.use_get_generated_keys}} như một cách "tắt prepared statement": property này chỉ chọn cách lấy khóa tự sinh, không tắt cơ chế named server prepared của pgjdbc.
- Dựa vào {{options=-c ...}} trong JDBC URL để đặt timezone qua PgBouncer: startup parameter tùy ý không được chuyển tiếp, giá trị không đến backend.
- COPY để autocommit ngoài transaction tường minh trên PgBouncer cũ có thể lỗi/kẹt pool; đưa COPY vào BEGIN...COMMIT rõ ràng là thực hành an toàn.
- Không test integration với PgBouncer transaction pooling trước khi deploy production.
### Trả lời mẫu khi phỏng vấn
"ShopAPI dùng PgBouncer transaction pooling (200 backend cho 10k client) nên mỗi transaction có thể chạy trên backend khác nhau; mọi trạng thái theo session của backend đều không đi theo client. Ba lỗi vừa rồi cùng một gốc: pgjdbc quá ngưỡng prepareThreshold mặc định tạo named prepared S_1 trên backend A, transaction sau EXECUTE trên backend B mà max_prepared_statements=0 nên không ai prepare lại; SET timezone theo session không được transaction pooling hỗ trợ; job báo cáo autocommit từng câu lệnh nên temp table PRESERVE ROWS tạo ở transaction ngầm này mà INSERT ở transaction ngầm sau sang backend khác. Sửa: hoặc bật max_prepared_statements>0 để PgBouncer tự prepare lại, hoặc tắt prepared phía client bằng prepareThreshold=0 của pgjdbc; bỏ session SET, dùng SET LOCAL trong transaction hoặc ALTER ROLE/DATABASE SET timezone; temp table ON COMMIT DROP dùng trong cùng transaction hoặc thay bằng CTE, COPY bọc trong transaction tường minh. Điểm cần nhớ: SET LOCAL và ON COMMIT DROP trong cùng transaction vẫn chạy được ở transaction pooling, chỉ tính năng sống qua transaction mới hỏng."
> Senior tip: **Transaction pooling là "dao hai lưỡi": tiết kiệm connection cực tốt nhưng giết mọi trạng thái sống qua transaction.** Trước khi bật, phải audit codebase: có dùng session SET (kể cả trong connection-init-sql của pool), temp table PRESERVE ROWS qua nhiều transaction/statement autocommit, advisory lock theo session, CURSOR WITH HOLD, LISTEN, hay SQL PREPARE/EXECUTE không? Checklist sản xuất: (1) Prepared: bật {{max_prepared_statements > 0}} ở PgBouncer 1.21+ **hoặc** đặt pgjdbc {{prepareThreshold=0}} — nhớ {{prepare_threshold}} không phải setting của PgBouncer; (2) Timezone và các GUC theo session: dùng {{SET LOCAL}} trong transaction hoặc {{ALTER ROLE/DATABASE ... SET}}, đừng dựa vào {{options=-c}} vì PgBouncer không chuyển tiếp startup parameter tùy ý; (3) Temp table chỉ tạo-dùng-drop trong cùng transaction với {{ON COMMIT DROP}} (mặc định PostgreSQL là PRESERVE ROWS), còn lại thay bằng CTE/bảng thật; (4) COPY nằm trong transaction tường minh; (5) Test integration full cycle với PgBouncer transaction pooling trước khi lên production. Về sizing: tổng số backend PgBouncer mở cho một cặp (database, user) bị chặn bởi {{default_pool_size}}/{{max_db_connections}} của chính PgBouncer, không nhân với số pod như khi mỗi pod tự mở pool thẳng vào PostgreSQL — đó mới là lý do pool hai tầng này giảm tải cho DB.
`,
  rubric: [
    'Giải thích đúng transaction pooling: mỗi transaction lấy backend có thể khác nhau nên trạng thái theo session của backend (named prepared, session SET, temp table sống qua transaction) không theo client; nêu được ngoại lệ SET LOCAL và ON COMMIT DROP trong cùng transaction vẫn chạy được',
    'Phân biệt đúng 3 chế độ: session (hỗ trợ đầy đủ tính năng theo session, tốn slot backend), transaction (tiết kiệm slot, tính năng theo session qua transaction không được bảo đảm), statement (tiết kiệm nhất, chỉ autocommit, cấm transaction đa câu lệnh)',
    'Đề xuất sửa đúng: prepared chọn một trong hai — PgBouncer 1.21+ bật max_prepared_statements > 0 để tự prepare lại, hoặc pgjdbc prepareThreshold=0 phía client (prepare_threshold không phải setting PgBouncer); bỏ session SET dùng SET LOCAL/ALTER ROLE-DATABASE SET; temp table ON COMMIT DROP cùng transaction hoặc CTE; COPY trong transaction tường minh',
    'Phản biện đúng: Nếu bắt buộc tính năng theo session qua nhiều transaction -> chuyển session pooling (tăng giới hạn connection phía server)',
    'Có lỗi hay gặp: nhầm tên setting PgBouncer/pgjdbc, nhầm SET với SET LOCAL, tưởng mặc định temp table là ON COMMIT DROP, dùng SQL PREPARE/EXECUTE, dựa vào options=-c qua PgBouncer, thiếu test integration',
  ],
  tags: ['postgresql','pgbouncer','transaction-pooling','session-pooling','statement-pooling','prepared-statement','set-local','temp-table','copy-tostdout','hikari','jdbc','spring-boot'],
},
{
  id: 'lab-sql-092',
  category: 'sql',
  title: 'Trang phân trang OFFSET lớn chậm: OFFSET 100.000 quét và loại bỏ 100.000 dòng, sửa seek method (keyset pagination)',
  level: 'senior',
  scenario: `**Bối cảnh.** Hệ thống quản lý đơn hàng **OrderFlow** (Spring Boot 3.3, PostgreSQL 15.6 trên RDS, 8 vCPU / 64 GB RAM). Bảng {{orders}} lưu **20 triệu dòng** (~6 GB heap + 2,5 GB index). Có chỉ mục {{idx_orders_created_id}} trên {{(created_at DESC, id DESC)}} để hỗ trợ danh sách đơn hàng mới nhất. API tra cứu đơn hàng phân trang:
~~~sql
SELECT * FROM orders ORDER BY created_at DESC, id DESC LIMIT 20 OFFSET $1;
~~~
Trang đầu (OFFSET 0) nhanh khoảng **20 ms**. Nhưng khi khách hàng cuộn đến trang sâu (OFFSET 100.000) lại chậm khoảng **3.200 ms**, CPU RDS 70%. EXPLAIN ANALYZE cho thấy planner dùng Index Scan theo chỉ mục (không cần Sort vì thứ tự index khớp ORDER BY), nhưng node Index Scan trả **100.020 dòng** và node Limit chỉ giữ lại 20 dòng — nghĩa là PostgreSQL đã quét và loại bỏ 100.000 dòng trước khi trả kết quả. Càng đến trang sau, OFFSET lớn hơn, quét càng nhiều, chậm càng nhiều, chi phí tăng gần tuyến tính theo OFFSET.

**Triệu chứng (20/09/2026).** GET /api/v1/orders?page=1 (OFFSET 0) → 20 ms. GET /api/v1/orders?page=5001 (OFFSET 100.000) → 3.200 ms. Buffers đọc khoảng 98.000 trang. Các trang sau càng chậm hơn, đe dọa làm quá tải DB khi khách hàng cuộn sâu liên tục.

**Việc bạn có.** Hai artifact: EXPLAIN trước (OFFSET) và EXPLAIN sau (seek method), kèm log ứng dụng ghi latency từng trang. Hãy giải thích tại sao OFFSET lớn lại chậm dù có chỉ mục, và sửa sao cho latency không phụ thuộc vào độ sâu trang.`,
  artifacts: [
    {
      name: 'explain-offset-100k.txt',
      lang: 'text',
      content: `-- 2026-09-20 10:15:00 +07, orderflow-primary (PostgreSQL 15.6)
orderflow=# EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM orders ORDER BY created_at DESC, id DESC LIMIT 20 OFFSET 100000;
                                                               QUERY PLAN
----------------------------------------------------------------------------------------------------------------------------
 Limit  (cost=0.43..3485.43 rows=20 width=120) (actual time=3180.123..3180.145 rows=20 loops=1)
   Buffers: shared hit=98100 read=200
   ->  Index Scan using idx_orders_created_id on orders  (cost=0.43..17427.15 rows=100020 width=120) (actual time=0.023..3180.098 rows=100020 loops=1)
         Buffers: shared hit=98100 read=200
 Planning Time: 0.234 ms
 Execution Time: 3180.162 ms
-- Index Scan quét 100.020 entries chỉ mục + fetch 100.020 heap tuple, rồi Limit bỏ qua 100.000 dòng giữ 20.
-- Chi phí tăng theo OFFSET: đọc 98.100 trang buffer, thời gian 3.18 giây.`,
    },
    {
      name: 'explain-seek-method.txt',
      lang: 'text',
      content: `-- Sau khi lấy cursor trang trước: created_at = '2026-09-19 23:59:59.999+07', id = 88213
orderflow=# EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM orders
WHERE (created_at, id) < ('2026-09-19 23:59:59.999+07', 88213)
ORDER BY created_at DESC, id DESC LIMIT 20;
                                                               QUERY PLAN
----------------------------------------------------------------------------------------------------------------------------
 Limit  (cost=0.43..8.45 rows=20 width=120) (actual time=0.041..0.043 rows=20 loops=1)
   Buffers: shared hit=8
   ->  Index Scan using idx_orders_created_id on orders  (cost=0.43..8.45 rows=20 width=120) (actual time=0.031..0.035 rows=20 loops=1)
         Index Cond: ((created_at, id) < ('2026-09-19 23:59:59.999+07'::timestamptz, 88213))
         Buffers: shared hit=8
 Planning Time: 0.156 ms
 Execution Time: 0.046 ms
-- Seek method: Index Cond trực tiếp, chỉ đọc 20 dòng, thời gian 0,046 ms, không phụ thuộc vào độ sâu trang.`,
    },
    {
      name: 'app-orders-pagination.log',
      lang: 'text',
      content: `2026-09-20 10:14:55.112 INFO  [http-nio-8080-exec-12] c.o.OrderController : GET /api/v1/orders?page=1 -> 200 in 20 ms (OFFSET 0)
2026-09-20 10:15:00.445 INFO  [http-nio-8080-exec-13] c.o.OrderController : GET /api/v1/orders?page=5001 -> 200 in 3201 ms (OFFSET 100000)
2026-09-20 10:15:05.884 INFO  [http-nio-8080-exec-14] c.o.OrderController : GET /api/v1/orders?page=10001 -> 200 in 6450 ms (OFFSET 200000)
-- Latency tăng gần tuyến tính theo OFFSET: 20 ms -> 3.200 ms -> 6.450 ms.
-- Các trang sau càng chậm, CPU RDS 70% khi nhiều khách hàng cuộn sâu cùng lúc.`,
    },
  ],
  questions: [
    'Vì sao OFFSET lớn lại chậm dù có chỉ mục idx_orders_created_id khớp ORDER BY? Giải thích chính xác gì xảy ra ở node Index Scan và Limit.',
    'Tính toán chi phí: OFFSET 100.000 có nghĩa là PostgreSQL quét bao nhiêu dòng chỉ mục và heap tuple trước khi giữ lại 20 dòng? Chi phí thay đổi thế nào khi OFFSET tăng gấp đôi?',
    'Sửa bằng seek method (keyset pagination) thế nào? Viết lại SQL, giải thích tại sao chỉ đọc 20 dòng, và nêu hạn chế (không nhảy trang ngẫu nhiên).',
  ],
  hints: [
    'OFFSET không bỏ qua trực tiếp trên chỉ mục theo cách miễn phí: PostgreSQL vẫn phải đi qua OFFSET + LIMIT entries của chỉ mục, fetch heap tuple tương ứng, rồi mới loại bỏ OFFSET dòng. Chi phí đọc buffer tăng tuyến tính theo OFFSET.',
    'Seek method: nhớ cột cuối trang trước (created_at, id), dùng WHERE (created_at, id) < (cursor_created, cursor_id) ORDER BY ... LIMIT 20. PostgreSQL hỗ trợ so sánh ROW constructor trên B-tree -> Index Cond trực tiếp, chỉ quét 20 dòng.',
    'Hạn chế seek method: không hỗ trợ "trang 5000" trực tiếp (chỉ đi tuần tự từ đầu), phù hợp cuộn vô hạn / xem thêm. Nếu cần nhảy trang, phải giữ danh sách cursor hoặc chấp nhận OFFSET cho trang đầu tiên rồi seek sau đó.',
  ],
  answer: `**Tóm tắt:** Câu phân trang {{SELECT * FROM orders ORDER BY created_at DESC, id DESC LIMIT 20 OFFSET $1}} có chỉ mục {{idx_orders_created_id}} trên {{(created_at DESC, id DESC)}} nhưng OFFSET lớn vẫn chậm. PostgreSQL dùng Index Scan theo thứ tự chỉ mục, nhưng node Index Scan trả **100.020 dòng** và node Limit chỉ giữ lại 20 — nghĩa là quét 100.020 entries chỉ mục, fetch 100.020 heap tuple, rồi **loại bỏ 100.000 dòng**. Chi phí đọc buffer khoảng 98.100 trang, thời gian 3,18 giây, và tăng gần tuyến tính theo OFFSET (trang 10001 OFFSET 200.000 → 6,45 giây). Sửa: dùng **seek method / keyset pagination** — nhớ cột cuối trang trước (created_at, id), truy vấn {{WHERE (created_at, id) < (cursor_created, cursor_id) ORDER BY created_at DESC, id DESC LIMIT 20}}. PostgreSQL chuyển thành Index Cond trực tiếp trên chỉ mục B-tree, chỉ đọc 20 dòng → 0,046 ms, latency không phụ thuộc độ sâu trang. Hạn chế: không nhảy trang ngẫu nhiên ("trang 5000"), chỉ đi tuần tự, phù hợp cuộn vô hạn.

### Nguyên nhân gốc, từng bước
1. Bảng {{orders}} 20 triệu dòng, chỉ mục {{idx_orders_created_id}} (created_at DESC, id DESC) khớp ORDER BY nên planner không cần Sort.
2. Câu có OFFSET 100.000 + LIMIT 20. PostgreSQL đi qua chỉ mục từ đầu, fetch heap tuple theo thứ tự, đếm 100.000 dòng rồi bỏ qua, giữ 20 dòng cuối.
3. Node Index Scan trả 100.020 dòng (100.000 bỏ + 20 giữ), node Limit giữ 20. Mỗi dòng heap cần đọc buffer -> 98.100 trang buffer, 3,18 giây.
4. OFFSET càng lớn, quét càng nhiều, chi phí gần tuyến tính. Trang 10001 (OFFSET 200.000) → 6,45 giây. Nhiều khách hàng cuộn sâu cùng lúc -> CPU 70%, quá tải DB.
5. Root cause: OFFSET không miễn phí — PostgreSQL phải thực tế đọc và loại bỏ OFFSET dòng trước khi trả LIMIT dòng, dù chỉ mục giúp tránh Sort.

### Dẫn chứng
- Artifact 1: EXPLAIN OFFSET 100.000 -> **Index Scan ... rows=100020**, **Limit ... rows=20**, **Buffers: shared hit=98100**, **Execution Time: 3180.162 ms**.
- Artifact 2: EXPLAIN seek method -> **Index Cond: ((created_at, id) < ...)**, **rows=20**, **Buffers: shared hit=8**, **Execution Time: 0.046 ms**.
- Artifact 3: latency 20 ms (OFFSET 0) -> 3.200 ms (OFFSET 100.000) -> 6.450 ms (OFFSET 200.000), tăng gần tuyến tính.

### Cách sửa
1. **Seek method / keyset pagination** (khuyên dùng):
~~~sql
-- Lấy cursor từ trang trước: (created_at_cuoi, id_cuoi)
SELECT * FROM orders
WHERE (created_at, id) < ($1, $2)
ORDER BY created_at DESC, id DESC
LIMIT 20;
~~~
   PostgreSQL hỗ trợ so sánh ROW constructor trên chỉ mục B-tree -> Index Cond trực tiếp -> chỉ đọc 20 dòng -> 0,046 ms.
2. Giao diện: thay "trang N / OFFSET" bằng "xem thêm" (Load more) cuộn vô hạn, truyền cursor (created_at, id) của dòng cuối trang hiện tại.
3. Nếu bắt buộc nhảy trang ngẫu nhiên: giữ OFFSET chỉ cho vài trang đầu (ví dụ OFFSET < 5000), sau đó chuyển seek; hoặc giữ danh sách cursor đã đi qua.
4. **Đo lại**: EXPLAIN (ANALYZE, BUFFERS) trước/sau, so sánh Execution Time, Buffers, số rows node Index Scan. Đảm bảo Index Scan rows ≈ LIMIT, không phải OFFSET + LIMIT.

### Phòng ngừa
- Code review SQL phân trang: bắt buộc có EXPLAIN trên staging với dữ liệu tỉ lệ production; kiểm tra node Index Scan/Seq Scan rows không bao gồm OFFSET lớn.
- Không dùng OFFSET lớn trên bảng > 1 triệu dòng; ưu tiên seek method cho cuộn vô hạn.
- Theo dõi latency các trang sâu: nếu latency tăng theo OFFSET => đang bị tốn hao OFFSET.
- Chuẩn hóa: chỉ mục composite khớp ORDER BY (created_at DESC, id DESC) để seek method dùng Index Cond, tránh Sort.

> Senior tip: **OFFSET là "kẻ thù của phân trang sâu" — PostgreSQL vẫn phải đọc và ném đi OFFSET dòng trước khi trả LIMIT, chi phí tăng theo OFFSET chứ không phải theo kích thước trang.** Có chỉ mục thì tránh Sort, nhưng không tránh được việc đọc OFFSET heap tuple. Quy tắc vàng: phân trang sâu dùng seek method (keyset pagination) với cursor (cột ORDER BY), chỉ đọc LIMIT dòng, latency không phụ thuộc độ sâu. Giao diện hãy dùng "xem thêm" thay vì "trang N". Và nhớ: chỉ mục giúp tránh Sort, OFFSET giúp ném dữ liệu — hai việc khác nhau.`,
  rubric: [
    'Giải thích đúng: OFFSET lớn chậm vì PostgreSQL quét OFFSET + LIMIT entries chỉ mục, fetch heap tuple, rồi loại bỏ OFFSET dòng; chỉ mục tránh Sort nhưng không tránh đọc OFFSET heap tuple',
    'Tính toán đúng: OFFSET 100.000 -> Index Scan rows=100.020 (quét 100.020, giữ 20), buffers ~98.100, chi phí gần tuyến tính theo OFFSET',
    'Đề xuất sửa đúng: seek method WHERE (created_at, id) < (cursor_created, cursor_id) ORDER BY ... LIMIT 20, Index Cond trực tiếp, chỉ đọc 20 dòng, latency không phụ thuộc độ sâu',
    'Nêu đúng hạn chế seek method: không nhảy trang ngẫu nhiên ("trang 5000"), chỉ đi tuần tự, phù hợp cuộn vô hạn',
    'Có cách đo và phòng ngừa: EXPLAIN trước/sau, kiểm tra Index Scan rows ≈ LIMIT, code review bắt buộc EXPLAIN, chỉ mục composite khớp ORDER BY',
  ],
  tags: ['postgresql','pagination','offset','limit','seek-method','keyset-pagination','index-scan','explain-analyze','query-performance'],
},
{
  id: 'lab-sql-093',
  category: 'sql',
  title: 'COUNT(*) chậm trên bảng lớn: Seq Scan toàn bộ bảng 50 triệu dòng 3 giây, đổi dùng reltuples ước lượng hoặc bảng đếm riêng',
  level: 'senior',
  scenario: `**Bối cảnh.** Hệ thống quản lý đơn hàng **OrderFlow** (Spring Boot 3.3, PostgreSQL 15.6 trên RDS, 8 vCPU / 64 GB RAM). Bảng {{orders}} lưu **50 triệu dòng** (~14 GB heap). Trang quản trị hiển thị thẻ "Tổng số đơn hàng" bằng câu:
~~~sql
SELECT COUNT(*) FROM orders;
~~~
Mỗi lần tải trang quản trị, PostgreSQL phải **Seq Scan toàn bộ bảng** để đếm chính xác từng dòng -> **3.200 ms**, đọc 1,8 triệu trang buffer, CPU RDS nhảy 95%. EXPLAIN ANALYZE cho thấy Aggregate -> Seq Scan on orders, rows=50.000.000, thời gian 3 giây. COUNT(*) chính xác không có lối tắt: nó phải đếm toàn bộ số dòng còn sống trong một lần chạy — kể cả khi planner chọn Index Only Scan trên index nhỏ nhất (nếu visibility map cho phép bỏ qua heap) thì nó vẫn quét toàn bộ index, chi phí tỷ lệ với số dòng, nên trên bảng 50 triệu dòng vẫn tốn giây.

**Triệu chứng (21/09/2026).** GET /api/v1/admin/stats -> 3.200 ms mỗi lần. Các thao tác quản trị khác bị kéo theo vì CPU DB cao. DBA nghĩ thêm chỉ mục sẽ giải quyết: đúng là planner có thể dùng Index Only Scan trên index nhỏ nhất khi visibility map all-visible, nhưng lần chạy này planner vẫn chọn Seq Scan, và dù dùng index-only thì vẫn phải quét toàn bộ index 50 triệu entries chứ không đếm được trong O(1).

**Việc bạn có.** Ba artifact: EXPLAIN trước (COUNT(*) chính xác), thống kê reltuples từ pg_class, và log ứng dụng. Hãy giải thích tại sao COUNT(*) chậm dù có chỉ mục, và đề xuất cách thay thế nhanh (ước lượng hoặc bảng đếm riêng) kèm trade-off.`,
  artifacts: [
    {
      name: 'explain-count-before.txt',
      lang: 'text',
      content: `-- 2026-09-21 09:30:00 +07, orderflow-primary (PostgreSQL 15.6)
orderflow=# EXPLAIN (ANALYZE, BUFFERS) SELECT COUNT(*) FROM orders;
                                                               QUERY PLAN
----------------------------------------------------------------------------------------------------------------------------
 Aggregate  (cost=1180234.50..1180234.51 rows=1 width=8) (actual time=3180.123..3180.125 rows=1 loops=1)
   Buffers: shared hit=1800000 read=0
   ->  Seq Scan on orders  (cost=0.00..1155234.50 rows=25000000 width=0) (actual time=0.012..2980.456 rows=50000000 loops=1)
         Buffers: shared hit=1800000 read=0
 Planning Time: 0.123 ms
 Execution Time: 3180.162 ms
-- COUNT(*) chính xác: lần chạy này planner chọn Seq Scan toàn bộ 50 triệu dòng (Execution Time 3,18 giây, đọc 1,8 triệu trang buffer). Có lúc planner chọn Index Only Scan trên index nhỏ nhất nếu visibility map all-visible, nhưng vẫn phải quét toàn bộ index.`,
    },
    {
      name: 'pg-class-reltuples.txt',
      lang: 'text',
      content: `-- 2026-09-21 09:31:00 +07
orderflow=# SELECT relname, reltuples::bigint AS est_rows, pg_size_pretty(pg_relation_size('orders')) AS heap_size
FROM pg_class WHERE relname = 'orders';
   relname  | est_rows  | heap_size
-----------+-----------+-----------
  orders   |  49872341 | 14 GB
-- reltuples = 49.872.341 (≈ 50 triệu), lấy trong < 5 ms, là ước lượng từ lần ANALYZE gần nhất, không phải đếm chính xác.
-- Muốn biết lần ANALYZE gần nhất, xem pg_stat_user_tables.last_autoanalyze (cột này không nằm trong truy vấn trên).`,
    },
    {
      name: 'app-admin-stats.log',
      lang: 'text',
      content: `2026-09-21 09:29:58.112 INFO  [http-nio-8080-exec-12] c.o.AdminController : GET /api/v1/admin/stats -> 200 in 3201 ms (COUNT(*) orders)
2026-09-21 09:30:01.445 INFO  [http-nio-8080-exec-13] c.o.AdminController : GET /api/v1/admin/stats -> 200 in 3198 ms (COUNT(*) orders)
2026-09-21 09:30:05.884 WARN  [HikariPool-1 housekeeper] com.zaxxer.hikari.pool.HikariPool : Pool HikariPool-1 - Thread starvation or clock leap detected (housekeeper delta=6s).
-- Mỗi lần tải trang quản trị COUNT(*) -> 3,2 giây, CPU RDS 95%, nhiều request cùng lúc -> HikariCP thread starvation.`,
    },
  ],
  questions: [
    'Vì sao COUNT(*) trên bảng {{orders}} 50 triệu dòng lại tốn 3 giây (lần chạy này planner chọn Seq Scan), và thêm chỉ mục B-tree giúp được bao nhiêu? Vai trò của index-only scan và visibility map ở đây là gì?',
    'So sánh 3 phương án đếm: COUNT(*) chính xác (Seq Scan 3 giây), reltuples ước lượng (< 5 ms), bảng đếm riêng (chính xác, nhanh). Mỗi phương án trade-off gì về độ chính xác, chi phí ghi, độ trễ truy vấn?',
    'Đề xuất triển khai cho trang quản trị: dùng reltuples cho thẻ "khoảng 50 triệu đơn", hay bảng đếm riêng cho con số chính xác? Luận trì và viết SQL cho phương án chọn.',
  ],
  hints: [
    'COUNT(*) chính xác phải đếm mọi hàng còn sống theo snapshot (kiểm tra visibility xmin/xmax), nên không có phép đếm O(1). Nếu visibility map báo các trang heap đã all-visible, planner có thể dùng Index Only Scan trên index nhỏ nhất để đếm mà không vào heap — vẫn quét toàn bộ 50 triệu index entries, chỉ nhẹ hơn Seq Scan; các trang chưa all-visible vẫn phải vào heap kiểm tra, lúc đó planner thường chọn Seq Scan như trong artifact.',
    'pg_class.reltuples lưu ước lượng số dòng từ ANALYZE, lấy trong < 5 ms nhưng không chính xác (sai vài trăm nghìn tùy mức thay đổi sau lần analyze cuối).',
    'Bảng đếm riêng (counter table): cột count BIGINT, cập nhật cùng transaction khi INSERT/DELETE orders (UPDATE counter SET count = count + 1). Truy vấn count nhanh (1 hàng), chính xác, nhưng chi phí ghi thêm và cần xử lý transaction rollback (count cập nhật trong cùng transaction nên rollback tự động).',
  ],
  answer: `**Tóm tắt:** Câu {{SELECT COUNT(*) FROM orders}} trên bảng 50 triệu dòng (~14 GB heap): lần chạy này planner chọn **Seq Scan toàn bộ bảng** -> 3,18 giây, đọc 1,8 triệu trang buffer, CPU 95%. COUNT(*) chính xác không có lối tắt O(1): nó phải đếm mọi dòng còn sống với kiểm tra visibility/MVCC; nếu planner chọn được Index Only Scan trên index nhỏ nhất (khi visibility map ghi các trang heap đã all-visible) thì nó quét index thay vì heap — vẫn quét toàn bộ 50 triệu entries, chỉ nhẹ hơn chứ không tức thì, còn khi nhiều trang chưa all-visible thì planner chọn Seq Scan. Thay thế: (1) **reltuples** từ {{pg_class}} ước lượng số dòng trong < 5 ms (49.872.341 ≈ 50 triệu), đủ chính xác cho thẻ quản trị; hoặc (2) **bảng đếm riêng** (counter table) cập nhật cùng transaction -> chính xác và nhanh, nhưng chi phí ghi thêm. Không nên dùng COUNT(*) chính xác trên bảng lớn cho trang quản trị load thường xuyên.

### Nguyên nhân gốc, từng bước
1. Bảng {{orders}} 50 triệu dòng, heap 14 GB. Có chỉ mục nhưng COUNT(*) cần đếm chính xác số hàng thỏa điều kiện (không có WHERE -> toàn bộ bảng).
2. PostgreSQL COUNT(*) chính xác phải đếm mọi tuple còn sống theo snapshot của transaction (kiểm tra visibility dựa trên xmin/xmax), nên không tồn tại phép đếm O(1) từ metadata. Visibility map ghi trang heap nào đã all-visible: nếu bit all-visible được set, Index Only Scan dùng thẳng entry của index mà không vào heap; trang chưa set bit vẫn phải vào heap kiểm tra, làm index-only tốn kém và planner có thể chọn Seq Scan thay thế như lần chạy này.
3. Vì vậy "thêm index" không phải thuốc chữa: cùng lắm planner chuyển từ quét heap 14 GB sang quét một index nhỏ hơn nhưng vẫn 50 triệu entries và phụ thuộc visibility map. Muốn truy vấn tức thì phải tránh đếm chính xác mỗi lần chạy (ước lượng reltuples hoặc bảng counter).
4. EXPLAIN: Aggregate -> Seq Scan on orders, rows=50.000.000, Buffers 1.800.000, Execution Time 3,18 giây.
5. Nhiều request quản trị cùng chạy COUNT(*) -> CPU 95%, HikariCP thread starvation (housekeeper delta 6 giây).

### Dẫn chứng
- Artifact 1: EXPLAIN **Aggregate -> Seq Scan on orders**, rows=50.000.000, **Buffers: shared hit=1800000**, **Execution Time: 3180.162 ms**, không có chỉ mục trong plan.
- Artifact 2: {{reltuples}} = 49.872.341 (≈ 50 triệu), lấy < 5 ms, là ước lượng từ ANALYZE, heap 14 GB.
- Artifact 3: GET /api/v1/admin/stats -> 3.200 ms, CPU RDS 95%, HikariCP thread starvation.

### Cách sửa
1. **Dùng reltuples ước lượng** (khuyên dùng cho thẻ quản trị "khoảng"):
~~~sql
SELECT reltuples::bigint AS estimated_count FROM pg_class WHERE relname = 'orders';
~~~
   Kết quả 49.872.341, < 5 ms, đủ chính xác để hiển thị "khoảng 50 triệu đơn hàng". Cần ANALYZE định kỳ để reltuples mới.
2. **Bảng đếm riêng** (nếu cần chính xác):
~~~sql
CREATE TABLE order_counter (id INTEGER PRIMARY KEY, count BIGINT NOT NULL DEFAULT 0);
INSERT INTO order_counter(id, count) VALUES (1, 0) ON CONFLICT DO NOTHING; -- seed 1 hàng tồn tại vĩnh viễn; thiếu dòng này UPDATE ... WHERE id = 1 sẽ cập nhật 0 hàng
-- Khi INSERT orders: INSERT INTO orders (...) VALUES (...); UPDATE order_counter SET count = count + 1 WHERE id = 1;
-- Khi DELETE: DELETE FROM orders WHERE ...; UPDATE order_counter SET count = count - 1 WHERE id = 1;
-- Truy vấn: SELECT count FROM order_counter WHERE id = 1; (1 hàng, nhanh, chính xác)
~~~
   Cập nhật cùng transaction với orders -> chính xác. Chi phí ghi thêm (UPDATE counter mỗi đơn, và hàng counter duy nhất trở thành điểm tranh chấp khóa khi tải ghi rất cao), cần xử lý rollback (counter cập nhật trong cùng transaction orders nên rollback tự động).
3. **Không dùng COUNT(*) chính xác** trên bảng lớn cho trang quản trị tải thường xuyên. Nếu cần số chính xác hiếm khi, chạy COUNT(*) ngoài giờ cao điểm và chấp nhận nó quét toàn bộ bảng/index. (HyperLogLog chỉ ước lượng số giá trị khác nhau, không dùng để đếm tổng số dòng.)
4. **Kiểm tra statistics**: bật autovacuum analyze để reltuples mới; theo dõi pg_stat_user_tables.last_autoanalyze. Muốn giảm chi phí đếm chính xác, giữ VACUUM chạy để visibility map all-visible, khi đó planner có thể chọn Index Only Scan trên index nhỏ nhất thay cho Seq Scan (nhẹ hơn, vẫn tỷ lệ với số dòng).

### Phòng ngừa
- Code review SQL: COUNT(*) trên bảng > 1 triệu dòng phải được đánh giá, tránh dùng cho trang tải thường xuyên.
- Trang quản trị: hiển thị reltuples ước lượng hoặc đếm từ bảng counter, không chạy COUNT(*) chính xác mỗi lần tải.
- Monitoring: alert khi có câu COUNT(*) trên bảng lớn (pg_stat_statements, calls cao + total_time cao), alert CPU DB cao do Seq Scan bảng lớn.
- Chuẩn hóa: documentation cho dev "COUNT(*) chính xác phải quét toàn bộ bảng hoặc index nhỏ nhất trên PostgreSQL, tránh trên bảng lớn ở hot path".

> Senior tip: **COUNT(*) chính xác trên PostgreSQL không có đường tắt: dù planner chọn Seq Scan hay Index Only Scan trên index nhỏ nhất (khi visibility map all-visible), nó vẫn phải đếm toàn bộ số dòng, chi phí tăng theo kích thước bảng chứ không theo selectivity.** Thêm index chỉ giúp chuyển từ quét heap sang quét index nhỏ hơn — nhẹ hơn chứ không biến 3 giây thành 3 ms. Quy tắc vàng: trang quản trị/thống kê dùng reltuples (ước lượng, < 5 ms) hoặc bảng counter (chính xác, cập nhật cùng transaction), không chạy COUNT(*) chính xác mỗi lần tải. Nếu thực sự cần số chính xác hiếm khi, chạy ngoài giờ cao điểm. Đừng bao giờ để COUNT(*) trên bảng lớn nằm trong đường dẫn truy vấn thường xuyên (hot path) của ứng dụng.`,
  rubric: [
    'Giải thích đúng: COUNT(*) chính xác phải đếm mọi dòng còn sống (kiểm tra visibility/MVCC) nên không có lối tắt O(1); có thể dùng Index Only Scan trên index nhỏ nhất khi visibility map all-visible nhưng vẫn quét toàn bộ index, và planner có thể chọn Seq Scan khi heap fetches tốn kém',
    'Dẫn chứng đúng: EXPLAIN Aggregate -> Seq Scan on orders rows=50.000.000, buffers 1.800.000, Execution Time 3.18 giây; reltuples 49.872.341 < 5 ms',
    'Đề xuất đúng: reltuples từ pg_class cho ước lượng (thẻ quản trị), hoặc bảng đếm riêng cập nhật cùng transaction cho chính xác; viết SQL cả hai',
    'Trả đúng trade-off: reltuples nhanh nhưng không chính xác (sai vài trăm nghìn); bảng counter chính xác và nhanh đọc nhưng chi phí ghi thêm và rollback tự động cùng transaction',
    'Có phòng ngừa: code review COUNT(*) bảng lớn, monitoring pg_stat_statements/CPU, autovacuum analyze giữ reltuples mới, documentation',
  ],
  tags: ['postgresql','count','seq-scan','reltuples','pg-class','estimate','counter-table','query-performance','explain-analyze'],
},
{
  id: 'lab-sql-094',
  category: 'sql',
  title: 'ANALYZE vừa chạy xong vẫn đoán sai 14 lần: bốn cột tương quan khiến planner nhân chéo selectivity',
  level: 'senior',
  scenario: `**Bối cảnh.** Tập đoàn bán lẻ **GroupMart** chạy {{bi-service}} (Spring Boot 3.3, PostgreSQL **15.6** trên RDS, 8 vCPU / 64 GB RAM). Bảng {{sales_fact}} giữ **36.000.000 dòng** doanh thu trong 90 ngày gần nhất (13/08–10/11/2026, ~9,8 GB heap), mỗi dòng gắn thuộc tính của chuỗi cửa hàng do job ETL nối từ chiều cửa hàng: {{chain_id}}, {{chain_city}}, {{chain_region}}, {{chain_format}}, {{chain_banner}}, cộng {{ship_date}} và {{hub_id}}. Dashboard "Doanh thu tuần theo trung tâm giao hàng" chạy câu:

~~~sql
SELECT f.hub_id, h.hub_name, sum(f.amount) AS total
FROM sales_fact f
JOIN hub h ON h.id = f.hub_id
WHERE f.chain_id = 'CG07'
  AND f.chain_city = 'Hồ Chí Minh'
  AND f.chain_region = 'SOUTH'
  AND f.chain_format = 'HYPERMARKET'
  AND f.chain_banner = 'CG-BLUE'
  AND f.ship_date >= '2026-11-04' AND f.ship_date < '2026-11-11'
GROUP BY f.hub_id, h.hub_name;
~~~

**Triệu chứng (11/11/2026, 10:14).** Câu này tốn **6,8 giây**, CPU RDS 92% một core. Điều lạ: statistics **vừa được làm mới lúc 08:02 sáng nay** (job ETL luôn chạy {{ANALYZE sales_fact}} khi nạp xong), DBA đã chạy {{ANALYZE}} tay thêm lúc 09:40 mà plan không đổi chút nào. EXPLAIN ANALYZE cho thấy planner chọn **Nested Loop**, ước lượng chỉ **90.953 dòng** nhưng thực tế trả **1.288.000 dòng**.

**Điều đã thử, không ăn.** Tăng {{work_mem}} lên 512 MB, đề xuất tăng {{default_statistics_target}} lên 1000, một bạn đề xuất {{SET enable_nestloop = off}} cho session báo cáo.

**Việc bạn có.** Ba artifact: EXPLAIN ANALYZE lúc 10:14, snapshot thống kê kèm dữ liệu thật về quan hệ giữa năm cột chuỗi, và EXPLAIN sau khi thử một cách sửa ở 11:05. Hãy tìm nguyên nhân gốc vì sao ANALYZE mới không cứu được plan này, và đề xuất cách sửa bền vững.`,
  artifacts: [
    {
      name: 'explain-correlated-1014.txt',
      lang: 'text',
      content: `-- 2026-11-11 10:14:26 +07, RDS groupmart-primary (PostgreSQL 15.6)
groupmart=# EXPLAIN (ANALYZE, BUFFERS)
SELECT f.hub_id, h.hub_name, sum(f.amount) AS total
FROM sales_fact f
JOIN hub h ON h.id = f.hub_id
WHERE f.chain_id = 'CG07'
  AND f.chain_city = 'Hồ Chí Minh'
  AND f.chain_region = 'SOUTH'
  AND f.chain_format = 'HYPERMARKET'
  AND f.chain_banner = 'CG-BLUE'
  AND f.ship_date >= '2026-11-04' AND f.ship_date < '2026-11-11'
GROUP BY f.hub_id, h.hub_name;
                                                               QUERY PLAN
-----------------------------------------------------------------------------------------------------------------------------------------
 HashAggregate  (cost=914102.20..914102.26 rows=6 width=24) (actual time=6836.412..6839.880 rows=6 loops=1)
   Group Key: f.hub_id, h.hub_name
   Buffers: shared hit=2144117 read=312
   ->  Nested Loop  (cost=0.57..903412.10 rows=90953 width=16) (actual time=0.612..6831.205 rows=1288000 loops=1)
         Buffers: shared hit=2144117 read=312
         ->  Index Scan using idx_sales_fact_chain_date on sales_fact f  (cost=0.57..412850.30 rows=90953 width=16) (actual time=0.402..2105.331 rows=1288000 loops=1)
               Index Cond: ((chain_id = 'CG07'::text) AND (ship_date >= '2026-11-04'::date) AND (ship_date < '2026-11-11'::date))
               Filter: ((chain_city = 'Hồ Chí Minh'::text) AND (chain_region = 'SOUTH'::text) AND (chain_format = 'HYPERMARKET'::text) AND (chain_banner = 'CG-BLUE'::text))
               Buffers: shared hit=1988204 read=312
         ->  Index Scan using hub_pkey on hub h  (cost=0.43..8.45 rows=1 width=16) (actual time=0.003..0.004 rows=1 loops=1288000)
               Index Cond: (id = f.hub_id)
               Buffers: shared hit=155913 read=0
 Planning Time: 0.941 ms
 Execution Time: 6841.772 ms
-- rows ước lượng 90.953, thực tế 1.288.000 (lệch ~14 lần); Nested Loop quay hub_pkey 1.288.000 lần.`,
    },
    {
      name: 'stats-fresh-but-correlated.txt',
      lang: 'text',
      content: `-- 2026-11-11 10:20:03 +07, RDS groupmart-primary
groupmart=# SELECT relname, n_live_tup, n_mod_since_analyze, last_analyze, last_autoanalyze
            FROM pg_stat_user_tables WHERE relname = 'sales_fact';
   relname    | n_live_tup | n_mod_since_analyze |     last_analyze      |  last_autoanalyze
--------------+------------+---------------------+-----------------------+-----------------------
 sales_fact   |   36000000 |              184213 | 2026-11-11 08:02:14+07 | 2026-11-11 08:02:14+07
-- Statistics mới cách đây 2 giờ (ETL nạp xong lúc 08:00 và ANALYZE luôn). n_mod_since_analyze
-- 184.213 là phần phát sinh trong ngày, ngưỡng autoanalyze của bảng là 50.000 + 0.02*36.000.000 = 770.000.

groupmart=# SELECT reloptions FROM pg_class WHERE relname = 'sales_fact';
                     reloptions
------------------------------------------------------
 {autovacuum_analyze_scale_factor=0.02,autovacuum_analyze_threshold=50000}
-- Đã tune scale_factor theo bảng riêng; không phải vấn đề ngưỡng.

groupmart=# SELECT attname, n_distinct, most_common_vals, most_common_freqs
            FROM pg_stats WHERE tablename = 'sales_fact'
              AND attname IN ('chain_id','chain_city','chain_region','chain_format','chain_banner');
    attname     | n_distinct |          most_common_vals           |      most_common_freqs
----------------+------------+-------------------------------------+---------------------------
 chain_id       |          5 | {CG07,CG10,CG09}                    | {0.46,0.34,0.08}
 chain_city     |          4 | {"Hồ Chí Minh",Đà Nẵng,Hà Nội}     | {0.49,0.34,0.08}
 chain_region   |          3 | {SOUTH,CENTRAL,NORTH}               | {0.58,0.34,0.08}
 chain_format   |          3 | {HYPERMARKET,SUPERMARKET}           | {0.54,0.37}
 chain_banner   |          5 | {CG-BLUE,CG-PURPLE}                 | {0.46,0.34}
-- Tần suất từng cột riêng lẻ đều đúng với dữ liệu thật (đối chiếu truy vấn bên dưới).

groupmart=# SELECT chain_id, count(DISTINCT chain_city) AS cities,
                   count(DISTINCT chain_region) AS regions,
                   count(DISTINCT chain_format) AS formats,
                   count(DISTINCT chain_banner) AS banners, count(*) AS rows
            FROM sales_fact GROUP BY chain_id ORDER BY chain_id;
 chain_id | cities | regions | formats | banners |   rows
----------+--------+---------+---------+---------+----------
 CG07     |      1 |       1 |       1 |       1 | 16560000
 CG08     |      1 |       1 |       1 |       1 |  1080000
 CG09     |      1 |       1 |       1 |       1 |  2880000
 CG10     |      1 |       1 |       1 |       1 | 12240000
 CG11     |      1 |       1 |       1 |       1 |  3240000
-- Mỗi chain chỉ có đúng 1 thành phố / 1 vùng / 1 format / 1 banner: biết chain_id là biết cả bốn cột còn lại.

groupmart=# SELECT count(*) FROM pg_stats_ext WHERE tablename = 'sales_fact';
 count
-------
     0
-- Không có extended statistics nào trên bảng này.`,
    },
    {
      name: 'explain-after-extended-stats-1105.txt',
      lang: 'text',
      content: `-- 2026-11-11 11:05:40 +07, DBA thử sửa sau khi business xác nhận BI tool tự sinh thêm predicate thuộc tính
groupmart=# CREATE STATISTICS sales_fact_chain_stats (dependencies, mcv)
            ON chain_id, chain_city, chain_region, chain_format, chain_banner FROM sales_fact;
CREATE STATISTICS
groupmart=# ANALYZE sales_fact;
ANALYZE
-- ANALYZE lần này mất ~51 giây (phải dựng thêm thống kê đa biến trên mẫu).

groupmart=# EXPLAIN (ANALYZE, BUFFERS)
SELECT f.hub_id, h.hub_name, sum(f.amount) AS total
FROM sales_fact f
JOIN hub h ON h.id = f.hub_id
WHERE f.chain_id = 'CG07'
  AND f.chain_city = 'Hồ Chí Minh'
  AND f.chain_region = 'SOUTH'
  AND f.chain_format = 'HYPERMARKET'
  AND f.chain_banner = 'CG-BLUE'
  AND f.ship_date >= '2026-11-04' AND f.ship_date < '2026-11-11'
GROUP BY f.hub_id, h.hub_name;
                                                               QUERY PLAN
-----------------------------------------------------------------------------------------------------------------------------------------
 HashAggregate  (cost=238410.55..238411.03 rows=6 width=24) (actual time=609.104..610.733 rows=6 loops=1)
   Group Key: f.hub_id, h.hub_name
   Buffers: shared hit=1988204 read=312
   ->  Hash Join  (cost=1.92..229720.45 rows=1288368 width=16) (actual time=0.512..598.441 rows=1288000 loops=1)
         Hash Cond: (h.id = f.hub_id)
         Buffers: shared hit=1988204 read=312
         ->  Seq Scan on hub h  (cost=0.00..26.40 rows=1240 width=16) (actual time=0.003..0.012 rows=1240 loops=1)
         ->  Hash  (cost=1.20..1.20 rows=1240 width=16) (actual time=0.118..0.118 rows=1240 loops=1)
               Buckets: 2048  Batches: 1  Memory Usage: 79kB
               ->  Index Scan using idx_sales_fact_chain_date on sales_fact f  (cost=0.57..412850.30 rows=1288368 width=16) (actual time=0.402..2103.882 rows=1288000 loops=1)
                     Index Cond: ((chain_id = 'CG07'::text) AND (ship_date >= '2026-11-04'::date) AND (ship_date < '2026-11-11'::date))
                     Filter: ((chain_city = 'Hồ Chí Minh'::text) AND (chain_region = 'SOUTH'::text) AND (chain_format = 'HYPERMARKET'::text) AND (chain_banner = 'CG-BLUE'::text))
 Planning Time: 1.104 ms
 Execution Time: 611.890 ms
-- rows ước lượng 1.288.368 khớp thực tế 1.288.000; Nested Loop (loops 1.288.000) đổi sang Hash Join (loops=1).`,
    },
  ],
  questions: [
    'Statistics vừa làm mới lúc 08:02, tần suất từng cột đều đúng, vậy vì sao planner vẫn ước lượng 90.953 dòng trong khi thực tế là 1.288.000? Chỉ ra phép nhân nào gây sai và vì sao phép nhân đó sai trong trường hợp này.',
    'Việc plan không có dòng Rows Removed by Filter nào dưới Index Scan và bảng đếm distinct theo chain_id cho biết điều gì về quan hệ giữa năm cột? Hiện tượng này gọi là gì?',
    'Đánh giá ba đề xuất: tăng default_statistics_target, SET enable_nestloop = off, và CREATE STATISTICS đa biến. Bạn chọn cách sửa nào về ngắn hạn và dài hạn, vì sao ANALYZE thêm lần nữa không giúp gì?',
  ],
  hints: [
    'Planner nhân selectivity của từng predicate: 0,46 (chain) × 0,49 (city) × 0,58 (region) × 0,54 (format) × 0,46 (banner) × 0,0778 (ngày) ≈ 0,00253, nhân 36 triệu được ~90.953. Nhưng năm cột mô tả cùng một chuỗi nên không độc lập.',
    'Mỗi chain_id chỉ có đúng 1 giá trị ở bốn cột còn lại (bảng đếm distinct đều bằng 1) và plan không có dòng Rows Removed by Filter (PostgreSQL chỉ in dòng này khi có ít nhất một dòng bị Filter loại): lọc thêm bốn predicate thuộc tính không loại thêm dòng nào sau khi đã lọc chain_id.',
    'Extended statistics loại dependencies phát hiện phụ thuộc hàm và MCV đa biến lưu tần suất tổ hợp; nó dạy planner rằng các predicate này đi cùng nhau. Tăng statistics target chỉ làm chính xác hơn từng cột riêng lẻ, vẫn nhân chéo như cũ.',
  ],
  answer: `**Tóm tắt:** Statistics **mới nguyên** (ANALYZE 08:02, tần suất từng cột đều đúng) nhưng planner vẫn ước lượng **90.953 dòng** thay vì **1.288.000** (sai ~14 lần) nên chọn **Nested Loop** với 1.288.000 lần tra khóa chính bảng {{hub}}. Nguyên nhân: planner giả định các predicate trong {{WHERE}} **độc lập** và nhân độ chọn lọc (selectivity) của từng cột: 0,46 × 0,49 × 0,58 × 0,54 × 0,46 × 0,0778 ≈ 0,00253. Nhưng {{chain_id}}, {{chain_city}}, {{chain_region}}, {{chain_format}}, {{chain_banner}} hoàn toàn **tương quan**: mỗi chuỗi chỉ có đúng một giá trị ở bốn cột còn lại (phụ thuộc hàm), nên lọc thêm bốn predicate thuộc tính không loại thêm dòng nào — bằng chứng là plan không xuất hiện dòng {{Rows Removed by Filter}} nào dưới Index Scan (dòng này chỉ được in khi có dòng bị Filter loại). Sửa ngắn hạn: bỏ predicate thừa, chỉ giữ {{chain_id}} và khoảng ngày. Sửa dài hạn: {{CREATE STATISTICS ... (dependencies, mcv)}} cho nhóm cột này rồi ANALYZE lại; planner ước lượng 1.288.368 dòng, đổi sang **Hash Join**, còn **612 ms**.

### Kiến thức nền trong 2 phút
**Planner** (bộ lập kế hoạch) của PostgreSQL là phần chọn cách chạy câu SQL (Nested Loop, Hash Join, Merge Join...) dựa trên estimated cost. Để tính cost, nó cần biết mỗi bước lọc ra bao nhiêu dòng — con số này gọi là **ước lượng số dòng**, lấy từ **statistics** do {{ANALYZE}} sinh ra bằng cách lấy mẫu dữ liệu.

Ba khái niệm then chốt của bài này:
- **Selectivity (độ chọn lọc):** tỉ lệ dòng thỏa một điều kiện. Ví dụ {{chain_id = 'CG07'}} chiếm 46% bảng nên selectivity 0,46.
- **Giả định độc lập (independence assumption):** với nhiều điều kiện nối bằng AND, planner mặc định nhân các selectivity lại. Ví dụ đời thường: nếu 46% dân là nữ và 49% dân ở thành phố lớn, planner "đoán" 0,46 × 0,49 = 22,5% là nữ ở thành phố lớn. Cách đoán này đúng khi hai tính chất không liên quan, sai nặng khi chúng dính nhau (như "biết là sinh viên thì gần như chắc chắn dưới 30 tuổi").
- **Phụ thuộc hàm (functional dependency):** biết giá trị cột A là suy ra chắc chắn giá trị cột B. Ở đây mỗi {{chain_id}} chỉ có đúng 1 {{chain_city}}, 1 {{chain_region}}, 1 {{chain_format}}, 1 {{chain_banner}} nên bốn cột sau là hàm của cột đầu. Với dữ liệu dính như vậy, xác suất chung bằng xác suất của một mình {{chain_id}}, không phải tích của năm xác suất.

### Nguyên nhân gốc, từng bước
1. Job ETL nối thuộc tính chuỗi vào bảng fact (denormalization) để BI khỏi join chiều cửa hàng. Hậu quả: năm cột cùng mô tả một thực thể. Dashboard do BI tool sinh câu SQL tự thêm predicate thuộc tính mô tả bên cạnh khóa.
2. 08:02 {{ANALYZE sales_fact}} chạy xong. Statistics từng cột đúng: CG07 = 0,46; Hồ Chí Minh = 0,49; SOUTH = 0,58; HYPERMARKET = 0,54; CG-BLUE = 0,46 (nhìn artifact 2, khớp với số dòng thật).
3. 10:14 planner tính selectivity của cả WHERE bằng phép nhân độc lập: 0,46 × 0,49 × 0,58 × 0,54 × 0,46 × 0,0778 (khoảng 7 ngày trong 90 ngày histogram) ≈ 0,00253. Nhân 36.000.000 được **90.953 dòng**.
4. Thực tế: {{chain_id = 'CG07'}} đã chiếm 46% và toàn bộ dòng CG07 đều thỏa bốn predicate còn lại (mỗi chuỗi có đúng một city/region/format/banner), nên số thật là 0,46 × 0,0778 × 36.000.000 ≈ **1.288.000 dòng**. Lệch ~14 lần, toàn bộ phần lệch rơi vào bốn predicate thừa: 1,288 triệu dòng qua được Index Cond rồi qua cả Filter mà không bị loại dòng nào (plan không có dòng {{Rows Removed by Filter}}).
5. Với "90.953 dòng ở vòng ngoài", **Nested Loop** tra khóa chính bảng {{hub}} được tính là rẻ: lặp 90.953 lần, mỗi lần một Index Scan nhỏ. Thực tế vòng lặp chạy **1.288.000 lần** → 6,8 giây, CPU 92% một core (dữ liệu đã nằm trong buffer cache nên là bài toán CPU).
6. ANALYZE tay lúc 09:40 không thay đổi gì vì statistics vốn đã mới — cái sai không nằm ở độ tươi của số liệu từng cột mà ở **mô hình nhân chéo** của planner. Đây là điểm khác hẳn lỗi statistics lỗi thời.

~~~text
Planner nghĩ:  CG07 (46%)  x  HCMC (49%)  x  SOUTH (58%)  x  HYPER (54%)  x  BLUE (46%)  x  7 ngày (7,78%)
             = 0,25%  ->  90.953 dòng            (sai: năm cột là cùng một chuỗi)
Thực tế:       CG07 (46%)  x  7 ngày (7,78%)  = 3,58%  ->  1.288.000 dòng
             (lọc thêm city/region/format/banner loại 0 dòng: không có dòng Rows Removed by Filter)
~~~

### Dẫn chứng
- Artifact 1: **Nested Loop rows=90953 (actual rows=1288000 loops=1)**, vòng trong **Index Scan hub_pkey loops=1288000**, dưới Index Scan **không có dòng Rows Removed by Filter** (0 dòng bị loại), Execution Time **6841.772 ms**.
- Artifact 2: {{last_analyze = 2026-11-11 08:02:14}}, {{n_mod_since_analyze = 184213}} nhỏ hơn ngưỡng 770.000, reloptions đã có {{autovacuum_analyze_scale_factor=0.02}} — loại trừ nguyên nhân statistics cũ và ngưỡng autoanalyze.
- Artifact 2: bảng đếm distinct theo {{chain_id}} đều bằng **1** ở cả bốn cột; {{pg_stats_ext}} đếm được **0** extended statistics.
- Artifact 3: sau {{CREATE STATISTICS (dependencies, mcv)}} + {{ANALYZE}}, ước lượng **1.288.368** khớp thực tế **1.288.000**, plan đổi sang **Hash Join loops=1**, Execution Time **611.890 ms**.

### Cách sửa
**Ngắn hạn (hôm nay):**
- **Bỏ predicate thừa:** sửa template câu báo cáo/BI chỉ giữ {{chain_id = 'CG07'}} và khoảng {{ship_date}}. Planner khi đó tính 0,46 × 0,0778 × 36.000.000 ≈ 1.288.000 và tự chọn Hash Join — không cần thêm statistics nào. Đây là cách sửa rẻ và chắc nhất nếu sửa được phía BI.
- **{{SET enable_nestloop = off}}** cho session báo cáo chỉ là thuốc giảm đau tạm thời: nó ép Hash Join cho câu này nhưng che mất nguyên nhân và có thể làm chậm các câu khác trong cùng session.

**Dài hạn:**
- Nếu BI tool không sửa được hoặc còn nhiều truy vấn lọc nhóm cột này theo các tổ hợp khác nhau, tạo **extended statistics**: {{CREATE STATISTICS sales_fact_chain_stats (dependencies, mcv) ON chain_id, chain_city, chain_region, chain_format, chain_banner FROM sales_fact;}} rồi {{ANALYZE sales_fact;}}. Loại **dependencies** ghi nhận mức độ phụ thuộc hàm (chain_id quyết định bốn cột kia), loại **mcv** lưu tần suất của tổ hợp giá trị hay gặp. Planner dùng cả hai để tính selectivity chung thay vì nhân chéo mù quáng. Extended statistics đa biến có từ PostgreSQL 10 (dependencies) và 14 (mcv), chạy được trên bản 15.6 đang dùng.
- Chỉ tạo extended statistics cho **nhóm cột thường bị lọc cùng nhau** vì ANALYZE phải dựng thêm thống kê cho mẫu (lần này mất ~51 giây thay vì vài giây) và tốn dung lượng lưu thống kê. Không tạo tràn lan cho mọi cặp cột.
- Theo dõi các câu có tỉ lệ **rows thực tế / rows ước lượng lệch quá 10 lần** bằng {{auto_explain}} hoặc so EXPLAIN thủ công; lệch lớn mà statistics còn mới thì nghi ngay tương quan cột bị planner nhân chéo.
- Về lâu dài cân nhắc bỏ bớt cột thuộc tính trùng lặp khỏi bảng fact nếu reporting không cần lọc theo chúng, giảm bề mặt sinh predicate thừa.

**Về ba đề xuất đã nêu:**
- **Tăng {{default_statistics_target}} lên 1000:** không chữa được gốc. Nó làm histogram/MCV từng cột chính xác hơn, nhưng planner vẫn nhân năm selectivity độc lập lại với nhau. Số từng cột vốn đã đúng sẵn.
- **{{SET enable_nestloop = off}}:** chữa triệu chứng cho một câu, phá các câu khác có thể thật sự hợp Nested Loop. Chỉ nên dùng làm cứu hỏa vài giờ.
- **ANALYZE lại lần nữa:** vô ích trong trường hợp này vì statistics đã mới từ 08:02; ANALYZE chỉ cập nhật số liệu từng cột, không dạy planner về tương quan giữa các cột. Chỉ sau khi tạo extended statistics thì ANALYZE mới có thêm việc để làm.

### Phòng ngừa và monitoring
- Bật {{auto_explain}} với {{log_analyze = on}} cho role báo cáo và cảnh báo khi tỉ lệ actual/estimated vượt 10 lần ở node lớn.
- Khi thêm cột thuộc tính vào bảng fact bằng denormalization, rà soát xem BI có sinh predicate trên các cột phụ thuộc hàm không; ưu tiên lọc theo khóa tự nhiên duy nhất.
- Khi planner sai mà statistics còn mới, kiểm tra ngay: (1) bảng đếm distinct để tìm phụ thuộc hàm, (2) {{pg_stats_ext}} đã có thống kê đa biến chưa.
- Đưa {{CREATE STATISTICS}} vào quy trình thay đổi schema cùng với migration, kèm {{ANALYZE}} sau khi tạo.

### Lỗi hay gặp
- Cứ chạy ANALYZE mỗi khi plan xấu mà không kiểm tra statistics đã mới chưa — tốn thời gian và kết luận sai "DB hết thuốc".
- Tăng {{default_statistics_target}} cho mọi cột với hy vọng planner "đoán đúng hơn" trong khi lỗi nằm ở giả định độc lập.
- Tạo extended statistics nhưng quên {{ANALYZE}} nên thống kê đa biến không được dựng.
- Ép plan bằng hint/{{enable_nestloop = off}} dài hạn rồi quên mất nguyên nhân, đến khi dữ liệu đổi thì vỡ chỗ khác.

### Trả lời mẫu khi phỏng vấn
"Statistics mới lúc 8 giờ sáng, tần suất từng cột đều đúng, nhưng planner vẫn ước lượng 90.953 dòng thay vì 1,288 triệu. Lý do là planner giả định các điều kiện độc lập và nhân selectivity: 0,46 nhân 0,49 nhân 0,58 nhân 0,54 nhân 0,46. Năm cột chain_id, city, region, format, banner lại mô tả cùng một chuỗi — mỗi chuỗi chỉ có một giá trị ở bốn cột kia, nên lọc thêm bốn điều kiện không loại dòng nào, bằng chứng là plan không có dòng Rows Removed by Filter nào. Tôi sửa ngắn hạn bằng cách bỏ predicate thừa khỏi câu BI; dài hạn tạo extended statistics loại dependencies và mcv cho nhóm cột rồi ANALYZE lại. Sau sửa ước lượng khớp thực tế, planner đổi từ Nested Loop sang Hash Join và thời gian từ 6,8 giây xuống 0,6 giây. Tăng statistics target hay ANALYZE thêm không giải quyết vì sai ở mô hình nhân chéo, không sai ở số liệu từng cột."

> Senior tip: **Khi statistics còn mới mà planner vẫn đoán sai nhiều lần, đừng chạy ANALYZE nữa — hãy kiểm tra tương quan giữa các cột trong WHERE.** Dấu hiệu nhận biết: tỉ lệ actual/estimated lệch hàng chục lần, kèm việc Filter không loại được dòng nào (không có dòng {{Rows Removed by Filter}}) so với số dòng qua Filter. Cách sửa chuẩn theo thứ tự ưu tiên: bỏ predicate thừa trên cột phụ thuộc hàm, rồi mới đến extended statistics. Quy tắc rà soát trong review: mỗi khi ETL denormalize thêm thuộc tính của một thực thể vào bảng fact, phải tự hỏi "BI sẽ lọc theo những cột nào cùng nhau" — vì planner sẽ nhân chéo chúng.`,
  rubric: [
    'Chỉ đúng nguyên nhân: planner nhân selectivity giả định độc lập (0,46 × 0,49 × 0,58 × 0,54 × 0,46 × 0,0778 ≈ 90.953) trong khi năm cột tương quan hoàn toàn nên lọc thừa không loại dòng nào (plan vắng dòng Rows Removed by Filter), lệch ~14 lần so với 1.288.000',
    'Dẫn chứng đúng: last_analyze 08:02 cùng ngày và MCV từng cột đúng (loại trừ statistics cũ), bảng đếm distinct theo chain_id đều bằng 1 (phụ thuộc hàm), pg_stats_ext = 0, Nested Loop loops=1.288.000 và 6.841 ms, sau sửa Hash Join 611 ms',
    'Giải thích đúng vì sao ANALYZE thêm không giúp: thống kê từng cột đã mới, lỗi nằm ở mô hình nhân chéo của planner chứ không nằm ở độ tươi số liệu',
    'Đề xuất sửa đúng: ngắn hạn bỏ predicate thừa chỉ giữ chain_id và ship_date; dài hạn CREATE STATISTICS (dependencies, mcv) cho nhóm cột rồi ANALYZE, kèm trade-off chi phí ANALYZE',
    'Phản biện đúng default_statistics_target và enable_nestloop=off; có monitoring tỉ lệ actual/estimated và phòng ngừa khi denormalize cột thuộc tính',
  ],
  tags: ['postgresql', 'explain', 'statistics', 'extended-statistics', 'correlation', 'selectivity', 'nested-loop'],
},
{
  id: 'lab-sql-095',
  category: 'sql',
  title: 'Export JDBC giữ transaction 6 giờ bằng FETCH liên tục: idle timeout 60 giây không bao giờ kích hoạt',
  level: 'senior',
  scenario: `**Bối cảnh.** Công ty logistics **LogiShip VN** chạy {{statement-export}} (Spring Boot 3.3, Java 17, PostgreSQL **15.6** trên RDS, 8 vCPU / 64 GB RAM) — một job chạy ban đêm xuất lệnh thanh toán {{payment_instruction}} trong ngày ra từng file PDF trên ổ mạng NFS để đối soát với ngân hàng đối tác. Bảng {{payment_instruction}} có **22.418.203 dòng sống**; ứng dụng liên tục cập nhật cột {{status}} (PENDING → SENT → CONFIRMED) nên mỗi ngày phát sinh khoảng **1,9 triệu dead tuple**.

Job xuất dùng JDBC thuần: mở connection với {{setAutoCommit(false)}}, đặt {{setFetchSize(1000)}} để đọc theo cơ chế **portal phía server** (server giữ vị trí đọc và snapshot, client xin từng lô 1.000 dòng một), mỗi dòng lại dựng một file PDF rồi ghi xuống NFS — thao tác ghi đĩa mạng này tốn trung bình ~45 ms mỗi dòng, nên mỗi lô 1.000 dòng chiếm ~45 giây xử lý phía client. Lát xuất của ngày 10/11 là **648.000 dòng**.

**Triệu chứng (11/11/2026).** Trong 3 tuần heap của {{payment_instruction}} phình từ 5,6 GB lên **11,9 GB** (~300 MB/ngày ròng), {{n_dead_tup}} leo lên **9.641.777**, câu lọc theo {{status}} chậm dần. Điều lạ: {{idle_in_transaction_session_timeout}} **đã đặt 60 giây** từ đợt tuning tháng 9, vậy mà mọi đêm vẫn có một phiên giữ transaction từ 02:07 tới sáng hôm sau. VACUUM chạy lúc 03:40 và 07:40 đều ghi "0 removable".

**Việc bạn có.** Ba artifact: ảnh chụp {{pg_stat_activity}} nhiều lần trong đêm, snapshot {{pg_stat_user_tables}} kèm log vacuum và cấu hình timeout, log job xuất kèm đoạn code đọc dữ liệu. Hãy giải thích vì sao timeout không cứu được, vì sao VACUUM không dọn được, và đề xuất cách sửa triệt để.`,
  artifacts: [
    {
      name: 'pg-stat-activity-samples.txt',
      lang: 'text',
      content: `-- 2026-11-11, RDS logiship-primary (PostgreSQL 15.6); DBA chụp lại pid 31042 ba lần trong đêm
logiship=# SELECT pid, state, wait_event_type, wait_event, xact_start,
        now() - xact_start AS xact_age, now() - state_change AS idle_for, left(query, 60) AS query
        FROM pg_stat_activity WHERE pid = 31042;
-- Lần 1, lúc 06:52:05 +07:
  pid  |        state        | wait_event_type | wait_event |        xact_start        | xact_age | idle_for |                query
-------+---------------------+-----------------+------------+--------------------------+----------+----------+----------------------------------------
 31042 | idle in transaction | Client          | ClientRead | 2026-11-11 02:07:00+07 | 04:45:05 | 00:00:38 | FETCH FORWARD 1000 FROM portal42
-- Lần 2, lúc 07:57:41 +07:
 31042 | idle in transaction | Client          | ClientRead | 2026-11-11 02:07:00+07 | 05:50:41 | 00:00:47 | FETCH FORWARD 1000 FROM portal42
-- Lần 3, lúc 08:12:31 +07:
 31042 | idle in transaction | Client          | ClientRead | 2026-11-11 02:07:00+07 | 06:05:31 | 00:00:41 | FETCH FORWARD 1000 FROM portal42
-- xact_start đứng yên từ 02:07:00 cả đêm; idle_for mỗi lần chụp đều dưới 60 giây.
-- Nhật ký trực đêm ghi nhận: khoảng nghỉ dài nhất quan sát được giữa hai lần FETCH là ~52 giây.`,
    },
    {
      name: 'pg-tables-and-vacuum.txt',
      lang: 'text',
      content: `-- 2026-11-11 08:12:58 +07, RDS logiship-primary
logiship=# SELECT relname, n_live_tup, n_dead_tup, last_autovacuum
            FROM pg_stat_user_tables WHERE relname = 'payment_instruction';
   relname            | n_live_tup | n_dead_tup |    last_autovacuum
----------------------+------------+------------+--------------------------
 payment_instruction |   22418203 |    9641777 | 2026-11-11 07:40:13+07
-- heap thực tế 11,9 GB trong khi 22,4 triệu dòng sống tương đương khoảng 5,6 GB ở ba tuần trước.

logiship=# SHOW idle_in_transaction_session_timeout;
 idle_in_transaction_session_timeout
-------------------------------------
 60s
logiship=# SHOW statement_timeout;
 statement_timeout
-------------------
 5min
-- Cả hai timeout đều đã đặt nhưng phiên 31042 vẫn sống qua 6 giờ.

-- log server (log_autovacuum_min_duration = 0), lượt vacuum 03:40:
-- 2026-11-11 03:40:52 +07 [9081] LOG:  automatic vacuum of table "logiship.public.payment_instruction":
--   found 0 removable tuples, 9641777 nonremovable tuples in 1559752 pages
--   oldest xmin = 901228441 (held by pid 31042)
--   statement: VACUUM (ANALYZE) payment_instruction
-- Lượt 07:40 cũng ghi kết quả tương tự: 0 removable, oldest xmin vẫn là của pid 31042.`,
    },
    {
      name: 'app-statement-export.log',
      lang: 'text',
      content: `2026-11-11 02:07:00.104 INFO  [main] c.l.s.StatementExportJob : export start date=2026-11-10 expectedRows=648000 fetchSize=1000 autoCommit=false
-- Doan code doc du lieu (StatementExportJob.java, dong 88-121, rut gon):
--   Connection conn = dataSource.getConnection();
--   conn.setAutoCommit(false);                       // bat buoc de dung portal phia server
--   Statement stmt = conn.createStatement(ResultSet.TYPE_FORWARD_ONLY, ResultSet.CONCUR_READ_ONLY);
--   stmt.setFetchSize(1000);
--   ResultSet rs = stmt.executeQuery(
--       "SELECT id, beneficiary, amount, status FROM payment_instruction "
--     + "WHERE created_at >= '2026-11-10' AND created_at < '2026-11-11' ORDER BY id");
--   while (rs.next()) { byte[] pdf = renderPdf(row); Files.write(nfsDir.resolve(id + ".pdf"), pdf); }
--   conn.commit();
2026-11-11 04:07:12.880 INFO  [main] c.l.s.StatementExportJob : progress batches=240 rows=240000 elapsed=02:00:12 (render+write ~45ms/row, NFS)
2026-11-11 06:07:40.231 INFO  [main] c.l.s.StatementExportJob : progress batches=482 rows=482000 elapsed=04:00:40 (khong co COMMIT nao duoc ghi)
2026-11-11 08:10:05.517 INFO  [main] c.l.s.StatementExportJob : progress batches=485 rows=485000 elapsed=06:03:05
-- progress dung sau vong rs.next(): client xu ly het 1000 dong (~38-52 giay) moi gui FETCH tiep theo.
-- Transaction chi COMMIT khi vong lap ket thuc (du kien ~10:15 neu khong bi dung).`,
    },
  ],
  questions: [
    'idle_in_transaction_session_timeout đã đặt 60 giây, xact_age đã 6 giờ 05 phút, vậy vì sao PostgreSQL không kết thúc phiên 31042? Phân biệt xact_age và idle_for trong artifact và cho biết timeout thực chất đo cái nào.',
    'Vì sao VACUUM lúc 03:40 và 07:40 đều không xoá được dead tuple nào trong khi bảng có tới 9,6 triệu dead tuple? Liên hệ thuật ngữ oldest xmin với phiên 31042.',
    'Cách đọc portal của job có vấn đề gì về vòng đời transaction? Bạn sửa thế nào về ngắn hạn và dài hạn để việc xuất không ghim snapshot cả đêm, và vì sao chỉ thêm timeout sẽ không đủ?',
  ],
  hints: [
    'idle_in_transaction_session_timeout chỉ đếm khoảng thời gian nghỉ liên tục chờ lệnh của client; mỗi lần FETCH đến đúng lúc client xử lý xong 1.000 dòng (38–52 giây) thì bộ đếm lại về 0, nên không bao giờ chạm mốc 60 giây dù transaction đã 6 giờ.',
    'Phiên 31042 giữ transaction mở từ 02:07 nên oldest xmin của bảng bị ghim tại 901228441 — mọi dead tuple sinh sau mốc đó đều bị VACUUM coi là chưa xoá được.',
    'Portal phía server giữ một snapshot cho toàn bộ vòng đọc; phải tách việc đọc khỏi việc render/ghi file: đọc theo lô keyset với transaction ngắn cho từng lô, hoặc COPY ra file thô trong một lệnh liên tục rồi mới render PDF từ file.',
  ],
  answer: `**Tóm tắt:** Job xuất đọc dữ liệu bằng cơ chế **portal phía server** của JDBC ({{setFetchSize}}): một lệnh SELECT mở portal giữ snapshot, client xử lý xong từng lô 1.000 dòng (mỗi lô ~45 giây render PDF + ghi NFS) mới gửi FETCH tiếp. Transaction vì thế sống **6 giờ 05 phút** nhưng **không bao giờ idle liên tục quá 60 giây**, nên {{idle_in_transaction_session_timeout = 60s}} không bao giờ kích hoạt — timeout này chỉ đo khoảng nghỉ liên tục chờ lệnh, không đo tuổi transaction. Phiên giữ {{oldest xmin}} từ 02:07 làm VACUUM không xoá được dead tuple nào ({{0 removable, 9641777 nonremovable}}), bảng phình từ 5,6 GB lên 11,9 GB. Sửa ngay: terminate phiên treo rồi VACUUM. Sửa gốc: tách đọc khỏi xử lý — đọc theo lô keyset mỗi lô một transaction ngắn (commit trước khi render), hoặc COPY toàn bộ lát xuất ra file thô trong một lệnh chạy liên tục rồi render PDF từ file sau khi đã đóng transaction; kèm cảnh báo theo **xact_age** chứ không chỉ theo idle.

### Kiến thức nền trong 2 phút
**Portal (server-side cursor)** là con trỏ đọc dữ liệu nằm phía PostgreSQL: lệnh SELECT chạy tới đâu chưa rõ, server giữ vị trí và snapshot, client xin từng lô bằng FETCH. JDBC kích hoạt portal khi {{setAutoCommit(false)}} kèm {{setFetchSize(n)}} với ResultSet forward-only chỉ đọc — đổi lại, transaction bắt buộc mở từ FETCH đầu tiên tới khi đọc hết hoặc commit/rollback. Đọc hết 648 lô nghĩa là transaction và snapshot sống chừng đó lâu.

**MVCC và horizon của VACUUM:** PostgreSQL không ghi đè dòng khi UPDATE; nó tạo phiên bản dòng mới và đánh dấu phiên bản cũ là dead tuple. Dead tuple chỉ được VACUUM thu hồi khi **không còn transaction nào có snapshot nhìn thấy nó**, ranh giới đó là {{oldest xmin}} — transaction cũ nhất đang mở. Một transaction mở cả đêm ghim ranh giới tại thời điểm nó bắt đầu, mọi rác sinh sau đó đều phải nằm lại trên đĩa.

**Hai đồng hồ khác nhau cần phân biệt:**
- **xact_age** = {{now() - xact_start}}: tuổi của transaction, đứng yên mốc bắt đầu cho tới khi commit/rollback.
- **idle_for** = {{now() - state_change}}: thời gian phiên đang ở trạng thái hiện tại (ở đây là chờ lệnh FETCH tiếp theo).
- **idle_in_transaction_session_timeout** chỉ nhìn đồng hồ thứ hai: phiên phải idle liên tục quá hạn mới bị kết thúc. Client cứ gửi lệnh ngắn đều đặn thì đồng hồ này reset liên tục.

### Nguyên nhân gốc, từng bước
1. 02:07 job mở transaction, portal giữ snapshot của lát cắt ngày 10/11. Snapshot này sống tới khi đọc xong 648.000 dòng.
2. Client không đọc liền mạch: mỗi lô 1.000 dòng được render thành PDF và ghi NFS mất ~38–52 giây. Trong lúc đó backend ở trạng thái {{idle in transaction}}, chờ FETCH ({{wait_event = ClientRead}}).
3. Hết mỗi lô, client gửi FETCH FORWARD 1000 — bộ đếm idle reset về 0. Khoảng nghỉ dài nhất quan sát được ~52 giây, luôn dưới ngưỡng 60 giây, nên timeout không bao giờ bắn dù transaction đã sống 6 giờ. {{statement_timeout = 5min}} cũng vô hiệu vì từng lệnh FETCH lẻ chỉ tốn mili giây.
4. Trong 6 giờ đó hệ thống tạo ~1,9 triệu dead tuple/ngày từ UPDATE trạng thái, cộng dồn qua nhiều đêm. {{oldest xmin = 901228441}} bị phiên 31042 ghim từ 02:07 nên VACUUM 03:40 và 07:40 đều báo {{0 removable}}.
5. Hệ quả lâu dài: heap phình 5,6 GB → 11,9 GB, câu lọc theo {{status}} phải quét qua cả dead tuple, đĩa tăng ~300 MB/ngày ròng (ban ngày VACUUM dọn được một phần nhưng trang đã phình ra chỉ được tái dùng chứ không tự co lại).

~~~text
02:07  BEGIN + SELECT ......... portal mở, snapshot bắt đầu (xact_age bắt đầu đếm)
       FETCH 1000 -> client render+ghi NFS ~45 giây (backend idle, idle_for tăng tới ~45s)
       FETCH 1000 -> bộ đếm idle RESET về 0  <-- timeout 60s không bao giờ chạm được
       ... lặp 648 lần ...
10:15  (dự kiến) đọc xong -> COMMIT -> snapshot được giải phóng
Tổng tuổi transaction ~8 giờ, nhưng không có khoảng idle liên tục nào vượt 60 giây.
~~~

### Dẫn chứng
- Artifact 1: ba lần chụp pid 31042 đều {{idle in transaction}}, {{xact_start = 02:07:00}} đứng yên, {{xact_age}} tới **06:05:31**, trong khi {{idle_for}} lần lượt **38s / 47s / 41s** — đều dưới 60 giây; query là {{FETCH FORWARD 1000 FROM portal42}}.
- Artifact 2: {{idle_in_transaction_session_timeout = 60s}}, {{statement_timeout = 5min}} đều đã đặt; {{n_dead_tup = 9641777}}; log vacuum **"found 0 removable tuples ... oldest xmin = 901228441 (held by pid 31042)"** ở cả lượt 03:40 và 07:40.
- Artifact 3: code đặt {{setAutoCommit(false)}} + {{setFetchSize(1000)}}, gọi {{renderPdf}} và ghi NFS **bên trong** vòng lặp đọc, progress 08:10 đạt **485.000 dòng / 06:03** mà chưa một lần COMMIT.

### Cách sửa
**Ngắn hạn (08:15 hôm nay):**
- {{SELECT pg_terminate_backend(31042);}} — kết thúc phiên treo, giải phóng snapshot và {{oldest xmin}}. Job xuất dừng giữa chừng: các file PDF đã ghi của 485.000 dòng đầu vẫn dùng được vì lần xuất lại sẽ ghi đè theo {{id}} (idempotent theo tên file), phần còn lại xuất lại bằng cách đọc mới.
- Chạy {{VACUUM payment_instruction;}} sau khi terminate để thu hồi dead tuple tích lũy và trả trang trống cho FSM tái dùng. Muốn thu hồi dung lượng đĩa về hệ điều hành phải dùng {{pg_repack}} ngoài giờ cao điểm ({{VACUUM FULL}} khóa bảng, không làm giờ cao điểm). VACUUM một mình không co file.

**Dài hạn:**
1. **Tách đọc khỏi xử lý bằng lô keyset, mỗi lô một transaction ngắn:** lặp theo khối id tăng dần, mỗi khối mở transaction chỉ để đọc tối đa vài nghìn dòng rồi **commit ngay trước khi render/ghi file**:
   ~~~sql
   SELECT id, beneficiary, amount, status FROM payment_instruction
   WHERE id > :lastId AND id <= :maxId ORDER BY id LIMIT 5000;
   ~~~
   Chốt {{:maxId}} và điều kiện ngày lúc khởi động để lát xuất xác định. Đánh đổi cần nói rõ: mỗi lô đọc ở snapshot khác nhau, nên đây là lát cắt theo khóa id (dòng đã chốt không bị sửa ngược khi xuất) chứ không phải một snapshot MVCC duy nhất toàn bộ 648.000 dòng; với dữ liệu bất biến như lệnh thanh toán đã chốt thì chấp nhận được.
2. **Hoặc COPY ra file thô trước:** một lệnh {{COPY (SELECT ...) TO STDOUT}} chảy liên tục phía server xuống file trên đĩa local/NFS, không có quãng client dừng xử lý giữa chừng nên transaction chỉ sống bằng thời gian ghi đĩa liên tục; render PDF từ file thô **sau khi** đã kết thúc phiên DB. Đây là lựa chọn tốt khi cần đúng một snapshot duy nhất.
3. **Giữ timeout nhưng hiểu đúng giới hạn của nó:** {{idle_in_transaction_session_timeout}} đặt 30–60 giây vẫn đáng giữ như lưới an toàn cho phiên idle thật sự, nhưng nó **không** chặn được transaction sống dài nhờ lệnh ngắn đều đặn. Bổ sung lưới thứ hai: cảnh báo/monitor theo **tuổi transaction** — phiên nào {{now() - xact_start}} vượt 10–15 phút thì báo động (hoặc tự terminate với job nền đã đăng ký), bất kể idle_for là bao nhiêu. Bật thêm HikariCP {{leakDetectionThreshold}} khoảng 5 phút cho connection của job để có stack trace của người giữ connection.
4. Không chỉ dựa vào {{statement_timeout}}: mỗi FETCH là một statement ngắn mili giây, timeout theo statement không nhìn thấy tổng tuổi transaction.
5. Quy tắc review: vòng lặp đọc ResultSet không được chứa gọi mạng, ghi file chậm, render nặng hay bất kỳ I/O nào khác; cần xử lý thì đưa ra ngoài transaction hoặc chia lô rồi commit từng lô.

### Phòng ngừa và monitoring
- Dashboard top phiên theo {{now() - xact_start}} (xact_age) cho mọi database, cảnh báo khi vượt 10 phút; đừng chỉ nhìn cột state = idle in transaction.
- Cảnh báo khi {{n_dead_tup}} của bảng nóng tăng liên tục hoặc log vacuum xuất hiện cụm từ {{nonremovable tuples}} — đó là tiếng kêu của horizon bị ghim.
- Sau mỗi đợt terminate phiên treo luôn chạy thêm một lượt VACUUM; nếu không, visibility map và trang trống vẫn chưa được thu hồi.
- Job xuất đọc portal không được đi qua PgBouncer ở chế độ transaction pooling vì portal là trạng thái gắn với backend cụ thể; nếu bắt buộc qua pooler thì dùng session pooling cho job này.

### Lỗi hay gặp
- Thấy timeout đã đặt 60 giây mà kết luận "không thể là idle in transaction" — timeout đo khoảng nghỉ liên tục, không đo tuổi transaction.
- Tăng {{statement_timeout}} hoặc giảm {{idle_in_transaction_session_timeout}} xuống 5 giây để chữa: vẫn không chạm tới phiên FETCH đều đặn mỗi 45 giây, lại dễ giết các phiên hợp lệ khác.
- Chạy VACUUM liên tục khi horizon còn bị ghim: vacuum vẫn quét toàn bộ heap rồi bỏ qua, tốn I/O mà không thu hồi được dòng nào.
- Terminate phiên treo xong quên VACUUM, hoặc kỳ vọng VACUUM là thu nhỏ file đĩa (nó chỉ tái dùng trang trống, không trả dung lượng cho hệ điều hành).

### Trả lời mẫu khi phỏng vấn
"Phiên export giữ transaction 6 giờ nhưng idle timeout 60 giây không bắn, vì job dùng portal phía server của JDBC: đọc 1.000 dòng, render PDF và ghi NFS mất khoảng 45 giây, rồi lại FETCH tiếp. Mỗi FETCH reset bộ đếm idle về 0, nên khoảng nghỉ liên tục không bao giờ vượt 60 giây dù tuổi transaction đã 6 giờ — timeout này đo khoảng nghỉ, không đo tuổi transaction. Transaction mở lâu ghim oldest xmin, VACUUM không xoá được 9,6 triệu dead tuple, bảng phình gấp đôi. Tôi terminate phiên treo và VACUUM để thu hồi; sửa gốc bằng cách tách đọc khỏi xử lý: đọc theo lô keyset, mỗi lô một transaction ngắn commit trước khi render, hoặc COPY ra file thô liên tục rồi render sau. Đồng thời thêm cảnh báo theo xact_age vượt 10 phút, vì idle timeout đơn thuần không chặn được mẫu lỗi này."

> Senior tip: **Phân biệt hai đồng hồ khi điều tra phiên giữ transaction: xact_age là tuổi thật của giao dịch, idle_for chỉ là độ dài lần nghỉ hiện tại.** Câu hỏi phỏng vấn hay bẫy ở chỗ đặt idle_in_transaction_session_timeout thật ngắn rồi tưởng đã chặn mọi transaction dài — thực tế client gửi lệnh ngắn đều đặn (portal FETCH, heartbeat, polling) sẽ reset bộ đếm mãi. Quy tắc của tôi: mọi database production đều có (1) idle timeout vừa phải làm lưới an toàn, (2) cảnh báo theo tuổi transaction tuyệt đối, (3) cấm I/O chậm nằm trong vòng đời của một transaction đọc. Một portal đọc duy trì qua đêm có thể âm thầm chặn VACUUM của cả hệ thống mà không một timeout nào lên tiếng.`,
  rubric: [
    'Giải thích đúng vì sao idle timeout không kích hoạt: nó đo khoảng idle liên tục, mỗi FETCH sau ~38–52 giây xử lý reset bộ đếm, nên ngưỡng 60 giây không bao giờ chạm dù xact_age đã 6 giờ 05 phút',
    'Giải thích đúng cơ chế bloat: portal giữ transaction/snapshot từ 02:07, oldest xmin bị ghim tại 901228441 khiến VACUUM báo 0 removable với 9.641.777 nonremovable tuples',
    'Dẫn chứng đúng số liệu: xact_start đứng yên qua ba lần chụp, idle_for 38s/47s/41s, query FETCH FORWARD 1000 FROM portal42, timeouts đã đặt 60s/5min, heap 5,6 GB lên 11,9 GB, code setAutoCommit(false)+setFetchSize và render trong vòng đọc',
    'Đề xuất sửa đúng: terminate phiên treo + VACUUM (pg_repack nếu cần thu dung lượng), dài hạn tách đọc khỏi xử lý bằng lô keyset commit từng lô hoặc COPY ra file thô rồi render, kèm cảnh báo theo xact_age',
    'Có phòng ngừa: dashboard tuổi transaction, cảnh báo nonremovable tuples, quy tắc review cấm I/O chậm trong transaction đọc, lưu ý PgBouncer transaction pooling với portal',
  ],
  tags: ['postgresql', 'vacuum', 'bloat', 'idle-in-transaction', 'jdbc', 'portal', 'cursor', 'export'],
},
{
  id: 'lab-sql-096',
  category: 'sql',
  title: 'ANALYZE chạy mỗi đêm vẫn đoán sai 52 lần: default_statistics_target bị đặt 1 cho toàn bộ database',
  level: 'senior',
  scenario: `**Bối cảnh.** Chuỗi bán lẻ **FastRetail** chạy {{report-service}} (Spring Boot 3.3, JdbcTemplate thuần, PostgreSQL **15.6** trên RDS, 8 vCPU / 64 GB RAM). Bảng {{order_fact}} lưu hoá đơn bán lẻ: **31.240.118 dòng** (~8,4 GB heap), phủ từ 01/2019 tới 11/2026. Vùng miền {{region_code}} có đúng 12 giá trị; vùng {{R2}} chiếm khoảng **46%** doanh số. Bảng danh mục {{branch}} chỉ có **720 dòng** (một dòng một chi nhánh), khoá chính trên {{id}}.

Trang "Doanh thu tuần theo chi nhánh" chạy câu:
~~~sql
SELECT b.branch_name, sum(f.amount) AS total
FROM order_fact f
JOIN branch b ON b.id = f.branch_id
WHERE f.region_code = 'R2'
  AND f.sale_date >= '2026-11-04' AND f.sale_date < '2026-11-11'
GROUP BY b.branch_name;
~~~

Trong tuần 04–11/11/2026, toàn hệ thống bán khoảng **3,91 triệu hoá đơn** (nhờ mở thêm chi nhánh và mùa khuyến mãi), riêng vùng R2 là **1,80 triệu dòng**.

**Triệu chứng (11/11/2026, 09:40).** Báo cáo tốn **9,8 giây**, CPU RDS 97% một core. Điều lạ: statistics **vừa được làm mới lúc 02:03 sáng nay** bởi job {{ANALYZE}} đêm, {{n_mod_since_analyze}} chỉ 212.884 dòng — không phải lỗi thời theo kiểu thông thường. DBA chạy {{ANALYZE order_fact}} bằng tay lúc 09:12 mà plan không đổi một chút nào. EXPLAIN ANALYZE (artifact 1) cho thấy planner chọn **Nested Loop**, ước lượng chỉ **34.735 dòng** ở vòng ngoài nhưng thực tế trả **1.800.000 dòng**.

**Việc bạn có.** Ba artifact: EXPLAIN ANALYZE lúc 09:40, snapshot thống kê kèm cấu hình mức database, và EXPLAIN sau khi sửa lúc 10:05. Hãy tìm vì sao ANALYZE mới không cứu được plan này, và đề xuất cách sửa bền vững.`,
  artifacts: [
    {
      name: 'explain-target1-0940.txt',
      lang: 'text',
      content: `-- 2026-11-11 09:40:18 +07, RDS fastretail-primary (PostgreSQL 15.6)
fastretail=# EXPLAIN (ANALYZE, BUFFERS)
SELECT b.branch_name, sum(f.amount) AS total
FROM order_fact f JOIN branch b ON b.id = f.branch_id
WHERE f.region_code = 'R2'
  AND f.sale_date >= '2026-11-04' AND f.sale_date < '2026-11-11'
GROUP BY b.branch_name;
                                                          QUERY PLAN
-------------------------------------------------------------------------------------------------------------------------------
 GroupAggregate  (cost=986241.90..986241.94 rows=41 width=24) (actual time=9840.112..9840.130 rows=41 loops=1)
   Group Key: b.branch_name
   Buffers: shared hit=9124412 read=1204
   ->  Nested Loop  (cost=0.42..986231.55 rows=34735 width=20) (actual time=0.388..9835.220 rows=1800000 loops=1)
         Buffers: shared hit=9124412
         ->  Index Scan using idx_order_fact_region_date on order_fact f  (cost=0.42..986.10 rows=34735 width=20) (actual time=0.212..1504.311 rows=1800000 loops=1)
               Index Cond: ((region_code = 'R2'::text) AND (sale_date >= '2026-11-04'::date) AND (sale_date < '2026-11-11'::date))
               Buffers: shared hit=2401180
         ->  Seq Scan on branch b  (cost=0.00..1.55 rows=720 width=24) (actual time=0.001..0.003 rows=720 loops=1800000)
               Filter: (b.id = f.branch_id)
               Rows Removed by Join Filter: 1294200000
               Buffers: shared hit=6723232
 Planning Time: 0.504 ms
 Execution Time: 9841.706 ms
-- rows ước lượng 34.735, thực tế 1.800.000 (lệch ~52 lần); Seq Scan branch chạy 1,8 triệu lần.`,
    },
    {
      name: 'stats-fresh-but-target1.txt',
      lang: 'text',
      content: `-- 2026-11-11 09:08:14 +07, RDS fastretail-primary (chụp trước lần chạy ANALYZE tay lúc 09:12)
fastretail=# SELECT relname, n_live_tup, n_mod_since_analyze, last_analyze, last_autoanalyze
            FROM pg_stat_user_tables WHERE relname = 'order_fact';
   relname    | n_live_tup | n_mod_since_analyze |     last_analyze      |  last_autoanalyze
--------------+---------------------+---------------------+-----------------------+-----------------------
 order_fact   |  31240118 |              212884 | 2026-11-11 02:03:41+07  | 2026-11-11 02:03:41+07
-- ANALYZE vừa chạy lúc 02:03 bởi job đêm. Lần chạy tay lúc 09:12 cho kết quả thống kê giống hệt (vẫn mẫu 300 dòng) nên plan không đổi, đúng như tình huống mô tả.

fastretail=# SHOW default_statistics_target;
 default_statistics_target
---------------------------
 1
fastretail=# SELECT name, setting, source FROM pg_settings WHERE name = 'default_statistics_target';
            name             | setting | source
-----------------------------+---------+----------
 default_statistics_target | 1       | database
-- source = database: có cấu hình riêng ở mức database (không phải mặc định 100 của PostgreSQL).

fastretail=# SELECT setconfig FROM pg_db_role_setting WHERE setdatabase <> 0 AND setrole = 0;
                       setconfig
---------------------------------------------------------
 {default_statistics_target=1}
-- Dòng này sinh ra từ script tune_db.sql áp vào tháng 08/2026 để "tăng tốc ANALYZE" lúc migrate.

fastretail=# SELECT attname, attstattarget FROM pg_attribute
            WHERE attrelid = 'order_fact'::regclass AND attname IN ('region_code','sale_date','branch_id');
   attname   | attstattarget
-------------+---------------
 region_code |            -1
 sale_date   |            -1
 branch_id   |            -1
-- -1 nghĩa là "dùng default_statistics_target của database" -> kế thừa giá trị 1.

fastretail=# SELECT attname, n_distinct, most_common_vals,
              array_length(histogram_bounds, 1) AS hist_bounds_count
            FROM pg_stats WHERE tablename = 'order_fact' AND attname IN ('region_code','sale_date');
   attname   | n_distinct | most_common_vals | hist_bounds_count
-------------+------------+------------------+-------------------
 region_code |         12 | {R2}             |                 2
 sale_date   |     2871 | {2026-11-10}     |                 2
-- histogram_bounds của sale_date chỉ có 2 mốc: {2019-01-05, 2026-11-08} (mảng bị psql hiển thị rút gọn).
-- most_common_vals của region_code chỉ có đúng 1 ô (target = 1): {R2} — giá trị phổ biến nhất nằm lại trong MCV nên tỉ trọng vùng được ước lượng đúng (~46%).`,
    },
    {
      name: 'explain-after-target-fix-1005.txt',
      lang: 'text',
      content: `-- 2026-11-11 09:52-10:05 +07, DBA sua cau hinh roi ANALYZE lai
fastretail=# ALTER DATABASE fastretail SET default_statistics_target = 100;
fastretail=# ALTER TABLE order_fact ALTER COLUMN region_code SET STATISTICS 500;
fastretail=# ALTER TABLE order_fact ALTER COLUMN sale_date   SET STATISTICS 500;
fastretail=# ALTER TABLE order_fact ALTER COLUMN branch_id   SET STATISTICS 500;
fastretail=# ALTER TABLE order_fact SET (autovacuum_analyze_scale_factor = 0.02,
                                        autovacuum_analyze_threshold = 10000);
fastretail=# ANALYZE order_fact;
ANALYZE
-- phiên psql mới (kết nối lại sau khi đổi mức database); ANALYZE mất 41 giây.

fastretail=# SELECT attname, n_distinct, array_length(histogram_bounds, 1) AS hist_bounds_count
            FROM pg_stats WHERE tablename = 'order_fact' AND attname = 'sale_date';
   attname   | n_distinct | hist_bounds_count
-------------+------------+-------------------
 sale_date   |     2871 |               501
-- 500 moc histogram; region_code van ghi nhan R2 (freq ~0.46) nhu truoc.

fastretail=# EXPLAIN (ANALYZE, BUFFERS)
SELECT b.branch_name, sum(f.amount) AS total
FROM order_fact f JOIN branch b ON b.id = f.branch_id
WHERE f.region_code = 'R2'
  AND f.sale_date >= '2026-11-04' AND f.sale_date < '2026-11-11'
GROUP BY b.branch_name;
                                                          QUERY PLAN
-------------------------------------------------------------------------------------------------------------------------------
 GroupAggregate  (cost=22190.44..22190.48 rows=41 width=24) (actual time=1048.203..1048.221 rows=41 loops=1)
   Group Key: b.branch_name
   Buffers: shared hit=2402418 read=310
   ->  Hash Join  (cost=1.62..21680.10 rows=1800000 width=20) (actual time=0.412..980.118 rows=1800000 loops=1)
         Hash Cond: (b.id = f.branch_id)
         Buffers: shared hit=2401180
         ->  Seq Scan on branch b  (cost=0.00..1.55 rows=720 width=24) (actual time=0.003..0.011 rows=720 loops=1)
               Buffers: shared hit=3
         ->  Hash  (cost=1.20..1.20 rows=1800000 width=20) (actual time=1.102..1.102 rows=1800000 loops=1)
               Buckets: 65536  Batches: 1  Memory Usage: 88kB
               ->  Index Scan using idx_order_fact_region_date on order_fact f  (cost=0.42..986.10 rows=1800000 width=20) (actual time=0.212..902.204 rows=1800000 loops=1)
                     Index Cond: ((region_code = 'R2'::text) AND (sale_date >= '2026-11-04'::date) AND (sale_date < '2026-11-11'::date))
                     Buffers: shared hit=2401180
 Planning Time: 0.611 ms
 Execution Time: 1052.884 ms
-- rows ước lượng 1.800.000 KHỚP thực tế; Nested Loop đã đổi sang Hash Join (loops=1).`,
    },
  ],
  questions: [
    'Statistics vừa làm mới lúc 02:03 và chạy ANALYZE tay lúc 09:12 không đổi plan. Điều gì trong artifact 2 giải thích nghịch lý này? Con số 1 và -1 ở hai chỗ khác nhau có liên quan thế nào?',
    'Vì sao planner ước lượng 34.735 dòng trong khi thực tế 1.800.000? Phân tích riêng đóng góp của điều kiện region_code và điều kiện sale_date dựa trên histogram_bounds và most_common_vals.',
    'Bạn sửa thế nào để plan đúng và giữ được độ đúng đó lâu dài? Đánh giá việc chỉ chạy ANALYZE, chỉ tăng autovacuum_analyze_scale_factor, và việc đặt default_statistics_target toàn database.',
  ],
  hints: [
    'ANALYZE lấy mẫu 300 × default_statistics_target dòng. Với target = 1, mẫu chỉ 300 dòng trên bảng 31,2 triệu dòng; histogram chỉ có 2 mốc. Nhìn source = database trong pg_settings và attstattarget = -1 trong pg_attribute.',
    'Điều kiện ngày: histogram 2 mốc trải 2019–2026 nên planner giả định tuần cuối chiếm 7/2.896 ngày ≈ 0,24% bảng, trong khi thực tế tuần cuối chiếm ~12,5% (3,91 triệu trên 31,24 triệu). Điều kiện vùng: target = 1 vẫn giữ đúng 1 giá trị phổ biến nhất trong MCV và đó là R2 với tần suất ~0,46, nên ước lượng vùng là đúng — toàn bộ sai số nằm ở điều kiện ngày.',
    'Gốc rễ là cấu hình target bị đặt 1 ở mức database từ script tune_db.sql. Sửa: đặt lại 100 ở mức database, đồng thời SET STATISTICS 500 cho các cột lọc/join quan trọng rồi ANALYZE; thêm scale_factor theo bảng để ANALYZE tự chạy kịp sau mỗi đợt ETL lớn.',
  ],
  answer: `**Tóm tắt:** Statistics không hề cũ — {{ANALYZE}} vừa chạy lúc 02:03 — nhưng {{default_statistics_target}} của toàn bộ database bị đặt bằng **1** (từ script {{tune_db.sql}} tháng 08/2026 nhằm "tăng tốc ANALYZE" lúc migrate). Với target = 1, ANALYZE chỉ lấy mẫu **300 dòng** trên bảng 31,2 triệu dòng và dựng histogram chỉ với **2 mốc**; ba cột lọc/join đều có {{attstattarget = -1}} nên kế thừa giá trị 1 này. Hệ quả: planner giả định tuần cuối chỉ chiếm 0,24% bảng (thực tế ~12,5%), nhân với tỉ trọng R2 đúng ~46% lấy từ MCV, nhân ra **34.735 dòng** thay vì thực tế **1.800.000**, chọn **Nested Loop** và quét bảng {{branch}} 720 dòng ở vòng trong **1,8 triệu lần** → 9,8 giây. Chạy ANALYZE thêm bao nhiêu lần cũng vô ích vì mẫu vẫn 300 dòng. Sửa gốc: đặt lại {{default_statistics_target = 100}} ở mức database, đặt {{SET STATISTICS 500}} cho các cột lọc/join quan trọng, {{ANALYZE}} lại, kèm {{autovacuum_analyze_scale_factor = 0.02}} theo bảng.

### Kiến thức nền: ANALYZE "đoán" bằng cách lấy mẫu
PostgreSQL không đếm toàn bộ bảng mỗi khi lập kế hoạch. Lệnh {{ANALYZE}} **lấy mẫu ngẫu nhiên 300 × target dòng** và dựng thống kê trong {{pg_stats}}; planner dùng thống kê đó để ước lượng số dòng thỏa mãn mỗi điều kiện lọc rồi chọn plan rẻ nhất theo ước lượng.

Ví dụ đời thường: muốn biết tỉ lệ khách thích vị cà phê nào, bạn hỏi 30.000 khách thì khá đúng. Nếu chỉ hỏi 3 người rồi kết luận, bạn sẽ đoán sai thảm hại. {{target = 1}} chính là "hỏi 3 người" ở đây: mẫu 300 dòng trên 31,2 triệu dòng.

Ba thống kê liên quan trực tiếp tới vụ án này:
- **Histogram bounds** (các mốc phân bố): chia khoảng giá trị thành các khoảng chứa số dòng xấp xỉ bằng nhau. Target = 100 cho 101 mốc; target = 1 cho đúng **2 mốc** — đầu và cuối. Câu lọc ngày 7 ngày trong một khoảng 8 năm bị giả định phân bố đều, nên tỉ trọng ước lượng chỉ 7/2.896 ngày.
- **Most common values (MCV)**: danh sách giá trị phổ biến nhất kèm tần suất. Số ô MCV được giữ bị giới hạn theo target; với target = 1 danh sách chỉ giữ đúng **1 giá trị phổ biến nhất** — ở đây là R2 (~46% số dòng) nên tỉ trọng vùng vẫn được ước lượng đúng. Cái target = 1 phá hỏng là histogram của cột ngày (chỉ còn 2 mốc), không phải MCV của cột vùng.
- **attstattarget = -1**: cột chưa đặt mục tiêu riêng, sẽ dùng {{default_statistics_target}} của database. Đây là "cửa hậu" khiến một cấu hình database xấu lây sang mọi bảng chưa được tune riêng.

### Nguyên nhân gốc, từng bước
1. Tháng 08/2026, script migrate {{tune_db.sql}} chạy {{ALTER DATABASE fastretail SET default_statistics_target = 1;}} với ý định tạm thời để ANALYZE chạy nhanh trong đêm chuyển dữ liệu. Không ai đặt lại.
2. Từ đó, mọi {{ANALYZE}} (kể cả job đêm 02:03 và lần chạy tay 09:12) đều lấy mẫu 300 dòng: histogram của {{sale_date}} chỉ còn 2 mốc {2019-01-05, 2026-11-08}, MCV của {{region_code}} chỉ giữ đúng một giá trị là R2.
3. Câu báo cáo 09:40: tỉ trọng bị đánh giá thấp duy nhất là ngày ≈ 0,24% (thực tế tuần cuối = 3,91/31,24 triệu ≈ 12,5%); tỉ trọng vùng R2 ≈ 46% được MCV một ô cho đúng. Tích: 31.240.118 × 0,46 × 0,0024 ≈ **34.735 dòng** — khớp đúng số trong plan. Thực tế: 31.240.118 × 0,46 × 0,125 ≈ **1.797.000**, làm tròn 1.800.000 dòng trong plan.
4. Với "34.735 dòng" ở vòng ngoài, **Nested Loop** rẻ nhất trên giấy: mỗi dòng tra bảng {{branch}} 720 dòng bằng kiểm tra điều kiện nối. Thực tế vòng ngoài có 1,8 triệu dòng nên Seq Scan {{branch}} chạy **1.800.000 lần**, loại **1.294.200.000** dòng bằng bộ lọc nối — toàn bộ từ bộ nhớ đệm nên nghẽn CPU chứ không phải đĩa (khớp CPU 97% một core).
5. 09:52 DBA đặt lại target ở mức database = 100, nâng {{SET STATISTICS 500}} cho ba cột liên quan và ANALYZE lại (41 giây): mẫu thành 150.000 dòng cho các cột đó, histogram {{sale_date}} có 501 mốc (MCV của region_code vẫn là R2 ≈ 0,46 như trước). Planner ước lượng đúng 1.800.000 dòng và đổi sang **Hash Join** (đọc {{branch}} một lần, dựng bảng băm, mỗi hoá đơn tra một lần) → 1,05 giây.

~~~text
Statistics với target=1 (mẫu 300 dòng)         Statistics sau khi sửa (target 100/500, mẫu 30.000-150.000)
histogram sale_date: 2019 ............ 2026   histogram: 501 mốc chia đều theo lượng dữ liệu
  (2 mốc: giả định đều -> tuần cuối 0,24%)       (tuần cuối rơi đúng mốc dày -> 12,5%)
MCV region_code: {R2} (1 ô duy nhất, đúng 0,46)    MCV: R2 = 0,46
ước lượng 34.735 dòng -> Nested Loop 9,8 s       ước lượng 1.800.000 -> Hash Join 1,05 s
~~~

### Dẫn chứng
- Artifact 1: **"Nested Loop ... rows=34735 ... (actual rows=1800000 loops=1)"**, **"Seq Scan on branch ... loops=1800000"**, **"Rows Removed by Join Filter: 1294200000"**, Execution Time **9841 ms**.
- Artifact 2: {{last_analyze = 2026-11-11 02:03:41}} (statistics mới), nhưng {{default_statistics_target = 1}} với {{source = database}}; dòng cấu hình mức database trong {{pg_db_role_setting}} gồm default_statistics_target=1; cả ba cột {{attstattarget = -1}}; histogram {{sale_date}} chỉ **2 mốc**, MCV của {{region_code}} chỉ có đúng 1 ô là {{R2}} tỉ trọng ~0,46 ({{n_distinct = 12}}) — ước lượng vùng đúng, sai lệch chỉ đến từ histogram ngày.
- Artifact 3: sau khi đặt lại target và {{SET STATISTICS 500}} rồi ANALYZE, histogram có **501 mốc**, plan đổi sang **Hash Join**, Seq Scan branch **loops=1**, rows ước lượng **1.800.000** khớp thực tế, Execution Time **1052 ms**.

### Cách sửa
**Ngắn hạn (hôm nay):**
- Đặt lại cấu hình ở mức database trong phiên quản trị: {{ALTER DATABASE fastretail SET default_statistics_target = 100;}} (giá trị mặc định của PostgreSQL). Lưu ý: cấu hình mức database chỉ áp dụng cho **phiên kết nối mới**, nên restart ứng dụng/report-service hoặc cho pool quay vòng connection sau khi đổi.
- Nâng mục tiêu riêng cho cột lọc và cột nối quan trọng: {{ALTER TABLE order_fact ALTER COLUMN region_code SET STATISTICS 500;}} tương tự cho {{sale_date}} và {{branch_id}}, rồi {{ANALYZE order_fact;}}. Đặt riêng theo cột giúp các cột này đúng ngay cả khi sau này có ai đó lại chỉnh mức database.
- Kiểm chứng bằng EXPLAIN ANALYZE: rows ước lượng phải khớp thực tế trong một bậc độ lớn và plan phải hết Nested Loop vòng trong lặp theo số dòng fact.

**Dài hạn:**
- {{ALTER TABLE order_fact SET (autovacuum_analyze_scale_factor = 0.02, autovacuum_analyze_threshold = 10000);}} → ngưỡng tự analyze ≈ 635.000 thay đổi, một tuần khuyến mãi vài triệu dòng sẽ kích hoạt analyze kịp thời thay vì chờ mặc định 10%.
- Thêm {{ANALYZE order_fact;}} tường minh cuối job ETL cho các bảng fact lớn: ANALYZE với target đúng tốn vài chục giây trên mẫu 150.000 dòng, rẻ hơn nhiều rủi ro một plan sai chạy 10 giây suốt ngày.
- Rà soát toàn bộ database bằng {{pg_settings}} và {{pg_db_role_setting}}: mọi cấu hình kiểu "tạm thời khi migrate" phải có người gỡ và ngày gỡ trong ticket. Cấm đặt {{default_statistics_target}} thấp ở mức database bằng quy tắc review cấu hình.
- Tăng target chỉ ở những cột cần độ chính xác cao (cột lọc ngày, cột vùng miền lệch phân bố, cột khoá nối). Đặt 500 hay 1000 cho mọi cột của mọi bảng chỉ làm ANALYZE lâu hơn mà không thêm giá trị tương xứng.

**Đánh giá các cách làm nửa vời:**
- *Chỉ chạy ANALYZE thêm lần nữa:* vô ích — mẫu vẫn 300 dòng vì target vẫn 1. Đây là điểm mấu chốt phân biệt vụ này với lỗi statistics lỗi thời thông thường.
- *Chỉ giảm scale_factor:* giúp ANALYZE chạy thường xuyên hơn nhưng mỗi lần vẫn là mẫu 300 dòng; độ chính xác không cải thiện.
- *Ép Hash Join bằng hint hoặc tắt nestloop:* chữa triệu chứng, khoá cứng plan; khi tuần khuyến mãi qua đi và số dòng khớp giảm, Hash Join lại không còn tối ưu. Sửa mẫu thống kê mới là gốc.

### Phòng ngừa và monitoring
- Bật {{auto_explain}} với {{log_analyze = on}} và cảnh báo khi tỉ lệ **rows thực tế / rows ước lượng vượt 10 lần** ở bất kỳ node nào của các câu báo cáo quan trọng trong giờ cao điểm.
- Kiểm tra định kỳ ba giá trị: {{default_statistics_target}} (kỳ vọng 100 trừ khi có lý do ghi trong ticket), {{array_length(histogram_bounds,1)}} của các cột lọc ngày, và {{attstattarget}} của cột mới thêm vào bảng fact.
- Dashboard cho các bảng lớn: {{last_analyze}}, {{n_mod_since_analyze}} và ngày cấu hình database thay đổi lần cuối (theo dõi log DDL).
- Mọi script migrate chạm tới cấu hình mức database phải kèm một script gỡ tường minh trong cùng ticket, có bước kiểm chứng bằng phiên kết nối mới.

### Lỗi hay gặp
- Thấy {{last_analyze}} mới toanh liền kết luận "statistics không phải vấn đề": statistics mới nhưng được sinh từ mẫu 300 dòng thì vẫn sai.
- Đặt {{default_statistics_target = 1}} theo một bài viết "tăng tốc ANALYZE" rồi quên gỡ: tiết kiệm được vài giây ANALYZE, trả giá bằng plan sai trên toàn bộ database.
- Chỉnh cấu hình mức database rồi kiểm chứng ngay trong phiên psql cũ: phiên cũ vẫn giữ giá trị cũ nên tưởng sửa không có tác dụng. Phải mở phiên mới.
- Đặt {{SET STATISTICS}} cho cột nhưng quên ANALYZE: thống kê cũ trong {{pg_stats}} vẫn nguyên vẹn cho tới lần ANALYZE kế tiếp.

### Trả lời mẫu khi phỏng vấn
"Statistics vừa ANALYZE lúc 02:03 nhưng plan vẫn ước lượng 34.735 dòng thay vì 1,8 triệu, vì default_statistics_target của database bị đặt bằng 1 từ một script migrate. ANALYZE lấy mẫu 300 nhân target dòng, nên mẫu chỉ 300 dòng trên bảng 31 triệu: histogram sale_date còn đúng 2 mốc trải 8 năm khiến planner coi tuần cuối chỉ chiếm 0,24 phần trăm thay vì 12,5 phần trăm thực tế. Điều kiện vùng thì vẫn đúng: với target bằng 1, danh sách MCV chỉ giữ một giá trị phổ biến nhất và đó chính là R2 với tần suất 46 phần trăm. Ba cột đều attstattarget âm 1 nên kế thừa cấu hình xấu đó. Tôi đặt lại target ở mức database về 100, đặt SET STATISTICS 500 riêng cho cột lọc và cột nối, ANALYZE lại thì histogram có 501 mốc, planner chuyển sang Hash Join và thời gian từ 9,8 giây xuống 1 giây. Về lâu dài tôi đặt thêm autovacuum_analyze_scale_factor theo bảng và cảnh báo khi tỉ lệ dòng thực tế trên ước lượng lệch hơn 10 lần."

> Senior tip: **Khi ANALYZE "vừa chạy xong" mà plan vẫn sai, đừng chạy lại ANALYZE lần thứ hai — hãy kiểm tra cấu hình sinh ra statistics đó.** Hai giá trị cần soi mỗi lần là {{default_statistics_target}} (và nguồn của nó trong {{pg_settings}}: mặc định, database hay role) và {{attstattarget}} của từng cột. Một con số 1 đặt ở mức database có sức phá hoại lớn hơn mọi lần quên ANALYZE, vì nó âm thầm làm sai mọi bảng cùng lúc và không để lại dấu hiệu "statistics cũ" nào để cảnh báo.`,
  rubric: [
    'Chỉ đúng nguyên nhân gốc: default_statistics_target = 1 ở mức database (source = database, setconfig trong pg_db_role_setting) khiến ANALYZE chỉ lấy mẫu 300 dòng dù vừa chạy lúc 02:03; ba cột attstattarget = -1 nên kế thừa giá trị này',
    'Phân tích đúng định lượng ước lượng 34.735 vs thực tế 1.800.000 (lệch ~52 lần): histogram sale_date 2 mốc khiến tỉ trọng tuần cuối bị tính ~0,24% thay vì ~12,5%, trong khi R2 vẫn là ô MCV duy nhất với tần suất ~0,46 nên ước lượng vùng đúng',
    'Dẫn chứng đúng số liệu: Nested Loop rows=34735 actual 1800000, Seq Scan branch loops=1800000 và Rows Removed 1294200000, last_analyze mới, hist_bounds_count 2 rồi 501 sau khi sửa, Execution Time 9841 ms xuống 1052 ms',
    'Đề xuất sửa đúng: đặt lại default_statistics_target = 100 ở mức database kèm phiên kết nối mới, SET STATISTICS 500 cho cột lọc/join rồi ANALYZE, autovacuum_analyze_scale_factor theo bảng và ANALYZE tường minh sau ETL',
    'Phản biện đúng các cách nửa vời (chỉ ANALYZE lại, chỉ giảm scale_factor, ép hint) và có phòng ngừa: cảnh báo tỉ lệ thực tế/ước lượng, rà soát cấu hình database, kiểm tra pg_settings định kỳ',
  ],
  tags: ['postgresql', 'explain', 'statistics', 'analyze', 'statistics-target', 'histogram', 'autovacuum', 'nested-loop'],
},
{
  id: 'lab-sql-097',
  category: 'sql',
  title: 'Phiên idle in transaction 6 giờ giữ khoá dòng đối soát: 214 câu UPDATE xếp hàng sau lưng nó',
  level: 'senior',
  scenario: `**Bối cảnh.** Cổng thanh toán **VietPay** chạy {{payment-service}} (Spring Boot 3.3, Hibernate 6.4, PostgreSQL **15.6** trên RDS, 8 vCPU / 64 GB RAM). Mỗi giao dịch xác nhận đều cộng tiền vào một tài khoản đối soát dùng chung: bảng {{settlement_account}} có một dòng nóng duy nhất {{id = 'MAIN-VND'}} (cột {{balance}}), mọi confirmation đều chạy {{UPDATE settlement_account SET balance = balance + ? WHERE id = 'MAIN-VND'}} trong transaction. Bảng này có 1 dòng sống và khoảng 842.000 dead tuple tích lũy vì bị cập nhật liên tục.

Job đối soát cuối ngày {{SettlementConfirmJob}} mở transaction, khoá dòng đối soát bằng {{SELECT ... FOR UPDATE}}, gọi API xác nhận với ngân hàng đối tác, rồi chờ webhook xác nhận từ ngân hàng mới cộng tiền và commit.

**Triệu chứng (11/11/2026).** Từ 09:20, p95 của API xác nhận thanh toán nhảy từ 180 ms lên hơn 30 giây rồi timeout hàng loạt; HikariCP báo "Connection is not available". Điều lạ: CPU RDS chỉ 12%, đĩa nhàn, không có câu lệnh dài nào đang chạy. Lúc 15:05, DBA chụp {{pg_stat_activity}} thấy **214 phiên** ở trạng thái {{active}} với {{wait_event_type = Lock}} xếp hàng sau một phiên duy nhất. {{pg_stat_activity}} có một phiên {{idle in transaction}} đã mở **6 giờ** — chính là job đối soát từ 09:05. Ngân hàng đối tác xác nhận sau đó rằng webhook bị trễ tới 6 giờ do sự cố phía họ.

**Việc bạn có.** Ba artifact: ảnh {{pg_stat_activity}} lúc 15:05, chuỗi khoá trong {{pg_locks}} nối phiên chờ với phiên giữ khoá, và log ứng dụng. Hãy tìm vì sao một phiên "idle" lại chặn cả hệ thống, bạn xử lý ngay thế nào, và sửa lâu dài ra sao.`,
  artifacts: [
    {
      name: 'pg-stat-activity-1505.txt',
      lang: 'text',
      content: `-- 2026-11-11 15:05:31 +07, RDS vietpay-primary (PostgreSQL 15.6)
vietpay=# SELECT pid, state, wait_event_type, wait_event,
        now() - xact_start AS xact_age, now() - query_start AS query_age, left(query, 70) AS query
FROM pg_stat_activity
WHERE pid = 77120 OR (state = 'active' AND wait_event_type = 'Lock')
ORDER BY pid LIMIT 8;
  pid  |        state         | wait_event_type | wait_event    | xact_age | query_age | query
-------+----------------------+-----------------+---------------+----------+-----------+------------------------------------------------------------------
 77120 | idle in transaction  | Client          | ClientRead    | 06:00:26 | 05:58:11  | SELECT balance FROM settlement_account WHERE id = 'MAIN-VND' FOR UPDATE
 78214 | active               | Lock            | transactionid | 00:00:41 | 00:00:38 | UPDATE settlement_account SET balance = balance + 1500000 WHERE id = 'MAIN-VND'
 78290 | active               | Lock            | transactionid | 00:00:39 | 00:00:36 | UPDATE settlement_account SET balance = balance + 420000 WHERE id = 'MAIN-VND'
 78301 | active               | Lock            | transactionid | 00:00:35 | 00:00:32 | UPDATE settlement_account SET balance = balance + 890000 WHERE id = 'MAIN-VND'
 78355 | active               | Lock            | transactionid | 00:00:27 | 00:00:24 | UPDATE settlement_account SET balance = balance + 610000 WHERE id = 'MAIN-VND'
-- Tổng số phiên active đang chờ Lock lúc 15:05: 214 (đếm bằng count(*) cùng điều kiện trên).
-- pid 77120 không chạy câu lệnh nào (ClientRead) nhưng xact_age đã 6 giờ 00 phút 26 giây.
-- Các pid còn lại đều chờ trên transactionid: chờ transaction của 77120 kết thúc (commit/rollback).`,
    },
    {
      name: 'pg-locks-chain.txt',
      lang: 'text',
      content: `-- 2026-11-11 15:05:44 +07, RDS vietpay-primary
vietpay=# SELECT pid, locktype, transactionid, mode, granted
FROM pg_locks
WHERE transactionid = 912337771
ORDER BY granted DESC, pid
LIMIT 10;
  pid  | locktype    | transactionid | mode            | granted
-------+-------------+-----------------+-----------------+---------
 77120 | transactionid |     912337771 | ExclusiveLock    | t
 78214 | transactionid |     912337771 | ShareLock        | f
 78290 | transactionid |     912337771 | ShareLock        | f
 78301 | transactionid |     912337771 | ShareLock        | f
 78355 | transactionid |     912337771 | ShareLock        | f
-- 77120 = transaction 912337771 đang giữ khoá dòng MAIN-VND (SELECT ... FOR UPDATE).
-- 214 pid còn lại có granted = f: đang chờ ShareLock trên transaction 912337771.
-- Khoá dòng nằm ở txn của 77120 nên chỉ nhả khi transaction đó COMMIT hoặc ROLLBACK.
vietpay=# SELECT relname, n_live_tup, n_dead_tup, last_autovacuum
FROM pg_stat_user_tables WHERE relname = 'settlement_account';
   relname           | n_live_tup | n_dead_tup |    last_autovacuum
---------------------+------------+------------+--------------------------
 settlement_account |          1 |     842118 | 2026-11-11 13:40:08+07
-- Hệ quả phụ: transaction 6 giờ ghim xmin horizon nên 842.118 dead tuple không dọn được.`,
    },
    {
      name: 'app-settlement-job.log',
      lang: 'text',
      content: `2026-11-11 09:05:03.112 INFO  [scheduling-1] c.v.p.SettlementConfirmJob : batch start date=2026-11-11 ref=BANK-REQ-77120
-- Doan code SettlementConfirmJob.confirmBatch() (rut gon, dong 61-118):
--   @Transactional
--   public void confirmBatch(String ref) {
--       BigDecimal bal = accountRepo.lockMainAccount();  // SELECT ... FOR UPDATE id='MAIN-VND'
--       bankClient.requestConfirmation(ref, bal);        // gọi HTTP sang ngân hàng đối tác
--       confirmationLatch.await(6, TimeUnit.HOURS);      // chờ webhook xác nhận từ ngân hàng
--       accountRepo.addBalance(totalConfirmed);          // UPDATE balance
--   }  // commit chỉ xảy ra ở đây
2026-11-11 09:05:04.201 INFO  [scheduling-1] c.v.p.SettlementConfirmJob : locked MAIN-VND, confirmation requested ref=BANK-REQ-77120, waiting webhook
2026-11-11 09:20:47.330 WARN  [http-nio-8080-exec-3] c.z.h.pool.HikariPool : HikariPool-1 - Connection is not available, request timed out after 30000ms (total=30, active=29, idle=0, waiting=63)
2026-11-11 15:05:31.902 ERROR [scheduling-1] c.v.p.SettlementConfirmJob : still waiting webhook for BANK-REQ-77120 after 06:00:28 (no commit, no rollback)`,
    },
  ],
  questions: [
    'Phiên 77120 ở trạng thái idle, không chạy câu lệnh nào, vậy vì sao 214 phiên khác phải chờ nó? Khoá dòng trong PostgreSQL được giữ và nhả theo cơ chế nào?',
    'Bạn truy vết hàng đợi chờ từ các pid bị chặn về đúng phiên giữ khoá bằng artifact nào, và vì sao chỉ huỷ câu lệnh đang chờ (pg_cancel_backend) của phiên giữ khoá thì không giải quyết được?',
    'Bạn xử lý ngay lúc 15:10 ra sao (kể cả rủi ro với lời gọi API ngân hàng đã gửi đi), và sửa lâu dài thế nào về code lẫn cấu hình để không tái diễn?',
  ],
  hints: [
    'SELECT ... FOR UPDATE lấy khoá dòng ngay trong transaction; khoá chỉ nhả khi COMMIT/ROLLBACK. Phiên 77120 idle vì đang chờ webhook ngoài database, nhưng transaction vẫn mở nên vẫn giữ khoá dòng MAIN-VND.',
    'Chuỗi bằng chứng: pg_stat_activity cho pid chờ có wait_event = transactionid; pg_locks cho thấy mọi pid chờ đều granted = f trên cùng transactionid 912337771 của pid 77120 có granted = t.',
    'pg_cancel_backend chỉ huỷ statement đang chạy; phiên idle không có statement nên huỷ không nhả transaction. Phải pg_terminate_backend sau khi đối chiếu trạng thái với ngân hàng theo ref BANK-REQ-77120. Dài hạn: bỏ FOR UPDATE ôm chờ webhook, dùng trạng thái trung gian và khoá ngắn, đặt idle_in_transaction_session_timeout và lock_timeout.',
  ],
  answer: `**Tóm tắt:** Job đối soát chạy {{SELECT ... FOR UPDATE}} khoá dòng đối soát dùng chung {{MAIN-VND}} lúc 09:05, rồi **giữ nguyên transaction mở trong lúc chờ webhook ngân hàng 6 giờ**. PostgreSQL chỉ nhả khoá dòng khi transaction {{COMMIT}} hoặc {{ROLLBACK}}, nên dù phiên ở trạng thái {{idle in transaction}} (không chạy lệnh nào), nó vẫn giữ khoá dòng nóng duy nhất của hệ thống. Mọi API xác nhận thanh toán đều {{UPDATE}} đúng dòng đó nên xếp hàng phía sau: **214 phiên** chờ {{ShareLock}} trên transaction {{912337771}} của pid 77120, p95 vượt 30 giây trong khi CPU chỉ 12%. Xử lý ngay: đối chiếu trạng thái lệnh với ngân hàng theo ref {{BANK-REQ-77120}}, rồi {{pg_terminate_backend(77120)}} để rollback và nhả khoá ({{pg_cancel_backend}} vô dụng vì phiên idle không có statement đang chạy). Lâu dài: chuyển sang máy trạng thái (đánh dấu chờ xác nhận rồi commit ngay, khoá và cộng tiền trong một transaction ngắn sau khi webhook về), đặt {{idle_in_transaction_session_timeout}} và {{lock_timeout}}.

### Kiến thức nền trong 2 phút
**Khoá dòng (row lock)** là cơ chế bảo đảm chỉ một transaction được sửa một dòng tại một thời điểm. {{SELECT ... FOR UPDATE}} lấy khoá ngay khi đọc, trước cả khi có lệnh sửa, để transaction khác không chen vào giữa lúc đang tính toán. Điểm mấu chốt người mới hay nhầm: **khoá thuộc về transaction, không thuộc về câu lệnh**. Câu lệnh kết thúc nhưng transaction chưa đóng thì khoá vẫn còn nguyên; phiên "idle" chỉ nghĩa là đang chờ lệnh tiếp theo từ client, không nghĩa là không giữ gì cả.

Ví dụ đời thường: bạn vào phòng họp, khoá cửa rồi ra ngoài nghe điện thoại 6 giờ. Người khác thấy phòng trống nhưng cửa vẫn khoá — họ phải đứng chờ đúng nghĩa đen. Phiên 77120 là người đó, dòng {{MAIN-VND}} là phòng họp, và vì mọi giao dịch đều phải vào cùng một phòng nên cả hệ thống xếp hàng.

**Cách PostgreSQL biểu diễn hàng chờ:** transaction muốn sửa dòng đã bị khoá phải chờ tới khi transaction giữ khoá kết thúc. Trong {{pg_stat_activity}} nó hiện {{wait_event_type = Lock}}, {{wait_event = transactionid}}; trong {{pg_locks}} nó hiện một dòng {{granted = f}} với {{mode = ShareLock}} trên đúng {{transactionid}} của kẻ giữ. Đây là dấu vân tay để truy vết: mọi pid chờ cùng một transactionid thì kẻ giữ là pid có {{granted = t}} trên transactionid đó.

### Nguyên nhân gốc, từng bước
1. **09:05** {{SettlementConfirmJob.confirmBatch()}} mở transaction ({{@Transactional}} trên toàn bộ method), chạy {{SELECT balance ... FOR UPDATE}} khoá dòng {{MAIN-VND}} — dòng nóng duy nhất mà mọi xác nhận thanh toán đều cần {{UPDATE}}.
2. Ngay sau đó job gọi HTTP sang ngân hàng đối tác rồi chờ webhook bằng latch tối đa 6 giờ. Thời gian chờ này nằm **bên trong** transaction: không commit, không rollback, connection Hikari bị giữ suốt.
3. Webhook bị trễ 6 giờ vì sự cố phía ngân hàng. Phiên 77120 chuyển sang {{idle in transaction}} / {{ClientRead}} — bề mặt trông như "đang nghỉ", nhưng transaction 912337771 vẫn mở và khoá dòng vẫn bị giữ.
4. Từ 09:20, các API xác nhận thanh toán chạy {{UPDATE settlement_account ...}} vào đúng dòng đó → phải chờ {{ShareLock}} trên transaction 912337771. Vì không có {{lock_timeout}} hay {{statement_timeout}} nào ở tầng database, các backend chờ vô hạn; connection phía ứng dụng cạn dần, Hikari báo timeout, p95 vượt 30 giây trong khi CPU RDS chỉ 12% (hệ thống chết vì chờ khoá, không phải vì quá tải tính toán).
5. Hậu quả phụ: transaction mở 6 giờ ghim {{xmin}} horizon nên {{n_dead_tup}} của bảng đối soát đạt 842.118 mà VACUUM không dọn được — nhưng đây không phải nguyên nhân chính của sự cố lần này, đó là hệ quả cùng gốc.

~~~text
09:05  Job: BEGIN; SELECT ... FOR UPDATE (khoá MAIN-VND) -> gọi ngân hàng -> CHỜ WEBHOOK
       |         transaction 912337771 mở, phiên chuyển idle in transaction
09:20+       API thanh toán: UPDATE MAIN-VND -> chờ ShareLock trên txn 912337771 (granted=f)
15:05  214 phiên xếp hàng sau lưng pid 77120; CPU 12% (chết vì chờ, không phải vì tải)
       |    pg_terminate_backend(77120) -> ROLLBACK -> nhả khoá -> hàng đợi chạy tiếp
~~~

### Dẫn chứng
- Artifact 1: pid 77120 {{idle in transaction}}, {{wait_event = ClientRead}}, {{xact_age = 06:00:26}}, câu cuối {{SELECT balance ... FOR UPDATE}}; 214 phiên {{active}} với {{wait_event_type = Lock}}, {{wait_event = transactionid}} cùng chạy {{UPDATE settlement_account}}; đếm tổng bằng {{count(*)}} cùng điều kiện là 214.
- Artifact 2: trong {{pg_locks}}, pid 77120 có {{transactionid = 912337771, granted = t}}; mọi pid chờ đều {{granted = f}}, {{mode = ShareLock}} trên cùng transactionid đó. Bảng đối soát {{n_dead_tup = 842118}} dù chỉ 1 dòng sống.
- Artifact 3: code đặt {{@Transactional}} ôm cả {{lockMainAccount()}}, lời gọi HTTP ngân hàng và {{confirmationLatch.await(6, HOURS)}}; log xác nhận khoá lúc 09:05:04 rồi "still waiting webhook ... after 06:00:28 (no commit, no rollback)"; Hikari timeout từ 09:20.

### Cách sửa
**Ngắn hạn (15:10 hôm nay), theo đúng thứ tự:**
1. **Đối chiếu với ngân hàng trước khi giết phiên.** Job đã gửi lời gọi xác nhận {{BANK-REQ-77120}} đi; lệnh {{pg_terminate_backend}} sẽ rollback transaction phía database nhưng không thu hồi được lời gọi HTTP đã bay đi. Trước hết hỏi ngân hàng trạng thái của ref đó (đã xác nhận một phần chưa, tổng tiền đã chốt chưa) và ghi lại bằng chứng đối chiếu; nếu ngân hàng đã xác nhận thì ghi nhận số tiền vào luồng xử lý bù (dead-letter/reconciliation) thay vì để job tự cộng khi webhook về muộn.
2. {{SELECT pg_terminate_backend(77120);}} — kết thúc backend, PostgreSQL rollback transaction 912337771 và nhả khoá dòng {{MAIN-VND}}. Cả hàng đợi 214 phiên được cấp khoá và chạy tiếp, không cần deploy gì.
3. Kiểm chứng: {{pg_stat_activity}} không còn phiên chờ do 77120 gây ra, p95 API xác nhận trở về ~180 ms. Chạy thêm một lượt {{VACUUM settlement_account;}} ngoài giờ cao điểm để dọn 842.118 dead tuple bị ghim bởi horizon cũ.
4. **Không dùng {{pg_cancel_backend(77120)}} làm cách xử lý:** nó chỉ huỷ statement đang chạy; phiên idle in transaction không có statement nào đang chạy nên bị huỷ cũng không đóng transaction, khoá vẫn bị giữ. Đây là lỗi vận hành rất hay gặp lúc trực đêm.

**Dài hạn — sửa code:**
- **Máy trạng thái, khoá ngắn:** transaction 1 chỉ ghi trạng thái lô đối soát là {{AWAITING_BANK}} kèm ref và tổng tiền dự kiến rồi **commit ngay** (không khoá dòng đối soát). Khi webhook về, transaction 2 ngắn gồm {{SELECT ... FOR UPDATE}} vào {{UPDATE balance}} rồi commit — thời gian giữ khoá tính bằng mili giây chứ không phải giờ.
- Tuyệt đối không đặt lời gọi HTTP, chờ callback, chờ người duyệt hay bất kỳ I/O chậm nào bên trong một {{@Transactional}} có khoá dòng. Quy tắc review: mở đầu method có {{FOR UPDATE}} thì thân method chỉ được chứa toán tử trên dữ liệu đã khoá.
- Nếu cần chống trùng khi webhook về hai lần, dùng cột trạng thái và điều kiện cập nhật nguyên tử ({{UPDATE ... SET status='CONFIRMED' WHERE ref=? AND status='AWAITING_BANK'}}) thay vì giữ khoá dài; số dòng ảnh hưởng bằng 0 chính là tín hiệu đã xử lý rồi.
- Với dòng nóng dùng chung, cân nhắc chuyển sang ghi bút toán vào bảng ledger (chỉ INSERT) và tính số dư từ tổng bút toán định kỳ, giảm tranh chấp trên một dòng duy nhất. Đánh đổi: logic tính số dư phức tạp hơn, nên chỉ làm khi áp lực khoá thực sự lớn.

**Dài hạn — sửa cấu hình database (lưới an toàn):**
- {{ALTER ROLE payment_svc SET idle_in_transaction_session_timeout = '120s';}} — phiên nào idle trong transaction quá 2 phút sẽ bị PostgreSQL tự kết thúc và rollback. Lưu ý lưới này chỉ phát huy tác dụng khi code đã không còn chờ I/O bên trong transaction; đặt quá ngắn khi code còn sai sẽ giết các luồng hợp lệ và tạo lỗi rải rác khó hiểu.
- Đặt {{lock_timeout}} cho role ứng dụng (ví dụ 5 giây) để câu lệnh chờ khoá quá lâu được báo lỗi sớm và phía ứng dụng retry có kiểm soát, thay vì xếp hàng vô hạn và cạn pool âm thầm.
- Bật HikariCP {{leakDetectionThreshold}} khoảng 60 giây cho các job để có stack trace của nơi giữ connection mở transaction.

### Phòng ngừa và monitoring
- Cảnh báo khi số phiên {{active}} có {{wait_event_type = 'Lock'}} vượt ngưỡng (ví dụ 20) trong 1 phút, kèm truy vấn đệ quy tìm **pid gốc giữ khoá** (blocking pid) trong cùng một câu SQL để người trực biết phải terminate ai.
- Cảnh báo theo **tuổi transaction** {{now() - xact_start}} quá 5 phút cho role ứng dụng, kể cả khi phiên đang idle — đừng chỉ nhìn nhãn trạng thái.
- Dashboard hàng đợi chờ theo {{wait_event}} và transactionid bị chờ nhiều nhất; một transactionid duy nhất xuất hiện ở hàng trăm phiên chờ là tín hiệu của một dòng nóng bị khoá dài.
- Diễn tập trực đêm: tình huống "một phím khoá chặn cả cổng thanh toán" phải có sẵn lệnh terminate, bước đối chiếu ref với đối tác và lệnh kiểm chứng trong runbook.

### Lỗi hay gặp
- Thấy phiên ghi {{idle}} liền kết luận "không gây hại": idle in transaction vẫn giữ khoá dòng, snapshot và xmin horizon như một phiên đang chạy.
- Gọi {{pg_cancel_backend}} cho phiên idle rồi tưởng đã xử lý xong: backend không có statement đang chạy nên không có gì bị huỷ, khoá vẫn nguyên.
- Terminate ngay mà không đối chiếu ref với ngân hàng: phía database đã rollback nhưng lời gọi bên ngoài có thể đã chốt tiền, tạo lệch sổ phải mất ngày đối soát lại.
- Tăng kích thước Hikari pool để "chống nghẽn": chỉ làm hàng đợi chờ dài thêm, gốc rễ là một khoá bị giữ 6 giờ.
- Nhìn CPU thấp liền đi tìm nguyên nhân mạng/đĩa: hàng đợi khoá có dấu hiệu CPU nhàn và đĩa nhàn rất đặc trưng.

### Trả lời mẫu khi phỏng vấn
"Sự cố không phải do tải mà do một phiên idle giữ khoá. Job đối soát SELECT FOR UPDATE khoá dòng tài khoản đối soát dùng chung lúc 9 giờ 5, rồi giữ transaction mở trong lúc chờ webhook ngân hàng sáu giờ. PostgreSQL chỉ nhả khoá dòng khi commit hoặc rollback, nên phiên dù idle vẫn giữ khoá, và vì mọi xác nhận thanh toán đều UPDATE đúng dòng đó nên 214 phiên xếp hàng chờ ShareLock trên transaction của nó, trong khi CPU chỉ 12 phần trăm. Tôi truy vết bằng pg_stat_activity thấy hàng loạt phiên chờ transactionid, rồi pg_locks cho thấy mọi phiên chờ đều granted bằng f trên cùng transactionid của pid 77120. Xử lý: đối chiếu ref với ngân hàng trước, sau đó terminate backend để rollback và nhả khoá; lưu ý cancel backend không tác dụng với phiên idle. Lâu dài tôi chuyển sang máy trạng thái: commit ngay khi gửi yêu cầu, chỉ khoá và cộng tiền trong một transaction ngắn khi webhook về, cộng thêm idle timeout và lock timeout làm lưới an toàn."

> Senior tip: **Khi hệ thống "chết" mà CPU và đĩa đều nhàn, hãy tìm hàng đợi khoá trước khi tìm câu lệnh chậm.** Dấu vân tay là hàng loạt phiên {{active}} với {{wait_event = transactionid}} chĩa về một transactionid duy nhất. Và một câu phỏng vấn hay dùng để gài ứng viên: "idle in transaction có giữ khoá không?" — câu trả lời đúng là có, khoá thuộc về transaction chứ không thuộc về câu lệnh đang chạy. Quy tắc của tôi: bất kỳ {{SELECT FOR UPDATE}} nào cũng phải trả lời được câu "transaction này đóng trong bao lâu, và nếu đối tác bên ngoài chậm sáu giờ thì chuyện gì xảy ra".`,
  rubric: [
    'Chỉ đúng cơ chế: khoá dòng của SELECT FOR UPDATE thuộc về transaction và chỉ nhả khi COMMIT/ROLLBACK, nên phiên idle in transaction 6 giờ vẫn giữ khoá dòng MAIN-VND khiến 214 phiên UPDATE xếp hàng',
    'Truy vết đúng chuỗi khoá: pg_stat_activity các pid chờ có wait_event_type=Lock, wait_event=transactionid; pg_locks mọi pid chờ granted=f trên transactionid 912337771 của pid 77120 granted=t; xact_age 6 giờ trong khi CPU chỉ 12%',
    'Xử lý tức thời đúng và có thứ tự: đối chiếu ref BANK-REQ-77120 với ngân hàng trước, rồi pg_terminate_backend(77120) để rollback nhả khoá; nêu rõ pg_cancel_backend vô dụng với phiên idle',
    'Sửa lâu dài đúng: máy trạng thái với transaction ngắn khi webhook về (không giữ FOR UPDATE qua HTTP/callback), điều kiện cập nhật nguyên tử chống trùng, idle_in_transaction_session_timeout và lock_timeout ở tầng database',
    'Có phòng ngừa: cảnh báo hàng đợi Lock và blocking pid, cảnh báo tuổi transaction, runbook terminate kèm đối chiếu đối tác, quy tắc review không I/O chậm trong transaction có khoá',
  ],
  tags: ['postgresql', 'idle-in-transaction', 'row-lock', 'pg-locks', 'lock-queue', 'settlement', 'transaction'],
},

{
  id: 'lab-sql-098',
  category: 'sql',
  title: 'ALTER TABLE giờ cao điểm: AccessExclusiveLock chặn 312 query trong 4 phút',
  level: 'senior',
  scenario: `**Bối cảnh.** Dịch vụ **OrderService** (Spring Boot 3.3, Hibernate 6.4, PostgreSQL **15.6** trên RDS, 8 vCPU / 64 GB RAM, pool HikariCP 40 kết nối) chạy migration thêm cột {{status}} và index cho bảng {{orders}} (48 triệu dòng, 120 GB) trong giờ cao điểm 19:00-21:00.

Job release chạy {{ALTER TABLE orders ADD COLUMN status varchar(20) NOT NULL DEFAULT 'PENDING'}} rồi {{CREATE INDEX idx_orders_status ON orders(status)}}. Từ giây thứ 3, API đặt hàng p99 nhảy từ 220 ms lên hơn 30 giây rồi timeout hàng loạt; HikariCP báo "Connection is not available, request timed out after 30000ms". CPU RDS chỉ 14%, đĩa nhàn, không có câu lệnh chậm mới.

Lúc 19:07, DBA chụp {{pg_stat_activity}} và {{pg_locks}}: một phiên giữ {{AccessExclusiveLock}} trên {{orders}} đã mở 4 phút, và **312 phiên** ở trạng thái {{active}} với {{wait_event_type = Lock}} xếp hàng sau nó.

**Việc bạn có.** Ba artifact: ảnh {{pg_stat_activity}} lúc 19:07, chuỗi khoá trong {{pg_locks}}, và log ứng dụng. Hãy tìm vì sao một câu lệnh DDL "đơn giản" lại chặn cả hệ thống, xử lý ngay thế nào, và sửa lâu dài ra sao.`,
  artifacts: [
    {
      name: 'pg-stat-activity-1907.txt',
      lang: 'text',
      content: `-- 2026-11-11 19:07:12 +07, RDS orders-primary (PostgreSQL 15.6)
orders=# SELECT pid, state, wait_event_type, wait_event,
        now() - xact_start AS xact_age, now() - query_start AS query_age, left(query, 80) AS query
FROM pg_stat_activity
WHERE (state = 'active' AND wait_event_type = 'Lock') OR pid = 90112
ORDER BY pid LIMIT 6;
  pid  |        state         | wait_event_type | wait_event    | xact_age | query_age | query
-------+----------------------+-----------------+---------------+----------+-----------+--------------------------------------------------------------------------------
 90112 | active               | Lock            | relation      | 00:04:03 | 00:04:03  | ALTER TABLE orders ADD COLUMN status varchar(20) NOT NULL DEFAULT 'PENDING'
 91201 | active               | Lock            | relation      | 00:00:12 | 00:00:12  | SELECT * FROM orders WHERE id = 4821003
 91205 | active               | Lock            | relation      | 00:00:11 | 00:00:11  | INSERT INTO orders (customer_id, total) VALUES (912, 1850000)
 91218 | active               | Lock            | relation      | 00:00:09 | 00:00:09  | UPDATE orders SET status = 'SHIPPED' WHERE id = 4821003
 91230 | active               | Lock            | relation      | 00:00:08 | 00:00:08  | SELECT count(*) FROM orders WHERE customer_id = 912
 91244 | active               | Lock            | relation      | 00:00:07 | 00:00:07  | SELECT * FROM orders WHERE id = 4821004`,
    },
    {
      name: 'pg-locks-1907.txt',
      lang: 'text',
      content: `-- pg_locks snapshot 19:07:12
locktype | relation | mode                  | granted | pid
---------+----------+-----------------------+---------+-------
relation | orders   | AccessExclusiveLock    | t       | 90112
relation | orders   | AccessShareLock       | f       | 91201
relation | orders   | RowExclusiveLock      | f       | 91205
relation | orders   | RowExclusiveLock      | f       | 91218
relation | orders   | AccessShareLock       | f       | 91230
relation | orders   | AccessShareLock       | f       | 91244

-- blocking pid resolution
SELECT blocked.pid AS blocked_pid, blocking.pid AS blocking_pid
FROM pg_locks blocked
JOIN pg_locks blocking ON blocking.locktype = blocked.locktype
  AND blocking.relation = blocked.relation
  AND NOT blocked.granted AND blocking.granted;
-- result: 312 rows, all blocked_pid in 91xxx, blocking_pid = 90112`,
    },
    {
      name: 'app-log-1907.txt',
      lang: 'text',
      content: `2026-11-11 19:03:09.412 WARN  HikariPool-1 - Connection is not available, request timed out after 30000ms.
2026-11-11 19:03:12.881 ERROR o.h.e.j.s.SqlExceptionHelper - ERROR: canceling statement due to lock timeout
2026-11-11 19:03:15.002 WARN  c.z.h.p.HikariPool - Thread starvation or clock leap detected (housekeeping delta=29814ms).
2026-11-11 19:07:12.117 INFO  c.v.o.migration.MigrationRunner - ALTER TABLE orders ADD COLUMN status ... completed in 243.7s
2026-11-11 19:10:19.509 INFO  c.v.o.migration.MigrationRunner - CREATE INDEX idx_orders_status ON orders(status) completed in 187.4s`,
    },
  ],
  questions: ['Nguyên nhân gốc là gì? Dẫn chứng từ artifact.', 'Bạn sẽ sửa thế nào, ngắn hạn và dài hạn?'],
  hints: ['ALTER TABLE lấy AccessExclusiveLock, mọi query khác đều phải chờ.', 'lock_timeout mặc định 0 nghĩa là chờ vô hạn.', 'Migration an toàn: cột nullable trước, backfill theo batch, index CONCURRENTLY.'],
  answer: `**Tóm tắt:** Câu lệnh {{ALTER TABLE ... ADD COLUMN ... NOT NULL DEFAULT ...}} trên PostgreSQL 11+ không còn rewrite toàn bảng, nhưng vẫn cần {{AccessExclusiveLock}} trong thời gian ngắn; vấn đề là migration chạy **trong giờ cao điểm** và không có {{lock_timeout}}, nên một câu DDL chờ lock bị chặn bởi transaction đang mở, rồi mọi query sau nó xếp hàng theo FIFO cho tới khi DDL lấy được lock. Sửa ngắn hạn: đặt {{lock_timeout}}, {{statement_timeout}}, chạy ngoài giờ cao điểm, terminate migration nếu chờ lâu. Sửa lâu dài: migration an toàn nhiều bước (cột nullable, backfill theo batch, index {{CONCURRENTLY}}, NOT NULL sau cùng) và quy tắc review migration.

### Vì sao một câu DDL "đơn giản" lại chặn hệ thống

PostgreSQL dùng **lock cấp bảng**. {{ALTER TABLE}} cần {{AccessExclusiveLock}} — mức cao nhất, không tương thích với bất kỳ lock nào khác kể cả {{AccessShareLock}} của {{SELECT}}. Khi câu DDL bắt đầu, nó phải **chờ** các transaction đang mở trên bảng kết thúc. Quan trọng hơn: các câu lệnh mới tới sau DDL cũng phải chờ DDL, vì DDL xếp hàng FIFO và các query mới không được "chèn trước" DDL đang chờ. Kết quả là một câu DDL chờ lock kéo theo **toàn bộ traffic** trên bảng cùng chờ.

Trong tình huống này, migration chạy lúc 19:03 trong giờ cao điểm. Có transaction đang mở trên {{orders}} (ví dụ một {{SELECT ... FOR UPDATE}} từ job đối soát), nên DDL chờ. 312 query mới tới sau DDL phải xếp hàng sau DDL. Sau 4 phút DDL mới lấy được lock, rồi chạy thêm 4 phút. Tổng thời gian API bị treo ~8 phút.

### Dẫn chứng từ artifact

- {{pg_stat_activity}}: pid 90112 state {{active}}, wait_event {{relation}}, xact_age 00:04:03, query {{ALTER TABLE orders ADD COLUMN status ...}} — DDL đang chạy 4 phút.
- {{pg_locks}}: pid 90112 giữ {{AccessExclusiveLock}} granted = true trên {{orders}}; 5 phiên khác giữ {{AccessShareLock}}/{{RowExclusiveLock}} granted = false.
- Kết quả join {{pg_locks}}: 312 hàng, tất cả blocked_pid trong 91xxx, blocking_pid = 90112.
- Log ứng dụng: HikariCP timeout 30s từ 19:03:09; {{canceling statement due to lock timeout}}; migration hoàn thành 19:07:12 sau 243,7s.

### Cách sửa

**Ngắn hạn (ngay trong sự cố):**
- Terminate migration: {{SELECT pg_terminate_backend(90112);}} — các query xếp hàng sẽ chạy lại ngay.
- Đặt {{SET lock_timeout = '2s';}} và {{SET statement_timeout = '30s';}} cho phiên migration, để DDL tự huỷ nếu không lấy được lock trong 2 giây thay vì chờ vô hạn.
- Chạy migration ngoài giờ cao điểm hoặc trong maintenance window.
- Thêm retry: nếu lock timeout, đợi 30 giây rồi thử lại, tối đa N lần.

**Dài hạn (migration an toàn):**
1. {{ALTER TABLE orders ADD COLUMN status varchar(20);}} — cột nullable, không có DEFAULT, lock ngắn.
2. Backfill theo batch: {{UPDATE orders SET status = 'PENDING' WHERE id BETWEEN ...}} chạy theo từng batch 1000 dòng (dùng ctid hoặc id range) và sleep giữa các batch, tránh lock dài.
3. {{ALTER TABLE orders ALTER COLUMN status SET NOT NULL;}} — sau khi backfill xong.
4. {{CREATE INDEX CONCURRENTLY idx_orders_status ON orders(status);}} — không block write, nhưng không trong transaction.
5. Quy tắc review migration: mọi migration production phải có {{SET lock_timeout = ...;}} và {{SET statement_timeout = ...;}}; kiểm tra {{pg_stat_activity}} trước khi chạy.

### Phòng ngừa

- Cảnh báo khi số phiên {{wait_event_type = Lock}} trên cùng một relation vượt ngưỡng (ví dụ > 50).
- Dashboard theo dõi {{pg_stat_activity}} theo state và wait_event_type.
- Checklist migration: chạy ngoài giờ cao điểm, có {{SET lock_timeout = ...;}} và {{SET statement_timeout = ...;}}, có rollback plan, test trên bản sao dữ liệu thật.
- Dùng công cụ như {{pgroll}} hoặc {{gh-ost}} cho migration zero-downtime trên bảng lớn.

> Senior tip: **DDL không "chạy nhanh" chỉ vì bảng nhỏ trên máy dev.** Trên production, câu {{ALTER TABLE}} dù chỉ thêm cột nullable cũng phải lấy {{AccessExclusiveLock}} và phải chờ mọi transaction đang mở kết thúc. Không có {{lock_timeout}} thì một migration chờ lock có thể kéo theo hàng trăm query theo cơ chế FIFO, biến một câu lệnh "vô hại" thành sự cố toàn hệ thống.`,
  rubric: [
    'Chỉ đúng nguyên nhân gốc: ALTER TABLE cần AccessExclusiveLock, xếp hàng FIFO khiến mọi query sau DDL cùng chờ',
    'Dẫn chứng đúng số liệu: pid 90112 xact_age 4 phút, 312 phiên blocked, lock_timeout mặc định 0',
    'Đề xuất sửa ngắn hạn đúng: terminate migration, lock_timeout 2s, statement_timeout, chạy ngoài giờ cao điểm',
    'Đề xuất migration an toàn đúng: cột nullable, backfill theo batch, NOT NULL sau cùng, CREATE INDEX CONCURRENTLY',
    'Có phòng ngừa: cảnh báo lock queue, dashboard pg_stat_activity, checklist migration, công cụ zero-downtime',
  ],
  tags: ['postgresql', 'ddl', 'access-exclusive-lock', 'lock-queue', 'migration', 'lock-timeout', 'create-index-concurrently'],
},


{
  id: 'lab-sql-099',
  category: 'sql',
  title: 'Query chậm do OR giữa 2 cột: Seq Scan dù có 2 index',
  level: 'senior',
  scenario: `**Bối cảnh.** Dịch vụ **SearchService** (Spring Boot 3.3, Hibernate 6.4, PostgreSQL **15.6** trên RDS, 8 vCPU / 64 GB RAM) có bảng {{products}} (12 triệu dòng, 4.2 GB) với 2 index: {{idx_products_name}} trên cột {{name}} và {{idx_products_sku}} trên cột {{sku}}. API tìm kiếm cho phép tìm theo tên hoặc SKU: {{WHERE name = ? OR sku = ?}}.

Từ khi ra mắt tính năng tìm kiếm đa điều kiện, p99 của API nhảy từ 40 ms lên 2.8 giây; CPU RDS lên 85% trong giờ cao điểm. DBA chụp {{EXPLAIN (ANALYZE, BUFFERS)}} thấy **Seq Scan** trên {{products}} với {{Filter: ((name = $1) OR (sku = $2))}} và {{Rows Removed by Filter: 11999998}}, dù cả 2 index đều tồn tại. Người dev cho rằng PostgreSQL "không dùng index vì OR".

**Việc bạn có.** Ba artifact: plan {{EXPLAIN}} đầy đủ, thống kê cột, và log ứng dụng. Hãy tìm vì sao planner chọn Seq Scan dù có 2 index, bạn xử lý ngay thế nào, và sửa lâu dài ra sao.`,
  artifacts: [
    {
      name: 'explain-or-query.txt',
      lang: 'text',
      content: `-- EXPLAIN (ANALYZE, BUFFERS) 2026-11-12 10:14:33 +07
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, name, sku, price FROM products WHERE name = 'Laptop X1' OR sku = 'SKU-9912';

Seq Scan on products  (cost=0.00..312456.78 rows=2 width=48) (actual time=0.021..2847.331 rows=2 loops=1)
  Filter: ((name = 'Laptop X1'::text) OR (sku = 'SKU-9912'::text))
  Rows Removed by Filter: 11999998
  Buffers: shared hit=12480 read=300120
Planning Time: 0.184 ms
Execution Time: 2847.515 ms

-- Indexes present
\\d products
Indexes:
    "products_pkey" PRIMARY KEY, btree (id)
    "idx_products_name" btree (name)
    "idx_products_sku" btree (sku)`,
    },
    {
      name: 'column-stats.txt',
      lang: 'text',
      content: `-- pg_stats for products
schemaname | tablename | attname | n_distinct | correlation
-----------+-----------+---------+------------+-------------
public     | products  | name    | -0.85      | 0.92
public     | products  | sku     | -1.00      | 0.99

-- selectivity estimates
-- name = 'Laptop X1' -> ~1 row
-- sku = 'SKU-9912' -> ~1 row (unique)
-- OR combined selectivity ~ 2 rows out of 12M`,
    },
    {
      name: 'app-log-search.txt',
      lang: 'text',
      content: `2026-11-12 10:14:30.112 INFO  c.v.s.SearchController - search name=Laptop X1 sku=SKU-9912 took 2847ms
2026-11-12 10:14:31.003 WARN  c.z.h.p.HikariPool - Thread starvation or clock leap detected (housekeeping delta=2850ms).
2026-11-12 10:15:02.441 INFO  c.v.s.SearchController - search name=Phone Y2 sku=SKU-1122 took 2912ms
2026-11-12 10:15:33.887 INFO  c.v.s.SearchController - search name=Phone Y2 sku=SKU-1122 took 2898ms`,
    },
  ],
  questions: ['Nguyên nhân gốc là gì? Dẫn chứng từ artifact.', 'Bạn sẽ sửa thế nào, ngắn hạn và dài hạn?'],
  hints: ['PostgreSQL có thể dùng BitmapOr cho OR giữa 2 cột, nhưng planner chọn Seq Scan khi ước lượng chi phí BitmapOr cao hơn.', 'UNION ALL giữa 2 query dùng index riêng có thể nhanh hơn Seq Scan.', 'Giảm random_page_cost cho SSD thường giúp planner chọn đúng plan.'],
  answer: `**Tóm tắt:** Câu {{WHERE name = ? OR sku = ?}} với 2 cột khác nhau không tự động dùng 2 index qua {{BitmapOr}} trong mọi trường hợp; planner thường chọn {{Seq Scan}} vì ước lượng chi phí đọc toàn bảng thấp hơn chi phí đọc 2 index + heap. Sửa ngắn hạn: viết lại thành {{UNION ALL}} của 2 query dùng index riêng, hoặc dùng {{BitmapOr}} thủ công. Sửa lâu dài: thiết kế index phù hợp, full-text search, hoặc Elasticsearch cho tìm kiếm đa điều kiện.

### Vì sao planner chọn Seq Scan dù có 2 index

PostgreSQL có thể dùng **BitmapOr** để kết hợp 2 index: quét index {{name}}, quét index {{sku}}, OR bitmap, rồi fetch heap. Nhưng planner chỉ chọn cách này khi **ước lượng chi phí** thấp hơn Seq Scan. Chi phí Seq Scan = đọc toàn bảng (12M dòng × 4KB page). Chi phí BitmapOr = đọc 2 index + fetch heap theo bitmap (random I/O). Khi selectivity thấp (chỉ vài dòng khớp), chi phí BitmapOr thường thấp hơn. Nhưng planner ước lượng based on statistics; nếu statistics không chính xác hoặc correlation thấp, planner có thể đánh giá sai.

Trong trường hợp này, {{n_distinct}} của {{name}} là -0.85 (nghĩa là ~85% giá trị distinct, correlation 0.92 — phân bố gần như sorted). {{sku}} có n_distinct -1.00 (unique, correlation 0.99). Planner ước lượng OR trả về ~2 dòng, nên BitmapOr nên được chọn. Nhưng thực tế plan là Seq Scan, chứng tỏ planner đánh giá chi phí BitmapOr cao hơn — có thể do {{random_page_cost}} mặc định 4.0 quá cao so với {{seq_page_cost}} 1.0, hoặc do correlation cao khiến planner nghĩ index scan sẽ trả về nhiều dòng hơn thực tế.

### Dẫn chứng từ artifact

- {{EXPLAIN}}: {{Seq Scan on products}}, Filter {{((name = 'Laptop X1') OR (sku = 'SKU-9912'))}}, {{Rows Removed by Filter: 11999998}}, Buffers shared hit=12480 read=300120, Execution Time 2847.515 ms.
- Indexes: {{idx_products_name}} btree(name), {{idx_products_sku}} btree(sku) đều tồn tại.
- {{pg_stats}}: name n_distinct -0.85, correlation 0.92; sku n_distinct -1.00, correlation 0.99.
- Log: search took 2847ms, 2912ms, 2898ms — consistently slow.

### Cách sửa

**Ngắn hạn (ngay):**
- Viết lại query thành {{UNION ALL}}:
  {{SELECT id, name, sku, price FROM products WHERE name = 'Laptop X1' UNION ALL SELECT id, name, sku, price FROM products WHERE sku = 'SKU-9912' AND name <> 'Laptop X1';}}
  — mỗi nhánh dùng index riêng, nhanh hơn nhiều.
- Hoặc dùng {{BitmapOr}} thủ công bằng CTE:
  {{WITH matched AS (SELECT id FROM products WHERE name = 'Laptop X1' UNION SELECT id FROM products WHERE sku = 'SKU-9912') SELECT p.* FROM products p JOIN matched m ON p.id = m.id;}}
- Giảm {{random_page_cost}} xuống 1.1 nếu đĩa là SSD, giúp planner ưu tiên index scan:
  {{SET random_page_cost = 1.1;}}

**Dài hạn:**
- Tạo index composite nếu pattern tìm kiếm thường xuyên là {{name}} và {{sku}} cùng lúc (AND): {{CREATE INDEX idx_products_name_sku ON products(name, sku);}} — index này không giúp cho OR, chỉ giúp AND.
- Nếu tìm kiếm đa điều kiện phức tạp (OR, fuzzy, prefix), chuyển sang full-text search: {{CREATE INDEX idx_products_fts ON products USING gin(to_tsvector('simple', name || ' ' || sku));}} — dùng config 'simple' cho đa ngữ, hoặc 'english'/'vietnamese' nếu biết rõ ngôn ngữ.
- Hoặc dùng Elasticsearch/OpenSearch cho tìm kiếm sản phẩm, PostgreSQL chỉ lưu trữ.
- Thêm caching (Redis) cho kết quả tìm kiếm phổ biến.

### Phòng ngừa

- Monitoring query plan: cảnh báo khi query trên bảng > 1M dòng dùng Seq Scan.
- Review index strategy khi thêm tính năng tìm kiếm mới.
- Test plan trên dữ liệu production-size trước khi deploy.
- Cân nhắc {{pg_stat_statements}} để theo dõi query chậm và plan thay đổi.

> Senior tip: **PostgreSQL planner không "ngốc" — nó tối ưu dựa trên chi phí.** Khi {{random_page_cost}} = 4.0 (mặc định cho HDD) trong khi thực tế là SSD, planner sẽ đánh giá index scan đắt hơn thực tế và chọn Seq Scan. Giảm {{random_page_cost}} xuống 1.1 ({{SET random_page_cost = 1.1;}}) thường là "phép màu" cho workload OLTP trên SSD, và là bước đầu tiên nên thử trước khi viết lại query.`,
  rubric: [
    'Chỉ đúng nguyên nhân gốc: planner chọn Seq Scan vì ước lượng chi phí BitmapOr cao hơn Seq Scan do random_page_cost mặc định 4.0',
    'Dẫn chứng đúng số liệu: Rows Removed by Filter 11999998, Execution Time 2847 ms, Buffers read 300120',
    'Đề xuất sửa ngắn hạn đúng: UNION ALL với điều kiện loại trùng, hoặc BitmapOr thủ công qua CTE',
    'Đề xuất sửa dài hạn đúng: giảm random_page_cost cho SSD, index composite, full-text search, Elasticsearch',
    'Có phòng ngừa: monitoring query plan, review index strategy, pg_stat_statements',
  ],
  tags: ['postgresql', 'explain', 'seq-scan', 'bitmap-or', 'or-condition', 'index', 'random-page-cost', 'union-all'],
},

{
  id: 'lab-sql-100',
  category: 'sql',
  title: 'Cast UUID sang text ở vế cột (id::text = ?) phá primary key index: Seq Scan 18,5 triệu dòng',
  level: 'senior',
  scenario: `**Bối cảnh.** Dịch vụ **customer-api** (Spring Boot 3.3, MyBatis, PostgreSQL **15.6** trên RDS, 8 vCPU / 64 GB RAM) quản lý hồ sơ khách hàng doanh nghiệp. Bảng {{customer_profile}} có **18.500.000 dòng** (heap ~3,9 GB); cột {{id}} kiểu {{uuid}} là khóa chính (primary key, PK), được sinh bằng {{gen_random_uuid()}} khi tạo khách. Endpoint tra cứu nội bộ GET /api/v1/customers/{id} chạy câu {{SELECT id, full_name, email, status FROM customer_profile WHERE id::text = ?}} — tức cột được **ép kiểu tường minh sang text** bằng toán tử {{::text}} ngay trong SQL, còn tham số giữ nguyên chuỗi được người gọi gửi lên.

**Vì sao có {{::text}}?** Trước đây {{id}} là số nguyên tuần tự (Long) và DTO nhận vào là {{String}}. Khi bảng được chuyển sang UUID ở bản phát hành v2, một dev thêm {{::text}} vào vế cột vì "bind chuỗi vào cột uuid thì SQL báo lỗi không có toán tử so sánh". Lúc bảng mới có khoảng 200.000 dòng, câu này chạy ~40 ms nên không ai để ý.

**Triệu chứng (19/11/2026, 09:15).** Bảng đã lên 18,5 triệu dòng: p95 của endpoint nhảy lên **2,9 giây**, CPU RDS 88% giờ cao điểm. DBA chạy {{EXPLAIN (ANALYZE, BUFFERS)}} và thấy **Seq Scan toàn bảng** dù PK index trên {{id}} tồn tại và khỏe. Kèm theo một báo lỗi khó hiểu của bộ phận hỗ trợ: vài đường link chứa UUID viết **chữ hoa** (ví dụ hệ thống đối tác gửi sang) trả **404 không tìm thấy khách**, dù khách đó tồn tại trong DB. Đã chạy {{ANALYZE}} lại mà plan không đổi.

**Việc bạn có.** Ba artifact: plan trước/sau khi sửa trên staging, schema kèm {{pg_stat_statements}}, và log ứng dụng kèm đoạn mapper. Hãy chỉ ra vế nào của phép so sánh đã bị biến đổi, vì sao chữ hoa không khớp, và sửa đúng cách để không biến lỗi "404" thành lỗi 500 mới.`,
  artifacts: [
    {
      name: 'explain-uuid-text-cast.txt',
      lang: 'text',
      content: `-- 2026-11-19 09:15:41 +07, psql tren RDS customer-primary (PostgreSQL 15.6)
customer=# EXPLAIN (ANALYZE, BUFFERS)
SELECT id, full_name, email, status FROM customer_profile
WHERE id::text = '7d4f8c2a-3b1e-4f5a-9c6e-2d5b8a3f0e71';
                                                             QUERY PLAN
-----------------------------------------------------------------------------------------------------------------------------------------
 Seq Scan on customer_profile  (cost=0.00..893214.55 rows=1 width=118) (actual time=0.018..2912.884 rows=1 loops=1)
   Filter: ((id)::text = '7d4f8c2a-3b1e-4f5a-9c6e-2d5b8a3f0e71'::text)
   Rows Removed by Filter: 18499999
   Buffers: shared hit=18240 read=468912
 Planning Time: 0.412 ms
 Execution Time: 2913.107 ms
(6 rows)

-- Cùng câu trên staging sau khi sửa: ép kiểu ở vế tham số, KHÔNG ép vế cột id:
customer=# EXPLAIN (ANALYZE, BUFFERS)
SELECT id, full_name, email, status FROM customer_profile
WHERE id = '7d4f8c2a-3b1e-4f5a-9c6e-2d5b8a3f0e71'::uuid;
                                                             QUERY PLAN
-----------------------------------------------------------------------------------------------------------------------------------------
 Index Scan using customer_profile_pkey on customer_profile  (cost=0.43..8.45 rows=1 width=118) (actual time=0.021..0.189 rows=1 loops=1)
   Index Cond: (id = '7d4f8c2a-3b1e-4f5a-9c6e-2d5b8a3f0e71'::uuid)
   Buffers: shared hit=9
 Planning Time: 0.286 ms
 Execution Time: 0.214 ms
(5 rows)`,
    },
    {
      name: 'schema-and-pg-stat-statements.txt',
      lang: 'text',
      content: `-- 2026-11-19 09:16:02 +07
customer=# \\d customer_profile
                                           Table "public.customer_profile"
    Column    |           Type           | Collation | Nullable |      Default
--------------+--------------------------+-----------+----------+-------------------
 id           | uuid                     |           | not null |
 full_name    | character varying(120)   |           | not null |
 email        | character varying(255)   |           | not null |
 status       | character varying(16)    |           | not null |
 created_at   | timestamp with time zone |           | not null | now()
Indexes:
    "customer_profile_pkey" PRIMARY KEY, btree (id)
    "customer_profile_email_key" UNIQUE, btree (email)

customer=# SELECT reltuples::bigint AS est_rows,
                  pg_size_pretty(pg_relation_size('customer_profile')) AS heap,
                  pg_size_pretty(pg_relation_size('customer_profile_pkey')) AS pkey_idx
           FROM pg_class WHERE relname = 'customer_profile';
  est_rows  |  heap   | pkey_idx
------------+---------+----------
   18500000 | 3912 MB | 612 MB

-- pg_stat_statements, 24 giờ gần nhất: câu tra theo id::text đứng đầu về tổng thời gian
customer=# SELECT calls, round(total_exec_time::numeric,0) AS total_ms,
                  round(mean_exec_time::numeric,1) AS mean_ms, rows
           FROM pg_stat_statements
           WHERE query LIKE '%id::text%'
           ORDER BY total_exec_time DESC LIMIT 1;
  calls  |    total_ms    | mean_ms |  rows
---------+----------------+---------+---------
   96412 | 280404661      | 2908.4  |   96412`,
    },
    {
      name: 'app-log-and-mapper.txt',
      lang: 'text',
      content: `2026-11-19 09:15:38.204 DEBUG [http-nio-8080-exec-31] c.c.m.CustomerMapper.findById - Parameters: 7d4f8c2a-3b1e-4f5a-9c6e-2d5b8a3f0e71(String)
2026-11-19 09:15:41.118 INFO  [http-nio-8080-exec-31] c.c.c.CustomerController - GET /api/v1/customers/7d4f8c2a-3b1e-4f5a-9c6e-2d5b8a3f0e71 -> 200 in 2914 ms (1 row)
2026-11-19 09:17:02.553 INFO  [http-nio-8080-exec-44] c.c.c.CustomerController - GET /api/v1/customers/7D4F8C2A-3B1E-4F5A-9C6E-2D5B8A3F0E71 -> 404 in 2865 ms (0 rows)
-- Khach voi id 7d4f8c2a-... (thuownng) ton tai trong DB; ban viet hoa ben tren van bi 404 du cung mot gia tri.

-- CustomerMapper.xml (MyBatis) hien tai:
<select id="findById" resultType="com.clienthub.customer.CustomerRow">
    SELECT id, full_name, email, status
    FROM customer_profile
    WHERE id::text = #{customerId}
</select>
<!-- them ::text khi doi id Long -> uuid o ban v2: bind String truc tiep bao operator does not exist -->

-- Thu sua tam tren staging: WHERE id = #{customerId}::uuid, roi goi id=khong-phai-uuid
ERROR: invalid input syntax for type uuid (SQLSTATE 22P02) -> HTTP 500
-- Loi nay xay ra vi chuoi sai dinh dang khong doi duoc sang uuid; chua co buoc kiem tra dinh dang truoc khi truy van.`,
    },
  ],
  questions: [
    'Nguyên nhân gốc khiến primary key index không được dùng là gì? Chỉ ra chính xác vế nào của phép so sánh bị biến đổi và dòng nào trong EXPLAIN chứng minh điều đó.',
    'Vì sao cùng một UUID nhưng viết chữ hoa lại trả 404? Vì sao cách sửa nhanh "đổi ::text sang ::uuid ở vế còn lại" có thể tạo ra lỗi 500 mới với đầu vào sai định dạng?',
    'Bạn sửa thế nào (ngắn hạn và dài hạn) để câu truy vấn dùng lại PK index và xử lý đúng cả UUID chữ hoa lẫn chuỗi không phải UUID?',
  ],
  hints: [
    'Đọc kỹ dòng Filter trong plan trước khi sửa: vế trái không còn là cột id thuần mà là biểu thức (id)::text. PK index lưu giá trị uuid gốc, không lưu chuỗi 36 ký tự sau khi ép kiểu.',
    'UUID trong DB là số nhị phân 128 bit; khi xuất ra text, PostgreSQL luôn viết dạng thường chuẩn (lowercase hex). So sánh text phân biệt hoa/thường, nên chuỗi chữ hoa không bao giờ bằng chuỗi đã xuất ra.',
    'Đảo chiều ép kiểu: giữ cột nguyên vẹn và ép tham số sang uuid (id = ?::uuid), đồng thời đổi kiểu tham số trong Java sang UUID để framework tự kiểm tra định dạng và trả 400 (không phải 500) khi đầu vào sai.',
  ],
  answer: `**Tóm tắt:** Câu {{WHERE id::text = ?}} **ép cột khóa chính {{id}} (kiểu {{uuid}}) sang {{text}}** trước khi so sánh, thể hiện trong EXPLAIN là dòng {{Filter: ((id)::text = '...'::text)}}. PK index lưu giá trị uuid nhị phân gốc, không lưu chuỗi text sau ép kiểu, nên planner không tra được index và phải **Seq Scan 18,5 triệu dòng (2,9 giây)**. Sửa: ép kiểu ở **vế tham số** {{id = ?::uuid}} và đổi kiểu Java sang {{UUID}} để đầu vào sai định dạng bị chặn ở tầng API (trả 400) thay vì nổ lỗi 22P02 ở DB; ví dụ plan sau sửa là **Index Scan 0,21 ms**.

### Kiến thức nền: UUID, khóa chính và điều kiện "đọc được bằng index"

**UUID** (Universally Unique Identifier) là một định danh 128 bit, thường được viết ra để con người đọc thành 36 ký tự hệ thập lục phân dạng 8-4-4-4-12, ví dụ 7d4f8c2a-3b1e-4f5a-9c6e-2d5b8a3f0e71. Ví dụ đời thường: UUID giống biển số xe — dãy ký tự nhìn thấy chỉ là cách viết của một giá trị gốc; trong máy, PostgreSQL lưu đúng 16 byte nhị phân của giá trị đó. **Primary key index** (PK index, chỉ mục khóa chính) là cây B-tree lưu sẵn các giá trị 16 byte này theo thứ tự sắp xếp, kèm con trỏ tới dòng dữ liệu, để máy tính nhảy thẳng tới đúng dòng cần tìm thay vì đọc từng dòng — như mục lục sổ điện thoại xếp theo tên gốc, tra một phát là tới trang.

Một điều kiện trong {{WHERE}} muốn dùng được index phải ở dạng **cột nguyên vẹn so với hằng số/tham số** (cột thuần = giá trị). Đây là điểm mấu chốt của khái niệm **sargable** (searchable argument, điều kiện tra cứu được): chỉ khi cột đứng trần, planner mới biết đi vào cây B-tree bằng khóa nào. Bất cứ phép biến đổi nào bọc lên cột trước khi so sánh — hàm như {{lower(cột)}}, phép tính, hay ép kiểu như {{id::text}} — đều làm biểu thức cần tra khác hẳn với thứ cây lưu trữ, nên index vô dụng dù index vẫn nằm đó khỏe mạnh.

**Ép kiểu** là chuyển một giá trị từ kiểu này sang kiểu khác. Có hai loại cần phân biệt: **ép kiểu tường minh** (dev tự viết {{::text}}, {{CAST(... AS ...)}}) và **ép kiểu ngầm** (PostgreSQL tự làm khi hai vế lệch kiểu, như các bài phone so với tham số số). Bài này thuộc loại tường minh: cast nằm ngay trong SQL nên dễ phát hiện hơn, nhưng hậu quả lên index là y hệt — biểu thức trên cột không khớp cây.

### Nguyên nhân gốc

1. Ở bản v2, cột {{id}} được đổi từ Long sang {{uuid}}, nhưng DTO và mapper vẫn giữ tham số là {{String}}. Gọi {{WHERE id = ?}} với tham số chuỗi thì PostgreSQL báo không có toán tử so sánh {{uuid = varchar}} trực tiếp, nên dev "chữa cháy" bằng cách thêm {{::text}} vào **vế cột**: {{id::text = ?}}.
2. Lúc chạy thật, PostgreSQL phải tính biểu thức {{(id)::text}} cho **từng dòng** rồi mới so với chuỗi đầu vào — đây chính là dòng {{Filter}} trong plan. Muốn dùng PK index, planner cần biểu thức {{id = hằng số}} để tra cây theo giá trị uuid gốc; biểu thức {{id::text}} là một thứ khác hẳn, cây không có lối vào.
3. Hệ quả là planner chọn **Seq Scan**: đọc toàn bộ 18,5 triệu dòng, tính cast cho từng dòng, loại bỏ 18.499.999 dòng, giữ lại 1 dòng — 2.913 ms. {{ANALYZE}} không ăn vì đây không phải lỗi thống kê, mà là lỗi cấu trúc biểu thức.
4. **Chữ hoa bị 404** là hậu quả thứ hai của cùng một cast: khi PostgreSQL xuất một uuid ra text, nó luôn dùng chữ thường chuẩn. So sánh text ({{=}} trên chuỗi) phân biệt hoa/thường, nên chuỗi chữ hoa gửi lên không bao giờ bằng chuỗi chữ thường mà hàm xuất ra, dù đó là cùng một UUID. Nói cách khác, cast sang text không chỉ phá index mà còn âm thầm thay đổi ngữ nghĩa so sánh.
5. Nếu sửa vội bằng cách đảo cast sang vế tham số — {{id = ?::uuid}} — mà không kiểm tra định dạng, đầu vào như "khong-phai-uuid" sẽ nổ {{ERROR: invalid input syntax for type uuid}} (SQLSTATE **22P02**) và biến thành HTTP 500. Đây là đúng lỗi đã thấy khi thử trên staging (artifact 3). Ép kiểu tham số chỉ an toàn khi đã đảm bảo chuỗi nào gửi xuống cũng là UUID hợp lệ.

### Dẫn chứng

- Artifact 1, plan trước sửa: {{Seq Scan on customer_profile}}, dòng {{Filter: ((id)::text = '7d4f8c2a-...'::text)}} cho thấy cột bị bọc ép kiểu; {{Rows Removed by Filter: 18499999}} và {{Execution Time: 2913.107 ms}} khớp triệu chứng p95 2,9 giây. Plan sau sửa trên staging: {{Index Scan using customer_profile_pkey}} với {{Index Cond: (id = '...'::uuid)}}, {{Execution Time: 0.214 ms}} — cùng một câu, khác mỗi vị trí đặt cast.
- Artifact 2: schema xác nhận {{id}} kiểu {{uuid}} và tồn tại {{customer_profile_pkey" PRIMARY KEY, btree (id)}} với 18.500.000 dòng, heap 3912 MB (khớp tổng số buffer của Seq Scan). {{pg_stat_statements}}: câu chứa {{id::text}} được gọi 96.412 lần/ngày với mean 2908,4 ms, tổng 280.404.661 ms — đủ giải thích CPU RDS 88%.
- Artifact 3: log bind tham số dạng {{(String)}} và đoạn mapper có dòng WHERE id::text = #{customerId} kèm chú thích của dev khi chuyển đổi Long sang uuid. Dòng log thứ ba cho thấy UUID chữ hoa trả 404 sau 2865 ms (0 rows), trong khi bản chữ thường cùng giá trị trả 200 — đúng như dự đoán của cơ chế cast sang text.

### Cách sửa

**Ngắn hạn (sửa ngay, không đổi schema):**

- Đảo chiều ép kiểu — giữ cột nguyên vẹn, chỉ ép **vế tham số** sang uuid. Trong SQL thuần:
  ~~~sql
  SELECT id, full_name, email, status
  FROM customer_profile
  WHERE id = CAST(? AS uuid);   -- cast nằm ở tham số: chỉ đổi 1 giá trị, không đổi cột
  ~~~
- Vì cast tham số sẽ ném lỗi 22P02 với chuỗi sai định dạng, phải chặn đầu vào ở tầng API trước khi xuống DB. Cách sạch nhất là đổi kiểu tham số trong Java sang {{UUID}}:
  ~~~java
  @GetMapping("/customers/{id}")
  public CustomerResponse find(@PathVariable UUID id) {
      // Spring tự chuyển chuỗi thành UUID; chuỗi sai định dạng
      // bị chặn ngay tại đây (400) chứ không xuống tới PostgreSQL (500).
      return customerService.findById(id);
  }
  ~~~
  Khi đó mapper nhận tham số đã là UUID và câu SQL không còn cần cast nào: WHERE id = #{customerId} với kiểu bind là uuid. Mã nguồn lỗi định dạng ({{MethodArgumentTypeMismatchException}}) cần được handler toàn cục ánh xạ thành HTTP 400, kèm thông điệp rõ ràng, nếu chưa có sẵn.

**Dài hạn (phòng bệnh tận gốc):**

- Chuẩn hóa quy tắc: **kiểu Java của mọi tham số phải khớp kiểu cột** (cột uuid thì tham số UUID, cột date thì LocalDate, cột varchar thì String). Đây là nguyên nhân gốc ở tầng quy trình: DTO mang theo kiểu String từ thời id còn là Long, và không ai rà lại khi đổi kiểu cột.
- Thêm vòng kiểm tra tự động: một test tích hợp chạy {{EXPLAIN (ANALYZE, BUFFERS)}} cho các endpoint tra cứu lõi trên dữ liệu cỡ production thu nhỏ, và fail build nếu plan xuất hiện Seq Scan trên bảng lớn hoặc Filter bọc quanh cột có index.
- Rà soát toàn bộ mapper bằng tìm kiếm văn bản các mẫu cast trên cột đã index: {{::text}} trên cột uuid, {{lower(cột)}}, {{CAST(cột AS ...)}} trong mệnh đề {{WHERE}}. Mỗi chỗ phải hoặc bỏ cast, hoặc có index biểu thức tương ứng được chủ đích thiết kế (kèm ghi chú đánh đổi).
- Không tạo thêm index trên biểu thức {{(id::text)}} như một cách "vá": nó tốn thêm một cây gần như trùng PK, vẫn giữ nguyên lỗi chữ hoa, và bắt mọi câu truy vấn sau này phải nhớ viết cast giống hệt mới dùng được. Sửa đúng vế cast rẻ hơn nhiều.

### Lỗi hay gặp

- Chỉ nhìn thấy "index tồn tại" rồi kết luận planner chọn sai, hoặc chạy {{ANALYZE}} / tạo thêm index trên {{id}} khi index đó đã có sẵn: lỗi nằm ở biểu thức {{WHERE}}, không nằm ở thống kê hay ở cây index.
- Đặt cast ở vế cột vì thấy SQL "chạy đúng kết quả" trên bảng nhỏ: cast sang text cho kết quả đúng với đầu vào chữ thường nên bug bị che suốt giai đoạn bảng còn 200.000 dòng; chỉ khi bảng phình mới lộ chi phí.
- Đảo cast sang tham số nhưng quên kiểm tra định dạng đầu vào: đổi được lỗi chậm (404/2,9 giây) thành lỗi 500 với mọi chuỗi không phải UUID gửi lên.
- Quên trường hợp chữ hoa: so sánh uuid gốc không phân biệt cách viết hoa/thường của đầu vào, nhưng so sánh text thì có — sửa sang uuid ở vế tham số xử lý luôn cả hai.

### Trả lời mẫu khi phỏng vấn

"Câu truy vấn viết id::text = ? nên PostgreSQL phải tính biểu thức id::text cho từng dòng trước khi so sánh; dòng Filter trong EXPLAIN ghi rõ ((id)::text = ...) trong khi PK index lưu giá trị uuid nhị phân gốc, nên planner không tra được cây và chọn Seq Scan 18,5 triệu dòng, 2,9 giây. Đây là cast tường minh đặt sai vế: bản chất giống hệt các bài ép kiểu ngầm phá index, chỉ khác là cast nằm ngay trong SQL. Tôi sửa bằng cách giữ cột nguyên vẹn và ép kiểu ở vế tham số, id = ?::uuid, đồng thời đổi kiểu tham số trong Java sang UUID để Spring kiểm tra định dạng ngay ở API và trả 400 thay vì để DB ném lỗi 22P02 thành HTTP 500. Cũng cần nói thêm: cast sang text còn làm UUID chữ hoa trả 404 vì text(uuid) luôn xuất dạng thường và so sánh chuỗi phân biệt hoa thường. Sửa xong plan thành Index Scan 0,21 ms. Dài hạn tôi chuẩn hóa kiểu Java khớp kiểu cột và thêm test EXPLAIN tự động cho các truy vấn lõi."

### Phòng ngừa

- Quy tắc review bắt buộc: trong {{WHERE}}, cấm ép kiểu/hàm lên cột đã có index; khi bắt buộc phải cast thì cast ở vế tham số. Tìm kiếm tĩnh trên mapper/repository trong CI với các mẫu {{::text}}, {{CAST( cột }} ngay từ đầu.
- Test khói bằng EXPLAIN cho endpoint lõi trên tập dữ liệu lớn; cảnh báo khi {{pg_stat_statements}} ghi nhận câu Seq Scan trên bảng trên 1 triệu dòng.
- Kiểm thử biên cho mọi tham số định danh: UUID chữ hoa, chuỗi thiếu đoạn, chuỗi hoàn toàn không phải UUID — kỳ vọng lần lượt là tìm thấy, 400, 400, không bao giờ 500 vì lỗi cú pháp đầu vào.
- Khi đổi kiểu cột (Long sang UUID là ví dụ điển hình), rà soát toàn bộ DTO, mapper và client phải đổi kiểu tham số tương ứng trong cùng một đợt phát hành.

> Senior tip: **"Cast ở vế nào" quan trọng hơn "có cast hay không".** Ép kiểu một tham số là đổi một giá trị; ép kiểu một cột là đổi điều kiện tra cứu của toàn bộ bảng. Khi EXPLAIN cho Seq Scan dù index vẫn đó, việc đầu tiên tôi làm là đọc kỹ dòng Filter/Index Cond: chỉ cần thấy {{(cột)::kiểu}} hay {{hàm(cột)}} ở vế trái là đã tìm thấy nghi phạm. Và với UUID nói riêng, mọi cast sang text đều phải bị chất vấn hai lần: nó phá PK index, và nó âm thầm làm sai lệch so sánh với đầu vào chữ hoa.`,
  rubric: [
    'Chỉ đúng nguyên nhân gốc: cast ::text đặt lên cột id khiến biểu thức (id)::text không khớp PK index trên uuid gốc, dẫn tới Seq Scan; dẫn chứng bằng dòng Filter ((id)::text = ...) và Rows Removed 18499999',
    'Giải thích đúng vì sao UUID chữ hoa trả 404: text(uuid) luôn xuất dạng thường chuẩn trong khi phép so sánh chuỗi phân biệt hoa/thường',
    'Đề xuất sửa đúng: ép kiểu ở vế tham số (id = ?::uuid) và đổi kiểu tham số Java sang UUID để đầu vào sai định dạng bị chặn ở API với HTTP 400, tránh lỗi 22P02 thành HTTP 500; nêu phản biện tạo thêm index trên (id::text)',
    'Có số liệu đối chứng: trước sửa Seq Scan 2913 ms / 96412 lần gọi mean 2908,4 ms, sau sửa Index Scan trên customer_profile_pkey 0,214 ms',
    'Có phòng ngừa: quy tắc cấm cast lên cột đã index, test EXPLAIN tự động, kiểm thử biên UUID chữ hoa và chuỗi sai định dạng',
  ],
  tags: ['postgresql', 'uuid', 'primary-key', 'index', 'explicit-cast', 'seq-scan', 'sargable', 'mybatis'],
},

{
  id: 'lab-sql-101',
  category: 'sql',
  title: 'Deadlock chu trình 3 transaction đối soát kho bạc 303→101→202→303: khóa theo thứ tự id thay vì chiều chuyển tiền',
  level: 'senior',
  scenario: `**Bối cảnh.** Hệ thống ví điện tử **PaySettle** (Spring Boot 3.3, PostgreSQL **15.6** trên RDS, HikariCP) có ba tài khoản kho bạc (treasury account) trong cùng một bảng {{treasury_account}} ({{id}} bigint khóa chính, {{balance}} numeric): **101** là tài khoản vận hành, **202** là quỹ chi hộ, **303** là tài khoản thu phí chờ xử lý cuối ngày. Định kỳ lúc 23:47, ba job đối soát chạy **gần như đồng thời** và mỗi job chuyển tiền giữa hai tài khoản bằng cùng một hàm dùng chung {{transfer(từ, tới, số tiền)}}: hàm này khóa tài khoản nguồn bằng {{SELECT ... FOR UPDATE}}, trừ tiền, rồi khóa tài khoản đích và cộng tiền. Ba lệnh tối đó là: job thu phí chuyển **303 → 101** (1,2 tỷ đồng), job cấp vốn quỹ chi chuyển **101 → 202** (850 triệu đồng), và job hoàn vòng thu phí chuyển **202 → 303** (640 triệu đồng) — tạo thành một vòng chiều chuyển tiền khép kín 303 → 101 → 202 → 303.

**Triệu chứng (18/11/2026, 23:47).** Khoảng 3–4 lần mỗi tuần, đúng vào lúc cả ba job trùng nhịp, **một** lệnh chuyển tiền bị PostgreSQL hủy giữa chừng và hiện HTTP 500 với lỗi {{deadlock detected}}. Số dư không bị sai (transaction bị hủy được rollback toàn bộ), nhưng lệnh đối soát phải chạy lại thủ công sáng hôm sau và báo cáo đối soát trễ hạn. CPU RDS chỉ 9%, HikariCP không cạn connection (waiting = 0) — không phải quá tải hay thiếu kết nối.

Đội trực đã thử vài cách không ăn: tăng kích thước pool Hikari, và một bạn đề xuất tăng {{deadlock_timeout}} lên 5 giây cho "đủ thời gian tự gỡ". Cả hai đều không ngăn được sự cố.

**Việc bạn có.** Ba artifact: log deadlock của PostgreSQL, ảnh chụp {{pg_locks}} kèm {{pg_blocking_pids}} ngay trước khi detector chạy, và log ứng dụng kèm đoạn code hàm chuyển tiền. Hãy dựng đồ thị chờ (wait-for graph), chỉ ra vì sao ba transaction này tạo thành chu kỳ khép kín, và đề xuất cách sửa để không còn chu kỳ nào ở bất kỳ thứ tự chuyển tiền nào.`,
  artifacts: [
    {
      name: 'postgresql-deadlock.log',
      lang: 'text',
      content: `2026-11-18 23:47:13.118 +07 [33102] ERROR: deadlock detected
2026-11-18 23:47:13.118 +07 [33102] DETAIL: Process 33102 waits for ShareLock on transaction 8841203; blocked by process 33103.
2026-11-18 23:47:13.118 +07 [33102] DETAIL: Process 33103 waits for ShareLock on transaction 8841201; blocked by process 33101.
2026-11-18 23:47:13.118 +07 [33102] DETAIL: Process 33101 waits for ShareLock on transaction 8841202; blocked by process 33102.
2026-11-18 23:47:13.118 +07 [33102] HINT: See server log for wait events.
2026-11-18 23:47:13.118 +07 [33102] CONTEXT: while locking tuple (0,7) in relation "treasury_account"
2026-11-18 23:47:13.118 +07 [33102] STATEMENT: SELECT id, balance FROM treasury_account WHERE id = 202 FOR UPDATE
-- deadlock_timeout = 1s. Anh xa pid <-> transaction <-> tai khoan dang giu khoa hang FOR UPDATE tren treasury_account:
--   pid 33101, xid 8841201 (job thu phi, 303 -> 101): da khoa 303, dang cho 101.
--   pid 33102, xid 8841202 (job cap von, 101 -> 202): da khoa 101, dang cho 202.
--   pid 33103, xid 8841203 (job hoan vong, 202 -> 303): da khoa 202, dang cho 303.
-- Chu ky cho: 33101 giu 303 cho 101 (33102 giu) -> 33102 giu 101 cho 202 (33103 giu) -> 33103 giu 202 cho 303 (33101 giu).`,
    },
    {
      name: 'pg-locks-snapshot.txt',
      lang: 'text',
      content: `-- 2026-11-18 23:47:12.900 +07, chup 218 ms truoc khi detector bao deadlock luc 23:47:13.118
paysettle=# SELECT a.pid, a.xid, a.wait_event, pg_blocking_pids(a.pid) AS blocked_by, left(a.query, 62) AS query
FROM pg_catalog.pg_stat_activity a WHERE a.pid IN (33101, 33102, 33103) ORDER BY a.pid;
  pid  |     xid     |    wait_event    | blocked_by | query
-------+-------------+------------------+------------+---------------------------------------------------------------
 33101 | 8841201     | transactionid    | {33102}    | SELECT id, balance FROM treasury_account WHERE id = 101 FOR UPDATE
 33102 | 8841202     | transactionid    | {33103}    | SELECT id, balance FROM treasury_account WHERE id = 202 FOR UPDATE
 33103 | 8841203     | transactionid    | {33101}    | SELECT id, balance FROM treasury_account WHERE id = 303 FOR UPDATE
(3 rows)
-- Moi pid deu da giu khoa hang FOR UPDATE tren tai khoan nguon cua minh (33101 giu 303, 33102 giu 101, 33103 giu 202;
-- khoa hang ghi trong tuple nen khong hien nhu khoa bang trong pg_locks) va dang cho khoa hang tai khoan dich:
--   33101 cho 101 do 33102 giu; 33102 cho 202 do 33103 giu; 33103 cho 303 do 33101 giu.
-- Khong pid nao giu connection qua gioi han, khong co query dai dang chay: day la chu ky cho, khong phai nghin co do tai.`,
    },
    {
      name: 'app-settlement.log',
      lang: 'text',
      content: `2026-11-18 23:47:12.100 INFO  [treasury-1] c.p.t.TreasuryTransferService - transfer TRF-1118-A from=303 to=101 amount=1200000000 lock(303) ok
2026-11-18 23:47:12.104 INFO  [treasury-2] c.p.t.TreasuryTransferService - transfer TRF-1118-B from=101 to=202 amount=850000000 lock(101) ok
2026-11-18 23:47:12.106 INFO  [treasury-3] c.p.t.TreasuryTransferService - transfer TRF-1118-C from=202 to=303 amount=640000000 lock(202) ok
2026-11-18 23:47:13.118 WARN  [treasury-2] c.p.t.TreasuryTransferService - transfer TRF-1118-B FAILED after 1014 ms: CannotAcquireLockException deadlock detected SQLState=40P01 (no retry configured)
2026-11-18 23:47:13.205 INFO  [treasury-1] c.p.t.TreasuryTransferService - transfer TRF-1118-A COMMIT ok (1,200,000,000 VND moved 303 -> 101)
2026-11-18 23:47:13.260 INFO  [treasury-3] c.p.t.TreasuryTransferService - transfer TRF-1118-C COMMIT ok (640,000,000 VND moved 202 -> 303)
-- Ham dung chung hien tai (TreasuryTransferService.transfer): khoa theo CHIEU chuyen tien, nguon truoc dich sau
--   lockAccount(fromId);              // SELECT ... FOR UPDATE tai khoan nguon
--   updateBalance(fromId, -amount);
--   lockAccount(toId);                // SELECT ... FOR UPDATE tai khoan dich
--   updateBalance(toId, +amount); insertLedger(...)
-- lockAccount(id) chi khoa dung 1 tai khoan duoc truyen vao, khong sap xep thu tu nao ca.`,
    },
  ],
  questions: [
    'Dựng wait-for graph từ artifact 1 và 2: mỗi process (pid, xid) đang giữ khóa FOR UPDATE trên tài khoản nào và đang chờ khóa của tài khoản nào do ai giữ? Chu kỳ khép kín gồm những cạnh nào?',
    'Vì sao sửa thứ tự khóa riêng cho một cặp tài khoản (ví dụ chỉ ép 101 luôn trước 202) vẫn không đủ để loại bỏ deadlock này? Và vì sao tăng deadlock_timeout hay tăng pool Hikari không giải quyết được?',
    'Sửa thế nào để không còn chu kỳ ở bất kỳ cặp/ba tài khoản nào, và xử lý ra sao với transaction bị PostgreSQL hủy (victim) để lệnh đối soát không bị mất?',
  ],
  hints: [
    'Đọc ba dòng DETAIL trong log deadlock như ba cạnh của một đồ thị: 33102 chờ 33103, 33103 chờ 33101, 33101 chờ 33102 — một chu kỳ dài 3 đỉnh, không phải xung đột từng cặp.',
    'Hàm transfer khóa theo chiều chuyển tiền (nguồn trước, đích sau), mà chiều chuyển tiền của ba job lại tạo thành vòng 303→101→202→303, nên thứ tự khóa giữa các job không bao giờ thống nhất với nhau.',
    'Thuật toán sửa là gán cho mọi tài khoản một thứ tự toàn cục cố định (id tăng dần) và luôn khóa cả hai tài khoản theo thứ tự đó trước mọi thao tác, bất kể tiền chảy chiều nào; transaction đến sau sẽ chờ ngay ở khóa đầu tiên trong khi chưa giữ khóa nào.',
  ],
  answer: `**Tóm tắt:** Ba job đối soát cùng dùng hàm chuyển tiền khóa **theo chiều chuyển tiền** (khóa tài khoản nguồn rồi mới khóa tài khoản đích), trong khi ba chiều chuyển tiền đó tạo thành vòng khép kín 303 → 101 → 202 → 303. Kết quả là một **chu trình chờ dài 3 đỉnh**: 33101 giữ 303 chờ 101, 33102 giữ 101 chờ 202, 33103 giữ 202 chờ 303; không ai nhả khóa nên PostgreSQL phát hiện deadlock sau {{deadlock_timeout}} (1 giây) và hủy một transaction (SQLSTATE **40P01**). Sửa: khóa cả hai tài khoản theo **thứ tự id tăng dần cố định** bất kể chiều chuyển tiền, trong một helper dùng chung, kèm retry toàn transaction cho victim.

### Kiến thức nền: deadlock, wait-for graph và khóa hàng

**Deadlock** (khóa chết) xảy ra khi một nhóm transaction mỗi bên đang giữ một tài nguyên (ở đây là khóa hàng) và chờ tài nguyên do bên kia giữ, tạo thành **chu kỳ** trong đồ thị chờ (wait-for graph): đỉnh là transaction, cạnh A → B nghĩa là A đang chờ khóa do B giữ. PostgreSQL chạy **deadlock detector** mỗi khi một backend chờ khóa quá {{deadlock_timeout}} (mặc định 1 giây); nếu phát hiện chu kỳ, nó chọn một transaction làm **victim** (nạn nhân), rollback toàn bộ transaction đó và trả lỗi SQLSTATE **40P01**, để các transaction còn lại được tiếp tục. Cần nhấn mạnh: deadlock không phải lỗi của PostgreSQL mà là cơ chế bảo vệ dữ liệu — nó buộc một bên hủy bỏ để phá chu kỳ thay vì treo hệ thống mãi mãi.

Hai khái niệm thường bị nhầm ở đây: **khóa bảng** (RowExclusiveLock...) quản lý việc đọc/ghi cả bảng và gần như không bao giờ tạo deadlock giữa các câu UPDATE thông thường; còn **khóa hàng** (row lock) do {{SELECT ... FOR UPDATE}} hoặc chính câu UPDATE lấy, ghi trực tiếp trong tuple dữ liệu nên không hiện thành hàng trong {{pg_locks}} — thay vào đó, backend chờ khóa hàng sẽ chờ transaction đang giữ khóa kết thúc, vì vậy log deadlock ghi dạng "waits for ShareLock on transaction ...". Khi đọc artifact, khóa hàng chính là thứ cần truy vết qua pid và xid.

Ví dụ đời thường của chu trình 3 đỉnh: ba nhân viên cuối ngày, mỗi người giữ chìa khóa một kho và cần mở kho tiếp theo trong vòng khép kín để chuyển hồ sơ (người giữ kho 303 cần vào kho 101, người giữ 101 cần vào 202, người giữ 202 cần vào 303). Ai cũng giữ chìa của mình và chờ chìa của người kia — không có phép màu hay chờ lâu hơn mà tự thông được; phải có một người hủy bỏ (được hẹn thử lại sau) và, quan trọng hơn, phải đổi quy tắc làm việc ngay từ đầu.

### Nguyên nhân gốc, từng bước

1. Hàm dùng chung {{transfer}} khóa **theo chiều chuyển tiền**: khóa tài khoản nguồn bằng {{SELECT ... FOR UPDATE}}, trừ tiền, rồi mới khóa tài khoản đích. Thứ tự khóa do đó phụ thuộc vào cặp (nguồn, đích) của từng lệnh, không theo một quy tắc toàn cục nào.
2. Ba job cuối ngày chạy chồng nhịp nhau. Lúc 23:47:12.100–12.106, cả ba đều khóa thành công tài khoản nguồn của mình: job A (33101, xid 8841201) giữ 303; job B (33102, xid 8841202) giữ 101; job C (33103, xid 8841203) giữ 202.
3. Ngay sau đó mỗi job đi khóa tài khoản đích và **đều phải chờ**: A chờ 101 (B đang giữ), B chờ 202 (C đang giữ), C chờ 303 (A sedang giữ). Đồ thị chờ khép thành chu kỳ 33101 → 33102 → 33103 → 33101; không transaction nào có thể tiến lên hay tự nhả khóa của mình trước.
4. Sau khoảng 1 giây chờ khóa ({{deadlock_timeout}} = 1s), backend 33102 chạy detector, tìm thấy chu kỳ và bị chọn làm victim: PostgreSQL rollback toàn bộ lệnh B (101 → 202, 850 triệu đồng) với SQLSTATE 40P01. Nhả khóa 101 của B khiến A lấy được 101 và commit lúc 23:47:13.205; A nhả 303 thì C lấy được 303 và commit lúc 23:47:13.260. Số dư không sai lệch vì mọi lệnh đều nguyên tử trong một transaction — nhưng lệnh B bị đánh dấu FAILED và không có retry, nên công việc đối soát bị mất.

Điểm mấu chốt khiến ca này khó chẩn đoán hơn deadlock hai transaction quen thuộc: không có cặp tài khoản nào xung đột trực tiếp với nhau. A và B không chờ nhau theo kiểu đối đầu từng đôi; vòng chờ chỉ xuất hiện khi **cả ba** cùng chạy trong cùng cửa sổ vài chục mili giây. Đó cũng là lý do sự cố chỉ xảy ra 3–4 lần mỗi tuần, đúng lúc ba job trùng nhịp.

### Dẫn chứng

- Artifact 1 (log PostgreSQL): ba dòng DETAIL của cùng một sự kiện deadlock lúc 23:47:13.118 tạo thành vòng khép kín — Process 33102 waits for ShareLock on transaction 8841203; blocked by 33103 → Process 33103 waits ... 8841201; blocked by 33101 → Process 33101 waits ... 8841202; blocked by 33102. STATEMENT của victim là {{SELECT ... WHERE id = 202 FOR UPDATE}}, khớp việc B đang khóa tài khoản đích 202. Dòng chú thích ánh xạ pid/xid/tài khoản đang giữ khóa khớp hoàn toàn với đồ thị này.
- Artifact 2 ({{pg_locks}} chụp lúc 23:47:12.900, 218 ms trước khi detector báo): cả ba pid đều ở trạng thái {{wait_event = transactionid}} với {{blocked_by}} lần lượt là {33102}, {33103}, {33101} — cùng một vòng chờ, trước cả khi lỗi nổ ra. Câu query chờ của từng pid cho biết đích mà nó đang xin khóa: 33101 chờ khóa 101, 33102 chờ 202, 33103 chờ 303.
- Artifact 3 (log ứng dụng): ba lệnh đều khóa nguồn thành công trong cửa sổ 12.100–12.106; lệnh B FAILED với {{CannotAcquireLockException ... SQLState=40P01}} và ghi rõ "no retry configured"; hai lệnh còn lại COMMIT lần lượt lúc 13.205 và 13.260 ngay sau khi victim nhả khóa — đúng trình tự dây chuyền của một chu kỳ 3 đỉnh bị phá tại một điểm. Đoạn code ở cuối artifact cho thấy nguồn gốc: {{lockAccount(fromId)}} trước, {{lockAccount(toId)}} sau, không hề sắp xếp theo id.

### Cách sửa

**Sửa gốc: khóa theo thứ tự id tăng dần, bất kể chiều chuyển tiền.** Quy tắc vàng cho mọi transaction chạm nhiều tài khoản: luôn khóa cả hai tài khoản theo thứ tự {{id}} tăng dần (nhỏ trước, lớn sau), áp dụng trong **một helper dùng chung** — cấm các job tự khóa theo chiều nghiệp vụ:

~~~java
// Khóa cả hai tài khoản theo id tăng dần TRƯỚC mọi thao tác.
// Chiều chuyển tiền chỉ quyết định trừ/cộng ở bước UPDATE, không quyết định thứ tự khóa.
void lockBothInOrder(long fromId, long toId) {
    long first = Math.min(fromId, toId);
    long second = Math.max(fromId, toId);
    lockAccount(first);   // SELECT ... FOR UPDATE tren tai khoan id nho hon
    lockAccount(second);  // transaction den sau se dung cho ngay o day
}

void transfer(long fromId, long toId, BigDecimal amount) {
    lockBothInOrder(fromId, toId);          // ca hai job deu khoa 101 truoc 303...
    updateBalance(fromId, amount.negate()); // ...roi moi tru/cong theo chieu that
    updateBalance(toId, amount);
    insertLedger(...);
}
~~~

Vì sao cách này phá mọi chu kỳ: với bất kỳ cặp tài khoản nào, mọi transaction đều xin khóa theo đúng một thứ tự toàn cục (id tăng dần). Transaction B khi khóa 101 → 202 sẽ khóa 101 trước; transaction A khi khóa 303 → 101 cũng khóa 101 trước rồi mới tới 303. Nếu có tranh chấp, bên đến sau sẽ **chờ ngay ở khóa đầu tiên trong khi chưa giữ khóa nào**, nên không thể hình thành vòng chờ — đồ thị chờ luôn không có chu kỳ vì cạnh chờ chỉ có thể đi từ khóa nhỏ tới khóa lớn. Cách làm tương đương ở tầng SQL là một câu khóa gộp có sắp xếp: {{SELECT id, balance FROM treasury_account WHERE id IN (?, ?) ORDER BY id FOR UPDATE}} rồi mới UPDATE — điểm cốt lõi là cả hai hàng được khóa theo thứ tự id, không phải theo biến nào truyền vào trước.

**Xử lý victim và tính an toàn của retry:** deadlock không thể loại trừ tuyệt đối trong hệ phân tán (luôn có thể còn đường khóa khác ngoài dự kiến), nên khi PostgreSQL hủy một transaction với 40P01, ứng dụng phải **retry toàn bộ transaction** (bắt đầu lại từ bước khóa), với số lần giới hạn (3–5 lần) và backoff có jitter. Không được retry riêng câu lệnh lẻ: sau khi bị abort, transaction đã ở trạng thái hủy và mọi câu lệnh tiếp theo đều bị bỏ qua cho tới khi rollback. Vì retry có thể chạy lại một lệnh đã từng thành công ở phía gửi yêu cầu, mỗi lệnh chuyển tiền cần mang một mã định danh bất biến trong sổ ledger để phía nhận biết bản ghi đã tồn tại và không cộng tiền hai lần.

**Các "cách sửa" không ăn và vì sao:**

- Chỉ ép thứ tự cho một cặp, ví dụ "luôn khóa 101 trước 202": vòng 303 → 101 → 202 → 303 vẫn còn nguyên vì hai cặp (303, 101) và (202, 303) vẫn khóa ngược chiều nhau. Cần một **thứ tự toàn cục trên toàn bộ tập tài khoản**, không phải vá từng cặp.
- Tăng {{deadlock_timeout}} lên 5 giây: chu kỳ chờ là trạng thái bế tắc vĩnh viễn, chờ lâu hơn chỉ làm lệnh FAILED muộn hơn 5 giây thay vì 1 giây; detector chậm hơn không làm cạnh chờ biến mất.
- Tăng pool HikariCP: pool không cạn (waiting = 0) — đây là tranh chấp khóa hàng theo chu kỳ, không phải thiếu connection; thêm connection chỉ tạo thêm transaction có thể tham gia chu kỳ.
- Chạy ba job tuần tự hóa bằng một khóa toàn cục của ứng dụng: loại được deadlock nhưng đánh đổi thông lượng và tạo điểm nghẽn mới; thứ tự khóa theo id xử lý đúng gốc rễ mà không cần tuần tự hóa.

### Lỗi hay gặp

- Tìm kiếm xung đột theo từng cặp A ↔ B rồi kết luận "không thấy cặp nào xung đột" và bỏ qua: chu kỳ dài 3 đỉnh chỉ lộ ra khi dựng toàn bộ đồ thị chờ từ cả ba dòng DETAIL.
- Sửa thứ tự khóa trong một job mà quên hai job còn lại dùng chung hàm: chỉ cần một đường còn khóa theo chiều chuyển tiền là chu kỳ sống lại trong cửa sổ trùng nhịp tiếp theo.
- Khóa nguồn, kiểm tra số dư, rồi mới khóa đích ở tít đoạn sau (transaction dài, xen kẽ đọc ghi): cửa sổ tạo chu kỳ càng rộng; phải khóa đủ cả hai tài khoản ngay đầu transaction rồi mới xử lý.
- Bắt lỗi 40P01 bằng cách gắn cờ FAILED rồi báo cáo thủ công chạy lại hôm sau, thay vì retry toàn transaction ngay trong cửa sổ đối soát — đó là cách lệnh B bị mất ở sự cố này.

### Trả lời mẫu khi phỏng vấn

"Ba lệnh đối soát chuyển tiền vòng khép kín 303 sang 101, 101 sang 202, 202 sang 303, và chúng dùng chung một hàm khóa tài khoản nguồn trước rồi khóa tài khoản đích. Khi cả ba cùng chạy, mỗi lệnh giữ khóa FOR UPDATE trên tài khoản nguồn của mình rồi chờ tài khoản đích do lệnh kia giữ: 33101 giữ 303 chờ 101, 33102 giữ 101 chờ 202, 33103 giữ 202 chờ 303. Đó là chu kỳ chờ dài ba đỉnh, không phải xung đột từng cặp; PostgreSQL phát hiện sau deadlock_timeout 1 giây và hủy một transaction với 40P01, hai lệnh còn lại chạy tiếp ngay sau khi victim nhả khóa — log commit ở 13.205 và 13.260 khớp đúng chuỗi đó. Tôi sửa bằng cách khóa cả hai tài khoản theo thứ tự id tăng dần trong một helper dùng chung, bất kể chiều chuyển tiền, để transaction đến sau luôn chờ ở khóa đầu tiên khi chưa giữ khóa nào nên không thể tạo chu kỳ. Tăng deadlock_timeout hay thêm connection vô ích vì đây là bế tắc cấu trúc chứ không phải thiếu tài nguyên. Đồng thời tôi thêm retry toàn transaction với backoff cho trường hợp victim còn sót lại, kèm mã định danh lệnh bất biến trong ledger."

### Phòng ngừa

- Đưa helper khóa theo thứ tự id vào một module dùng chung cho mọi luồng chạm treasury_account, và cấm khóa trực tiếp từng tài khoản ở tầng service; review code mới bắt buộc kiểm tra "transaction này khóa những tài khoản nào, theo thứ tự gì".
- Viết test đồng bộ ép đúng cửa sổ nguy hiểm: ba luồng dùng {{CyclicBarrier}} để cùng khóa nguồn rồi cùng xin khóa đích trong vòng 303 → 101 → 202 → 303, khẳng định sau khi sửa không còn deadlock (chờ ở khóa đầu) và mọi lệnh đều hoàn tất.
- Bật {{log_lock_waits}} và cảnh báo khi chỉ số deadlock trong {{pg_stat_database}} tăng theo giờ; dashboard theo dõi tỉ lệ retry 40P01 và thời gian chờ khóa dài nhất.
- Giữ transaction khóa tiền thật ngắn: không gọi dịch vụ ngoài, không chờ thao tác lâu nào trong lúc đang giữ khóa hàng; khóa đủ cả hai tài khoản ngay đầu transaction.

> Senior tip: **Đừng tìm deadlock theo từng cặp — hãy dựng toàn bộ đồ thị chờ.** Chu kỳ có thể dài 2, 3 hay nhiều đỉnh tùy số tài khoản và số job chạm tới chúng, và việc vá từng cặp chỉ dời sự cố sang cửa sổ trùng nhịp khác. Thứ tự khóa toàn cục theo id là một hợp đồng của cả hệ thống: một job duy nhất còn khóa theo chiều nghiệp vụ là đủ để chu kỳ sống lại. Và nhớ phân biệt đúng bản chất: deadlock detector hủy một transaction là cơ chế bảo vệ dữ liệu hoạt động đúng; nhiệm vụ của ứng dụng là không tạo chu kỳ, và khi victim vẫn xuất hiện thì tự hồi phục bằng retry toàn transaction thay vì đánh dấu FAILED chờ con người.`,
  rubric: [
    'Dựng đúng wait-for cycle 3 đỉnh: 33101 (xid 8841201) giữ 303 chờ 101 do 33102 giữ; 33102 (xid 8841202) giữ 101 chờ 202 do 33103 giữ; 33103 (xid 8841203) giữ 202 chờ 303 do 33101 giữ; victim 33102 bị hủy với SQLSTATE 40P01',
    'Chỉ đúng nguyên nhân gốc: hàm transfer khóa theo chiều chuyển tiền (nguồn trước đích sau) trong khi ba chiều tạo vòng khép kín 303→101→202→303; giải thích được vì sao vá một cặp không đủ và vì sao tăng deadlock_timeout hay pool Hikari không hiệu quả',
    'Đề xuất sửa đúng: khóa cả hai tài khoản theo thứ tự id tăng dần trong helper dùng chung trước mọi thao tác (bất kể chiều chuyển tiền), kèm retry toàn transaction với backoff và mã định danh lệnh chống cộng tiền trùng',
    'Dẫn chứng đúng số liệu: ba dòng DETAIL trong log deadlock, pg_blocking_pids dạng {33102}/{33103}/{33101}, timeline khóa nguồn 12.100–12.106 và commit dây chuyền 13.205/13.260',
    'Có phòng ngừa: helper khóa tập trung, test đồng bộ ba luồng ép cửa sổ trùng nhịp, log_lock_waits và cảnh báo pg_stat_database.deadlocks, transaction khóa tiền ngắn',
  ],
  tags: ['postgresql', 'deadlock', 'lock-ordering', 'wait-for-graph', 'for-update', 'treasury', 'retry'],
},

{
  id: 'lab-sql-102',
  category: 'sql',
  title: 'Số điện thoại dạng +84 và có khoảng trắng làm nổ cast ngầm: Seq Scan rồi ERROR 22P02',
  level: 'senior',
  scenario: `**Bối cảnh.** Công ty logistics **ShipFast** chạy ứng dụng tài xế (Spring Boot 3.3, Java 17, PostgreSQL **15.6** trên RDS, HikariCP). Bảng {{driver}} lưu **4.800.000** tài xế, cột {{phone}} kiểu {{varchar(25)}} và chỉ mục B-tree {{idx_driver_phone}} trên {{phone}} đã tồn tại từ lâu. Endpoint đăng nhập bằng số điện thoại nhận số từ app tài xế, chuẩn hoá sơ bộ thành dạng quốc tế rồi tra cứu bằng một hàm repository viết tay: {{findByPhone(BigDecimal phone)}} — tác giả chọn {{BigDecimal}} vì "số điện thoại toàn là chữ số". Câu SQL là {{SELECT id, full_name, status FROM driver WHERE phone = ?}} và Hibernate ghi log bind tham số dạng {{[NUMERIC]}}.

Dữ liệu {{phone}} trong bảng không thống nhất định dạng vì tài xế đăng ký qua nhiều kênh: đa số lưu dạng nội địa **0901234567**, một nhóm lưu **+84901234567**, và đợt nhập dữ liệu từ đối tác ngày 04/04/2026 đưa thêm **240.000** dòng dạng có khoảng trắng như **0901 234 567** và **+84 901 234 567**.

**Triệu chứng.** Từ tháng 1/2026, đăng nhập chậm khoảng **2,8 giây** dù có chỉ mục (CPU RDS một core gần 100%). Sau đợt nhập 04/04/2026, xuất hiện thêm hai triệu chứng lạ: một số lượt đăng nhập trả **HTTP 500** với lỗi {{invalid input syntax for type numeric: "0901 234 567"}}; và một số tài xế đăng ký qua đối tác báo **"không tìm thấy số điện thoại"** dù nhập đúng số của mình.

**Việc bạn có.** Ba artifact: plan EXPLAIN trước khi nhập dữ liệu đối tác (bản chạy thật trên staging có dữ liệu giống hệt lúc đó), log ứng dụng sau khi nhập, và ảnh chụp thống kê định dạng {{phone}}. Hãy giải thích đủ cả ba triệu chứng bằng một nguyên nhân gốc, rồi đề xuất cách sửa cả ở tầng kiểu dữ liệu lẫn tầng dữ liệu.`,
  artifacts: [
    {
      name: 'explain-before.txt',
      lang: 'text',
      content: `-- shipfast production, 2026-01-15: EXPLAIN (khong chay that, khong loi) va EXPLAIN ANALYZE tren staging cung du lieu
shipfast=# EXPLAIN SELECT id, full_name, status FROM driver WHERE phone = 84901234567;
            QUERY PLAN
---------------------------------------------------------------
 Seq Scan on driver  (cost=0.00..152340.00 rows=1 width=48)
   Filter: ((phone)::numeric = 84901234567::numeric)

shipfast=# -- EXPLAIN ANALYZE tren staging (du lieu 01/2026, moi dong deu dang chu so hoac +84 khong khoang trang):
 Seq Scan on driver  (cost=0.00..152340.00 rows=1 width=48) (actual time=12.341..2871.552 rows=1 loops=1)
   Filter: ((phone)::numeric = 84901234567::numeric)
   Rows Removed by Filter: 4799999
   Buffers: shared hit=18200 read=61100
 Planning Time: 0.412 ms
 Execution Time: 2874.885 ms
-- Chi muc idx_driver_phone (phone) TON TAI tren driver(phone), nhung plan khong co Index Cond nao.
-- Tham so bind tu ung dung: kieu NUMERIC (BigDecimal), gia tri 84901234567.`,
    },
    {
      name: 'app-phone-login.log',
      lang: 'text',
      content: `2026-01-15T08:12:40.112Z INFO  [http-nio-8080-exec-31] c.s.m.obfuscate - binding parameter [1] as [NUMERIC] - [84901234567]
2026-01-15T08:12:43.001Z INFO  [http-nio-8080-exec-31] c.s.d.DriverAuthController - POST /api/v1/driver/auth/phone-otp phone=84901234567 -> 200 in 2889 ms (1 row)
2026-04-05T09:31:07.214Z INFO  [http-nio-8080-exec-44] o.h.type - binding parameter [1] as [NUMERIC] - [84901234567]
2026-04-05T09:31:09.137Z ERROR [http-nio-8080-exec-44] o.h.engine.jdbc.spi.SqlExceptionHelper - SQL Error: 0, SQLState: 22P02
2026-04-05T09:31:09.137Z ERROR [http-nio-8080-exec-44] c.s.d.DriverAuthController - POST /api/v1/driver/auth/phone-otp FAILED after 1923 ms: org.postgresql.util.PSQLException: ERROR: invalid input syntax for type numeric: "0901 234 567"
2026-04-05T09:34:52.881Z INFO  [http-nio-8080-exec-52] o.h.type - binding parameter [1] as [NUMERIC] - [901234567]
2026-04-05T09:34:55.760Z INFO  [http-nio-8080-exec-52] c.s.d.DriverAuthController - POST /api/v1/driver/auth/phone-otp phone=(849...) matched-prefix -> 200 in 2871 ms (0 rows) -- tai xe dang ky dang +84901234567, app gui 901234567
-- Sau dot nhap 04/04/2026: cung mot cau SQL, co luc 200 cham 2,8 s, co luc 500 sau ~1,9 s, co luc 200 nhung 0 dong.`,
    },
    {
      name: 'phone-formats.txt',
      lang: 'text',
      content: `-- shipfast=# SELECT phone_kind, count(*) FROM driver GROUP BY 1 ORDER BY 2 DESC;
-- phone_kind tu phan loai bang bieu thuc REGEXP_LIKE tren cot phone (chay 1 lan ngoai gio cao diem):
--   dang noi dia chu so thuan (0901234567) ......... 4.080.000 dong (85%)
--   dang quoc te khong khoang trang (+84901234567) .   480.000 dong (10%)
--   dang noi dia co khoang trang (0901 234 567) ....   192.000 dong (4%)
--   dang quoc te co khoang trang (+84 901 234 567) .    48.000 dong (1%)
--   tong: 4.800.000 dong khop SELECT count(*) FROM driver
-- Vi du 3 dong co khoang trang lay mau truc tiep tu bang:
--   id=3812774  phone='0901 234 567'   (nhap tu doi tac 04/04/2026)
--   id=3812775  phone='+84 901 234 567'
--   id=3812776  phone='0903 456 789'
-- Kiem tra: SELECT '0901 234 567'::numeric;  -> ERROR invalid input syntax for type numeric
-- Kiem tra: SELECT '+84901234567'::numeric;  -> 84901234567  (dau + duoc chap nhan)
-- Kiem tra: SELECT '0901234567'::numeric = 901234567; -> true  (so 0 o dau bi mat khi ep kieu so)`,
    },
    {
      name: 'explain-after-fix.txt',
      lang: 'text',
      content: `-- shipfast staging sau khi chuan hoa phone thanh dang 84xxxxxxxxx (11 chu so, khong dau +, khong khoang trang)
-- va doi tham so bind sang String:
shipfast=# EXPLAIN (ANALYZE, BUFFERS) SELECT id, full_name, status FROM driver WHERE phone = '84901234567';
                                      QUERY PLAN
---------------------------------------------------------------------------------------------
 Index Scan using idx_driver_phone on driver  (cost=0.43..8.44 rows=1 width=48) (actual time=0.041..0.088 rows=1 loops=1)
   Index Cond: ((phone)::text = '84901234567'::text)
   Buffers: shared hit=5
 Planning Time: 0.291 ms
 Execution Time: 0.183 ms
-- Cung cau tra cuu nay truoc do: Seq Scan 2874.885 ms, Rows Removed by Filter: 4799999, Buffers hit=18200 read=61100.`,
    },
  ],
  questions: [
    'Vì sao chỉ mục idx_driver_phone tồn tại nhưng PostgreSQL không dùng nó? Chỉ ra đúng dòng trong plan cho thấy điều đó.',
    'Cùng một câu SQL, vì sao có lúc trả 200 sau 2,8 giây, có lúc HTTP 500 với lỗi invalid input syntax for type numeric, và có lúc 200 nhưng 0 dòng? Mỗi triệu chứng gắn với định dạng phone nào trong bảng?',
    'Một bạn đề xuất tạo thêm expression index trên ((phone)::numeric). Vì sao cách đó không sửa triệt để, thậm chí không tạo được? Sửa đúng gồm những bước nào ở tầng bind tham số, chuẩn hoá dữ liệu và kiểm tra lại?',
  ],
  hints: [
    'Đọc dòng Filter: ((phone)::numeric = 84901234567::numeric) — PostgreSQL đang ép cột phone sang numeric để so sánh với tham số numeric, nên biểu thức ở vế cột không còn là cột thô mà chỉ mục B-tree đang lưu.',
    'Seq Scan phải thử biểu thức ép kiểu trên từng dòng cho tới hết bảng: chạm dòng 0901 234 567 có khoảng trắng thì phép ép kiểu nổ lỗi 22P02 ngay giữa chừng — vì vậy lỗi xuất hiện sau đợt nhập dữ liệu, không xuất hiện trước đó.',
    'Phép bằng trên số không phải phép bằng trên chuỗi điện thoại: 0901234567 ép thành 901234567 (mất số 0 đầu), còn +84901234567 ép thành 84901234567 — hai số khác nhau dù là cùng một thuê bao.',
    'Sửa có hai lớp: bind tham số đúng kiểu String để predicate trở thành varchar = varchar và dùng lại chỉ mục; đồng thời chuẩn hoá mọi phone về một định dạng duy nhất (ví dụ 84901234567) tại ranh giới ghi dữ liệu, có backfill cho dữ liệu cũ.',
  ],
  answer: `**Tóm tắt:** Câu tra cứu {{phone = ?}} bind tham số kiểu {{NUMERIC}} (vì hàm repository khai báo {{BigDecimal}}) khiến PostgreSQL **ép kiểu ngầm cột {{phone}} từ varchar sang numeric** trên từng dòng — dấu vết là dòng {{Filter: ((phone)::numeric = 84901234567::numeric)}} trong plan. Vì vế cột đã bị biến đổi, chỉ mục B-tree trên {{phone}} không còn khớp nên planner chọn **Seq Scan** toàn bảng 4,8 triệu dòng (~2,8 giây). Sau đợt nhập dữ liệu có khoảng trắng, Seq Scan chạm dòng {{0901 234 567}} thì phép ép kiểu nổ lỗi **22P02** (HTTP 500). Ngoài ra phép bằng trên số làm mất số 0 đầu và phân biệt dạng {{0...}} với {{+84...}} nên một số tài xế tra không ra. Sửa: bind tham số kiểu {{String}}, chuẩn hoá mọi số điện thoại về **một định dạng duy nhất** (dạng {{84901234567}}) khi ghi và khi truy vấn, backfill dữ liệu cũ — sau đó plan trở thành **Index Scan** 0,183 ms.

### Kiến thức nền: những khái niệm dùng trong bài

**Chỉ mục B-tree** (B-tree index) là một cây đã sắp xếp lưu sẵn các giá trị của cột kèm con trỏ tới dòng dữ liệu, giống mục lục sách sắp theo vần. PostgreSQL chỉ dùng được chỉ mục khi điều kiện lọc "khớp" với giá trị đã lưu: nó phải tìm được đúng điểm bắt đầu trong cây. Ví dụ đời thường: danh bạ xếp theo tên "Nguyễn Văn An" — tra đúng chuỗi "Nguyễn Văn An" thì lật mục lục là tới; còn nếu trước khi tra bạn bắt buộc phải đổi tên thành mã số nào đó thì cuốn danh bạ theo tên vô dụng, phải đọc cả cuốn.

**Seq Scan** (sequential scan) là cách đọc tuần tự mọi dòng trong bảng rồi mới lọc, giống đọc hết cuốn danh bạ từ đầu đến cuối. Nó hợp lý khi cần đọc phần lớn bảng, nhưng là thảm hoạ khi chỉ cần 1 dòng trong 4,8 triệu dòng.

**Ép kiểu ngầm** (implicit cast) là việc PostgreSQL tự chuyển một giá trị sang kiểu khác để phép so sánh thực hiện được, mà lập trình viên không viết trong SQL. Trong bài này, vế trái là {{varchar}} còn tham số là {{numeric}}: PostgreSQL không có toán tử so sánh trực tiếp hai kiểu đó đúng nghĩa, nên nó chèn phép ép {{(phone)::numeric}} lên cột.

**E.164** là định dạng số điện thoại quốc tế chuẩn: gồm mã quốc gia và số thuê bao, viết liền không dấu cộng, không khoảng trắng — ví dụ số Việt Nam 0901234567 trở thành {{84901234567}}. Bài này dùng dạng E.164 bỏ dấu cộng làm dạng chuẩn duy nhất trong bảng.

### Nguyên nhân gốc, từng bước

1. **Kiểu tham số sai ngay từ chữ ký hàm.** {{findByPhone(BigDecimal phone)}} khiến Hibernate/pgjdbc gửi tham số ở kiểu {{NUMERIC}} (log artifact 2 ghi rõ {{binding parameter [1] as [NUMERIC]}}). Số điện thoại là một **định danh**, không phải một lượng đo được: nó có số 0 đầu có nghĩa, có mã quốc gia, không bao giờ đem cộng trừ hay so sánh lớn nhỏ. Chọn kiểu số cho một định danh là sai lầm gốc của ca này.

2. **PostgreSQL ép kiểu lên cột nên chỉ mục bị bỏ qua.** Điều kiện thực thi thành {{(phone)::numeric = 84901234567::numeric}}. Chỉ mục {{idx_driver_phone}} lưu chuỗi thô {{0901234567}}; biểu thức {{(phone)::numeric}} là một biểu thức khác, không tra được trong cây → planner bỏ chỉ mục, chọn Seq Scan. Đây là lý do tháng 1–3/2026 đăng nhập đúng nhưng chậm 2,8 giây: mọi dòng đều phải đọc và ép kiểu để lọc.

3. **Giá trị có khoảng trắng làm phép ép kiểu nổ lỗi giữa chừng.** Trước 04/04/2026 mọi dòng đều ép được (chuỗi chữ số, hoặc {{+849...}} vì PostgreSQL chấp nhận dấu cộng đầu số). Sau đợt nhập 240.000 dòng dạng {{0901 234 567}}, Seq Scan thử ép kiểu từng dòng và chạm dòng có khoảng trắng thì toàn bộ câu lệnh dừng với {{ERROR 22P02}}. Vì câu tra cứu không có {{LIMIT}}, nó phải quét tới cuối bảng (hoặc tới khi lỗi) nên lỗi nổ gần như chắc chắn; thời điểm nổ phụ thuộc vị trí vật lý của dòng lỗi đầu tiên trong bảng, khớp với log lỗi sau ~1,9 giây. Đây là điểm khác biệt quan trọng: **lỗi không nằm ở tham số đầu vào mà ở dữ liệu đã có trong bảng**, bị lộ ra vì chính phép ép kiểu trên cột.

4. **Phép bằng trên số khác phép bằng trên chuỗi điện thoại.** {{'0901234567'::numeric}} bằng {{901234567}} (số 0 đầu biến mất), còn {{'+84901234567'::numeric}} bằng {{84901234567}}. Thuê bao đăng ký dạng {{+84...}} sẽ không khớp tham số dạng nội địa đã mất số 0 và ngược lại — đó là triệu chứng "đúng số mà không tìm thấy". Ngay cả khi sửa được lỗi tốc độ, semantics sai này vẫn còn nếu giữ nguyên phép so sánh số.

### Dẫn chứng

- Artifact 1: plan có **Seq Scan** và dòng **{{Filter: ((phone)::numeric = 84901234567::numeric)}}**; bản ANALYZE trên staging cho thấy **Rows Removed by Filter: 4799999** và **Execution Time: 2874.885 ms** — tức quét 4,8 triệu dòng để giữ lại 1 dòng. Dòng chú thích xác nhận chỉ mục tồn tại nhưng plan không có {{Index Cond}} nào.
- Artifact 2: log tháng 1 ghi {{binding parameter [1] as [NUMERIC]}} và trả 200 sau 2889 ms; log tháng 4 cùng phép bind đó trả **500 sau 1923 ms** với **SQLState 22P02** và nguyên văn lỗi nhắc tới dòng {{0901 234 567}}; một lượt khác trả 200 nhưng **0 rows** khi app gửi số đã mất tiền tố {{84}} trong khi dòng tài xế lưu dạng {{+84...}}.
- Artifact 3: thống kê định dạng đếm đúng tổng 4.800.000 dòng (85% + 10% + 4% + 1%), và ba phép kiểm tra tự thân chứng minh: khoảng trắng thì lỗi ép kiểu, dấu cộng đầu thì ép được, số 0 đầu thì biến mất khi ép số.
- Artifact 4: sau khi chuẩn hoá và bind String, cùng câu tra cứu là **Index Scan using idx_driver_phone** với **{{Index Cond: ((phone)::text = '84901234567'::text)}}**, chỉ 5 buffer và 0,183 ms — nhanh hơn plan cũ khoảng 15.000 lần.

### Cách sửa

**Lớp 1 — sửa tầng ứng dụng (hết lỗi tốc độ và lỗi 22P02 ngay):** đổi chữ ký hàm thành nhận {{String}} và bind đúng kiểu varchar. Ép kiểu, nếu còn cần, chỉ đặt ở vế tham số (một giá trị duy nhất), tuyệt đối không để PostgreSQL ép lên cột đã có chỉ mục:

~~~java
// Sai: BigDecimal la kieu SO; PostgreSQL se ep cot phone (varchar) sang numeric tung dong.
// Dung: phone la DINH DANH, giu nguyen String tu dau vao toi cau SQL.
public Optional<Driver> findByPhone(String rawPhone) {
    String canonical = PhoneNumbers.normalize(rawPhone); // bo dau +, khoang trang; 0xxx -> 84xxx
    return driverRepo.findByPhone(canonical);            // String -> predicate varchar = varchar
}
~~~

**Lớp 2 — sửa tầng dữ liệu (hết triệu chứng "0 rows"):** bind đúng kiểu mới chỉ khớp khi chuỗi gửi lên trùng khớp từng ký tự với chuỗi đã lưu; bảng đang chứa bốn định dạng cho cùng một thuê bao nên phải quy về một dạng chuẩn duy nhất. Cách làm an toàn theo hướng mở rộng rồi thu hẹp: thêm cột chuẩn hoá (hoặc chuẩn hoá thẳng cột {{phone}} theo lô nhỏ ngoài giờ cao điểm), viết hàm chuẩn hoá một chỗ duy nhất ở tầng ứng dụng (bỏ dấu cộng và khoảng trắng, đổi tiền tố nội địa {{0}} thành {{84}}), backfill từng lô vài nghìn dòng kèm kiểm tra đếm trùng sau chuẩn hoá, tạo lại chỉ mục trên dữ liệu đã sạch, chuyển câu truy vấn sang dạng chuẩn, rồi mới xoá các định dạng cũ. Từ nay mọi đường ghi (API đăng nhập, import đối tác, sửa hồ sơ) đều đi qua hàm chuẩn hoá đó và có kiểm tra định dạng ngay tại biên vào: chuỗi sau chuẩn hoá phải khớp mẫu {{84}} cộng 9 chữ số.

**Vì sao không dùng expression index trên {{(phone)::numeric}}:** thứ nhất, tạo chỉ mục biểu thức buộc PostgreSQL tính biểu thức cho mọi dòng — nó sẽ nổ lỗi 22P02 ngay khi xây chỉ mục vì bảng còn dòng có khoảng trắng, nên cách này không tạo được trước khi dọn dữ liệu. Thứ hai, sau khi dọn khoảng trắng thì chỉ mục đó vẫn giữ semantics sai: {{090...}} và {{+84...}} ép ra hai số khác nhau. Thứ ba, nó giữ thói quen coi số điện thoại là số — mọi thay đổi định dạng sau này lại phá vỡ biểu thức. Expression index chỉ hợp lý khi biểu thức là quy tắc nghiệp vụ cố định trên dữ liệu sạch, không phải băng vá cho lỗi kiểu.

### Lỗi hay gặp

- Chỉ nhìn thấy lỗi 22P02 rồi kết luận "tham số đầu vào bẩn" và sửa mỗi phía client: đầu vào ở đây sạch, dòng gây nổ nằm trong bảng và chỉ bị chạm tới vì Seq Scan ép kiểu từng dòng.
- Thấy chỉ mục tồn tại liền kết luận "chỉ mục hỏng, tạo lại chỉ mục": REINDEX không đổi plan vì nguyên nhân là biểu thức ở vế cột không khớp chỉ mục, không phải cấu trúc cây chỉ mục.
- Vá bằng cách ép kiểu ngược lại ở vế cột, ví dụ viết {{CAST(phone AS numeric) = ...}} tường minh trong SQL: tường minh hay ngầm thì hậu quả như nhau — mất chỉ mục và vẫn nổ trên dữ liệu có khoảng trắng.
- Chuẩn hoá dữ liệu mà quên chuẩn hoá đầu vào lúc truy vấn (hoặc ngược lại): hai phía lệch định dạng là triệu chứng "0 rows" quay lại ngay.

### Trả lời mẫu khi phỏng vấn

"Đăng nhập tài xế chậm 2,8 giây rồi sau đợt import thì một số lượt 500 lỗi 22P02, một số lượt không tìm thấy số. Tôi đọc EXPLAIN ANALYZE thấy Seq Scan với Filter là phone cast numeric bằng tham số numeric — tức hàm repository khai báo BigDecimal cho số điện thoại, nên PostgreSQL ép cột varchar sang numeric trên từng dòng. Chỉ mục B-tree lưu chuỗi thô nên biểu thức đã cast không tra được, buộc Seq Scan 4,8 triệu dòng. Khi bảng có dòng dạng 0901 234 567 thì phép cast nổ lỗi ngay giữa chừng, đó là SQLState 22P02. Còn triệu chứng không tìm thấy là vì phép bằng trên số làm mất số 0 đầu và phân biệt dạng 0 với dạng +84. Tôi sửa hai lớp: bind tham số String để predicate thành varchar bằng varchar và dùng lại Index Scan, đồng thời chuẩn hoá toàn bộ dữ liệu về một định dạng E.164 duy nhất kèm backfill theo lô. Sau sửa plan là Index Scan 0,183 mili giây thay vì Seq Scan 2,8 giây, và tôi thêm kiểm tra định dạng ở mọi đường ghi dữ liệu."

### Phòng ngừa

- Quy ước kiểu ở ranh giới app–DB: mọi cột định danh dạng chuỗi (số điện thoại, mã SKU, số tài khoản dạng chuỗi) chỉ được bind bằng kiểu chuỗi tương ứng; code review kiểm tra chữ ký hàm repository có tham số số cho cột varchar hay không.
- Bật cảnh báo trên {{pg_stat_statements}} cho các câu có {{mean_exec_time}} cao trên bảng lớn, và tập quán đọc dòng {{Filter}} trong EXPLAIN ANALYZE mỗi khi thấy Seq Scan trên bảng có chỉ mục phù hợp — dấu {{::numeric}} trên cột là tín hiệu kinh điển.
- Mọi luồng import đối tác phải qua cùng một hàm chuẩn hoá và kiểm tra định dạng trước khi ghi; thêm ràng buộc kiểm tra (CHECK) cho định dạng chuẩn sau khi backfill xong để dữ liệu bẩn không quay lại.
- Test tích hợp cho đường tra cứu này phải bao gồm cả ba dạng đầu vào: nội địa, quốc tế có dấu cộng và có khoảng trắng, khẳng định cùng tìm ra một tài xế với plan Index Scan.

> Senior tip: **Số điện thoại không phải con số theo nghĩa toán học** — nó là một nhãn định danh có số 0 đầu và mã quốc gia, ép sang kiểu số vừa làm mất thông tin vừa phá chỉ mục. Khi gặp Seq Scan trên một cột rõ ràng đã có chỉ mục, việc đầu tiên là đọc dòng Filter xem cột có bị ép kiểu hay bọc hàm nào không; dấu vết {{(phone)::numeric}} như ở bài này gần như luôn là nguyên nhân, và lỗi dữ liệu đi kèm (khoảng trắng, dấu cộng) chỉ lộ ra vì phép ép kiểu buộc phải thử trên từng dòng.`,
  rubric: [
    'Chỉ đúng nguyên nhân gốc: tham số BigDecimal/NUMERIC khiến PostgreSQL ép cột phone sang numeric (Filter ((phone)::numeric = ...)), biểu thức đã cast không khớp B-tree varchar nên Seq Scan thay vì Index Scan',
    'Giải thích được cả ba triệu chứng nhất quán: chậm 2,8 s do Seq Scan 4,8 triệu dòng; HTTP 500 22P02 do Seq Scan ép kiểu chạm dòng có khoảng trắng 0901 234 567; 0 rows do phép bằng số làm mất số 0 đầu và phân biệt dạng 0... với +84...',
    'Phản biện đúng đề xuất expression index trên ((phone)::numeric): không tạo được khi còn dòng khoảng trắng và vẫn sai ngữ nghĩa +84/0 sau khi dọn dữ liệu',
    'Đề xuất sửa đúng hai lớp: bind tham số String giữ predicate sargable, và chuẩn hoá dữ liệu về một định dạng duy nhất tại mọi đường ghi kèm backfill; xác minh bằng EXPLAIN ANALYZE chuyển sang Index Cond như artifact 4',
    'Dẫn chứng đúng số liệu: Filter ::numeric, Rows Removed 4799999, Execution Time 2874.885 ms so với 0.183 ms sau sửa, đếm định dạng 4.080.000/480.000/192.000/48.000 và SQLState 22P02',
    'Có phòng ngừa: quy ước bind đúng kiểu cho cột định danh, cảnh báo Seq Scan kèm cast trên cột đã index, kiểm tra định dạng ở luồng import và test cả ba dạng số',
  ],
  tags: ['postgresql', 'index', 'implicit-cast', 'seq-scan', 'varchar', 'numeric', 'phone-number', 'sargable'],
},

{
  id: 'lab-sql-103',
  category: 'sql',
  title: 'Job trả lãi khóa tài khoản theo số dư giảm dần đấu với lệnh chuyển tiền khóa theo id gây deadlock',
  level: 'senior',
  scenario: `**Bối cảnh.** Ví điện tử **MoonPay** (Spring Boot 3.3, Java 17, PostgreSQL **15.6** trên RDS, HikariCP) có bảng {{wallet_account}} ({{id}} bigint khoá chính, {{balance}} numeric) lưu số dư từng ví. Hai luồng cùng cập nhật số dư trong transaction và đều dùng khoá hàng {{SELECT ... FOR UPDATE}}:

- **Lệnh chuyển tiền tiết kiệm tự động** chạy đúng 00:00 hằng ngày, chuyển tiền giữa hai ví theo một helper dùng chung. Helper này đã được sửa sau một sự cố deadlock cũ: nó luôn khoá hai ví **theo id tăng dần** rồi mới trừ/cộng tiền.
- **Job trả lãi đêm** chạy từ 00:00, chia danh sách ví thành từng cụm (chunk) 500 tài khoản cho mỗi transaction. Để kịp chốt báo cáo lãi suất theo hạn, job cố ý xử lý tài khoản có **số dư lớn trước**: nó khoá và cộng lãi lần lượt theo thứ tự {{balance}} giảm dần trong cụm. Job này không dùng helper khoá nêu trên.

Đêm 01/12/2026, trong cụm đầu tiên job trả lãi đang xử lý hai ví xếp hạng 3 và 4 theo số dư: ví **202** (980.000.000 đồng) rồi tới ví **101** (940.000.000 đồng). Đúng lúc đó lệnh tiết kiệm tự động chuyển **50.000.000 đồng từ ví 101 sang ví 202**.

**Triệu chứng.** Khoảng 2–3 lần mỗi tháng, đúng vào lúc 00:00, cả cụm trả lãi đầu tiên bị PostgreSQL huỷ giữa chừng với lỗi {{deadlock detected}} (SQLState **40P01**); sáng ra đối soát phát hiện **thiếu lãi của cả cụm 500 tài khoản**. Lệnh chuyển tiền 50 triệu đồng vẫn thành công. CPU RDS chỉ 8%, HikariCP không cạn kết nối (waiting = 0). Nhóm phát triển thắc mắc: "đường chuyển tiền đã khoá theo id tăng dần rồi, sao vẫn còn deadlock?"

**Việc bạn có.** Ba artifact: log deadlock của PostgreSQL, ảnh {{pg_stat_activity}} chụp ngay trước khi bộ phát hiện deadlock chạy, và log ứng dụng kèm số dư đầu ngày. Hãy dựng đồ thị chờ (wait-for graph), chỉ ra hai thứ tự khoá nào đang xung đột, vì sao sự cố chỉ xảy ra thỉnh thoảng, và đề xuất cách sửa để không còn chu kỳ ở bất kỳ cặp ví nào.`,
  artifacts: [
    {
      name: 'postgresql-deadlock.log',
      lang: 'text',
      content: `2026-12-01 00:00:07.141 +07 [41208] ERROR:  deadlock detected
2026-12-01 00:00:07.141 +07 [41208] DETAIL:  Process 41208 waits for ShareLock on transaction 921771211; blocked by process 41231.
2026-12-01 00:00:07.141 +07 [41208] DETAIL:  Process 41231 waits for ShareLock on transaction 921771204; blocked by process 41208.
2026-12-01 00:00:07.141 +07 [41208] HINT:  See server log for query details.
2026-12-01 00:00:07.141 +07 [41208] CONTEXT:  while locking tuple (0,41) in relation "wallet_account"
2026-12-01 00:00:07.141 +07 [41208] STATEMENT:  SELECT id, balance FROM wallet_account WHERE id = 101 FOR UPDATE
-- deadlock_timeout = 1s. Anh xa pid <-> transaction <-> vi dang giu khoa hang FOR UPDATE:
--   pid 41208, xid 921771204 (job tra lai, cum 1): da khoa vi 202 (hang so du #3), dang cho khoa vi 101.
--   pid 41231, xid 921771211 (lenh chuyen tien tiet kiem): da khoa vi 101, dang cho khoa vi 202.
-- Chu ky cho: 41208 giu 202 cho 101 (41231 giu) -> 41231 giu 101 cho 202 (41208 giu).`,
    },
    {
      name: 'pg-stat-activity.txt',
      lang: 'text',
      content: `-- 2026-12-01 00:00:07.050 +07, chup 91 ms truoc khi deadlock duoc bao luc 00:00:07.141
moonpay=# SELECT pid, xid, wait_event_type, wait_event, pg_blocking_pids(pid) AS blocked_by, left(query, 70) AS query
FROM pg_stat_activity WHERE pid IN (41208, 41231) ORDER BY pid;
  pid  |     xid     | wait_event_type |   wait_event   | blocked_by | query
-------+-------------+-----------------+----------------+--------------+----------------------------------------------------------------------
 41208 | 921771204   | Lock            | transactionid  | {41231}      | SELECT id, balance FROM wallet_account WHERE id = 101 FOR UPDATE
 41231 | 921771211   | Lock            | transactionid  | {41208}      | SELECT id, balance FROM wallet_account WHERE id = 202 FOR UPDATE
(2 rows)
-- Ca hai phien deu dang cho khoa hang cua ben kia (khoa hang duoc giu trong tuple du lieu,
-- nen phien cho hien wait_event = transactionid thay vi mot hang rieng trong pg_locks).`,
    },
    {
      name: 'app-night-jobs.log',
      lang: 'text',
      content: `2026-12-01T00:00:05.812+07 INFO  [interest-1] c.m.i.InterestBatchJob - chunk=1 size=500 order=SORT_BY_BALANCE_DESC start
2026-12-01T00:00:06.104+07 INFO  [interest-1] c.m.i.InterestBatchJob - chunk=1 lock(202) ok balance=980000000 rank=3
2026-12-01T00:00:06.118+07 INFO  [autosave-1] c.m.t.AutoSaveTransfer - TRF-1201-07 lock(101) ok (helper: id ASC)
2026-12-01T00:00:06.138+07 INFO  [interest-1] c.m.i.InterestBatchJob - chunk=1 lock(101) account=101 balance=940000000 rank=4 -> waiting...
2026-12-01T00:00:06.141+07 INFO  [autosave-1] c.m.t.AutoSaveTransfer - TRF-1201-07 lock(202) -> waiting...
2026-12-01T00:00:07.141+07 WARN  [interest-1] c.m.i.InterestBatchJob - chunk=1 FAILED after 1329 ms: CannotAcquireLockException deadlock detected SQLState=40P01 (no retry)
2026-12-01T00:00:07.205+07 INFO  [autosave-1] c.m.t.AutoSaveTransfer - TRF-1201-07 COMMIT ok moved=50000000 from=101 to=202 balance101=890000000 balance202=1030000000
-- So du DAU ngay 01/12: wallet 101 = 940.000.000, wallet 202 = 980.000.000.
-- Lai suat tham chieu 0,4%/thang: vi 202 se duoc cong 3.920.000 trong transaction cua job (chua commit nen bi rollback theo ca cum).
-- Sau dem 01/12: doi soat phat hien cum 1 thieu lai; so du 101=890.000.000 va 202=1.030.000.000 khop lenh chuyen tien thanh cong, khong co 3.920.000 tien lai.`,
    },
  ],
  questions: [
    'Dựng wait-for graph từ artifact 1 và 2: mỗi transaction (pid, xid) đang giữ khoá hàng FOR UPDATE trên ví nào, đang chờ khoá của ví nào do ai giữ, và ai là victim bị PostgreSQL huỷ? Hậu quả với tiền lãi của cụm 500 tài khoản là gì?',
    'Đường chuyển tiền đã khoá theo id tăng dần, job trả lãi cũng xác định (theo số dư giảm dần) — vậy vì sao hai transaction vẫn tạo thành chu kỳ? Điều kiện nào khiến sự cố chỉ xảy ra 2–3 lần mỗi tháng chứ không phải mỗi đêm?',
    'Sửa thế nào để bất kỳ cặp ví nào cũng không tạo chu kỳ, mà vẫn giữ cách xử lý tài khoản số dư lớn trước cho báo cáo? Vì sao giảm kích thước cụm hay tăng deadlock_timeout không sửa được gốc? Transaction bị huỷ phải được xử lý lại ra sao để không cộng lãi hai lần?',
  ],
  hints: [
    'Đọc hai dòng DETAIL như hai cạnh của đồ thị chờ: 41208 giữ 202 và chờ 101 do 41231 giữ; 41231 giữ 101 và chờ 202 do 41208 giữ — một chu kỳ khép kín.',
    'So hai tiêu chí sắp xếp trên cùng cặp ví: theo id thì 101 trước 202; theo số dư giảm dần thì 202 (980 triệu) trước 101 (940 triệu). Chỉ cần hai thứ tự toàn cục khác nhau tồn tại trong hệ thống là một cặp nào đó sẽ bị khoá ngược nhau.',
    'Tách bạch hai khái niệm: thứ tự XỬ LÝ (báo cáo lãi lớn trước) và thứ tự KHOÁ (phải là một thứ tự toàn cục duy nhất). Khoá cả cụm theo id tăng dần trước, rồi mới sắp xếp lại trong bộ nhớ theo số dư để tính và báo cáo.',
    'Khi một cụm bị huỷ, toàn bộ cập nhật trong cụmrollback theo — chạy lại cả cụm thì an toàn với tiền đã cộng và chưa cộng trong cụm đó, nhưng cần một sổ ghi bút toán lãi với ràng buộc duy nhất theo (tài khoản, ngày trả lãi) để không cộng hai lần ở các lần chạy lại ngoài cụm.',
  ],
  answer: `**Tóm tắt:** Job trả lãi khoá các ví **theo số dư giảm dần** (202 có 980 triệu trước 101 có 940 triệu), còn lệnh chuyển tiền tiết kiệm — qua helper chung — khoá **theo id tăng dần** (101 trước 202). Hai transaction giữ khoá hàng của mình rồi cùng chờ khoá của nhau: **41208 giữ 202 chờ 101**, **41231 giữ 101 chờ 202** — một **wait-for cycle** hai đỉnh. PostgreSQL phát hiện sau {{deadlock_timeout}} (1 giây) và huỷ job trả lãi với **SQLSTATE 40P01**, làm toàn bộ cụm 500 tài khoản chưa được cộng lãi. Nguyên nhân gốc không phải một trong hai đường code nào "sai thứ tự nội bộ" mà là **hai thứ tự khoá toàn cục khác nhau cùng tồn tại trong hệ thống**. Sửa: tách thứ tự xử lý khỏi thứ tự khoá — khoá mọi tập ví theo **id tăng dần** bằng helper dùng chung ở mọi đường chạm số dư, job vẫn sắp xếp theo số dư trong bộ nhớ sau khi khoá; kèm chạy lại cả cụm khi bị huỷ với sổ bút toán lãi chống cộng trùng.

### Kiến thức nền: dead lock, đồ thị chờ và khoá hàng

**Deadlock** (khoá chết) xảy ra khi một nhóm transaction mỗi bên đang giữ một tài nguyên và chờ tài nguyên do bên kia giữ, tạo thành **chu kỳ** trong đồ thị chờ (wait-for graph): đỉnh là transaction, cạnh A → B nghĩa là A đang chờ khoá do B giữ. PostgreSQL chạy bộ phát hiện deadlock sau {{deadlock_timeout}} (mặc định 1 giây); khi thấy chu kỳ, nó chọn một transaction làm **victim** (nạn nhân), rollback toàn bộ transaction đó và trả lỗi SQLState **40P01** để phá chu kỳ. Deadlock detector làm đúng nhiệm vụ bảo vệ dữ liệu — lỗi nằm ở thiết kế thứ tự khoá của ứng dụng.

**Khoá hàng** (row lock) do {{SELECT ... FOR UPDATE}} lấy được ghi trong chính tuple dữ liệu, nên phiên đang chờ khoá hàng hiện trong {{pg_stat_activity}} là {{wait_event_type = Lock}} với {{wait_event = transactionid}} (chờ transaction đang giữ khoá kết thúc) — log artifact 1 ghi dạng "waits for ShareLock on transaction ...". Phân biệt với **khoá bảng** (RowExclusiveLock mà câu UPDATE hay lấy trên cả bảng): khoá bảng giữa các câu UPDATE thông thường gần như không bao giờ tạo chu kỳ kiểu này; thứ cần truy vết ở đây là khoá hàng qua pid và xid.

Một **thứ tự khoá toàn cục** (global lock ordering) là quy tắc xếp hạng mọi tài nguyên theo một tiêu chí duy nhất — ở đây là {{id}} tăng dần — mà **mọi** transaction đều tuân thủ khi xin khoá. Hệ quả toán học: transaction chỉ bao giờ chờ một khoá có hạng cao hơn mọi khoá nó đang giữ, nên các cạnh chờ luôn đi theo chiều hạng tăng dần và không thể khép thành chu kỳ. Đây là cơ chế gốc khiến cách sửa hoạt động, không phải mẹo thực hành.

Ví dụ đời thường: hai nhân viên kho được giao nhặt hàng ở kệ 101 và kệ 202. Người thứ nhất nhặt theo thứ tự mã kệ tăng dần, người thứ hai nhặt theo cân nặng kiện hàng giảm dần. Mỗi người tự mình làm việc rất có hệ thống, nhưng với cặp kệ mà mã nhỏ lại nhẹ hơn, họ sẽ mỗi người giữ một kệ và chờ kệ còn lại — bế tắc. Muốn hết bế tắc phải quy ước một thứ tự đi lại duy nhất cho mọi người, việc chọn hàng trước hay sau vẫn tuỳ nghiệp vụ.

### Nguyên nhân gốc, từng bước

1. **Job trả lãi khoá theo thứ tự nghiệp vụ của báo cáo.** Cụm 1 gồm 500 tài khoản, job sắp xếp theo {{balance}} giảm dần để tài khoản lớn được chốt lãi trước cho báo cáo. Ví 202 (980.000.000 đồng, hạng 3) được khoá và cộng lãi dự kiến 3.920.000 đồng trong transaction của cụm lúc 00:00:06.104. Vì transaction của cụm chưa commit, mọi khoá đã lấy trong cụm vẫn được giữ cho tới cuối cụm.

2. **Lệnh chuyển tiền khoá theo thứ tự id tăng dần của helper.** Lệnh tiết kiệm tự động chuyển 50.000.000 đồng từ 101 sang 202; helper khoá 101 trước (id nhỏ hơn) lúc 00:00:06.118 — chính xác vào cửa sổ job đang tính lãi cho 202 và chưa kịp xin khoá 101.

3. **Hai bên cùng giữ một khoá và chờ khoá còn lại.** Lúc 00:00:06.138 job xin khoá 101 và treo chờ phiên 41231; lúc 00:00:06.141 lệnh chuyển tiền xin khoá 202 và treo chờ phiên 41208. Đồ thị chờ khép thành chu kỳ 41208 → 41231 → 41208; không bên nào có thể tiến lên hay tự nhả khoá trước.

4. **Bộ phát hiện deadlock phá chu kỳ bằng cách huỷ một bên.** Sau khoảng 1 giây ({{deadlock_timeout}}) lúc 00:00:07.141, PostgreSQL chọn job trả lãi (pid 41208) làm victim: toàn bộ transaction cụm 1 bị rollback — kể cả 3.920.000 đồng lãi đã cộng tạm cho ví 202 và lãi của các ví hạng 1–2 trong cụm. Lệnh chuyển tiền lấy được khoá 202 và commit lúc 00:00:07.205: ví 101 còn 890.000.000, ví 202 lên 1.030.000.000 — đúng số dư artifact 3 ghi nhận, và con số này xác nhận tiền lãi 3.920.000 đã bị rollback chứ không cộng hai lần hay mất tiền chuyển khoản.

Điểm mấu chốt: **mỗi đường tự thân đều xác định, nhưng hai tiêu chí sắp xếp khác nhau sẽ luôn có cặp tài khoản bị đảo thứ tự**. Với cặp (101, 202), id cho thứ tự 101→202 còn số dư cho 202→101. Cứ tồn tại hai thứ tự toàn cục khác nhau trong hệ thống thì đâu đó tồn tại một cặp bị khoá ngược — chỉ còn vấn đề thời gian và trùng nhịp.

Vì sao chỉ 2–3 lần mỗi tháng: deadlock cần đủ ba điều kiện đồng thời — (a) hai ví nằm trong cùng một cụm transaction của job, (b) thứ tự theo số dư của cặp đó ngược với thứ tự theo id, (c) lệnh chuyển tiền chạm đúng cặp đó trong khoảng vài chục mili giây giữa lúc job khoá ví đầu và xin ví kế. Phần lớn các đêm thiếu ít nhất một điều kiện: cặp ví không cùng cụm, hoặc thứ tự trùng nhau, hoặc lệnh chuyển tiền chạy trước/sau khi job đã qua cặp đó. Hiếm gặp không có nghĩa là tự hết — nó là xác suất va chạm của một chu kỳ đang chờ sẵn.

### Dẫn chứng

- Artifact 1 (log PostgreSQL): hai dòng DETAIL tại cùng mốc 00:00:07.141 — **Process 41208 waits for ShareLock on transaction 921771211; blocked by 41231** và chiều ngược lại **41231 waits ... 921771204; blocked by 41208**. {{STATEMENT}} của victim là {{SELECT ... WHERE id = 101 FOR UPDATE}} khớp đúng bước job đang xin khoá ví 101.
- Artifact 2 ({{pg_stat_activity}} lúc 00:00:07.050, 91 ms trước khi lỗi nổ): cả hai pid đều {{wait_event = transactionid}}, với {{blocked_by}} của mỗi pid là pid còn lại — đồ thị chờ hai đỉnh nhìn thấy trước cả khi detector chạy.
- Artifact 3 (log ứng dụng): mốc khoá thành công 06.104 (job giữ 202) và 06.118 (chuyển tiền giữ 101) cách nhau 14 ms; job FAILED với **40P01** lúc 07.141 và ghi rõ không có retry; lệnh chuyển tiền COMMIT lúc 07.205 với số dư 890.000.000 / 1.030.000.000 khớp phép trừ tiền lãi bị rollback khỏi 980.000.000 gốc.

### Cách sửa

**Sửa gốc: một thứ tự khoá duy nhất cho mọi đường chạm số dư, tách hẳn khỏi thứ tự xử lý.** Mọi transaction chạm nhiều ví — chuyển tiền, trả lãi, hoàn phí, điều chỉnh tay của vận hành — đều khoá theo {{id}} tăng dần thông qua một helper dùng chung; không đường nào tự chọn tiêu chí khoá riêng. Job trả lãi đổi cách làm trong từng cụm:

~~~java
// Buoc 1: KHOA ca cum theo id tang dan truoc (thu tu kho toan cuc duy nhat).
// Buoc 2: moi sap xep theo so du chi de tinh toan va bao cao, nam trong bo nho sau khi da khoa.
List<WalletAccount> locked = repo.lockByIdsInOrder(chunkIds);   // SELECT ... WHERE id IN (...) ORDER BY id FOR UPDATE
locked.sort(Comparator.comparing(WalletAccount::getBalance).reversed()); // thu tu XU LY: so du lon truoc
for (WalletAccount w : locked) {
    creditInterest(w, interestOf(w));   // cong lai trong cung transaction cua cum, khoa da giu san
}
insertInterestLedger(...);              // bang but toan lai, rang buoc duy nhat theo (wallet_id, posting_date)
~~~

Vì sao cách này phá mọi chu kỳ: mọi transaction đều xin khoá theo đúng một thứ tự toàn cục (id tăng dần) nên cạnh chờ chỉ có thể đi từ khoá nhỏ tới khoá lớn — đồ thị chờ không thể khép vòng. Transaction đến sau sẽ chờ ngay tại khoá đầu tiên trong khi chưa giữ khoá nào, không thể tạo bế tắc. Báo cáo lãi vẫn ưu tiên tài khoản lớn vì thứ tự xử lý sau khoá vẫn là số dư giảm dần; nghiệp vụ không mất gì.

**Xử lý transaction bị huỷ:** dù đã có thứ tự khoá chung, vẫn phải chạy lại khi bị huỷ vì thực tế còn có thể tồn tại đường chạm khoá chưa chuyển đổi hết. Khi PostgreSQL trả 40P01, chạy lại **toàn bộ transaction cụm** (bắt đầu lại từ bước khoá) với số lần giới hạn và backoff có jitter — không retry từng câu lệnh lẻ vì transaction đã bị abort. Chống cộng lãi hai lần bằng sổ bút toán lãi chỉ cộng thêm (append-only) với ràng buộc duy nhất theo cặp (ví, ngày trả lãi): cụm bị rollback thì chưa có bút toán nào bền vững nên chạy lại an toàn; nếu lỗi xảy ra ở lần cộng đã commit một phần ở tầng khác, ràng buộc duy nhất chặn bản ghi trùng.

**Các cách không sửa gốc:**

- Giảm kích thước cụm từ 500 xuống 50: cửa sổ va chạm hẹp lại nên deadlock hiếm hơn, nhưng trong một cụm nhỏ vẫn tồn tại cặp đảo thứ tự — chu kỳ vẫn hình thành được, chỉ là xác suất thấp hơn. Đây là giảm tần suất, không phải loại bỏ nguyên nhân.
- Tăng {{deadlock_timeout}} lên 5 giây: chu kỳ chờ là bế tắc vĩnh viễn, chờ lâu hơn chỉ làm cụm FAILED muộn hơn; detector không tự gỡ được cạnh chờ.
- Tăng pool HikariCP: pool không cạn (waiting = 0) — đây là chu kỳ khoá hàng do thiết kế, không phải thiếu kết nối; thêm kết nối chỉ thêm transaction có thể tham gia chu kỳ.
- Ép job chạy sau lệnh chuyển tiền bằng lịch chạy lệch nhau: cửa sổ trùng nhịp biến mất hôm nay nhưng hợp đồng thứ tự khoá vẫn vỡ ngầm; một lần chạy tay hay trễ lịch là chu kỳ quay lại.

### Lỗi hay gặp

- Kết luận "đường chuyển tiền đã sửa theo id rồi thì hết deadlock" mà không rà soát mọi đường còn lại chạm cùng bảng số dư: chỉ cần một job còn tự khoá theo tiêu chí riêng là chu kỳ sống lại — đặc biệt các job đêm và màn hình vận hành tay hay bị bỏ sót.
- Nhầm thứ tự khoá với thứ tự xử lý: tưởng muốn báo cáo theo số dư lớn trước thì phải khoá theo số dư; thực tế khoá và xử lý là hai quyết định độc lập, khoá xong mới sắp xếp trong bộ nhớ là đủ.
- Khoá từng ví xen kẽ tính toán trong cụm nên thời gian giữ khoá kéo dài và cửa sổ trùng nhịp rộng; khoá đủ cả cụm theo id ngay đầu transaction rồi mới xử lý sẽ thu hẹp cả cửa sổ lẫn nguy cơ chu kỳ.
- Gắn cờ FAILED cho cụm rồi chờ vận hành chạy lại thủ công sáng hôm sau: đó là cách cả cụm 500 tài khoản mất lãi trong ca này, thay vì retry toàn cụm ngay trong đêm kèm chống cộng trùng.

### Trả lời mẫu khi phỏng vấn

"Job trả lãi khoá ví theo số dư giảm dần để chốt tài khoản lớn trước cho báo cáo, còn lệnh chuyển tiền qua helper khoá theo id tăng dần. Đêm đó job giữ ví 202 có 980 triệu và chờ 101, lệnh chuyển tiền giữ 101 và chờ 202: log deadlock ghi hai Process chờ nhau qua hai transaction id, và ảnh pg_stat_activity chụp trước đó một phần chục giây cũng cho blocked_by qua lại giữa hai pid. PostgreSQL detector sau deadlock_timeout một giây huỷ job với 40P01, rollback cả cụm 500 tài khoản nên sáng ra thiếu lãi cả cụm, trong khi lệnh chuyển tiền commit bình thường. Bài học là tính xác định trong từng đường không đủ: cần một thứ tự khoá toàn cục duy nhất cho mọi đường chạm số dư. Tôi sửa bằng cách khoá cả cụm theo id tăng dần trước, rồi mới sắp xếp theo số dư trong bộ nhớ để tính lãi và báo cáo, đưa mọi đường chạm wallet_account qua một helper khoá chung, và thêm retry toàn cụm với sổ bút toán lãi có ràng buộc duy nhất để không cộng trùng. Giảm kích thước cụm hay tăng timeout chỉ giảm tần suất chứ không phá được chu kỳ."

### Phòng ngừa

- Gom mọi thao tác khoá trên bảng số dư vào một helper dùng chung và cấm khoá trực tiếp từng ví ở tầng service/job; đợt chuyển đổi phải rà soát cả job đêm, màn hình vận hành tay và các script sửa dữ liệu — dùng tìm kiếm toàn kho cho mọi {{FOR UPDATE}} và annotation khoá bi quan trên bảng này.
- Viết test đồng bộ ép đúng cửa sổ nguy hiểm: hai luồng dùng rào đồng bộ (barrier) để cùng khoá ví đầu rồi cùng xin ví kế theo hai tiêu chí cũ, khẳng định sau khi sửa luồng đến sau chờ ngay ở khoá đầu và không còn deadlock; bao phủ cả cặp ví mà thứ tự id và thứ tự số dư ngược nhau.
- Bật {{log_lock_waits}} và cảnh báo khi số deadlock theo giờ trong {{pg_stat_database}} tăng; theo dõi tỉ lệ retry 40P01 của job trả lãi như một chỉ số sức khoẻ độc lập.
- Giữ transaction của cụm thật ngắn: khoá đủ cả cụm ngay đầu, không gọi dịch vụ ngoài trong lúc giữ khoá hàng, và cân nhắc giảm kích thước cụm như một biện pháp giảm thời gian giữ khoá — ghi rõ trong tài liệu là biện pháp phụ, không thay thế thứ tự khoá toàn cục.

> Senior tip: **"Đã sửa thứ tự khoá" chỉ tính khi mọi đường chạm cùng dữ liệu đều dùng chung một thứ tự.** Deadlock kiểu này rất dễ bị bỏ sót vì mỗi code path nhìn vào đều hợp lý: job sắp theo số dư để kịp báo cáo, chuyển tiền sắp theo id cho chắc chắn. Sai lầm nằm ở cấp hệ thống — hai thứ tự toàn cục cùng tồn tại. Khi điều tra, đừng chỉ đọc code của transaction bị huỷ hay của transaction thắng; hãy liệt kê mọi nơi lấy khoá trên bảng rồi kiểm tra chúng có dùng chung một tiêu chí hay không. Thứ tự xử lý nghiệp vụ muốn thế nào cũng được, miễn là thứ tự xin khoá toàn hệ thống chỉ có một.`,
  rubric: [
    'Dựng đúng wait-for cycle hai đỉnh: pid 41208/xid 921771204 (job trả lãi) giữ ví 202 chờ ví 101 do pid 41231/xid 921771211 giữ; chiều ngược lại 41231 giữ 101 chờ 202; victim 41208 bị huỷ với SQLState 40P01 khiến cả cụm 500 tài khoản mất lãi còn lệnh chuyển tiền 50 triệu vẫn commit',
    'Chỉ đúng nguyên nhân gốc ở cấp hệ thống: job khoá theo số dư giảm dần (202 trước 101) trong khi helper chuyển tiền khoá theo id tăng dần (101 trước 202) — hai thứ tự toàn cục khác nhau cùng tồn tại nên cặp này bị khoá ngược nhau và tạo chu kỳ; giải thích được ba điều kiện khiến sự cố hiếm (cùng cụm, đảo thứ tự, trùng nhịp mili giây)',
    'Đề xuất sửa đúng: khoá theo id tăng dần làm thứ tự khoá duy nhất cho mọi đường chạm số dư qua helper chung, tách khỏi thứ tự xử lý theo số dư được sắp xếp trong bộ nhớ sau khi khoá; kèm retry toàn cụm khi bị huỷ với sổ bút toán lãi ràng buộc duy nhất chống cộng trùng',
    'Phản biện đúng các cách không sửa gốc: giảm kích thước cụm chỉ giảm tần suất va chạm, tăng deadlock_timeout không phá được bế tắc vĩnh viễn, tăng pool Hikari không liên quan khi waiting = 0',
    'Dẫn chứng đúng số liệu: hai dòng DETAIL chờ qua lại, pg_stat_activity blocked_by {41231}/{41208} lúc 00:00:07.050, mốc khoá 06.104/06.118, số dư 940.000.000/980.000.000 và kết quả 890.000.000/1.030.000.000 khớp với việc rollback tiền lãi 3.920.000',
    'Có phòng ngừa: helper khoá tập trung và rà soát mọi đường FOR UPDATE trên bảng số dư kể cả job đêm và màn hình vận hành, test đồng bộ ép cặp đảo thứ tự, log_lock_waits và cảnh báo pg_stat_database.deadlocks, transaction cụm ngắn',
  ],
  tags: ['postgresql', 'deadlock', 'lock-ordering', 'wait-for-graph', 'for-update', 'batch-job', 'wallet', 'retry'],
},
{
  id: 'lab-sql-104',
  category: 'sql',
  title: 'Thống kê tươi nhưng planner vẫn ước lượng sai 10000x: thiếu extended statistics cho cột tương quan (country, city)',
  level: 'senior',
  scenario: `**Bối cảnh.** Hệ thống **TravelFlow** (Spring Boot 3.3, PostgreSQL 15.6 trên RDS, 8 vCPU / 64 GB RAM) lưu tìm kiếm khách sạn vào bảng {{hotel_search}}: **12.500.000 dòng** (~3,2 GB heap + 1,1 GB index). Mỗi hàng có {{country}} (quốc gia của khách sạn), {{city}} (thành phố của khách sạn), {{checkin}}, {{checkout}}, {{guests}}. Có index {{idx_hotel_search_country_city_checkin}} trên {{(country, city, checkin)}}. Mỗi sáng 06:00 job {{daily-analytics}} chạy **ANALYZE hotel_search** (tự động qua autovacuum, last_autoanalyze = hôm nay).
**Triệu chứng (18/11/2026, 06:15).** Câu query lọc chéo trên dashboard BI "Tìm kiếm Việt Nam – Tokyo" (dashboard cho phép chọn country và city độc lập, analyst chọn tổ hợp {{country = 'VN'}} và {{city = 'Tokyo'}}):
~~~sql
SELECT count(*), avg(guests) FROM hotel_search
WHERE country = 'VN' AND city = 'Tokyo';
~~~
chạy **28 giây** (Seq Scan 12,5M rows) thay vì vài ms (Index Scan cho số dòng thực tế). EXPLAIN ANALYZE cho thấy planner ước lượng **123.500 dòng** nhưng thực tế chỉ **12 dòng**. last_autoanalyze = **hôm nay 06:00**, statistics **đã tươi**. DBA thêm index, tăng work_mem, rewrite query — plan vẫn Seq Scan.
**Việc bạn có.** Ba artifact: EXPLAIN ANALYZE, pg_stats cho cột country/city, và pg_statistic_ext cho thấy **chưa có extended statistics**. Hãy chỉ ra vì sao thống kê tươi mà planner vẫn sai, và giải pháp.`,
  artifacts: [
    {
      name: 'explain-tokyo-slow.txt',
      lang: 'text',
      content: `-- 2026-11-18 06:15:22 +07, RDS travelflow-primary (PostgreSQL 15.6)
travel=# EXPLAIN (ANALYZE, BUFFERS)
SELECT count(*), avg(guests) FROM hotel_search
WHERE country = 'VN' AND city = 'Tokyo';
                                                            QUERY PLAN
------------------------------------------------------------------------------------------------------------------------------------
  Aggregate  (cost=312450.12..312450.14 rows=1 width=16) (actual time=28412.3..28412.4 rows=1 loops=1)
    ->  Seq Scan on hotel_search  (cost=0.00..312450.10 rows=123500 width=16) (actual time=0.045..28210.1 rows=12 loops=1)
          Filter: ((country = 'VN'::text) AND (city = 'Tokyo'::text))
          Rows Removed by Filter: 12499988
          Buffers: shared hit=388210 read=12450
  Planning Time: 0.234 ms
  Execution Time: 28412.6 ms
-- rows uoc luong = 123500, thuc te = 12 (lech khoang 10.291 lan). Seq Scan 12.5M rows.`,
    },
    {
      name: 'pg-stats-country-city.txt',
      lang: 'text',
      content: `-- 2026-11-18 06:16 +07, statistics hien tai
travel=# SELECT attname, n_distinct, most_common_vals, most_common_freqs, histogram_bounds
FROM pg_stats WHERE tablename = 'hotel_search' AND attname IN ('country','city');
  attname | n_distinct |     most_common_vals     |     most_common_freqs     | histogram_bounds
----------+------------+--------------------------+---------------------------+------------------
  country |        195 | {VN,US,JP,SG,TH,KR}      | {0.38,0.15,0.08,0.06,0.05,0.04} | ...
  city    |      12450 | {Hanoi,HCM,Osaka,Tokyo}  | {0.12,0.09,0.03,0.026}     | ...
-- Planner tinh selectivity: sel(country='VN') = 0.38; sel(city='Tokyo') = 0.026
-- Gia dinh doc lap: 0.38 * 0.026 = 0.00988 -> 12.5M * 0.00988 = 123.500 dong
-- Nhung 'Tokyo' CHI xuat hien KHI country='JP': P(country='VN' | city='Tokyo') thuc te bang khoang 0.
-- Selectivity thuc te cua cap (VN,Tokyo) khoang 12 / 12.500.000 = 0.000001.
-- Planner khong biet quan he dieu kien nay vi THIEU extended statistics.`,
    },
    {
      name: 'pg-statistic-ext.txt',
      lang: 'text',
      content: `-- 2026-11-18 06:17 +07, kiem tra extended statistics
travel=# SELECT stxname, stxkeys, stxkind FROM pg_statistic_ext WHERE stxrelid = 'hotel_search'::regclass;
  stxname | stxkeys | stxkind
----------+---------+---------
(0 rows)
-- CHUA CO extended statistics nao. Planner CHI co the dung statistics don le (per-column)
-- va GIA DINH doc lap giua cac cot.`,
    },
  ],
  questions: [
    'Vì sao last_autoanalyze = hôm nay (thống kê tươi) mà planner vẫn ước lượng sai khoảng 10.000 lần? Giải thích cơ chế giả định độc lập của planner khi không có extended statistics.',
    'Từ artifact 2: Tokyo chỉ xuất hiện khi country="JP" (P(country="VN" | city="Tokyo") ≈ 0). Planner tính 0.38 × 0.026 = 0.00988 (123.500 dòng), thực tế chỉ 12 dòng. Chênh lệch này dẫn đến plan Seq Scan như thế nào?',
    'Bạn sẽ tạo extended statistics như thế nào? So sánh CREATE STATISTICS ... DEPENDENCIES vs MULTIVARIATE (ndistinct) vs MULTIVARIATE (mcv). Khi nào cần ANALYZE lại sau khi tạo?',
  ],
  hints: [
    'PostgreSQL planner mặc định giả định các cột độc lập nhau. Khi city=Tokyo, country gần như chắc chắn là JP chứ không phải VN, nên selectivity thực tế = P(country | city) × P(city) ≠ P(country) × P(city).',
    'Extended statistics (CREATE STATISTICS) cho phép planner nắm bắt: (1) dependencies — country phụ thuộc vào city (Tokyo → JP); (2) ndistinct đa biến — số cặp distinct (country, city); (3) mcv đa biến — tần suất cặp giá trị phổ biến nhất, cặp (VN, Tokyo) cực hiếm.',
    'Tạo: CREATE STATISTICS s_hotel_country_city (dependencies, ndistinct, mcv) ON country, city FROM hotel_search; ANALYZE hotel_search; Sau đó planner dùng MCV đa biến cho (country, city) và dependency để sửa selectivity.',
  ],
  answer: `**Tóm tắt:** Bảng hotel_search 12,5M dòng, thống kê **đã tươi** (last_autoanalyze hôm nay 06:00) nhưng planner ước lượng 123.500 dòng, thực tế chỉ 12 dòng — lệch khoảng **10.291 lần**, chọn Seq Scan 28 giây thay vì Index Scan vài ms. Nguyên nhân: planner **giả định country và city độc lập**, tính selectivity = 0.38 (VN) × 0.026 (Tokyo) = 0.00988. Thực tế "Tokyo" **chỉ xuất hiện khi country=JP** (P(country=VN | city=Tokyo) ≈ 0; chỉ 12 dòng dữ liệu lệch có tổ hợp VN+Tokyo), selectivity thật ≈ 12 / 12,5M ≈ 0,000001. Thiếu **extended statistics** (CREATE STATISTICS) nên planner không biết mối tương quan âm này. Sửa: CREATE STATISTICS s_hotel_country_city (dependencies, ndistinct, mcv) ON country, city FROM hotel_search; ANALYZE hotel_search; planner chuyển sang Index Scan, vài ms.
### Kiến thức nền: Planner giả định độc lập và Extended Statistics
PostgreSQL planner ước lượng selectivity của nhiều điều kiện AND bằng cách **nhân các selectivity đơn lẻ** — đây là giả định **độc lập thống kê**. Nếu P(A) = 0.38, P(B) = 0.026, planner ước lượng P(A AND B) = 0.00988. Nhưng nếu A và B **tương quan âm** (ví dụ: city=Tokyo thì country gần như chắc chắn là JP, không phải VN), P(A AND B) = P(A|B) × P(B) có thể nhỏ hơn rất nhiều so với P(A) × P(B).
**Extended Statistics** (CREATE STATISTICS, PostgreSQL 10+) cho phép ghi nhận:
- **dependencies**: country phụ thuộc vào city (Tokyo → JP là functional dependency: city xác định country) — planner dùng để sửa selectivity điều kiện: đã biết city=Tokyo thì country=VN gần như không xảy ra.
- **ndistinct (multivariate)**: số cặp distinct (country, city) thực tế thay vì nhân n_distinct riêng lẻ (nhân riêng lẻ thổi phồng số cặp khả thi khi hai cột có tương quan).
- **mcv (multivariate)**: Most Common Values của **cặp** (country, city) — planner thấy cặp (VN, Tokyo) vắng mặt trong nhóm phổ biến với tần suất cực thấp thay vì đoán từ MCV đơn lẻ.
Ví dụ đời thường: Bạn dự đoán xác suất "mang ô VÀ trời nắng gắt". Nếu đoán độc lập: P(ô) × P(nắng) sẽ đánh giá quá cao, vì mang ô phụ thuộc trời mưa chứ không phụ thuộc trời nắng (tương quan âm). Extended statistics giống như cho planner biết quan hệ đó.
### Nguyên nhân gốc, từng bước
1. Bảng hotel_search 12,5M dòng. Autovacuum chạy ANALYZE mỗi ngày 06:00 → last_autoanalyze hôm nay, statistics **tươi**.
2. Câu query WHERE country='VN' AND city='Tokyo'. Planner tra pg_stats: country='VN' MCV freq 0.38, city='Tokyo' MCV freq 0.026.
3. Planner **giả định độc lập**: 0.38 × 0.026 ≈ 0.00988 → 123.500 rows. Không tra được MCV đa biến vì **chưa có extended statistics** (artifact 3: 0 rows trong pg_statistic_ext).
4. Thực tế: "Tokyo" chỉ có ở JP → P(VN|Tokyo) ≈ 0. Selectivity thật của cặp ≈ 12 / 12,5M ≈ 0,000001 → chỉ 12 dòng khớp (dữ liệu lệch).
5. Planner chọn Seq Scan vì ước lượng 123.500 rows: Index Scan với chừng đó heap fetch ngẫu nhiên được tính là đắt hơn quét tuần tự cả bảng. Thực tế quét 12,5M rows → 28 giây, trong khi Index Scan cho 12 dòng chỉ mất vài ms.
### Dẫn chứng
- Artifact 1: EXPLAIN Seq Scan rows=123500, actual rows=12, Execution Time 28412.6 ms, Rows Removed by Filter 12,499,988.
- Artifact 2: MCV country VN 0.38, MCV city Tokyo 0.026. Planner nhân 0.38×0.026=0.00988 (123.500 dòng). Thực tế cặp (VN,Tokyo) chỉ 12 dòng lệch, selectivity ≈0,000001 (chênh khoảng 10.291 lần).
- Artifact 3: pg_statistic_ext **0 rows** — chưa có extended statistics cho (country, city).
### Cách sửa
1. Tạo extended statistics bao gồm dependencies, ndistinct, mcv:
~~~sql
CREATE STATISTICS s_hotel_country_city (dependencies, ndistinct, mcv)
ON country, city FROM hotel_search;
ANALYZE hotel_search;
~~~
2. Sau ANALYZE, planner có MCV đa biến và dependency Tokyo → JP: cặp (VN,Tokyo) tần suất cực thấp, P(VN|Tokyo) bị sửa về gần 0. Selectivity ước lượng ≈ 12 dòng — gần thực tế.
3. Kiểm tra lại EXPLAIN: kỳ vọng Index Scan using idx_hotel_search_country_city_checkin, rows≈12, Execution Time vài ms.
4. Theo dõi: alert khi có query estimated rows / actual rows > 100 (hoặc < 0.01) trên bảng lớn.
### Phòng ngừa và monitoring
- Quy tắc: mọi cặp cột thường xuất hiện cùng trong WHERE (country+city, user_id+status, product_id+category) **bắt buộc** có CREATE STATISTICS khi có tương quan.
- Tự động hóa: script quét pg_stats tìm cột có n_distinct nhỏ nhưng thường filter cùng nhau, đề xuất CREATE STATISTICS.
- Alert: estimated_rows vs actual_rows lệch > 100x trong auto_explain log.
- Lưu ý: CREATE STATISTICS chỉ có tác dụng sau ANALYZE. Khi thêm partition mới hoặc bulk load, phải ANALYZE lại.
### Lỗi hay gặp
- Tưởng "ANALYZE xong là xong" — thiếu extended statistics cho cột tương quan.
- Chỉ tạo ndistinct mà thiếu mcv → planner biết số distinct cặp nhưng không biết tần suất cặp phổ biến.
- Tạo extended statistics nhưng quên ANALYZE sau khi tạo → không có hiệu lực.
- Dùng extended statistics trên cột không tương quan → overhead ANALYZE tăng mà không ích gì.
### Trả lời mẫu khi phỏng vấn
"Query WHERE country='VN' AND city='Tokyo' chạy 28 giây Seq Scan, planner ước lượng 123.500 dòng thực tế chỉ 12. Statistics đã tươi (ANALYZE hôm nay 06:00) nhưng planner giả định country và city độc lập, nhân 0.38 × 0.026 = 0.00988. Thực tế Tokyo chỉ có ở JP (P(VN|Tokyo)≈0), selectivity thật ~0,000001. pg_statistic_ext rỗng -> thiếu extended statistics. Tôi tạo CREATE STATISTICS s_hotel_country_city (dependencies, ndistinct, mcv) ON country, city FROM hotel_search; ANALYZE; planner biết cặp (VN,Tokyo) cực hiếm qua MCV đa biến và dependency Tokyo→JP, đổi sang Index Scan vài ms. Dài hạn: cặp cột filter cùng nhau có tương quan bắt buộc có extended statistics, alert estimated/actual lệch > 100x."
> Senior tip: **Thống kê tươi ≠ Planner đúng.** ANALYZE chỉ cập nhật statistics đơn lẻ (per-column). Nếu các cột trong WHERE có tương quan mạnh (country-city, user_id-status, product-category), planner **vẫn đoán sai** vì nó mặc định nhân xác suất độc lập. Extended statistics (CREATE STATISTICS) là "cái kính" cho planner nhìn thấy mối quan hệ giữa các cột. Chi phí: ANALYZE chậm hơn một chút (tính MCV đa biến, dependency), nhưng đổi lại plan đúng cho hàng nghìn query. Luôn nhớ: ANALYZE sau khi CREATE STATISTICS, và monitor estimated vs actual rows.`,
  rubric: [
    'Chỉ đúng nguyên nhân: thống kê đơn lẻ tươi nhưng planner giả định độc lập giữa country và city, nhân selectivity 0.38×0.026=0.00988 (123.500 dòng) thay vì P(VN|Tokyo)≈0; thiếu extended statistics (pg_statistic_ext rỗng)',
    'Dẫn chứng đúng: EXPLAIN rows=123500 actual=12 (lech khoang 10.291 lan), MCV country VN 0.38 city Tokyo 0.026, pg_statistic_ext 0 rows, Execution Time 28412 ms, Rows Removed by Filter 12.499.988',
    'Giải thích đúng cơ chế: planner nhân selectivity đơn lẻ khi AND nhiều cột; extended statistics (dependencies, ndistinct, mcv) cung cấp MCV đa biến và dependency để sửa selectivity',
    'Đề xuất sửa đúng: CREATE STATISTICS (dependencies, ndistinct, mcv) ON country, city + ANALYZE; planner chuyển Index Scan cho ~12 dòng trong vài ms; có alert estimated/actual lệch > 100x',
    'Có phòng ngừa: quy tắc bắt buộc extended statistics cho cặp cột filter chung có tương quan, script tự động đề xuất, lưu ý ANALYZE sau CREATE STATISTICS',
  ],
  tags: ['postgresql','statistics','extended-statistics','create-statistics','dependencies','ndistinct','mcv','planner','correlation','analyze'],
},
{
  id: 'lab-sql-105',
  category: 'sql',
  title: 'Replica bloat và query bị huỷ do primary có transaction mở lâu + hot_standby_feedback=off',
  level: 'senior',
  scenario: `**Bối cảnh.** Hệ thống **FinFlow** (Spring Boot 3.3, PostgreSQL 15.6 trên RDS Multi-AZ, primary db.r6g.xlarge 4 vCPU / 32 GB RAM, **1 read replica** db.r6g.large 2 vCPU / 16 GB RAM). Cấu hình replica: {{hot_standby_feedback = off}} (team chủ động tắt để primary không phải chờ replica khi vacuum — đánh đổi của lựa chọn này sẽ thấy ở phần phân tích). Bảng {{ledger}} lưu sổ cái: **8.200.000 dòng** (~2,1 GB heap + 800 MB index). Giờ cao điểm 09:00–11:00 có **500 giao dịch/giây** ghi vào ledger.
**Triệu chứng (22/11/2026, 10:30).** Báo cáo tài chính trên **read replica** (câu query lớn quét ledger theo tháng) bị huỷ liên tục:
~~~sql
ERROR: canceling statement due to conflict with recovery
DETAIL: User query might have needed to see row versions that must be removed.
~~~
Cùng lúc đó, replica heap ledger phình từ 2,1 GB lên **6,8 GB** trong 2 tiếng. Primary không báo lỗi, p95 ghi bình thường 8 ms. pg_stat_activity trên primary cho thấy một session {{batch-reconcile}} (pid 18421) state **idle in transaction** từ **08:15** (đã 2 giờ 15 phút), gọi external API chậm. Replica pg_stat_database.conflicts tăng mạnh: {{confl_tablespace=0, confl_lock=0, confl_snapshot=1847, confl_bufferpin=0, confl_deadlock=0}}.
**Điều đã thử, không ăn.** Restart replica (hết cancel tạm thời vì chưa có query dài nào đang chạy khi replay bù; khoảng 1 tiếng sau query báo cáo chạy lại thì cancel tiếp và heap lại phình vì transaction trên primary vẫn chưa chết), tăng max_standby_streaming_delay (giảm cancel nhưng replica lag tăng), bật thử hot_standby_feedback=on trên replica (hết cancel nhưng primary vacuum bị trì hoãn theo snapshot của replica nên lag và bloat nặng hơn — team tắt lại).
**Việc bạn có.** Ba artifact: pg_stat_activity primary, pg_stat_database replica, log replica conflict. Hãy giải thích cơ chế gồm hai nửa — transaction mở lâu trên primary và hot_standby_feedback=off — và đề xuất cách sửa.`,
  artifacts: [
    {
      name: 'pg-stat-activity-primary.txt',
      lang: 'text',
      content: `-- 2026-11-22 10:30:15 +07, RDS finflow-primary (PostgreSQL 15.6)
finflow=# SELECT pid, state, now() - xact_start AS xact_age, wait_event_type, wait_event, left(query, 80) AS query
FROM pg_stat_activity WHERE pid = 18421;
   pid   |       state        |   xact_age   | wait_event_type | wait_event |                              query
---------+--------------------+--------------+-----------------+------------+--------------------------------------------------------------
  18421 | idle in transaction | 02:15:12.441 | Client          | ClientRead | BEGIN; SELECT * FROM ledger WHERE batch_id = 20261122 FOR UPDATE
-- Transaction batch-reconcile mo tu 08:15, giu xmin horizon cua PRIMARY 2 gio
-- -> primary khong vacuum duoc dead tuple phat sinh sau moc 08:15.
-- hot_standby_feedback tren replica dang OFF -> primary vacuum theo horizon cua chinh no
-- ma khong cho doi snapshot cua cac query dang chay tren replica.`,
    },
    {
      name: 'pg-stat-database-replica.txt',
      lang: 'text',
      content: `-- 2026-11-22 10:30:20 +07, RDS finflow-replica
finflow=# SELECT datname, confl_tablespace, confl_lock, confl_snapshot, confl_bufferpin, confl_deadlock
FROM pg_stat_database WHERE datname = 'finflow';
  datname | confl_tablespace | confl_lock | confl_snapshot | confl_bufferpin | confl_deadlock
----------+------------------+------------+----------------+-----------------+----------------
  finflow |                0 |          0 |           1847 |               0 |              0
-- confl_snapshot = 1847: 1847 lan query bi cancel vi xung dot voi recovery (snapshot conflict).
-- Day la conflict xay ra KHI hot_standby_feedback = off: primary vacuum cac dead tuple cu hon
-- horizon cua no, WAL vacuum replay tren replica xoa version ma query dang chay tren replica
-- con can nhin thay -> query bi huy.
-- Hai hieu ung dong thoi: dead tuple sau 08:15 bi khoa boi transaction tren primary -> replica
-- khong nhan duoc WAL vacuum cho phan do -> bloat; dead tuple truoc 08:15 vacuum duoc o primary
-- -> replay gay cancel tren replica.`,
    },
    {
      name: 'replica-conflict-log.txt',
      lang: 'text',
      content: `2026-11-22 10:28:11.441 +07 [31208] ERROR:  canceling statement due to conflict with recovery
2026-11-22 10:28:11.441 +07 [31208] DETAIL:  User query might have needed to see row versions that must be removed.
2026-11-22 10:28:11.441 +07 [31208] HINT:  In a moment you should be able to run the command again.
2026-11-22 10:28:11.441 +07 [31208] STATEMENT:  SELECT sum(amount) FROM ledger WHERE created_at >= '2026-11-01' AND created_at < '2026-12-01'
2026-11-22 10:28:45.112 +07 [31209] ERROR:  canceling statement due to conflict with recovery
2026-11-22 10:28:45.112 +07 [31209] STATEMENT:  SELECT count(*) FROM ledger WHERE account_id = 88213 AND status = 'POSTED'
-- Query bao cao tren replica bi cancel lien tuc (confl_snapshot tang 1847 lan trong 2 gio)
-- vi vacuum replay xoa version ma snapshot tren replica con can (feedback=off).
-- Primary transaction mo 2 gio -> dead tuple sau 08:15 tich luy TREN CA HAI PRIMARY VA REPLICA
-- (khong co WAL vacuum cho phan nay).
-- Replica heap ledger: 2.1 GB -> 6.8 GB (bloat vi khong vacuum duoc dead tuple sau 08:15).`,
    },
  ],
  questions: [
    'Giải thích cơ chế gồm hai nửa: (a) transaction idle in transaction 2 giờ trên primary gây bloat ở cả primary và replica thế nào? (b) hot_standby_feedback=off gây cancel query trên replica (confl_snapshot) thế nào? Dẫn chứng từ artifact.',
    'Vì sao restart replica chỉ hết tạm thời? Vì sao bật thử hot_standby_feedback=on thì hết cancel nhưng lag/bloat lại nặng hơn? Tăng max_standby_streaming_delay đánh đổi điều gì?',
    'Bạn sửa thế nào (ngắn hạn: xử lý transaction trên primary; dài hạn: code + cấu hình) để không còn replica bloat và cancel query? So sánh trade-off hot_standby_feedback on vs off.',
  ],
  hints: [
    'Transaction mở lâu trên primary giữ xmin horizon của chính primary: dead tuple phát sinh sau mốc đó không thu hồi được và không sinh WAL vacuum → replica cũng bloat. Nửa cơ chế này không cần đến feedback.',
    'hot_standby_feedback=off nghĩa là primary không chờ snapshot trên replica khi vacuum. Dead tuple cũ hơn được vacuum ở primary; khi WAL đó replay trên replica, nó xóa version mà query báo cáo còn cần → query bị hủy, ghi vào confl_snapshot.',
    'Restart replica: lúc replay bù chưa có query dài đang chạy nên không ai bị hủy; query báo cáo chạy lại với snapshot dần cũ sẽ lại đụng vacuum replay. Transaction trên primary chưa chết nên bloat vẫn tích lũy.',
    'Bật feedback=on: primary trì hoãn vacuum đến khi snapshot trên replica tiến lên → hết cancel, nhưng query báo cáo dài trên replica sẽ chặn vacuum thêm → bloat/lag nặng hơn. Tăng max_standby_streaming_delay: replica chịu chờ lâu hơn trước khi replay WAL xung đột (giảm cancel, tăng lag), quá delay query vẫn bị hủy.',
  ],
  answer: `**Tóm tắt:** Primary có transaction {{batch-reconcile}} (pid 18421) **idle in transaction 2 giờ 15 phút** từ 08:15, giữ **xmin horizon của chính primary**. Primary không vacuum được dead tuple phát sinh sau 08:15 → dead tuple tích lũy trên **cả primary và replica** (replica không nhận WAL vacuum cho phần đó) → heap ledger replica phình 2,1 GB → **6,8 GB**. Replica lại đặt {{hot_standby_feedback = off}} → primary vacuum dead tuple cũ hơn mà **không chờ snapshot trên replica**; WAL vacuum replay trên replica xóa version query báo cáo còn cần → **conflict with recovery** → cancel ({{confl_snapshot}} = 1847). Hai triệu chứng đến từ hai nửa cơ chế khác nhau. Sửa ngắn hạn: kill transaction primary; dài hạn: không gọi external API trong transaction, {{idle_in_transaction_session_timeout}}, và chọn trade-off feedback cho replica báo cáo: bật {{on}} (hết cancel, chấp nhận vacuum bị trì hoãn) hoặc giữ {{off}} + tăng {{max_standby_streaming_delay}} (chấp nhận lag), tốt nhất tách replica chuyên dụng.
### Kiến thức nền: hot_standby_feedback, xmin horizon và vacuum
**hot_standby_feedback = on**: standby định kỳ gửi **xmin horizon** của các query đang chạy trên standby về primary. Primary **trì hoãn vacuum** các tuple version mà standby query có thể còn cần nhìn thấy cho tới khi horizon đó tiến lên. Mục đích chính là **tránh cancel query trên standby do conflict with recovery**. Đổi lại, query dài trên standby sẽ chặn vacuum trên primary.
**hot_standby_feedback = off** (mặc định của PostgreSQL): primary vacuum theo horizon của chính nó, không chờ standby. Vacuum thông thoáng, nhưng khi WAL vacuum replay trên standby xóa version mà query đang chạy còn cần → query bị hủy (ERROR: canceling statement due to conflict with recovery), đếm trong {{pg_stat_database.confl_snapshot}}.
**Transaction mở lâu trên primary** là cơ chế riêng, không liên quan feedback: primary cũng có horizon riêng neo ở transaction sống cũ nhất. Transaction đó giữ horizon đóng băng → dead tuple mới hơn mốc đó không thu hồi được trên primary, và vì không có WAL vacuum cho phần đó, replica cũng tích lũy dead tuple.
Ví dụ đời thường: Primary là kho chính, replica là kho phụ. Feedback on giống kho phụ nhắn "tôi đang xem phiên bản cũ, đừng vứt" và kho chính giữ lại rác (khách kho phụ không bị đuổi ra, đổi lại kho chất rác). Feedback off: kho chính tự dọn theo lịch của mình, khách kho phụ đang xem bản cũ bị mời ra ngoài (cancel). Còn transaction treo trên kho chính là đơn hàng treo khiến kho chính không dọn được rác mới phát sinh ở cả hai kho.
### Nguyên nhân gốc, từng bước
1. **08:15**: Transaction {{batch-reconcile}} (pid 18421) trên primary {{BEGIN; SELECT ... FOR UPDATE}}, rồi gọi external API chậm → **idle in transaction 2 giờ 15 phút**. Giữ xmin horizon của primary đóng băng từ 08:15.
2. Dead tuple phát sinh sau 08:15 (500 giao dịch/giây lúc cao điểm): vacuum trên primary **không thu hồi được** vì chúng chết sau mốc horizon → tích lũy trên primary.
3. Không có record WAL vacuum cho phần sau 08:15 → replica replay các UPDATE/DELETE tạo dead tuple nhưng không nhận lệnh thu hồi → heap ledger replica: 2,1 GB → **6,8 GB** (bloat). Nửa này không liên quan feedback.
4. Replica đặt {{hot_standby_feedback = off}} → primary không chờ snapshot trên replica khi vacuum dead tuple **cũ hơn** (trước 08:15, vacuum được ở primary).
5. Query báo cáo trên replica có snapshot cũ: WAL vacuum replay tới xóa version mà snapshot đó cần nhìn thấy → **conflict with recovery** → cancel. {{pg_stat_database.confl_snapshot}} = 1847, các confl khác = 0.
6. Restart replica: replay bù lúc chưa có query dài đang chạy nên tạm thời không cancel; nhưng transaction trên primary vẫn mở → bloat tiếp tục, và query báo cáo dài chạy lại sẽ lại bị cancel khi vacuum replay đuổi kịp snapshot của nó.
7. Bật thử feedback=on: primary trì hoãn vacuum chờ snapshot replica → hết cancel; nhưng query báo cáo dài giữ horizon của replica cũ → vacuum trên primary bị chặn thêm → lag và bloat nặng hơn, team tắt lại. Tăng {{max_standby_streaming_delay}} cũng giảm cancel bằng cách cho replica chờ lâu hơn trước khi áp WAL xung đột, đổi lại lag tăng; chờ quá delay query vẫn bị hủy.
### Dẫn chứng
- Artifact 1 (primary): pid 18421, state **idle in transaction**, xact_age **02:15:12**, query {{BEGIN; SELECT ... FOR UPDATE}}. Giữ xmin horizon của primary từ 08:15.
- Artifact 2 (replica): {{confl_snapshot = 1847}}, các confl khác = 0. Đây là dấu hiệu **snapshot conflict do feedback=off** (primary vacuum không chờ replica) — không phải do feedback=on.
- Artifact 3: Log replica **ERROR: canceling statement due to conflict with recovery**, heap ledger 2,1 GB → 6,8 GB trong 2 giờ.
### Cách sửa ngắn hạn (trong giờ)
1. **Kill transaction primary**: {{SELECT pg_terminate_backend(18421);}} → transaction rollback, xmin horizon của primary tiến lên. Primary vacuum được dead tuple tích lũy → WAL vacuum → replica replay → bloat giảm dần ở cả hai phía.
2. **Chạy VACUUM (ANALYZE) ledger** trên primary để thu hồi dead tuple tích lũy ngay. Heap file có thể không nhỏ lại ngay (vacuum chỉ đánh dấu không gian trống để tái dùng); theo dõi replica replay hết WAL vacuum thay vì kỳ vọng file co lại tức thì.
3. Trong lúc chờ replay, cân nhắc tạm dừng query báo cáo dài nhất trên replica cho tới khi vacuum replay xong, để không phí tài nguyên vào các query chắc chắn bị hủy.
### Cách sửa dài hạn (code + config)
1. **Không gọi external API trong transaction** (gốc rễ): tách phase — transaction ngắn lock/mark, commit, gọi API, transaction ngắn update kết quả.
2. **idle_in_transaction_session_timeout**: {{ALTER ROLE app_user SET idle_in_transaction_session_timeout = '5min';}} — tự kill transaction mở lâu (cả ở primary lẫn các session), cắt đứt cả hai nửa cơ chế.
3. **statement_timeout** cho batch job: tránh query treo vô thời hạn.
4. **Chọn cấu hình feedback cho replica báo cáo** chạy query lớn và dài (đặt bằng RDS parameter group của replica, không dùng ALTER SYSTEM trên RDS):
~~~sql
-- Dat trong parameter group cua replica roi apply/reload theo quy trinh RDS:
hot_standby_feedback = on
-- kem max_standby_streaming_delay / max_standby_archive_delay phu hop (vi du 30s)
~~~
   Trade-off đúng chiều: **on** → primary trì hoãn vacuum chờ snapshot replica → query không bị cancel, đổi lại vacuum chậm, bloat/lag tăng nếu query dài bất tận. **off + max_standby_streaming_delay lớn** → vacuum thông thoáng, replica trì hoãn replay WAL xung đột tối đa chừng đó giây để query kịp xong (lag tăng), quá delay query vẫn bị hủy (confl_snapshot tăng).
5. **Tách replica**: 1 replica OLTP (query ngắn, feedback=off, vacuum thông thoáng, cancel hiếm vì query kết thúc nhanh), 1 replica báo cáo (query dài, feedback=on kèm delay có đặt trước, chấp nhận vacuum bị trì hoãn theo nhịp báo cáo).
6. **Monitoring**: alert khi pg_stat_activity state='idle in transaction' > 5 phút; alert pg_stat_database.confl_snapshot tăng; alert heap size tăng > 50% baseline.
### Phòng ngừa
- Quy tắc review: **không bao giờ** gọi external I/O (HTTP, gRPC, message queue) bên trong @Transactional.
- Test chaos: ép transaction mở 10 phút trên primary đồng thời chạy query dài trên replica với feedback=off, quan sát bloat và confl_snapshot.
- Đặt {{idle_in_transaction_session_timeout}} ở cấp role/user, không chỉ session.
- Theo dõi {{pg_stat_replication}} trên primary: write_lag, flush_lag, replay_lag; alert replay_lag > 30s.
### Lỗi hay gặp
- Hiểu ngược feedback: tưởng on gây cancel — thực tế on **ngăn** cancel bằng cách trì hoãn vacuum; off mới gây snapshot conflict khi vacuum replay.
- Gộp bloat và cancel thành một lần vacuum: bloat đến từ dead tuple sau horizon của transaction trên primary (không vacuum được), cancel đến từ dead tuple cũ hơn được vacuum và replay đụng snapshot replica.
- Restart replica mà không kill transaction trên primary → hết cancel tạm thời rồi quay lại, bloat vẫn tích lũy.
- Bật feedback on cho replica có query dài vô hạn mà không đặt timeout/governance cho query trên replica → primary vacuum bị chặn bởi chính replica.
- Tăng max_standby_streaming_delay mà không theo dõi lag → lag phình âm thầm.
### Trả lời mẫu khi phỏng vấn
"Primary có transaction batch-reconcile idle in transaction 2 tiếng từ 08:15, giữ xmin horizon của primary nên không vacuum được dead tuple phát sinh sau mốc đó. Không có WAL vacuum cho phần này nên replica cũng bloat, heap ledger 2.1 GB lên 6.8 GB. Nửa thứ hai: replica đặt hot_standby_feedback=off nên primary vacuum dead tuple cũ mà không chờ snapshot trên replica; WAL đó replay trên replica xóa version query báo cáo còn cần nên query bị cancel 'conflict with recovery', confl_snapshot=1847. Restart replica chỉ hết tạm vì chưa có query dài lúc replay bù và transaction primary vẫn mở. Bật feedback on thì hết cancel nhưng primary phải trì hoãn vacuum theo replica nên lag và bloat nặng hơn; tăng max_standby_streaming_delay cũng giảm cancel bằng cách tăng lag. Sửa: kill transaction primary, VACUUM, idle_in_transaction_session_timeout=5min, không gọi external API trong transaction, và với replica báo cáo thì bật feedback on hoặc tách replica chuyên dụng kèm delay có đặt trước. Monitoring: alert idle in transaction > 5p, confl_snapshot tăng, heap size tăng > 50%."
> Senior tip: **hot_standby_feedback là con dao hai lưỡi, và phải nhớ đúng chiều của nó**. Off: vacuum tự do nhưng query trên replica bị cancel khi vacuum replay đụng snapshot (confl_snapshot). On: hết cancel vì primary trì hoãn vacuum chờ replica, đổi lại query dài trên replica chặn vacuum gây bloat. Tách bạch với cả hai là transaction mở lâu trên primary: nó đóng băng horizon của chính primary và gây bloat ở cả hai phía bất kể feedback on hay off. Gốc rễ chung: không để transaction/query nào giữ horizon quá lâu ở bất kỳ phía nào — đặt idle_in_transaction_session_timeout và governance cho query báo cáo dài, rồi mới chọn feedback theo loại replica.`,
  rubric: [
    'Giải thích đúng cơ chế hai nửa: transaction idle in transaction 2h trên primary giữ horizon của primary -> không vacuum dead tuple sau 08:15 -> bloat ca hai phia (khong co WAL vacuum); feedback=off -> primary vacuum dead tuple cu hon khong cho replica -> replay xoa version snapshot replica can -> confl_snapshot cancel query',
    'Dẫn chứng đúng: primary pid 18421 idle in transaction 02:15:12; replica confl_snapshot=1847 (chi co snapshot conflict — dau hieu feedback=off); heap ledger 2.1 GB -> 6.8 GB; log cancel "conflict with recovery"',
    'Giải thích đúng restart replica chi tam thoi (chua co query dai luc replay bu, transaction primary van mo), bat feedback=on het cancel nhung chan vacuum gay lag/bloat nang hon, tang max_standby_streaming_delay giam cancel doi lai lag',
    'Đề xuất sửa đúng: kill transaction primary, VACUUM, idle_in_transaction_session_timeout, khong goi external API trong transaction; dai han chon feedback dung chieu cho replica bao cao (on, hoac off kem delay lon) hoac tach replica, neu ro trade-off lag/bloat vs cancel',
    'Có phòng ngừa: quy tắc review khong goi I/O trong transaction, chaos test, idle_in_transaction_session_timeout o cap role, monitoring confl_snapshot va heap size',
  ],
  tags: ['postgresql','hot-standby-feedback','replica','bloat','idle-in-transaction','conflict-with-recovery','confl-snapshot','vacuum','read-replica'],
},
{
  id: 'lab-sql-106',
  category: 'sql',
  title: 'Merchant lớn mới onboarding làm lệch phân bố: thống kê 3 ngày tuổi vẫn sai, planner ước 54 dòng thực tế 61.236',
  level: 'senior',
  scenario: `**Bối cảnh.** Sàn thương mại điện tử **MallHub** chạy {{reporting-service}} (Spring Boot 3.3, PostgreSQL 15.6 trên RDS, 8 vCPU / 64 GB RAM). Bảng {{merchant_order}} lưu đơn hàng theo thương nhân (merchant): **9.200.000 dòng** sau 18 tháng (09/2024–02/2026, ~2,4 GB heap), cột {{merchant_id}} có 4.859 giá trị khác nhau. Bảng {{sales_region}} chỉ có **18 dòng** (18 khu vực bán hàng). Báo cáo "Doanh thu theo khu vực của một merchant" (lọc {{merchant_id}} và tháng 02/2026) chạy mỗi sáng 08:00.

**Điểm đặc biệt.** Đêm 09/03/2026, merchant **7731** (một chuỗi siêu thị lớn) chính thức lên sàn: job onboarding {{backfill}} 61.236 đơn tháng 02/2026 của merchant này vào {{merchant_order}}, kèm 637.176 dòng sửa dữ liệu cũ của các merchant khác — tổng cộng **698.412 dòng** thay đổi trong đêm đó. DBA kiểm tra và thấy {{last_autoanalyze}} của bảng là 08/03 — thống kê chỉ mới 3 ngày tuổi, "chắc chắn không phải lỗi thống kê cũ".

**Triệu chứng (14/03/2026, 08:00).** Báo cáo mất **61 giây** thay vì ~2 giây như các merchant khác. EXPLAIN ANALYZE cho thấy planner ước lượng kết quả join chỉ **54 dòng** nhưng thực tế **61.236 dòng**, và chọn Nested Loop. CPU RDS chạm 70% trong lúc báo cáo chạy.

**Điều đã thử, không ăn.** Thêm index trên {{(merchant_id, created_at)}} (đã có sẵn {{idx_merchant_order_merchant_created}}), tăng {{work_mem}} lên 512 MB, chạy lại báo cáo lúc 09:00 — plan vẫn Nested Loop, vẫn 60 giây.

**Việc bạn có.** Ba artifact: EXPLAIN ANALYZE lúc 08:00, {{pg_stats}} của cột {{merchant_id}}, và {{pg_stat_user_tables}} kèm cấu hình autovacuum_analyze. Hãy giải thích vì sao thống kê "tươi" 3 ngày vẫn khiến planner đoán sai nặng như vậy, và đề xuất cách sửa.`,
  artifacts: [
    {
      name: 'explain-merchant-report.txt',
      lang: 'text',
      content: `-- 2026-03-14 08:00:42 +07, RDS mallhub-reporting-primary (PostgreSQL 15.6)
mall=# EXPLAIN (ANALYZE, BUFFERS)
SELECT r.name, count(*) AS orders, sum(o.amount) AS revenue
FROM sales_region r
JOIN merchant_order o ON o.region_id = r.id
WHERE o.merchant_id = 7731
  AND o.created_at >= '2026-02-01' AND o.created_at < '2026-03-01'
GROUP BY r.name;
                                                              QUERY PLAN
------------------------------------------------------------------------------------------------------------------------------------
 HashAggregate  (cost=312.55..312.64 rows=18 width=40) (actual time=61248.2..61248.9 rows=18 loops=1)
   Group Key: r.name
   ->  Nested Loop  (cost=0.43..198.71 rows=54 width=48) (actual time=0.104..59881.6 rows=61236 loops=1)
         ->  Seq Scan on sales_region r  (cost=0.00..1.15 rows=18 width=32) (actual time=0.009..0.021 rows=18 loops=1)
         ->  Index Scan using idx_merchant_order_merchant_created on merchant_order o  (cost=0.43..0.92 rows=3 width=16) (actual time=0.045..3324.4 rows=3402 loops=18)
               Index Cond: ((merchant_id = 7731) AND (created_at >= '2026-02-01'::timestamp without time zone) AND (created_at < '2026-03-01'::timestamp without time zone) AND (region_id = r.id))
               Buffers: shared hit=1482116 read=18442
 Planning Time: 0.318 ms
 Execution Time: 61248.9 ms
(10 rows)

Time: 61249.5 ms
`,
    },
    {
      name: 'pg-stats-merchant.txt',
      lang: 'text',
      content: `-- 2026-03-14 08:06 +07, RDS mallhub-reporting-primary (PostgreSQL 15.6)
mall=# SELECT attname, n_distinct, most_common_vals, most_common_freqs, null_frac
FROM pg_stats WHERE tablename = 'merchant_order' AND attname = 'merchant_id';
   attname   | n_distinct | most_common_vals                     | most_common_freqs
-------------+------------+--------------------------------------+-------------------
 merchant_id |       4859 | {1042,2210,3355,778,9012,4471,...}    | {0.381,0.173,0.064,0.008,0.002,0.001,...}
(1 row)
-- 100 giá trị MCV (most common values) đầu tiên cộng lại chiếm khoảng 0.630 tần suất.
-- Merchant 7731 KHÔNG nằm trong MCV: trước đêm 09/03, merchant này có đúng 0 dòng trong bảng.
-- Với giá trị ngoài MCV, planner dùng tần suất mặc định đồng đều:
--   (1 - 0.630) / (4859 - 100) = 0.0000777
-- Ước lượng số dòng của merchant 7731 trên toàn bảng: 0.0000777 x 9.200.000 = 715 dòng.
-- Nhân tiếp tỉ lệ tháng 02/2026 từ histogram của created_at (khoảng 0.0556): 715 x 0.0556 = 40 dòng.
-- Chia cho 18 khu vực ở bước join: khoảng 2,2 -> planner làm tròn thành rows=3 mỗi vòng lặp, tổng rows=54.
-- Thực tế: merchant 7731 có 61.236 dòng trong tháng 02/2026, tức 3.402 dòng mỗi khu vực (61.236 / 18).
`,
    },
    {
      name: 'pg-stat-tables-autovacuum.txt',
      lang: 'text',
      content: `-- 2026-03-14 08:10 +07, RDS mallhub-reporting-primary (PostgreSQL 15.6)
mall=# SELECT relname, n_live_tup, n_dead_tup, last_vacuum, last_analyze, last_autoanalyze
FROM pg_stat_user_tables WHERE relname IN ('merchant_order','sales_region');
   relname      | n_live_tup | n_dead_tup |      last_vacuum       |      last_analyze      | last_autoanalyze
----------------+------------+------------+------------------------+------------------------+------------------------
 merchant_order |    9200000 |      41208 | 2026-03-14 03:05:11+07 |                        | 2026-03-08 02:10:44+07
 sales_region   |           18 |          0 | 2026-03-14 03:05:09+07 |                        | 2026-03-14 07:58:02+07
(2 rows)

mall=# SHOW autovacuum_analyze_scale_factor;
 autovacuum_analyze_scale_factor
---------------------------------
 0.1
mall=# SHOW autovacuum_analyze_threshold;
 autovacuum_analyze_threshold
------------------------------
 50
-- Ngưỡng autoanalyze mặc định = 50 + 0.1 x 9.200.000 = 920.050 dòng thay đổi (tính trên TOÀN BẢNG).
-- Đêm 09/03 job onboarding thay đổi 698.412 dòng = 7,6% bảng -> CHƯA chạm ngưỡng -> không có autoanalyze.
-- Vì vậy last_autoanalyze dừng ở 08/03, trước khi merchant 7731 xuất hiện.
`,
    },
  ],
  questions: [
    'Vì sao thống kê chỉ 3 ngày tuổi (last_autoanalyze 08/03) vẫn khiến planner ước lượng 54 dòng trong khi thực tế 61.236 dòng? Dẫn chứng từ artifact.',
    'Vì sao autoanalyze đã không tự chạy sau đêm backfill 698.412 dòng? Ngưỡng được tính theo cái gì?',
    'Bạn sẽ sửa thế nào (ngắn hạn và dài hạn) để plan đúng và không tái diễn khi có merchant lớn tiếp theo onboarding?',
  ],
  hints: [
    'Nhìn pg_stats: merchant 7731 vắng mặt trong danh sách MCV; với giá trị ngoài MCV, planner lấy tần suất mặc định (1 - tổng tần suất MCV) / (n_distinct - số MCV) rồi nhân với số dòng.',
    'Ngưỡng autoanalyze = autovacuum_analyze_threshold + autovacuum_analyze_scale_factor × reltuples, tính theo tổng số dòng INSERT/UPDATE/DELETE trên toàn bảng — không tính theo từng giá trị trong cột.',
    'Sửa ngắn hạn: ANALYZE merchant_order ngay rồi kiểm tra lại EXPLAIN. Sửa dài hạn: giảm scale factor riêng cho bảng này, tăng statistics target cho cột merchant_id, và đưa ANALYZE vào runbook onboarding/backfill.',
  ],
  answer: `**Tóm tắt:** Thống kê của {{merchant_order}} được cập nhật ngày 08/03, nhưng merchant 7731 chỉ xuất hiện trong đêm backfill 09/03 — sau lần ANALYZE đó. Đêm backfill thay đổi 698.412 dòng (7,6% bảng), chưa chạm ngưỡng autoanalyze mặc định 920.050 dòng (50 + 0,1 × 9.200.000), nên thống kê không được làm mới. Trong thống kê cũ, merchant 7731 không có dòng nào nên vắng mặt trong danh sách MCV; planner gán cho nó tần suất mặc định đồng đều 0,0000777, ước lượng toàn bộ merchant chỉ 715 dòng (thực tế tháng 02 đã 61.236 dòng) và chọn Nested Loop với 18 vòng Index Scan nặng (3.402 dòng/vòng) → 61 giây. Sửa ngay bằng ANALYZE; sửa gốc bằng scale factor riêng cho bảng, statistics target cao hơn cho cột {{merchant_id}}, và ANALYZE bắt buộc sau mỗi đợt backfill/onboarding.

### Kiến thức nền: planner "đoán" số dòng bằng thống kê thế nào
PostgreSQL không đếm thật trước khi chạy; nó **ước lượng** số dòng thỏa điều kiện WHERE bằng thống kê lưu trong {{pg_statistic}} (được ANALYZE/autovacuum cập nhật). Với cột {{merchant_id}}, thống kê gồm: {{n_distinct}} (số giá trị khác nhau), danh sách **MCV — most common values** (các giá trị phổ biến nhất kèm tần suất), và histogram. Ví dụ đời thường: MCV giống sổ "điểm danh các khách quen" — planner biết khách quen chiếm bao nhiêu phần trăm; khách lạ không có trong sổ thì bị coi là "chắc cũng như bao người khác".

Ba bước planner tính cho merchant 7731 (artifact 2): (1) giá trị nằm ngoài MCV → tần suất mặc định = (1 − 0,630) / (4859 − 100) ≈ 0,0000777; (2) nhân tổng số dòng 9.200.000 → ước lượng 715 dòng cho merchant trên toàn bảng; (3) nhân tỉ lệ tháng 02 từ histogram (0,0556) → khoảng 40 dòng, chia 18 khu vực → {{rows=3}} mỗi vòng Nested Loop, tổng {{rows=54}}. Ước lượng sai nhỏ ở đầu bị khuếch đại qua phép join: thực tế mỗi vòng Index Scan trả 3.402 dòng (lệch hơn 1.100 lần), tổng thời gian 61.248,9 ms.

### Nguyên nhân gốc, từng bước
1. **Phân bố dữ liệu bị lệch đột ngột**: trước 09/03 merchant 7731 có 0 dòng; sau backfill, riêng tháng 02 đã 61.236 dòng — chiếm 12% số dòng tháng 02 (61.236 / khoảng 511.000). Đây không phải tăng trưởng đều, mà là một giá trị mới cực lớn xuất hiện sau một đêm.
2. **Autoanalyze không kích hoạt vì ngưỡng tính theo toàn bảng**: ngưỡng = 50 + 0,1 × 9.200.000 = 920.050 dòng thay đổi. Đêm backfill thay đổi 698.412 dòng = 7,6% — dưới ngưỡng 10% nên không có đợt autoanalyze nào chạy ({{last_autoanalyze}} dừng ở 08/03). Lưu ý quan trọng: ngưỡng đếm **tổng** INSERT/UPDATE/DELETE, không hề biết rằng 61.236 dòng trong số đó đều thuộc về **một giá trị duy nhất** vừa xuất hiện.
3. **Giá trị ngoài MCV bị ước lượng mặc định**: trong thống kê ngày 08/03, merchant 7731 chưa tồn tại nên không có trong MCV. Planner buộc phải dùng tần suất mặc định cho "giá trị lạ", thấp hơn thực tế hơn 85 lần ở tầng merchant (715 dòng ước lượng cho toàn bộ merchant, so với 61.236 dòng thực tế của riêng tháng 02) → chọn Nested Loop (hợp lý nếu inner chỉ vài dòng) → thảm hoạ khi inner trả 3.402 dòng × 18 vòng.

### Dẫn chứng
- Artifact 1: Nested Loop {{rows=54}} nhưng {{actual rows=61236}}; Index Scan inner {{rows=3}} mỗi vòng nhưng thực tế 3.402 dòng × 18 vòng; Execution Time 61248.9 ms; Buffers shared hit=1482116.
- Artifact 2: {{n_distinct = 4859}}, MCV đầu là 1042 (0.381), 2210 (0.173), 3355 (0.064); merchant 7731 vắng mặt; phép tính tần suất mặc định 0,0000777 → 715 dòng → 40 dòng/tháng → rows=3 khớp đúng plan.
- Artifact 3: {{last_autoanalyze = 2026-03-08}} (trước đêm backfill 09/03), ngưỡng autoanalyze 920.050 dòng trong khi backfill chỉ 698.412 dòng (7,6%).

### Cách sửa ngắn hạn
- Chạy ngay {{ANALYZE merchant_order;}} — thống kê sẽ ghi nhận merchant 7731 (vào nhóm MCV vì tần suất lớn), planner ước lượng lại khoảng 61 nghìn dòng và chuyển sang Hash Join + HashAggregate, báo cáo về khoảng 2 giây. Kiểm tra bằng EXPLAIN ANALYZE lại cùng câu lệnh trước khi tuyên bố xong.
- Không dùng {{SET enable_nestloop = off}} làm cách sửa chính: đó chỉ ép planner bỏ qua một thuật toán join cho một phiên, không sửa thống kê và sẽ âm thầm phá các query khác vốn hợp với Nested Loop.

### Cách sửa dài hạn
- Giảm ngưỡng riêng cho bảng lớn hay biến động phân bố: {{ALTER TABLE merchant_order SET (autovacuum_analyze_scale_factor = 0.02, autovacuum_analyze_threshold = 50000);}} → ngưỡng ≈ 50.000 + 0,02 × 9.200.000 = 234.000 dòng (2,5%), đợt backfill 698 nghìn dòng chắc chắn kích hoạt autoanalyze.
- Tăng độ phân giải thống kê cho cột khóa phân tích: {{ALTER TABLE merchant_order ALTER COLUMN merchant_id SET STATISTICS 1000;}} rồi ANALYZE — ANALYZE lấy mẫu 300 × 1000 = 300.000 dòng thay vì 30.000 (mặc định 300 × 100), danh sách MCV phình lên 1.000 giá trị nên các merchant hạng trung cũng được ước lượng riêng thay vì dùng tần suất mặc định.
- Đưa ANALYZE thành bước bắt buộc trong runbook onboarding/backfill (ngay sau khi nạp dữ liệu xong, trước khi mở traffic báo cáo cho merchant mới).
- Giám sát: lấy mẫu EXPLAIN (ANALYZE) của các báo cáo trọng yếu bằng auto_explain, cảnh báo khi tỉ lệ ước lượng/thực tế lệch quá 20 lần — dấu hiệu thống kê không theo kịp phân bố mới.

### Phòng ngừa
- Mọi đợt nạp dữ liệu lớn (backfill, onboarding merchant lớn, migration đổi giá trị hàng loạt) phải kèm ANALYZE tường minh; đừng tin chắc chắn vào autoanalyze tự chạy.
- Bảng trên 1 triệu dòng: đặt scale factor riêng (0,02–0,05) thay vì mặc định 0,1.
- Cột dùng để lọc báo cáo mà có giá trị mới xuất hiện với tần suất lớn: kiểm tra MCV sau mỗi đợt nạp lớn.
- Quy tắc review: thay đổi dữ liệu hàng loạt phải nêu rõ "đã ANALYZE chưa, plan đã kiểm tra bằng dữ liệu production chưa".

### Lỗi hay gặp
- Thấy thống kê "mới 3 ngày" nên kết luận không phải lỗi thống kê — vấn đề không nằm ở tuổi của thống kê mà ở việc **phân bố thay đổi sau lần ANALYZE đó**.
- Thêm index hoặc tăng work_mem: index đã có và được dùng; lỗi nằm ở ước lượng số dòng, không phải ở khả năng tra cứu.
- Nghĩ rằng ngưỡng autoanalyze sẽ tự kích hoạt vì "đã nạp gần 700 nghìn dòng" — với bảng 9,2 triệu dòng, 7,6% vẫn dưới ngưỡng mặc định 10%.
- Chỉ chạy ANALYZE một lần rồi xong: merchant tiếp theo onboarding sẽ tái diễn nếu không sửa ngưỡng và runbook.

### Trả lời mẫu khi phỏng vấn
"Báo cáo merchant 7731 tháng 2 chạy 61 giây thay vì 2 giây. EXPLAIN ANALYZE cho thấy planner ước lượng join 54 dòng nhưng thực tế 61.236 dòng, nên chọn Nested Loop với 18 vòng Index Scan, mỗi vòng 3.402 dòng. Tôi kiểm tra pg_stats: thống kê mới 3 ngày, last_autoanalyze ngày 8/3, nhưng merchant 7731 chỉ lên sàn đêm 9/3 với 61.236 đơn tháng 2 được backfill. Đêm đó thay đổi 698 nghìn dòng, tức 7,6 phần trăm bảng, trong khi ngưỡng autoanalyze mặc định là 50 cộng 0,1 nhân 9,2 triệu bằng 920 nghìn dòng, nên autoanalyze không chạy. Trong thống kê cũ merchant này chưa tồn tại, không có trong danh sách MCV, planner gán tần suất mặc định đồng đều 0,0000777 nên ước lượng chỉ 715 dòng cho toàn merchant. Sửa ngay bằng ANALYZE merchant_order, plan chuyển Hash Join và báo cáo về khoảng 2 giây. Dài hạn tôi đặt scale factor riêng 0,02 tức ngưỡng 234 nghìn dòng, tăng statistics target của merchant_id lên 1000 để MCV chứa 1000 giá trị, và đưa ANALYZE vào runbook onboarding sau mỗi đợt backfill. Tôi cũng đặt cảnh báo khi tỉ lệ rows ước lượng và thực tế lệch quá 20 lần."

> Senior tip: **Tuổi của thống kê không nói lên độ đúng của nó — phân bố mới so với lần ANALYZE gần nhất mới là chuyện đáng lo.** Autoanalyze chỉ nhìn tổng số dòng thay đổi trên cả bảng, hoàn toàn mù với việc một giá trị duy nhất vừa phình từ 0 lên 12% lưu lượng tháng. Với bảng lớn, scale factor mặc định 0,1 là quá trơ: hãy đặt 0,02 riêng cho bảng nóng, tăng statistics target cho các cột hay lọc báo cáo, và tập thói quen ANALYZE ngay sau mọi đợt backfill. Một câu ANALYZE tốn vài giây nhưng cứu được 60 giây báo cáo mỗi sáng — và cứu cả niềm tin của người dùng vào hệ thống báo cáo.`,
  rubric: [
    'Chỉ đúng nguyên nhân: merchant 7731 xuất hiện sau lần ANALYZE 08/03 (0 dòng trước đó, 61.236 dòng sau backfill), vắng mặt trong MCV nên planner dùng tần suất mặc định 0,0000777 ước lượng 715 dòng thay vì 61.236, chọn Nested Loop',
    'Dẫn chứng đúng: Nested Loop rows=54 actual 61236, Index Scan rows=3 actual 3402 loops=18, Execution Time 61248.9 ms, last_autoanalyze 2026-03-08, ngưỡng autoanalyze 920.050 dòng so với backfill 698.412 dòng (7,6%)',
    'Giải thích đúng cơ chế: ngưỡng autoanalyze tính theo tổng dòng thay đổi trên toàn bảng (threshold + scale_factor × n_live_tup), không theo từng giá trị; giá trị ngoài MCV dùng tần suất mặc định (1 − tổng MCV)/(n_distinct − số MCV)',
    'Đề xuất sửa đúng: ANALYZE merchant_order ngay (plan về Hash Join ~2 giây); dài hạn đặt autovacuum_analyze_scale_factor riêng 0.02/threshold 50000, SET STATISTICS 1000 cho merchant_id + ANALYZE, ANALYZE bắt buộc trong runbook onboarding/backfill',
    'Có phòng ngừa: giám sát tỉ lệ estimated/actual rows lệch > 20 lần bằng auto_explain, thói quen ANALYZE sau nạp hàng loạt, không lạm dụng enable_nestloop=off làm cách sửa gốc',
  ],
  tags: ['postgresql', 'statistics', 'analyze', 'autovacuum', 'mcv', 'planner', 'nested-loop', 'skew', 'backfill'],
},
{
  id: 'lab-sql-107',
  category: 'sql',
  title: 'Job JDBC thủ công nuốt exception làm rò connection và transaction chưa đóng: pool cạn dần, bảng invoice phình 9 ngày',
  level: 'senior',
  scenario: `**Bối cảnh.** Hệ thống hoá đơn điện tử **BillViet** chạy {{order-service}} (Spring Boot 3.3, Java 17, PostgreSQL 15.6 trên RDS, 8 vCPU / 64 GB RAM). Bảng {{invoice}} có **6.400.000 dòng sống** (~1,6 GB), cột {{status}} cập nhật liên tục (ISSUED → SENT → PAID) nên mỗi ngày sinh khoảng 1.900.000 dead tuple — tức dòng cũ đã bị thay thế (dead tuple: bản ghi cũ không còn ai dùng, chờ VACUUM thu hồi). Job {{InvoiceReconcileJob}} (@Scheduled, chạy 02:00 hằng đêm) đối soát 80.000 hoá đơn trong **một transaction JDBC thủ công dài** (mượn connection từ HikariCP — pool kết nối dùng lại, tối đa 32 connection).

**Triệu chứng (16/12/2026).** Ba dấu hiệu cùng xuất hiện: (1) heap của {{invoice}} phình từ 1,6 GB lên **5,9 GB** trong 9 ngày, {{n_dead_tup}} leo lên 17,1 triệu, câu lọc theo {{status}} chậm dần; VACUUM vẫn chạy mỗi đêm nhưng log ghi "0 removable" cho phần lớn số dòng chết. (2) Từ 07/12, log HikariCP ghi "Apparent connection leak detected" mỗi đêm nhưng team tưởng pool hơi nhỏ. (3) Sáng 16/12 giờ cao điểm, API bắt đầu lỗi {{Connection is not available, request timed out}} dù traffic không tăng và CPU RDS chỉ 18%.

**Việc bạn có.** Ba artifact: {{pg_stat_activity}} lúc 11:40 ngày 16/12, log ứng dụng từ đêm 07/12 và sáng 16/12, đoạn code rút gọn của job. Hãy chỉ ra một cơ chế chung giải thích cả ba triệu chứng và đề xuất cách sửa.`,
  artifacts: [
    {
      name: 'pg-stat-activity.txt',
      lang: 'text',
      content: `-- 2026-12-16 11:40:05 +07, RDS billviet-primary (PostgreSQL 15.6)
bill=# SELECT count(*) FROM pg_stat_activity WHERE state LIKE 'idle in transaction%';
 count
-------
    14
(1 row)

bill=# SELECT pid, backend_start, xact_start, state, wait_event_type, wait_event, left(query, 66) AS last_query
FROM pg_stat_activity WHERE state LIKE 'idle in transaction%' ORDER BY xact_start LIMIT 6;
   pid   |     backend_start      |       xact_start       |       state        | wait_event_type | wait_event  | last_query
---------+------------------------+------------------------+--------------------+------------+-------------+--------------------------------------------------------------
   41208 | 2026-12-06 09:15:02+07 | 2026-12-07 02:00:11+07 | idle in transaction (aborted) | Client      | ClientRead  | UPDATE invoice SET status = 'PAID' WHERE id = 88412031
   41215 | 2026-12-06 09:15:02+07 | 2026-12-08 02:00:09+07 | idle in transaction (aborted) | Client      | ClientRead  | UPDATE invoice SET status = 'PAID' WHERE id = 88412044
   41222 | 2026-12-06 09:15:02+07 | 2026-12-09 02:00:13+07 | idle in transaction (aborted) | Client      | ClientRead  | UPDATE invoice SET status = 'PAID' WHERE id = 88412057
   41231 | 2026-12-06 09:15:02+07 | 2026-12-11 02:00:08+07 | idle in transaction (aborted) | Client      | ClientRead  | UPDATE invoice SET status = 'PAID' WHERE id = 88412083
   41244 | 2026-12-06 09:15:02+07 | 2026-12-13 02:00:10+07 | idle in transaction (aborted) | Client      | ClientRead  | UPDATE invoice SET status = 'PAID' WHERE id = 88412096
   41257 | 2026-12-06 09:15:02+07 | 2026-12-15 02:00:12+07 | idle in transaction (aborted) | Client      | ClientRead  | UPDATE invoice SET status = 'PAID' WHERE id = 88412118
(6 rows)
-- 14 phiên idle in transaction, xact_start rải đều vào 02:00 các đêm 07/12 -> 15/12 (giờ job chạy).
-- backend_start đều là 06/12 09:15 (pool khởi tạo lúc deploy) -> các connection này thuộc pool của order-service.
-- Phiên cũ nhất giữ transaction từ 07/12 02:00: xmin horizon bị đóng băng 9 ngày.
`,
    },
    {
      name: 'app-log.txt',
      lang: 'text',
      content: `2026-12-07 02:00:07.214 INFO  [scheduling-1] c.b.i.InvoiceReconcileJob : bắt đầu đối soát 80.000 hoá đơn
2026-12-07 05:41:52.903 ERROR [scheduling-1] c.b.i.InvoiceReconcileJob : đối soát lỗi: ERROR: deadlock detected
2026-12-07 05:41:52.904 ERROR [scheduling-1] c.b.i.InvoiceReconcileJob : ghi log và bỏ qua lỗi, job kết thúc
2026-12-07 05:42:53.101 WARN  [scheduling-1] com.zaxxer.hikari.pool.HikariPool : order-service - Apparent connection leak detected:
2026-12-07 05:42:53.101 WARN  [scheduling-1] com.zaxxer.hikari.pool.HikariPool :     at c.b.i.InvoiceReconcileJob.reconcile(InvoiceReconcileJob.java:112)
... (cùng cảnh báo này lặp lại mỗi đêm từ 07/12 tới 15/12) ...
2026-12-16 09:03:18.442 ERROR [http-nio-8080-exec-31] c.b.i.InvoiceController : Connection is not available, request timed out after 30000ms
2026-12-16 09:03:18.445 WARN  [http-nio-8080-exec-31] com.zaxxer.hikari.pool.HikariPool : order-service - Connection leak detection triggered (active=29, idle=0, waiting=41)
`,
    },
    {
      name: 'job-code.txt',
      lang: 'text',
      content: `// InvoiceReconcileJob.java — trích đoạn cốt lõi (giữ nguyên cấu trúc lỗi)
Connection conn = dataSource.getConnection();   // mượn connection từ HikariCP pool
conn.setAutoCommit(false);                       // bắt đầu transaction thủ công
try {
    List<Long> ids = queryPendingInvoices(conn, 80000);
    for (Long id : ids) {
        updatePaid(conn, id);                    // UPDATE invoice SET status='PAID' WHERE id=?
    }
    conn.commit();
    conn.close();                                // LỖI 1: close() chỉ nằm trong try,
} catch (SQLException e) {                       //        sau commit — exception thì không tới được
    log.error("đối soát lỗi: bỏ qua, job kết thúc", e);
    // LỖI 2: không rollback -> transaction (đã aborted vì deadlock) vẫn mở trên connection;
    // LỖI 3: không close() -> connection không bao giờ được trả lại pool.
}
// Không có finally nào cả.
`,
    },
  ],
  questions: [
    'Một cơ chế duy nhất nào giải thích cả ba triệu chứng (invoice phình 5,9 GB dù VACUUM chạy mỗi đêm, cảnh báo leak từ 07/12, pool cạn sáng 16/12)? Dẫn chứng từ artifact.',
    'Vì sao VACUUM ghi "0 removable" cho phần lớn dead tuple trong khi vẫn chạy mỗi đêm? Liên hệ cơ chế MVCC và xmin horizon.',
    'Bạn sẽ sửa thế nào: ngắn hạn trong giờ (gồm cả việc khôi phục pool), dài hạn ở code và cấu hình (kể cả vai trò của idle_in_transaction_session_timeout)?',
  ],
  hints: [
    'Nhìn pg_stat_activity: 14 phiên idle in transaction có xact_start đúng 02:00 các đêm — thời điểm job chạy — và câu lệnh cuối đều là UPDATE invoice của job.',
    'Đọc job-code.txt theo từng đường exception: khi deadlock xảy ra, catch chỉ ghi log rồi thoát — không rollback, không close, không finally.',
    'PostgreSQL MVCC chỉ cho VACUUM thu hồi dead tuple mà không còn transaction sống nào cần nhìn thấy (xmin horizon); phiên cũ nhất từ 07/12 giữ horizon đóng băng 9 ngày.',
    'HikariCP coi connection bị rò là "đang dùng" mãi mãi; giết backend ở phía PostgreSQL không tự khôi phục số lượng connection trong pool của ứng dụng.',
  ],
  answer: `**Tóm tắt:** Job đối soát dùng transaction JDBC thủ công nhưng đặt {{close()}} sau {{commit()}} trong khối {{try}}, còn nhánh {{catch}} chỉ ghi log rồi bỏ qua — không rollback, không đóng connection. Mỗi đêm (từ 07/12) gặp deadlock, job thoát ra với một connection bị rò: transaction đã aborted vẫn mở ở phía PostgreSQL (14 phiên {{idle in transaction (aborted)}}, cũ nhất từ 07/12) và HikariCP không bao giờ thu hồi connection đó. Hệ quả kép: (1) transaction mở 9 ngày giữ {{xmin horizon}} đóng băng nên VACUUM không thu hồi được phần lớn 17,1 triệu dead tuple, heap {{invoice}} phình 1,6 GB → 5,9 GB; (2) pool mất dần connection (32 → còn khoảng 18 dùng được), sáng 16/12 cạn connection và API timeout dù traffic bình thường. Sửa ngay: kết thúc 14 backend rò, khởi động lại service để dựng lại pool, VACUUM invoice. Sửa gốc: rollback trong catch, đóng connection trong finally (hoặc chuyển sang @Transactional), bật cảnh báo leak-detection và {{idle_in_transaction_session_timeout}} làm dây an toàn.

### Kiến thức nền: ba khái niệm cần hiểu trước
**HikariCP pool**: kho chứa sẵn các connection tới PostgreSQL để dùng lại; mượn phải trả. HikariCP đánh dấu connection "đang mượn" cho tới khi {{close()}} được gọi (lúc đó mới trả về kho). Nếu code không đóng, connection bị tính là đang dùng vĩnh viễn — pool thực chất nhỏ dần dù {{maximumPoolSize}} vẫn là 32.
**Transaction thủ công trong JDBC**: khi đặt {{setAutoCommit(false)}}, mọi lệnh chạy tới khi {{commit()}}/{{rollback()}} tường minh. Nếu một lệnh lỗi (như deadlock detected), PostgreSQL đưa transaction vào trạng thái aborted: nó vẫn "mở" và giữ snapshot cho tới khi được rollback tường minh.
**MVCC và xmin horizon**: PostgreSQL dùng MVCC (multi-version concurrency control — mỗi UPDATE tạo phiên bản dòng mới, phiên bản cũ thành dead tuple). VACUUM chỉ thu hồi dead tuple khi không còn transaction sống nào có thể cần nhìn thấy nó; mốc thời gian đó gọi là xmin horizon, neo ở transaction sống cũ nhất. Ví dụ đời thường: thư viện chỉ vứt cuốn sách cũ khi chắc chắn không độc giả nào đang giữ phiếu mượn phiên bản đó — một độc giả giữ phiếu 9 ngày thì kho sách cũ chất đầy mà không vứt được cuốn nào mới hơn mốc của người đó.

### Nguyên nhân gốc, từng bước
1. **Đêm 07/12 02:00**, job bắt đầu transaction thủ công trên một connection mượn từ pool, cập nhật 80.000 hoá đơn.
2. **05:41**, một UPDATE gây deadlock (khóa hai invoice theo thứ tự khác với giao dịch khác) → PostgreSQL abort transaction này. Đây là chuyện bình thường, xử lý đúng là rollback rồi chạy lại.
3. **Code sai ở cả ba tầng** (artifact 3): {{conn.close()}} đặt sau {{commit()}} trong {{try}} nên nhánh exception không bao giờ tới được; nhánh {{catch}} chỉ ghi log, không {{rollback()}}; không có {{finally}} nào đóng connection.
4. **Hậu quả phía PostgreSQL**: backend của connection rò vẫn sống, transaction aborted vẫn mở — {{pg_stat_activity}} ghi {{idle in transaction (aborted)}} với {{xact_start}} = 02:00 đêm đó, {{wait_event = ClientRead}} (đang chờ client gửi lệnh tiếp theo — nhưng client đã "chết" trong job). Lặp lại mỗi đêm 1–2 lần: tới 16/12 có 14 phiên như vậy.
5. **Hậu quả với VACUUM**: phiên cũ nhất (07/12) giữ xmin horizon đóng băng 9 ngày. VACUUM chỉ thu hồi được dead tuple đã chết trước mốc horizon; khoảng 1.900.000 dead tuple/ngày phát sinh sau mốc đó không thu hồi được → {{n_dead_tup}} tích lũy 17,1 triệu, heap phình 1,6 GB → 5,9 GB, log VACUUM ghi "0 removable" cho phần đó. Query lọc theo {{status}} phải quét qua cả đống dòng chết → chậm dần.
6. **Hậu quả với pool**: HikariCP tính 14 connection rò là "active" vĩnh viễn; pool 32 chỉ còn ~18 connection thật. Sáng 16/12, các request đồng thời vượt quá số còn lại → hàng chờ chờ mượn connection quá 30 giây → {{Connection is not available}}. CPU thấp, traffic bình thường — nên mới trông "lạ".

### Dẫn chứng
- Artifact 1: 14 phiên {{idle in transaction (aborted)}}; {{xact_start}} rải đúng 02:00 các đêm 07/12→15/12; câu cuối đều là {{UPDATE invoice SET status = 'PAID'}} của job; {{backend_start}} cùng mốc 06/12 09:15 (pool khởi tạo lúc deploy) → khớp một pool bị rò dần theo đêm.
- Artifact 2: đêm 07/12 deadlock lúc 05:41:52, ngay sau đó log "bỏ qua lỗi, job kết thúc" rồi cảnh báo {{Apparent connection leak detected}} tại {{InvoiceReconcileJob.java:112}} — lặp lại mỗi đêm; sáng 16/12 {{active=29, idle=0, waiting=41}}: pool đã cạn thật.
- Artifact 3: {{close()}} nằm sau {{commit()}} trong {{try}}; {{catch}} không rollback; không có {{finally}}. Ba lỗi này là toàn bộ cơ chế.
- Số liệu scenario: heap 1,6 GB → 5,9 GB trong đúng 9 ngày (07/12→16/12) trùng với tuổi của phiên cũ nhất; {{n_dead_tup}} = 17,1 triệu trong khi VACUUM vẫn chạy mỗi đêm ("0 removable").

### Cách sửa ngắn hạn
1. **Kết thúc 14 backend rò ở phía PostgreSQL**: {{SELECT pg_terminate_backend(pid) ...}} cho các pid trong artifact 1. Transaction aborted được rollback, xmin horizon được giải phóng — nhưng lưu ý HikariCP ở phía ứng dụng vẫn tin các connection đó đang "active": pool không tự đầy lại.
2. **Khởi động lại order-service (rolling restart) ngay sau đó** để dựng pool mới sạch (32/32) — giết backend một mình không khôi phục sổ sách của pool.
3. **Chạy VACUUM (ANALYZE) invoice** sau khi horizon được giải phóng để thu hồi 17,1 triệu dead tuple; heap sẽ không tự nhỏ lại (PostgreSQL chỉ đánh dấu trống để dùng lại) nên nếu cần lấy dung lượng lại ngay thì lập kế hoạch {{pg_repack}} ngoài giờ.
4. Tắt tạm job đối soát ban đêm cho tới khi code được sửa (chạy thủ công với giám sát nếu nghiệp vụ cần).

### Cách sửa dài hạn (code)
- Mọi đường đi phải rollback khi lỗi và đóng connection khi kết thúc — chuẩn là try-with-resources cộng rollback tường minh trong catch:
~~~java
try (Connection conn = dataSource.getConnection()) {
    conn.setAutoCommit(false);
    try {
        // ... cập nhật các invoice ...
        conn.commit();
    } catch (SQLException e) {
        conn.rollback();            // bắt buộc: đóng transaction aborted
        conn.setAutoCommit(true);
        throw e;                    // ném lại để lần chạy sau retry có chủ đích
    }
} // close() trong try-with-resources luôn ném connection về pool
~~~
- Tốt hơn nữa: **bỏ transaction thủ công**, dùng {{@Transactional}} của Spring cho job này — proxy của Spring tự commit khi method kết thúc bình thường và tự rollback khi exception lan truyền ra ngoài, đúng với lỗi deadlock ở đây; connection chỉ được trả pool sau khi transaction đã đóng. (Lưu ý: nếu bắt được exception và nuốt luôn trong method @Transactional thì vẫn phải đánh dấu rollback-only — nhưng ở đây cách làm đúng là để exception lan truyền.)
- Chia job thành từng lô nhỏ (ví dụ 5.000 hoá đơn/lô, commit mỗi lô) thay vì một transaction 80.000 dòng trong 3,5 giờ: giảm thời gian giữ snapshot, giảm thiệt hại khi deadlock, và job chạy lại được từ lô lỗi thay vì từ đầu.

### Cách sửa dài hạn (cấu hình và giám sát)
- Đặt {{idle_in_transaction_session_timeout = '5min'}} cho role của ứng dụng ({{ALTER ROLE ... SET ...}}): backend nào giữ transaction idle quá 5 phút sẽ bị PostgreSQL tự kết thúc — dây an toàn chặn đứng bloat kiểu này kể cả khi code còn sót lỗi. Lưu ý nó cứu phía PostgreSQL chứ không cứu sổ sách pool của HikariCP; vẫn cần sửa code.
- Giữ {{spring.datasource.hikari.leak-detection-threshold = 60000}} và **đặt cảnh báo** lên dòng log "Apparent connection leak detected" kèm tên job — cảnh báo này đã kêu từ 07/12 nhưng bị bỏ qua 9 ngày.
- Cảnh báo khi số phiên {{idle in transaction}} trong {{pg_stat_activity}} vượt 2, và khi tỉ lệ dead tuple của bảng nóng vượt 20%.

### Phòng ngừa
- Quy tắc review: mọi đoạn JDBC thủ công phải có rollback trong catch và đóng resource trong finally/try-with-resources; kiểm tra cả đường exception, không chỉ đường thành công.
- Test đường lỗi: giả lập deadlock trong job, khẳng định connection được trả pool và transaction đã đóng (đếm backend trong pg_stat_activity trước/sau).
- HikariCP metrics (active/idle/waiting) phải lên dashboard cùng ngưỡng cảnh báo "active tăng đơn điệu theo ngày".
- Đặt timeout cho transaction của job (statement_timeout + idle timeout) ngay từ đầu cho mọi batch job.

### Lỗi hay gặp
- Tưởng "có cảnh báo leak" nghĩa là HikariCP sẽ tự thu hồi connection: không — cảnh báo chỉ chỉ đích danh dòng code giữ connection; thu hồi là việc của code.
- Chỉ giết backend rò mà không restart service: pool vẫn hụt 14 connection trong sổ sách của HikariCP, cao điểm vẫn timeout.
- Tăng pool size để "chữa cháy": chỉ mua thêm ~9 đêm nữa rồi cạn tiếp, đồng thời che mất tín hiệu rò rỉ thật.
- Chạy VACUUM FULL để chữa phình: khóa bảng lúc cao điểm và bloat quay lại ngay đêm job rò tiếp theo vì gốc rễ chưa sửa.
- Đổ lỗi cho autovacuum "yếu": autovacuum chạy đúng; nó bị một transaction 9 ngày tuổi cấm thu hồi phần lớn dead tuple.

### Trả lời mẫu khi phỏng vấn
"Sáng 16/12 API timeout vì cạn connection, cùng lúc bảng invoice phình từ 1,6 lên 5,9 GB dù VACUUM chạy mỗi đêm. Tôi xem pg_stat_activity và thấy 14 phiên idle in transaction có xact_start đúng 2 giờ sáng các đêm từ 7/12, câu cuối đều là UPDATE invoice của job InvoiceReconcileJob. Đọc code thì thấy job dùng JDBC thủ công: close nằm sau commit trong khối try, còn catch chỉ ghi log rồi bỏ qua, không rollback không đóng connection. Đêm 7/12 job dính deadlock, transaction bị aborted nhưng không ai rollback, connection không được trả về pool. HikariCP báo leak detection ngay từ đêm đó nhưng bị bỏ qua. Hậu quả kép: phía PostgreSQL, transaction mở 9 ngày giữ xmin horizon nên VACUUM không thu hồi được phần lớn 17,1 triệu dead tuple; phía ứng dụng, pool 32 mất dần connection tới lúc active bằng 29, idle bằng 0. Sửa ngay tôi terminate 14 backend, restart service để dựng lại pool rồi VACUUM bảng. Sửa gốc tôi dùng try-with-resources kèm rollback tường minh trong catch, tốt nhất là chuyển sang @Transactional để Spring tự rollback khi exception lan truyền, chia job thành lô 5.000 và đặt idle_in_transaction_session_timeout 5 phút làm dây an toàn, thêm cảnh báo trên leak detection và số phiên idle in transaction lớn hơn 2."

> Senior tip: **Đừng bao giờ tin rằng "chỉ ghi log rồi bỏ qua" là xử lý lỗi an toàn trong code chạm tới transaction.** Tâm điểm của sự cố pool không nằm ở câu SQL nào cả, mà ở một dấu đóng ngoặc đặt sai khối: close() sau commit() trong try. Hai thói quen rẻ tiền cứu cả hệ thống: (1) mọi catch chạm vào connection/transaction phải rollback tường minh và ném lỗi lại có chủ đích, đóng resource trong finally; (2) biến leak-detection của HikariCP thành cảnh báo có người trực — nó đã chỉ đích danh file:dòng từ đêm đầu tiên. Và nhớ phân biệt hai phía của sự cố: giết backend chữa phía PostgreSQL, restart service mới chữa được sổ sách pool; sửa một nửa thì nửa còn lại âm thầm quay lại.`,
  rubric: [
    'Chỉ đúng cơ chế chung: job JDBC thủ công đặt close() sau commit() trong try, catch chỉ log mà không rollback/đóng connection; mỗi exception (deadlock) rò một connection kèm transaction aborted chưa đóng (14 phiên idle in transaction từ 07/12)',
    'Dẫn chứng đúng: xact_start đúng 02:00 các đêm 07/12→15/12, câu cuối UPDATE invoice của job, backend_start cùng mốc deploy 06/12, leak detection tại InvoiceReconcileJob.java:112 từ 07/12, sáng 16/12 active=29 idle=0 waiting=41, heap 1,6→5,9 GB và n_dead_tup 17,1 triệu',
    'Giải thích đúng MVCC/xmin horizon: phiên cũ nhất (9 ngày) cấm VACUUM thu hồi dead tuple phát sinh sau mốc của nó nên VACUUM chạy vẫn báo "0 removable" cho phần lớn; đồng thời HikariCP tính connection rò là active mãi mãi gây cạn pool',
    'Đề xuất sửa đúng ngắn hạn: terminate 14 backend rò + restart order-service dựng lại pool (giết backend một mình không khôi phục sổ sách pool) + VACUUM invoice; dài hạn: rollback trong catch và close trong finally/try-with-resources hoặc chuyển @Transactional, chia lô nhỏ',
    'Có phòng ngừa: idle_in_transaction_session_timeout làm dây an toàn phía PostgreSQL, cảnh báo trên leak-detection và số phiên idle in transaction, test đường exception, quy tắc review mọi catch phải đóng transaction/resource',
  ],
  tags: ['postgresql', 'connection-leak', 'hikaricp', 'jdbc', 'transaction', 'idle-in-transaction', 'mvcc', 'vacuum', 'bloat'],
},
  {
  id: 'lab-sql-108',
  category: 'sql',
  title: 'ALTER TABLE thêm CHECK constraint VALIDATE trên bảng hot chặn ghi trong 6 phút',
  level: 'senior',
  scenario: `**Bối cảnh.** Dịch vụ **PayGateway** (Spring Boot 3.3, Hibernate 6.4, PostgreSQL **15.6** trên RDS, pool HikariCP 32 kết nối) quản lý bảng {{orders}} (40 triệu dòng, khoảng 90 GB). Lúc 10:00 giờ cao điểm giao dịch, DBA chạy migration:

{{ALTER TABLE orders ADD CONSTRAINT chk_amount_positive CHECK (amount > 0) VALIDATE;}}

Câu này lấy **ACCESS EXCLUSIVE** lock (khóa cao nhất của PostgreSQL, cấm mọi truy cập khác) và phải **quét toàn bộ 40 triệu dòng** để xác nhận mọi row đã có tuân thủ ràng buộc. Trong thời gian quét, **mọi truy cập** vào bảng {{orders}} (SELECT, INSERT, UPDATE, DELETE) bị chặn, không chỉ ghi. API thanh toán và tra cứu đơn hàng trả 504 sau 30 giây, HikariCP báo "Connection is not available".

**Việc bạn có.** Ba artifact: snapshot {{pg_stat_activity}} lúc 10:02, snapshot {{pg_locks}}, và log ứng dụng. Hãy tìm vì sao một câu lệnh "thêm ràng buộc dữ liệu" lại chặn ghi hàng phút, xử lý ngay thế nào, và sửa lâu dài ra sao.`,
  artifacts: [
    {
      name: 'pg-stat-activity-1002.txt',
      lang: 'text',
      content: `-- 2026-12-01 10:02:15 +07, paydb-primary (PostgreSQL 15.6)
paydb=# SELECT pid, state, wait_event_type, wait_event,
        now() - xact_start AS xact_age, left(query, 90) AS query
FROM pg_stat_activity
WHERE wait_event_type = 'Lock' OR pid = 88102
ORDER BY pid LIMIT 8;
  pid  |  state   | wait_event_type | wait_event | xact_age | query
-------+----------+-----------------+------------+----------+----------------------------------------------------------------
 88102 | active   | Lock            | relation   | 00:02:03 | ALTER TABLE orders ADD CONSTRAINT chk_amount_positive CHECK (amount > 0) VALIDATE
 90201 | active   | Lock            | relation   | 00:00:45 | INSERT INTO orders (customer_id, amount) VALUES (5012, 250000)
 90205 | active   | Lock            | relation   | 00:00:42 | UPDATE orders SET status = 'PAID' WHERE id = 9021003
 90218 | active   | Lock            | relation   | 00:00:38 | INSERT INTO orders (customer_id, amount) VALUES (5013, 180000)
-- 240 phiên đang chờ lock trên orders, tất cả là INSERT/UPDATE/DELETE,
-- xact_age từ 00:00:30 đến 00:02:03, chặn cùng ALTER TABLE pid 88102.
`,
    },
    {
      name: 'pg-locks-1002.txt',
      lang: 'text',
      content: `-- pg_locks snapshot 10:02:15
locktype | relation | mode                  | granted | pid
---------+----------+-----------------------+---------+-------
relation | orders   | AccessExclusiveLock   | t       | 88102
relation | orders   | RowExclusiveLock      | f       | 90201
relation | orders   | RowExclusiveLock      | f       | 90205
relation | orders   | RowExclusiveLock      | f       | 90218
-- ACCESS EXCLUSIVE (pid 88102) không tương thích với mọi mode khóa khác,
-- bao gồm RowExclusiveLock (ghi) và AccessShareLock (SELECT đọc), nên mọi truy cập phải chờ.
-- Join pg_locks tự blocking: 240 hàng, blocking_pid = 88102.
`,
    },
    {
      name: 'app-pay.log',
      lang: 'text',
      content: `2026-12-01 10:00:30.112 WARN  HikariPool-1 - Connection is not available, request timed out after 30000ms.
2026-12-01 10:00:35.441 ERROR c.s.PaymentController : POST /api/v1/payments -> 504 in 30012 ms
2026-12-01 10:00:41.881 ERROR c.s.OrderController : PATCH /api/v1/orders/9021003/status -> 504 in 30011 ms
-- connectionTimeout=30000ms. Giai đoạn ghi bị chặn từ 10:00 đến 10:06 (khi ALTER TABLE xong quét validate).
-- Checkout và cập nhật trạng thái đơn hàng toàn bộ fails trong khoảng này.
`,
    },
  ],
  questions: [
    'Tại sao ALTER TABLE ... ADD CONSTRAINT ... VALIDATE lại chặn ghi hàng phút, chứ không chỉ khóa ngắn như ADD COLUMN?',
    'Lock mode nào được dùng, và nó chặn loại thao tác nào (SELECT có bị chặn không)?',
    'Sửa ngắn hạn (khôi phục dịch vụ) và dài hạn (thêm ràng buộc an toàn trên bảng lớn) ra sao?',
  ],
  hints: [
    'CHECK constraint với VALIDATE cần ACCESS EXCLUSIVE lock (khóa cao nhất, cấm đọc và ghi) và quét từng row để kiểm tra ràng buộc; quét 40 triệu dòng mất mấy phút, trong đó mọi truy cập bị chặn.',
    'lock_timeout chỉ giúp việc chờ lock tự hủy sau timeout, không làm gián đoạn quét validate đã bắt đầu. Cần dừng migration nếu chờ lâu.',
    'Thêm ràng buộc không kiểm tra dữ liệu cũ bằng NOT VALIDATE (chỉ cập nhật catalog, nhanh), rồi chạy VALIDATE CONSTRAINT riêng biệt ngoài giờ cao điểm hoặc với statement_timeout.',
  ],
  answer: `**Tóm tắt:** DBA chạy {{ALTER TABLE orders ADD CONSTRAINT chk_amount_positive CHECK (amount > 0) VALIDATE}} trên bảng {{orders}} 40 triệu dòng trong giờ cao điểm. Câu này lấy **ACCESS EXCLUSIVE** lock (khóa cao nhất, không tương thích với mọi mode khác, bao gồm AccessShareLock của SELECT) và **quét toàn bộ bảng** để validate ràng buộc, mất khoảng 6 phút. Trong khoảng đó **mọi truy cập** vào orders bị chặn -> 240 phiên chờ, HikariCP cạn 32 kết nối, API thanh toán trả 504. Sửa ngắn hạn: terminate ALTER TABLE ({{pg_terminate_backend(88102)}}) để giải phóng lock, ghi khôi phục ngay. Sửa dài hạn: thêm ràng buộc bằng {{NOT VALIDATE}} (chỉ sửa catalog, không quét, lock ngắn), sau đó chạy {{ALTER TABLE orders VALIDATE CONSTRAINT chk_amount_positive;}} ngoài giờ cao điểm hoặc chia validate theo batch; luôn đặt {{lock_timeout}} và {{statement_timeout}} cho migration.

### Nguyên nhân gốc, từng bước
1. 10:00 giờ cao điểm giao dịch. DBA chạy migration ALTER TABLE orders ADD CONSTRAINT chk_amount_positive CHECK (amount > 0) VALIDATE.
2. PostgreSQL cần ACCESS EXCLUSIVE lock trên orders (khóa cao nhất) để thay đổi catalog và chặn mọi truy cập đọc/ghi trong khi validate.
3. Câu lệnh phải quét tất cả 40 triệu dòng, kiểm tra amount > 0 cho mỗi dòng. Quét 40 triệu dòng trên đĩa mất khoảng 6 phút.
4. Trong thời gian quét, ACCESS EXCLUSIVE không tương thích với mọi mode khóa khác -> mọi INSERT/UPDATE/DELETE **và SELECT** vào orders phải chờ, kể cả phần đọc. Checkout và cập nhật đơn hàng toàn bộ fails.
5. App: 32 kết nối HikariCP bị dùng hết sau 30 giây, API trả 504 cho thanh toán và cập nhật trạng thái đơn.

### Dẫn chứng
- Artifact 1 (pg_stat_activity): pid 88102 state {{active}}, wait_event {{relation}}, xact_age 00:02:03, query ALTER TABLE ... VALIDATE. 240 phiên khác chờ lock, xact_age 00:00:30–00:02:03, đều là INSERT/UPDATE/DELETE.
- Artifact 2 (pg_locks): pid 88102 giữ AccessExclusiveLock granted = true; các pid 90xxx giữ RowExclusiveLock/AccessShareLock granted = false.
- Artifact 3 (app log): HikariCP timeout 30s từ 10:00:30; PaymentController/OrderController 504; khôi phục sau 10:06 khi ALTER TABLE xong.

### Cách sửa ngắn hạn (trong sự cố)
1. **Dừng migration**: {{SELECT pg_terminate_backend(88102);}} -> các phiên ghi chờ chạy lại ngay, lock giải phóng.
2. **Đặt {{SET lock_timeout = '2s';}}** và {{SET statement_timeout = '30s';}} cho phiên migration sau này, để DDL tự hủy nếu không lấy được lock trong 2 giây thay vì chờ vô hạn.
3. **Chạy migration ngoài giờ cao điểm** hoặc trong maintenance window.

### Cách sửa dài hạn (thêm ràng buộc an toàn)
1. {{ALTER TABLE orders ADD CONSTRAINT chk_amount_positive CHECK (amount > 0) NOT VALIDATE;}} — chỉ cập nhật catalog, không quét dữ liệu cũ, lock ngắn (milli giây).
2. Chạy {{ALTER TABLE orders VALIDATE CONSTRAINT chk_amount_positive;}} ngoài giờ cao điểm, hoặc chia validate theo batch bằng cách tắt/rẽ constraint. Lưu ý VALIDATE vẫn quét toàn bảng nhưng có thể lên lịch.
3. Dùng công cụ như {{pgroll}} hoặc thực hiện schema change trong maintenance window cho bảng > 10 triệu dòng.
4. Quy tắc review migration: mọi ALTER TABLE thêm CHECK/FOREIGN KEY với VALIDATE trên bảng lớn phải có kế hoạch off-peak, có {{SET lock_timeout = ...;}}, và đã test trên bản sao dữ liệu thật.

### Phòng ngừa
- Cảnh báo khi số phiên {{wait_event_type = Lock}} trên cùng relation vượt ngưỡng (ví dụ > 50).
- Dashboard theo dõi {{pg_stat_activity}} theo state và wait_event_type, đặc biệt là phiên xact_age lớn.
- Checklist migration: chạy ngoài giờ cao điểm, có {{SET lock_timeout = ...;}} và {{SET statement_timeout = ...;}}, có rollback plan, test trên bản sao dữ liệu thật.
- Không thêm CHECK/FOREIGN KEY với VALIDATE trực tiếp trên bảng production lớn trong giờ cao điểm; dùng NOT VALIDATE rồi validate riêng.

> Senior tip: **ADD COLUMN (PG 11+) chỉ sửa catalog nên nhanh, nhưng ADD CONSTRAINT ... VALIDATE phải quét từng row và giữ ACCESS EXCLUSIVE suốt quét — trên bảng 40 triệu dòng là mấy phút, đủ để coi như outage đối với dịch vụ ghi.** Luôn phân biệt "thêm metadata" (nhanh) và "validate dữ liệu hiện có" (chậm, quét toàn bảng). Với bảng lớn, thêm NOT VALIDATE trước, validate sau trong maintenance window.`,
  rubric: [
    'Chỉ đúng nguyên nhân: ADD CONSTRAINT CHECK VALIDATE lấy ACCESS EXCLUSIVE và quét toàn bảng 40 triệu dòng, chặn mọi truy cập hàng phút',
    'Dẫn chứng đúng: pid 88102 xact_age 2 phút, 240 phiên chờ RowExclusiveLock, HikariCP cạn 32 kết nối, API 504',
    'Giải thích đúng lock mode: ACCESS EXCLUSIVE chặn mọi truy cập, bao gồm cả SELECT',
    'Đề xuất sửa ngắn hạn đúng: terminate migration, lock_timeout 2s, statement_timeout, chạy ngoài giờ cao điểm',
    'Đề xuất dài hạn đúng: NOT VALIDATE thêm nhanh, VALIDATE CONSTRAINT riêng ngoài giờ cao điểm, quy tắc review migration',
    'Có phòng ngừa: cảnh báo lock queue, dashboard pg_stat_activity, checklist migration',
  ],
  tags: ['postgresql', 'alter-table', 'check-constraint', 'validate', 'share-row-exclusive-lock', 'lock-timeout', 'not-validate', 'migration', 'ddl'],
  },
  {
  id: 'lab-sql-109',
  category: 'sql',
  title: 'Query OR ghép độ chính xác và khoảng thời gian: planner chọn Seq Scan dù có 2 index',
  level: 'senior',
  scenario: `**Bối cảnh.** Dịch vụ **OrderService** (Spring Boot 3.3, Hibernate 6.4, PostgreSQL **15.6** trên RDS, 8 vCPU / 64 GB RAM) có bảng {{orders}} (15 triệu dòng, khoảng 5 GB) với 2 index: {{idx_orders_status}} trên cột {{status}} và {{idx_orders_updated_at}} trên cột {{updated_at}}. API Danh sách đơn hàng cho phép lọc: đơn chờ (status = 'PENDING') hoặc đơn cập nhật gần đây (updated_at > '2026-11-20 00:00:00+07'):

{{SELECT id, code, status, updated_at FROM orders WHERE status = 'PENDING' OR updated_at > '2026-11-20 00:00:00+07';}}

Từ khi ra mắt, p99 của API nhảy từ 80 ms lên 2,4 giây; CPU RDS từ 20% lên 88% trong giờ cao điểm. EXPLAIN ANALYZE cho thấy **Seq Scan** trên {{orders}} với {{Filter: ((status = 'PENDING') OR (updated_at > ...))}} và {{Rows Removed by Filter: 14900000}}, dù cả 2 index đều tồn tại. Người dev cho rằng PostgreSQL "không dùng index vì OR".

**Việc bạn có.** Ba artifact: plan EXPLAIN trước khi sửa, plan sau khi viết lại bằng UNION ALL, và log ứng dụng. Hãy tìm vì sao planner chọn Seq Scan, bạn xử lý ngay thế nào, và cách nào tối ưu bền vững.`,
  artifacts: [
    {
      name: 'explain-before.txt',
      lang: 'text',
      content: `-- EXPLAIN (ANALYZE, BUFFERS) 2026-12-02 09:15:00 +07
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, code, status, updated_at FROM orders
WHERE status = 'PENDING' OR updated_at > '2026-11-20 00:00:00+07';
                                                            QUERY PLAN
----------------------------------------------------------------------------------------------------------------
 Seq Scan on orders  (cost=0.00..387450.15 rows=120500 width=72) (actual time=12.345..2398.765 rows=112000 loops=1)
   Filter: ((status = 'PENDING'::text) OR (updated_at > '2026-11-20 00:00:00+07'::timestamptz))
   Rows Removed by Filter: 14888000
   Buffers: shared hit=12000 read=128000
 Planning Time: 0.234 ms
 Execution Time: 2398.987 ms
-- Bảng 15 triệu dòng. Seq Scan đọc toàn bộ bảng -> 2,4 giây.
-- Có 2 index: idx_orders_status, idx_orders_updated_at. Nhưng planner chọn Seq Scan vì ước tính kết quả OR quá lớn,
-- BitmapOr + đọc heap nhiều hơn so với Seq Scan.
-- status = 'PENDING' khớp khoảng 100.000 dòng; updated_at > 1 tháng trước khớp khoảng 120.000 dòng;
-- hợp lại (OR) khoảng 112.000 dòng nhưng planner không tin BitmapOr rẻ hơn Seq Scan.
`,
    },
    {
      name: 'explain-union-all.txt',
      lang: 'text',
      content: `-- Sau viết lại bằng UNION ALL, 2026-12-02 09:20:00 +07
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, code, status, updated_at FROM orders WHERE status = 'PENDING'
UNION
SELECT id, code, status, updated_at FROM orders WHERE updated_at > '2026-11-20 00:00:00+07';
                                                             QUERY PLAN
-----------------------------------------------------------------------------------------------------------------
 HashAggregate  (cost=... rows=112000 width=72) (actual time=8.123..14.567 rows=112000 loops=1)
   ->  Append
         ->  Index Scan using idx_orders_status on orders  (cost=... rows=100000 width=72) (actual time=0.543..4.321 rows=100000 loops=1)
               Index Cond: (status = 'PENDING'::text)
         ->  Index Scan using idx_orders_updated_at on orders  (cost=... rows=120000 width=72) (actual time=1.234..9.876 rows=120000 loops=1)
               Index Cond: (updated_at > '2026-11-20 00:00:00+07'::timestamptz)
-- Mỗi nhánh dùng đúng index của nó, sau đó UNION khử trùng. Execution Time: 14,9 ms (nhanh ~160 lần so với Seq Scan).
`,
    },
    {
      name: 'app-order.log',
      lang: 'text',
      content: `2026-12-02 09:14:50.101 DEBUG [http-nio-8080-exec-10] o.h.SQL : select o1_0.id,o1_0.code,o1_0.status,o1_0.updated_at from orders o1_0 where o1_0.status='PENDING' or o1_0.updated_at>?
2026-12-02 09:14:52.500 WARN  c.s.OrderController : GET /api/v1/orders?filter=recent -> 200 in 2412 ms
2026-12-02 09:14:53.112 WARN  HikariPool-1 - Connection is not available, request timed out after 30000ms.
-- p99 nhảy 80 ms lên 2,4 giây; nhiều request cùng truy vấn chậm làm cạn pool.
`,
    },
  ],
  questions: [
    'Tại sao planner chọn Seq Scan dù có 2 index trên status và updated_at?',
    'Tại sao BitmapOr không được chọn cho câu OR này?',
    'Viết lại bằng UNION ALL giúp gì, và trade-off là gì so với chỉ mục hợp lẻ?',
  ],
  hints: [
    'BitmapOr chỉ dựng được khi mọi nhánh OR đều có index condition khớp. Ở đây cả 2 nhánh đều indexable (status =, updated_at >), nhưng planner ước tính tập kết quả OR quá lớn (~112.000/15 triệu dòng) nên BitmapOr + đọc heap đắt hơn Seq Scan.',
    'UNION ALL tách mỗi nhánh ra dùng index riêng của mình (Index Scan trên idx_orders_status và idx_orders_updated_at), rồi UNION để khử trùng dòng trùng (đơn vừa PENDING vừa cập nhật gần đây).',
    'Nếu truy vấn này chạy thường xuyên, chỉ mục hợp lẻ {{CREATE INDEX idx_orders_status_updated ON orders (status, updated_at);}} có thể phục vụ nhánh status = và lọc thêm updated_at, nhưng chỉ hữu ích khi status lọc chặt; còn UNION ALL linh hoạt hơn cho các điều kiện khác nhau.',
  ],
  answer: `**Tóm tắt:** Câu {{WHERE status = 'PENDING' OR updated_at > '2026-11-20'}} có 2 nhánh OR, mỗi nhánh có index riêng, nhưng planner chọn **Seq Scan toàn bảng 15 triệu dòng** (2,4 giây) vì ước tính kết quả OR khá lớn nên BitmapOr + đọc heap đắt hơn Seq Scan. Sửa: viết lại bằng {{UNION ALL}} — mỗi nhánh dùng Index Scan trên index của mình, rồi {{UNION}} khử trùng -> 14,9 ms (nhanh ~160 lần). Tối ưu bền vững: xét chỉ mục hợp lẻ {{(status, updated_at)}} nếu truy vấn thường lọc theo status, hoặc giữ UNION ALL cho các điều kiện linh hoạt.

### Nguyên nhân gốc, từng bước
1. Bảng orders 15 triệu dòng, 2 index: idx_orders_status (status) và idx_orders_updated_at (updated_at).
2. Query OR giữa 2 điều kiện trên 2 cột khác nhau: status = 'PENDING' (equality) OR updated_at > ... (range).
3. Planner xem xét BitmapOr: Bitmap Index Scan trên idx_orders_status kết hợp Bitmap Index Scan trên idx_orders_updated_at, rồi OR hai bitmap. Tuy nhiên planner ước tính tập kết quả khoảng 112.000 dòng (0,7% bảng) — đủ lớn mà chi phí BitmapOr + heap fetch (lấy tuple theo Tid) vượt quá chi phí Seq Scan đọc liên tiếp toàn bảng.
4. Kết quả: planner chọn Seq Scan, đọc 15 triệu dòng, lọc bỏ 14,88 triệu, mất 2,4 giây. CPU RDS lên 88% do nhiều request cùng chạy query này, cạn HikariCP.

### Dẫn chứng
- Artifact 1 (EXPLAIN trước): **Seq Scan on orders**, Filter ((status = 'PENDING') OR (updated_at > ...)), **Rows Removed by Filter: 14888000**, **Execution Time: 2398.987 ms**. Cả 2 index tồn tại nhưng không dùng.
- Artifact 2 (EXPLAIN sau UNION ALL): **Append** với 2 **Index Scan** (idx_orders_status rows=100000, idx_orders_updated_at rows=120000), rồi HashAggregate khử trùng, **Execution Time: 14.567 ms**.
- Artifact 3 (app log): truy vấn chậm 2412 ms, sau đó HikariCP timeout 30s do pool bị cạn.

### Cách sửa
**Ngắn hạn (viết lại truy vấn):**
Dùng {{UNION ALL}} tách mỗi nhánh OR, mỗi nhánh dùng đúng index của mình, rồi {{UNION}} (distinct) khử trùng:
{{SELECT id, code, status, updated_at FROM orders WHERE status = 'PENDING'
UNION
SELECT id, code, status, updated_at FROM orders WHERE updated_at > '2026-11-20 00:00:00+07';}}
Kết quả: mỗi nhánh Index Scan, tổng 14,9 ms, nhanh ~160 lần so với Seq Scan.

**Dài hạn (chỉ mục và thiết kế):**
- Nếu truy vấn này thường xuyên và thường lọc theo status (chặt), tạo chỉ mục hợp lẻ {{CREATE INDEX idx_orders_status_updated ON orders (status, updated_at);}} -> nhánh status = dùng Index Scan, còn lọc updated_at trong index. Lưu ý chỉ mục hợp lẻ chỉ giúp khi cột đầu (status) lọc chặt.
- Giữ UNION ALL cho các điều kiện OR linh hoạt khác nhau (ví dụ status OR customer_id OR updated_at) vì chỉ mục hợp lẻ không phục vụ tất cả tổ hợp.
- Luôn kèm {{EXPLAIN (ANALYZE, BUFFERS)}} trong PR thay đổi truy vấn, so sánh trên staging có dữ liệu tỉ lệ production.

### Phòng ngừa
- Cảnh báo p99 truy vấn tăng đột biến (> 500 ms) và truy vấn có Seq Scan trên bảng lớn.
- Review mọi PR thay đổi truy vấn phải kèm EXPLAIN (ANALYZE, BUFFERS) trên staging dữ liệu thật.
- Theo dõi chỉ mục chưa dùng (pg_stat_user_indexes idx_scan = 0) và chỉ mục trùng lặp.
- Không hình dung "PostgreSQL không dùng index vì OR" — BitmapOr có thể dùng, nhưng planner chọn Seq Scan khi ước tính chi phí BitmapOr cao hơn.

> Senior tip: **PostgreSQL có thể dùng index cho OR qua BitmapOr, nhưng chỉ khi planner tin rằng nó rẻ hơn Seq Scan.** Khi kết quả OR trả nhiều hàng, chi phí đọc heap theo Tid từ bitmap có thể vượt quá quét liên tiếp toàn bảng. UNION ALL là cách dự đoán được nhất: mỗi nhánh tự tin dùng index của mình, tránh bộ đánh giá số của planner trên toàn bộ OR. Luôn đo EXPLAIN ANALYZE trước khi quyết định thêm chỉ mục hợp lẻ.`,
  rubric: [
    'Chỉ đúng nguyên nhân: planner chọn Seq Scan vì ước tính kết quả OR lớn, BitmapOr + heap fetch đắt hơn Seq Scan, dù 2 index đều tồn tại',
    'Dẫn chứng đúng: Seq Scan Rows Removed by Filter 14.88M, Execution Time 2,4 giây; sau UNION ALL 2 Index Scan, 14,9 ms',
    'Giải thích đúng BitmapOr: mỗi nhánh OR phải có index condition; planner so sánh chi phí BitmapOr vs Seq Scan',
    'Đề xuất sửa đúng: UNION ALL tách mỗi nhánh dùng index riêng, UNION khử trùng; chỉ mục hợp lẻ (status, updated_at) cho truy vấn thường xuyên',
    'Có trade-off: UNION ALL linh hoạt hơn, chỉ mục hợp lẻ chỉ giúp khi cột đầu lọc chặt',
    'Có phòng ngừa: EXPLAIN trong PR, cảnh báo Seq Scan bảng lớn, theo dõi chỉ mục chưa dùng',
  ],
  tags: ['postgresql', 'or-query', 'bitmapor', 'seq-scan', 'union-all', 'composite-index', 'query-optimization', 'explain-analyze'],
  },
  {
    id: 'lab-sql-110',
    category: 'sql',
    title: 'API danh sách đơn hàng chậm do thiếu chỉ mục hợp lẻ kèm ORDER BY (EXPLAIN ANALYZE trước/sau)',
    level: 'mid',
    scenario: `**Bối cảnh.** Dịch vụ **OrderService** (Spring Boot 3.3, Java 17, PostgreSQL 15.6 trên RDS) có bảng {{orders}} (8 triệu dòng, khoảng 2 GB). API "Đơn hàng của khách hàng" lấy danh sách đơn của một khách hàng, lọc theo trạng thái và sắp xếp mới nhất:

{{SELECT id, code, customer_id, status, total_amount, created_at
FROM orders
WHERE customer_id = 55321 AND status = 'DELIVERED'
ORDER BY created_at DESC
LIMIT 20;}}

Hiện bảng chỉ có một chỉ mục đơn lẻ {{idx_orders_customer}} trên cột {{customer_id}}. API p99 nhảy từ 40 ms lên 1,8 giây vào giờ cao điểm. EXPLAIN ANALYZE cho thấy planner dùng Index Scan trên {{idx_orders_customer}} (lấy hàng của khách 55321), sau đó mới lọc {{status}} và sắp xếp {{created_at}} trong bộ nhớ. Khi khách hàng có nhiều đơn hàng (ví dụ khách VIP 55321 có 12.000 đơn), bước sắp xếp và lọc chöp hàng ngàn dòng -> chậm.

**Việc bạn có.** Hai artifact: EXPLAIN (ANALYZE, BUFFERS) trước khi thêm chỉ mục, và EXPLAIN (ANALYZE, BUFFERS) sau khi tạo chỉ mục hợp lẻ. Hãy giải thích vì sao chỉ mục đơn lẻ không đủ, và tạo chỉ mục nào để API nhanh lại.`,
    artifacts: [
      {
        name: 'explain-before.txt',
        lang: 'text',
        content: `-- EXPLAIN (ANALYZE, BUFFERS) - trước khi thêm chỉ mục hợp lẻ
-- Câu lệnh: SELECT id, code, customer_id, status, total_amount, created_at FROM orders WHERE customer_id = 55321 AND status = 'DELIVERED' ORDER BY created_at DESC LIMIT 20;

                                                             QUERY PLAN
------------------------------------------------------------------------------------------------
 Limit  (cost=0.43..45.20 rows=20 width=72) (actual time=1245.678..1245.701 rows=20 loops=1)
   ->  Sort  (cost=0.43..45.20 rows=20 width=72) (actual time=1245.676..1245.698 rows=20 loops=1)
         Sort Key: created_at DESC
         Sort Method: quicksort  Memory: 25kB
         ->  Index Scan using idx_orders_customer on orders  (cost=0.43..45.19 rows=20 width=72) (actual time=0.023..1245.650 rows=12000 loops=1)
               Index Cond: (customer_id = 55321)
               Filter: (status = 'DELIVERED'::text)
               Rows Removed by Filter: 11980
   Buffers: shared hit=342 read=8
 Planning Time: 0.245 ms
 Execution Time: 1245.712 ms
-- Bảng 8 triệu dòng. Chỉ mục idx_orders_customer trên customer_id tìm được 12.000 đơn của khách 55321,
-- sau đó lọc bỏ 11.980 đơn không phải DELIVERED, sắp xếp 20 đơn còn lại theo created_at DESC.
-- Thực tế chỉ cần 20 dòng nhưng planner phải quét 12.000 dòng qua index rồi sort.`,
      },
      {
        name: 'explain-after.txt',
        lang: 'text',
        content: `-- EXPLAIN (ANALYZE, BUFFERS) - sau khi tạo chỉ mục hợp lẻ
-- Câu lệnh tạo chỉ mục: CREATE INDEX idx_orders_customer_status_created ON orders (customer_id, status, created_at DESC);
-- Câu lệnh truy vấn: SELECT id, code, customer_id, status, total_amount, created_at FROM orders WHERE customer_id = 55321 AND status = 'DELIVERED' ORDER BY created_at DESC LIMIT 20;

                                                             QUERY PLAN
------------------------------------------------------------------------------------------------
 Limit  (cost=0.43..11.26 rows=20 width=72) (actual time=0.045..0.048 rows=20 loops=1)
   ->  Index Scan using idx_orders_customer_status_created on orders  (cost=0.43..11.26 rows=20 width=72) (actual time=0.043..0.046 rows=20 loops=1)
         Index Cond: ((customer_id = 55321) AND (status = 'DELIVERED'::text))
   Buffers: shared hit=3
 Planning Time: 0.189 ms
 Execution Time: 0.055 ms
-- Chỉ mục hợp lẻ (customer_id, status, created_at DESC) cho phép tìm trực tiếp 20 đơn DELIVERED
-- của khách 55321, đã sẵn sắp xếp theo created_at DESC, không cần Sort.`,
      },
      {
        name: 'app-log.txt',
        lang: 'text',
        content: `2026-12-10 14:30:15.102 WARN  [http-nio-8080-exec-45] c.s.OrderController : GET /api/v1/orders?customer_id=55321&status=DELIVERED&sort=created_at,desc -> 200 in 1246 ms
2026-12-10 14:30:22.331 WARN  c.s.OrderController : GET /api/v1/orders?customer_id=88102&status=DELIVERED&sort=created_at,desc -> 200 in 1189 ms
-- p99 API danh sách đơn hàng nhảy từ 40 ms lên 1,8 giây
-- Khách hàng VIP 55321 có 12.000 đơn hàng, chỉ 20 đơn là DELIVERED
-- Khách hàng 88102 có 9.500 đơn hàng, chỉ 15 đơn là DELIVERED`,
      },
    ],
    questions: [
      'Vì sao chỉ mục đơn lẻ idx_orders_customer trên customer_id không đủ để truy vấn này chạy nhanh?',
      'Tại sao EXPLAIN trước có bước Sort trên 12.000 dòng, còn EXPLAIN sau không có Sort?',
      'Chỉ mục hợp lẻ nào nên tạo, và thứ tự cột trong chỉ mục có ý nghĩa gì ở đây?',
    ],
    hints: [
      'Chỉ mục idx_orders_customer chỉ hỗ trợ tìm theo customer_id. Hai điều kiện còn lại (status =, ORDER BY created_at) phải làm sau khi lấy hàng từ index.',
      'EXPLAIN trước: Index Scan trả 12.000 dòng (tất cả đơn của khách 55321), Filter bỏ 11.980 dòng, Sort sắp xếp 20 dòng còn lại. Chi phí cao do phải xử lý 12.000 dòng.',
      'Chỉ mục hợp lẻ (customer_id, status, created_at DESC) cho phép PostgreSQL tìm trực tiếp customer_id = 55321 AND status = DELIVERED trong index, và các dòng đã được sắp xếp theo created_at DESC nên không cần Sort. Thứ tự cột quan trọng: cột dùng trong equality (customer_id, status) đứng trước, cột dùng trong ORDER BY (created_at) đứng sau.',
    ],
    answer: `**Tóm tắt:** API danh sách đơn hàng chậm vì chỉ mục đơn lẻ {{idx_orders_customer}} trên {{customer_id}} không đủ cho câu lệnh có thêm điều kiện {{status}} và sắp xếp {{ORDER BY created_at DESC}}. Planner phải quét 12.000 đơn của khách 55321 qua index, lọc bỏ 11.980 đơn không phải DELIVERED, rồi sắp xếp 20 dòng còn lại trong bộ nhớ -> 1,2 giây. Tạo chỉ mục hợp lẻ {{(customer_id, status, created_at DESC)}} cho phép tìm trực tiếp 20 đơn DELIVERED của khách, đã sẵn sắp xếp, không cần Sort -> 0,055 ms (nhanh hơn khoảng 22.000 lần).

### Kiến thức nền: chỉ mục đơn lẻ vs chỉ mục hợp lẻ
**Chỉ mục đơn lẻ (single-column index)**: chỉ mục trên một cột, hỗ trợ tìm kiếm nhanh theo cột đó. Các điều kiện khác trong WHERE hoặc ORDER BY phải được xử lý sau khi lấy hàng từ index (lọc trong heap, sắp xếp trong bộ nhớ).

**Chỉ mục hợp lẻ (composite index / multi-column index)**: chỉ mục trên nhiều cột. PostgreSQL có thể sử dụng chỉ mục này cho các điều kiện equality trên các cột đầu của chỉ mục, và nếu cột cuối dùng cho ORDER BY, dữ liệu trong chỉ mục đã được sắp xếp trước -> không cần bước Sort.

Quy tắc thiết kế chỉ mục hợp lẻ: cột dùng trong điều kiện equality (=) đứng trước, cột dùng trong điều kiện range (> < BETWEEN) hoặc ORDER BY đứng sau. Nếu đặt cột range trước cột equality, chỉ mục không thể tận dụng được phần sau cột range.

### Nguyên nhân gốc, từng bước
1. Bảng {{orders}} 8 triệu dòng, chỉ có chỉ mục đơn lẻ {{idx_orders_customer}} trên {{customer_id}}.
2. Truy vấn có ba phần: lọc {{customer_id = 55321}} (equality), lọc {{status = 'DELIVERED'}} (equality), sắp xếp {{ORDER BY created_at DESC}} (ordering), giới hạn {{LIMIT 20}}.
3. Chỉ mục đơn lẻ chỉ hỗ trợ phần 1. PostgreSQL lấy 12.000 đơn của khách 55321 qua index, rồi lọc phần 2 trong heap (bỏ 11.980 dòng), rồi sắp xếp phần 3 trong bộ nhớ (Sort), rồi lấy 20 dòng đầu (Limit).
4. Khi khách VIP có nhiều đơn (12.000 đơn), bước lọc và sắp xếp phải xử lý hàng ngàn dòng -> chậm (1,2 giây). Khi khách thường có ít đơn, truy vấn vẫn nhanh -> p99 bị kéo cao bởi khách VIP.

### Dẫn chứng
- Artifact 1 (EXPLAIN trước): **Index Scan using idx_orders_customer**, actual rows=12000 (không phải 20 như planner ước tính), **Filter: (status = 'DELIVERED')**, **Rows Removed by Filter: 11980**, bước **Sort** với Sort Key created_at DESC, **Execution Time: 1245.712 ms**.
- Artifact 2 (EXPLAIN sau): **Index Scan using idx_orders_customer_status_created**, Index Cond trên cả {{customer_id}} và {{status}}, không có bước Sort, **Execution Time: 0.055 ms**.
- Artifact 3 (app log): truy vấn chậm 1246 ms và 1189 ms cho hai khách VIP, p99 nhảy từ 40 ms lên 1,8 giây.

### Cách sửa
Tạo chỉ mục hợp lẻ:
{{CREATE INDEX idx_orders_customer_status_created ON orders (customer_id, status, created_at DESC);}}

Thứ tự cột: {{customer_id}} và {{status}} dùng trong điều kiện equality -> đặt đầu. {{created_at}} dùng trong ORDER BY -> đặt sau, với hướng DESC khớp với truy vấn. Với chỉ mục này, PostgreSQL tìm trực tiếp các dòng thỏa cả hai điều kiện equality trong index, và dữ liệu đã được sắp xếp theo created_at DESC -> Limit lấy 20 dòng đầu mà không cần Sort.

### Phòng ngừa
- Luôn kèm {{EXPLAIN (ANALYZE, BUFFERS)}} trong PR thay đổi truy vấn, so sánh trên staging có dữ liệu tỉ lệ production.
- Khi truy vấn có WHERE với nhiều điều kiện equality cộng ORDER BY, xem xét chỉ mục hợp lẻ với cột equality trước, cột ORDER BY sau.
- Theo dõi chỉ mục chưa dùng (pg_stat_user_indexes idx_scan = 0) và chỉ mục trùng lặp.
- Không tạo quá nhiều chỉ mục hợp lèle; mỗi chỉ mục tăng chi phí ghi (INSERT/UPDATE/DELETE) và diện tích lưu trữ.

> Senior tip: **Chỉ mục hợp lẻ không phải là "đặt tất cả cột vào một cái index". Thứ tự cột quyết định xem chỉ mục có hiệu quả hay không.** Cột equality đầu, cột range/Order By sau. Và hãy luôn đo EXPLAIN ANALYZE trước khi quyết định thêm chỉ mục — đôi khi việc viết lại truy vấn (ví dụ UNION ALL) lại rẻ hơn tạo chỉ mục mới.`,
    rubric: [
      'Chỉ đúng nguyên nhân: chỉ mục đơn lẻ trên customer_id không hỗ trợ điều kiện status và ORDER BY created_at, buộc PostgreSQL quét 12.000 dòng rồi lọc và sắp xếp',
      'Dẫn chứng đúng: EXPLAIN trước Index Scan rows=12000, Filter status, Rows Removed by Filter 11980, bước Sort, Execution Time 1,2 giây; sau chỉ mục hợp lẻ không có Sort, Execution Time 0,055 ms',
      'Giải thích đúng chỉ mục hợp lẻ: cột equality (customer_id, status) đặt trước, cột ORDER BY (created_at) đặt sau, dữ liệu trong index đã được sắp xếp trước',
      'Đề xuất sửa đúng: CREATE INDEX idx_orders_customer_status_created ON orders (customer_id, status, created_at DESC)',
      'Có phòng ngừa: EXPLAIN trong PR, theo dõi chỉ mục chưa dùng, không tạo quá nhiều chỉ mục hợp lẻ',
    ],
    tags: ['postgresql', 'composite-index', 'order-by', 'explain-analyze', 'query-optimization', 'index', 'single-column-index'],
  },
  {
    id: 'lab-sql-111',
    category: 'sql',
    title: 'Deadlock hai giao dịch cập nhật tồn kho theo thứ tự khác (log deadlock detected với pid và relation id khớp)',
    level: 'mid',
    scenario: `**Bối cảnh.** Hệ thống **KhoViet** (Spring Boot 3.3, Java 17, PostgreSQL 15.6 trên RDS) quản lý tồn kho sản phẩm trong bảng {{products}} (2 triệu dòng) và bảng {{inventory_items}} (5 triệu dòng). Hai giao dịch cùng cập nhật tồn kho nhưng theo thứ tự khác nhau:

Giao dịch A (mã đơn hàng #A1001):
  1. UPDATE products SET stock = stock - 5 WHERE id = 1001;
  2. UPDATE products SET stock = stock - 5 WHERE id = 1002;
  3. UPDATE inventory_items SET reserved = reserved + 5 WHERE product_id = 1001;

Giao dịch B (mã đơn hàng #B2002):
  1. UPDATE products SET stock = stock - 3 WHERE id = 1002;
  2. UPDATE products SET stock = stock - 3 WHERE id = 1001;
  3. UPDATE inventory_items SET reserved = reserved + 3 WHERE product_id = 1002;

Khi hai giao dịch chạy đồng thời, giao dịch A khóa sản phẩm 1001 rồi chờ khóa sản phẩm 1002, còn giao dịch B khóa sản phẩm 1002 rồi chờ khóa sản phẩm 1001 -> deadlock. PostgreSQL phát hiện và hủy một trong hai giao dịch.

**Việc bạn có.** Một artifact: log PostgreSQL ghi "deadlock detected" chứa process ID (pid) và relation ID (OID) của các bảng liên quan. Hãy phân tích log, xác định nguyên nhân, và đề xuất cách sửa để tránh deadlock.`,
    artifacts: [
      {
        name: 'postgresql-deadlock.log',
        lang: 'text',
        content: `-- PostgreSQL 15.6 deadlock log, 2026-12-10 14:32:18 +07
-- Process 23454: giao dịch A (mã đơn #A1001), user orderapp
-- Process 23459: giao dịch B (mã đơn #B2002), user orderapp
-- Bảng liên quan: products (relation OID 24591), inventory_items (relation OID 24592)

2026-12-10 14:32:18.442 +07,23454,pg12345,1234,"kho-viet","orderapp",1733818338,442,,"deadlock detected","ERROR","deadlock detected",,,,,,,,,
2026-12-10 14:32:18.442 +07,23454,pg12345,1234,"kho-viet","orderapp",1733818338,442,,"Process 23454 waits for ShareLock on transaction 789012; blocked by process 23459.","LOG","",,,,,,,,,
2026-12-10 14:32:18.442 +07,23454,pg12345,1234,"kho-viet","orderapp",1733818338,442,,"Process 23454: UPDATE products SET stock = stock - 5 WHERE id = 1001;","LOG","",,,,,,,,,
2026-12-10 14:32:18.442 +07,23454,pg12345,1234,"kho-viet","orderapp",1733818338,442,,"Process 23459: UPDATE products SET stock = stock - 3 WHERE id = 1002;","LOG","",,,,,,,,,
2026-12-10 14:32:18.442 +07,23454,pg12345,1234,"kho-viet","orderapp",1733818338,442,,"Process 23459 waits for ShareLock on transaction 789011; blocked by process 23454.","LOG","",,,,,,,,,
2026-12-10 14:32:18.442 +07,23454,pg12345,1234,"kho-viet","orderapp",1733818338,442,,"Process 23459: UPDATE products SET stock = stock - 3 WHERE id = 1002;","LOG","",,,,,,,,,
2026-12-10 14:32:18.442 +07,23454,pg12345,1234,"kho-viet","orderapp",1733818338,442,,"DETAIL: Process 23454 holds RowExclusiveLock on tuple (0,12) in relation 24591 (products);","LOG","",,,,,,,,,
2026-12-10 14:32:18.442 +07,23454,pg12345,1234,"kho-viet","orderapp",1733818338,442,,"          waits for ShareLock on transaction 789012.","LOG","",,,,,,,,,
2026-12-10 14:32:18.442 +07,23454,pg12345,1234,"kho-viet","orderapp",1733818338,442,,"       Process 23459 holds RowExclusiveLock on tuple (0,18) in relation 24591 (products);","LOG","",,,,,,,,,
2026-12-10 14:32:18.442 +07,23454,pg12345,1234,"kho-viet","orderapp",1733818338,442,,"          waits for ShareLock on transaction 789011.","LOG","",,,,,,,,,
2026-12-10 14:32:18.442 +07,23454,pg12345,1234,"kho-viet","orderapp",1733818338,442,,"HINT: See server log for query details.","LOG","",,,,,,,,,
2026-12-10 14:32:18.442 +07,23454,pg12345,1234,"kho-viet","orderapp",1733818338,442,,"ERROR: deadlock detected","ERROR","deadlock detected",,,,,,,,,
-- Kết quả: Process 23454 bị chọn làm victim, transaction bị rollback. Process 23459 tiếp tục hoàn thành.
-- Relation OID 24591 là bảng products, xuất hiện đồng nhất cho cả hai process.`,
      },
    ],
    questions: [
      'Tại sao hai giao dịch cập nhật tồn kho lại bị deadlock, mặc dù chúng cập nhật sản phẩm khác nhau (1001 và 1002)?',
      'Trong log deadlock, process ID (pid) và relation ID (OID) của các bảng có ý nghĩa gì, và chúng khớp nhau như thế nào?',
      'Bạn sẽ sửa code thế nào để tránh deadlock này tái diễn?',
    ],
    hints: [
      'Deadlock xảy ra khi giao dịch A khóa tài nguyên X rồi chờ Y, còn giao dịch B khóa Y rồi chờ X. Ở đây cả hai giao dịch khóa cùng bảng products nhưng theo thứ tự ngược lại với các sản phẩm khác nhau.',
      'pid là mã tiến trình PostgreSQL của mỗi giao dịch (23454 và 23459). relation OID (24591) là mã định danh của bảng products trong catalog PostgreSQL, xuất hiện đồng nhất cho cả hai process vì chúng khóa cùng một bảng.',
      'Cách sửa đơn giản nhất là các giao dịch phải khóa các tài nguyên theo cùng một thứ tự (ví dụ: luôn cập nhật products trước, rồi mới cập nhật inventory_items, và luôn theo thứ tự id tăng dần).',
    ],
    answer: `**Tóm tắt:** Hai giao dịch cập nhật tồn kho theo thứ tự ngược nhau gây deadlock. Giao dịch A khóa hàng products id=1001 rồi chờ khóa products id=1002; giao dịch B khóa hàng products id=1002 rồi chờ khóa hàng products id=1001. PostgreSQL phát hiện chuỗi chờ khóa vòng tròn và hủy giao dịch A (process 23454). Log ghi deadlock detected với process ID 23454 và 23459, relation OID 24591 (bảng products) khớp nhau cho cả hai process. Cách sửa: luôn khóa tài nguyên theo thứ tự cố định (ví dụ: cập nhật products theo id tăng dần trước, rồi mới cập nhật inventory_items) để không tạo thành chuỗi chờ vòng tròn.

### Kiến thức nền: deadlock là gì
**Deadlock (khóa chết)** xảy ra khi hai hoặc nhiều giao dịch chờ nhau thành vòng tròn: giao dịch A giữ khóa trên tài nguyên X và chờ tài nguyên Y, giao dịch B giữ khóa trên Y và chờ X. Hai giao dịch đều đứng yên, không ai có thể tiếp tục.

PostgreSQL có bộ phát hiện deadlock tự động. Khi phát hiện chuỗi chờ vòng tròn, PostgreSQL chọn một giao dịch làm "victim", hủy transaction đó (rollback), và báo lỗi "deadlock detected" cho ứng dụng. Giao dịch còn lại được phép tiếp tục.

Trong log PostgreSQL, mỗi quá trình cơ sở dữ liệu có một **process ID (pid)** duy nhất. Mỗi bảng trong cơ sở dữ liệu có một **relation OID** (mã đối tượng) trong catalog. Khi ghi log deadlock, PostgreSQL liệt kê pid của các giao dịch tham gia và relation OID của các bảng bị khóa, giúp bạn xác định chính xác những giao dịch và bảng nào tham gia vào deadlock.

### Nguyên nhân gốc, từng bước
1. Giao dịch A (process 23454) bắt đầu: UPDATE products SET stock = stock - 5 WHERE id = 1001; -> PostgreSQL khóa hàng id=1001 trong bảng products (relation OID 24591).
2. Giao dịch B (process 23459) bắt đầu: UPDATE products SET stock = stock - 3 WHERE id = 1002; -> PostgreSQL khóa hàng id=1002 trong bảng products (relation OID 24591).
3. Giao dịch A tiếp tục: UPDATE products SET stock = stock - 5 WHERE id = 1002; -> A cần khóa hàng id=1002 nhưng B đang giữ khóa -> A chờ.
4. Giao dịch B tiếp tục: UPDATE products SET stock = stock - 3 WHERE id = 1001; -> B cần khóa hàng id=1001 nhưng A đang giữ khóa -> B chờ.
5. Chuỗi chờ vòng tròn: A giữ 1001 chờ 1002, B giữ 1002 chờ 1001 -> deadlock.
6. PostgreSQL phát hiện chuỗi chờ vòng tròn, chọn process 23454 làm victim, rollback transaction của A.
7. Process 23459 (giao dịch B) được phép tiếp tục và hoàn thành.

### Dẫn chứng
- Artifact (postgresql-deadlock.log): **Process 23454 waits for ShareLock on transaction 789012; blocked by process 23459** và **Process 23459 waits for ShareLock on transaction 789011; blocked by process 23454** -> chuỗi chờ vòng tròn.
- Cả hai process đều tham gia deadlock trên **relation 24591 (products)**: Process 23454 holds RowExclusiveLock on tuple (0,12) in relation 24591, Process 23459 holds RowExclusiveLock on tuple (0,18) in relation 24591.
- Relation OID 24591 xuất hiện đồng nhất cho cả hai process, xác nhận chúng khóa cùng một bảng (products).
- Kết quả: **ERROR: deadlock detected**, process 23454 bị rollback, process 23459 hoàn thành.

### Cách sửa
**Quy tắc vàng: luôn khóa tài nguyên theo cùng một thứ tự.** Ví dụ, sửa cả hai giao dịch để luôn cập nhật products theo id tăng dần trước, rồi mới cập nhật inventory_items:

Giao dịch A (sửa):
  1. UPDATE products SET stock = stock - 5 WHERE id = 1001;
  2. UPDATE products SET stock = stock - 5 WHERE id = 1002;
  3. UPDATE inventory_items SET reserved = reserved + 5 WHERE product_id = 1001;

Giao dịch B (sửa):
  1. UPDATE products SET stock = stock - 3 WHERE id = 1001;
  2. UPDATE products SET stock = stock - 3 WHERE id = 1002;
  3. UPDATE inventory_items SET reserved = reserved + 3 WHERE product_id = 1002;

Hoặc đơn giản hơn: nếu hai giao dịch chỉ cần cập nhật products, hãy đảm bảo chúng luôn cập nhật theo thứ tự id tăng dần. Nếu giao dịch cần cập nhật products 1001 và 1002, hãy luôn cập nhật 1001 trước 1002.

Các biện pháp bổ trợ:
- Giữ transaction ngắn ngủi: chỉ giữ khóa trong thời gian tối thiểu.
- Dùng SELECT ... FOR UPDATE theo thứ tự cố định nếu cần đọc trước khi ghi.
- Xử lý lỗi deadlock trong ứng dụng: bắt SQLException với SQLState '40001' (serialization_failure) và retry giao dịch.

### Phòng ngừa
- Quy tắc review: mọi giao dịch cập nhật nhiều hàng/bảng phải khóa theo thứ tự cố định (ví dụ: theo id tăng dần).
- Giữ transaction ngắn, tránh giữ khóa trong khi gọi API ngoài hoặc thực hiện I/O lâu.
- Theo dõi log PostgreSQL để phát hiện deadlock sớm, thiết lập cảnh báo khi số lượng deadlock tăng.
- Trong code Java, bắt SQLException với SQLState '40001' và retry giao dịch thay vì hiển thị lỗi cho người dùng.

> Senior tip: **Deadlock không phải do "câu SQL sai" mà do "thứ tự khóa không nhất quán".** Hai giao dịch có thể cập nhật dữ liệu khác nhau hoàn toàn, nhưng nếu chúng khóa cùng tập hợp tài nguyên theo thứ tự ngược lại, deadlock chắc chắn sẽ xảy ra khi chúng chạy đồng thời. Cách sửa rẻ nhất và hiệu quả nhất là thống nhất thứ tự khóa trên toàn hệ thống — ví dụ: luôn cập nhật bảng cha trước bảng con, luôn cập nhật theo id tăng dần. Và hãy luôn viết code nhận biết deadlock (SQLState 40001) để retry tự động, thay để để lỗi lan tới người dùng.`,
    rubric: [
      'Chỉ đúng nguyên nhân: hai giao dịch cập nhật tồn kho theo thứ tự ngược nhau, tạo thành chuỗi chờ khóa vòng tròn trên cùng bảng products',
      'Dẫn chứng đúng: log ghi Process 23454 chờ Process 23459 và ngược lại, relation OID 24591 (products) khớp cho cả hai process, pid 23454 và 23459 là mã tiến trình riêng biệt',
      'Giải thích đúng deadlock: giao dịch A giữ khóa X chờ Y, giao dịch B giữ khóa Y chờ X; PostgreSQL phát hiện chuỗi vòng tròn và hủy một giao dịch',
      'Đề xuất sửa đúng: luôn khóa tài nguyên theo thứ tự cố định (ví dụ: cập nhật products theo id tăng dần trước, rồi mới inventory_items), giữ transaction ngắn',
      'Có phòng ngừa: bắt SQLException SQLState 40001 để retry, theo dõi log deadlock, quy tắc review thứ tự khóa',
    ],
    tags: ['postgresql', 'deadlock', 'transaction', 'concurrency', 'inventory', 'process-id', 'relation-oid'],
  },
  {
    id: 'lab-sql-112',
    category: 'sql',
    title: 'Index không được dùng do implicit casting varchar sang numeric',
    level: 'senior',
    scenario: `### Bối cảnh
Hệ thống ngân hàng điện tử có bảng {{transactions}} chứa 50 triệu dòng, cột {{phone}} kiểu {{varchar(20)}} lưu số điện thoại khách hàng. Có index {{idx_transactions_phone}} trên cột {{phone}}. Truy vấn tìm giao dịch theo số điện thoại chạy chậm bất thường: 8–12 giây thay vì < 50ms.

### Triệu chứng
- {{EXPLAIN ANALYZE}} cho thấy **Seq Scan** trên 50 triệu dòng thay vì **Index Scan**
- Filter hiển thị: {{Filter: ((phone)::numeric = 84901234567)}}
- CPU cao, I/O đọc toàn bảng (shared read ~3.8GB)
- Tham số truyền vào là kiểu {{numeric}} (từ ORM/Java {{BigDecimal}}), cột DB là {{varchar}}

### Số liệu
- Bảng: 50,000,000 rows, ~4.2 GB
- Index: {{idx_transactions_phone}} (btree trên {{phone}}), ~1.1 GB
- Thời gian thực thi Seq Scan: 8,400ms
- Thời gian kỳ vọng Index Scan: < 50ms`,
    artifacts: [
      {
        name: 'explain-analyze.txt',
        lang: 'text',
        content: `EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT)
SELECT * FROM transactions WHERE phone = 84901234567;
                                                                  QUERY PLAN
---------------------------------------------------------------------------------------------------------------------------------------
 Seq Scan on transactions  (cost=0.00..1850000.00 rows=1 width=248) (actual time=1200.456..8400.123 rows=1 loops=1)
   Filter: ((phone)::numeric = 84901234567)
   Rows Removed by Filter: 49999999
   Buffers: shared hit=12500 read=487500
 Planning Time: 0.124 ms
 Execution Time: 8400.567 ms
(6 rows)`
      },
      {
        name: 'table-definition.sql',
        lang: 'sql',
        content: `-- Bảng transactions
CREATE TABLE transactions (
    id          bigserial PRIMARY KEY,
    phone       varchar(20) NOT NULL,
    amount      numeric(18,2) NOT NULL,
    status      varchar(20) NOT NULL,
    created_at  timestamptz NOT NULL DEFAULT now()
);

-- Index trên cột phone
CREATE INDEX idx_transactions_phone ON transactions (phone);

-- 50 triệu dòng dữ liệu mẫu
-- INSERT ... (50M rows)`
      }
    ],
    questions: [
      'Tại sao PostgreSQL không sử dụng index idx_transactions_phone khi cột phone có index? Dẫn chứng từ EXPLAIN ANALYZE.',
      'Cơ chế implicit casting nào đã xảy ra và tại sao nó ngăn chặn việc dùng index?',
      'Có ít nhất 2 cách sửa vấn đề này, ưu tiên cách nào cho production?'
    ],
    hints: [
      'Chú ý Filter trong EXPLAIN: ((phone)::numeric = 84901234567) — cột varchar bị ép sang numeric',
      'PostgreSQL không thể dùng index btree trên varchar khi biểu thức tìm kiếm áp dụng function/ép kiểu lên cột index'
    ],
answer: `### Nguyên nhân gốc
**Implicit casting (ép kiểu ngầm) từ varchar sang numeric trên cột index khiến PostgreSQL không thể sử dụng index btree.**

Khi truy vấn {{WHERE phone = 84901234567}} với tham số kiểu {{numeric}} (từ Java {{BigDecimal}} hoặc literal số), PostgreSQL tự động ép kiểu cột {{phone}} (varchar) sang {{numeric}} để so sánh. Biểu thức {{(phone)::numeric}} không khớp với định nghĩa index {{CREATE INDEX ON transactions (phone)}} — index lưu giá trị {{varchar}} gốc, không lưu giá trị sau khi ép kiểu.

### Dẫn chứng
- **EXPLAIN ANALYZE** dòng Filter: {{Filter: ((phone)::numeric = 84901234567)}} — rõ ràng cột {{phone}} bị ép sang {{numeric}} trước khi so sánh.
- **Seq Scan** thay vì **Index Scan** — planner không thể dùng index {{idx_transactions_phone}} vì biểu thức tìm kiếm không khớp cột index.
- **Rows Removed by Filter: 49999999** — quét toàn bộ 50 triệu dòng, loại bỏ sau khi ép kiểu.

### Cách sửa
**Cách 1 (Khuyên dùng cho production): Ép kiểu tham số sang varchar tại ứng dụng/Java.**
~~~java
// Sai: BigDecimal phoneParam = new BigDecimal("84901234567");
// Đúng: String phoneParam = "84901234567";
String sql = "SELECT * FROM transactions WHERE phone = ?";
ps.setString(1, phoneParam);  // Truyền String, KHÔNG truyền BigDecimal
~~~
Khi tham số là {{varchar}}, PostgreSQL so sánh {{varchar = varchar}}, index được dùng ngay.

**Cách 2: Tạo functional index trên biểu thức ép kiểu (nếu không thể sửa ứng dụng ngay).**
~~~sql
CREATE INDEX idx_transactions_phone_numeric ON transactions ((phone)::numeric);
~~~
Index này khớp với Filter {{(phone)::numeric = ...}}. Tuy nhiên tốn dung lượng thêm và chậm hơn index varchar gốc.

**Cách 3: Đổi kiểu cột phone sang numeric (bigint) — chỉ khi migration được phép.**
~~~sql
ALTER TABLE transactions ALTER COLUMN phone TYPE bigint USING phone::bigint;
~~~
Cần kiểm tra dữ liệu sạch (chỉ chứa số) trước khi đổi kiểu.

### Phòng ngừa
- **Luôn truyền tham số đúng kiểu với cột DB** — dùng {{PreparedStatement.setString}} cho cột varchar, {{setLong/setBigDecimal}} cho cột numeric.
- **Cấu hình ORM (Hibernate/JPA) đúng kiểu**: {{@Column(columnDefinition = "varchar(20)")}} kèm {{String}} field, không dùng {{BigDecimal}} cho cột varchar.
- **Bật {{log_min_duration_statement}}** để bắt truy vấn chậm, review EXPLAIN tìm implicit cast.
- **Code review**: kiểm tra mọi {{WHERE}} clause có ép kiểu ngầm không (cast, ::, function trên cột index).`,
    rubric: [
      'Chỉ đúng nguyên nhân: implicit cast varchar->numeric trên cột index khiến index btree không khớp',
      'Dẫn chứng đúng: trích dòng Filter ((phone)::numeric = ...) từ EXPLAIN ANALYZE, chỉ ra Seq Scan thay vì Index Scan',
      'Giải thích đúng cơ chế: index lưu giá trị varchar gốc, biểu thức (phone)::numeric không khớp định nghĩa index',
      'Đề xuất ít nhất 2 cách sửa: 1) sửa ứng dụng truyền String, 2) functional index (phone)::numeric, 3) đổi kiểu cột',
      'Có phòng ngừa: truyền tham số đúng kiểu, cấu hình ORM đúng, bật log slow query, code review tìm cast ngầm'
    ],
    tags: ['postgresql', 'index', 'implicit-cast', 'varchar', 'numeric', 'seq-scan', 'performance', 'explain-analyze'],
  },
  {
    id: 'lab-sql-113',
    category: 'sql',
    title: 'Deadlock giữa 2 transaction cập nhật số dư theo thứ tự ngược',
    level: 'senior',
    scenario: `### Bối cảnh
Hệ thống ví điện tử xử lý chuyển tiền nội bộ. Bảng {{wallets}} lưu số dư người dùng. Hai giao dịch chuyển tiền chạy song song:
- Giao dịch A: User 1001 → User 1002 (chuyển 500k)
- Giao dịch B: User 1002 → User 1001 (chuyển 300k)

Mỗi giao dịch thực hiện 2 UPDATE trên cùng bảng {{wallets}} nhưng theo thứ tự ngược nhau.

### Triệu chứng
- PostgreSQL log báo: {{ERROR: deadlock detected}}
- Process 12345 bị chọn làm victim, rollback
- Process 12346 tiếp tục và commit thành công
- Ứng dụng nhận SQLException SQLState '40P01' (deadlock_detected)

### Số liệu
- Bảng wallets: ~2 triệu hàng, index PK trên {{user_id}}
- Tần suất deadlock: ~15 lần/ngày ở giờ cao điểm
- Thời gian transaction trung bình: 12ms`,
    artifacts: [
      {
        name: 'postgresql-deadlock.log',
        lang: 'text',
        content: `2026-11-15 14:32:11.456 ICT [12345] ERROR:  deadlock detected
2026-11-15 14:32:11.456 ICT [12345] DETAIL:  Process 12345 waits for ShareLock on transaction 456789; blocked by process 12346.
	Process 12345 holds RowExclusiveLock on tuple (0,5) of relation 16421 (wallets).
	Process 12346 holds RowExclusiveLock on tuple (0,8) of relation 16421 (wallets).
	Process 12346 waits for ShareLock on transaction 456788; blocked by process 12345.
2026-11-15 14:32:11.456 ICT [12345] HINT:  See server log for query details.
2026-11-15 14:32:11.456 ICT [12345] STATEMENT:  UPDATE wallets SET balance = balance - 500000 WHERE user_id = 1002
2026-11-15 14:32:11.456 ICT [12346] STATEMENT:  UPDATE wallets SET balance = balance - 300000 WHERE user_id = 1001
2026-11-15 14:32:11.456 ICT [12345] CONTEXT:  SQL statement "UPDATE wallets SET balance = balance - 500000 WHERE user_id = 1002"
2026-11-15 14:32:11.456 ICT [12345] ERROR:  current transaction is aborted, commands ignored until end of transaction block`
      },
      {
        name: 'transaction-code.java',
        lang: 'java',
        content: `// Giao dịch A: User 1001 -> User 1002 (chuyển 500k)
@Transactional
public void transferA() {
    // Bước 1: Trừ tiền người gửi (user 1001)
    jdbc.update("UPDATE wallets SET balance = balance - ? WHERE user_id = ?", 500000, 1001);
    // Bước 2: Cộng tiền người nhận (user 1002)
    jdbc.update("UPDATE wallets SET balance = balance + ? WHERE user_id = ?", 500000, 1002);
}

// Giao dịch B: User 1002 -> User 1001 (chuyển 300k) - THỨ TỰ NGƯỢC
@Transactional
public void transferB() {
    // Bước 1: Trừ tiền người gửi (user 1002) — KHÁC VỚI A
    jdbc.update("UPDATE wallets SET balance = balance - ? WHERE user_id = ?", 300000, 1002);
    // Bước 2: Cộng tiền người nhận (user 1001) — KHÁC VỚI A
    jdbc.update("UPDATE wallets SET balance = balance + ? WHERE user_id = ?", 300000, 1001);
}`
      }
    ],
    questions: [
      'Tại sao deadlock xảy ra giữa 2 giao dịch này? Giải thích cơ chế chờ khóa vòng tròn.',
      'Từ log PostgreSQL, hãy chỉ ra 2 process ID, relation OID, và tuple nào bị khóa bởi process nào.',
      'Đề xuất cách sửa gốc rễ và biện pháp phòng ngừa cho production.'
    ],
    hints: [
      'Chú ý log: Process 12345 chờ Process 12346 VÀ Process 12346 chờ Process 12345 — chuỗi chờ vòng tròn',
      'Cả 2 process đều khóa trên relation 16421 (wallets) nhưng tuple khác nhau: tuple (0,5) và tuple (0,8)'
    ],
    answer: `### Nguyên nhân gốc
**Hai giao dịch cập nhật cùng tập hợp hàng (user 1001 và 1002) trên bảng wallets nhưng theo thứ tự ngược nhau, tạo thành chuỗi chờ khóa vòng tròn (circular wait).**

- Giao dịch A: khóa user 1001 trước → chờ khóa user 1002
- Giao dịch B: khóa user 1002 trước → chờ khóa user 1001
- PostgreSQL phát hiện deadlock, chọn một process làm victim (12345) rollback, process kia (12346) tiếp tục.

### Dẫn chứng
- **Log deadlock**: {{Process 12345 waits for ShareLock on transaction 456789; blocked by process 12346}} VÀ {{Process 12346 waits for ShareLock on transaction 456788; blocked by process 12345}} — chuỗi chờ vòng tròn rõ rệt.
- **Relation OID 16421 (wallets)** xuất hiện cho cả hai process — xác nhận cùng một bảng.
- **Tuple (0,5) do Process 12345 giữ**, **Tuple (0,8) do Process 12346 giữ** — mỗi process giữ khóa hàng mà process kia cần.
- **STATEMENT** cuối cùng của process 12345: {{UPDATE wallets SET balance = balance - 500000 WHERE user_id = 1002}} — đang chờ khóa user 1002.
- **STATEMENT** của process 12346: {{UPDATE wallets SET balance = balance - 300000 WHERE user_id = 1001}} — đang chờ khóa user 1001.

### Cách sửa
**Quy tắc vàng: Luôn khóa tài nguyên theo cùng một thứ tự cố định trên toàn hệ thống.**

Sửa cả hai giao dịch để luôn cập nhật theo {{user_id}} tăng dần:
~~~java
// Giao dịch A (sửa): luôn cập nhật user_id nhỏ trước
@Transactional
public void transferAFixed() {
    long from = 1001, to = 1002;
    long first = Math.min(from, to);   // 1001
    long second = Math.max(from, to);  // 1002
    
    jdbc.update("UPDATE wallets SET balance = balance - ? WHERE user_id = ?", 500000, first);
    jdbc.update("UPDATE wallets SET balance = balance + ? WHERE user_id = ?", 500000, second);
}

// Giao dịch B (sửa): khóa 1001 truoc, 1002 sau (tang dan) de tranh deadlock,
// nhung cong/tru tien o nguoi dung dung: tru tu nguoi gui 1002, cong cho nguoi nhan 1001.
@Transactional
public void transferBFixed() {
    long from = 1002, to = 1001;
    long first = Math.min(from, to);   // 1001: khoa truoc
    long second = Math.max(from, to);  // 1002: khoa sau
    
    jdbc.update("UPDATE wallets SET balance = balance + ? WHERE user_id = ?", 300000, first);   // +300k cho 1001 (nguoi nhan)
    jdbc.update("UPDATE wallets SET balance = balance - ? WHERE user_id = ?", 300000, second);  // -300k tu 1002 (nguoi gui)
}
~~~

**Biện pháp bổ trợ (bắt buộc cho production):**
1. **Retry tự động khi gặp deadlock** — bắt SQLException SQLState '40P01' và retry giao dịch (exponential backoff, max 3 lần).
2. **Giữ transaction ngắn** — không gọi API ngoài, không I/O trong transaction.
3. **SELECT ... FOR UPDATE theo thứ tự cố định** nếu cần đọc trước khi ghi.

### Phòng ngừa
- **Quy tắc code review**: mọi transaction cập nhật nhiều hàng/bảng phải khóa theo thứ tự cố định (ví dụ: theo PK tăng dần).
- **Static analysis / lint**: kiểm tra thứ tự UPDATE trong transaction.
- **Monitoring**: theo dõi log PostgreSQL deadlock, alert khi tăng đột biến.
- **Application-level retry**: implement {{@Retryable}} cho transaction, xử lý SQLState '40P01'.

> Senior tip: **Deadlock không phải bug của PostgreSQL — là hậu quả thiết kế ứng dụng cho phép thứ tự khóa không nhất quán.** Hai giao dịch hoàn toàn hợp lệ khi chạy riêng lẻ, nhưng chạy song song với thứ tự ngược lại thì chắc chắn deadlock. Cách sửa rẻ nhất: thống nhất thứ tự khóa toàn hệ thống (luôn theo PK tăng dần). Và **luôn viết retry cho deadlock** — đây là lỗi transient (SQLState 40P01), không phải lỗi logic nghiệp vụ. Đừng để SQLException lan ra UI, hãy retry im lặng 2–3 lần rồi mới báo lỗi.`,
    rubric: [
      'Chỉ đúng nguyên nhân: 2 giao dịch cập nhật cùng 2 user (1001, 1002) theo thứ tự ngược, tạo chuỗi chờ khóa vòng tròn',
      'Dẫn chứng đúng: trích từ log — PID 12345 và 12346, relation OID 16421 (wallets), tuple (0,5) và (0,8), statement chờ nhau',
      'Giải thích đúng cơ chế deadlock: A giữ 1001 chờ 1002, B giữ 1002 chờ 1001; PostgreSQL chọn victim rollback',
      'Đề xuất sửa gốc rễ: luôn cập nhật theo user_id tăng dần (Math.min/max), giữ transaction ngắn',
      'Có phòng ngừa: retry SQLState 40P01, monitoring deadlock log, code review thứ tự khóa, static analysis'
    ],
    tags: ['postgresql', 'deadlock', 'transaction', 'concurrency', 'wallet', 'transfer', 'circular-wait', 'retry', 'sqlstate-40p01'],
  },
  {
    id: 'lab-sql-114',
    category: 'sql',
    title: 'Báo cáo doanh thu hôm nay chậm 28 giây: work_mem quá thấp khiến SORT tràn ra đĩa (temp file)',
    level: 'senior',
    scenario: `### Bối cảnh
Hệ thống bán lẻ **QuickSale** (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 15.6 trên RDS, 8 vCPU / 64 GB RAM). Bảng {{order_lines}} lưu chi tiết đơn hàng: **50 triệu dòng** (~12 GB heap). Cột {{created_at}} có index B-tree, cột {{product_id}} có index. Mỗi sáng đội giao dịch chạy báo cáo: tổng số lượng và doanh thu theo sản phẩm trong ngày, sắp xếp theo doanh thu giảm dần, lấy top 50.

### Triệu chứng (05/06/2026, 08:15)
- Báo cáo chạy **28 giây**, CPU RDS nhảy 100% một core, I/O đọc đĩa tăng đột biến.
- Cùng câu truy vấn, ngày hôm qua chạy 1,2 giây. Không ai đổi code, không thêm index.
- pg_stat_activity cho thấy session báo cáo trạng thái **active**, wait_event **DataFileRead** (đọc từ temp file).

### Số liệu
- Bảng order_lines: 50.000.000 hàng, ~12 GB heap
- work_mem hiện tại: **4 MB** (mặc định PostgreSQL)
- log_temp_files: tắt (không ghi temp file vào log)
- Dung lượng temp file ước lượng: ~145 MB (từ EXPLAIN ANALYZE)`,
    artifacts: [
      {
        name: 'explain-analyze-report.txt',
        lang: 'text',
        content: `QUERY PLAN
Limit  (cost=1.25..145678.90 rows=50 width=48) (actual time=1200.500..28105.400 rows=50 loops=1)
  ->  Sort  (cost=1.25..145678.90 rows=1200000 width=48) (actual time=1200.490..28100.200 rows=1200000 loops=1)
        Sort Key: (sum(quantity * price)) DESC
        Sort Method: external merge  Disk: 145832kB
        ->  HashAggregate  (cost=1.25..123456.78 rows=1200000 width=48) (actual time=800.300..11500.600 rows=1200000 loops=1)
              Group Key: product_id
              ->  Bitmap Heap Scan on order_lines  (cost=1.25..98765.43 rows=1200000 width=24) (actual time=10.200..800.200 rows=1200000 loops=1)
                    Recheck Cond: (created_at >= '2026-06-04 00:00:00+07'::timestamp)
                    Heap Blocks: exact=345678
                    ->  Bitmap Index Scan on idx_order_lines_created_at  (cost=0.00..3456.78 rows=1200000 width=0) (actual time=5.100..10.100 rows=1200000 loops=1)
                          Index Cond: (created_at >= '2026-06-04 00:00:00+07'::timestamp)
Planning time: 2.500 ms
Execution Time: 28105.400 ms`,
      },
      {
        name: 'show-work-mem.txt',
        lang: 'text',
        content: `quicksale=# SHOW work_mem;
 work_mem
----------
 4MB
(1 row)

quicksale=# SHOW log_temp_files;
 log_temp_files
----------------
 -1
(1 row)

-- log_temp_files = -1 (tat): PostgreSQL KHONG ghi temp file vao log.
-- work_mem = 4MB: moi phep SORT/HASH trong mot cau chi duoc dung 4 MB RAM.`,
      },
      {
        name: 'pg-stat-user-tables.txt',
        lang: 'text',
        content: `quicksale=# SELECT relname, n_live_tup, n_dead_tup, last_analyze, last_autoanalyze
FROM pg_stat_user_tables WHERE relname = 'order_lines';
      relname     |  n_live_tup  | n_dead_tup |       last_analyze       | last_autoanalyze
------------------+--------------+------------+--------------------------+------------------
 order_lines      | 50000000     | 245000     | 2026-06-03 03:00:00+07 | 2026-06-04 02:15:00+07`,
      },
    ],
    questions: [
      'Tai sao bao cao cham 28 giay du co index tren created_at va product_id? Dan chung tu EXPLAIN ANALYZE.',
      'work_mem dong vai tro gi trong SORT va HASH AGGREGATE? Tai sao work_mem = 4 MB gay tran ra dia?',
      'Ban sua ngan han (hom nay) va dai han (tuan nay) the nao? Giai thich trade-off cua tang work_mem.',
    ],
    hints: [
      'EXPLAIN ANALYZE hien thi Sort Method: external merge Disk: 145832 kB — nghia la du lieu lon hon work_mem, PostgreSQL ghi tep ra dia.',
      'work_mem la bo nho cho MOT phep SORT/HASH trong mot cau truy van (khong phai tong cho toan session). Neu du lieu vuot qua work_mem, PostgreSQL dung tep tam (external merge sort / hash spill).',
    ],
    answer: `### Nguyen nhan goc
Cau bao cao GROUP BY product_id tren 1,2 trieu hang (khoang 6 thang du lieu) roi SORT theo doanh thu giam dan de lay TOP 50. work_mem = 4 MB qua nho de chua bang bam (hash table) va day sap xep cua 1,2 trieu hang. PostgreLayout khong du RAM nen dung **external merge sort** va **hash spill**, ghi khoang 145 MB ra tep tam tren dia. Viec doc/ghi tep tam cham hon RAM rat nhieu (ms moi lan doc/page) nen Execution Time nhay tu ~1 giay len **28 giay**, CPU core nhay 100% vi I/O cho.

### Dan chung
- **Artifact explain-analyze-report.txt**: Dong {{Sort Method: external merge  Disk: 145832kB}} xac nhan sap xep tran ra dia. {{HashAggregate}} tren 1,2 trieu hang. {{Execution Time: 28105.400 ms}} (28 giay).
- **Artifact show-work-mem.txt**: {{work_mem = 4MB}} (mac dinh), {{log_temp_files = -1}} (tat, khong ghi tep tam vao log nen kho phat hien).
- **Artifact pg-stat-user-tables.txt**: Bang co 50 trieu hang, statistics da phan tich hom nay (last_analyze hom nay) — nen khong van de statistics cu.
- **Trieu chung**: wait_event DataFileRead, CPU 100% mot core, I/O dia tang — khop voi doc/ghi tep tam.

### Cach sua
**Ngan han (hom nay):**
1. Tang work_mem cho session bao cao: {{SET work_mem = '256MB';}} truoc khi chay bao cao, hoac dat cho role giao dich: {{ALTER ROLE report_user SET work_mem = '256MB';}}. Voi 256 MB, bang bam 1,2 trieu hang va sap xep vao RAM, khong ghi tep tam, thoi gian ro xuoi duoi 2 giay.
2. Bat {{log_temp_files = 0}} (hoac 1024) de ghi moi tep tam vao log, de phat hien truy van tran dia.
3. Neu khong the tang work_mem (gioi han RAM), them {{LIMIT}} vao GROUP BY? Khong — GROUP BY phai xuat luat het truoc khi LIMIT. Thay vao do, push filter ngay gan nhat co the de giam so hang vao GROUP BY.

**Dai han (tuan nay):**
1. Xem liet **bang tom tato bao cao hang ngay** (summary table) cap nhat batch moi dem, bao cao doc bang tom tato nho thay van quet 1,2 trieu hang.
2. Neu truy van bao cao chay dong thoi nhieu session, nho work_mem tinh **theo tung phep sort/hash trong tung cau** — 50 session x 256 MB = 12 GB co the lam het RAM. Dat work_mem can bang (vi du 64-128 MB) va theo doi {{pg_stat_database.temp_files}}, {{temp_bytes}}.
3. Them chi muc phu hop neu can (o day index created_at da du de loc, van de la sort/hash sau loc).

### Phong ngua
- Giam doi {{pg_stat_database.temp_files}} va {{temp_bytes}}; bao dong khi tep tam sinh ra nhieu trong gio cao diem.
- Dat {{log_temp_files = 0}} tren production de ghi log moi tep tam.
- Code review: truy van GROUP BY / ORDER BY / DISTINCT tren bang lon phai di kem EXPLAIN ANALYZE, kiem tra co {{external merge}} hoac {{Disk:}} khong.
- Khong de work_mem qua cao toan cuc (anh huong toan session); dung {{ALTER ROLE}} hoac {{SET}}Local cho session bao cao.

> Senior tip: **work_mem tinh cho tung phep toan, khong cho toan cau hay toan session.** Mot cau truy van co 2 phep SORT va 1 phep HASH co the dung den 3 x work_mem RAM. Tang work_mem toan cuc qua cao tren RDS voi nhieu connection de gay OOM hoac swap — h tang cho role/session cu thuc chay bao cao, va theo doi temp_files thay vi doan.`,
    rubric: [
      'Chi dung nguyen nhan: work_mem 4 MB qua nho khien SORT/HASH tran ra dia tep tam, doc/ghi dia cham',
      'Dan chung dung: EXPLAIN ANALYZE Sort Method external merge Disk, tep tam, work_mem = 4MB, Execution Time 28s',
      'Giai thich dung co che: work_mem la bo nho cho moi phep SORT/HASH trong mot cau, vuot qua thi external merge / hash spill',
      'De xuat sua dung: tang work_mem cho session/role bao cao, bat log_temp_files, bang tom tato, can bang RAM nhieu session',
      'Co phong ngua: giam doi temp_files/temp_bytes, code review EXPLAIN tren truy van GROUP BY/ORDER BY lon'
    ],
    tags: ['postgresql', 'work-mem', 'sort', 'hash', 'temp-file', 'external-merge', 'performance', 'explain-analyze', 'reporting'],
  },
  {
    id: 'lab-sql-115',
    category: 'sql',
    title: 'Tim don theo trang thai trong cot JSONB cham 12 giay: thieu chi muc GIN',
    level: 'senior',
    scenario: `### Bo canh
He thong don hang **FastMart** (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 15.6 tren RDS, 8 vCPU / 64 GB RAM). Bang {{orders}} luu don hang: **10 trieu dong** (~4 GB heap). Cot {{payload}} kieu {{jsonb}} luu du lieu linh hoach (trang thai don, vung, ma khuyen mai, metadata…) co cau thuc thay doi theo thoi gian. Doi van hanh thich chay truy van: tim don co trang thai {{paid}} o vung {{HCM}} trong ngay hom nay, xuat ra Excel cho ke toan.

### Trieu chung (12/07/2026, 14:30)
- Truy van {{SELECT * FROM orders WHERE payload ->> 'status' = 'paid' AND payload ->> 'region' = 'HCM' AND created_at >= '2026-07-12'}} chay **12 giay**.
- EXPLAIN cho hien thi **Seq Scan toan bang orders** (10 trieu dong), khong dung chi muc nao.
- Bang da co chi muc B-tree tren {{created_at}} va {{id}}, nhung planner van chon Seq Scan.

### So lieu
- Bang orders: 10.000.000 hang, ~4 GB heap
- Cot payload: jsonb, khong co chi muc
- Chi muc hien co: orders_pkey (id), idx_orders_created_at (created_at)
- Ty le don status=paid: ~15% (1,5 trieu dong), region=HCM: ~20%
- Ty le don vua status=paid va region=HCM: ~3% (300.000 dong)`,
    artifacts: [
      {
        name: 'schema-orders.sql',
        lang: 'sql',
        content: `CREATE TABLE orders (
    id BIGSERIAL PRIMARY KEY,
    customer_id BIGINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    payload JSONB NOT NULL
);
CREATE INDEX idx_orders_created_at ON orders (created_at);
-- KHONG co chi muc tren cot payload (jsonb)`,
      },
      {
        name: 'explain-analyze-jsonb.txt',
        lang: 'text',
        content: `QUERY PLAN
Seq Scan on orders  (cost=0.00..289670.10 rows=300000 width=1200) (actual time=12.300..12100.400 rows=300000 loops=1)
  Filter: ((payload ->> 'status'::text) = 'paid'::text) AND ((payload ->> 'region'::text) = 'HCM'::text) AND (created_at >= '2026-07-12 00:00:00+07'::timestamp)
  Rows Removed by Filter: 9700000
Planning time: 0.800 ms
Execution Time: 12100.400 ms`,
      },
      {
        name: 'pg-stat-user-tables.txt',
        lang: 'text',
        content: `fastmart=# SELECT relname, n_live_tup, n_dead_tup, last_analyze, last_autoanalyze
FROM pg_stat_user_tables WHERE relname = 'orders';
      relname |  n_live_tup | n_dead_tup |       last_analyze       | last_autoanalyze
-------------+-------------+------------+--------------------------+------------------
 orders      | 10000000    | 125000     | 2026-07-12 03:00:00+07 | 2026-07-12 02:15:00+07`,
      },
    ],
    questions: [
      'Tai sao truy van loc tren cot jsonb payload chay Seq Scan toan bang 10 trieu dong?',
      'Chi muc GIN giup gi voi jsonb? jsonb_ops va jsonb_path_ops khac nhau na the nao, chon cai nao cho truy van nay?',
      'Ban sua the nao (chi muc + cau truy van) de truy van chay duoi 100 ms? Dan chung bang EXPLAIN ANALYZE truoc/sau.',
    ],
    hints: [
      'Toan tu {{->>}} trich gia tri van ban tu jsonb; toan tu {{@>}} kiem tra containment (chua cap khoa-gia tri). Chi muc GIN hieu qua voi {{@>}}, {{?}}, {{?|}}, {{?&}}.',
      'jsonb_path_ops chi ho tro {{@>}} (chi muc nho hon, nhanh hon, it toi uu hon cho cac toan tu khac). jsonb_ops ho tro day du hon ({{->}}, {{->>}} co the dung expression index B-tree).',
    ],
    answer: `### Nguyen nhan goc
Cot {{payload}} kieu {{jsonb}} luu du lieu ban cau truc, nhung bang orders **khong co chi muc nao tren cot payload**. Khi truy van loc bang {{payload ->> 'status' = 'paid'}}, PostgreSQL khong the tra cuu chi muc B-tree (chi muc B-tree tren cot jsonb luu toan bo gia tri jsonb, khong dung cho phep so sanh truong con). Do do planner chon **Seq Scan toan bang 10 trieu hang**, danh gia dieu kien loc cho moi hang, loai bo 9,7 trieu hang, giu lai 300.000 hang -> Execution Time 12 giay.

### Dan chung
- **Artifact explain-analyze-jsonb.txt**: {{Seq Scan on orders}}, {{Rows Removed by Filter: 9700000}}, {{Execution Time: 12100.400 ms}} (12 giay). Khong co {{Index Cond}} hay {{Index Only Scan}} trong plan.
- **Artifact schema-orders.sql**: Chi co {{orders_pkey}} va {{idx_orders_created_at}}, khong co chi muc tren {{payload}}.
- **Artifact pg-stat-user-tables.txt**: Statistics da phan tich hom nay (last_analyze hom nay) — khong van de statistics cu.

### Cach sua
1. **Tao chi muc GIN tren cot payload** (phu hop cho truy van containment/status):
   ~~~sql
   CREATE INDEX idx_orders_payload_gin ON orders USING GIN (payload jsonb_path_ops);
   ~~~
   {{jsonb_path_ops}} indexes toan tu containment {{@>}}, chi muc nho hon va nhanh hon {{jsonb_ops}} khi chi dung {{@>}}.
2. **Viet truy van dung {{@>}} thay vi {{->>}} de tan dung GIN index**:
   ~~~sql
   SELECT * FROM orders
   WHERE payload @> '{"status": "paid", "region": "HCM"}'
     AND created_at >= '2026-07-12 00:00:00+07';
   ~~~
   Voi {{jsonb_path_ops}}, EXPLAIN se hien thi {{Bitmap Index Scan on idx_orders_payload_gin}} -> Index Cond tren {{payload @> ...}} -> chi doc 300.000 hang phu hop, thoi gian duoi 100 ms.
3. Neu phai dung {{->>}} (trich truong don le), tao **expression index B-tree**:
   ~~~sql
   CREATE INDEX idx_orders_payload_status ON orders ((payload ->> 'status'));
   CREATE INDEX idx_orders_payload_region ON orders ((payload ->> 'region'));
   ~~~
   Sau do truy van {{payload ->> 'status' = 'paid'}} dung duoc Index Scan tren expression index.

### Phong ngua
- Dan gia truy van jsonb thuc truoc khi chon loai chi muc: {{jsonb_path_ops}} cho containment ({{@>}}), {{jsonb_ops}} neu can cac toan tu khac ({{?}}, {{?|}}, {{?&}}) hoac expression index cho {{->>}}.
- Khong them qua nhieu chi muc GIN (GIN lon va cham cap nhat hon B-tree); chi tao cho cot jsonb duoc loc thuong xuyen.
- Theo doi {{pg_stat_user_indexes.idx_scan}}; neu chi muc GIN khong bao gio duoc dung, can nhac xoa.
- Kiem tra EXPLAIN ANALYZE sau khi them chi muc, dam bao planner thuc su dung index ({{Index Cond}} / {{Bitmap Index Scan}}), khong chi co no trong danh sach chi muc.

> Senior tip: **Chi muc B-tree tren cot jsonb giup du nhien khi truy van so sanh toan bo gia tri jsonb** (vi du payload = '{"status":"paid"}'), khong giup loc truong con. Voi jsonb, h chon GIN cho truy van loc truong, va nho {{jsonb_path_ops}} chi ho tro {{@>}} — neu code dung {{->>}} hoac {{?}}, phai dung {{jsonb_ops}} hoac expression index B-tree. Luon xac minh bang EXPLAIN ANALYZE sau khi tao chi muc: chi muc ton tai khac voi chi muc duoc planner dung.`,
    rubric: [
      'Chi dung nguyen nhan: cot jsonb khong co chi muc, truy van payload->> phai Seq Scan toan bang',
      'Dan chung dung: EXPLAIN Seq Scan, Rows Removed by Filter 9,7 trieu, Execution Time 12s, schema khong co index tren payload',
      'Giai thich dung co che: B-tree tren jsonb khong tra truong con; GIN index hieu qua voi @>/containment',
      'De xuat sua dung: tao GIN index (jsonb_path_ops cho @>), viet truy van dung @>, hoac expression index B-tree cho ->>',
      'Co phong ngua: danh gia jsonb_ops vs jsonb_path_ops, theo doi idx_scan, xac minh EXPLAIN sau tao chi muc'
    ],
    tags: ['postgresql', 'jsonb', 'gin-index', 'jsonb-path-ops', 'expression-index', 'seq-scan', 'performance', 'explain-analyze'],
  },
  {
    id: 'lab-sql-116',
    category: 'sql',
    title: 'Join bang lon thieu chi muc tren cot khoa ngoai: Nested Loop quet nhieu lan',
    level: 'senior',
    scenario: `### Bo canh
He thong **ShopFast** (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 15.6 tren RDS, 8 vCPU / 64 GB RAM). Bang {{order_items}} luu chi tiet don hang: **30 trieu dong** (~9 GB). Bang co chi muc chinh {{order_items_pkey}} tren cot {{id}}, nhung **khong co chi muc tren cot {{order_id}}** (khoa ngoai tham chieu den {{orders}}). Bang {{orders}} co 5 trieu dong, co chi muc {{idx_orders_customer}} tren {{customer_id}}.

### Trieu chung (10/12/2026, 09:30)
API "chi tiet don hang cua khach hang" chay **8 giay**, CPU RDS nhay 90%. Truy van:
~~~sql
SELECT oi.id, oi.product_id, oi.quantity, oi.price
FROM order_items oi
JOIN orders o ON oi.order_id = o.id
WHERE o.customer_id = 7731;
~~~
EXPLAIN ANALYZE cho hien thi **Nested Loop**: Index Scan tren {{idx_orders_customer}} tim don cua khach 7731 (khoang 1.200 don), sau moi don do PostgreSQL **Seq Scan toan bang {{order_items}}** (30 trieu dong) de tim hang co {{order_id}} khop. 1.200 don x 30 trieu dong = 3,6 ty dong duoc doc trong bo nho dem.

### So lieu
- order_items: 30.000.000 hang, ~9 GB, chi muc chi co order_items_pkey (id)
- orders: 5.000.000 hang, chi muc idx_orders_customer (customer_id)
- Khach 7731 co khoang 1.200 don hang
- Mỗi don hang trung binh co 3 hang trong order_items

**Việc bạn làm.** Hai artifact: EXPLAIN ANALYZE truoc khi them chi muc, va EXPLAIN ANALYZE sau khi them chi muc. Hay giai vien sao thieu chi muc tren khoa ngoai lam query cham, va chi muc nao can them.`,
    artifacts: [
      {
        name: 'explain-before.txt',
        lang: 'text',
        content: `QUERY PLAN
--------------------------------------------------------------------------------
Nested Loop  (cost=0.43..10500000.00 rows=3600 width=48) (actual time=0.052..8123.456 rows=3600 loops=1)
  ->  Index Scan using idx_orders_customer on orders o  (cost=0.43..168.43 rows=1200 width=8) (actual time=0.023..1.543 rows=1200 loops=1)
        Index Cond: (customer_id = 7731)
  ->  Seq Scan on order_items oi  (cost=0.00..8750.00 rows=3 width=40) (actual time=3.200..6.700 rows=3 loops=1200)
        Filter: (order_id = o.id)
        Rows Removed by Filter: 29999997
Planning Time: 0.234 ms
Execution Time: 8123.890 ms`,
      },
      {
        name: 'explain-after.txt',
        lang: 'text',
        content: `-- Sau them chi muc: CREATE INDEX idx_order_items_order_id ON order_items (order_id);
QUERY PLAN
--------------------------------------------------------------------------------
Nested Loop  (cost=0.43..1240.43 rows=3600 width=48) (actual time=0.045..8.234 rows=3600 loops=1)
  ->  Index Scan using idx_orders_customer on orders o  (cost=0.43..168.43 rows=1200 width=8) (actual time=0.023..1.543 rows=1200 loops=1)
        Index Cond: (customer_id = 7731)
  ->  Index Scan using idx_order_items_order_id on order_items oi  (cost=0.43..0.85 rows=3 width=40) (actual time=0.004..0.005 rows=3 loops=1200)
        Index Cond: (order_id = o.id)
Planning Time: 0.210 ms
Execution Time: 8.567 ms`,
      },
    ],
    questions: [
      'Tai sao query join 2 bang co chi muc chinh van chay 8 giay? Dan chung tu EXPLAIN ANALYZE.',
      'Tai sao Nested Loop lap 1.200 lan, moi lan Seq Scan toan bang order_items (30 trieu dong)?',
      'Chi muc nao can them de query chay duoi 10 ms, va tai sao chi muc chinh order_items_pkey khong giup?',
    ],
    hints: [
      'Chi muc chinh order_items_pkey tren cot id ho tro tim kiem theo id, khong ho tro tim kiem theo order_id. Join can tim order_items theo order_id, nen can chi muc tren cot do.',
      'Nested Loop lap qua 1.200 don cua khach 7731, moi vong lap can tim hang trong order_items co order_id khop. Khong co chi muc tren order_id thi moi vong lap phai Seq Scan toan bang 30 trieu dong.',
    ],
    answer: `**Tom tat:** Query join {{order_items}} va {{orders}} chay 8 giay vi bang {{order_items}} **khong co chi muc tren cot khoa ngoai {{order_id}}**. Planner dung Nested Loop: lay 1.200 don cua khach 7731 qua index {{idx_orders_customer}}, sau moi don do Seq Scan toan bang {{order_items}} (30 trieu dong) de tim hang co {{order_id}} khop. 1.200 vong lap x 30 trieu dong doc = 3,6 ty dong, thoi gian 8 giay. Them chi muc {{CREATE INDEX idx_order_items_order_id ON order_items (order_id);}} cho phep planner dung Index Scan tren {{order_items}} moi vong lap -> thoi gian giam con 8,5 ms (nhan it hon 1.000 lan).

### Nguyen nhan goc, buoc buoc
1. Bang {{order_items}} 30 trieu dong, chi co chi muc chinh {{order_items_pkey}} tren cot {{id}}. Cot {{order_id}} (khoa ngoai den {{orders}}) **khong co chi muc**.
2. Query co join {{oi.order_id = o.id}} va filter {{o.customer_id = 7731}}. Planner chon Nested Loop: duong ngoai (outer) la Index Scan lay 1.200 don cua khach 7731, duong trong (inner) la tim hang {{order_items}} theo {{order_id}}.
3. Vi khong co chi muc tren {{order_items.order_id}}, moi vong lap Nested Loop phai **Seq Scan toan bang 30 trieu dong** de tim cac hang co {{order_id}} khop. 1.200 don x 30 trieu dong = 3,6 ty dong duoc doc va loc.
4. Chi muc chinh {{order_items_pkey}} tren {{id}} khong giup vi join khong tim kiem theo {{id}}, ma tim kiem theo {{order_id}}.

### Dan chung
- Artifact explain-before.txt: **Nested Loop**, duong trong **Seq Scan on order_items**, {{Rows Removed by Filter: 29999997}}, loops=1200, **Execution Time: 8123.890 ms** (8 giay).
- Artifact explain-after.txt: sau them chi muc, duong trong la **Index Scan using idx_order_items_order_id**, loops=1200 nhung moi vong chi doc 3 hang, **Execution Time: 8.567 ms**.
- So lieu: 1.200 don cua khach 7731, moi don trung binh 3 hang order_items -> 3.600 hang ket qua.

### Cach sua
Them chi muc tren cot khoa ngoai:
~~~sql
CREATE INDEX idx_order_items_order_id ON order_items (order_id);
~~~
Sau khi them, planner dung Index Scan tren {{order_items}} cho moi don hang, khong can Seq Scan toan bang. Thoi gian giam tu 8 giay con ~8 ms.
Tren production bang 30 trieu dong, dung CREATE INDEX CONCURRENTLY de tranh lock ghi; lenh nay khong chay duoc trong transaction block, va neu that bai con lai chi muc invalid can DROP va tao lai.

### Phong ngua
- Mỗi cot khoa ngoai (FK) su dung trong JOIN, WHERE hoac ORDER BY can co chi muc. Chi muc chinh (PK) khong du.
- Kiem tra EXPLAIN ANALYZE moi query join bang lon, theo doi vong lap Nested Loop voi inner la Seq Scan.
- Canh bao khi so loops cua Nested Loop lon (tren 100) va inner la Seq Scan tren bang lon.
- Code review: query join bang lon phai co chi muc tren tat ca cot tham chieu trong dieu kien join.

> Senior tip: **Chi muc chinh (PK) chi giup tim kiem theo cot chinh, khong giup join theo khoa ngoai.** Nhieu su co "join cham" tren bang lon nguyen nhan la thieu chi muc tren cot khoa ngoai. Luon them chi muc cho cot FK duoc su dung trong JOIN, WHERE, ORDER BY. Neu can join theo nhieu cot, xem xet chi muc hop le.`,
    rubric: [
      'Chi dung nguyen nhan: order_items khong co chi muc tren cot khoa ngoai order_id, planner chon Nested Loop voi inner la Seq Scan toan bang',
      'Dan chung dung: Nested Loop loops=1200, inner Seq Scan on order_items, Rows Removed by Filter 29999997, Execution Time 8 giay',
      'Giai thich dung co che: chi muc chinh tren id khong giup tim kiem theo order_id, moi vong lap Nested Loop phai quet toan bang',
      'De xuat sua dung: CREATE INDEX idx_order_items_order_id ON order_items (order_id), thoi gian giam con 8 ms',
      'Co phong ngua: chi muc cho tat ca cot FK trong JOIN/WHERE/ORDER BY, theo doi loops Nested Loop, canh bao Seq Scan inner'
    ],
    tags: ['postgresql', 'foreign-key', 'index', 'nested-loop', 'join', 'seq-scan', 'query-optimization', 'explain-analyze'],
  },
  {
    id: 'lab-sql-117',
    category: 'sql',
    title: 'Prepared statement cham sau 5 lan chay: planner chon generic plan',
    level: 'senior',
    scenario: `### Bo canh
He thong **CashFlow** (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 15.6 tren RDS, 4 vCPU / 16 GB RAM). Bang {{transactions}} luu giao dich tien: **20 trieu dong** (~6 GB), co chi muc {{idx_transactions_account}} tren cot {{account_id}} va chi muc {{idx_transactions_date}} tren cot {{created_at}}. Ung dung dung Hibernate, Hibernate tu dong dung **prepared statement** cho cac query co tham so.

### Trieu chung (15/12/2026, 14:00)
Query lay giao dich cua mot tai khoan trong mot ngay:
~~~sql
SELECT t.id, t.amount, t.created_at
FROM transactions t
WHERE t.account_id = ? AND t.created_at >= ? AND t.created_at < ?;
~~~
Lan chay dau tien (tai khoan co it giao dich, ~100 hang) chay **40 ms** — planner dung Index Scan. Nhung sau **5 lan chay** cung cau truy van, thoi gian nhay len **2,5 giay** — planner chuyen sang **Seq Scan**. Khong ai doi code, khong them index, khong doi du lieu.

### So lieu
- transactions: 20.000.000 hang, ~6 GB
- Chi muc: idx_transactions_account (account_id), idx_transactions_date (created_at)
- Tai khoan co it giao dich: ~100 hang/ngay; tai khoan nhieu giao dich: ~200.000 hang/ngay
- Thoi gian chay: 40 ms (lan dau) -> 2,5 giay (sau 5 lan chay)

**Việc bạn làm.** Hai artifact: log pg_stat_statements hien thi 2 plan cho cung query (custom plan va generic plan), ke EXPLAIN cua hai plan. Hay giai vien sao query cham don doi sau 5 lan chay, va sua the nao.`,
    artifacts: [
      {
        name: 'pg-stat-statements.txt',
        lang: 'text',
        content: `-- pg_stat_statements, 2026-12-15 14:00 (PostgreSQL 15)
queryid |      query       | calls | total_exec_time | mean_exec_time | rows
--------+------------------+-------+-----------------+----------------+-------
1234567 | SELECT ... WHERE account_id = $1 AND created_at >= $2 AND created_at < $3 | 150 | 362700.00 | 2418.00 | 15000000

-- 150 goi: 5 lan dau 40 ms, 145 lan sau 2,5 giay -> tong 362,7 giay, trung binh 2,418 giay/goi.
-- Dong o ben duoi la custom plan (lan dau, 40 ms) va generic plan (sau 5 lan, 2,5 giay).`,
      },
      {
        name: 'explain-custom-vs-generic.txt',
        lang: 'text',
        content: `-- Custom plan (lan chay dau, tham so biet gia tri $1 = 55321, it giao dich)
EXPLAIN (ANALYZE, BUFFERS)
SELECT ... WHERE account_id = $1 AND created_at >= $2 AND created_at < $3;
                                                              QUERY PLAN
--------------------------------------------------------------------------------------------
Index Scan using idx_transactions_account on transactions t  (cost=0.43..45.20 rows=100 width=48) (actual time=0.023..39.876 rows=100 loops=1)
   Index Cond: (account_id = $1)
   Filter: (created_at >= $2 AND created_at < $3)
   Rows Removed by Filter: 0
Execution Time: 40.123 ms

-- Generic plan (sau 5 lan chay, planner khong biet gia tri tham so, chon Seq Scan)
EXPLAIN (ANALYZE, BUFFERS)
SELECT ... WHERE account_id = $1 AND created_at >= $2 AND created_at < $3;
                                                              QUERY PLAN
--------------------------------------------------------------------------------------------
Seq Scan on transactions t  (cost=0.00..1850000.00 rows=1200000 width=48) (actual time=120.456..2480.789 rows=100 loops=1)
   Filter: ((account_id = $1) AND (created_at >= $2) AND (created_at < $3))
   Rows Removed by Filter: 19999900
Execution Time: 2480.987 ms`,
      },
    ],
    questions: [
      'Tai sao cung query chay 40 ms lan dau nhung 2,5 giay sau 5 lan chay? Dan chung tu pg_stat_statements.',
      'Generic plan la gi, va tai sao planner chon Seq Scan cho generic plan?',
      'Sua the nao de planner luon dung custom plan (biet gia tri tham so) cho query nay?',
    ],
    hints: [
      'PostgreSQL mac dinh luu custom plan cho 5 lan chay dau, sau do xet chuyen sang generic plan (khong biet gia tri tham so). Tham so plan_cache_mode = auto mac dinh.',
      'Generic plan phai duoc chon nghiem chung cho tat ca gia tri tham so co the, nen planner uu tien Seq Scan neu du lieu phan bo lan toan. Custom plan biet gia tri tham so nen chon Index Scan cho tai khoan it giao dich.',
    ],
    answer: `**Tom tat:** Query co tham so qua prepared statement chay 40 ms lan dau, sau **5 lan chay** planner chuyen sang **generic plan** va chon Seq Scan -> 2,5 giay. Nguyen nhan: PostgreSQL mac dinh luu custom plan (biet gia tri tham so) cho 5 lan chay dau, sau do xem su dung generic plan (khong biet gia tri tham so, phai chon plan tot cho tat ca gia tri co the). Voi generic plan, planner ko biet account_id nao chon duoc, du lieu tai khoan phan bo lan toan nen chon Seq Scan toan bang 20 trieu dong. Sua: ep planner luon dung custom plan bang {{SET plan_cache_mode = 'force_custom_plan';}} hoac DEALLOCATE va PREPARE lai cau lenh de tao plan moi theo gia tri tham so hien tai.

### Kien thuc nen: custom plan vs generic plan
Khi PostgreSQL chay prepared statement, no luu mot **custom plan** cho 5 lan chay dau, trong do plan duoc tien ich theo gia tri tham so cu the (biet account_id = 55321 co it giao dich -> Index Scan). Sau 5 lan chay, PostgreSQL xem su dung mot **generic plan** (khong biet gia tri tham so, phai tot cho tat ca gia tri co the). Tham so {{plan_cache_mode}} mac dinh la {{auto}}: tu dong chuyen sang generic plan sau 5 lan chay neu planner xac dinh generic plan khong te hon custom plan qua chung.

Generic plan phai chon mot plan lam tot nhat cho tat ca gia tri tham so co the. Neu du lieu phan bo lan toan (tai khoan co it giao dich, tai khoan co nhieu giao dich), generic plan thue chon Seq Scan vi no ko biet tai khoan nao duoc truy van -> chua tai khoan co 200.000 hang/ngay se cham neu dung Index Scan. Custom plan biet gia tri tham so nen chon Index Scan cho tai khoan it giao dich.

### Nguyen nhan goc, buoc buoc
1. Ung dung dung Hibernate, Hibernate tao prepared statement cho query co tham so.
2. Lan chay dau tien: custom plan, biet account_id = 55321 (it giao dich), planner chon Index Scan tren {{idx_transactions_account}}, 40 ms.
3. Sau 5 lan chay: PostgreSQL chuyen sang generic plan (plan_cache_mode = auto mac dinh). Generic plan ko biet gia tri account_id, du lieu tai khoan phan bo lan toan, planner chon Seq Scan toan bang 20 trieu dong.
4. Thoi gian nhay tu 40 ms len 2,5 giay. Cang nhieu goi cung query, cang toi te vi generic plan duoc dung cho tat ca.

### Dan chung
- Artifact pg-stat-statements.txt: 150 goi (5 lan 40 ms, 145 lan 2,5 giay), tong thoi gian 362,7 giay, trung binh 2,418 giay/goi — cho thay query cham lien tuc.
- Artifact explain-custom-vs-generic.txt: custom plan Index Scan (40 ms), generic plan Seq Scan (2,4 giay, Rows Removed by Filter 19,999,900).
- So lieu: 20 trieu hang, tai khoan it giao dich 100 hang/ngay, tai khoan nhieu 200.000 hang/ngay.

### Cach sua
1. **Ep custom plan cho session/ung dung:**
~~~sql
SET plan_cache_mode = 'force_custom_plan';
~~~
Hoac dat plan_cache_mode = 'force_custom_plan' o cau hinh connection/session (hoac qua JDBC connection property plan_cache_mode) thay vi thu cong SET moi luc.

2. **Dung DEALLOCATE va PREPARE lai:** neu can cap nhat plan theo tham so moi, DEALLOCATE va PREPARE lai cau lenh thay lua chon tu dong cua PostgreSQL.

3. **Xem xoa tham so hoac dung literal** cho query co phan bo du lieu lan toan va can Index Scan voi gia tri chon loc.

### Phong ngua
- Theo doi pg_stat_statements de phat hien query co mean_time tang dan sau cac lan chay dau.
- Canh bao khi mean_time cua query lech qua 5 lan so voi lan chay dau (dau hieu generic plan).
- Cho query co du lieu phan bo lan toan can Index Scan, ep {{plan_cache_mode = 'force_custom_plan'}}.
- Code review: prepared statement voi tham so co phan bo lan toan can kiem tra plan sau 5 lan chay.

> Senior tip: **Prepared statement lam cham sau 5 lan chay khong phai loi du lieu hoac index — la planner chon generic plan khong biet gia tri tham so.** Voi du lieu phan bo lan toan, generic plan thue chon Seq Scan vi no phai tot cho tat ca gia tri. Luon theo doi pg_stat_statements, neu mean_time tang gap dan sau 5 lan chay la dau hieu generic plan. Ep {{force_custom_plan}} cho cac query can Index Scan voi gia tri chon loc, hoac DEALLOCATE va PREPARE lai cau lenh.`,
    rubric: [
      'Chi dung nguyen nhan: prepared statement sau 5 lan chay chuyen tu custom plan sang generic plan, planner chon Seq Scan',
      'Dan chung dung: lan dau 40 ms Index Scan, sau 5 lan 2,5 giay Seq Scan, pg_stat_statements hien thi mean_time tang',
      'Giai thich dung co che: custom plan biet gia tri tham so, generic plan khong; plan_cache_mode = auto chuyen sau 5 lan chay',
      'De xuat sua dung: SET plan_cache_mode = force_custom_plan, hoac DEALLOCATE/PREPARE lai, hoac xoa tham so cho query can Index Scan',
      'Co phong ngua: theo doi pg_stat_statements, canh bao mean_time tang, ep custom plan cho query phan bo lan toan'
    ],
    tags: ['postgresql', 'prepared-statement', 'generic-plan', 'plan-cache', 'plan-cache-mode', 'query-optimization', 'explain-analyze'],
  },
  {
    id: 'lab-sql-118',
    category: 'sql',
    title: 'Truy van tracking_id khong su duoc chi muc vi ep kieu ngam',
    level: 'senior',
    scenario: `### Bo canh
He thong **VanDon** (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 15.6 tren RDS). Bang {{shipments}} luu van don: **8 trieu dong** (~2.2 GB). Cot {{tracking_id}} kieu {{integer}} luu ma van don (so nguyen). Co chi muc {{idx_shipments_tracking}} tren cot {{tracking_id}}.

### Trieu chung (20/12/2026, 09:45)
API tra cuu van don theo ma chay **7 giay**, CPU nhay. Mau cau truy van:
~~~sql
SELECT id, order_id, tracking_id, status FROM shipments WHERE tracking_id = $1;
~~~
Ung dung goi qua Hibernate, tham so $1 duoc truyen la kieu **bigint** (numeric) tu field trackingId la **Long** o Java, nhung cot database la {{integer}}. PostgreSQL can so sanh hai kieu khac nhau, nen ep cot {{integer}} ve kieu {{bigint}}: {{(tracking_id)::bigint = $1}}. Phep ep o ben trai toan tu bang lam chi muc B-tree tren {{tracking_id}} bo danh, vi chi muc luu gia tri nguyen nguyen goc, khong phai gia tri sau khi ep. Do do planner chon **Seq Scan toan bang 8 trieu hang**, thoi gian 7 giay.

### So lieu
- shipments: 8.000.000 hang, ~2.2 GB
- Cot tracking_id: integer, co chi muc idx_shipments_tracking
- Tham so $1: kieu bigint/Long tu Java (khong phai integer)
- Thoi gian chay: 7 giay (Seq Scan), duoi 10 ms neu dung chi muc

**Viec ban lam.** Hai artifact: EXPLAIN truoc va sau khi sua kieu tham so. Hay giai vien sao tham so bigint lam chi muc bo danh, va sua the nao de chi muc duoc su dung.`,
    artifacts: [
      {
        name: 'explain-before.txt',
        lang: 'text',
        content: `QUERY PLAN
Seq Scan on shipments  (cost=0.00..175000.00 rows=1 width=40) (actual time=0.015..6987.321 rows=1 loops=1)
  Filter: ((tracking_id)::bigint = $1)
  Rows Removed by Filter: 7999999
Planning Time: 0.267 ms
Execution Time: 6987.543 ms`,
      },
      {
        name: 'explain-after.txt',
        lang: 'text',
        content: `-- Sua tham so sang kieu integer: WHERE tracking_id = $1
QUERY PLAN
Index Only Scan using idx_shipments_tracking on shipments  (cost=0.43..8.45 rows=1 width=40) (actual time=0.009..1.890 rows=1 loops=1)
  Index Cond: (tracking_id = $1)
Planning Time: 0.210 ms
Execution Time: 2.123 ms`,
      },
    ],
    questions: [
      'Tai sao chi muc tren cot tracking_id khong duoc su dung, xuat hien Filter voi phep ep kieu cot?',
      'Sao phep ep kieu ngam tu integer sang bigint lam bo danh chi muc B-tree?',
      'Sua the nao de planner dung Index Scan va thoi gian chay duoi 10 ms?',
    ],
    hints: [
      'Khi cot integer so sanh voi tham so bigint, PostgreSQL ep cot ve kieu bigint: (tracking_id)::bigint = $1. Phep ep tren cot lam chi muc B-tree bo danh vi chi muc luu gia tri nguyen nguyen goc.',
      'Truyen tham so kieu integer tu Java (field trackingId la Integer khong phai Long), hoac ep tham so trong SQL: WHERE tracking_id = $1::integer. Cot khong bi ep kieu, chi muc B-tree duoc su dung dung.',
    ],
    answer: `### Nguyen nhan goc
Cot {{tracking_id}} la {{integer}}, nhung ung dung truyen tham so $1 kieu **bigint/Long** (tu field trackingId la Long o Java). PostgreSQL can so sanh hai kieu khac nhau, nen ep cot integer ve bigint: {{(tracking_id)::bigint = $1}}. Phep ep o ben trai toan tu bang lam chi muc B-tree tren {{tracking_id}} bo danh, vi chi muc luu gia tri nguyen nguyen goc, khong phai gia tri sau khi ep thanh bigint. Do do planner chon **Seq Scan toan bang 8 trieu hang**, danh gia dieu kien cho moi hang, thoi gian 7 giay.

### Dan chung
- Artifact explain-before.txt: **Seq Scan on shipments**, Filter kieu ep cot, {{Rows Removed by Filter: 7999999}}, **Execution Time: 6987.543 ms** (7 giay). Khong co chi muc duoc su dung.
- Artifact explain-after.txt: sau sua tham so sang kieu integer, **Index Only Scan using idx_shipments_tracking**, Index Cond {{(tracking_id = $1)}}, **Execution Time: 2.123 ms**.
- So lieu: 8 trieu hang, chi muc idx_shipments_tracking bo qua vi phep ep kieu tren cot.

### Cach sua
1. **Truyen tham so kieu integer tu Java:** dat field trackingId la Integer (khong phai Long), Hibernate gui tham so integer khop cot database -> chi muc duoc su dung.
2. **Hoac ep tham so trong SQL:** WHERE tracking_id = $1::integer dam bao cot khong bi ep kieu, chi muc B-tree duoc su dung dung.
~~~sql
-- Sai: tham so bigint, cot bi ep
SELECT id, order_id, tracking_id, status FROM shipments WHERE tracking_id = $1;
-- Dung: tham so integer, chi muc duoc su dung
SELECT id, order_id, tracking_id, status FROM shipments WHERE tracking_id = $1::integer;
~~~

### Phong ngua
- Kieu tham so tu Java phai khop kieu cot database: integer -> Integer, khong phai Long/bigint.
- Kiem tra EXPLAIN ANALYZE moi truy van co tham so, canh bao neu co Filter voi phep ep kieu tren cot.
- Code review: query cot nguyen so so sanh tham so kieu lon hon la dau hieu nguy co bo chi muc.
- Su dung parameterized query dung kieu, tranh liet ke gia tri thuan tu de tranh SQL injection va ke hoach cau thuong xuyen.

> Senior tip: **Phep ep kieu tren cot trong WHERE bo danh tat ca chi muc B-tree tren cot do.** Neu cot integer so sanh tham so bigint, PostgreSQL ep cot ve bigint, chi muc bo danh. Luon dam bao kieu tham so khop kieu cot, hoac ep tham so (khong ep cot) de giu chi muc duoc su dung.`,
    rubric: [
      'Chi dung nguyen nhan: tham so bigint lam cot integer bi ep kieu cot, chi muc bo danh',
      'Dan chung dung: Seq Scan, Filter phep ep kieu cot, Rows Removed 8 trieu, Execution Time 7 giay',
      'Giai thich dung co che: phep ep tren cot lam chi muc B-tree bo danh vi chi muc luu gia tri nguyen nguyen goc',
      'De xuat sua dung: truyen tham so integer tu Java hoac $1::integer, thoi gian giam con 2 ms',
      'Co phong ngua: kieu tham so khop kieu cot, kiem tra EXPLAIN Filter phep ep kieu, code review'
    ],
    tags: ['postgresql', 'implicit-cast', 'index', 'integer', 'bigint', 'seq-scan', 'query-optimization', 'explain-analyze'],
  },
  {
    id: 'lab-sql-119',
    category: 'sql',
    title: 'Deadlock hai batch job tinh lai suat xu ly tai khoan theo thu tu nguoc nhau',
    level: 'senior',
    scenario: `### Bo canh
He thong **LaiSuat** (Spring Boot 3.3, Hibernate 6.4, PostgreSQL 15.6 tren RDS). Bang {{accounts}} luu tai khoan: cot {{id}} (bigint, primary key), cot {{balance}} (numeric). Hai batch job chay song song tinh lai suat hang thang cho cac tai khoan nhung **xuly tai khoan theo thu tu id nguoc nhau**.

### Trieu chung (21/12/2026, 02:00)
Batch job tinh lai suat hang dem that bai ngau nhien voi loi:
~~~text
ERROR: deadlock detected
DETAIL:  Process 24567 waits for ShareLock on transaction 168430201; blocked by process 24568.
Process 24568 waits for ShareLock on transaction 168430202; blocked by process 24567.
~~~
PostgreSQL huy mot transaction, rollback tinh lai suat. Khong co loi code, chi loi thu tu khoa dong.

### So lieu
- accounts: cot id, balance; tai khoan id=101, 102, 103...
- Job A: xuly tai khoan theo thu tu id tang dan (101, 102, 103...)
- Job B: xuly tai khoan theo thu tu id giam dan (103, 102, 101...)
- Khoi dong cung luc -> deadlock tai tai khoan 102 va 103

**Viec ban lam.** Hai artifact: log deadlock tu PostgreSQL, va log sau khi sua (ca 2 job xuly theo thu tu id tang dan). Hay giai vien sao thu tu xuly nguoc nhau gay deadlock, va sua the nao.`,
    artifacts: [
      {
        name: 'postgresql-deadlock.log',
        lang: 'text',
        content: `2026-12-21 02:00:01.123 UTC [24567] LOG:  process 24567 waits for ShareLock on transaction 168430201; blocked by process 24568.
2026-12-21 02:00:01.123 UTC [24567] DETAIL:  Process 24567 holding lock on relation 16634 of database 16384. Waiting for lock on transaction 168430201.
2026-12-21 02:00:01.123 UTC [24568] LOG:  process 24568 waits for ShareLock on transaction 168430202; blocked by process 24567.
2026-12-21 02:00:01.123 UTC [24568] DETAIL:  Process 24568 holding lock on relation 16634 of database 16384. Waiting for lock on transaction 168430202.
2026-12-21 02:00:01.124 UTC [24567] LOG:  deadlock detected
2026-12-21 02:00:01.124 UTC [24567] DETAIL:  Process 24567 waits for ShareLock on transaction 168430201; blocked by process 24568.
Process 24568 waits for ShareLock on transaction 168430202; blocked by process 24567.
2026-12-21 02:00:01.124 UTC [24567] HINT:  See server log for query details.
2026-12-21 02:00:01.125 UTC [24567] LOG:  process 24567: deadlock victim`,
      },
      {
        name: 'postgresql-after-fix.log',
        lang: 'text',
        content: `-- Sau sua: ca 2 job xuly tai khoan theo thu tu id tang dan
2026-12-21 02:15:00.000 UTC [25001] LOG:  duration: 35.234 ms statement: SELECT id, balance FROM accounts WHERE id = 101 FOR UPDATE;
2026-12-21 02:15:00.001 UTC [25001] LOG:  duration: 32.110 ms statement: SELECT id, balance FROM accounts WHERE id = 102 FOR UPDATE;
2026-12-21 02:15:00.500 UTC [25002] LOG:  duration: 38.890 ms statement: SELECT id, balance FROM accounts WHERE id = 101 FOR UPDATE;
2026-12-21 02:15:00.501 UTC [25002] LOG:  duration: 34.320 ms statement: SELECT id, balance FROM accounts WHERE id = 102 FOR UPDATE;
-- Khong co deadlock, ca 2 job xuly tuan tu tu id nho den lon`,
      },
    ],
    questions: [
      'Tai sao hai batch job tinh lai suat cho cung cac tai khoan nhung bi deadlock? Dan chung tu log.',
      'Process 24567 va 24568 dang cho khoa cua nhau nao, xac dinh tu log deadlock.',
      'Sua the nao de khong con deadlock, va sao cach sua hoat dong?',
    ],
    hints: [
      'Deadlock xay ra khi Job A khoa tai khoan 102 roi cho khoa 103, cung luc Job B khoa tai khoan 103 roi cho khoa 102. Hai job cho nhau cho vong vo han.',
      'Sua: luon xuly (khoa) tai khoan theo thu tu id tang dan trong tat ca batch job. Khi ca 2 deu khoa 101 truoc roi moi den 102, mot job doi kia hoan tat, khong con vong cho.',
    ],
    answer: `### Nguyen nhan goc
Hai batch job tinh lai suat hang thang cho cung nhung cac tai khoan nhung **thu tu id nguoc nhau**: Job A xuly id tang dan (101, 102, 103...), Job B xuly id giam dan (103, 102, 101...). PostgreSQL khoa tung dong (row-level lock) lenh SELECT FOR UPDATE. Job A khoa dong id=102, Job B khoa dong id=103. Job A can khoa dong id=103 (duoc Job B uu), Job B can khoa dong id=102 (duoc Job A uu) -> vong cho vo han. PostgreSQL phat hien deadlock, huy mot transaction, rollback tinh lai suat.

### Dan chung
- Artifact postgresql-deadlock.log: Process 24567 cho transaction 168430201, bi block boi Process 24568; Process 24568 cho transaction 168430202, bi block boi Process 24567; **deadlock detected**, process 24567 la deadlock victim.
- Xac dinh: Process 24567 dang de gi lock va dang cho lock cua transaction 168430201 (cua Process 24568); Process 24568 deu tuong tu, tao vong cho hai huong.
- So lieu: tai khoan id=101, 102, 103; Job A xuly tang dan, Job B xuly giam dan.

### Cach sua
**Luon xuly (khoa) tai khoan theo thu tu id tang dan** trong tat ca batch job. Xuly id nho hon truoc, id lon hon sau. Khi ca 2 job deu khoa 101 truoc roi moi den 102, mot job se hoan tat va khoi phong khoa, job kia tiep tuc, khong con vong cho.

~~~sql
-- Job A va Job B deu xuly theo thu tu id tang dan
SELECT id, balance FROM accounts WHERE id = 101 FOR UPDATE;  -- id nho truoc
SELECT id, balance FROM accounts WHERE id = 102 FOR UPDATE;  -- id lon sau
SELECT id, balance FROM accounts WHERE id = 103 FOR UPDATE;  -- id lon nhat
~~~

O Java, sap xep danh sach id can xuly tang dan truoc khi chay loop hoac transaction.

### Phong ngua
- Dat quy tac luon xuly/khoa tai khoan theo thu tu id tang dan trong tat ca batch job.
- Xem xoa cac batch job cap nhat nhieu tai khoan, kiem tra thu tu id co dung nhau khong.
- Su dung SELECT FOR UPDATE voi thu tu id tang dan can cung neu can khoa truoc khi cap nhat.
- Theo doi pg_stat_activity va log deadlock de phat hien som, them retry voi backoff cho giao dich bi huy bo deadlock.

> Senior tip: **Deadlock hai batch job xuly cung nhung tai khoan thu tu nguoc nhau la loi lap chung.** Phuong phap sua co dieu: luon khoa cac hang theo cung mot thu tu (id tang dan) trong tat ca transaction. Neu can xuly nhieu hang, sap xep id truoc khi loop. Luon co mecanisme retry voi exponential backoff cho transaction bi deadlock victim.`,
    rubric: [
      'Chi dung nguyen nhan: 2 batch job xuly cung nhung tai khoan theo thu tu id nguoc nhau, tao vong cho khoa dong',
      'Dan chung dung: log deadlock detected, Process 24567/24568 cho nhau, deadlock victim, transaction 168430201/168430202',
      'Giai thich dung co che: row-level lock, Job A khoa 102 cho 103, Job B khoa 103 cho 102, vong cho vo han',
      'De xuat sua dung: xuly theo thu tu id tang dan, sap xep id truoc khi batch job',
      'Co phong ngua: quy tac thu tu id, SELECT FOR UPDATE, retry voi backoff, theo doi log deadlock'
    ],
    tags: ['postgresql', 'deadlock', 'transaction', 'row-lock', 'concurrency', 'ordering', 'retry', 'batch'],
  }
);



