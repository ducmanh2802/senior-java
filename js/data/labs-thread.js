/* Debug labs — category thread. Format: AGENTS.md section 10 (LABS). */
(window.LABS = window.LABS || []).push(
{
  id: 'lab-thread-001',
  category: 'thread',
  title: 'Chuyển tiền giữa hai ví bị treo, jstack báo deadlock',
  level: 'senior',
  scenario: `**Bối cảnh:** Ví điện tử **PayVN** chạy 4 pod Java 21 trên Kubernetes. Mỗi pod xử lý job chuyển tiền nội bộ giữa hai ví bằng một thread pool 8 luồng; số dư ví được cache trong bộ nhớ (object {{Wallet}}) và khoá bằng {{synchronized}} để tránh âm tiền.

**Triệu chứng:** Lúc **14:07 ngày 21/10/2026**, cảnh báo: 6 lệnh chuyển tiền treo quá 30 giây, HTTP 504 ở API đối soát, CPU pod chỉ ~12%. Không có lỗi exception nào trong log, HikariPool vẫn còn connection rảnh, GC bình thường. Restart pod thì hết nhưng khoảng 2 giờ sau tái diễn, mỗi lần một cặp ví khác nhau.

**Dữ liệu thu thập:** Chạy {{jcmd 1 Thread.print -l}} trên pod đang treo (PID 1 trong container), lấy nguyên văn một phần dump. Đội vận hành cũng lấy danh sách 6 giao dịch đang treo: 3 lệnh W1002 → W2077 và 3 lệnh W2077 → W1002, phát sinh gần như cùng thời điểm từ hai batch đối soát khác nhau.`,
  artifacts: [
    {
      name: 'jstack-pod-wallet-7f9c.txt',
      lang: 'text',
      content: `2026-10-21 14:07:52
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"Reference Handler" #9 [47] daemon prio=10 os_prio=0 cpu=3.11ms elapsed=51842.07s tid=0x00007f2c8c0e1800 nid=47 waiting on condition  [0x00007f2c3cafe000]
   java.lang.Thread.State: RUNNABLE
        at java.lang.ref.Reference.waitForReferencePendingList(java.base@21.0.4/Native Method)
        at java.lang.ref.Reference.processPendingReferences(java.base@21.0.4/Reference.java:246)
        at java.lang.ref.Reference$ReferenceHandler.run(java.base@21.0.4/Reference.java:208)

"GC Thread#0" os_prio=0 cpu=18221.44ms elapsed=51842.03s tid=0x00007f2c8c1ad800 nid=49 runnable
"G1 Conc#0" os_prio=0 cpu=902.10ms elapsed=51841.99s tid=0x00007f2c8c1b1000 nid=50 runnable

"http-nio-8080-exec-9" #38 [24081] prio=5 os_prio=0 cpu=41.02ms elapsed=611.88s tid=0x00007f2c8c1a1000 nid=24081 waiting on condition  [0x00007f2c3d7f6000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x000000076ac00120> (a java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject)
        at java.util.concurrent.locks.LockSupport.park(java.base@21.0.4/LockSupport.java:371)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionNode.block(java.base@21.0.4/AbstractQueuedSynchronizer.java:519)
        at java.util.concurrent.ForkJoinPool.unmanagedBlock(java.base@21.0.4/ForkJoinPool.java:3780)
        at java.util.concurrent.ForkJoinPool.managedBlock(java.base@21.0.4/ForkJoinPool.java:3725)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject.await(java.base@21.0.4/AbstractQueuedSynchronizer.java:1707)
        at java.util.concurrent.LinkedBlockingQueue.take(java.base@21.0.4/LinkedBlockingQueue.java:435)
        at org.apache.tomcat.util.threads.TaskQueue.take(TaskQueue.java:117)
        at org.apache.tomcat.util.threads.TaskQueue.take(TaskQueue.java:33)
        at org.apache.tomcat.util.threads.ThreadPoolExecutor.getTask(ThreadPoolExecutor.java:1114)
        at org.apache.tomcat.util.threads.ThreadPoolExecutor.runWorker(ThreadPoolExecutor.java:1176)
        at org.apache.tomcat.util.threads.ThreadPoolExecutor$Worker.run(ThreadPoolExecutor.java:659)
        at org.apache.tomcat.util.threads.TaskThread$WrappingRunnable.run(TaskThread.java:63)
        at java.lang.Thread.runWith(java.base@21.0.4/Thread.java:1596)

"HikariPool-1 housekeeper" #27 [72] daemon prio=5 os_prio=0 cpu=88.71ms elapsed=51840.20s tid=0x00007f2c8c19b000 nid=72 waiting on condition  [0x00007f2c3d4f5000]
   java.lang.Thread.State: TIMED_WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x000000076ab2e010> (a java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject)
        at java.util.concurrent.locks.LockSupport.parkNanos(java.base@21.0.4/LockSupport.java:269)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject.awaitNanos(java.base@21.0.4/AbstractQueuedSynchronizer.java:1758)
        at java.util.concurrent.ScheduledThreadPoolExecutor$DelayedWorkQueue.take(java.base@21.0.4/ScheduledThreadPoolExecutor.java:1182)
        at java.util.concurrent.ScheduledThreadPoolExecutor$DelayedWorkQueue.take(java.base@21.0.4/ScheduledThreadPoolExecutor.java:899)
        at java.util.concurrent.ThreadPoolExecutor.getTask(java.base@21.0.4/ThreadPoolExecutor.java:1070)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(java.base@21.0.4/ThreadPoolExecutor.java:1130)
        at java.util.concurrent.ThreadPoolExecutor$Worker.run(java.base@21.0.4/ThreadPoolExecutor.java:642)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

"wallet-transfer-3" #41 [24353] prio=5 os_prio=0 cpu=812.44ms elapsed=612.31s tid=0x00007f2c8c1a9800 nid=24353 waiting for monitor entry  [0x00007f2c3d9f7000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at vn.pay.wallet.WalletService.transfer(WalletService.java:88)
        - waiting to lock <0x000000076ab2d8f8> (a vn.pay.wallet.Wallet)
        - locked <0x000000076ab2d0a0> (a vn.pay.wallet.Wallet)
        at vn.pay.wallet.TransferJob.run(TransferJob.java:41)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(java.base@21.0.4/ThreadPoolExecutor.java:1144)
        at java.util.concurrent.ThreadPoolExecutor$Worker.run(java.base@21.0.4/ThreadPoolExecutor.java:642)
        at java.lang.Thread.runWith(java.base@21.0.4/Thread.java:1596)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

   Locked ownable synchronizers:
        - <0x000000076ac00418> (a java.util.concurrent.ThreadPoolExecutor$Worker)

"wallet-transfer-7" #45 [24361] prio=5 os_prio=0 cpu=798.02ms elapsed=612.28s tid=0x00007f2c8c1b2800 nid=24361 waiting for monitor entry  [0x00007f2c3dbf8000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at vn.pay.wallet.WalletService.transfer(WalletService.java:88)
        - waiting to lock <0x000000076ab2d0a0> (a vn.pay.wallet.Wallet)
        - locked <0x000000076ab2d8f8> (a vn.pay.wallet.Wallet)
        at vn.pay.wallet.TransferJob.run(TransferJob.java:41)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(java.base@21.0.4/ThreadPoolExecutor.java:1144)
        at java.util.concurrent.ThreadPoolExecutor$Worker.run(java.base@21.0.4/ThreadPoolExecutor.java:642)
        at java.lang.Thread.runWith(java.base@21.0.4/Thread.java:1596)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

   Locked ownable synchronizers:
        - <0x000000076ac004f0> (a java.util.concurrent.ThreadPoolExecutor$Worker)

"wallet-transfer-5" #43 [24357] prio=5 os_prio=0 cpu=20.40ms elapsed=612.30s tid=0x00007f2c8c1ae000 nid=24357 waiting on condition  [0x00007f2c3daf8000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x000000076ac00290> (a java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject)
        at java.util.concurrent.locks.LockSupport.park(java.base@21.0.4/LockSupport.java:371)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject.await(java.base@21.0.4/AbstractQueuedSynchronizer.java:1707)
        at java.util.concurrent.LinkedBlockingQueue.take(java.base@21.0.4/LinkedBlockingQueue.java:435)
        at java.util.concurrent.ThreadPoolExecutor.getTask(java.base@21.0.4/ThreadPoolExecutor.java:1070)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(java.base@21.0.4/ThreadPoolExecutor.java:1130)
        at java.util.concurrent.ThreadPoolExecutor$Worker.run(java.base@21.0.4/ThreadPoolExecutor.java:642)
        at java.lang.Thread.runWith(java.base@21.0.4/Thread.java:1596)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

   Locked ownable synchronizers:
        - None

"Common-Cleaner" #19 [54] daemon prio=8 os_prio=0 cpu=12.22ms elapsed=51841.55s tid=0x00007f2c8c1a4000 nid=54 in Object.wait()  [0x00007f2c3d1f4000]
   java.lang.Thread.State: TIMED_WAITING (on object monitor)
        at java.lang.Object.wait0(java.base@21.0.4/Native Method)
        at java.lang.Object.wait(java.base@21.0.4/Object.java:366)
        at java.lang.ref.ReferenceQueue.remove0(java.base@21.0.4/ReferenceQueue.java:128)
        at java.lang.ref.ReferenceQueue.remove(java.base@21.0.4/ReferenceQueue.java:172)
        - locked <0x000000076a8e1b40> (a java.lang.ref.ReferenceQueue$Lock)
        at jdk.internal.ref.CleanerImpl.run(java.base@21.0.4/CleanerImpl.java:140)
        at java.lang.Thread.runWith(java.base@21.0.4/Thread.java:1596)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)
        at jdk.internal.misc.InnocuousThread.run(java.base@21.0.4/InnocuousThread.java:186)

   Locked ownable synchronizers:
        - None

JNI global refs: 38, weak refs: 0

Found one Java-level deadlock:
=============================
"wallet-transfer-3":
  waiting to lock monitor 0x00007f2c64004b00 (object 0x000000076ab2d8f8, a vn.pay.wallet.Wallet),
  which is held by "wallet-transfer-7"

"wallet-transfer-7":
  waiting to lock monitor 0x00007f2c64004a80 (object 0x000000076ab2d0a0, a vn.pay.wallet.Wallet),
  which is held by "wallet-transfer-3"

Java stack information for the threads listed above:
===================================================
"wallet-transfer-3":
        at vn.pay.wallet.WalletService.transfer(WalletService.java:88)
        - waiting to lock <0x000000076ab2d8f8> (a vn.pay.wallet.Wallet)
        - locked <0x000000076ab2d0a0> (a vn.pay.wallet.Wallet)
        at vn.pay.wallet.TransferJob.run(TransferJob.java:41)
"wallet-transfer-7":
        at vn.pay.wallet.WalletService.transfer(WalletService.java:88)
        - waiting to lock <0x000000076ab2d0a0> (a vn.pay.wallet.Wallet)
        - locked <0x000000076ab2d8f8> (a vn.pay.wallet.Wallet)
        at vn.pay.wallet.TransferJob.run(TransferJob.java:41)

Found 1 deadlock.`
    },
    {
      name: 'wallet-service.log',
      lang: 'text',
      content: `2026-10-21 14:07:41.198  INFO 1 --- [recon-thu-2]      vn.pay.wallet.ReconBatch    : batch THU-20261021 start: 3 cmd W1002 -> W2077
2026-10-21 14:07:41.205  INFO 1 --- [wallet-transfer-3] vn.pay.wallet.TransferJob  : tx=TX-88121 W1002->W2077 amt=500000 locked W1002 <0x000000076ab2d0a0>, waiting W2077 <0x000000076ab2d8f8>
2026-10-21 14:07:41.209  INFO 1 --- [wallet-transfer-4] vn.pay.wallet.TransferJob  : tx=TX-88124 W1002->W2077 amt=420000 queued (pool size 8, active 8)
2026-10-21 14:07:41.211  INFO 1 --- [recon-hoan-1]     vn.pay.wallet.ReconBatch    : batch HOAN-20261021 start: 3 cmd W2077 -> W1002
2026-10-21 14:07:41.214  INFO 1 --- [wallet-transfer-7] vn.pay.wallet.TransferJob  : tx=TX-88122 W2077->W1002 amt=300000 locked W2077 <0x000000076ab2d8f8>, waiting W1002 <0x000000076ab2d0a0>
2026-10-21 14:07:41.216  INFO 1 --- [wallet-transfer-6] vn.pay.wallet.TransferJob  : tx=TX-88125 W2077->W1002 amt=310000 queued (pool size 8, active 8)
2026-10-21 14:07:41.218  INFO 1 --- [wallet-transfer-5] vn.pay.wallet.TransferJob  : tx=TX-88123 W1002->W2077 amt=505000 queued (pool size 8, active 8)
2026-10-21 14:08:41.220  WARN 1 --- [recon-thu-2]      vn.pay.wallet.ReconBatch    : batch THU-20261021 still running after 60000ms, 3 cmd pending
2026-10-21 14:09:41.221  WARN 1 --- [recon-hoan-1]     vn.pay.wallet.ReconBatch    : batch HOAN-20261021 still running after 60000ms, 3 cmd pending
`
    }
  ],
  questions: [
    'Nguyên nhân gốc của việc treo là gì? Dẫn chứng cụ thể từ artifact (tên thread, địa chỉ lock, số dòng).',
    'Tại sao CPU thấp, pool connection còn rảnh mà API vẫn timeout? Điều đó nói gì về việc chỉ nhìn metric tài nguyên?',
    'Bạn sửa thế nào trong 30 phút tới để không mất giao dịch, và sửa gì trong sprint tới để không tái diễn?'
  ],
  hints: [
    'Đọc kỹ hai thread có trạng thái BLOCKED (on object monitor): mỗi thread đang giữ lock nào và chờ lock nào? Hai địa chỉ <0x...> có đối xứng nhau không?',
    'jstack in ra nguyên một mục "Found one Java-level deadlock" — nhưng hãy tự chứng minh bằng 4 dòng - waiting to lock / - locked, đừng chỉ trích kết luận của công cụ.',
    'Nếu hai batch chạy ngược chiều (A→B và B→A) cùng lúc thì thứ tự khoá phụ thuộc vào tham số đầu vào. Làm sao để thứ tự khoá chỉ phụ thuộc vào dữ liệu, không phụ thuộc vào chiều giao dịch?'
  ],
  answer: `**Tóm tắt:** Đây là deadlock AB-BA kinh điển. Thread {{wallet-transfer-3}} giữ monitor của ví W1002 (0x000000076ab2d0a0) và chờ monitor của ví W2077 (0x000000076ab2d8f8); thread {{wallet-transfer-7}} giữ đúng lock W2077 và chờ đúng lock W1002. Hai thread chờ nhau vô hạn nên mọi giao dịch dùng cặp ví đó treo, trong khi CPU và connection pool vẫn "bình thường" — vì deadlock là chờ, không phải quay vòng.

### Nguyên nhân gốc

{{WalletService.transfer}} khoá hai object {{Wallet}} theo đúng thứ tự tham số truyền vào:

~~~java
// WalletService.java — phiên bản lỗi
public void transfer(Wallet from, Wallet to, long amount) {
    synchronized (from) {              // dòng 86: khoá ví nguồn
        synchronized (to) {            // dòng 88: khoá ví đích
            if (from.balance < amount) throw new InsufficientFunds();
            from.balance -= amount;
            to.balance   += amount;
        }
    }
}
~~~

Với lệnh W1002 → W2077, thứ tự khoá là (W1002, W2077). Với lệnh W2077 → W1002, thứ tự là (W2077, W1002). Khi hai lệnh chạy đồng thời và mỗi bên đã vào được lớp {{synchronized}} ngoài, mỗi thread giữ một lock và chờ lock còn lại. JVM không có cơ chế phá deadlock tự động: monitor không có timeout, nên hai thread nằm đó mãi cho tới khi process chết.

Điểm khiến lỗi "âm thầm" là batch đối soát chạy hai chiều: batch hoàn tiền (W2077 → W1002) và batch thu hộ (W1002 → W2077) trùng cửa sổ thời gian. Chỉ cần hai job cùng chạm một cặp ví là đủ. Đây là lý do restart thì hết nhưng 2 giờ sau lại tái diễn ở cặp ví khác.

### Dẫn chứng

- {{"wallet-transfer-3" ... waiting for monitor entry ... BLOCKED (on object monitor)}} — BLOCKED nghĩa là đang xếp hàng vào monitor, không phải đang chờ IO.
- Dòng {{waiting to lock <0x000000076ab2d8f8>}} + {{locked <0x000000076ab2d0a0>}} của thread 3.
- Dòng {{waiting to lock <0x000000076ab2d0a0>}} + {{locked <0x000000076ab2d8f8>}} của thread 7 — đảo đúng hai địa chỉ.
- Mục {{Found one Java-level deadlock}} liệt kê chính xác hai thread và hai monitor {{0x00007f2c64004b00}} / {{0x00007f2c64004a80}}.
- Các thread khác ({{http-nio-8080-exec-9}}, {{HikariPool-1 housekeeper}}, {{GC Thread#0}}) đều WAITING/TIMED_WAITING hoặc rảnh — đó là "nhiễu", không liên quan.
- {{wallet-service.log}}: batch {{THU-20261021}} (W1002→W2077) và batch {{HOAN-20261021}} (W2077→W1002) khởi động gần như cùng lúc lúc 14:07:41; {{wallet-transfer-3}} giữ W1002 chờ W2077, {{wallet-transfer-7}} giữ W2077 chờ W1002 — xác nhận hai batch ngược chiều là nguồn deadlock.

Vì sao CPU thấp, pool rảnh mà vẫn timeout: thread bị BLOCKED không tiêu CPU (chúng bị park trong hàng đợi monitor của JVM), và mỗi job chỉ mở transaction sau khi đã có đủ hai lock nên không giữ connection. Metric tài nguyên vì thế đẹp, chỉ có latency và số thread BLOCKED là xấu. Nếu chỉ alert theo CPU/RAM/connection thì sự cố này vô hình.

### Cách sửa

**Ngắn hạn (trong 30 phút):**
1. Không kill thread (Java không hỗ trợ an toàn). Lấy dump lưu bằng chứng, rồi rolling restart pod bị treo để giải phóng monitor. Trước khi restart phải chặn batch đối soát hai chiều để tránh tái diễn ngay.
2. Kiểm tra tính nhất quán số dư: vì hai lệnh có thể đã trừ ở một ví mà chưa cộng ở ví kia nếu code ghi từng bước, phải chạy job đối soát và hoàn tiền cho các giao dịch ở trạng thái PENDING. Tốt nhất là ghi cả hai bút toán trong **một transaction DB** hoặc dùng outbox để có thể phát lại.
3. Nếu có cờ feature, tạm tắt chuyển tiền nội bộ giữa hai ví trong cùng một batch, chuyển sang xử lý tuần tự theo cặp ví.

**Dài hạn (sprint tới):** chuẩn hoá thứ tự khoá theo một khoá duy nhất có thứ tự toàn cục, ví dụ theo {{walletId}} tăng dần:

~~~java
public void transfer(long fromId, long toId, long amount) {
    Wallet first  = repo.get(Math.min(fromId, toId));   // luôn khoá id nhỏ trước
    Wallet second = repo.get(Math.max(fromId, toId));
    synchronized (first) {
        synchronized (second) {
            Wallet from = first.id == fromId ? first : second;
            Wallet to   = first.id == toId   ? first : second;
            doTransfer(from, to, amount);
        }
    }
}
~~~

Cách này biến đồ thị chờ thành DAG nên không thể có chu trình. Các lựa chọn khác, cân nhắc theo kiến trúc:

| Cách | Ưu | Nhược |
|---|---|---|
| Khoá theo thứ tự id | Đơn giản, không cần thư viện | Vẫn là khoá trong JVM, không bảo vệ khi có nhiều pod |
| Một khoá duy nhất cho toàn bộ ví | Không deadlock | Throughput sụt mạnh, nút thắt |
| Khoá ở DB: {{SELECT ... FOR UPDATE}} theo thứ tự id | Đúng khi nhiều instance | Tăng tải DB, cần index và transaction ngắn |
| Optimistic locking (cột version) + retry | Không giữ lock lâu, scale tốt | Cần retry idempotent, có thể đói khi tranh chấp cao |
| Distributed lock (Redisson) theo cặp id đã sắp | Đúng đa pod | Thêm Redis vào đường tới hạn, cần xử lý lock hết hạn |

Với hệ thống ví, hướng bền vững nhất là **khoá ở tầng DB theo thứ tự id** và giữ transaction thật ngắn, còn cache trong bộ nhớ chỉ để đọc. Khoá JVM chỉ đúng khi mỗi ví chỉ do đúng một pod xử lý (sharding theo ví), nếu không thì nó chỉ là "may mắn" khi scale ngang.

### Phòng ngừa

- Bật phát hiện deadlock định kỳ bằng {{ThreadMXBean.findDeadlockedThreads()}} và log/alert; hoặc chạy {{jcmd <pid> Thread.print -l}} theo lịch và grep {{Found .* deadlock}}.
- Alert theo số thread BLOCKED (BLOCKED > 0 kéo dài > 60s) chứ không chỉ CPU. Với Micrometer/Prometheus là metric {{jvm_threads_states_threads}} với tag {{state=blocked}}.
- Test tải có chủ đích hai chiều trên cùng cặp ví (k6/JMH) trong CI hiệu năng; deadlock thường chỉ lộ ra khi đúng thứ tự thời gian.
- Review code: bất kỳ chỗ nào có hai {{synchronized}} lồng nhau hoặc hai lock khác loại phải có comment nêu rõ thứ tự khoá.

> Senior tip: Trong hệ thống ví/thanh toán, đừng bao giờ để thứ tự khoá phụ thuộc vào tham số nghiệp vụ (ai chuyển cho ai). Một mẹo thực dụng: viết hàm {{lockPair(long a, long b)}} trả về mảng đã sắp xếp và cấm mọi chỗ khác tự khoá hai object. Ngoài ra, deadlock JVM thường đi kèm deadlock DB (hai transaction khoá hai row ngược thứ tự) — nếu thấy row lock wait trong {{pg_stat_activity}} cùng lúc với jstack deadlock thì đó là cùng một lỗi thiết kế, không phải hai sự cố.`,
  rubric: [
    'Chỉ ra đúng deadlock AB-BA giữa wallet-transfer-3 và wallet-transfer-7, nêu đúng hai địa chỉ lock <0x000000076ab2d0a0> và <0x000000076ab2d8f8> cùng chiều giữ/chờ.',
    'Giải thích vì sao CPU thấp và connection pool rảnh nhưng API vẫn timeout (thread BLOCKED không tiêu CPU, không giữ connection).',
    'Đề xuất sửa bằng thứ tự khoá nhất quán (sắp xếp theo id) hoặc khoá ở DB, kèm cách xử lý dữ liệu PENDING/đối soát sau restart.',
    'Nêu biện pháp phòng ngừa: phát hiện deadlock bằng ThreadMXBean/jcmd, alert theo số thread BLOCKED, test tải hai chiều.'
  ],
  tags: ['deadlock', 'jstack', 'synchronized', 'lock-ordering', 'wallet']
},
{
  id: 'lab-thread-002',
  category: 'thread',
  title: 'Flash sale 00:00 — HikariPool cạn, 41 thread chờ getConnection',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN Checkout** là service Spring Boot 3.4 (Java 21, Hibernate 6) xử lý thanh toán. Cấu hình: Tomcat {{max-threads=200}}, Hikari {{maximum-pool-size=20}}, {{connection-timeout=30000}}ms, PostgreSQL 15. Đêm **22/10/2026** có flash sale 00:00; lượng đơn tăng 12 lần trong 90 giây.

**Triệu chứng:** Từ **00:03**, tỉ lệ lỗi HTTP 500 tăng vọt, log đầy dòng {{Connection is not available, request timed out after 30000ms}}. CPU pod ~35%, RAM bình thường, PostgreSQL chỉ ~20% CPU và không có lock wait đáng kể. Số liệu actuator lúc 00:03:10: {{hikaricp.connections.active=20}}, {{idle=0}}, {{pending=41}}. Đối tác ngân hàng vừa triển khai bản mới và API xác nhận chuyển khoản của họ chậm bất thường (p99 từ 300ms lên 28–30 giây).

**Dữ liệu thu thập:** Thread dump lúc 00:03:17 và trích log JSON của pod (đã bật {{leak-detection-threshold=20000}} tạm thời để điều tra).`,
  artifacts: [
    {
      name: 'jstack-hikari.txt',
      lang: 'text',
      content: `2026-10-22 00:03:17
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"http-nio-8080-exec-57" #118 [35345] prio=5 os_prio=0 cpu=1021.55ms elapsed=18422.09s tid=0x00007fa1b01c2000 nid=35345 waiting on condition  [0x00007fa18f7f6000]
   java.lang.Thread.State: TIMED_WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x000000076b1e2210> (a java.util.concurrent.SynchronousQueue$Transferer)
        at java.util.concurrent.locks.LockSupport.parkNanos(java.base@21.0.4/LockSupport.java:269)
        at java.util.concurrent.LinkedTransferQueue$DualNode.await(java.base@21.0.4/LinkedTransferQueue.java:458)
        at java.util.concurrent.LinkedTransferQueue.xfer(java.base@21.0.4/LinkedTransferQueue.java:613)
        at java.util.concurrent.SynchronousQueue.xfer(java.base@21.0.4/SynchronousQueue.java:235)
        at java.util.concurrent.SynchronousQueue.poll(java.base@21.0.4/SynchronousQueue.java:347)
        at com.zaxxer.hikari.util.ConcurrentBag.borrow(ConcurrentBag.java:159)
        at com.zaxxer.hikari.pool.HikariPool.getConnection(HikariPool.java:162)
        at com.zaxxer.hikari.pool.HikariPool.getConnection(HikariPool.java:144)
        at com.zaxxer.hikari.HikariDataSource.getConnection(HikariDataSource.java:112)
        at org.hibernate.engine.jdbc.connections.internal.DatasourceConnectionProviderImpl.getConnection(DatasourceConnectionProviderImpl.java:122)
        at org.hibernate.internal.NonContextualJdbcConnectionAccess.obtainConnection(NonContextualJdbcConnectionAccess.java:46)
        at org.hibernate.resource.jdbc.internal.LogicalConnectionManagedImpl.acquireConnectionIfNeeded(LogicalConnectionManagedImpl.java:126)
        at org.hibernate.resource.jdbc.internal.LogicalConnectionManagedImpl.getPhysicalConnection(LogicalConnectionManagedImpl.java:156)
        at org.hibernate.resource.jdbc.internal.LogicalConnectionManagedImpl.begin(LogicalConnectionManagedImpl.java:286)
        at org.hibernate.engine.transaction.internal.TransactionImpl.begin(TransactionImpl.java:83)
        at org.springframework.orm.jpa.vendor.HibernateJpaDialect.beginTransaction(HibernateJpaDialect.java:176)
        at org.springframework.orm.jpa.JpaTransactionManager.doBegin(JpaTransactionManager.java:420)
        at org.springframework.transaction.support.AbstractPlatformTransactionManager.startTransaction(AbstractPlatformTransactionManager.java:532)
        at org.springframework.transaction.support.AbstractPlatformTransactionManager.getTransaction(AbstractPlatformTransactionManager.java:405)
        at org.springframework.transaction.interceptor.TransactionAspectSupport.createTransactionIfNecessary(TransactionAspectSupport.java:610)
        at org.springframework.transaction.interceptor.TransactionAspectSupport.invokeWithinTransaction(TransactionAspectSupport.java:378)
        at org.springframework.transaction.interceptor.TransactionInterceptor.invoke(TransactionInterceptor.java:119)
        at org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184)
        at org.springframework.aop.framework.CglibAopProxy$DynamicAdvisedInterceptor.intercept(CglibAopProxy.java:720)
        at vn.pay.payment.PaymentService$$SpringCGLIB$$0.hold(<generated>)
        at vn.pay.payment.PaymentController.hold(PaymentController.java:52)
        at jdk.internal.reflect.DirectMethodHandleAccessor.invoke(java.base@21.0.4/DirectMethodHandleAccessor.java:103)

"http-nio-8080-exec-63" #124 [35371] prio=5 os_prio=0 cpu=887.10ms elapsed=18410.52s tid=0x00007fa1b01d4000 nid=35371 waiting on condition  [0x00007fa18f9f7000]
   java.lang.Thread.State: TIMED_WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x000000076b1e2210> (a java.util.concurrent.SynchronousQueue$Transferer)
        at java.util.concurrent.locks.LockSupport.parkNanos(java.base@21.0.4/LockSupport.java:269)
        at java.util.concurrent.LinkedTransferQueue$DualNode.await(java.base@21.0.4/LinkedTransferQueue.java:458)
        at java.util.concurrent.LinkedTransferQueue.xfer(java.base@21.0.4/LinkedTransferQueue.java:613)
        at java.util.concurrent.SynchronousQueue.xfer(java.base@21.0.4/SynchronousQueue.java:235)
        at java.util.concurrent.SynchronousQueue.poll(java.base@21.0.4/SynchronousQueue.java:347)
        at com.zaxxer.hikari.util.ConcurrentBag.borrow(ConcurrentBag.java:159)
        at com.zaxxer.hikari.pool.HikariPool.getConnection(HikariPool.java:162)
        at com.zaxxer.hikari.pool.HikariPool.getConnection(HikariPool.java:144)
        at com.zaxxer.hikari.HikariDataSource.getConnection(HikariDataSource.java:112)
        at org.hibernate.engine.jdbc.connections.internal.DatasourceConnectionProviderImpl.getConnection(DatasourceConnectionProviderImpl.java:122)
        at org.hibernate.internal.NonContextualJdbcConnectionAccess.obtainConnection(NonContextualJdbcConnectionAccess.java:46)
        at org.hibernate.resource.jdbc.internal.LogicalConnectionManagedImpl.acquireConnectionIfNeeded(LogicalConnectionManagedImpl.java:126)
        at org.hibernate.resource.jdbc.internal.LogicalConnectionManagedImpl.getPhysicalConnection(LogicalConnectionManagedImpl.java:156)
        at org.hibernate.resource.jdbc.internal.LogicalConnectionManagedImpl.begin(LogicalConnectionManagedImpl.java:286)
        at org.hibernate.engine.transaction.internal.TransactionImpl.begin(TransactionImpl.java:83)
        at org.springframework.orm.jpa.vendor.HibernateJpaDialect.beginTransaction(HibernateJpaDialect.java:176)
        at org.springframework.orm.jpa.JpaTransactionManager.doBegin(JpaTransactionManager.java:420)
        at org.springframework.transaction.support.AbstractPlatformTransactionManager.startTransaction(AbstractPlatformTransactionManager.java:532)
        at org.springframework.transaction.support.AbstractPlatformTransactionManager.getTransaction(AbstractPlatformTransactionManager.java:405)
        at org.springframework.transaction.interceptor.TransactionAspectSupport.createTransactionIfNecessary(TransactionAspectSupport.java:610)
        at org.springframework.transaction.interceptor.TransactionAspectSupport.invokeWithinTransaction(TransactionAspectSupport.java:378)
        at org.springframework.transaction.interceptor.TransactionInterceptor.invoke(TransactionInterceptor.java:119)
        at org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184)
        at org.springframework.aop.framework.CglibAopProxy$DynamicAdvisedInterceptor.intercept(CglibAopProxy.java:720)
        at vn.pay.payment.PaymentService$$SpringCGLIB$$0.hold(<generated>)
        at vn.pay.payment.PaymentController.hold(PaymentController.java:52)

"http-nio-8080-exec-71" #132 [35409] prio=5 os_prio=0 cpu=764.03ms elapsed=18398.71s tid=0x00007fa1b01e6000 nid=35409 waiting on condition  [0x00007fa18fbf8000]
   java.lang.Thread.State: TIMED_WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x000000076b1e2210> (a java.util.concurrent.SynchronousQueue$Transferer)
        at java.util.concurrent.locks.LockSupport.parkNanos(java.base@21.0.4/LockSupport.java:269)
        at java.util.concurrent.LinkedTransferQueue$DualNode.await(java.base@21.0.4/LinkedTransferQueue.java:458)
        at java.util.concurrent.LinkedTransferQueue.xfer(java.base@21.0.4/LinkedTransferQueue.java:613)
        at java.util.concurrent.SynchronousQueue.xfer(java.base@21.0.4/SynchronousQueue.java:235)
        at java.util.concurrent.SynchronousQueue.poll(java.base@21.0.4/SynchronousQueue.java:347)
        at com.zaxxer.hikari.util.ConcurrentBag.borrow(ConcurrentBag.java:159)
        at com.zaxxer.hikari.pool.HikariPool.getConnection(HikariPool.java:162)
        at com.zaxxer.hikari.pool.HikariPool.getConnection(HikariPool.java:144)
        at com.zaxxer.hikari.HikariDataSource.getConnection(HikariDataSource.java:112)
        at org.hibernate.engine.jdbc.connections.internal.DatasourceConnectionProviderImpl.getConnection(DatasourceConnectionProviderImpl.java:122)
        at org.hibernate.internal.NonContextualJdbcConnectionAccess.obtainConnection(NonContextualJdbcConnectionAccess.java:46)
        at org.hibernate.resource.jdbc.internal.LogicalConnectionManagedImpl.acquireConnectionIfNeeded(LogicalConnectionManagedImpl.java:126)
        at org.hibernate.resource.jdbc.internal.LogicalConnectionManagedImpl.getPhysicalConnection(LogicalConnectionManagedImpl.java:156)
        at org.hibernate.resource.jdbc.internal.LogicalConnectionManagedImpl.begin(LogicalConnectionManagedImpl.java:286)
        at org.hibernate.engine.transaction.internal.TransactionImpl.begin(TransactionImpl.java:83)
        at org.springframework.orm.jpa.vendor.HibernateJpaDialect.beginTransaction(HibernateJpaDialect.java:176)
        at org.springframework.orm.jpa.JpaTransactionManager.doBegin(JpaTransactionManager.java:420)
        at org.springframework.transaction.support.AbstractPlatformTransactionManager.startTransaction(AbstractPlatformTransactionManager.java:532)
        at org.springframework.transaction.support.AbstractPlatformTransactionManager.getTransaction(AbstractPlatformTransactionManager.java:405)
        at org.springframework.transaction.interceptor.TransactionAspectSupport.createTransactionIfNecessary(TransactionAspectSupport.java:610)
        at org.springframework.transaction.interceptor.TransactionAspectSupport.invokeWithinTransaction(TransactionAspectSupport.java:378)
        at org.springframework.transaction.interceptor.TransactionInterceptor.invoke(TransactionInterceptor.java:119)
        at org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184)
        at org.springframework.aop.framework.CglibAopProxy$DynamicAdvisedInterceptor.intercept(CglibAopProxy.java:720)
        at vn.pay.payment.PaymentService$$SpringCGLIB$$0.hold(<generated>)
        at vn.pay.payment.PaymentController.hold(PaymentController.java:52)

"http-nio-8080-exec-42" #103 [35281] prio=5 os_prio=0 cpu=2310.41ms elapsed=18435.60s tid=0x00007fa1b01b8000 nid=35281 runnable  [0x00007fa18f4f4000]
   java.lang.Thread.State: RUNNABLE
        at sun.nio.ch.Net.poll(java.base@21.0.4/Native Method)
        at sun.nio.ch.NioSocketImpl.park(java.base@21.0.4/NioSocketImpl.java:191)
        at sun.nio.ch.NioSocketImpl.timedRead(java.base@21.0.4/NioSocketImpl.java:280)
        at sun.nio.ch.NioSocketImpl.implRead(java.base@21.0.4/NioSocketImpl.java:304)
        at sun.nio.ch.NioSocketImpl.read(java.base@21.0.4/NioSocketImpl.java:346)
        at sun.nio.ch.NioSocketImpl$1.read(java.base@21.0.4/NioSocketImpl.java:796)
        at java.net.Socket$SocketInputStream.read(java.base@21.0.4/Socket.java:1099)
        at sun.security.ssl.SSLSocketInputRecord.read(java.base@21.0.4/SSLSocketInputRecord.java:489)
        at sun.security.ssl.SSLSocketInputRecord.readHeader(java.base@21.0.4/SSLSocketInputRecord.java:483)
        at sun.security.ssl.SSLSocketInputRecord.bytesInCompletePacket(java.base@21.0.4/SSLSocketInputRecord.java:70)
        at sun.security.ssl.SSLSocketImpl.readApplicationRecord(java.base@21.0.4/SSLSocketImpl.java:1461)
        at sun.security.ssl.SSLSocketImpl$AppInputStream.read(java.base@21.0.4/SSLSocketImpl.java:1066)
        at org.apache.hc.core5.http.impl.io.SessionInputBufferImpl.fillBuffer(SessionInputBufferImpl.java:149)
        at org.apache.hc.core5.http.impl.io.SessionInputBufferImpl.readLine(SessionInputBufferImpl.java:280)
        at org.apache.hc.core5.http.impl.io.AbstractMessageParser.parse(AbstractMessageParser.java:247)
        at org.apache.hc.core5.http.impl.io.DefaultBHttpClientConnection.receiveResponseHeader(DefaultBHttpClientConnection.java:333)
        at org.apache.hc.core5.http.impl.io.HttpRequestExecutor.execute(HttpRequestExecutor.java:197)
        at org.apache.hc.client5.http.impl.classic.InternalHttpClient.doExecute(InternalHttpClient.java:174)
        at org.apache.hc.client5.http.impl.classic.CloseableHttpClient.execute(CloseableHttpClient.java:87)
        at org.springframework.http.client.HttpComponentsClientHttpRequest.executeInternal(HttpComponentsClientHttpRequest.java:95)
        at org.springframework.web.client.RestTemplate.doExecute(RestTemplate.java:889)
        at vn.pay.payment.BankClient.notifyTransfer(BankClient.java:88)
        at vn.pay.payment.PaymentService.confirmAndNotify(PaymentService.java:131)
        at jdk.internal.reflect.DirectMethodHandleAccessor.invoke(java.base@21.0.4/DirectMethodHandleAccessor.java:103)
        at java.lang.reflect.Method.invoke(java.base@21.0.4/Method.java:580)
        at org.springframework.aop.support.AopUtils.invokeJoinpointUsingReflection(AopUtils.java:355)
        at org.springframework.transaction.interceptor.TransactionAspectSupport.invokeWithinTransaction(TransactionAspectSupport.java:392)
        at org.springframework.transaction.interceptor.TransactionInterceptor.invoke(TransactionInterceptor.java:119)
        at org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184)
        at org.springframework.aop.framework.CglibAopProxy$DynamicAdvisedInterceptor.intercept(CglibAopProxy.java:720)
        at vn.pay.payment.PaymentService$$SpringCGLIB$$0.confirmAndNotify(<generated>)
        at vn.pay.payment.PaymentController.confirm(PaymentController.java:61)

"http-nio-8080-exec-44" #105 [35297] prio=5 os_prio=0 cpu=2218.77ms elapsed=18433.02s tid=0x00007fa1b01be000 nid=35297 runnable  [0x00007fa18f5f5000]
   java.lang.Thread.State: RUNNABLE
        at sun.nio.ch.Net.poll(java.base@21.0.4/Native Method)
        at sun.nio.ch.NioSocketImpl.park(java.base@21.0.4/NioSocketImpl.java:191)
        at sun.nio.ch.NioSocketImpl.timedRead(java.base@21.0.4/NioSocketImpl.java:280)
        at sun.nio.ch.NioSocketImpl.implRead(java.base@21.0.4/NioSocketImpl.java:304)
        at sun.nio.ch.NioSocketImpl.read(java.base@21.0.4/NioSocketImpl.java:346)
        at sun.nio.ch.NioSocketImpl$1.read(java.base@21.0.4/NioSocketImpl.java:796)
        at java.net.Socket$SocketInputStream.read(java.base@21.0.4/Socket.java:1099)
        at sun.security.ssl.SSLSocketInputRecord.read(java.base@21.0.4/SSLSocketInputRecord.java:489)
        at sun.security.ssl.SSLSocketInputRecord.readHeader(java.base@21.0.4/SSLSocketInputRecord.java:483)
        at sun.security.ssl.SSLSocketInputRecord.bytesInCompletePacket(java.base@21.0.4/SSLSocketInputRecord.java:70)
        at sun.security.ssl.SSLSocketImpl.readApplicationRecord(java.base@21.0.4/SSLSocketImpl.java:1461)
        at sun.security.ssl.SSLSocketImpl$AppInputStream.read(java.base@21.0.4/SSLSocketImpl.java:1066)
        at org.apache.hc.core5.http.impl.io.SessionInputBufferImpl.fillBuffer(SessionInputBufferImpl.java:149)
        at org.apache.hc.core5.http.impl.io.SessionInputBufferImpl.readLine(SessionInputBufferImpl.java:280)
        at org.apache.hc.core5.http.impl.io.AbstractMessageParser.parse(AbstractMessageParser.java:247)
        at org.apache.hc.core5.http.impl.io.DefaultBHttpClientConnection.receiveResponseHeader(DefaultBHttpClientConnection.java:333)
        at org.apache.hc.core5.http.impl.io.HttpRequestExecutor.execute(HttpRequestExecutor.java:197)
        at org.apache.hc.client5.http.impl.classic.InternalHttpClient.doExecute(InternalHttpClient.java:174)
        at org.apache.hc.client5.http.impl.classic.CloseableHttpClient.execute(CloseableHttpClient.java:87)
        at org.springframework.http.client.HttpComponentsClientHttpRequest.executeInternal(HttpComponentsClientHttpRequest.java:95)
        at org.springframework.web.client.RestTemplate.doExecute(RestTemplate.java:889)
        at vn.pay.payment.BankClient.notifyTransfer(BankClient.java:88)
        at vn.pay.payment.PaymentService.confirmAndNotify(PaymentService.java:131)
        at jdk.internal.reflect.DirectMethodHandleAccessor.invoke(java.base@21.0.4/DirectMethodHandleAccessor.java:103)
        at java.lang.reflect.Method.invoke(java.base@21.0.4/Method.java:580)
        at org.springframework.aop.support.AopUtils.invokeJoinpointUsingReflection(AopUtils.java:355)
        at org.springframework.transaction.interceptor.TransactionAspectSupport.invokeWithinTransaction(TransactionAspectSupport.java:392)
        at org.springframework.transaction.interceptor.TransactionInterceptor.invoke(TransactionInterceptor.java:119)
        at org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184)
        at org.springframework.aop.framework.CglibAopProxy$DynamicAdvisedInterceptor.intercept(CglibAopProxy.java:720)
        at vn.pay.payment.PaymentService$$SpringCGLIB$$0.confirmAndNotify(<generated>)
        at vn.pay.payment.PaymentController.confirm(PaymentController.java:61)

"http-nio-8080-exec-46" #107 [35313] prio=5 os_prio=0 cpu=2105.62ms elapsed=18430.11s tid=0x00007fa1b01c4000 nid=35313 runnable  [0x00007fa18f6f6000]
   java.lang.Thread.State: RUNNABLE
        at sun.nio.ch.Net.poll(java.base@21.0.4/Native Method)
        at sun.nio.ch.NioSocketImpl.park(java.base@21.0.4/NioSocketImpl.java:191)
        at sun.nio.ch.NioSocketImpl.timedRead(java.base@21.0.4/NioSocketImpl.java:280)
        at sun.nio.ch.NioSocketImpl.implRead(java.base@21.0.4/NioSocketImpl.java:304)
        at sun.nio.ch.NioSocketImpl.read(java.base@21.0.4/NioSocketImpl.java:346)
        at sun.nio.ch.NioSocketImpl$1.read(java.base@21.0.4/NioSocketImpl.java:796)
        at java.net.Socket$SocketInputStream.read(java.base@21.0.4/Socket.java:1099)
        at sun.security.ssl.SSLSocketInputRecord.read(java.base@21.0.4/SSLSocketInputRecord.java:489)
        at sun.security.ssl.SSLSocketInputRecord.readHeader(java.base@21.0.4/SSLSocketInputRecord.java:483)
        at sun.security.ssl.SSLSocketInputRecord.bytesInCompletePacket(java.base@21.0.4/SSLSocketInputRecord.java:70)
        at sun.security.ssl.SSLSocketImpl.readApplicationRecord(java.base@21.0.4/SSLSocketImpl.java:1461)
        at sun.security.ssl.SSLSocketImpl$AppInputStream.read(java.base@21.0.4/SSLSocketImpl.java:1066)
        at org.apache.hc.core5.http.impl.io.SessionInputBufferImpl.fillBuffer(SessionInputBufferImpl.java:149)
        at org.apache.hc.core5.http.impl.io.SessionInputBufferImpl.readLine(SessionInputBufferImpl.java:280)
        at org.apache.hc.core5.http.impl.io.AbstractMessageParser.parse(AbstractMessageParser.java:247)
        at org.apache.hc.core5.http.impl.io.DefaultBHttpClientConnection.receiveResponseHeader(DefaultBHttpClientConnection.java:333)
        at org.apache.hc.core5.http.impl.io.HttpRequestExecutor.execute(HttpRequestExecutor.java:197)
        at org.apache.hc.client5.http.impl.classic.InternalHttpClient.doExecute(InternalHttpClient.java:174)
        at org.apache.hc.client5.http.impl.classic.CloseableHttpClient.execute(CloseableHttpClient.java:87)
        at org.springframework.http.client.HttpComponentsClientHttpRequest.executeInternal(HttpComponentsClientHttpRequest.java:95)
        at org.springframework.web.client.RestTemplate.doExecute(RestTemplate.java:889)
        at vn.pay.payment.BankClient.notifyTransfer(BankClient.java:88)
        at vn.pay.payment.PaymentService.confirmAndNotify(PaymentService.java:131)
        at jdk.internal.reflect.DirectMethodHandleAccessor.invoke(java.base@21.0.4/DirectMethodHandleAccessor.java:103)
        at java.lang.reflect.Method.invoke(java.base@21.0.4/Method.java:580)
        at org.springframework.aop.support.AopUtils.invokeJoinpointUsingReflection(AopUtils.java:355)
        at org.springframework.transaction.interceptor.TransactionAspectSupport.invokeWithinTransaction(TransactionAspectSupport.java:392)
        at org.springframework.transaction.interceptor.TransactionInterceptor.invoke(TransactionInterceptor.java:119)
        at org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184)
        at org.springframework.aop.framework.CglibAopProxy$DynamicAdvisedInterceptor.intercept(CglibAopProxy.java:720)
        at vn.pay.payment.PaymentService$$SpringCGLIB$$0.confirmAndNotify(<generated>)
        at vn.pay.payment.PaymentController.confirm(PaymentController.java:61)

"HikariPool-1 housekeeper" #52 [34545] daemon prio=5 os_prio=0 cpu=311.08ms elapsed=18440.20s tid=0x00007fa1b013d000 nid=34545 waiting on condition  [0x00007fa18f0ef000]
   java.lang.Thread.State: TIMED_WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x000000076b1e2480> (a java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject)
        at java.util.concurrent.locks.LockSupport.parkNanos(java.base@21.0.4/LockSupport.java:269)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject.awaitNanos(java.base@21.0.4/AbstractQueuedSynchronizer.java:1758)
        at java.util.concurrent.ScheduledThreadPoolExecutor$DelayedWorkQueue.take(java.base@21.0.4/ScheduledThreadPoolExecutor.java:1182)
        at java.util.concurrent.ScheduledThreadPoolExecutor$DelayedWorkQueue.take(java.base@21.0.4/ScheduledThreadPoolExecutor.java:899)
        at java.util.concurrent.ThreadPoolExecutor.getTask(java.base@21.0.4/ThreadPoolExecutor.java:1070)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(java.base@21.0.4/ThreadPoolExecutor.java:1130)
        at java.util.concurrent.ThreadPoolExecutor$Worker.run(java.base@21.0.4/ThreadPoolExecutor.java:642)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

"pool-3-thread-1" #61 [34577] prio=5 os_prio=0 cpu=1402.88ms elapsed=18439.90s tid=0x00007fa1b0162000 nid=34577 waiting on condition  [0x00007fa18f1f0000]
   java.lang.Thread.State: TIMED_WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x000000076b1e2a58> (a java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject)
        at java.util.concurrent.locks.LockSupport.parkNanos(java.base@21.0.4/LockSupport.java:269)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject.awaitNanos(java.base@21.0.4/AbstractQueuedSynchronizer.java:1758)
        at java.util.concurrent.ScheduledThreadPoolExecutor$DelayedWorkQueue.take(java.base@21.0.4/ScheduledThreadPoolExecutor.java:1182)
        at java.util.concurrent.ScheduledThreadPoolExecutor$DelayedWorkQueue.take(java.base@21.0.4/ScheduledThreadPoolExecutor.java:899)
        at java.util.concurrent.ThreadPoolExecutor.getTask(java.base@21.0.4/ThreadPoolExecutor.java:1070)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(java.base@21.0.4/ThreadPoolExecutor.java:1130)
        at java.util.concurrent.ThreadPoolExecutor$Worker.run(java.base@21.0.4/ThreadPoolExecutor.java:642)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)`
    },
    {
      name: 'payment-pod.log',
      lang: 'text',
      content: `{"@timestamp":"2026-10-22T00:02:58.112+07:00","level":"INFO","logger":"vn.pay.payment.PaymentController","thread":"http-nio-8080-exec-42","message":"confirm order=OD-99213 wallet=W58120 amount=1290000"}
{"@timestamp":"2026-10-22T00:03:04.512+07:00","level":"WARN","logger":"com.zaxxer.hikari.pool.HikariPool","thread":"HikariPool-1 housekeeper","message":"HikariPool-1 - Thread starvation or clock leap detected (housekeeper delta=48s913ms)."}
{"@timestamp":"2026-10-22T00:03:10.003+07:00","level":"WARN","logger":"vn.pay.payment.ops.PoolStatsReporter","thread":"scheduling-1","message":"HikariPool-1 stats total=20 active=20 idle=0 waiting=41"}
{"@timestamp":"2026-10-22T00:03:10.521+07:00","level":"ERROR","logger":"vn.pay.payment.PaymentController","thread":"http-nio-8080-exec-88","message":"hold failed: Unable to acquire JDBC Connection","exception":"java.sql.SQLTransientConnectionException: HikariPool-1 - Connection is not available, request timed out after 30000ms"}
{"@timestamp":"2026-10-22T00:03:12.404+07:00","level":"INFO","logger":"vn.pay.payment.BankClient","thread":"http-nio-8080-exec-42","message":"POST https://api.bankpartner.vn/v2/transfers/notify order=OD-99213 idem=9f2c... start"}
{"@timestamp":"2026-10-22T00:03:20.004+07:00","level":"WARN","logger":"vn.pay.payment.ops.PoolStatsReporter","thread":"scheduling-1","message":"HikariPool-1 stats total=20 active=20 idle=0 waiting=43"}
{"@timestamp":"2026-10-22T00:03:32.118+07:00","level":"WARN","logger":"com.zaxxer.hikari.pool.ProxyLeakTask","thread":"HikariPool-1 housekeeper","message":"Connection leak detection triggered for com.zaxxer.hikari.pool.HikariProxyConnection@1c2b7d3a on thread http-nio-8080-exec-42, stack trace follows","stack":"java.lang.Exception: Apparent connection leak detected\\n\\tat com.zaxxer.hikari.HikariDataSource.getConnection(HikariDataSource.java:112)\\n\\tat org.hibernate.engine.jdbc.connections.internal.DatasourceConnectionProviderImpl.getConnection(DatasourceConnectionProviderImpl.java:122)\\n\\t...\\n\\tat org.springframework.orm.jpa.JpaTransactionManager.doBegin(JpaTransactionManager.java:420)\\n\\t...\\n\\tat org.springframework.transaction.interceptor.TransactionInterceptor.invoke(TransactionInterceptor.java:119)\\n\\t...\\n\\tat vn.pay.payment.PaymentService$$SpringCGLIB$$0.confirmAndNotify(<generated>)\\n\\tat vn.pay.payment.PaymentController.confirm(PaymentController.java:61)"}
{"@timestamp":"2026-10-22T00:03:34.011+07:00","level":"INFO","logger":"vn.pay.payment.BankClient","thread":"http-nio-8080-exec-42","message":"POST https://api.bankpartner.vn/v2/transfers/notify order=OD-99213 status=200 elapsed=21607ms"}
{"@timestamp":"2026-10-22T00:03:40.003+07:00","level":"WARN","logger":"vn.pay.payment.ops.PoolStatsReporter","thread":"scheduling-1","message":"HikariPool-1 stats total=20 active=20 idle=0 waiting=47"}
{"@timestamp":"2026-10-22T00:03:42.887+07:00","level":"ERROR","logger":"vn.pay.payment.BankClient","thread":"http-nio-8080-exec-46","message":"notify timeout after 30000ms order=OD-99230 POST https://api.bankpartner.vn/v2/transfers/notify"}
{"@timestamp":"2026-10-22T00:03:50.004+07:00","level":"WARN","logger":"vn.pay.payment.ops.PoolStatsReporter","thread":"scheduling-1","message":"HikariPool-1 stats total=20 active=20 idle=0 waiting=52"}
{"@timestamp":"2026-10-22T00:04:02.663+07:00","level":"INFO","logger":"vn.pay.payment.ReconcileScheduler","thread":"pool-3-thread-1","message":"reconcile tick skipped, backlog=1284"}`
    }
  ],
  questions: [
    'Vì sao 41–52 thread phải chờ {{getConnection}} dù PostgreSQL chỉ dùng ~20% CPU? Chỉ ra thread nào đang giữ connection và bằng chứng.',
    'Tăng {{maximum-pool-size}} từ 20 lên 100 có giải quyết được sự cố này không? Hãy tính toán bằng Little\'s law với p99 hiện tại.',
    'Thiết kế lại luồng xác nhận thanh toán để không bao giờ giữ DB connection qua một lời gọi HTTP ra ngoài. Nêu cả cách xử lý khi đối tác timeout.'
  ],
  hints: [
    'Thread nào trong dump đang RUNNABLE ở {{sun.nio.ch.Net.poll}} / {{NioSocketImpl.timedRead}} (chờ đọc socket)? Nó có đang nằm trong một transaction không — nhìn stack phía dưới {{confirmAndNotify}} và đối chiếu leak detection.',
    'Hikari {{active=20, idle=0, waiting=41}} nghĩa là cả 20 connection đều đang bị mượn, không phải pool "hỏng". Ai mượn và giữ bao lâu?',
    'Đối tác p99 = 28–30s, connection-timeout = 30s. Nếu giữ connection suốt 30s thì cần bao nhiêu connection cho 500 TPS? Con số đó có khả thi không?'
  ],
  answer: `**Tóm tắt:** Không phải PostgreSQL chậm và cũng không phải pool "quá nhỏ". Ba thread như {{http-nio-8080-exec-42/44/46}} đang giữ connection **trong lúc chờ HTTP sang đối tác ngân hàng** (28–30 giây/lần) vì lời gọi nằm bên trong transaction. Với 20 connection và thời gian giữ bị khuếch đại lên ~30 giây, hàng đợi tăng tuyến tính; 41–52 thread kẹt ở {{HikariPool.getConnection}}. Sửa gốc là **rút ngắn thời gian giữ connection**, không phải tăng pool.

### Nguyên nhân gốc

Trong {{PaymentService.confirmAndNotify}} (proxy {{@Transactional}} mở transaction và mượn connection **trước khi** vào method; dòng 131 gọi đối tác):

~~~java
@Transactional                                  // mở transaction + mượn connection ngay
public void confirmAndNotify(long orderId) {
    Payment p = repo.find(orderId);             // dùng connection
    p.markConfirmed();
    repo.save(p);                               // UPDATE, chưa commit
    bankClient.notifyTransfer(p);               // dòng 131: HTTP 28-30s — CONNECTION VẪN BỊ GIỮ
}                                               // commit + trả connection
~~~

Spring mượn connection ở {{JpaTransactionManager.doBegin}} và chỉ trả khi transaction commit/rollback. Vì vậy suốt 30 giây chờ socket, connection vẫn bị đánh dấu {{active}}. Đối tác triển khai bản mới làm p99 từ 300ms lên ~29s, nên thời gian giữ connection tăng gần 100 lần — đúng lúc flash sale tăng tải 12 lần.

Đây là lỗi kinh điển **"transaction quá rộng"** (wide transaction) + **thiếu timeout/bulkhead** cho dependency ngoài. Nó không hiện ra ở CPU vì thread đang chờ IO; không hiện ở DB vì DB thực sự rảnh; chỉ hiện ở {{pending}} của pool và latency API.

### Dẫn chứng

- {{HikariPool-1 stats total=20 active=20 idle=0 waiting=41}} lúc 00:03:10, tăng lên {{waiting=47}} rồi {{52}} — hàng đợi phình ra theo thời gian, dấu hiệu giữ connection lâu chứ không phải thiếu cấu hình.
- Dump có ít nhất 3 thread {{TIMED_WAITING (parking)}} tại {{SynchronousQueue.poll}} ← {{ConcurrentBag.borrow}} ← {{HikariPool.getConnection}} ← {{JpaTransactionManager.doBegin}} ← proxy {{PaymentService.hold}}. Chúng chờ connection được trả về pool (tối đa {{connection-timeout}} 30s rồi ném {{SQLTransientConnectionException}}), không chờ DB.
- Ba thread {{RUNNABLE}} tại {{sun.nio.ch.Net.poll}} ← {{NioSocketImpl.timedRead}} (đang chờ đọc socket có timeout — thread state vẫn là RUNNABLE dù không tốn CPU) với stack {{BankClient.notifyTransfer(BankClient.java:88)}} ← {{PaymentService.confirmAndNotify(PaymentService.java:131)}} ← {{PaymentController.confirm}}. Bên dưới còn {{TransactionInterceptor.invoke}} ← {{PaymentService$$SpringCGLIB$$0.confirmAndNotify}}: tức lời gọi HTTP nằm **trong** transaction. Đây là các thread **đang giữ** connection và đang chờ mạng.
- Log leak detection chỉ đích danh: {{Connection leak detection triggered ... on thread http-nio-8080-exec-42}} với stack lúc mượn connection đi qua {{JpaTransactionManager.doBegin}} ← {{PaymentService$$SpringCGLIB$$0.confirmAndNotify}} ← {{PaymentController.confirm}}; sau đó chính thread này log {{elapsed=21607ms}} cho lời gọi HTTP — connection bị giữ ít nhất 21.6s.
- {{HikariPool-1 - Thread starvation or clock leap detected (housekeeper delta=48s913ms)}} cho thấy housekeeper cũng bị trễ, nhưng nguyên nhân chính vẫn là 20/20 connection bị mượn.

### Cách sửa

**Ngắn hạn (giờ đầu):**
1. Hạ timeout gọi đối tác xuống 2–3 giây (connect 500ms, read 2000ms) để giải phóng connection nhanh; bật circuit breaker để ngừng gọi khi đối tác đang hỏng.
2. Tạm tắt bước notify đồng bộ (feature flag), chỉ ghi trạng thái {{PENDING_NOTIFY}} rồi để job nền gọi lại. Ưu tiên không mất đơn.
3. **Không** chỉ tăng pool: 20 → 100 chỉ đẩy tải sang PostgreSQL, 100 connection × 30s vẫn cạn nếu TPS đủ cao, và PostgreSQL chịu connection storm còn tệ hơn.
4. Bật {{leak-detection-threshold}} ở mức 20s để có bằng chứng và alert; restart để xả các thread đang kẹt sau khi đã chặn nguồn gây kẹt.

**Dài hạn:** đưa lời gọi mạng ra khỏi transaction. Ghi DB trước, gọi đối tác sau (hoặc outbox + worker):

~~~java
@Transactional
public void confirm(long orderId) {
    Payment p = repo.find(orderId);
    p.markConfirmed();
    outbox.save(OutboxEvent.of("BANK_NOTIFY", p));  // cùng transaction, chỉ ghi DB
}                                                   // commit + TRẢ connection ngay

// Worker riêng, không giữ connection khi gọi HTTP
@Scheduled(fixedDelay = 500)
public void flushOutbox() {
    for (OutboxEvent e : outbox.lockBatch(50)) {
        bankClient.notifyTransfer(e);               // timeout 2s + retry idempotent
        outbox.markSent(e);
    }
}
~~~

Các điểm bắt buộc kèm theo: **idempotency key** gửi sang đối tác (đã có {{idem=9f2c...}} trong log — giữ và dùng khi retry), **retry có backoff + dead-letter**, **bulkhead** giới hạn số lời gọi đồng thời (Resilience4j {{Bulkhead}}), và **timeout ở mọi tầng** (Apache HttpClient {{RequestConfig}} chứ không chỉ timeout của Spring).

Tại sao không chỉ tăng pool — tính bằng Little's law:

| Tham số | Trước sự cố | Trong sự cố |
|---|---|---|
| TPS request confirm (giữ connection) | ~40 | ~500 |
| Thời gian giữ connection | ~0.35s (DB ~50ms + HTTP ~300ms) | ~29.3s (chờ HTTP) |
| Connection cần = TPS × hold | ~14 | ~14 650 |

Con số 14 650 cho thấy tăng pool là bất khả thi (100 connection chỉ phục vụ được 100 / 29,3 ≈ 3,4 confirm/giây). Ngược lại, đưa HTTP ra khỏi transaction thì hold time chỉ còn ~30ms: 500 × 0,03 = 15 connection, pool 20 vẫn đủ.

### Phòng ngừa

- Alert theo {{hikaricp.connections.pending}} > 5 trong 30s và {{connections.active / maximumPoolSize}} > 0.9 kéo dài, thay vì chờ HTTP 500.
- Đặt **SLO riêng cho dependency** (p99 đối tác) và alert khi p99 > 1s; sự cố này khởi nguồn từ phía bank, hệ thống mình chỉ là nạn nhân.
- Review checklist: không {{@Transactional}} bao quanh HTTP/Kafka/S3/SMTP; bật {{spring.jpa.open-in-view=false}} để tránh giữ EntityManager suốt request.
- Test tải có dependency giả lập chậm (Toxiproxy) để thấy pool cạn trước khi lên production.

> Senior tip: Khi thấy {{active == maximumPoolSize}} và {{waiting}} tăng đều, câu hỏi đầu tiên không phải "pool bao nhiêu?" mà là "ai giữ lâu?". Có thể tìm nhanh bằng {{jcmd <pid> Thread.print}} rồi đếm thread ở {{ConcurrentBag.borrow}} và soi các thread RUNNABLE đang ở {{NioSocketImpl.timedRead}} / {{Net.poll}} có {{TransactionInterceptor}} phía dưới. Một sai lầm phổ biến khác là bật leak detection rồi hoảng vì log "leak" — Hikari chỉ báo connection bị giữ quá ngưỡng, không phân biệt rò rỉ thật và transaction quá dài; hãy đọc stack trước khi kết luận.`,
  rubric: [
    'Chỉ ra connection bị giữ trong lúc gọi HTTP đối tác bên trong @Transactional (stack confirmAndNotify → BankClient.notifyTransfer dòng 131) và trích log leak detection + pool stats active=20, idle=0, waiting tăng.',
    'Giải thích vì sao tăng maximum-pool-size không giải quyết (Little\'s law: cần hàng nghìn connection khi hold ~30s), và vì sao CPU/DB đều rảnh.',
    'Đề xuất rút ngắn transaction: commit trước rồi gọi đối tác bất đồng bộ/outbox, timeout ngắn + circuit breaker + bulkhead, idempotency khi retry.',
    'Nêu monitoring/alert đúng (pending connections, tỉ lệ active/pool, p99 dependency) và biện pháp phòng ngừa khi review code.'
  ],
  tags: ['hikari', 'connection-pool', 'transaction', 'timeout', 'flash-sale']
},
{
  id: 'lab-thread-003',
  category: 'thread',
  title: 'Throughput sụt 15 lần, CPU chỉ 41% vì một khối synchronized',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN Pricing** (Spring Boot 3.4, Java 21, 2 vCPU limit trên Kubernetes) trả giá động cho sản phẩm e-commerce. Bảng giá JSON được tải từ S3 mỗi 5 phút và cache dưới dạng {{byte[]}} trong bộ nhớ. Service có 16 worker Tomcat.

**Triệu chứng:** Sau khi thêm trường khuyến mãi vào bảng giá (file JSON tăng từ 380 KB lên 2,4 MB), throughput giảm từ **~1 400 req/s xuống ~96 req/s**, p99 từ 18ms lên **320ms** trong khi CPU pod chỉ **~41%** (0,82 core trên limit 2 core) và không có lỗi, không timeout DB, không deadlock. Autoscaler đặt ngưỡng 70% nên không scale; thêm pod chỉ tăng tổng công suất chứ không giảm chi phí mỗi request.

**Dữ liệu thu thập:** Hai thread dump cách nhau 10 giây (cùng một pod), và {{pidstat -t -p 1 1 3}} trên container lúc sự cố.`,
  artifacts: [
    {
      name: 'thread-dump-two-samples.txt',
      lang: 'text',
      content: `=== SAMPLE 1: 2026-10-22 09:41:02 (jcmd 1 Thread.print) ===
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"http-nio-8080-exec-7" #68 [29415] prio=5 os_prio=0 cpu=40211.37ms elapsed=8981.40s tid=0x00007f3d10388000 nid=29415 runnable  [0x00007f3cb6dee000]
   java.lang.Thread.State: RUNNABLE
        at com.fasterxml.jackson.core.json.UTF8StreamJsonParser.parseEscapedName(UTF8StreamJsonParser.java:2097)
        at com.fasterxml.jackson.core.json.UTF8StreamJsonParser.slowParseName(UTF8StreamJsonParser.java:1962)
        at com.fasterxml.jackson.core.json.UTF8StreamJsonParser._parseName(UTF8StreamJsonParser.java:1746)
        at com.fasterxml.jackson.core.json.UTF8StreamJsonParser.nextFieldName(UTF8StreamJsonParser.java:1032)
        at com.fasterxml.jackson.databind.deser.BeanDeserializer.vanillaDeserialize(BeanDeserializer.java:310)
        at com.fasterxml.jackson.databind.deser.BeanDeserializer.deserialize(BeanDeserializer.java:177)
        at com.fasterxml.jackson.databind.deser.DefaultDeserializationContext.readRootValue(DefaultDeserializationContext.java:323)
        at com.fasterxml.jackson.databind.ObjectMapper._readMapAndClose(ObjectMapper.java:4918)
        at com.fasterxml.jackson.databind.ObjectMapper.readValue(ObjectMapper.java:3910)
        at vn.pay.pricing.PricingService.parsePriceTable(PricingService.java:137)
        at vn.pay.pricing.PricingService.price(PricingService.java:121)
        - locked <0x000000076b4c1a90> (a vn.pay.pricing.PricingService)
        at vn.pay.pricing.PricingController.quote(PricingController.java:44)
        at jdk.internal.reflect.DirectMethodHandleAccessor.invoke(java.base@21.0.4/DirectMethodHandleAccessor.java:103)

"http-nio-8080-exec-12" #73 [29425] prio=5 os_prio=0 cpu=39874.10ms elapsed=8980.10s tid=0x00007f3d10392000 nid=29425 waiting for monitor entry  [0x00007f3cb71f6000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at vn.pay.pricing.PricingService.price(PricingService.java:121)
        - waiting to lock <0x000000076b4c1a90> (a vn.pay.pricing.PricingService)
        at vn.pay.pricing.PricingController.quote(PricingController.java:44)
        at jdk.internal.reflect.DirectMethodHandleAccessor.invoke(java.base@21.0.4/DirectMethodHandleAccessor.java:103)

"http-nio-8080-exec-13" #74 [29427] prio=5 os_prio=0 cpu=40102.55ms elapsed=8978.61s tid=0x00007f3d10394000 nid=29427 waiting for monitor entry  [0x00007f3cb72f7000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at vn.pay.pricing.PricingService.price(PricingService.java:121)
        - waiting to lock <0x000000076b4c1a90> (a vn.pay.pricing.PricingService)
        at vn.pay.pricing.PricingController.quote(PricingController.java:44)
        at jdk.internal.reflect.DirectMethodHandleAccessor.invoke(java.base@21.0.4/DirectMethodHandleAccessor.java:103)

"http-nio-8080-exec-14" #75 [29429] prio=5 os_prio=0 cpu=39950.08ms elapsed=8977.20s tid=0x00007f3d10396000 nid=29429 waiting for monitor entry  [0x00007f3cb73f8000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at vn.pay.pricing.PricingService.price(PricingService.java:121)
        - waiting to lock <0x000000076b4c1a90> (a vn.pay.pricing.PricingService)
        at vn.pay.pricing.PricingController.quote(PricingController.java:44)
        at jdk.internal.reflect.DirectMethodHandleAccessor.invoke(java.base@21.0.4/DirectMethodHandleAccessor.java:103)

"http-nio-8080-exec-15" #76 [29431] prio=5 os_prio=0 cpu=40033.71ms elapsed=8975.88s tid=0x00007f3d10398000 nid=29431 waiting for monitor entry  [0x00007f3cb74f9000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at vn.pay.pricing.PricingService.price(PricingService.java:121)
        - waiting to lock <0x000000076b4c1a90> (a vn.pay.pricing.PricingService)
        at vn.pay.pricing.PricingController.quote(PricingController.java:44)
        at jdk.internal.reflect.DirectMethodHandleAccessor.invoke(java.base@21.0.4/DirectMethodHandleAccessor.java:103)

"kafka-consumer-billing-0" #58 [29329] prio=5 os_prio=0 cpu=201.77ms elapsed=8990.03s tid=0x00007f3d102f0000 nid=29329 runnable  [0x00007f3cb6eee000]
   java.lang.Thread.State: RUNNABLE
        at sun.nio.ch.EPoll.wait(java.base@21.0.4/Native Method)
        at sun.nio.ch.EPollSelectorImpl.doSelect(java.base@21.0.4/EPollSelectorImpl.java:121)
        at sun.nio.ch.SelectorImpl.lockAndDoSelect(java.base@21.0.4/SelectorImpl.java:130)
        at sun.nio.ch.SelectorImpl.select(java.base@21.0.4/SelectorImpl.java:142)
        at org.apache.kafka.common.network.Selector.select(Selector.java:874)
        at org.apache.kafka.common.network.Selector.poll(Selector.java:465)
        at org.apache.kafka.clients.NetworkClient.poll(NetworkClient.java:585)
        at org.apache.kafka.clients.consumer.internals.ConsumerNetworkClient.poll(ConsumerNetworkClient.java:280)

"G1 Service" os_prio=0 cpu=512.09ms elapsed=9012.40s tid=0x00007f3d101a9000 nid=28897 runnable

=== SAMPLE 2: 2026-10-22 09:41:12 (jcmd 1 Thread.print) ===
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"http-nio-8080-exec-14" #75 [29429] prio=5 os_prio=0 cpu=40471.90ms elapsed=8987.20s tid=0x00007f3d10396000 nid=29429 runnable  [0x00007f3cb73f8000]
   java.lang.Thread.State: RUNNABLE
        at java.util.HashMap.resize(java.base@21.0.4/HashMap.java:722)
        at java.util.HashMap.putVal(java.base@21.0.4/HashMap.java:635)
        at java.util.HashMap.put(java.base@21.0.4/HashMap.java:618)
        at vn.pay.pricing.PricingService.indexBySku(PricingService.java:143)
        at vn.pay.pricing.PricingService.price(PricingService.java:122)
        - locked <0x000000076b4c1a90> (a vn.pay.pricing.PricingService)
        at vn.pay.pricing.PricingController.quote(PricingController.java:44)
        at jdk.internal.reflect.DirectMethodHandleAccessor.invoke(java.base@21.0.4/DirectMethodHandleAccessor.java:103)

"http-nio-8080-exec-7" #68 [29415] prio=5 os_prio=0 cpu=40733.02ms elapsed=8991.40s tid=0x00007f3d10388000 nid=29415 waiting for monitor entry  [0x00007f3cb6dee000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at vn.pay.pricing.PricingService.price(PricingService.java:121)
        - waiting to lock <0x000000076b4c1a90> (a vn.pay.pricing.PricingService)
        at vn.pay.pricing.PricingController.quote(PricingController.java:44)
        at jdk.internal.reflect.DirectMethodHandleAccessor.invoke(java.base@21.0.4/DirectMethodHandleAccessor.java:103)

"http-nio-8080-exec-12" #73 [29425] prio=5 os_prio=0 cpu=40395.66ms elapsed=8990.10s tid=0x00007f3d10392000 nid=29425 waiting for monitor entry  [0x00007f3cb71f6000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at vn.pay.pricing.PricingService.price(PricingService.java:121)
        - waiting to lock <0x000000076b4c1a90> (a vn.pay.pricing.PricingService)
        at vn.pay.pricing.PricingController.quote(PricingController.java:44)
        at jdk.internal.reflect.DirectMethodHandleAccessor.invoke(java.base@21.0.4/DirectMethodHandleAccessor.java:103)

"http-nio-8080-exec-13" #74 [29427] prio=5 os_prio=0 cpu=40588.13ms elapsed=8988.61s tid=0x00007f3d10394000 nid=29427 waiting for monitor entry  [0x00007f3cb72f7000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at vn.pay.pricing.PricingService.price(PricingService.java:121)
        - waiting to lock <0x000000076b4c1a90> (a vn.pay.pricing.PricingService)
        at vn.pay.pricing.PricingController.quote(PricingController.java:44)
        at jdk.internal.reflect.DirectMethodHandleAccessor.invoke(java.base@21.0.4/DirectMethodHandleAccessor.java:103)

"http-nio-8080-exec-15" #76 [29431] prio=5 os_prio=0 cpu=40540.29ms elapsed=8985.88s tid=0x00007f3d10398000 nid=29431 waiting for monitor entry  [0x00007f3cb74f9000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at vn.pay.pricing.PricingService.price(PricingService.java:121)
        - waiting to lock <0x000000076b4c1a90> (a vn.pay.pricing.PricingService)
        at vn.pay.pricing.PricingController.quote(PricingController.java:44)
        at jdk.internal.reflect.DirectMethodHandleAccessor.invoke(java.base@21.0.4/DirectMethodHandleAccessor.java:103)`
    },
    {
      name: 'pidstat-and-metrics.txt',
      lang: 'text',
      content: `$ pidstat -t -p 1 1 3
Linux 6.8.0-45-generic (pricing-6d9f7c8b5d-x2k4m)  10/22/2026  _x86_64_  (4 CPU)

Average:      UID      TGID       TID    %usr %system  %guest   %wait    %CPU   CPU  Command
Average:     1000         1         -   82.41    0.52    0.00    1.10   82.93     -  java
Average:     1000         -     29401    5.30    0.03    0.00    0.07    5.33     -  |__http-nio-8080-e
Average:     1000         -     29415    5.18    0.03    0.00    0.08    5.21     -  |__http-nio-8080-e
Average:     1000         -     29425    5.19    0.02    0.00    0.06    5.21     -  |__http-nio-8080-e
Average:     1000         -     29427    4.89    0.03    0.00    0.07    4.92     -  |__http-nio-8080-e
Average:     1000         -     29429    5.25    0.02    0.00    0.07    5.27     -  |__http-nio-8080-e
Average:     1000         -     29431    5.04    0.03    0.00    0.06    5.07     -  |__http-nio-8080-e
  ... (10 thread http-nio-8080-e còn lại: mỗi thread 4.8 – 5.3 %CPU, tổng 50.9) ...
Average:     1000         -     29329    0.31    0.10    0.00    0.00    0.41     -  |__kafka-consumer-
Average:     1000         -     28897    0.02    0.01    0.00    0.00    0.03     -  |__G1 Service
Average:     1000         -     28901    0.48    0.02    0.00    0.00    0.50     -  |__C2 CompilerThre

$ curl -s localhost:8080/actuator/metrics/jvm.threads.states
{"name":"jvm.threads.states","measurements":[{"statistic":"VALUE","value":36.0}],
 "availableTags":[{"tag":"state","values":["blocked","runnable","timed-waiting","waiting"]}]}

$ curl -s 'localhost:8080/actuator/metrics/jvm.threads.states?tag=state:blocked'
{"name":"jvm.threads.states","measurements":[{"statistic":"VALUE","value":11.0}],
 "availableTags":[{"tag":"state","values":["blocked"]}]}

# http.server.requests (uri=/quote), lấy 2 lần cách nhau 60 giây
09:40:12  COUNT=1203344  TOTAL_TIME=95021.7s
09:41:12  COUNT=1209125  TOTAL_TIME=95744.1s  MAX=0.341s
  -> delta COUNT = 5781 / 60s ~ 96 req/s (baseline 1400 req/s)
  -> delta TOTAL_TIME / delta COUNT = 722.4s / 5781 ~ 125ms trung bình; p99 320ms (Prometheus histogram)

$ jcmd 1 Thread.print | grep -c 'java.lang.Thread.State: BLOCKED'
11

$ jcmd 1 GC.heap_info
 garbage-first heap   total 1048576K, used 402188K [0x0000000760000000, 0x00000007a0000000)
  region size 1024K, 6 young (6144K), 0 survivors (0K)
 Metaspace       used 118244K, committed 121600K, reserved 1114112K
  class space    used 14321K, committed 15872K, reserved 1048576K`
    }
  ],
  questions: [
    'Phân biệt hiện tượng này với deadlock. Vì sao 11 thread BLOCKED mà CPU chỉ ~41% (0,82 core trên 2 core) và autoscaler không phản ứng?',
    'Chỉ ra khối code gây ra contention và giải thích vì sao nó tệ hơn nhiều sau khi file JSON tăng từ 380 KB lên 2,4 MB.',
    'Đưa ra thiết kế thay thế để đọc bảng giá gần như không khoá, và nêu cách đo lường/alert để phát hiện sớm kiểu suy giảm này.'
  ],
  hints: [
    'So sánh hai sample: lock <0x000000076b4c1a90> có đổi chủ không? Sample 1 holder là exec-7, sample 2 holder là exec-14 (exec-7 giờ lại xếp hàng). Lock vẫn được trao tay và holder luôn RUNNABLE, CPU time tăng — hệ thống có tiến triển, chỉ là tuần tự: đó là contention, không phải deadlock.',
    'Nhìn pidstat: toàn process chỉ 82,93% (~0,83 core) trên 4 CPU của host, chia đều cho 16 worker (~5% mỗi thread). 16 thread cùng bận mà cộng lại chưa tới 1 core — chúng thay phiên nhau chạy từng thread một: dấu hiệu tuần tự hoá.',
    'Trong sample 1, thread giữ lock đang parse JSON 2,4 MB (dòng 121 gọi parsePriceTable); trong sample 2, holder khác đang resize HashMap để index theo SKU (dòng 122 gọi indexBySku). Cả hai đều nằm trong cùng một phương thức synchronized price() bắt đầu từ dòng 121.'
  ],
  answer: `**Tóm tắt:** Đây là **lock contention** trên monitor {{0x000000076b4c1a90}} của {{PricingService}}, không phải deadlock. Mỗi request đi qua {{synchronized}} và **parse lại toàn bộ bảng giá 2,4 MB rồi dựng lại index** — critical section ~10,4ms nên trần lý thuyết chỉ còn ~96 req/s, đúng bằng throughput đo được. 11 thread HTTP {{BLOCKED}} xếp hàng; CPU chỉ ~0,83 core (41% limit 2 core) vì tại mỗi thời điểm chỉ một thread được chạy trong critical section, nên autoscaler không kích hoạt.

### Nguyên nhân gốc

Bug nằm ở chỗ cache **bytes thô** từ S3 nhưng lại parse lại mỗi lần gọi, bên trong một phương thức {{synchronized}}:

~~~java
// PricingService.java — phiên bản lỗi
private volatile byte[] tableBytes;      // S3 tải về mỗi 5 phút, cache dạng RAW

public synchronized Price price(String sku, int qty) {
    PriceTable table = parsePriceTable(tableBytes);  // dòng 121 (thân hàm ở dòng 137): parse 2,4MB MỖI request
    Map<String, Price> index = indexBySku(table);    // dòng 122 (thân hàm ở dòng 143): build lại HashMap
    return index.get(sku).multiply(qty);
}
~~~

Vấn đề không nằm ở việc dùng {{synchronized}} mà ở **kích thước critical section nhân với tần suất**: khoá bị giữ trong suốt quá trình parse + dựng index của **mọi** request, không chỉ lúc reload.

- File 380 KB: parse + index ~0,7ms → trần {{1 / 0,0007}} ≈ 1 400 req/s. Baseline 1 400 req/s thực ra đã **sát trần**, chỉ là chưa ai nhận ra.
- File 2,4 MB (gấp ~6,3 lần): Jackson parse ~9ms + dựng lại HashMap ~1,4ms → critical section ~10,4ms → trần {{1 / 0,0104}} ≈ **96 req/s**. Nhu cầu thực tế vẫn hơn 1 000 req/s, phần dư xếp hàng nên p99 lên 320ms.
- 16 worker Tomcat không giúp gì: mọi request phải đi qua **một** monitor, nên độ song song hiệu dụng là 1. Tăng worker chỉ làm hàng đợi dài thêm.

Monitor của Java không công bằng (không FIFO): thread mới tới có thể "chen ngang" giành lock trước thread đã chờ lâu, nên latency phân tán rộng (trung bình ~125ms nhưng p99 320ms) dù throughput bị chặn cứng ở ~96 req/s.

### Dẫn chứng

- Sample 1 (09:41:02): {{http-nio-8080-exec-7}} RUNNABLE trong Jackson {{parseEscapedName}} ← {{parsePriceTable(PricingService.java:137)}} ← {{price(PricingService.java:121)}}, có dòng {{- locked <0x000000076b4c1a90>}}.
- Sample 2 (09:41:12), 10 giây sau: vẫn lock đó nhưng holder đã là {{http-nio-8080-exec-14}} (sample 1 còn đang BLOCKED), đang ở {{HashMap.resize}} ← {{indexBySku(PricingService.java:143)}} ← {{price(PricingService.java:122)}}; còn {{exec-7}} quay lại xếp hàng BLOCKED. Lock **được trao tay** và holder luôn RUNNABLE — hệ thống có tiến triển. Nếu là deadlock, holder sẽ đứng yên ở cùng frame, CPU time không tăng, và JVM in mục {{Found one Java-level deadlock}}.
- Các worker {{http-nio-8080-exec-*}} BLOCKED đều tại {{PricingService.java:121}} (dòng đầu của phương thức {{synchronized}}) với {{waiting to lock <0x000000076b4c1a90>}}. {{BLOCKED}} nghĩa là chờ vào monitor, không tiêu CPU. CPU time mỗi worker tăng ~0,5 giây trong 10 giây (ví dụ exec-12: 39 874ms → 40 396ms) — mỗi thread chỉ được chạy ~5% thời gian.
- {{pidstat}}: process 82,93% (~0,83 core) trên host 4 CPU, chia gần đều cho 16 worker (~5%/thread). 16 thread bận mà tổng chưa tới 1 core = tuần tự hoá. Với limit 2 vCPU, 0,83 core ≈ **41%** — dưới ngưỡng autoscaler 70%.
- {{jvm.threads.states blocked = 11}} và {{http.server.requests}}: COUNT tăng 5 781 trong 60 giây ≈ **96 req/s**, khớp với trần 1/10,4ms. Latency trung bình = ΔTOTAL_TIME/ΔCOUNT = 722,4s / 5 781 ≈ 125ms ≈ (1 holder + 11 BLOCKED) × 10,4ms — đúng Little's law cho một hàng đợi phục vụ tuần tự.
- Cuối dump không có mục {{Found one Java-level deadlock}} (HotSpot chỉ in mục này khi phát hiện chu trình) — không có chu trình chờ, đúng với contention một chiều.

### Cách sửa

**Ngắn hạn:** parse một lần lúc nạp, chỉ tra cứu trong request path.

~~~java
private volatile Map<String, Price> snapshot = Map.of();   // đã parse sẵn, bất biến

// Nạp/refresh chạy nền, không nằm trên đường request
@Scheduled(fixedDelay = 300_000)
void refresh() {
    byte[] bytes = s3.get(KEY);
    snapshot = indexBySku(parsePriceTable(bytes));          // dựng xong mới đổi tham chiếu
}

public Price price(String sku, int qty) {                   // KHÔNG synchronized
    return snapshot.get(sku).multiply(qty);                 // tra cứu thuần, ~vài microsecond
}
~~~

Điểm cốt lõi: **copy-on-write + volatile reference**. Người đọc không bao giờ chờ người ghi; người ghi dựng dữ liệu mới hoàn chỉnh rồi đổi tham chiếu trong một phép gán nguyên tử. Snapshot cũ vẫn dùng được trong lúc refresh, không cần khoá.

**Dài hạn:**
- Nếu buộc phải lazy-load, dùng {{AtomicBoolean}} để chỉ một thread refresh, các request khác dùng snapshot cũ thay vì xếp hàng.
- Tách {{synchronized}} thành {{ReentrantReadWriteLock}} nếu thật sự cần cập nhật từng phần, hoặc dùng {{ConcurrentHashMap}} + {{computeIfAbsent}} cho cache theo SKU.
- Bộ đếm/metric dùng {{LongAdder}} thay vì {{synchronized}} trên một object đếm chung (một lỗi rất hay gặp khác).
- Thêm jitter cho lịch refresh để nhiều pod không cùng tải S3 một lúc; hoặc phát version qua S3 event.
- Nếu cần nhiều pod, cân nhắc cache phân tán (Redis) hoặc chỉ tải một lần lúc khởi động + version file trên S3.
- Lưu ý Java 21: virtual thread **không** cứu được trường hợp này. Khi bị pin trong {{synchronized}}, virtual thread giữ nguyên carrier; và dù không pin thì mutex vẫn tuần tự hoá — đổi platform thread sang virtual thread chỉ làm tăng số thread xếp hàng.

| Cách | Giảm contention | Khi nào dùng |
|---|---|---|
| Thu nhỏ critical section | Có, mạnh nhất | Luôn luôn, bước đầu tiên |
| Copy-on-write + volatile | Gần như bằng 0 khi đọc | Dữ liệu đọc nhiều, ghi theo lô |
| ReadWriteLock | Đọc song song | Ghi từng phần, cần nhất quán |
| ConcurrentHashMap / LongAdder | Rất tốt | Bộ đếm, cache theo key |
| Khoá theo stripe (hash % N) | Tốt | Dữ liệu phân vùng được theo key |

### Phòng ngừa

- Theo dõi **số thread BLOCKED** ({{jvm_threads_states_threads}} hoặc {{jvm.threads.states}}) và **thời gian chờ monitor** thay vì chỉ CPU. Alert khi blocked > 10% số worker trong 1 phút.
- Đo trực tiếp bằng JFR: bật {{-XX:StartFlightRecording=settings=profile}} và xem event {{jdk.JavaMonitorEnter}} với {{duration > 10ms}}; hoặc async-profiler chế độ {{lock}} để thấy cây stack giữ lock.
- Throughput SLO + latency SLO phải alert độc lập với CPU; sự cố này là ví dụ điển hình của "CPU thấp nhưng hệ thống chết".
- Review code: bất kỳ {{synchronized}} nào bao quanh IO, parse, gọi mạng, hoặc vòng lặp lớn đều phải coi là lỗi thiết kế.

> Senior tip: Trong phỏng vấn, đừng trả lời "thêm thread" hay "dùng ConcurrentHashMap là xong". Hãy nói theo công thức: throughput tối đa của một đoạn tuần tự = 1 / thời gian giữ lock, nên câu hỏi đúng là "critical section dài bao lâu và có được đọc ngoài lock không?". Mẹo thực chiến: lấy thread dump 2–3 lần cách nhau 5–10 giây — nếu lần nào cũng có cùng một lock bị giữ và một hàng BLOCKED chờ nó, nhưng holder RUNNABLE, đổi chủ hoặc đổi frame và CPU time tăng, thì đó là contention (có tiến triển, chỉ tuần tự); deadlock thì holder đứng yên mãi ở cùng frame, CPU không tăng và JVM tự in {{Found one Java-level deadlock}}.`,
  rubric: [
    'Phân biệt contention với deadlock: lock 0x000000076b4c1a90 bị giữ ở cả hai sample nhưng đổi chủ (exec-7 rồi exec-14), holder RUNNABLE và CPU tăng, 11 thread BLOCKED, không có chu trình chờ.',
    'Chỉ ra critical section quá lớn trong synchronized tại PricingService.price dòng 121 bao gồm parse JSON 2,4 MB và dựng lại index HashMap, khiến throughput = 1/thời gian giữ lock.',
    'Giải thích CPU thấp/autoscaler không scale và nêu đúng số liệu: process ~0,83 core (41% limit 2 core) chia đều cho 16 worker ~5% mỗi thread, 96 req/s so với baseline 1 400.',
    'Đề xuất copy-on-write/volatile snapshot hoặc thu nhỏ critical section, kèm monitoring theo blocked threads và JFR JavaMonitorEnter.'
  ],
  tags: ['contention', 'synchronized', 'jstack', 'throughput', 'monitor']
},
{
  id: 'lab-thread-004',
  category: 'thread',
  title: 'Bật virtual thread xong API đối soát còn chậm hơn',
  level: 'lead',
  scenario: `**Bối cảnh:** **PayVN Recon** (Spring Boot 3.4, Java 21) đối soát giao dịch với 6 ngân hàng đối tác. Pod giới hạn 2 vCPU. Tuần trước team bật {{spring.threads.virtual.enabled=true}} để tăng khả năng chịu tải (trước đó 200 platform thread). Endpoint {{POST /recon/settle}} gọi một SDK cũ của đối tác qua HTTP đồng bộ; SDK giữ một client cho mỗi ngân hàng và phương thức {{send}} của client là {{synchronized}} để "an toàn".

**Triệu chứng:** Sau khi bật, throughput **giảm** từ ~900 req/s xuống ~42 req/s, p99 từ 120ms lên **5,2s**, CPU pod chỉ ~35% (2 core). Thread dump kiểu cũ ({{jcmd 1 Thread.print}}) chỉ thấy 31 thread platform, không thấy hàng trăm request đang chờ. Không có deadlock, GC bình thường, không lỗi kết nối.

**Dữ liệu thu thập:** Bật {{-Djdk.tracePinnedThreads=full}} trên pod canary (in ra stdout; tính năng chẩn đoán của JDK 21, trên JDK mới hơn hãy xác minh bằng JFR {{jdk.VirtualThreadPinned}}), bật JFR profile trên pod còn lại, và chạy {{jcmd 1 Thread.dump_to_file -format=text /tmp/td.txt}} (file 268 KB, đếm được 226 virtual thread).`,
  artifacts: [
    {
      name: 'trace-pinned.log',
      lang: 'text',
      content: `2026-10-22T09:52:41.812+07:00  INFO 1 --- [tomcat-handler-117] vn.pay.recon.ReconcileService  : settle batch=RC-20261022-0911 bank=VCB size=48
Thread[#29,ForkJoinPool-1-worker-1,5,CarrierThreads]
    java.base/java.lang.VirtualThread$VThreadContinuation.onPinned(VirtualThread.java:183)
    java.base/jdk.internal.vm.Continuation.onPinned0(Continuation.java:393)
    java.base/java.lang.VirtualThread.parkNanos(VirtualThread.java:621)
    java.base/java.lang.System$2.parkVirtualThread(System.java:2652)
    java.base/jdk.internal.misc.VirtualThreads.park(VirtualThreads.java:67)
    java.base/java.util.concurrent.locks.LockSupport.parkNanos(LockSupport.java:408)
    java.base/sun.nio.ch.Poller.pollIndirect(Poller.java:139)
    java.base/sun.nio.ch.Poller.poll(Poller.java:102)
    java.base/sun.nio.ch.NioSocketImpl.park(NioSocketImpl.java:177)
    java.base/sun.nio.ch.NioSocketImpl.timedRead(NioSocketImpl.java:280)
    java.base/sun.nio.ch.NioSocketImpl.implRead(NioSocketImpl.java:304)
    java.base/sun.nio.ch.NioSocketImpl.read(NioSocketImpl.java:346)
    java.base/sun.nio.ch.NioSocketImpl$1.read(NioSocketImpl.java:796)
    java.base/java.net.Socket$SocketInputStream.read(Socket.java:1099)
    java.base/sun.nio.cs.StreamDecoder.readBytes(StreamDecoder.java:350)
    java.base/sun.nio.cs.StreamDecoder.implRead(StreamDecoder.java:393)
    java.base/sun.nio.cs.StreamDecoder.lockedRead(StreamDecoder.java:217)
    java.base/sun.nio.cs.StreamDecoder.read(StreamDecoder.java:171)
    java.base/java.io.InputStreamReader.read(InputStreamReader.java:188)
    java.base/java.io.BufferedReader.fill(BufferedReader.java:160)
    java.base/java.io.BufferedReader.implReadLine(BufferedReader.java:370)
    java.base/java.io.BufferedReader.readLine(BufferedReader.java:347)
    java.base/java.io.BufferedReader.readLine(BufferedReader.java:436)
    vn.pay.recon.legacy.LegacySettlementClient.readResponse(LegacySettlementClient.java:101)
    vn.pay.recon.legacy.LegacySettlementClient.send(LegacySettlementClient.java:64) <== monitors:1
    vn.pay.recon.ReconcileService.settle(ReconcileService.java:88)
    vn.pay.recon.ReconcileController.settle(ReconcileController.java:41)
    java.base/jdk.internal.reflect.DirectMethodHandleAccessor.invoke(DirectMethodHandleAccessor.java:103)
    java.base/java.lang.reflect.Method.invoke(Method.java:580)
    org.springframework.web.method.support.InvocableHandlerMethod.doInvoke(InvocableHandlerMethod.java:255)
    org.springframework.web.servlet.DispatcherServlet.doDispatch(DispatcherServlet.java:1089)
    org.apache.tomcat.util.net.SocketProcessorBase.run(SocketProcessorBase.java:52)
    java.base/java.lang.VirtualThread.run(VirtualThread.java:309)
2026-10-22T09:52:41.905+07:00  INFO 1 --- [tomcat-handler-118] vn.pay.recon.ReconcileService  : settle batch=RC-20261022-0912 bank=TCB size=51
2026-10-22T09:52:41.998+07:00  INFO 1 --- [tomcat-handler-119] vn.pay.recon.ReconcileService  : settle batch=RC-20261022-0913 bank=ACB size=44
2026-10-22T09:52:42.115+07:00  INFO 1 --- [tomcat-handler-120] vn.pay.recon.ReconcileService  : settle batch=RC-20261022-0914 bank=VCB size=39
2026-10-22T09:52:42.204+07:00  INFO 1 --- [tomcat-handler-121] vn.pay.recon.ReconcileService  : settle batch=RC-20261022-0915 bank=MB size=46
2026-10-22T09:52:42.310+07:00  WARN 1 --- [tomcat-handler-122] vn.pay.recon.ReconcileService  : settle slow bank=VCB elapsed=4982ms
2026-10-22T09:52:42.388+07:00  INFO 1 --- [tomcat-handler-123] vn.pay.recon.ReconcileService  : settle batch=RC-20261022-0916 bank=TCB size=42

# Ghi chú của on-call: các request settle sau đi qua đúng stack trên nhưng không được in lại —
# trên JDK 21, jdk.tracePinnedThreads chỉ in MỖI stack bị pin MỘT lần. Muốn đếm số lần pin phải dùng JFR.`
    },
    {
      name: 'jfr-virtual-thread-pinned.txt',
      lang: 'text',
      content: `$ jfr summary /tmp/recon-2026-10-22.jfr

 Version: 2.1
 Chunks: 1
 Start: 2026-10-22 02:51:42 (UTC)
 Duration: 60 s

 Event Type                              Count  Size (bytes)
=============================================================
 jdk.SocketRead                            702         34398
 jdk.VirtualThreadPinned                   330         16170
 jdk.ThreadPark                            120          5880
 jdk.JavaMonitorEnter                       91          4459
 jdk.ExecutionSample                      2410         31330

$ jfr print --events jdk.VirtualThreadPinned --stack-depth 30 /tmp/recon-2026-10-22.jfr | head -36
jdk.VirtualThreadPinned {
  startTime = 09:52:41.812 (2026-10-22)
  duration = 287.4 ms
  eventThread = "tomcat-handler-117" (javaThreadId = 142, virtual)
  stackTrace = [
    java.lang.VirtualThread.parkOnCarrierThread(boolean, long) line: 677
    java.lang.VirtualThread.parkNanos(long) line: 636
    java.lang.System$2.parkVirtualThread(long) line: 2652
    jdk.internal.misc.VirtualThreads.park(long) line: 67
    java.util.concurrent.locks.LockSupport.parkNanos(long) line: 408
    sun.nio.ch.Poller.pollIndirect(int, long, BooleanSupplier) line: 139
    sun.nio.ch.Poller.poll(int, int, long, BooleanSupplier) line: 102
    sun.nio.ch.NioSocketImpl.park(FileDescriptor, int, long) line: 177
    sun.nio.ch.NioSocketImpl.timedRead(FileDescriptor, byte[], int, int, long) line: 280
    sun.nio.ch.NioSocketImpl.implRead(byte[], int, int) line: 304
    sun.nio.ch.NioSocketImpl.read(byte[], int, int) line: 346
    sun.nio.ch.NioSocketImpl$1.read(byte[], int, int) line: 796
    java.net.Socket$SocketInputStream.read(byte[], int, int) line: 1099
    sun.nio.cs.StreamDecoder.readBytes() line: 350
    sun.nio.cs.StreamDecoder.implRead(char[], int, int) line: 393
    sun.nio.cs.StreamDecoder.lockedRead(char[], int, int) line: 217
    sun.nio.cs.StreamDecoder.read(char[], int, int) line: 171
    java.io.InputStreamReader.read(char[], int, int) line: 188
    java.io.BufferedReader.fill() line: 160
    java.io.BufferedReader.implReadLine(boolean, boolean[]) line: 370
    java.io.BufferedReader.readLine(boolean, boolean[]) line: 347
    java.io.BufferedReader.readLine() line: 436
    vn.pay.recon.legacy.LegacySettlementClient.readResponse(BufferedReader) line: 101
    vn.pay.recon.legacy.LegacySettlementClient.send(String) line: 64
    vn.pay.recon.ReconcileService.settle(SettleRequest) line: 88
    vn.pay.recon.ReconcileController.settle(SettleRequest) line: 41
    ...
  ]
}

$ jfr print --events jdk.VirtualThreadPinned /tmp/recon-2026-10-22.jfr | grep -c 'duration ='
330
$ jfr print --events jdk.VirtualThreadPinned /tmp/recon-2026-10-22.jfr | grep 'duration =' | sort -t= -k2 -n | awk 'NR==165 {print "median:", $3, $4}'
median: 291.2 ms

$ jcmd 1 Thread.dump_to_file -format=text /tmp/td.txt
1:
Created /tmp/td.txt
$ head -3 /tmp/td.txt
1
2026-10-22T02:52:44.120395Z
21.0.4+7-LTS
$ grep -c '" virtual$' /tmp/td.txt
226
$ grep -E '^#[0-9]+ "ForkJoinPool-1-worker' /tmp/td.txt
#29 "ForkJoinPool-1-worker-1"
#30 "ForkJoinPool-1-worker-2"
$ sed -n '/^#143 /,/^$/p' /tmp/td.txt | head -8
#143 "tomcat-handler-118" virtual
      java.base/java.lang.VirtualThread.parkOnCarrierThread(VirtualThread.java:677)
      java.base/java.lang.VirtualThread.parkNanos(VirtualThread.java:636)
      java.base/java.lang.System$2.parkVirtualThread(System.java:2652)
      java.base/jdk.internal.misc.VirtualThreads.park(VirtualThreads.java:67)
      java.base/java.util.concurrent.locks.LockSupport.parkNanos(LockSupport.java:408)
      java.base/sun.nio.ch.Poller.pollIndirect(Poller.java:139)
      java.base/sun.nio.ch.Poller.poll(Poller.java:102)`
    },
    {
      name: 'carriers-thread-print.txt',
      lang: 'text',
      content: `$ jcmd 1 Thread.print | sed -n '1,60p'
1:
2026-10-22 09:52:44
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"ForkJoinPool-1-worker-1" #29 [27921] daemon prio=5 os_prio=0 cpu=42118.20ms elapsed=3601.55s tid=0x00007f4a102a1800 nid=27921 waiting on condition  [0x00007f4a0e5f5000]
   Carrying virtual thread #142
        at jdk.internal.vm.Continuation.run(java.base@21.0.4/Continuation.java:248)
        at java.lang.VirtualThread.runContinuation(java.base@21.0.4/VirtualThread.java:223)
        at java.lang.VirtualThread$$Lambda/0x00007f49c8264fc8.run(java.base@21.0.4/Unknown Source)
        at java.util.concurrent.ForkJoinTask$RunnableExecuteAction.exec(java.base@21.0.4/ForkJoinTask.java:1423)
        at java.util.concurrent.ForkJoinTask.doExec(java.base@21.0.4/ForkJoinTask.java:387)
        at java.util.concurrent.ForkJoinPool$WorkQueue.topLevelExec(java.base@21.0.4/ForkJoinPool.java:1312)
        at java.util.concurrent.ForkJoinPool.scan(java.base@21.0.4/ForkJoinPool.java:1843)
        at java.util.concurrent.ForkJoinPool.runWorker(java.base@21.0.4/ForkJoinPool.java:1808)
        at java.util.concurrent.ForkJoinWorkerThread.run(java.base@21.0.4/ForkJoinWorkerThread.java:188)

"ForkJoinPool-1-worker-2" #30 [27923] daemon prio=5 os_prio=0 cpu=41880.11ms elapsed=3601.55s tid=0x00007f4a102a3000 nid=27923 waiting on condition  [0x00007f4a0e6f6000]
   Carrying virtual thread #143
        at jdk.internal.vm.Continuation.run(java.base@21.0.4/Continuation.java:248)
        at java.lang.VirtualThread.runContinuation(java.base@21.0.4/VirtualThread.java:223)
        at java.lang.VirtualThread$$Lambda/0x00007f49c8264fc8.run(java.base@21.0.4/Unknown Source)
        at java.util.concurrent.ForkJoinTask$RunnableExecuteAction.exec(java.base@21.0.4/ForkJoinTask.java:1423)
        at java.util.concurrent.ForkJoinTask.doExec(java.base@21.0.4/ForkJoinTask.java:387)
        at java.util.concurrent.ForkJoinPool$WorkQueue.topLevelExec(java.base@21.0.4/ForkJoinPool.java:1312)
        at java.util.concurrent.ForkJoinPool.scan(java.base@21.0.4/ForkJoinPool.java:1843)
        at java.util.concurrent.ForkJoinPool.runWorker(java.base@21.0.4/ForkJoinPool.java:1808)
        at java.util.concurrent.ForkJoinWorkerThread.run(java.base@21.0.4/ForkJoinWorkerThread.java:188)

"HikariPool-1 housekeeper" #52 [27937] daemon prio=5 os_prio=0 cpu=18.44ms elapsed=3600.02s tid=0x00007f4a102aa800 nid=27937 waiting on condition  [0x00007f4a0e2f2000]
   java.lang.Thread.State: TIMED_WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x000000076b9c1f20> (a java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject)
        at java.util.concurrent.locks.LockSupport.parkNanos(java.base@21.0.4/LockSupport.java:269)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject.awaitNanos(java.base@21.0.4/AbstractQueuedSynchronizer.java:1758)
        at java.util.concurrent.ScheduledThreadPoolExecutor$DelayedWorkQueue.take(java.base@21.0.4/ScheduledThreadPoolExecutor.java:1182)
        at java.util.concurrent.ScheduledThreadPoolExecutor$DelayedWorkQueue.take(java.base@21.0.4/ScheduledThreadPoolExecutor.java:899)
        at java.util.concurrent.ThreadPoolExecutor.getTask(java.base@21.0.4/ThreadPoolExecutor.java:1070)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(java.base@21.0.4/ThreadPoolExecutor.java:1130)
        at java.util.concurrent.ThreadPoolExecutor$Worker.run(java.base@21.0.4/ThreadPoolExecutor.java:642)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

"Reference Handler" #9 [27649] daemon prio=10 os_prio=0 cpu=4.12ms elapsed=3601.60s tid=0x00007f4a101c2000 nid=27649 waiting on condition  [0x00007f4a0e0ef000]
   java.lang.Thread.State: RUNNABLE
        at java.lang.ref.Reference.waitForReferencePendingList(java.base@21.0.4/Native Method)
        at java.lang.ref.Reference.processPendingReferences(java.base@21.0.4/Reference.java:246)
        at java.lang.ref.Reference$ReferenceHandler.run(java.base@21.0.4/Reference.java:208)

"G1 Service" os_prio=0 cpu=311.20ms elapsed=3601.58s tid=0x00007f4a101a9000 nid=27617 runnable`
    }
  ],
  questions: [
    'Vì sao bật virtual thread lại làm throughput GIẢM? Giải thích bằng số carrier thread trong artifact và cơ chế pinning.',
    'Chỉ ra chính xác dòng code gây pin và giải thích vì sao synchronized quanh IO lại khác ReentrantLock quanh IO với virtual thread.',
    'Nêu kế hoạch sửa (ngắn hạn, dài hạn), cách xác minh sau khi sửa, và những điểm cần cảnh báo khi cả team chuyển sang virtual thread trên Java 21.'
  ],
  hints: [
    'Đếm số thread {{ForkJoinPool-1-worker-*}} trong dump: đó là carrier của virtual thread scheduler, mặc định bằng số CPU khả dụng. Pod 2 vCPU nên chỉ có 2 carrier.',
    'Dấu {{<== monitors:1}} nghĩa là virtual thread bị ghim vào carrier vì đang giữ monitor Java (synchronized) lúc chặn IO. Carrier bị chiếm thì các virtual thread khác không thể chạy.',
    'JFR cho thấy 330 event {{jdk.VirtualThreadPinned}} trong 60 giây, trung vị 291ms, frame ứng dụng đầu tiên là {{LegacySettlementClient.readResponse}} — tức mỗi request settle ghim carrier gần 0,3 giây. 330 × 0,291s ≈ 96 carrier-giây trên tổng 2 × 60 = 120 carrier-giây: carrier bị ghim ~80% thời gian, mọi endpoint khác chỉ còn ~20%.'
  ],
  answer: `**Tóm tắt:** SDK cũ bọc lời gọi HTTP đồng bộ trong {{synchronized}}. Trên Java 21, virtual thread **chặn IO khi đang giữ monitor** sẽ bị **pin** vào carrier và không thể unmount. Pod có 2 vCPU nên chỉ có 2 carrier ({{ForkJoinPool-1-worker-1/2}}); mỗi request settle ghim một carrier ~291ms, nên nhánh gọi SDK bị ép về tối đa 2 request song song thật sự **và chiếm luôn carrier của mọi endpoint khác**. Virtual thread chỉ giúp khi có hàng nghìn thread **không** chiếm carrier lúc chờ — ở đây chúng biến thành hàng đợi trên 2 carrier.

### Cơ chế pinning — vì sao chậm hơn cả platform thread

Virtual thread chạy trên một **carrier** (platform thread của {{ForkJoinPool}} scheduler). Khi virtual thread gọi một thao tác chặn "biết là virtual-thread-friendly" (socket, {{LockSupport.park}}, các lock/queue của {{java.util.concurrent}}, {{Thread.sleep}}), JVM **unmount** nó khỏi carrier, carrier đi chạy virtual thread khác. Nhưng khi virtual thread đang giữ **monitor** (từ khoá {{synchronized}}) mà chặn, JVM không thể nhả monitor khỏi stack của carrier, nên nó **giữ nguyên carrier** — gọi là pinned. Trong thời gian pinned, carrier bị chiếm dù không tiêu CPU (đang chờ socket). Trên JDK 21, virtual thread **chờ vào** một monitor đang bị giữ ({{synchronized}} bị BLOCKED) cũng ghim carrier. (File IO trên JDK 21 cũng ghim, nhưng scheduler tạm bù thêm carrier; socket IO bị pin thì **không** được bù.)

Hệ quả với pod 2 vCPU:

~~~text
Số carrier mặc định = Runtime.availableProcessors() = 2
Mỗi request giữ carrier khi đọc response ≈ 291 ms
Trần lý thuyết ≈ 2 / 0,291 ≈ 6,9 request/giây cho nhánh bị pin
~~~

Với 200 platform thread trước đây, request settle chờ IO chỉ chiếm **thread của chính nó**; các endpoint khác vẫn còn gần 200 thread để chạy. Với virtual thread, 2 carrier là **tài nguyên chung của mọi request**: JFR ghi 330 lần pin × ~0,291s ≈ 96 carrier-giây trong 120 carrier-giây khả dụng (2 carrier × 60s), tức ~80% thời gian carrier bị ghim vào việc chờ socket. Mọi endpoint khác (kể cả endpoint không gọi SDK) chỉ còn ~20% thời gian carrier, nên throughput toàn service sụt xuống ~42 req/s và p99 lên 5,2s. CPU thấp vì các carrier đang chờ mạng, không tính toán.

Điểm quan trọng: {{Thread.print}} truyền thống **không liệt kê virtual thread**, nên nếu chỉ nhìn jstack sẽ tưởng hệ thống rảnh. Phải dùng {{jcmd <pid> Thread.dump_to_file}} (thấy 226 virtual thread) hoặc JFR.

### Dẫn chứng

- Trace pinning: carrier {{ForkJoinPool-1-worker-1}} bị ghim khi virtual thread {{tomcat-handler-117}} park trong {{NioSocketImpl.timedRead}}; dấu {{<== monitors:1}} nằm ở frame {{LegacySettlementClient.send(LegacySettlementClient.java:64)}} (phương thức {{synchronized}}), ngay dưới {{readResponse(LegacySettlementClient.java:101)}}, gọi từ {{ReconcileService.settle(ReconcileService.java:88)}}. JDK 21 chỉ in mỗi stack một lần, nên các request settle sau không hiện lại — đừng kết luận "chỉ pin một lần".
- JFR: 330 event {{jdk.VirtualThreadPinned}} trong 60 giây (event này mặc định có ngưỡng 20ms), **median 291,2ms**; frame ứng dụng đầu tiên đúng là {{readResponse(LegacySettlementClient.java:101)}}, top frame là {{VirtualThread.parkOnCarrierThread}} — tức virtual thread muốn park nhưng không unmount được.
- Dump carrier ({{Thread.print}}): chỉ có {{ForkJoinPool-1-worker-1}} và {{ForkJoinPool-1-worker-2}}, mỗi carrier có dòng {{Carrying virtual thread #142}} / {{#143}} — đúng hai virtual thread đang bị ghim. {{Thread.print}} chỉ in frame của carrier ({{Continuation.run}} ← {{ForkJoinPool.runWorker}}), không in stack của virtual thread; phải đối chiếu với trace/JFR/{{Thread.dump_to_file}} (#143 cũng đang {{parkOnCarrierThread}}). Không có carrier thứ 3 để nhận việc.
- {{Thread.dump_to_file}} đếm 226 virtual thread nhưng chỉ 2 carrier: tỉ lệ 113 virtual thread/carrier, hàng đợi khổng lồ.
- {{jdk.JavaMonitorEnter}} chỉ 91 event (các request cùng ngân hàng chờ monitor của cùng một client) — contention monitor không phải vấn đề chính; vấn đề là **mỗi request settle tự ghim carrier của mình** trong lúc chờ mạng, khác hoàn toàn lab 3.

### Cách sửa

**Ngắn hạn:** rollback {{spring.threads.virtual.enabled=false}} trên production (quay lại 200 platform thread, throughput 900 req/s), hoặc tăng carrier tạm thời bằng {{-Djdk.virtualThreadScheduler.parallelism=8}} — chỉ là giảm đau, không sửa gốc, và vẫn lãng phí vì carrier bị chặn.

**Sửa gốc:** thay {{synchronized}} bằng {{ReentrantLock}} (hoặc bỏ khoá nếu không cần), và tốt hơn nữa là không giữ bất kỳ khoá nào quanh IO:

~~~java
// Trước: synchronized giữ monitor trong lúc đọc socket -> pin carrier
public synchronized String send(String payload) {
    return http.post(endpoint, payload);          // 291ms chờ mạng
}

// Sau: ReentrantLock không ghim; hoặc lý tưởng nhất là không khoá quanh IO
private final ReentrantLock lock = new ReentrantLock();
public String send(String payload) {
    Request req;
    lock.lock();                                   // chỉ bảo vệ trạng thái cần thiết
    try {
        req = buildRequest(payload);               // nhanh, không IO
    } finally {
        lock.unlock();                             // thả lock TRƯỚC khi gọi mạng
    }
    return http.post(req);                         // IO nằm ngoài vùng khoá
}
~~~

Lưu ý: chỉ đổi {{synchronized}} → {{ReentrantLock}} là đủ để virtual thread unmount khi chờ IO, nhưng nếu vẫn giữ lock trong suốt 291ms thì các request khác **chờ lock** (không pin, nhưng vẫn tuần tự). Vì vậy phải **rời IO ra khỏi vùng khoá**; khoá chỉ nên bảo vệ cấu trúc dữ liệu trong bộ nhớ.

**Dài hạn:**
- Thay SDK cũ bằng client HTTP hỗ trợ async ({{java.net.http.HttpClient}} với {{sendAsync}}, hoặc WebClient) — không cần thread nào chờ mạng.
- Nếu chưa thể bỏ SDK, giới hạn song song bằng {{Semaphore}} và dùng platform thread pool riêng cho client đó (bulkhead), đừng để nó kéo sập toàn bộ scheduler.
- Đừng dựa vào việc chờ bản JDK sửa: trên JDK 21 {{synchronized}} của ứng dụng và native call/JNI đều ghim virtual thread. Hãy xác minh bằng JFR {{jdk.VirtualThreadPinned}} trên đúng phiên bản runtime đang chạy thay vì đoán theo số hiệu JDK, và vẫn phải sửa thiết kế khoá vì lý do tuần tự hoá (kể cả khi đã hết pin).
- Kiểm tra toàn bộ dependency: JDBC driver, thư viện crypto, file IO native có thể pin; JFR {{jdk.VirtualThreadPinned}} là cách phát hiện.

### Cách xác minh sau khi sửa

1. Chạy JFR 60 giây dưới tải thật, yêu cầu {{jdk.VirtualThreadPinned}} gần 0 (hoặc < 20ms nếu có threshold).
2. Dump carrier: lấy vài sample {{Thread.print}} — carrier lúc rảnh phải ở {{WAITING (parking)}} trong {{ForkJoinPool.awaitWork}}, không còn cảnh cùng một {{Carrying virtual thread #N}} kéo dài qua nhiều sample.
3. So sánh throughput và p99 với baseline platform thread; kỳ vọng ít nhất bằng, thường cao hơn nhiều khi có nhiều request IO.
4. Nếu cần soi rò rỉ virtual thread, bật thêm {{jdk.VirtualThreadStart/End}} (mặc định tắt trong cả default.jfc lẫn profile.jfc) và kiểm tra hai số này cân bằng; hoặc đếm virtual thread qua {{Thread.dump_to_file}} theo thời gian.

### Phòng ngừa

- Coi {{synchronized}} quanh IO là **code smell** trong codebase dùng virtual thread; thêm rule review hoặc ArchUnit-style check.
- Bật cảnh báo JFR {{jdk.VirtualThreadPinned}} trên canary trước khi bật toàn bộ; đặt ngưỡng 20ms và alert nếu tỉ lệ event > 1% request.
- Ghi rõ trong runbook: khi bật virtual thread, {{Thread.print}} không đủ — dùng {{Thread.dump_to_file}} và JFR.
- Đừng bật {{spring.threads.virtual.enabled}} như một "nút tăng tốc"; nó chỉ có lợi khi code không chặn carrier và khi tải chủ yếu là IO.

> Senior tip: Câu hỏi hay gặp là "virtual thread có thay được reactive không?". Câu trả lời thực dụng: chỉ khi toàn bộ đường đi không pin và không có giới hạn tài nguyên thật (connection pool, rate limit của đối tác). Ở đây kể cả khi hết pin, 226 virtual thread cùng gọi một đối tác sẽ tạo connection storm — vẫn cần semaphore/bulkhead. Một mẹo đọc số: nếu {{số virtual thread / số carrier}} lớn mà CPU thấp và latency cao, gần như chắc chắn là pinning hoặc chờ tài nguyên, không phải thiếu CPU.`,
  rubric: [
    'Giải thích đúng cơ chế pinning: virtual thread giữ monitor (synchronized) khi chặn IO thì không unmount, carrier bị chiếm; nêu 2 carrier do pod 2 vCPU.',
    'Trích đúng bằng chứng: <== monitors:1 tại LegacySettlementClient.send, 330 event jdk.VirtualThreadPinned median 291ms với frame ứng dụng readResponse/send, chỉ 2 carrier ForkJoinPool-1-worker-1/2 đang "Carrying virtual thread".',
    'Chỉ ra vì sao chậm hơn platform thread (2 carrier là tài nguyên chung, bị ghim ~80% thời gian nên mọi endpoint khác cũng bị nghẽn, trong khi trước đây request chờ IO chỉ chiếm thread riêng của nó) và vì sao Thread.print không thấy stack của virtual thread.',
    'Đề xuất thay synchronized bằng ReentrantLock và/hoặc đưa IO ra khỏi vùng khoá, kèm cách xác minh bằng JFR và cảnh báo khi dùng virtual thread trên Java 21.'
  ],
  tags: ['virtual-thread', 'pinning', 'jdk21', 'jfr', 'synchronized']
},
{
  id: 'lab-thread-005',
  category: 'thread',
  title: 'CPU 200% nhưng API chỉ chậm dần — tìm thread nóng bằng top -H và nid',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN Transfer** (Java 21, Spring Boot 3.4) vừa phát hành tính năng cho phép merchant tự cấu hình **mẫu mã tham chiếu** ({{reference pattern}}) cho lệnh chuyển tiền. Pattern được lưu trong DB dưới dạng chuỗi regex và biên dịch bằng {{Pattern.compile}} mỗi lần validate. Pod giới hạn 2 vCPU.

**Triệu chứng:** Từ **11:20 ngày 22/10/2026**, CPU pod leo dần lên **~199%** (đúng 2 core) và giữ nguyên; latency API tăng từ 80ms lên hơn 8 giây, request xếp hàng. {{/actuator/health}} vẫn trả {{UP}}, liveness probe không restart. Không có exception, không deadlock, heap ổn định (dùng 38% và không tăng). Một merchant mới (MC-8841) cấu hình pattern rất "sáng tạo" và bắt đầu gửi lô đối soát lớn.

**Dữ liệu thu thập:** {{top}} và {{top -H -b -n 1 -p 1}} trên container; on-call theo thói quen cũ đổi TID nóng sang hex để grep trong thread dump (không ra kết quả) rồi grep lại bằng số thập phân; kèm profile CPU 10 giây bằng async-profiler. Lô đối soát được xử lý bởi pool {{transfer-verify}} ({{BatchVerifyJob}}).`,
  artifacts: [
    {
      name: 'top-hot-threads.txt',
      lang: 'text',
      content: `$ top -b -n 1 -p 1
top - 11:26:04 up 12 days,  3:41,  0 users,  load average: 2.01, 1.88, 1.42
Tasks:   1 total,   0 running,   1 sleeping,   0 stopped,   0 zombie
%Cpu(s): 49.9 us,  0.2 sy,  0.0 ni, 49.7 id,  0.0 wa,  0.0 hi,  0.0 si,  0.0 st
MiB Mem :   4096.0 total,    512.3 free,   1980.2 used,   1603.5 buff/cache
MiB Swap:      0.0 total,      0.0 free,      0.0 used.   1801.4 avail Mem

  PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND
    1 app       20   0 6123456 812344  22112 S 198.6  19.8  41:37.20 java

$ top -H -b -n 1 -p 1
top - 11:26:04 up 12 days,  3:41,  0 users,  load average: 2.01, 1.88, 1.42
Threads:  37 total,   2 running,  35 sleeping,   0 stopped,   0 zombie
%Cpu(s): 49.9 us,  0.2 sy,  0.0 ni, 49.7 id,  0.0 wa,  0.0 hi,  0.0 si,  0.0 st
MiB Mem :   4096.0 total,    512.3 free,   1980.2 used,   1603.5 buff/cache
MiB Swap:      0.0 total,      0.0 free,      0.0 used.   1801.4 avail Mem

  PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND
14872 app       20   0 6123456 812344  22112 R  99.7  19.8   5:52.88 transfer-verify
14888 app       20   0 6123456 812344  22112 R  98.9  19.8   5:29.14 transfer-verify
14902 app       20   0 6123456 812344  22112 S   0.3  19.8   0:00.81 transfer-verify
   37 app       20   0 6123456 812344  22112 S   0.2  19.8   2:10.44 C2 CompilerThre
    1 app       20   0 6123456 812344  22112 S   0.0  19.8   0:00.02 java

$ printf '0x%x\n' 14872 14888
0x3a18
0x3a28

$ jcmd 1 Thread.print | grep -c 'nid=0x3a18\|nid=0x3a28'
0

$ jcmd 1 Thread.print | grep -n 'nid=14872 \|nid=14888 '
214:"transfer-verify-3" #88 [14872] prio=5 os_prio=0 cpu=354880.31ms elapsed=18422.09s tid=0x00007f8c2c1a9800 nid=14872 runnable  [0x00007f8c1a7f9000]
318:"transfer-verify-7" #92 [14888] prio=5 os_prio=0 cpu=331120.44ms elapsed=18410.52s tid=0x00007f8c2c1b2800 nid=14888 runnable  [0x00007f8c1a9fa000]

$ jcmd 1 GC.heap_info
1:
 garbage-first heap   total 1048576K, used 402188K [0x0000000760000000, 0x00000007a0000000)
  region size 1024K, 6 young (6144K), 0 survivors (0K)
 Metaspace       used 118244K, committed 121600K, reserved 1114112K
  class space    used 14321K, committed 15872K, reserved 1048576K`
    },
    {
      name: 'jstack-hot-threads.txt',
      lang: 'text',
      content: `2026-10-22 11:26:09
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"transfer-verify-3" #88 [14872] prio=5 os_prio=0 cpu=357860.12ms elapsed=18425.10s tid=0x00007f8c2c1a9800 nid=14872 runnable  [0x00007f8c1a7f9000]
   java.lang.Thread.State: RUNNABLE
        at java.util.regex.Pattern$GroupTail.match(java.base@21.0.4/Pattern.java:4863)
        at java.util.regex.Pattern$CharPropertyGreedy.match(java.base@21.0.4/Pattern.java:4426)
        at java.util.regex.Pattern$GroupHead.match(java.base@21.0.4/Pattern.java:4804)
        at java.util.regex.Pattern$Loop.match(java.base@21.0.4/Pattern.java:4941)
        at java.util.regex.Pattern$GroupTail.match(java.base@21.0.4/Pattern.java:4863)
        at java.util.regex.Pattern$CharPropertyGreedy.match(java.base@21.0.4/Pattern.java:4426)
        at java.util.regex.Pattern$GroupHead.match(java.base@21.0.4/Pattern.java:4804)
        at java.util.regex.Pattern$Loop.match(java.base@21.0.4/Pattern.java:4941)
        at java.util.regex.Pattern$GroupTail.match(java.base@21.0.4/Pattern.java:4863)
        at java.util.regex.Pattern$CharPropertyGreedy.match(java.base@21.0.4/Pattern.java:4426)
        at java.util.regex.Pattern$GroupHead.match(java.base@21.0.4/Pattern.java:4804)
        at java.util.regex.Pattern$Loop.match(java.base@21.0.4/Pattern.java:4941)
        at java.util.regex.Pattern$GroupTail.match(java.base@21.0.4/Pattern.java:4863)
        at java.util.regex.Pattern$CharPropertyGreedy.match(java.base@21.0.4/Pattern.java:4426)
        at java.util.regex.Pattern$GroupHead.match(java.base@21.0.4/Pattern.java:4804)
        at java.util.regex.Pattern$Loop.match(java.base@21.0.4/Pattern.java:4941)
        at java.util.regex.Pattern$GroupTail.match(java.base@21.0.4/Pattern.java:4863)
        at java.util.regex.Pattern$CharPropertyGreedy.match(java.base@21.0.4/Pattern.java:4426)
        at java.util.regex.Pattern$GroupHead.match(java.base@21.0.4/Pattern.java:4804)
        at java.util.regex.Pattern$Loop.match(java.base@21.0.4/Pattern.java:4941)
        at java.util.regex.Pattern$GroupTail.match(java.base@21.0.4/Pattern.java:4863)
        at java.util.regex.Pattern$CharPropertyGreedy.match(java.base@21.0.4/Pattern.java:4426)
        at java.util.regex.Pattern$GroupHead.match(java.base@21.0.4/Pattern.java:4804)
        at java.util.regex.Pattern$Loop.match(java.base@21.0.4/Pattern.java:4941)
        at java.util.regex.Pattern$Prolog.match(java.base@21.0.4/Pattern.java:4888)
        at java.util.regex.Pattern$GroupHead.match(java.base@21.0.4/Pattern.java:4804)
        at java.util.regex.Pattern$Branch.match(java.base@21.0.4/Pattern.java:4749)
        at java.util.regex.Pattern$Begin.match(java.base@21.0.4/Pattern.java:3683)
        at java.util.regex.Matcher.match(java.base@21.0.4/Matcher.java:1797)
        at java.util.regex.Matcher.matches(java.base@21.0.4/Matcher.java:752)
        at vn.pay.transfer.TransferValidator.isValidReference(TransferValidator.java:57)
        at vn.pay.transfer.TransferValidator.validate(TransferValidator.java:38)
        at vn.pay.transfer.BatchVerifyJob.verifyItem(BatchVerifyJob.java:73)
        at vn.pay.transfer.BatchVerifyJob.lambda$submit$0(BatchVerifyJob.java:51)
        at java.util.concurrent.FutureTask.run(java.base@21.0.4/FutureTask.java:317)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(java.base@21.0.4/ThreadPoolExecutor.java:1144)
        at java.util.concurrent.ThreadPoolExecutor$Worker.run(java.base@21.0.4/ThreadPoolExecutor.java:642)
        at java.lang.Thread.runWith(java.base@21.0.4/Thread.java:1596)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

"transfer-verify-7" #92 [14888] prio=5 os_prio=0 cpu=334090.57ms elapsed=18413.53s tid=0x00007f8c2c1b2800 nid=14888 runnable  [0x00007f8c1a9fa000]
   java.lang.Thread.State: RUNNABLE
        at java.util.regex.Pattern$CharPropertyGreedy.match(java.base@21.0.4/Pattern.java:4426)
        at java.util.regex.Pattern$GroupHead.match(java.base@21.0.4/Pattern.java:4804)
        at java.util.regex.Pattern$Loop.match(java.base@21.0.4/Pattern.java:4941)
        at java.util.regex.Pattern$GroupTail.match(java.base@21.0.4/Pattern.java:4863)
        at java.util.regex.Pattern$CharPropertyGreedy.match(java.base@21.0.4/Pattern.java:4426)
        at java.util.regex.Pattern$GroupHead.match(java.base@21.0.4/Pattern.java:4804)
        at java.util.regex.Pattern$Loop.match(java.base@21.0.4/Pattern.java:4941)
        at java.util.regex.Pattern$GroupTail.match(java.base@21.0.4/Pattern.java:4863)
        at java.util.regex.Pattern$CharPropertyGreedy.match(java.base@21.0.4/Pattern.java:4426)
        at java.util.regex.Pattern$GroupHead.match(java.base@21.0.4/Pattern.java:4804)
        at java.util.regex.Pattern$Loop.match(java.base@21.0.4/Pattern.java:4941)
        at java.util.regex.Pattern$GroupTail.match(java.base@21.0.4/Pattern.java:4863)
        at java.util.regex.Pattern$CharPropertyGreedy.match(java.base@21.0.4/Pattern.java:4426)
        at java.util.regex.Pattern$GroupHead.match(java.base@21.0.4/Pattern.java:4804)
        at java.util.regex.Pattern$Loop.match(java.base@21.0.4/Pattern.java:4941)
        at java.util.regex.Pattern$Prolog.match(java.base@21.0.4/Pattern.java:4888)
        at java.util.regex.Pattern$GroupHead.match(java.base@21.0.4/Pattern.java:4804)
        at java.util.regex.Pattern$Branch.match(java.base@21.0.4/Pattern.java:4749)
        at java.util.regex.Pattern$Begin.match(java.base@21.0.4/Pattern.java:3683)
        at java.util.regex.Matcher.match(java.base@21.0.4/Matcher.java:1797)
        at java.util.regex.Matcher.matches(java.base@21.0.4/Matcher.java:752)
        at vn.pay.transfer.TransferValidator.isValidReference(TransferValidator.java:57)
        at vn.pay.transfer.TransferValidator.validate(TransferValidator.java:38)
        at vn.pay.transfer.BatchVerifyJob.verifyItem(BatchVerifyJob.java:73)
        at vn.pay.transfer.BatchVerifyJob.lambda$submit$0(BatchVerifyJob.java:51)
        at java.util.concurrent.FutureTask.run(java.base@21.0.4/FutureTask.java:317)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(java.base@21.0.4/ThreadPoolExecutor.java:1144)
        at java.util.concurrent.ThreadPoolExecutor$Worker.run(java.base@21.0.4/ThreadPoolExecutor.java:642)
        at java.lang.Thread.runWith(java.base@21.0.4/Thread.java:1596)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

"transfer-verify-9" #94 [14902] prio=5 os_prio=0 cpu=812.11ms elapsed=18405.19s tid=0x00007f8c2c1c1000 nid=14902 waiting on condition  [0x00007f8c1acfb000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x000000076b6c0f20> (a java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject)
        at java.util.concurrent.locks.LockSupport.park(java.base@21.0.4/LockSupport.java:371)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject.await(java.base@21.0.4/AbstractQueuedSynchronizer.java:1707)
        at java.util.concurrent.LinkedBlockingQueue.take(java.base@21.0.4/LinkedBlockingQueue.java:435)
        at java.util.concurrent.ThreadPoolExecutor.getTask(java.base@21.0.4/ThreadPoolExecutor.java:1070)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(java.base@21.0.4/ThreadPoolExecutor.java:1130)
        at java.util.concurrent.ThreadPoolExecutor$Worker.run(java.base@21.0.4/ThreadPoolExecutor.java:642)
        at java.lang.Thread.runWith(java.base@21.0.4/Thread.java:1596)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

"http-nio-8080-exec-11" #71 [14305] prio=5 os_prio=0 cpu=2210.55ms elapsed=18423.74s tid=0x00007f8c2c15c000 nid=14305 runnable  [0x00007f8c1a4f6000]
   java.lang.Thread.State: RUNNABLE
        at java.util.HashMap.getNode(java.base@21.0.4/HashMap.java:570)
        at java.util.HashMap.get(java.base@21.0.4/HashMap.java:558)
        at org.springframework.core.convert.support.GenericConversionService.getConverter(GenericConversionService.java:203)
        at org.springframework.web.method.support.InvocableHandlerMethod.getMethodArgumentValues(InvocableHandlerMethod.java:224)
        at org.springframework.web.method.support.InvocableHandlerMethod.invokeForRequest(InvocableHandlerMethod.java:178)
        at org.springframework.web.servlet.DispatcherServlet.doDispatch(DispatcherServlet.java:1089)

"HikariPool-1 housekeeper" #52 [13729] daemon prio=5 os_prio=0 cpu=44.10ms elapsed=18433.56s tid=0x00007f8c2c1d0000 nid=13729 waiting on condition  [0x00007f8c1a1f2000]
   java.lang.Thread.State: TIMED_WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x000000076b6c0a48> (a java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject)
        at java.util.concurrent.locks.LockSupport.parkNanos(java.base@21.0.4/LockSupport.java:269)
        at java.util.concurrent.ScheduledThreadPoolExecutor$DelayedWorkQueue.take(java.base@21.0.4/ScheduledThreadPoolExecutor.java:1182)

"G1 Service" os_prio=0 cpu=512.09ms elapsed=18438.41s tid=0x00007f8c2c1a9000 nid=13441 runnable`
    },
    {
      name: 'async-profiler-cpu.txt',
      lang: 'text',
      content: `$ asprof -d 10 -i 5ms -e cpu -o summary,traces=1,flat=4 1
Profiling for 10 seconds
Done
--- Execution profile ---
Total samples       : 4002

Frame buffer usage  : 0.0213%

--- 19560000000 ns (97.75%), 3912 samples
  [ 0] java.util.regex.Pattern$Loop.match
  [ 1] java.util.regex.Pattern$GroupTail.match
  [ 2] java.util.regex.Pattern$CharPropertyGreedy.match
  [ 3] java.util.regex.Pattern$GroupHead.match
  [ 4] java.util.regex.Pattern$Loop.match
  [ 5] java.util.regex.Pattern$GroupTail.match
  [ 6] java.util.regex.Pattern$CharPropertyGreedy.match
  [ 7] java.util.regex.Pattern$GroupHead.match
  [ 8] java.util.regex.Pattern$Prolog.match
  [ 9] java.util.regex.Pattern$GroupHead.match
  [10] java.util.regex.Pattern$Branch.match
  [11] java.util.regex.Pattern$Begin.match
  [12] java.util.regex.Matcher.match
  [13] java.util.regex.Matcher.matches
  [14] vn.pay.transfer.TransferValidator.isValidReference
  [15] vn.pay.transfer.TransferValidator.validate
  [16] vn.pay.transfer.BatchVerifyJob.verifyItem
  [17] vn.pay.transfer.BatchVerifyJob.lambda$submit$0
  [18] java.util.concurrent.FutureTask.run
  [19] java.util.concurrent.ThreadPoolExecutor.runWorker
  [20] java.util.concurrent.ThreadPoolExecutor$Worker.run
  [21] java.lang.Thread.runWith
  [22] java.lang.Thread.run

          ns  percent  samples  top
  ----------  -------  -------  ---
 19620000000   98.05%     3924  java.util.regex.Pattern$Loop.match
   245000000    1.22%       49  java.util.regex.Pattern$GroupTail.match
   130000000    0.65%       26  java.util.regex.Pattern$CharPropertyGreedy.match
    15000000    0.07%        3  jdk.internal.misc.Unsafe.park`
    }
  ],
  questions: [
    'Bằng cách nào bạn xác định đúng thread đang đốt CPU? Trình bày quy trình top -H và khớp TID với nid trong thread dump bằng các con số cụ thể. Vì sao lệnh grep theo hex trong artifact trả về 0 dòng?',
    'Vì sao CPU 200% mà /actuator/health vẫn UP và liveness probe không restart? Điều này nói gì về việc chỉ dựa vào health check?',
    'Nguyên nhân gốc của vòng lặp CPU và cách sửa cả ngắn hạn lẫn dài hạn, kể cả khi pattern do người dùng cấu hình (untrusted input).'
  ],
  hints: [
    'TID trong top là thập phân. Đến JDK 17, nid trong jstack là hex (14872 = 0x3a18, 14888 = 0x3a28) nên phải đổi; từ JDK 18 (JDK-8268425) nid được in thập phân và header có thêm [TID] sau #N. Pod chạy Java 21 — so sánh dòng grep hex (0 kết quả) với dòng grep thập phân.',
    'Nhìn stack: không có IO, không có lock, không có DB — chỉ có chuỗi frame Pattern$Loop / GroupHead / CharPropertyGreedy / GroupTail lặp đi lặp lại phía trên Matcher.matches. Đây là dấu hiệu backtracking của regex, không phải vòng lặp while trong code.',
    'Pattern của merchant MC-8841 là ^(([0-9]+)+)?[A-Z]$ và input là chuỗi 42 chữ số không có chữ cái cuối. Thử đếm số cách chia 42 chữ số vào các nhóm lồng nhau.'
  ],
  answer: `**Tóm tắt:** Hai thread {{transfer-verify-3}} (TID/nid **14872**) và {{transfer-verify-7}} (TID/nid **14888**) đang chạy **regex backtracking bùng nổ** từ pattern {{^(([0-9]+)+)?[A-Z]$}} của merchant MC-8841. Mỗi thread chiếm trọn một core (99,7% và 98,9%), pod 2 vCPU nên tổng ~199%. Đây là **ReDoS** (Regular Expression Denial of Service) chứ không phải deadlock, memory leak hay DB chậm. Regex của Java không có timeout và không thể interrupt, nên cách duy nhất để dừng là restart process.

### Quy trình tìm thread nóng (đúng thứ tự)

1. {{top -b -n 1 -p 1}} cho thấy process 198,6%; {{top -H -b -n 1 -p 1}} — {{-H}} hiển thị từng **thread** (TID) thay vì process, cột COMMAND là tên thread Java bị cắt 15 ký tự. Kết quả: TID {{14872}} = 99,7% CPU, TID {{14888}} = 98,9% (đều là {{transfer-verify}}). Host 4 core có %Cpu(s) ~50% user, tức đúng 2 core bị đốt — nghĩa là cháy CPU trong Java, không phải chờ IO.
2. Khớp TID với {{nid}} trong dump. **Bẫy phiên bản:** đến JDK 17, {{nid}} in dạng hex nên phải {{printf '0x%x\\n' 14872 14888}} → {{0x3a18}} / {{0x3a28}}; từ JDK 18 (JDK-8268425) {{nid}} in **thập phân** và header có thêm {{[14872]}} ngay sau {{#88}}. Pod chạy Java 21 nên grep hex trả về 0 dòng — đúng như artifact.
3. Grep dump bằng số thập phân: {{jcmd 1 Thread.print | grep 'nid=14872 '}} → đúng thread {{transfer-verify-3}}, state {{RUNNABLE}}, cpu=354 880ms ≈ 5:54 phút CPU, khớp TIME+ {{5:52.88}} của top vài giây trước; {{nid=14888}} là {{transfer-verify-7}}.
4. Lấy 3–5 sample cách nhau vài giây: nếu cùng TID vẫn {{RUNNABLE}} ở cùng nhóm frame thì đó là vòng lặp nóng thật, không phải tình cờ.
5. Xác nhận bằng profiler: ~98% sample có top frame {{java.util.regex.Pattern$Loop.match}}, call trace đi qua {{Matcher.matches}} ← {{TransferValidator.isValidReference}} ← {{BatchVerifyJob.verifyItem}} — không còn nghi ngờ.

Mẹo đọc: stack của thread nóng lặp chu kỳ {{Loop.match}} → {{GroupHead.match}} → {{CharPropertyGreedy.match}} → {{GroupTail.match}}; độ sâu bị chặn theo độ dài input (vài frame mỗi ký tự) và dao động giữa các sample, không tăng mãi như đệ quy vô hạn (sẽ kết thúc bằng {{StackOverflowError}}). Nếu là chờ lock sẽ thấy {{BLOCKED}} + {{waiting to lock}} — dump này không có thread nào như vậy. {{http-nio-8080-exec-11}} chỉ là nạn nhân: RUNNABLE nhưng tranh CPU với hai thread nóng nên request chậm.

### Nguyên nhân gốc — catastrophic backtracking

Pattern merchant cấu hình:

~~~text
^(([0-9]+)+)?[A-Z]$
~~~

Với input {{202610220000001234567890123456789012345678}} (42 chữ số, không có chữ cái ở cuối):

- Nhóm ngoài {{(...)+}} lặp, bên trong {{[0-9]+}} cũng lặp → cùng một dãy 42 chữ số có thể chia thành các nhóm theo **hàng tỉ cách** (mỗi vị trí là một ranh giới nhóm hoặc không).
- Engine regex của Java là backtracking NFA: khi gặp {{[A-Z]}} thất bại ở cuối chuỗi, nó thử mọi cách chia nhóm trước đó rồi mới kết luận không khớp. Số bước là hàm mũ theo độ dài input, xấp xỉ {{2^(n-1)}}.
- Chi tiết đáng nói khi phỏng vấn: từ JDK 9, {{java.util.regex}} có memo hoá cho vòng lặp tham lam **ở cấp ngoài cùng** — chính {{^([0-9]+)+[A-Z]$}} trần trụi trên Java 17/21 trả về gần như tức thì. Nhưng chỉ cần bọc nó trong một nhóm tuỳ chọn {{(...)?}} như pattern của merchant, vòng lặp không còn ở cấp ngoài cùng, memo không áp dụng và độ phức tạp quay lại hàm mũ (đo trên JDK 17: 24 chữ số ~0,4–1 giây, 28 chữ số ~8 giây, mỗi chữ số thêm gần gấp đôi). Vì vậy không thể dựa vào "JDK đã tối ưu".
- 42 ký tự → khoảng {{2^41 ≈ 2,2 × 10^12}} bước, tức hàng giờ đến hàng ngày cho một request. Vì vậy hai thread "kẹt" ở 100% CPU, thực tế không bao giờ trả kết quả.

Pattern được biên dịch và match trong {{TransferValidator.isValidReference}} dòng 57, gọi từ pool {{transfer-verify}} xử lý lô đối soát ({{BatchVerifyJob.verifyItem}} dòng 73); các lệnh chuyển tiền lẻ qua API cũng dùng cùng validator. Không có giới hạn độ dài input trước khi matches, và pattern đến từ DB do merchant nhập — tức **untrusted regex**, một lỗ hổng ReDoS điển hình. Việc compile lại mỗi lần còn làm tăng chi phí nhưng không phải nguyên nhân chính.

### Vì sao health check vẫn UP

{{/actuator/health}} chỉ kiểm tra các {{HealthIndicator}} (DB, disk, ping) chứ không kiểm tra CPU saturation hay độ dài hàng đợi request. Thread pool vẫn nhận task mới (2 thread nóng không giữ lock toàn cục), nên probe vẫn 200 OK. Kết quả: Kubernetes không restart, autoscaler theo CPU có thể scale nhưng mỗi pod mới cũng bị đầu độc khi nhận đúng request đó. Bài học: cần thêm **CPU throttling**, **latency SLO**, **queue depth** vào tiêu chí alert/scale, không chỉ health.

### Cách sửa

**Ngắn hạn (15 phút):**
1. Xác nhận merchant MC-8841 và tắt/tạm khoá pattern của họ trong DB (hoặc feature flag), sau đó **restart pod** để giải phóng 2 thread đang quay. Không thể dừng thread bằng tay: {{Thread.interrupt()}} không ảnh hưởng {{Matcher.matches}} (không kiểm tra interrupt), còn {{Thread.stop()}} từ JDK 20 ném {{UnsupportedOperationException}}.
2. Chặn/rate-limit request từ merchant đó ở gateway để tránh pod mới bị đốt lại.
3. Kiểm tra các lệnh chuyển tiền của họ có bị treo/không phản hồi để xử lý nghiệp vụ (đối soát, trả kết quả timeout).

**Dài hạn:**
- Sửa pattern: bỏ nhóm lồng vô nghĩa, viết lại thành dạng tuyến tính {{^[0-9]*[A-Z]$}} (cùng ngữ nghĩa: không hoặc nhiều chữ số rồi một chữ cái). Với regex thông thường, xét dùng **RE2/J** (thư viện {{com.google.re2j}}) — engine tuyến tính, không backtracking, an toàn với input không tin cậy. Đánh đổi: RE2/J không hỗ trợ backreference và lookaround.
- Nếu buộc dùng {{java.util.regex}}, phải **giới hạn độ dài input** trước khi match và **allowlist pattern**: chỉ cho merchant chọn từ bộ pattern đã duyệt, không cho nhập regex tự do.
- Cache {{Pattern.compile}} theo pattern id (compile một lần), đồng thời validate pattern lúc lưu bằng bộ test chống backtracking (thử input xấu, đo thời gian).
- Chạy validate trong **process/thread pool riêng có giới hạn** để một pattern xấu không đốt hết core của API chính; hoặc chuyển sang bộ lọc viết bằng code (kiểm tra ký tự, độ dài) thay vì regex.
- Thêm timeout thật cho regex: bọc input bằng một {{CharSequence}} tự viết, trong {{charAt()}} kiểm tra deadline (hoặc cờ interrupt) và ném exception khi quá 50ms — engine gọi {{charAt()}} liên tục khi backtrack nên sẽ bị cắt đúng hạn. Chỉ đặt {{Future.get(timeout)}} ở worker riêng là chưa đủ: caller thôi chờ nhưng thread vẫn quay đốt CPU.

| Biện pháp | Chặn ReDoS | Chi phí |
|---|---|---|
| Viết lại regex tuyến tính | Có, nếu làm đúng | Thấp |
| Giới hạn độ dài input | Giảm mạnh, không tuyệt đối | Rất thấp |
| Allowlist pattern | Có | Trung bình (vận hành) |
| RE2/J | Có (linear time) | Đổi thư viện, mất lookaround |
| Worker riêng + timeout logic | Có, cô lập | Cao hơn |

### Phòng ngừa

- Alert theo **CPU throttling** ({{container_cpu_cfs_throttled_seconds_total}}) và **p99 latency**, không chỉ CPU trung bình; CPU 199% trên 2 vCPU là dấu hiệu bão hoà tuyệt đối.
- Bật JFR hoặc async-profiler định kỳ; mẫu CPU 10 giây đủ chỉ ra top frame regex.
- Thêm test ReDoS vào CI cho mọi pattern người dùng cấu hình: chạy với input dài 40–50 ký tự và assert < 50ms.
- Ghi runbook: quy trình {{top -H}} → khớp TID với {{nid}} trong {{jcmd Thread.print}} là kỹ năng bắt buộc cho on-call, kèm ghi chú phiên bản: JDK ≤ 17 đổi TID sang hex ({{printf '0x%x'}}), JDK 18+ grep thẳng số thập phân.

> Senior tip: Đừng vội đổ cho "HashMap dùng đồng thời" khi thấy CPU 100% — đó là câu chuyện của JDK 7, còn JDK 8+ hiếm khi quay vòng như vậy, và stack sẽ khác hoàn toàn ({{HashMap.resize}} / {{putVal}}). Hãy để stack quyết định. Một chi tiết thực chiến: {{top -H}} và {{ps -L -o tid,comm}} in TID dạng thập phân; {{jstack}}/{{jcmd}} của JDK 8–17 in nid dạng hex (phải {{printf '0x%x'}}), còn từ JDK 18 in thập phân kèm {{[TID]}} sau {{#N}}. Nhiều runbook cũ vẫn dạy đổi hex — trên Java 21 grep hex sẽ ra 0 dòng và on-call dễ kết luận nhầm "thread đã chết". Và nhớ rằng regex từ người dùng là **input không tin cậy**, đúng như SQL injection — hãy đối xử với nó bằng allowlist chứ không bằng niềm tin.`,
  rubric: [
    'Trình bày đúng quy trình top -H lấy TID 14872/14888 và khớp với nid=14872/14888 (thập phân trên Java 21; hex 0x3a18/0x3a28 chỉ dùng cho JDK ≤ 17) trong jstack, ra thread transfer-verify-3/7.',
    'Chỉ ra nguyên nhân là catastrophic backtracking của regex ^(([0-9]+)+)?[A-Z]$ với input 42 chữ số, giải thích độ phức tạp hàm mũ (nhóm lặp lồng nhau) và vì sao thread RUNNABLE đốt 100% CPU.',
    'Giải thích health check vẫn UP vì không đo CPU saturation/latency, và đề xuất alert theo throttling/p99/queue depth.',
    'Đề xuất sửa: allowlist/giới hạn độ dài, viết lại regex tuyến tính hoặc RE2/J, tắt pattern và restart pod, kèm phòng ngừa test ReDoS.'
  ],
  tags: ['high-cpu', 'regex', 'redos', 'jstack', 'top-h']
},
{
  id: 'lab-thread-006',
  category: 'thread',
  title: 'Campaign 20:00: API báo giá treo vĩnh viễn, 16 thread quote-pool cùng chờ join()',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN Checkout** (Spring Boot 3.4, Java 21, pod 4 vCPU) có endpoint {{POST /checkout/quote}} tính giá cuối cho giỏ hàng. Để "chạy song song cho nhanh", {{QuoteService}} chạy phần tính giá trên một executor riêng {{quoteExecutor = Executors.newFixedThreadPool(16)}} (thread đặt tên {{quote-pool-N}}). Bên trong task tính giá, code lại gửi thêm 2 task con (phí ship, voucher) lên **cùng executor đó** rồi {{join()}}. Controller chờ kết quả bằng {{future.get(3, SECONDS)}}.

**Triệu chứng:** Ngày thường (~60 req/s) chưa từng lỗi. Lúc **20:00:04 ngày 24/10/2026** campaign mở, tải lên ~900 req/s. Từ **20:00:06** mọi request {{/checkout/quote}} đều trả **504 sau đúng 3 giây**, kể cả khi tải đã giảm về 50 req/s lúc 20:20. CPU pod chỉ **2–3%**, DB và hai service phí ship/voucher hoàn toàn bình thường (chúng gần như **không nhận được request nào** từ checkout sau 20:00:06). Không có exception nào ngoài {{TimeoutException}}. Restart pod là hết, cho tới đợt tải đột biến tiếp theo.

**Dữ liệu thu thập:** {{jcmd 1 Thread.print -l}} lúc 20:07:15, metric executor từ Micrometer, log ứng dụng và đoạn code {{QuoteService}}.`,
  artifacts: [
    {
      name: 'thread-print-checkout-20-07.txt',
      lang: 'text',
      content: `1:
2026-10-24 20:07:15
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"quote-pool-1" #58 [3117] prio=5 os_prio=0 cpu=1204.33ms elapsed=29011.40s tid=0x00007f1e4c3a2000 nid=3117 waiting on condition  [0x00007f1dfa1f0000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x00000007a1c2e3f8> (a java.util.concurrent.CompletableFuture$Signaller)
        at java.util.concurrent.locks.LockSupport.park(java.base@21.0.4/LockSupport.java:371)
        at java.util.concurrent.CompletableFuture$Signaller.block(java.base@21.0.4/CompletableFuture.java:1898)
        at java.util.concurrent.ForkJoinPool.unmanagedBlock(java.base@21.0.4/ForkJoinPool.java:3780)
        at java.util.concurrent.ForkJoinPool.managedBlock(java.base@21.0.4/ForkJoinPool.java:3725)
        at java.util.concurrent.CompletableFuture.waitingGet(java.base@21.0.4/CompletableFuture.java:1932)
        at java.util.concurrent.CompletableFuture.join(java.base@21.0.4/CompletableFuture.java:2117)
        at vn.pay.checkout.quote.QuoteService.buildQuote(QuoteService.java:74)
        at vn.pay.checkout.quote.QuoteService.lambda$quoteAsync$0(QuoteService.java:52)
        at vn.pay.checkout.quote.QuoteService$$Lambda/0x00007f1dd8331a20.get(Unknown Source)
        at java.util.concurrent.CompletableFuture$AsyncSupply.run(java.base@21.0.4/CompletableFuture.java:1768)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(java.base@21.0.4/ThreadPoolExecutor.java:1144)
        at java.util.concurrent.ThreadPoolExecutor$Worker.run(java.base@21.0.4/ThreadPoolExecutor.java:642)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

   Locked ownable synchronizers:
        - <0x00000007a0f11a20> (a java.util.concurrent.ThreadPoolExecutor$Worker)

"quote-pool-2" #59 [3118] prio=5 os_prio=0 cpu=1198.07ms elapsed=29011.39s tid=0x00007f1e4c3a4000 nid=3118 waiting on condition  [0x00007f1dfa0ef000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x00000007a1c31b70> (a java.util.concurrent.CompletableFuture$Signaller)
        at java.util.concurrent.locks.LockSupport.park(java.base@21.0.4/LockSupport.java:371)
        at java.util.concurrent.CompletableFuture$Signaller.block(java.base@21.0.4/CompletableFuture.java:1898)
        at java.util.concurrent.ForkJoinPool.unmanagedBlock(java.base@21.0.4/ForkJoinPool.java:3780)
        at java.util.concurrent.ForkJoinPool.managedBlock(java.base@21.0.4/ForkJoinPool.java:3725)
        at java.util.concurrent.CompletableFuture.waitingGet(java.base@21.0.4/CompletableFuture.java:1932)
        at java.util.concurrent.CompletableFuture.join(java.base@21.0.4/CompletableFuture.java:2117)
        at vn.pay.checkout.quote.QuoteService.buildQuote(QuoteService.java:74)
        at vn.pay.checkout.quote.QuoteService.lambda$quoteAsync$0(QuoteService.java:52)
        at vn.pay.checkout.quote.QuoteService$$Lambda/0x00007f1dd8331a20.get(Unknown Source)
        at java.util.concurrent.CompletableFuture$AsyncSupply.run(java.base@21.0.4/CompletableFuture.java:1768)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(java.base@21.0.4/ThreadPoolExecutor.java:1144)
        at java.util.concurrent.ThreadPoolExecutor$Worker.run(java.base@21.0.4/ThreadPoolExecutor.java:642)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

   Locked ownable synchronizers:
        - <0x00000007a0f11c58> (a java.util.concurrent.ThreadPoolExecutor$Worker)

"quote-pool-16" #73 [3132] prio=5 os_prio=0 cpu=1187.92ms elapsed=29011.21s tid=0x00007f1e4c3c1000 nid=3132 waiting on condition  [0x00007f1df92e1000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x00000007a1c6d208> (a java.util.concurrent.CompletableFuture$Signaller)
        at java.util.concurrent.locks.LockSupport.park(java.base@21.0.4/LockSupport.java:371)
        at java.util.concurrent.CompletableFuture$Signaller.block(java.base@21.0.4/CompletableFuture.java:1898)
        at java.util.concurrent.ForkJoinPool.unmanagedBlock(java.base@21.0.4/ForkJoinPool.java:3780)
        at java.util.concurrent.ForkJoinPool.managedBlock(java.base@21.0.4/ForkJoinPool.java:3725)
        at java.util.concurrent.CompletableFuture.waitingGet(java.base@21.0.4/CompletableFuture.java:1932)
        at java.util.concurrent.CompletableFuture.join(java.base@21.0.4/CompletableFuture.java:2117)
        at vn.pay.checkout.quote.QuoteService.buildQuote(QuoteService.java:74)
        at vn.pay.checkout.quote.QuoteService.lambda$quoteAsync$0(QuoteService.java:52)
        at vn.pay.checkout.quote.QuoteService$$Lambda/0x00007f1dd8331a20.get(Unknown Source)
        at java.util.concurrent.CompletableFuture$AsyncSupply.run(java.base@21.0.4/CompletableFuture.java:1768)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(java.base@21.0.4/ThreadPoolExecutor.java:1144)
        at java.util.concurrent.ThreadPoolExecutor$Worker.run(java.base@21.0.4/ThreadPoolExecutor.java:642)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

   Locked ownable synchronizers:
        - <0x00000007a0f13e90> (a java.util.concurrent.ThreadPoolExecutor$Worker)

"http-nio-8080-exec-118" #241 [3417] daemon prio=5 os_prio=0 cpu=88.41ms elapsed=421.07s tid=0x00007f1e4c8d9000 nid=3417 waiting on condition  [0x00007f1dd2bfa000]
   java.lang.Thread.State: TIMED_WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x00000007a7e40c10> (a java.util.concurrent.CompletableFuture$Signaller)
        at java.util.concurrent.locks.LockSupport.parkNanos(java.base@21.0.4/LockSupport.java:269)
        at java.util.concurrent.CompletableFuture$Signaller.block(java.base@21.0.4/CompletableFuture.java:1896)
        at java.util.concurrent.ForkJoinPool.unmanagedBlock(java.base@21.0.4/ForkJoinPool.java:3780)
        at java.util.concurrent.ForkJoinPool.managedBlock(java.base@21.0.4/ForkJoinPool.java:3725)
        at java.util.concurrent.CompletableFuture.timedGet(java.base@21.0.4/CompletableFuture.java:1997)
        at java.util.concurrent.CompletableFuture.get(java.base@21.0.4/CompletableFuture.java:2095)
        at vn.pay.checkout.quote.QuoteController.quote(QuoteController.java:38)
        at jdk.internal.reflect.DirectMethodHandleAccessor.invoke(java.base@21.0.4/DirectMethodHandleAccessor.java:103)
        at org.springframework.web.servlet.DispatcherServlet.doDispatch(DispatcherServlet.java:1089)
        at org.apache.tomcat.util.threads.ThreadPoolExecutor$Worker.run(ThreadPoolExecutor.java:1190)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

   Locked ownable synchronizers:
        - <0x00000007a69d0e48> (a org.apache.tomcat.util.threads.ThreadPoolExecutor$Worker)

# Ghi chú on-call:
#   grep -c '"quote-pool-' td.txt                         -> 16   (đúng bằng corePoolSize = maxPoolSize = 16)
#   grep -A11 '"quote-pool-' td.txt | grep -c 'buildQuote(QuoteService.java:74)'  -> 16
#   16 Signaller khác nhau, không thread nào RUNNABLE trong pool.
#   Cuối dump KHÔNG có dòng "Found one Java-level deadlock".`
    },
    {
      name: 'metrics-and-log.txt',
      lang: 'text',
      content: `# Micrometer ExecutorServiceMetrics (Prometheus), pod checkout-6b8f-2xk4q
# time       pool_size  active  queued  completed_total
20:00:00         16        3       0      1208311
20:00:05         16       16      41      1208339
20:00:06         16       16     312      1208344
20:01:00         16       16    9 870      1208344
20:05:00         16       16   41 236      1208344
20:07:00         16       16   50 994      1208344

executor_pool_size_threads{name="quoteExecutor"} 16.0
executor_active_threads{name="quoteExecutor"} 16.0
executor_queued_tasks{name="quoteExecutor"} 50994.0
executor_completed_tasks_total{name="quoteExecutor"} 1208344.0

# downstream (cùng khung giờ)
http_client_requests_seconds_count{uri="/shipping/fee"}   tăng 0 kể từ 20:00:06
http_client_requests_seconds_count{uri="/voucher/best"}   tăng 0 kể từ 20:00:06

# log ứng dụng
2026-10-24T20:00:06.412+07:00  WARN 1 --- [nio-8080-exec-7] v.p.checkout.quote.QuoteController : quote timeout after 3000ms cart=C-88120931
2026-10-24T20:00:06.415+07:00  WARN 1 --- [nio-8080-exec-9] v.p.checkout.quote.QuoteController : quote timeout after 3000ms cart=C-88120944
2026-10-24T20:07:14.902+07:00  WARN 1 --- [io-8080-exec-118] v.p.checkout.quote.QuoteController : quote timeout after 3000ms cart=C-88431187
# kubectl top pod: CPU 104m / 4000m, memory 1.9Gi (tăng dần, ngày thường 1.2Gi)`
    },
    {
      name: 'QuoteService.java',
      lang: 'java',
      content: `@Configuration
class ExecutorConfig {
    @Bean
    ExecutorService quoteExecutor() {
        // FixedThreadPool: 16 thread, hàng đợi LinkedBlockingQueue KHÔNG giới hạn
        return Executors.newFixedThreadPool(16, Thread.ofPlatform().name("quote-pool-", 1).factory());
    }
}

@Service
public class QuoteService {                                          // dòng 45
    private final ExecutorService quoteExecutor;
    // ... constructor injection, shippingClient, voucherClient, pricing

    public CompletableFuture<Quote> quoteAsync(Order order) {         // dòng 50
        return CompletableFuture.supplyAsync(
                () -> buildQuote(order), quoteExecutor);               // dòng 52: task CHA
    }

    Quote buildQuote(Order order) {                                    // dòng 66
        CompletableFuture<Fee> fee = CompletableFuture.supplyAsync(
                () -> shippingClient.fee(order), quoteExecutor);       // task CON 1
        CompletableFuture<Voucher> voucher = CompletableFuture.supplyAsync(
                () -> voucherClient.best(order), quoteExecutor);       // task CON 2
        Price base = pricing.base(order);                              // ~5 ms
        // chờ task con, KHÔNG có timeout
        return Quote.of(base, fee.join(), voucher.join());             // dòng 74
    }
}

// QuoteController dòng 38:
//   return quoteService.quoteAsync(order).get(3, TimeUnit.SECONDS);`
    }
  ],
  questions: [
    'Vì sao pool 16 thread treo vĩnh viễn trong khi CPU gần 0 và downstream rảnh? Dẫn chứng bằng dump và metric.',
    'Vì sao jstack không báo deadlock dù hệ thống "kẹt cứng"? Hiện tượng này gọi là gì?',
    'Bạn sửa thế nào (ngắn hạn, dài hạn) và làm sao để test tái hiện được lỗi trước khi lên production?'
  ],
  hints: [
    'Đếm số thread quote-pool và xem cả 16 đang làm gì: tất cả cùng dừng ở {{buildQuote(QuoteService.java:74)}}, tức là đang {{join()}} chờ task con.',
    'Task con được gửi vào đâu? Nếu cả 16 thread đều đang bận chờ, ai sẽ lấy task con ra khỏi hàng đợi để chạy?',
    'Metric: {{active=16}}, {{queued}} tăng liên tục, {{completed_total}} đứng yên ở 1208344 từ 20:00:06, và downstream nhận 0 request. Đây là thread-starvation deadlock (pool-induced deadlock), không phải deadlock khoá.'
  ],
  answer: `**Tóm tắt:** Đây là **thread-starvation deadlock** (còn gọi là pool-induced deadlock): task cha chạy trên {{quoteExecutor}} lại gửi task con vào **chính executor đó** rồi {{join()}} chờ. Lúc 20:00:05 tải đột biến làm cả 16 thread cùng chạy task cha; task con của chúng nằm trong hàng đợi phía sau, **không còn thread nào rảnh để chạy**, nên 16 thread chờ nhau mãi mãi. Sửa: không bao giờ chặn chờ task con trên cùng pool bị giới hạn — dùng executor riêng cho task con (hoặc gọi đồng bộ), hoặc ghép bằng {{thenCombine}} không chặn, luôn có timeout.

### Hiểu từ gốc: thread pool cố định hoạt động thế nào

Hình dung quầy giao dịch có **16 nhân viên** (16 thread) và **một hàng chờ dài vô tận** (LinkedBlockingQueue không giới hạn). Khách (task) xếp hàng, nhân viên rảnh thì gọi khách tiếp theo. Một nhân viên chỉ phục vụ được 1 khách tại một thời điểm.

Bây giờ mỗi khách lại yêu cầu: "tôi cần thêm 2 giấy tờ phụ, hãy lấy số thứ tự cho giấy tờ đó rồi **tôi đứng chờ ở quầy** cho tới khi có". Giấy tờ phụ cũng phải xếp **cùng hàng chờ** và cũng phải do **một trong 16 nhân viên** làm. Ngày vắng: 3 nhân viên bận, 13 người rảnh lập tức xử lý giấy tờ phụ, mọi thứ trôi. Ngày campaign: 16 khách lên quầy cùng lúc, cả 16 nhân viên đứng chờ giấy tờ phụ, mà giấy tờ phụ nằm trong hàng chờ **phía sau** hàng trăm khách khác. Không ai rảnh để làm giấy tờ phụ, nên không ai xong. Đó là "đói thread" dẫn đến kẹt vĩnh viễn.

~~~text
quoteExecutor (16 thread)                 LinkedBlockingQueue (không giới hạn)
+---------------------------+            +---------------------------------------+
| quote-pool-1 : CHA#1 join |--chờ--+    | CHA#17 | CHA#18 | ... | CON1#1 | CON2#1|
| quote-pool-2 : CHA#2 join |--chờ--|--> | ... CON1#2 | CON2#2 ... CON1#16 ...    |
| ...                       |       |    +---------------------------------------+
| quote-pool-16: CHA#16 join|--chờ--+       ^ task con nằm đây, không ai lấy ra
+---------------------------+
Điều kiện kẹt: số task CHA đang chạy = kích thước pool (16) VÀ mỗi CHA chờ CON cùng pool.
~~~

Vì sao ngày thường không lỗi? Ở 60 req/s, mỗi quote ~60 ms nên trung bình chỉ ~4 task cha chạy đồng thời; luôn còn thread rảnh cho task con. Lỗi chỉ xuất hiện khi **số task cha đồng thời chạm 16** — đúng lúc burst 900 req/s. Và một khi đã kẹt thì **không bao giờ tự thoát**, vì {{join()}} không có timeout; tải giảm về 50 req/s cũng vô ích.

### Vì sao jstack không báo deadlock

JVM chỉ phát hiện deadlock dạng **vòng khoá**: thread A giữ monitor/lock X chờ Y, thread B giữ Y chờ X (monitor của {{synchronized}} hoặc ownable synchronizer như {{ReentrantLock}}). Ở đây không thread nào **giữ** thứ mà thread khác đang chờ: mỗi quote-pool chờ một {{CompletableFuture$Signaller}} riêng (16 id khác nhau), tức chờ một **sự kiện tương lai** ("future hoàn thành"). JVM không biết future đó phụ thuộc vào việc một thread trong pool được rảnh. Vì vậy dump không có dòng "Found one Java-level deadlock" — nhưng về bản chất vẫn là deadlock tài nguyên (tài nguyên = thread của pool). Dòng {{ThreadPoolExecutor$Worker}} trong "Locked ownable synchronizers" chỉ là khoá nội bộ worker tự giữ khi đang chạy task, không liên quan.

Chú ý thêm stack có {{ForkJoinPool.managedBlock}} → {{unmanagedBlock}}: {{CompletableFuture}} có cơ chế "báo trước tôi sắp chặn" để **ForkJoinPool** tạo thêm thread bù. Nhưng thread đang chạy là thread của {{ThreadPoolExecutor}} thường, nên rơi vào nhánh {{unmanagedBlock}}: **không có thread bù nào**.

### Dẫn chứng từ artifact

- **Cả 16** thread {{quote-pool-1..16}} ở {{WAITING (parking)}} trên {{CompletableFuture$Signaller}} với stack {{join}} ← {{buildQuote(QuoteService.java:74)}} ← {{lambda$quoteAsync$0(QuoteService.java:52)}}: tức là thread đang chạy **task cha** và chờ **task con**. Không thread nào trong pool đang chạy task con.
- Code dòng 66–74: task con gửi vào {{quoteExecutor}} — cùng pool với task cha; {{join()}} không timeout.
- Metric: {{active_threads=16}} = pool size; {{queued_tasks}} từ 41 (20:00:05) lên **50 994** (20:07); {{completed_tasks_total}} **đứng yên ở 1 208 344** từ 20:00:06 → pool không hoàn thành thêm task nào trong 7 phút.
- Downstream {{/shipping/fee}} và {{/voucher/best}} nhận **0 request** sau 20:00:06: task con chưa bao giờ được chạy, loại trừ giả thuyết "downstream chậm".
- CPU 104m/4000m: mọi thread đều đang park, không ai làm việc. Thread HTTP ({{http-nio-8080-exec-118}}) chờ {{get(3s)}} rồi trả 504 → khớp log "quote timeout after 3000ms".
- Memory tăng 1.2Gi → 1.9Gi: hàng đợi không giới hạn tích 50 994 task (mỗi task giữ {{Order}} + giỏ hàng) — nếu để lâu sẽ thành OOM.

### Cách sửa

**Ngắn hạn (giảm đau ngay):** restart pod để giải phóng 16 thread; tạm thời đổi task con sang **gọi đồng bộ** ngay trong task cha (mất song song nhưng không thể kẹt), hoặc tách executor như dưới đây — đây là thay đổi nhỏ, có thể hotfix.

**Sửa gốc — không chặn chờ task con trên cùng pool:**

~~~java
// Phương án 1: executor RIÊNG cho task con (bulkhead), có giới hạn + timeout
CompletableFuture<Quote> quoteAsync(Order o) {
    CompletableFuture<Fee> fee = CompletableFuture
        .supplyAsync(() -> shippingClient.fee(o), ioExecutor)     // pool khác quoteExecutor
        .orTimeout(800, TimeUnit.MILLISECONDS);                   // không bao giờ chờ vô hạn
    CompletableFuture<Voucher> voucher = CompletableFuture
        .supplyAsync(() -> voucherClient.best(o), ioExecutor)
        .completeOnTimeout(Voucher.NONE, 500, TimeUnit.MILLISECONDS); // fallback mềm
    // Phương án 2: GHÉP không chặn - không thread nào ngồi chờ join()
    return fee.thenCombine(voucher, (f, v) -> Quote.of(pricing.base(o), f, v));
}
~~~

Với {{thenCombine}}, task cha **không tồn tại nữa**: callback chỉ chạy khi cả hai future xong, trên thread vừa hoàn thành future cuối. Không có thread nào ngồi chờ, nên không thể đói thread.

**Phương án 3 (Java 21):** dùng {{Executors.newVirtualThreadPerTaskExecutor()}} cho luồng quote: mỗi task một virtual thread, {{join()}} chỉ park virtual thread và trả carrier lại, nên không có "16 chỗ" để cạn. Nhưng phải tự giới hạn tải xuống downstream (Semaphore, connection pool), vì virtual thread không tự giới hạn.

**Dài hạn:**
- Hàng đợi **có giới hạn** ({{ThreadPoolExecutor}} với {{ArrayBlockingQueue(500)}} + RejectedExecutionHandler trả 503 nhanh) thay vì {{newFixedThreadPool}} không giới hạn — fail fast tốt hơn tích 50k task trong RAM.
- Mọi {{join()/get()}} phải có timeout; mọi pool phải có metric {{active/queued/completed}} và alert "completed không tăng trong khi queued tăng".

### Cách test tái hiện

Đặt pool size = 2 trong test, gửi 2 task cha đồng thời bằng {{CountDownLatch}} để chắc chắn cả hai cùng chạy trước khi gửi task con; với code cũ test sẽ treo — bọc bằng {{assertTimeoutPreemptively(Duration.ofSeconds(2), ...)}} để test **fail** thay vì treo CI. Quy tắc chung: lỗi starvation lộ ra khi **số task đồng thời ≥ pool size**, nên test với pool nhỏ.

### Bảng so sánh lựa chọn

| Cách | Có thể kẹt? | Song song | Ghi chú |
|---|---|---|---|
| Task con cùng pool + join | Có, khi tải ≥ pool size | Có | Lỗi gốc |
| Gọi đồng bộ trong task cha | Không | Không | Đơn giản, chậm hơn ~40 ms |
| Executor riêng cho task con | Không (nếu task con không chờ ngược) | Có | Cần timeout, bulkhead |
| thenCombine không chặn | Không | Có | Tốt nhất, code async |
| Virtual thread per task | Không | Có | Java 21, cần tự giới hạn downstream |

### Lỗi hay gặp

- Dùng {{ForkJoinPool.commonPool()}} (mặc định của {{supplyAsync}} khi không truyền executor) cho task gọi IO rồi join lồng nhau: commonPool chỉ có {{số CPU - 1}} thread, kẹt còn nhanh hơn.
- Tăng pool từ 16 lên 64 và nghĩ là xong: chỉ đẩy ngưỡng kẹt lên cao hơn, burst lớn hơn vẫn kẹt.
- Đọc jstack thấy không có "deadlock" rồi kết luận "không phải deadlock" — phải nhìn **tất cả thread trong pool đang chờ gì**.
- Dùng {{CallerRunsPolicy}} cho pool có task chờ task con: thread HTTP sẽ chạy task cha và cũng có thể chờ vô hạn.

### Trả lời miệng 1 phút

"Cả 16 thread quote-pool đều đang join ở QuoteService dòng 74, chờ task con được gửi vào chính pool đó. Khi burst làm 16 task cha cùng chạy, task con nằm trong hàng đợi phía sau mà không còn thread rảnh, nên kẹt vĩnh viễn: completed đứng yên, queued tăng tới 50 nghìn, downstream không nhận request nào, CPU gần 0. JVM không báo deadlock vì không có vòng khoá, đây là thread-starvation deadlock. Tôi sửa bằng cách tách executor cho task con hoặc ghép bằng thenCombine không chặn, thêm timeout cho mọi join, hàng đợi có giới hạn và alert khi completed không tăng."

> Senior tip: Khi review code có {{CompletableFuture}}, tôi luôn hỏi hai câu: "task này chạy trên pool nào?" và "có chỗ nào join/get bên trong một task khác cùng pool không?". Một alert rất rẻ mà bắt được loại lỗi này: {{rate(executor_completed_tasks_total[1m]) == 0 and executor_queued_tasks > 0}} trong 1 phút. Ở các hệ thống tôi từng làm, alert này phát hiện starvation trước cả khi khách hàng báo lỗi.`,
  rubric: [
    'Gọi đúng tên và cơ chế: thread-starvation deadlock — task cha trên quoteExecutor join task con cũng gửi vào quoteExecutor; khi 16 task cha cùng chạy thì không còn thread chạy task con.',
    'Dẫn chứng: cả 16 quote-pool WAITING ở join tại QuoteService.java:74 (lambda quoteAsync dòng 52), active=16, queued tăng tới 50994, completed_total đứng yên 1208344, downstream nhận 0 request, CPU gần 0.',
    'Giải thích vì sao jstack không báo deadlock (không có vòng khoá; chờ CompletableFuture$Signaller riêng; unmanagedBlock không tạo thread bù) và vì sao chỉ xảy ra khi tải đột biến, không tự hồi phục.',
    'Đề xuất sửa: executor riêng hoặc thenCombine không chặn hoặc virtual thread; timeout cho join/get; hàng đợi có giới hạn + reject nhanh; metric/alert và test tái hiện với pool nhỏ.'
  ],
  tags: ['thread-starvation', 'completablefuture', 'executor', 'thread-pool', 'jstack']
},
{
  id: 'lab-thread-007',
  category: 'thread',
  title: 'SMS provider lỗi kéo sập luôn notify-service: 187 thread kẹt trong Logback AsyncAppender',
  level: 'mid',
  scenario: `**Bối cảnh:** **PayVN Notify** (Spring Boot 3.4, Java 21, Logback 1.5, Tomcat 200 thread) gửi OTP và thông báo giao dịch qua SMS/email. Log ghi qua {{AsyncAppender}} bọc một {{RollingFileAppender}} ghi vào {{/var/log/app}} — thư mục này mount từ **Amazon EFS (NFS)** để đội vận hành "khỏi phải vào pod lấy log".

**Triệu chứng:** Lúc **11:32 ngày 25/10/2026**, nhà cung cấp SMS bắt đầu trả HTTP 503. Code gửi SMS retry 3 lần và mỗi lần thất bại ghi {{log.warn(..., e)}} kèm **toàn bộ stack trace**; hết retry thì {{log.error}}. Từ 11:33, **cả service** (kể cả email và health check) chậm: p99 từ 80ms lên **28s**, ingress trả 504, readiness probe fail. CPU pod chỉ **9%**, heap bình thường, DB bình thường. Khi nhà cung cấp SMS hồi phục lúc 11:51, service tự khỏi sau ~1 phút.

**Dữ liệu thu thập:** {{jcmd 1 Thread.print}} lúc 11:41:20 (đã đếm sẵn), cấu hình {{logback-spring.xml}}, thông tin mount và số liệu log rate.`,
  artifacts: [
    {
      name: 'thread-print-notify-11-41.txt',
      lang: 'text',
      content: `1:
2026-10-25 11:41:20
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"AsyncAppender-Worker-ASYNC_FILE" #31 [88] daemon prio=5 os_prio=0 cpu=912044.10ms elapsed=95112.66s tid=0x00007fb0a8b2c000 nid=88 runnable  [0x00007fb05c7fd000]
   java.lang.Thread.State: RUNNABLE
        at java.io.FileOutputStream.writeBytes(java.base@21.0.4/Native Method)
        at java.io.FileOutputStream.write(java.base@21.0.4/FileOutputStream.java:367)
        at ch.qos.logback.core.recovery.ResilientOutputStreamBase.write(ResilientOutputStreamBase.java:66)
        at ch.qos.logback.core.OutputStreamAppender.writeBytes(OutputStreamAppender.java:205)
        at ch.qos.logback.core.OutputStreamAppender.writeOut(OutputStreamAppender.java:192)
        at ch.qos.logback.core.FileAppender.writeOut(FileAppender.java:283)
        at ch.qos.logback.core.OutputStreamAppender.subAppend(OutputStreamAppender.java:242)
        at ch.qos.logback.core.rolling.RollingFileAppender.subAppend(RollingFileAppender.java:243)
        at ch.qos.logback.core.OutputStreamAppender.append(OutputStreamAppender.java:113)
        at ch.qos.logback.core.UnsynchronizedAppenderBase.doAppend(UnsynchronizedAppenderBase.java:84)
        at ch.qos.logback.core.spi.AppenderAttachableImpl.appendLoopOnAppenders(AppenderAttachableImpl.java:51)
        at ch.qos.logback.core.AsyncAppenderBase$Worker.run(AsyncAppenderBase.java:298)

"http-nio-8080-exec-41" #179 [5021] daemon prio=5 os_prio=0 cpu=2211.30ms elapsed=95101.92s tid=0x00007fb0a91e4000 nid=5021 waiting on condition  [0x00007fb03affd000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x00000007c08a3b10> (a java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject)
        at java.util.concurrent.locks.LockSupport.park(java.base@21.0.4/LockSupport.java:371)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionNode.block(java.base@21.0.4/AbstractQueuedSynchronizer.java:519)
        at java.util.concurrent.ForkJoinPool.unmanagedBlock(java.base@21.0.4/ForkJoinPool.java:3780)
        at java.util.concurrent.ForkJoinPool.managedBlock(java.base@21.0.4/ForkJoinPool.java:3725)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject.await(java.base@21.0.4/AbstractQueuedSynchronizer.java:1712)
        at java.util.concurrent.ArrayBlockingQueue.put(java.base@21.0.4/ArrayBlockingQueue.java:370)
        at ch.qos.logback.core.AsyncAppenderBase.putUninterruptibly(AsyncAppenderBase.java:189)
        at ch.qos.logback.core.AsyncAppenderBase.put(AsyncAppenderBase.java:180)
        at ch.qos.logback.core.AsyncAppenderBase.append(AsyncAppenderBase.java:162)
        at ch.qos.logback.core.UnsynchronizedAppenderBase.doAppend(UnsynchronizedAppenderBase.java:84)
        at ch.qos.logback.core.spi.AppenderAttachableImpl.appendLoopOnAppenders(AppenderAttachableImpl.java:51)
        at ch.qos.logback.classic.Logger.appendLoopOnAppenders(Logger.java:272)
        at ch.qos.logback.classic.Logger.callAppenders(Logger.java:259)
        at ch.qos.logback.classic.Logger.buildLoggingEventAndAppend(Logger.java:426)
        at ch.qos.logback.classic.Logger.filterAndLog_1(Logger.java:400)
        at ch.qos.logback.classic.Logger.warn(Logger.java:688)
        at vn.pay.notify.sms.SmsSender.send(SmsSender.java:77)
        at vn.pay.notify.NotifyController.otp(NotifyController.java:52)

"http-nio-8080-exec-97" #235 [5133] daemon prio=5 os_prio=0 cpu=1987.04ms elapsed=95101.80s tid=0x00007fb0a9372000 nid=5133 waiting on condition  [0x00007fb0372fc000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x00000007c08a3b10> (a java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject)
        at java.util.concurrent.locks.LockSupport.park(java.base@21.0.4/LockSupport.java:371)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionNode.block(java.base@21.0.4/AbstractQueuedSynchronizer.java:519)
        at java.util.concurrent.ForkJoinPool.unmanagedBlock(java.base@21.0.4/ForkJoinPool.java:3780)
        at java.util.concurrent.ForkJoinPool.managedBlock(java.base@21.0.4/ForkJoinPool.java:3725)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject.await(java.base@21.0.4/AbstractQueuedSynchronizer.java:1712)
        at java.util.concurrent.ArrayBlockingQueue.put(java.base@21.0.4/ArrayBlockingQueue.java:370)
        at ch.qos.logback.core.AsyncAppenderBase.putUninterruptibly(AsyncAppenderBase.java:189)
        at ch.qos.logback.core.AsyncAppenderBase.put(AsyncAppenderBase.java:180)
        at ch.qos.logback.core.AsyncAppenderBase.append(AsyncAppenderBase.java:162)
        at ch.qos.logback.core.UnsynchronizedAppenderBase.doAppend(UnsynchronizedAppenderBase.java:84)
        at ch.qos.logback.core.spi.AppenderAttachableImpl.appendLoopOnAppenders(AppenderAttachableImpl.java:51)
        at ch.qos.logback.classic.Logger.appendLoopOnAppenders(Logger.java:272)
        at ch.qos.logback.classic.Logger.callAppenders(Logger.java:259)
        at ch.qos.logback.classic.Logger.buildLoggingEventAndAppend(Logger.java:426)
        at ch.qos.logback.classic.Logger.filterAndLog_2(Logger.java:414)
        at ch.qos.logback.classic.Logger.error(Logger.java:540)
        at vn.pay.notify.email.EmailSender.send(EmailSender.java:61)
        at vn.pay.notify.NotifyController.txnMail(NotifyController.java:71)

# Ghi chú on-call (đếm trên toàn bộ dump):
#   grep -c '"http-nio-8080-exec-' td.txt                          -> 200
#   grep -c 'AsyncAppenderBase.put(' td.txt                         -> 187
#   grep -c 'parking to wait for  <0x00000007c08a3b10>' td.txt       -> 187
#   13 thread exec còn lại: idle trong TaskQueue.take (chờ request mới)
#   Lấy thêm 2 dump lúc 11:41:30 và 11:41:40: worker luôn ở FileOutputStream.writeBytes`
    },
    {
      name: 'logback-mount-rates.txt',
      lang: 'text',
      content: `<!-- logback-spring.xml (trích) -->
<appender name="FILE" class="ch.qos.logback.core.rolling.RollingFileAppender">
  <file>/var/log/app/notify.log</file>
  <rollingPolicy class="ch.qos.logback.core.rolling.SizeAndTimeBasedRollingPolicy">
    <fileNamePattern>/var/log/app/notify.%d{yyyy-MM-dd}.%i.log</fileNamePattern>
    <maxFileSize>200MB</maxFileSize>
  </rollingPolicy>
  <encoder><pattern>%d %-5level [%thread] %logger{36} : %msg%n</pattern></encoder>
  <!-- immediateFlush không khai báo => mặc định true -->
</appender>
<appender name="ASYNC_FILE" class="ch.qos.logback.classic.AsyncAppender">
  <queueSize>256</queueSize>
  <!-- discardingThreshold không khai báo => mặc định queueSize/5 = 51 -->
  <!-- neverBlock không khai báo => mặc định false -->
  <appender-ref ref="FILE"/>
</appender>
<root level="INFO"><appender-ref ref="ASYNC_FILE"/></root>

$ mount | grep /var/log/app
fs-0a1b2c3d.efs.ap-southeast-1.amazonaws.com:/ on /var/log/app type nfs4 (rw,relatime,vers=4.1,rsize=1048576,wsize=1048576,hard,proto=tcp,timeo=600,retrans=2)

# Số liệu log (Prometheus logback_events_total, đếm lúc gọi logger, trước khi vào appender)
# khung giờ        info/s   warn/s   error/s   bytes ghi file/s
11:20-11:30          310        2        0       ~0.2 MB/s
11:33-11:50          290     3 900    1 300      ~1.1 MB/s (giới hạn bởi worker)
# Kích thước trung bình 1 event WARN/ERROR có stack trace: ~9 KB (62 dòng)
# Đo thời gian ghi của worker (async-profiler wall, 30s): trung bình 2.9 ms / event, ~340 event/s

# p99 theo endpoint 11:40
/notify/otp      28.1 s     /notify/txn-mail   27.4 s     /actuator/health/readiness   timeout (1s)`
    }
  ],
  questions: [
    'Vì sao lỗi của nhà cung cấp SMS làm chậm cả endpoint email và health check? Chỉ ra điểm nghẽn trong dump.',
    'Giải thích cơ chế AsyncAppender với cấu hình mặc định: khi nào event bị bỏ, khi nào thread gọi log bị chặn? Vì sao INFO vẫn trôi mà WARN/ERROR lại chặn?',
    'Đề xuất cách sửa ngắn hạn và dài hạn, kèm đánh đổi (mất log vs chặn request).'
  ],
  hints: [
    '187 thread HTTP cùng park trên một ConditionObject {{<0x00000007c08a3b10>}} ở {{ArrayBlockingQueue.put}} gọi từ {{AsyncAppenderBase.put}}: chúng đang chờ hàng đợi log có chỗ trống.',
    'Chỉ có 1 thread {{AsyncAppender-Worker-ASYNC_FILE}} lấy event ra và ghi xuống file trên NFS. So sánh tốc độ ghi (~340 event/s) với tốc độ sinh WARN+ERROR (~5 200 event/s).',
    'Logback: khi chỗ trống còn dưới {{discardingThreshold}} (mặc định 20% hàng đợi) thì event TRACE/DEBUG/INFO bị bỏ, còn WARN/ERROR luôn được giữ; nếu {{neverBlock=false}} thì {{put}} chặn khi đầy.'
  ],
  answer: `**Tóm tắt:** "Async" logging vẫn **chặn** được thread nghiệp vụ. Khi SMS provider lỗi, mỗi giây sinh ~5 200 event WARN/ERROR có stack trace, nhưng **một** worker của {{AsyncAppender}} chỉ ghi được ~340 event/s xuống EFS (NFS, flush mỗi event). Hàng đợi 256 phần tử đầy trong chưa tới 0,1 giây; với cấu hình mặc định ({{neverBlock=false}}), mọi thread gọi {{log.warn/error}} bị park trong {{ArrayBlockingQueue.put}} — 187/200 thread Tomcat kẹt, nên cả email và health check cũng chết theo. Sửa: {{neverBlock=true}}, ghi log ra stdout/đĩa local, giảm lượng log lỗi (không in stack trace mỗi lần retry, circuit breaker).

### Hiểu từ gốc: AsyncAppender hoạt động thế nào

Ghi file là IO chậm (vài ms, NFS còn chậm hơn), nên Logback cho phép bọc appender thật bằng {{AsyncAppender}}: thread nghiệp vụ chỉ **bỏ event vào một hàng đợi** ({{ArrayBlockingQueue}}, mặc định 256 chỗ) rồi đi tiếp; một **thread worker duy nhất** lấy event ra và ghi file. Giống quầy nhận thư: khách bỏ thư vào hộp rồi về, một nhân viên mang thư đi gửi.

Câu hỏi quan trọng: **hộp thư đầy thì sao?** Logback có 2 núm:

| Thuộc tính | Mặc định | Ý nghĩa |
|---|---|---|
| {{queueSize}} | 256 | Sức chứa hàng đợi |
| {{discardingThreshold}} | queueSize/5 (= 51) | Khi chỗ trống còn **ít hơn** ngưỡng này, event mức TRACE/DEBUG/INFO bị **bỏ**; WARN/ERROR **không bao giờ** bị bỏ |
| {{neverBlock}} | false | false: {{put()}} chờ tới khi có chỗ (chặn thread gọi log). true: dùng {{offer()}}, đầy thì bỏ event |

Vậy với cấu hình mặc định, khi hàng đợi gần đầy: INFO bị lặng lẽ bỏ (thread không bị chặn), còn **WARN/ERROR phải chờ chỗ trống**. Đó là lý do trong dump cả 187 thread đều đang ở {{Logger.warn}} hoặc {{Logger.error}} — đúng loại event không được phép bỏ.

### Vì sao worker quá chậm

~~~text
Sinh event:  WARN 3 900/s + ERROR 1 300/s = 5 200 event/s (mỗi event ~9 KB stack trace)
Tiêu thụ:    1 worker × (1 / 2.9 ms) ≈ 340 event/s
Chênh lệch:  ~4 860 event/s dư thừa -> hàng đợi 256 đầy trong ~0,05 s
Sau đó:      tốc độ log của CẢ JVM = tốc độ worker = 340 event/s
             -> mỗi thread phải đợi tới lượt mới được log rồi mới trả response
~~~

Worker chậm vì 2 lý do chồng nhau: {{immediateFlush=true}} (mặc định) nên mỗi event là một lần {{write()}} xuống file; và file nằm trên **NFS qua mạng** (EFS), mỗi write phải đi round-trip tới server lưu trữ. Ổ đĩa local hoặc stdout nhanh hơn nhiều bậc.

Vì sao **email và health check** cũng chết? Vì chúng dùng chung 200 thread Tomcat. Khi 187 thread kẹt ở log, chỉ còn 13 thread cho mọi request; email cũng log ERROR (ví dụ {{EmailSender.send}} dòng 61 log lỗi template) nên cũng bị kẹt. Readiness probe timeout → Kubernetes rút pod khỏi Service → tải dồn sang pod khác → các pod khác cũng kẹt theo. Một sự cố của **đối tác bên ngoài** đã lan thành sự cố toàn service qua **tài nguyên dùng chung là hàng đợi log**.

### Dẫn chứng từ artifact

- 187 thread exec park trên **cùng** {{<0x00000007c08a3b10>}} ({{ConditionObject}} "notFull" của hàng đợi) tại {{ArrayBlockingQueue.put}} ← {{AsyncAppenderBase.putUninterruptibly}} ← {{Logger.warn}}/{{Logger.error}}.
- Duy nhất thread {{AsyncAppender-Worker-ASYNC_FILE}} RUNNABLE ở {{FileOutputStream.writeBytes}} (native), cả 3 dump liên tiếp đều ở đó; cpu tích luỹ rất lớn (912s) vì nó làm việc liên tục.
- Cấu hình: {{queueSize=256}}, không khai báo {{neverBlock}} → false, không khai báo {{immediateFlush}} → true; mount {{nfs4}} từ EFS.
- Số liệu: warn+error tăng từ 2/s lên 5 200/s đúng lúc SMS lỗi, trong khi worker chỉ ~340 event/s. INFO giảm nhẹ (310 → 290/s) chỉ vì request ít đi; nhiều INFO thực tế đã bị bỏ trong appender mà không ai biết.
- CPU 9%: thread đang park, không phải đang tính toán.

### Cách sửa

**Ngắn hạn:**
- Bật {{<neverBlock>true</neverBlock>}}: khi đầy thì bỏ event thay vì chặn — chấp nhận mất log còn hơn mất service.
- Giảm log: retry thất bại chỉ log {{warn}} một dòng (không kèm stack trace), log stack trace một lần khi hết retry; thêm **circuit breaker** (Resilience4j) cho SMS provider để ngừng gọi và ngừng log khi đối tác đang chết.

~~~java
// Trước: 3 lần retry x stack trace 62 dòng
log.warn("SMS send failed attempt={} to={}", attempt, maskedPhone, e);
// Sau: một dòng gọn, stack trace chỉ log ở DEBUG
log.warn("SMS send failed attempt={} status={} msg={}", attempt, status, e.getMessage());
~~~

**Dài hạn:**
- Ghi log ra **stdout** (hoặc đĩa local của node) và để agent (Fluent Bit, CloudWatch agent) gửi đi; không ghi log trực tiếp lên NFS.
- {{immediateFlush=false}} cho appender file nếu chấp nhận mất vài event cuối khi JVM crash.
- Cân nhắc appender không chặn hẳn (ví dụ Log4j2 async logger với chính sách discard) và **metric số event bị bỏ** để biết khi nào mất log.
- Đưa "hàng đợi log" vào danh sách tài nguyên dùng chung cần bulkhead, giống connection pool.

| Lựa chọn | Thread nghiệp vụ bị chặn? | Mất log? |
|---|---|---|
| Mặc định (neverBlock=false) | Có, khi đầy | INFO mất khi gần đầy |
| neverBlock=true | Không | Mất cả WARN/ERROR khi đầy |
| queueSize lớn (ví dụ 8192) | Chỉ trì hoãn | Ít hơn, nhưng tốn RAM, burst dài vẫn đầy |
| Giảm lượng log + circuit breaker | Hiếm | Ít nhất — sửa tận gốc |

### Lỗi hay gặp

- Tin rằng "AsyncAppender = không bao giờ chặn". Mặc định của Logback là **chặn** cho WARN/ERROR.
- Chỉ tăng {{queueSize}}: burst kéo dài vài phút thì hàng đợi lớn mấy cũng đầy, chỉ làm chậm thời điểm sự cố và tăng RAM.
- Log stack trace ở mỗi lần retry hoặc trong vòng lặp; một lỗi đối tác tạo ra hàng chục MB log/giây.
- Đọc dump thấy WAITING rồi nghĩ "thread rảnh"; phải xem chúng chờ **cái gì** (cùng một ConditionObject = cùng một hàng đợi).

### Trả lời miệng 1 phút

"Dump cho thấy 187 trên 200 thread Tomcat park ở ArrayBlockingQueue.put trong AsyncAppender của Logback, cùng một condition, tất cả đang gọi log.warn hoặc log.error. Chỉ có một worker ghi log xuống EFS với khoảng 340 event mỗi giây, trong khi SMS lỗi sinh 5 nghìn event WARN/ERROR có stack trace mỗi giây. Mặc định Logback bỏ INFO khi hàng đợi gần đầy nhưng không bao giờ bỏ WARN/ERROR, và neverBlock là false nên thread bị chặn. Vì dùng chung thread pool, email và health check cũng chết. Tôi bật neverBlock, giảm log stack trace, thêm circuit breaker cho SMS và chuyển log sang stdout thay vì NFS."

> Senior tip: Trong postmortem, tôi luôn hỏi "đường log có phải là một dependency đồng bộ không?". Log, metric, tracing exporter đều là IO; nếu chúng có thể chặn thread nghiệp vụ thì chúng là điểm lỗi chung. Một con số đáng nhớ: một stack trace Spring điển hình 60–100 dòng, ~8–10 KB; 1 000 lỗi/s là ~10 MB/s chỉ riêng log — đủ làm nghẽn nhiều hệ thống log. Hãy rate-limit log lỗi lặp lại và đo cả "log events dropped".`,
  rubric: [
    'Xác định đúng điểm nghẽn: 187 thread HTTP park ở ArrayBlockingQueue.put trong AsyncAppenderBase (cùng ConditionObject 0x00000007c08a3b10), một worker duy nhất đang ghi file NFS.',
    'Giải thích đúng cơ chế mặc định của Logback AsyncAppender: queueSize 256, discardingThreshold 20% chỉ bỏ TRACE/DEBUG/INFO, WARN/ERROR không bị bỏ, neverBlock=false nên put chặn khi đầy.',
    'Định lượng: sinh ~5200 event WARN/ERROR/s vs worker ~340 event/s (immediateFlush + NFS), giải thích vì sao email và health check cùng chết (dùng chung 200 thread Tomcat).',
    'Đề xuất sửa có đánh đổi: neverBlock=true (chấp nhận mất log), giảm log stack trace/rate-limit, circuit breaker cho SMS, log ra stdout/đĩa local thay vì NFS, metric event bị bỏ.'
  ],
  tags: ['logback', 'async-appender', 'logging', 'blocking-queue', 'jstack', 'nfs']
},
{
  id: 'lab-thread-008',
  category: 'thread',
  title: 'Tỷ giá đứng hình 12 giây mỗi giờ: ReadWriteLock và một writer đứng chờ',
  level: 'lead',
  scenario: `**Bối cảnh:** **PayVN FX** (Spring Boot 3.4, Java 21) cung cấp tỷ giá cho mọi giao dịch ngoại tệ, ~2 500 req/s qua {{GET /fx/rate}}. Bảng tỷ giá 180 cặp tiền nằm trong {{RateTable}}, bảo vệ bằng {{ReentrantReadWriteLock}} (mặc định non-fair) với lý do "đọc nhiều ghi ít, read lock cho đọc song song". Job {{fx-refresh}} cập nhật bảng mỗi 30 giây. Tháng này đội BI thêm endpoint {{GET /fx/export}} xuất snapshot CSV kèm lịch sử, công cụ BI gọi vào **phút 15 mỗi giờ**.

**Triệu chứng:** Từ ngày 25/10/2026, đúng khoảng **hh:15:30 → hh:15:42** mỗi giờ, p99 của {{/fx/rate}} vọt từ 4ms lên **11,8 giây**, thanh toán ngoại tệ timeout hàng loạt. CPU thấp, không GC dài, không lỗi DB. Team tranh cãi: "read lock là chia sẻ, export chỉ đọc thì sao chặn được ai?"

**Dữ liệu thu thập:** Log ứng dụng quanh 10:15, {{jcmd 1 Thread.print -l}} lúc 10:15:36 và code {{RateTable}}.`,
  artifacts: [
    {
      name: 'app-log-10-15.txt',
      lang: 'text',
      content: `2026-10-25T10:14:30.002+07:00  INFO 1 --- [   fx-refresh-1] vn.pay.fx.RateRefresher     : refresh start source=reuters
2026-10-25T10:14:30.041+07:00  INFO 1 --- [   fx-refresh-1] vn.pay.fx.RateRefresher     : refresh applied pairs=180 waitedForLock=0ms
2026-10-25T10:15:00.003+07:00  INFO 1 --- [   fx-refresh-1] vn.pay.fx.RateRefresher     : refresh start source=reuters
2026-10-25T10:15:00.044+07:00  INFO 1 --- [   fx-refresh-1] vn.pay.fx.RateRefresher     : refresh applied pairs=180 waitedForLock=0ms
2026-10-25T10:15:02.118+07:00  INFO 1 --- [nio-8080-exec-3] vn.pay.fx.ExportController  : export snapshot start pairs=180 client=bi-reporter
2026-10-25T10:15:30.001+07:00  INFO 1 --- [   fx-refresh-1] vn.pay.fx.RateRefresher     : refresh start source=reuters
2026-10-25T10:15:30.044+07:00  INFO 1 --- [   fx-refresh-1] vn.pay.fx.RateRefresher     : fetched 180 rates in 43ms, acquiring write lock
2026-10-25T10:15:33.051+07:00  WARN 1 --- [io-8080-exec-212] vn.pay.fx.RateController    : slow rate lookup pair=USD/VND elapsed=3007ms
2026-10-25T10:15:38.660+07:00  WARN 1 --- [io-8080-exec-187] vn.pay.fx.RateController    : slow rate lookup pair=EUR/VND elapsed=8612ms
2026-10-25T10:15:41.733+07:00  INFO 1 --- [nio-8080-exec-3] vn.pay.fx.ExportController  : export snapshot done pairs=180 elapsed=39615ms
2026-10-25T10:15:41.734+07:00  INFO 1 --- [   fx-refresh-1] vn.pay.fx.RateRefresher     : refresh applied pairs=180 waitedForLock=11690ms
2026-10-25T10:15:41.736+07:00  WARN 1 --- [io-8080-exec-150] vn.pay.fx.RateController    : slow rate lookup pair=JPY/VND elapsed=11688ms
2026-10-25T10:16:00.002+07:00  INFO 1 --- [   fx-refresh-1] vn.pay.fx.RateRefresher     : refresh start source=reuters
2026-10-25T10:16:00.040+07:00  INFO 1 --- [   fx-refresh-1] vn.pay.fx.RateRefresher     : refresh applied pairs=180 waitedForLock=0ms
# p99 /fx/rate theo phút: 10:14 = 4 ms, 10:15 = 11 812 ms, 10:16 = 5 ms
# Export 10:15:02 -> 10:15:41 KHÔNG làm chậm /fx/rate trong 28 giây đầu (10:15:02 -> 10:15:30).`
    },
    {
      name: 'thread-print-fx-10-15-36.txt',
      lang: 'text',
      content: `1:
2026-10-25 10:15:36
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"http-nio-8080-exec-3" #64 [2210] daemon prio=5 os_prio=0 cpu=6120.88ms elapsed=87012.45s tid=0x00007f80b42c1000 nid=2210 runnable  [0x00007f8071ffc000]
   java.lang.Thread.State: RUNNABLE
        at sun.nio.ch.Net.poll(java.base@21.0.4/Native Method)
        at sun.nio.ch.NioSocketImpl.park(java.base@21.0.4/NioSocketImpl.java:191)
        at sun.nio.ch.NioSocketImpl.timedRead(java.base@21.0.4/NioSocketImpl.java:280)
        at sun.nio.ch.NioSocketImpl.implRead(java.base@21.0.4/NioSocketImpl.java:304)
        at sun.nio.ch.NioSocketImpl.read(java.base@21.0.4/NioSocketImpl.java:346)
        at sun.nio.ch.NioSocketImpl$1.read(java.base@21.0.4/NioSocketImpl.java:796)
        at java.net.Socket$SocketInputStream.read(java.base@21.0.4/Socket.java:1099)
        at java.io.BufferedInputStream.fill(java.base@21.0.4/BufferedInputStream.java:291)
        at java.io.BufferedInputStream.read1(java.base@21.0.4/BufferedInputStream.java:347)
        at java.io.BufferedInputStream.implRead(java.base@21.0.4/BufferedInputStream.java:420)
        at java.io.BufferedInputStream.read(java.base@21.0.4/BufferedInputStream.java:399)
        at sun.net.www.http.HttpClient.parseHTTPHeader(java.base@21.0.4/HttpClient.java:827)
        at sun.net.www.http.HttpClient.parseHTTP(java.base@21.0.4/HttpClient.java:759)
        at sun.net.www.protocol.http.HttpURLConnection.getInputStream0(java.base@21.0.4/HttpURLConnection.java:1690)
        at sun.net.www.protocol.http.HttpURLConnection.getInputStream(java.base@21.0.4/HttpURLConnection.java:1599)
        at java.net.HttpURLConnection.getResponseCode(java.base@21.0.4/HttpURLConnection.java:531)
        at org.springframework.http.client.SimpleClientHttpResponse.getStatusCode(SimpleClientHttpResponse.java:58)
        at org.springframework.web.client.DefaultRestClient$DefaultResponseSpec.body(DefaultRestClient.java:731)
        at vn.pay.fx.history.HistoryClient.fetch(HistoryClient.java:52)
        at vn.pay.fx.RateTable.exportSnapshot(RateTable.java:64)
        at vn.pay.fx.ExportController.export(ExportController.java:29)

   Locked ownable synchronizers:
        - <0x00000007a91f0d40> (a org.apache.tomcat.util.threads.ThreadPoolExecutor$Worker)

"fx-refresh-1" #41 [2187] prio=5 os_prio=0 cpu=1840.31ms elapsed=87015.02s tid=0x00007f80b4211000 nid=2187 waiting on condition  [0x00007f80740fe000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x00000007b3a01c88> (a java.util.concurrent.locks.ReentrantReadWriteLock$NonfairSync)
        at java.util.concurrent.locks.LockSupport.park(java.base@21.0.4/LockSupport.java:221)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer.acquire(java.base@21.0.4/AbstractQueuedSynchronizer.java:754)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer.acquire(java.base@21.0.4/AbstractQueuedSynchronizer.java:990)
        at java.util.concurrent.locks.ReentrantReadWriteLock$WriteLock.lock(java.base@21.0.4/ReentrantReadWriteLock.java:959)
        at vn.pay.fx.RateTable.refresh(RateTable.java:51)
        at vn.pay.fx.RateRefresher.run(RateRefresher.java:38)
        at java.util.concurrent.Executors$RunnableAdapter.call(java.base@21.0.4/Executors.java:572)
        at java.util.concurrent.FutureTask.runAndReset(java.base@21.0.4/FutureTask.java:358)
        at java.util.concurrent.ScheduledThreadPoolExecutor$ScheduledFutureTask.run(java.base@21.0.4/ScheduledThreadPoolExecutor.java:305)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(java.base@21.0.4/ThreadPoolExecutor.java:1144)
        at java.util.concurrent.ThreadPoolExecutor$Worker.run(java.base@21.0.4/ThreadPoolExecutor.java:642)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

   Locked ownable synchronizers:
        - <0x00000007a90b2e18> (a java.util.concurrent.ThreadPoolExecutor$Worker)

"http-nio-8080-exec-187" #248 [2394] daemon prio=5 os_prio=0 cpu=4410.07ms elapsed=87001.10s tid=0x00007f80b4c02000 nid=2394 waiting on condition  [0x00007f8052efd000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x00000007b3a01c88> (a java.util.concurrent.locks.ReentrantReadWriteLock$NonfairSync)
        at java.util.concurrent.locks.LockSupport.park(java.base@21.0.4/LockSupport.java:221)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer.acquire(java.base@21.0.4/AbstractQueuedSynchronizer.java:754)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer.acquireShared(java.base@21.0.4/AbstractQueuedSynchronizer.java:1086)
        at java.util.concurrent.locks.ReentrantReadWriteLock$ReadLock.lock(java.base@21.0.4/ReentrantReadWriteLock.java:739)
        at vn.pay.fx.RateTable.get(RateTable.java:41)
        at vn.pay.fx.RateController.rate(RateController.java:27)

   Locked ownable synchronizers:
        - <0x00000007a9a3c650> (a org.apache.tomcat.util.threads.ThreadPoolExecutor$Worker)

"http-nio-8080-exec-212" #273 [2419] daemon prio=5 os_prio=0 cpu=4388.52ms elapsed=87000.96s tid=0x00007f80b4c4a000 nid=2419 waiting on condition  [0x00007f8051af8000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x00000007b3a01c88> (a java.util.concurrent.locks.ReentrantReadWriteLock$NonfairSync)
        at java.util.concurrent.locks.LockSupport.park(java.base@21.0.4/LockSupport.java:221)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer.acquire(java.base@21.0.4/AbstractQueuedSynchronizer.java:754)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer.acquireShared(java.base@21.0.4/AbstractQueuedSynchronizer.java:1086)
        at java.util.concurrent.locks.ReentrantReadWriteLock$ReadLock.lock(java.base@21.0.4/ReentrantReadWriteLock.java:739)
        at vn.pay.fx.RateTable.get(RateTable.java:41)
        at vn.pay.fx.RateController.rate(RateController.java:27)

   Locked ownable synchronizers:
        - <0x00000007a9a51288> (a org.apache.tomcat.util.threads.ThreadPoolExecutor$Worker)

# Ghi chú on-call:
#   grep -c 'parking to wait for  <0x00000007b3a01c88>' td.txt                 -> 172
#   trong đó WriteLock.lock: 1 (fx-refresh-1), ReadLock.lock: 171 (http-nio-8080-exec-*)
#   KHÔNG thread nào liệt kê <0x00000007b3a01c88> trong "Locked ownable synchronizers".
#   Thread duy nhất đang chạy trong RateTable: http-nio-8080-exec-3 (exportSnapshot dòng 64).`
    },
    {
      name: 'RateTable.java',
      lang: 'java',
      content: `public class RateTable {                                              // dòng 30
    private final ReentrantReadWriteLock rw = new ReentrantReadWriteLock(); // non-fair
    private final Map<String, Rate> rates = new HashMap<>();
    private final HistoryClient historyClient;

    public Rate get(String pair) {                                        // dòng 38, ~2500 lần/s
        // ...
        rw.readLock().lock();                                             // dòng 41
        try { return rates.get(pair); }
        finally { rw.readLock().unlock(); }
    }

    public void refresh(Map<String, Rate> fresh) {                        // mỗi 30 giây
        rw.writeLock().lock();                                            // dòng 51
        try { rates.clear(); rates.putAll(fresh); }
        finally { rw.writeLock().unlock(); }
    }

    public void exportSnapshot(Writer out) throws IOException {           // BI gọi phút 15 mỗi giờ
        rw.readLock().lock();                         // "chỉ đọc thôi, read lock là chia sẻ"
        try {
            for (Map.Entry<String, Rate> e : rates.entrySet()) {
                History h = historyClient.fetch(e.getKey());              // dòng 64: HTTP ~220 ms/cặp
                out.write(csvLine(e.getKey(), e.getValue(), h));
            }
        } finally { rw.readLock().unlock(); }
    }
}`
    }
  ],
  questions: [
    'Export chỉ cầm read lock, vậy vì sao các request đọc tỷ giá (cũng chỉ cần read lock) lại bị chặn? Giải thích cơ chế của ReentrantReadWriteLock non-fair và dựng lại timeline từ log.',
    'Vì sao trong dump không thread nào "giữ" lock 0x00000007b3a01c88? Làm sao bạn suy ra ai đang giữ nó?',
    'Đề xuất thiết kế lại RateTable (ít nhất 2 phương án) và so sánh trade-off. Với vai trò lead, bạn sẽ đặt quy tắc gì cho team?'
  ],
  hints: [
    'Chú ý thời điểm: export bắt đầu 10:15:02 nhưng /fx/rate chỉ chậm từ 10:15:30 — đúng lúc fx-refresh-1 xin write lock. Chuyện gì thay đổi khi có một writer đứng chờ?',
    'Trong ReentrantReadWriteLock non-fair, reader mới sẽ tự chặn nếu thread đứng đầu hàng chờ là một writer (cơ chế chống writer bị đói). Writer lại đang chờ reader cũ — export — nhả lock.',
    'jstack chỉ liệt kê ownable synchronizer được giữ ở chế độ độc quyền (exclusive owner). Read lock là chia sẻ nên không hiện; phải suy ra từ stack: thread nào đang ở bên trong exportSnapshot sau lệnh readLock().lock()?'
  ],
  answer: `**Tóm tắt:** Export giữ **read lock suốt ~40 giây** vì gọi HTTP lấy lịch sử cho 180 cặp tiền **bên trong** vùng khoá. Lúc 10:15:30, {{fx-refresh-1}} xin **write lock** và phải đứng chờ export. Trong {{ReentrantReadWriteLock}}, khi đầu hàng chờ là một writer, **reader mới cũng phải xếp hàng sau writer** (để writer không bị đói). Kết quả: 171 request đọc tỷ giá bị chặn ~11,7 giây cho tới khi export xong. Sửa: không bao giờ làm IO trong vùng khoá; tốt hơn nữa là bỏ khoá cho reader bằng **immutable snapshot + volatile** (copy-on-write).

### Hiểu từ gốc: ReadWriteLock và luật "không cho writer bị đói"

Read-write lock có 2 loại vé: **vé đọc** (nhiều người cầm cùng lúc được) và **vé ghi** (chỉ một người, và lúc đó không ai được đọc). Nghe thì "đọc không bao giờ chặn đọc". Nhưng hãy tưởng tượng một phòng họp: người đọc ra vào liên tục, 2 500 lượt/giây. Nếu reader mới luôn được vào miễn là đang có reader khác bên trong, phòng **không bao giờ trống**, writer chờ mãi — gọi là **writer starvation**.

Để tránh vậy, {{ReentrantReadWriteLock}} (cả chế độ non-fair mặc định) có luật: reader mới gọi {{readLock().lock()}} sẽ **tự chặn nếu người đứng đầu hàng chờ là writer** (trong mã nguồn JDK: {{readerShouldBlock()}} → {{apparentlyFirstQueuedIsExclusive()}}). Nghĩa là một writer **đang chờ** sẽ "đóng cửa" với mọi reader mới, cho tới khi writer vào và ra xong. Writer thì lại chờ **tất cả reader cũ** nhả vé đọc.

~~~text
10:15:02  exec-3 (export) lấy READ lock ------------------------------+ giữ ~39,6 s
                                                                     |
10:15:02..10:15:30  reader /fx/rate vào/ra bình thường (đọc // đọc)  |  p99 4 ms
                                                                     |
10:15:30.044  fx-refresh-1 xin WRITE lock -> phải chờ export         |
              hàng chờ AQS: [WRITER fx-refresh-1]                    |
10:15:30+     reader mới thấy đầu hàng là WRITER -> tự xếp hàng sau  |
              hàng chờ: [WRITER][R exec-212][R exec-187]... 171 R    |
10:15:41.733  export nhả READ lock  <--------------------------------+
10:15:41.734  WRITER vào, cập nhật 180 cặp (vài µs), nhả
10:15:41.736  171 reader được đánh thức, trả kết quả (elapsed tới 11 688 ms)
~~~

Vậy **export một mình không chặn ai**; **writer đứng chờ** mới là "cửa chặn". Ghép 2 thứ lại: một reader chậm + một writer bình thường = mọi reader đều chậm. Vì export kéo dài 40 giây > chu kỳ refresh 30 giây, **mỗi lần export chắc chắn trùng một lần refresh**, nên sự cố lặp lại đúng hh:15:30 mỗi giờ.

### Vì sao dump không cho thấy ai giữ lock

Mục "Locked ownable synchronizers" của {{jstack -l}} / {{Thread.print -l}} chỉ liệt kê các {{AbstractOwnableSynchronizer}} mà thread là **chủ sở hữu độc quyền** ({{exclusiveOwnerThread}}) — ví dụ {{ReentrantLock}} hoặc write lock. **Read lock là chia sẻ**, AQS chỉ đếm số lượt đọc chứ không ghi tên từng người, nên **không bao giờ xuất hiện** ở đó. Đây là bẫy rất phổ biến: thấy 172 thread chờ một lock mà "không ai giữ".

Cách suy luận: tìm thread nào đang chạy **bên trong** đoạn code đã lấy read lock. Chỉ có {{http-nio-8080-exec-3}} đang ở {{RateTable.exportSnapshot(RateTable.java:64)}} — dòng 64 nằm sau {{rw.readLock().lock()}} và trước {{unlock()}}, tức nó đang giữ read lock trong lúc chờ socket ({{HttpURLConnection.getInputStream}} → {{NioSocketImpl.timedRead}}). Thread này RUNNABLE nhưng thực chất đang chờ mạng (native poll).

### Dẫn chứng từ artifact

- Log: export start 10:15:02.118, done 10:15:41.733 (39 615 ms ≈ 180 × 220 ms). Refresh 10:15:30.044 "acquiring write lock", applied 10:15:41.734 với {{waitedForLock=11690ms}}. Request chậm nhất 11 688 ms kết thúc 10:15:41.736 — 2 ms sau writer.
- 28 giây đầu của export (10:15:02 → 10:15:30) p99 bình thường: chứng minh read lock của export **không** chặn reader khi chưa có writer.
- Dump: 172 thread park trên cùng {{<0x00000007b3a01c88>}} ({{ReentrantReadWriteLock$NonfairSync}}): 1 ở {{WriteLock.lock}} ({{RateTable.refresh}} dòng 51), 171 ở {{ReadLock.lock}} ({{RateTable.get}} dòng 41).
- Không thread nào liệt kê {{0x00000007b3a01c88}} trong ownable synchronizers → chủ đang giữ là reader (chia sẻ), khớp với exec-3 ở exportSnapshot dòng 64.

### Cách sửa

**Ngắn hạn:** đưa IO ra khỏi vùng khoá — copy bảng dưới read lock (180 phần tử, vài µs), nhả lock, rồi mới gọi HTTP:

~~~java
public void exportSnapshot(Writer out) throws IOException {
    Map<String, Rate> copy;
    rw.readLock().lock();
    try { copy = Map.copyOf(rates); }          // giữ lock vài micro giây
    finally { rw.readLock().unlock(); }
    for (var e : copy.entrySet()) {            // IO chậm nằm NGOÀI khoá
        out.write(csvLine(e.getKey(), e.getValue(), historyClient.fetch(e.getKey())));
    }
}
~~~

**Sửa gốc — reader không cần khoá (immutable snapshot):** dữ liệu ghi 30 giây/lần, đọc 2 500 lần/giây → mô hình copy-on-write là tự nhiên nhất:

~~~java
public class RateTable {
    private volatile Map<String, Rate> rates = Map.of();  // bảng bất biến
    public Rate get(String pair) { return rates.get(pair); } // không khoá, không chờ
    public void refresh(Map<String, Rate> fresh) {
        rates = Map.copyOf(fresh);   // tạo bảng mới, đổi tham chiếu trong 1 bước
    }                                // volatile đảm bảo reader thấy bảng hoàn chỉnh
    public Map<String, Rate> snapshot() { return rates; }   // export dùng snapshot
}
~~~

Reader đọc tham chiếu {{volatile}} rồi tra map bất biến: không có hàng chờ, không có writer starvation, không có reader starvation. Export lấy {{snapshot()}} và chậm bao lâu cũng không ảnh hưởng ai. Chú ý code cũ {{rates.clear(); rates.putAll(...)}} còn có rủi ro khác: nếu sau này ai đó bỏ khoá, reader có thể thấy bảng **rỗng** giữa clear và putAll.

### So sánh phương án

| Phương án | Reader chờ? | Phức tạp | Khi nào dùng |
|---|---|---|---|
| RRWL + IO trong khoá (hiện tại) | Có, khi có writer chờ | Thấp | Không bao giờ |
| RRWL, copy rồi IO ngoài khoá | Rất ngắn (µs) | Thấp | Dữ liệu lớn, cập nhật từng phần |
| Fair RRWL ({{new ReentrantReadWriteLock(true)}}) | Vẫn có — công bằng FIFO cũng xếp reader sau writer | Thấp | Không giải quyết vấn đề này |
| {{StampedLock}} optimistic read | Hầu như không | Cao, dễ sai, không reentrant | Hot path cực nóng, dữ liệu nhỏ |
| Immutable snapshot + volatile | Không bao giờ | Thấp | Đọc nhiều, ghi định kỳ toàn bộ (case này) |

Thêm một lưu ý: {{writeLock().tryLock(timeout)}} **không** cứu được vì writer vẫn vào hàng chờ trong lúc chờ timeout và vẫn chặn reader mới; chỉ {{tryLock()}} không tham số mới "chen ngang" mà không xếp hàng.

### Quy tắc cho team (góc nhìn lead)

1. **Không IO, không gọi service khác, không log nặng trong vùng khoá** — áp dụng cho {{synchronized}}, {{ReentrantLock}}, read lock, cả lock phân tán.
2. Dữ liệu "đọc nhiều, ghi định kỳ" → mặc định dùng immutable snapshot; chỉ dùng RRWL khi có lý do đo được.
3. Mọi endpoint mới (như export của BI) phải được review về tài nguyên dùng chung mà nó chạm vào, không chỉ về logic.
4. Đo **thời gian giữ khoá** (timer quanh vùng khoá hoặc JFR {{jdk.ThreadPark}}) và alert khi vượt ngưỡng.

### Lỗi hay gặp

- Tin rằng "read lock không bao giờ chặn read lock". Đúng khi không có writer chờ; sai khi có.
- Đổi sang fair mode để "công bằng hơn" — fair mode còn chặt hơn, reader cũng xếp hàng FIFO sau writer.
- Đọc dump thấy không ai giữ lock rồi nghi "bug JVM" hoặc "lost wakeup"; thực ra là read lock không hiện owner.
- Chỉ nhìn thread đang BLOCKED/WAITING mà bỏ qua thread RUNNABLE ở socket read — chính nó là thủ phạm.

### Trả lời miệng 1 phút

"Export của BI giữ read lock 40 giây vì gọi HTTP cho 180 cặp tiền bên trong vùng khoá. Bản thân việc đó không chặn reader, bằng chứng là 28 giây đầu p99 bình thường. Nhưng lúc 10:15:30 job refresh xin write lock và phải chờ export; trong ReentrantReadWriteLock, khi đầu hàng chờ là writer thì reader mới cũng phải xếp sau để writer không bị đói, nên 171 request đọc tỷ giá kẹt 11,7 giây. Dump không cho thấy ai giữ lock vì read lock là chia sẻ, phải suy ra từ thread đang ở exportSnapshot dòng 64. Tôi sửa bằng cách đưa IO ra ngoài khoá ngay, và dài hạn đổi sang immutable map với tham chiếu volatile để reader không cần khoá."

> Senior tip: Khi thấy {{ReentrantReadWriteLock}} trong code review, tôi hỏi "tỉ lệ đọc/ghi và thời gian giữ khoá dài nhất là bao nhiêu?". Phần lớn trường hợp đọc nhiều, ghi theo lô thì copy-on-write với {{volatile}} vừa đơn giản vừa nhanh hơn — {{get}} chỉ còn một lần đọc volatile và một lần tra map, không có CAS trên bộ đếm reader (với 2 500 req/s trên nhiều core, CAS trên một biến chung cũng gây cache-line contention). RRWL chỉ đáng dùng khi dữ liệu quá lớn để copy và cập nhật từng phần.`,
  rubric: [
    'Giải thích đúng cơ chế: export giữ read lock lâu do IO trong vùng khoá; writer fx-refresh xin write lock và chờ; reader mới tự chặn vì đầu hàng chờ là writer (chống writer starvation, áp dụng cả non-fair) nên 171 request bị chặn.',
    'Dựng đúng timeline từ log: export 10:15:02–10:15:41.733 (39615ms), 28 giây đầu không chậm, writer chờ từ 10:15:30.044 với waitedForLock=11690ms, request chậm nhất 11688ms kết thúc ngay sau writer; lặp mỗi giờ vì export 40s > chu kỳ 30s.',
    'Giải thích vì sao không thread nào hiện là chủ lock 0x00000007b3a01c88 (read lock chia sẻ không có exclusive owner) và suy ra chủ là exec-3 ở exportSnapshot dòng 64.',
    'Đề xuất sửa: copy rồi IO ngoài khoá (ngắn hạn), immutable snapshot + volatile (dài hạn), so sánh với fair mode/StampedLock/tryLock, kèm quy tắc team (không IO trong khoá, đo thời gian giữ khoá).'
  ],
  tags: ['readwritelock', 'lock-contention', 'writer-starvation', 'jstack', 'copy-on-write', 'aqs']
},
{
  id: 'lab-thread-009',
  category: 'thread',
  title: 'Chuyển sang virtual thread nhưng API tra cứu vẫn nghẽn: pinning vì synchronized bọc JDBC',
  level: 'senior',
  scenario: `**Bối cảnh:** **FinOne Lookup** (Spring Boot 3.3, Java 21, PostgreSQL 15, HikariCP) là dịch vụ tra cứu hồ sơ khách hàng. Trước đây Tomcat dùng 200 platform thread (thread hệ điều hành — mỗi thread là một "công nhân" thật của OS, tốn ~1MB bộ nhớ stack và chi phí chuyển ngữ cảnh khi OS đổi qua đổi lại). Khi tải tăng, request phải xếp hàng chờ thread rảnh.

**Thay đổi:** Team bật {{spring.threads.virtual.enabled=true}} để dùng **virtual thread** (thread ảo của JVM, rất nhẹ — vài KB, JVM tự lên lịch hàng triệu cái trên một số ít thread OS gọi là **carrier thread**). Kỳ vọng: khi một virtual thread chờ I/O (gọi DB, gọi HTTP) nó sẽ "nhường" carrier cho virtual thread khác chạy, nên throughput tăng mạnh.

**Triệu chứng:** Sau deploy, throughput **không tăng**, thậm chí giảm nhẹ: trước 820 req/s, sau **790 req/s**; p99 từ 95ms lên **640ms**. CPU pod 2 vCPU chỉ ~40%. Không lỗi DB, không deadlock. Điều kỳ lạ: thread dump kiểu cũ gần như không thấy request nào đang chạy.

**Dữ liệu thu thập:**
- Chạy {{jcmd 1 Thread.dump_to_file -format=text /tmp/vt-dump.txt}} (định dạng text của JDK 21 liệt kê cả virtual thread, khác {{Thread.print}} thường chỉ thấy platform thread).
- Bật {{-Djdk.tracePinnedThreads=full}} trên pod canary (tùy chọn JDK 21–23, in stack khi virtual thread bị **pin** — bị "ghim" vào carrier, không nhường được).
- Số liệu Prometheus trước/sau deploy (cùng tải 800 req/s).`,
  artifacts: [
    {
      name: 'metrics-before-after.txt',
      lang: 'text',
      content: `# Cùng tải đầu vào: 800 req/s, pod 2 vCPU, HikariCP maximumPoolSize=30
# BEFORE (platform threads, Tomcat max 200)
2026-10-28 09:00-09:10 window: rps=798, p50=42ms, p95=78ms, p99=95ms, cpu=62%, tomcat_busy=140/200
HikariPool-1: active=22, idle=8, pending=0

# AFTER (virtual threads enabled)
2026-10-28 10:00-10:10 window: rps=790, p50=180ms, p95=510ms, p99=640ms, cpu=40%, hikari_pending_avg=0
HikariPool-1: active=28, idle=2, pending=0

# Ghi chú on-call: DB query trung bình 35ms (không đổi). Không có request nào chờ connection pool.
# Carrier threads (ForkJoinPool common) đang chạy: 2 (xem vt-dump.txt worker-1/worker-2; mặc định pool là availableProcessors - 1, pinning khiến pool bù đắp thêm carrier).`
    },
    {
      name: 'trace-pinned.log',
      lang: 'text',
      content: `2026-10-28T10:03:12.441+07:00  INFO 1 --- [lookup-vt] v.f.lookup.CustomerLookupService : lookup customerId=C-884102
Thread[#812,VirtualThread[#812]/runnable@ForkJoinPool-1-worker-1,5,CarrierThreads]
    java.base/java.lang.VirtualThread$VThreadContinuation.onPinned(VirtualThread.java:183)
    java.base/jdk.internal.vm.Continuation.onPinned0(Continuation.java:393)
    java.base/java.lang.VirtualThread.park(VirtualThread.java:621)
    java.base/java.lang.System$2.parkVirtualThread(System.java:2652)
    java.base/jdk.internal.misc.VirtualThreads.park(VirtualThreads.java:67)
    java.base/java.util.concurrent.locks.LockSupport.park(LockSupport.java:369)
    java.base/sun.nio.ch.Poller.poll(Poller.java:102)
    java.base/sun.nio.ch.SocketChannelImpl.implRead(SocketChannelImpl.java:428)
    java.base/sun.nio.ch.SocketChannelImpl.read(SocketChannelImpl.java:489)
    java.base/org.postgresql.core.VisibleBufferedInputStream.readMore(VisibleBufferedInputStream.java:161)
    java.base/org.postgresql.core.VisibleBufferedInputStream.ensureBytes(VisibleBufferedInputStream.java:128)
    java.base/org.postgresql.core.VisibleBufferedInputStream.ensureBytes(VisibleBufferedInputStream.java:113)
    java.base/org.postgresql.core.VisibleBufferedInputStream.read(VisibleBufferedInputStream.java:73)
    java.base/org.postgresql.core.PGStream.receiveChar(PGStream.java:467)
    java.base/org.postgresql.core.v3.QueryExecutorImpl.processResults(QueryExecutorImpl.java:2155)
    java.base/org.postgresql.core.v3.QueryExecutorImpl.execute(QueryExecutorImpl.java:372)
    java.base/org.postgresql.jdbc.PgStatement.executeInternal(PgStatement.java:498)
    java.base/org.postgresql.jdbc.PgPreparedStatement.executeWithFlags(PgPreparedStatement.java:164)
    java.base/org.postgresql.jdbc.PgPreparedStatement.executeQuery(PgPreparedStatement.java:114)
    com.zaxxer.hikari.pool.ProxyPreparedStatement.executeQuery(ProxyPreparedStatement.java:52)
    com.zaxxer.hikari.pool.HikariProxyPreparedStatement.executeQuery(HikariProxyPreparedStatement.java)
    vn.finone.lookup.CustomerRepository.findById(CustomerRepository.java:37) <== monitors:1
    vn.finone.lookup.CustomerLookupService.lookup(CustomerLookupService.java:29) <== monitors:1
    java.base/java.lang.VirtualThread.run(VirtualThread.java:309)

# jdk.tracePinnedThreads in stack khi virtual thread bị pin (mỗi sự kiện pin;
# các request sau cùng stack thường không in lại).`
    },
    {
      name: 'vt-dump.txt',
      lang: 'text',
      content: `# jcmd 1 Thread.dump_to_file -format=text /tmp/vt-dump.txt
# 2026-10-28 10:03:18 +07:00  OpenJDK 64-Bit Server VM 21.0.4+7-LTS
# Lược trích: 2 carrier (worker) + một phần virtual thread đang pin

"ForkJoinPool-1-worker-1" #29 [0x3f] daemon prio=5 os_prio=0 cpu=183412.00ms elapsed=612.44s tid=0x00007f2c64002800 nid=0x3f runnable  [0x00007f2c5c6fd000]
   java.lang.Thread.State: RUNNABLE
   Carrying virtual thread #812
        at java.base@21.0.4/sun.nio.ch.SocketChannelImpl.implRead(SocketChannelImpl.java:428)
        at java.base@21.0.4/sun.nio.ch.SocketChannelImpl.read(SocketChannelImpl.java:489)
        at org.postgresql.core.VisibleBufferedInputStream.readMore(VisibleBufferedInputStream.java:161)
        at org.postgresql.core.PGStream.receiveChar(PGStream.java:467)
        at org.postgresql.core.v3.QueryExecutorImpl.processResults(QueryExecutorImpl.java:2155)
        at org.postgresql.core.v3.QueryExecutorImpl.execute(QueryExecutorImpl.java:372)
        at org.postgresql.jdbc.PgPreparedStatement.executeQuery(PgPreparedStatement.java:114)
        at com.zaxxer.hikari.pool.HikariProxyPreparedStatement.executeQuery(HikariProxyPreparedStatement.java)
        at vn.finone.lookup.CustomerRepository.findById(CustomerRepository.java:37)
        - locked <0x000000070f2a1c40> (a vn.finone.lookup.CustomerRepository)
        at vn.finone.lookup.CustomerLookupService.lookup(CustomerLookupService.java:29)
        - locked <0x000000070f2a4e10> (a vn.finone.lookup.CustomerLookupService)

"ForkJoinPool-1-worker-2" #30 [0x40] daemon prio=5 os_prio=0 cpu=179880.55ms elapsed=612.44s tid=0x00007f2c64004c00 nid=0x40 runnable  [0x00007f2c5c5fc000]
   java.lang.Thread.State: RUNNABLE
   Carrying virtual thread #819
        at java.base@21.0.4/sun.nio.ch.SocketChannelImpl.implRead(SocketChannelImpl.java:428)
        at java.base@21.0.4/sun.nio.ch.SocketChannelImpl.read(SocketChannelImpl.java:489)
        at org.postgresql.core.VisibleBufferedInputStream.readMore(VisibleBufferedInputStream.java:161)
        at org.postgresql.core.PGStream.receiveChar(PGStream.java:467)
        at org.postgresql.core.v3.QueryExecutorImpl.processResults(QueryExecutorImpl.java:2155)
        at org.postgresql.jdbc.PgPreparedStatement.executeQuery(PgPreparedStatement.java:114)
        at com.zaxxer.hikari.pool.HikariProxyPreparedStatement.executeQuery(HikariProxyPreparedStatement.java)
        at vn.finone.lookup.CustomerRepository.findById(CustomerRepository.java:37)
        - locked <0x000000070f2a1c90> (a vn.finone.lookup.CustomerRepository)
        at vn.finone.lookup.CustomerLookupService.lookup(CustomerLookupService.java:29)
        - locked <0x000000070f2a4e88> (a vn.finone.lookup.CustomerLookupService)

# --- Virtual threads (không có carrier, đang chờ được mount) ---
#417 "" virtual WAITING 2026-10-28T10:03:17.992
      java.base/java.lang.VirtualThread.park(VirtualThread.java:592)
      java.base/java.util.concurrent.locks.LockSupport.park(LockSupport.java:369)
      vn.finone.lookup.CustomerRepository.findById(CustomerRepository.java:37)
#418 "" virtual WAITING 2026-10-28T10:03:17.993
      java.base/java.lang.VirtualThread.park(VirtualThread.java:592)
      java.base/java.util.concurrent.locks.LockSupport.park(LockSupport.java:369)
      vn.finone.lookup.CustomerLookupService.lookup(CustomerLookupService.java:29)
#419 "" virtual WAITING 2026-10-28T10:03:17.994
      java.base/java.lang.VirtualThread.park(VirtualThread.java:592)
      java.base/java.util.concurrent.locks.LockSupport.park(LockSupport.java:369)
      vn.finone.lookup.CustomerRepository.findById(CustomerRepository.java:37)
# ... (lược bớt) ...
# Tổng trong file: 214 virtual thread WAITING (chờ carrier/monitor), 2 virtual thread đang chạy (mỗi cái pin 1 carrier).`
    }
  ],
  questions: [
    'Vì sao bật virtual thread mà throughput không tăng, p99 còn tăng? Giải thích cơ chế "pinning" và dẫn chứng từ artifact.',
    'Hai carrier thread đang làm gì và vì sao 214 virtual thread kia phải chờ? Phân biệt "chờ I/O bình thường" với "bị pin".',
    'Bạn sẽ sửa thế nào (ngắn hạn và dài hạn)? Nêu cách phát hiện pinning trong CI/production.'
  ],
  hints: [
    'Nhìn {{trace-pinned.log}}: dòng {{<== monitors:1}} nghĩa là gì? Khi virtual thread đang giữ monitor ({{synchronized}}) mà gặp thao tác blocking (đọc socket JDBC), nó có "nhường" carrier được không? Carrier thread là gì so với virtual thread?',
    'Nhìn {{vt-dump.txt}}: {{worker-1}} đang {{Carrying virtual thread #812}} và đọc socket DB nhưng vẫn hiện {{RUNNABLE}} và giữ {{locked <0x000000070f2a1c40>}}. Trong khi đó #417/#418/#419 là {{virtual WAITING}}. Có bao nhiêu carrier cho 216 request đang xử lý?',
    'So sánh 3 cách: bỏ {{synchronized}} đổi sang {{ReentrantLock}} (JDK 21+ không pin khi park trên {{ReentrantLock}}), thu hẹp vùng {{synchronized}} để không bao quanh JDBC, hoặc dùng semaphore giới hạn song song. Nhớ rằng pinning còn xảy ra trong native/foreign call — nhưng ở đây nguyên nhân là monitor.'
  ],
  answer: `**Tóm tắt:** Bật virtual thread không giúp vì code dùng {{synchronized}} bao quanh lời gọi JDBC (đọc dữ liệu từ PostgreSQL qua mạng). Khi virtual thread giữ monitor của {{synchronized}} rồi chờ I/O, nó bị **pin** (ghim) vào carrier thread — không nhường carrier cho thread khác. Chỉ có 2 carrier (2 vCPU) nên tối đa 2 request chạy thật sự cùng lúc, 214 request còn lại phải xếp hàng chờ monitor/carrier. Kết quả giống hệt 2 platform thread, nhưng tệ hơn vì overhead lên lịch virtual thread; vì vậy throughput ~790 req/s, p99 640ms, CPU chỉ 40%.

### Thuật ngữ nền (đọc trước)

- **Thread (luồng):** một "luồng thực thi" — chuỗi lệnh chạy nối tiếp. OS cho nhiều thread chạy xen kẽ.
- **Platform thread:** thread truyền thống, ánh xạ 1-1 với thread của hệ điều hành. Nặng (~1MB stack), tạo/chuyển ngữ cảnh tốn kém. Ví dụ đời thường: mỗi công nhân là một người thật, thuê thêm người rất tốn.
- **Virtual thread (Java 21):** thread ảo do JVM quản lý, rất nhẹ (vài KB). Hàng nghìn/một triệu virtual thread chạy trên một số ít **carrier thread** (thread OS thật, thường bằng số CPU). Khi virtual thread gặp thao tác chờ (I/O, sleep) nó *unmount* khỏi carrier để carrier chạy virtual thread khác — giống vài nhân viên thật luân phiên xử lý rất nhiều phiếu chờ.
- **Carrier thread:** thread OS đang "cõng" (carry) một virtual thread. Trong dump hiện là {{ForkJoinPool-1-worker-1}} và {{worker-2}} (2 carrier = 2 vCPU).
- **Monitor / synchronized:** {{synchronized}} lấy một "ổ khóa" (monitor) gắn với object. Chỉ một thread giữ monitor tại một thời điểm; thread khác phải chờ.
- **Pinning (ghim):** trạng thái virtual thread **không thể unmount** khỏi carrier trong khi đang thực hiện thao tác blocking. Carrier bị chiếm giữ, không chạy được virtual thread khác. Nguyên nhân phổ biến: (1) đang giữ monitor của {{synchronized}} rồi park/block, (2) đang ở trong native/foreign function (JNI, Panama).
- **JDBC:** API Java để chạy SQL qua kết nối mạng tới database (ở đây là PostgreSQL).

### Cơ chế pinning — vì sao virtual thread không nhường carrier

Khi mọi thứ thuận lợi, virtual thread gọi I/O (ví dụ đọc socket) → JVM gỡ nó khỏi carrier → carrier chạy thread khác → I/O xong thì mount lại. Nhưng nếu virtual thread **đang giữ monitor {{synchronized}}** ({{monitors:1}} trong trace) tại thời điểm đó, JVM **không dám** unmount: nếu nhường carrier, monitor vẫn bị giữ bởi virtual thread đang treo, và cơ chế {{synchronized}} (gắn với thread OS) sẽ rối loạn. Vì vậy JVM giữ nguyên virtual thread trên carrier — đó là **pinning**.

~~~text
Bình thường (không synchronized):           Khi pin (đang synchronized + I/O):
  VT-A chờ DB  -> unmount                   VT-A chờ DB  -> BỊ GHIM trên carrier-1
  carrier-1 chạy VT-B, VT-C...               carrier-1 đứng chờ socket (không làm gì khác)
  DB trả về    -> mount VT-A lại             VT-B, VT-C... xếp hàng chờ carrier/monitor
~~~

### Dẫn chứng từ artifact

**1) trace-pinned.log:** Stack cho thấy {{onPinned}} → {{park}} → {{SocketChannelImpl.implRead}} (đọc socket PostgreSQL). Hai dòng {{<== monitors:1}} tại {{CustomerRepository.findById}} (dòng 37) và {{CustomerLookupService.lookup}} (dòng 29) chứng minh virtual thread đang giữ 2 monitor {{synchronized}} đúng lúc chờ JDBC. Đây là bằng chứng trực tiếp của pinning.

**2) vt-dump.txt (jcmd Thread.dump_to_file -format=text):** Hai carrier {{worker-1}} (nid 0x3f) và {{worker-2}} (nid 0x40) đều ở {{java.lang.Thread.State: RUNNABLE}} nhưng thực ra đang **chờ socket DB** ({{implRead}}). Mỗi carrier ghi rõ {{Carrying virtual thread #812/#819}} và giữ {{locked <0x000000070f2a1c40>}} / {{<0x000000070f2a1c90>}}. Pod có 2 vCPU → đúng 2 carrier → đúng 2 request chạy đồng thời, phần còn lại bất lực.

**3) 214 virtual thread WAITING:** {{#417, #418, #419}} (và tổng 214) đều {{virtual WAITING}} tại {{VirtualThread.park}} từ {{CustomerRepository.findById}} / {{CustomerLookupService.lookup}}. Chúng không chờ DB — chúng chờ được mount lên carrier hoặc chờ monitor. Request đến liên tục nhưng không có carrier rảnh để chạy.

**4) Số liệu:** Trước (200 platform thread) có thể có ~140 thread bận, mỗi thread tự chờ I/O của nó trên thread OS riêng → 798 req/s. Sau (virtual thread) chỉ 2 carrier thật sự chạy, DB vẫn 35ms/query → tối đa ~57 req/s trên lý thuyết mỗi carrier nếu tuần tự, thực tế xen kẽ chút đỉnh nhưng vẫn ~790 req/s tổng là trần thấp, p99 vọt vì xếp hàng. CPU 40% vì 2 core bận chờ I/O nhưng nhìn tổng (bao gồm thời gian idle scheduling) thấp; quan trọng là **không có carrier rảnh**.

### Vì sao {{Thread.print}} thường không thấy gì?

{{jcmd 1 Thread.print}} (định dạng truyền thống) chủ yếu liệt kê **platform thread**. Virtual thread chỉ hiện đầy đủ với {{Thread.dump_to_file -format=text}} (JDK 21+) hoặc {{-format=json}}. Đây là bẫy chẩn đoán: "dump trống" không có nghĩa là không có request đang kẹt.

### So sánh: chờ I/O bình thường vs bị pin

| Tình huống | Virtual thread | Carrier | Hậu quả |
|---|---|---|---|
| Chờ I/O, **không** giữ {{synchronized}} | unmount, park | chạy VT khác | Đúng mục đích virtual thread |
| Chờ I/O, **đang giữ** {{synchronized}} (case này) | bị pin, park | đứng chờ I/O, không chạy VT khác | Carrier cạn kiệt, throughput sập |
| Chờ trên {{ReentrantLock.lock()}} (JDK 21+) | unmount, park | chạy VT khác | Không pin ({{ReentrantLock}} dùng {{LockSupport.park}} tương thích VT) |

### Cách sửa

**Ngắn hạn (an toàn, làm ngay):**
1. **Bỏ {{synchronized}} trên đường đi I/O**, thay bằng {{ReentrantLock}} hoặc thiết kế stateless để không cần khóa instance:
~~~java
public class CustomerRepository {
    // TRƯỚC: synchronized bọc cả JDBC -> pin
    public synchronized Customer findById(String id) { return jdbc.query(...); }
}
// SAU (chọn 1): bỏ synchronized nếu repository không giữ state chia sẻ cần bảo vệ
public class CustomerRepository {
    public Customer findById(String id) { return jdbc.query(...); } // JDBC + pool tự thread-safe
}
// SAU (chọn 2): nếu thực sự cần khóa, dùng ReentrantLock (không pin khi await/park)
public class CustomerRepository {
    private final ReentrantLock lock = new ReentrantLock();
    public Customer findById(String id) {
        lock.lock();
        try { return jdbc.query(...); } finally { lock.unlock(); }
    } // Lưu ý: vẫn giữ lock suốt I/O (chặn thread khác) nhưng KHÔNG pin carrier — khác biệt quan trọng
}
~~~
Lưu ý: {{ReentrantLock}} tránh pin nhưng vẫn giữ khóa trong lúc chờ DB, nên các virtual thread khác vào cùng repository vẫn phải chờ nhau — tốt hơn pinning (carrier được giải phóng) nhưng chưa tối ưu. Tốt nhất là **không khóa bao quanh I/O**.

2. **Thu hẹp vùng khóa:** nếu chỉ cần bảo vệ một đoạn cập nhật state nhỏ, khóa đúng đoạn đó, để JDBC nằm ngoài.
3. **Tạm thời quay lại platform thread** cho endpoint này (hoặc tắt virtual thread toàn cục) nếu chưa kịp sửa, để khôi phục SLA.

**Dài hạn:**
- Dùng JDBC driver / thư viện đã kiểm chứng với virtual thread; cấu hình pool hợp lý (virtual thread nhiều nhưng connection DB vẫn là tài nguyên hữu hạn).
- Quy ước code review: "đường đi có I/O không được nằm trong {{synchronized}}". Viết ArchUnit/kiểm tra tĩnh nếu có thể.
- Với thao tác cần giới hạn đồng thời (thay vì khóa), dùng {{Semaphore}} ({{acquire}} cũng tương thích virtual thread khi dùng đúng API).

### Phát hiện pinning trong CI/production

- **JDK 21–23:** chạy test tải với {{-Djdk.tracePinnedThreads=full}} (hoặc {{short}}). Bất kỳ dòng {{onPinned}} nào cũng là cảnh báo cần xử lý.
- **JDK 24+:** sự kiện JFR {{jdk.VirtualThreadPinned}} vẫn hữu ích; kết hợp {{jdk.VirtualThreadSubmitFailed}} và theo dõi độ dài hàng đợi carrier.
- **Production:** bật JFR profile liên tục, dashboard đếm {{jdk.VirtualThreadPinned}} theo endpoint/stack; alert khi > 0 ở đường nóng.
- **Unit/integration test:** chạy với {{-Djdk.tracePinnedThreads=full}} và fail test nếu stderr chứa {{onPinned}} (hoặc dùng JFR stream API).

### Bẫy hay gặp

- Nghĩ "bật virtual thread là xong" mà không rà {{synchronized}} trong code mình và thư viện (SDK cũ, driver cũ).
- Nhầm {{ReentrantLock}}: nó tránh pin nhưng nếu giữ lock suốt I/O vẫn gây tranh chấp logic — không phải đũa thần.
- Chỉ nhìn {{Thread.print}} thấy ít thread → kết luận "không có gì"; phải dùng {{Thread.dump_to_file -format=text}}.
- Tăng số connection pool để "chữa" p99: pool không phải nút thắt ở đây ({{pending=0}}), nút thắt là carrier bị pin.

> Senior tip: Virtual thread giải bài toán "ngàn tác vụ chờ I/O" (I/O-bound), không giải "khóa tranh chấp" hay "CPU-bound". Trước khi bật toàn cục, hãy chạy canary với {{-Djdk.tracePinnedThreads=full}} và JFR, soi cả dependency: một thư viện logging/metrics/SDK dùng {{synchronized}} quanh network call cũng đủ ghim carrier. Quy tắc vàng: {{synchronized}} chỉ bao quanh đoạn CPU thuần túy, rất ngắn; mọi thứ chạm I/O phải nằm ngoài monitor.`,
  rubric: [
    'Giải thích đúng cơ chế pinning: virtual thread giữ monitor {{synchronized}} (monitors:1) khi gặp blocking I/O JDBC thì không unmount khỏi carrier; carrier bị chiếm, 214 virtual thread xếp hàng. Dẫn chứng trace-pinned (onPinned, SocketChannelImpl.implRead, monitors:1 tại Repository:37/Service:29) và vt-dump (worker-1/2 Carrying #812/#819, locked 0x000000070f2a1c40/0x000000070f2a4e10).',
    'Giải thích vì sao throughput không tăng: chỉ 2 carrier đang chạy (pod 2 vCPU) phục vụ tuần tự ~2 request cùng lúc trong lúc chờ DB 35ms; Hikari pending=0 nên nút thắt không phải pool. Phân biệt chờ I/O không pin vs bị pin.',
    'Đề xuất sửa: bỏ/thu hẹp {{synchronized}} khỏi đường đi JDBC (ưu tiên), hoặc dùng {{ReentrantLock}} (tránh pin nhưng vẫn giữ lock logic), kèm lưu ý trade-off; cách phát hiện (tracePinnedThreads JDK21-23, JFR VirtualThreadPinned, dump dạng text).'
  ],
  tags: ['virtual-thread', 'pinning', 'synchronized', 'jdbc', 'jcmd', 'carrier-thread', 'java21']
},
{
  id: 'lab-thread-010',
  category: 'thread',
  title: 'parallelStream và supplyAsync không truyền executor: commonPool bị I/O chặn, cả hệ thống ì ạch',
  level: 'senior',
  scenario: `**Bối cảnh:** **ShopCore Pricing** (Spring Boot 3.3, Java 17, pod 8 vCPU) tính giá khuyến mãi cho giỏ hàng. Mỗi request gọi:
- {{CompletableFuture.supplyAsync(() -> taxClient.quote(...))}} để lấy thuế từ dịch vụ thuế (HTTP, ~300ms).
- {{cart.getItems().parallelStream().map(p -> inventoryClient.stock(p))}} để lấy tồn kho từng sản phẩm (HTTP, ~200ms/call).

Đội dev dùng {{supplyAsync}} và {{parallelStream}} vì "chạy song song cho nhanh" và không truyền {{Executor}} (dùng mặc định).

**Triệu chứng:** Lúc bình thường (ít request) latency ổn. Khi traffic tăng gấp đôi lúc **14:05 ngày 03/11/2026**, p99 của {{/pricing/quote}} tăng từ 420ms lên **18s**, nhưng CPU pod chỉ **11%** (gần như rảnh). Dịch vụ thuế và tồn kho upstream vẫn khỏe (p99 upstream < 250ms). Heap bình thường, không GC căng. Hết đợt traffic p99 tự hồi phục.

**Dữ liệu thu thập:** {{jstack <pid>}} lúc 14:08:30, số liệu latency/CPU, và log thread pool (không có pool tùy chỉnh nào được cấu hình).`,
  artifacts: [
    {
      name: 'metrics-14h.txt',
      lang: 'text',
      content: `# Pricing pod (8 vCPU), 2026-11-03
# 13:50-14:00 (baseline, ~120 req/s)
  /pricing/quote p50=180ms p95=350ms p99=420ms
  CPU avg=22%  loadavg=1.1  GC pause p99=12ms

# 14:05-14:10 (traffic spike, ~260 req/s)
  /pricing/quote p50=4200ms p95=14500ms p99=18000ms
  CPU avg=11%  loadavg=0.4  GC pause p99=14ms
  HikariPool active=3/20 pending=0   (DB gần như không dùng trong luồng pricing)

# Upstream (cùng thời điểm 14:05-14:10)
  tax-service      p99=210ms  2xx=99.9%
  inventory-service p99=240ms  2xx=99.8%

# JVM
  java.version=17.0.11  availableProcessors=8
  ForkJoinPool.commonPool() parallelism (mặc định) = availableProcessors - 1 = 7`
    },
    {
      name: 'jstack-pricing.txt',
      lang: 'text',
      content: `2026-11-03 14:08:30
Full thread dump OpenJDK 64-Bit Server VM (17.0.11+9 mixed mode, sharing):

"ForkJoinPool.commonPool-worker-1" #22 daemon prio=5 os_prio=0 cpu=8450.12ms elapsed=18320.44s tid=0x00007f1a901f4800 nid=0x5e runnable  [0x00007f1a74cfd000]
   java.lang.Thread.State: RUNNABLE
        at sun.nio.ch.Net.poll(java.base@17.0.11/Native Method)
        at sun.nio.ch.NioSocketImpl.park(java.base@17.0.11/NioSocketImpl.java:186)
        at sun.nio.ch.NioSocketImpl.timedRead(java.base@17.0.11/NioSocketImpl.java:290)
        at sun.nio.ch.NioSocketImpl.implRead(java.base@17.0.11/NioSocketImpl.java:314)
        at sun.nio.ch.NioSocketImpl.read(java.base@17.0.11/NioSocketImpl.java:355)
        at sun.nio.ch.NioSocketImpl$1.read(java.base@17.0.11/NioSocketImpl.java:808)
        at java.net.Socket$SocketInputStream.read(java.base@17.0.11/Socket.java:966)
        at java.io.BufferedInputStream.fill(java.base@17.0.11/BufferedInputStream.java:244)
        at java.io.BufferedInputStream.read1(java.base@17.0.11/BufferedInputStream.java:284)
        at java.io.BufferedInputStream.read(java.base@17.0.11/BufferedInputStream.java:343)
        at sun.net.www.http.HttpClient.parseHTTPHeader(java.base@17.0.11/HttpClient.java:826)
        at sun.net.www.http.HttpClient.parseHTTP(java.base@17.0.11/HttpClient.java:759)
        at sun.net.www.protocol.http.HttpURLConnection.getInputStream0(java.base@17.0.11/HttpURLConnection.java:1705)
        at sun.net.www.protocol.http.HttpURLConnection.getInputStream(java.base@17.0.11/HttpURLConnection.java:1614)
        at vn.shopcore.pricing.InventoryClient.stock(InventoryClient.java:54)
        at vn.shopcore.pricing.PricingService.lambda$quote$2(PricingService.java:71)
        at java.util.stream.ReferencePipeline$3$1.accept(java.base@17.0.11/ReferencePipeline.java:197)
        at java.util.ArrayList$ArrayListSpliterator.forEachRemaining(java.base@17.0.11/ArrayList.java:1625)
        at java.util.stream.AbstractPipeline.copyInto(java.base@17.0.11/AbstractPipeline.java:509)
        at java.util.stream.AbstractPipeline.wrapAndCopyInto(java.base@17.0.11/AbstractPipeline.java:499)
        at java.util.stream.ReduceOps$ReduceTask.doLeaf(java.base@17.0.11/ReduceOps.java:960)
        at java.util.stream.ReduceOps$ReduceTask.doLeaf(java.base@17.0.11/ReduceOps.java:934)
        at java.util.stream.AbstractTask.compute(java.base@17.0.11/AbstractTask.java:327)
        at java.util.concurrent.CountedCompleter.exec(java.base@17.0.11/CountedCompleter.java:754)
        at java.util.concurrent.ForkJoinTask.doExec(java.base@17.0.11/ForkJoinTask.java:373)
        at java.util.concurrent.ForkJoinPool$WorkQueue.topLevelExec(java.base@17.0.11/ForkJoinPool.java:1182)
        at java.util.concurrent.ForkJoinPool.scan(java.base@17.0.11/ForkJoinPool.java:1655)
        at java.util.concurrent.ForkJoinPool.runWorker(java.base@17.0.11/ForkJoinPool.java:1622)
        at java.util.concurrent.ForkJoinWorkerThread.run(java.base@17.0.11/ForkJoinWorkerThread.java:165)

"ForkJoinPool.commonPool-worker-2" #23 daemon prio=5 os_prio=0 cpu=8311.40ms elapsed=18320.44s tid=0x00007f1a901f6800 nid=0x5f runnable  [0x00007f1a74bfc000]
   java.lang.Thread.State: RUNNABLE
        at sun.nio.ch.Net.poll(java.base@17.0.11/Native Method)
        at sun.nio.ch.NioSocketImpl.park(java.base@17.0.11/NioSocketImpl.java:186)
        at sun.nio.ch.NioSocketImpl.implRead(java.base@17.0.11/NioSocketImpl.java:314)
        at sun.nio.ch.NioSocketImpl.read(java.base@17.0.11/NioSocketImpl.java:355)
        at java.net.Socket$SocketInputStream.read(java.base@17.0.11/Socket.java:966)
        at sun.net.www.http.HttpClient.parseHTTP(java.base@17.0.11/HttpClient.java:759)
        at sun.net.www.protocol.http.HttpURLConnection.getInputStream(java.base@17.0.11/HttpURLConnection.java:1614)
        at vn.shopcore.pricing.TaxClient.quote(TaxClient.java:48)
        at vn.shopcore.pricing.PricingService.lambda$quote$0(PricingService.java:58)
        at java.util.concurrent.CompletableFuture$AsyncSupply.run(java.base@17.0.11/CompletableFuture.java:1768)
        at java.util.concurrent.CompletableFuture$AsyncSupply.exec(java.base@17.0.11/CompletableFuture.java:1760)
        at java.util.concurrent.ForkJoinTask.doExec(java.base@17.0.11/ForkJoinTask.java:373)
        at java.util.concurrent.ForkJoinPool$WorkQueue.topLevelExec(java.base@17.0.11/ForkJoinPool.java:1182)
        at java.util.concurrent.ForkJoinPool.scan(java.base@17.0.11/ForkJoinPool.java:1655)
        at java.util.concurrent.ForkJoinPool.runWorker(java.base@17.0.11/ForkJoinPool.java:1622)
        at java.util.concurrent.ForkJoinWorkerThread.run(java.base@17.0.11/ForkJoinWorkerThread.java:165)

"ForkJoinPool.commonPool-worker-3" #24 daemon prio=5 os_prio=0 cpu=8299.01ms elapsed=18320.44s tid=0x00007f1a901f8800 nid=0x60 runnable  [0x00007f1a74afb000]
   java.lang.Thread.State: RUNNABLE
        at sun.nio.ch.Net.poll(java.base@17.0.11/Native Method)
        at sun.nio.ch.NioSocketImpl.implRead(java.base@17.0.11/NioSocketImpl.java:314)
        at java.net.Socket$SocketInputStream.read(java.base@17.0.11/Socket.java:966)
        at sun.net.www.protocol.http.HttpURLConnection.getInputStream(java.base@17.0.11/HttpURLConnection.java:1614)
        at vn.shopcore.pricing.InventoryClient.stock(InventoryClient.java:54)
        at vn.shopcore.pricing.PricingService.lambda$quote$2(PricingService.java:71)
        at java.util.stream.AbstractTask.compute(java.base@17.0.11/AbstractTask.java:327)
        at java.util.concurrent.ForkJoinPool.runWorker(java.base@17.0.11/ForkJoinPool.java:1622)
        at java.util.concurrent.ForkJoinWorkerThread.run(java.base@17.0.11/ForkJoinWorkerThread.java:165)

# ... worker-4, worker-5, worker-6, worker-7 có stack tương tự (đều Net.poll/read socket
# tới inventory-service:8080 hoặc tax-service:8080) ...
# Tổng: 7 thread ForkJoinPool.commonPool-worker-* , TẤT CẢ đều RUNNABLE nhưng đang chờ socket read.
# Không có worker nào rảnh. Tomcat request threads (http-nio-8080-exec-*) đang WAITING chờ future/stream hoàn thành.`
    },
    {
      name: 'PricingService.java',
      lang: 'text',
      content: `@Service
public class PricingService {
    private final TaxClient taxClient;           // gọi HTTP tới tax-service
    private final InventoryClient inventoryClient; // gọi HTTP tới inventory-service

    public Quote quote(Cart cart) {
        // (A) Không truyền executor -> chạy trên ForkJoinPool.commonPool()
        CompletableFuture<Tax> taxFuture =
            CompletableFuture.supplyAsync(() -> taxClient.quote(cart));

        // (B) parallelStream() cũng dùng ForkJoinPool.commonPool()
        List<Stock> stocks = cart.getItems().parallelStream()
            .map(item -> inventoryClient.stock(item.getSku()))  // HTTP blocking ~200ms
            .toList();

        Tax tax = taxFuture.join();   // Tomcat thread chờ ở đây
        return Quote.of(cart, stocks, tax);
    }
}`
    }
  ],
  questions: [
    'Vì sao CPU chỉ 11% mà latency p99 lại lên 18 giây? Giải thích ForkJoinPool.commonPool là gì, ai dùng chung nó, và cơ chế starvation (đói tài nguyên) ở đây.',
    'Tại sao upstream khỏe (p99 < 250ms) nhưng Pricing vẫn chậm? Dựa vào số liệu 7 worker và ~260 req/s để ước lượng nút thắt.',
    'Bạn sẽ sửa thế nào để cô lập I/O blocking khỏi commonPool? Nêu các cách và trade-off (thread pool riêng, virtual thread, bất đồng bộ thật sự).'
  ],
  hints: [
    'Đọc {{PricingService.java}}: {{supplyAsync(...)}} không có tham số thứ 2 chạy ở đâu? {{parallelStream()}} chạy ở đâu? Hai chỗ đó có dùng **chung** một pool không? Trong jstack có bao nhiêu worker và tất cả đang làm gì?',
    '{{ForkJoinPool.commonPool()}} mặc định có {{availableProcessors - 1}} thread = 7 (xem metrics). Mỗi worker đang {{RUNNABLE}} nhưng thực ra chờ {{Net.poll}} (đọc socket) — thread OS bị chiếm để đợi I/O, không tính toán. 7 "công nhân" đều đứng chờ mạng thì tác vụ mới (của request khác, hoặc thậm chí tác vụ khác trong JVM) xếp hàng ra sao?',
    'So sánh: (1) truyền {{Executor}} riêng cho {{supplyAsync(supplier, ioExecutor)}} và thay {{parallelStream}} bằng submit lên pool I/O; (2) dùng virtual thread executor (Java 21) cho tác vụ I/O; (3) dùng HTTP client bất đồng bộ thật sự (WebClient/non-blocking). Chú ý: pool I/O phải giới hạn để không làm quá tải upstream.'
  ],
  answer: `**Tóm tắt:** {{parallelStream()}} và {{CompletableFuture.supplyAsync(...)}} (không truyền {{Executor}}) đều dùng chung **{{ForkJoinPool.commonPool()}}** — một thread pool toàn JVM. Pool này mặc định chỉ có {{số_CPU - 1 = 7}} worker. Code lại dùng pool đó để gọi HTTP blocking (chờ mạng 200–300ms), nên cả 7 worker đều bị kẹt ở {{Net.poll}} (đọc socket). Khi traffic tăng, mọi tác vụ mới (kể cả của request khác) phải xếp hàng chờ 7 worker rảnh → p99 18s dù CPU chỉ 11% (thread đang "chờ", không tính toán). Upstream vẫn nhanh; nút thắt nằm ở chính service Pricing vì tự cạn kiệt worker.

### Thuật ngữ nền

- **Thread pool (bể luồng):** một nhóm thread tạo sẵn, tái dùng để chạy nhiều tác vụ. Tránh chi phí tạo thread mới liên tục. Ví dụ đời thường: 7 nhân viên phục vụ dùng chung cho cả quán — nếu cả 7 đều đứng chờ bếp (I/O), khách mới không ai tiếp.
- **{{ForkJoinPool.commonPool()}}:** thread pool dùng chung, chia sẻ **toàn bộ JVM**. Mặc định kích thước = {{Runtime.getRuntime().availableProcessors() - 1}} (ở đây 8 - 1 = 7). Bất kỳ ai trong process cũng có thể vô tình dùng nó.
- **{{parallelStream()}}:** chạy các phần tử của stream song song bằng {{commonPool}}.
- **{{CompletableFuture.supplyAsync(supplier)}}** (1 tham số): chạy {{supplier}} bất đồng bộ trên {{commonPool}}. Bản 2 tham số {{supplyAsync(supplier, executor)}} mới cho phép chọn pool.
- **Blocking I/O:** thao tác chờ dữ liệu từ bên ngoài (mạng, đĩa). Thread gọi nó sẽ đứng yên chờ — thread OS bị chiếm nhưng CPU nhàn rỗi.
- **Starvation (đói tài nguyên):** tác vụ không bao giờ/ rất lâu mới được chạy vì tài nguyên cần thiết (ở đây là worker thread) bị tác vụ khác giữ mãi.

### Ai dùng chung commonPool? (cái bẫy lớn)

~~~text
ForkJoinPool.commonPool()  (7 worker, dùng chung TOÀN JVM)
  +-- PricingService.lambda$quote$0  (supplyAsync -> TaxClient HTTP)      [từ request A]
  +-- PricingService.lambda$quote$2  (parallelStream -> Inventory HTTP)   [từ request A, B, C...]
  +-- (có thể) bất kỳ thư viện nào khác gọi parallelStream/supplyAsync
Tất cả tranh nhau đúng 7 worker.
~~~

Mỗi request pricing tạo 1 future lấy thuế + N tác vụ lấy tồn kho (song song). Ở 260 req/s, với vài item mỗi giỏ, số tác vụ blocking I/O sinh ra **lớn hơn rất nhiều** so với 7 worker — hàng đợi phình ra, latency tăng theo hàng đợi.

### Dẫn chứng từ artifact

**1) {{PricingService.java}}:** dòng {{CompletableFuture.supplyAsync(() -> taxClient.quote(cart))}} không truyền executor → {{commonPool}}. Dòng {{cart.getItems().parallelStream()}} → {{commonPool}}. Cả hai đều gọi HTTP client blocking ({{HttpURLConnection.getInputStream}}).

**2) {{jstack-pricing.txt}}:** Cả 7 {{ForkJoinPool.commonPool-worker-1}} đến {{worker-7}} đều {{java.lang.Thread.State: RUNNABLE}} nhưng stack dừng ở {{sun.nio.ch.Net.poll}} / {{NioSocketImpl.implRead}} / {{Socket$SocketInputStream.read}} — tức là **chờ mạng**. {{worker-2}} đang chạy {{CompletableFuture$AsyncSupply}} gọi {{TaxClient.quote}}; các worker khác chạy {{AbstractTask.compute}} (tác vụ của {{parallelStream}}) gọi {{InventoryClient.stock}}. **Không worker nào rảnh.** Tomcat thread ({{http-nio-8080-exec-*}}) thì {{WAITING}} chờ {{future.join()}} / stream hoàn thành.

**3) {{metrics-14h.txt}}:** {{availableProcessors=8}} → commonPool parallelism = 7. CPU 11%, loadavg 0.4, upstream p99 < 250ms, DB pool pending=0: mọi thứ bên ngoài khỏe. Nút thắt chỉ có thể là 7 worker dùng chung bị giữ bởi blocking I/O.

**4) Ước lượng nhanh:** 7 worker, mỗi lần chờ mạng ~200–250ms → tối đa ~28–35 tác vụ I/O hoàn thành/giây trên toàn pool (nếu mỗi tác vụ là một call). Nhưng 260 req/s * (1 call thuế + ~3 call tồn kho) = ~1000+ call/s cần worker. Thiếu worker hàng chục lần → hàng đợi tăng tuyến tính → p99 18s.

### Vì sao {{RUNNABLE}} mà vẫn là "kẹt"?

Trong Java, thread đang chờ I/O qua native poll/read thường vẫn báo {{RUNNABLE}} (nó đang thực thi native code chờ OS), không phải {{WAITING/TIMED_WAITING}} như chờ lock. Đừng nhầm "RUNNABLE = đang tính toán". Phải đọc stack: nếu thấy {{Net.poll}}, {{Socket.read}}, {{EPoll.wait}} thì đó là **I/O wait**.

### Sơ đồ luồng

~~~seq
title: 7 worker commonPool bị I/O giữ, request xếp hàng
actors: Client | Tomcat | CommonPool(7) | Tax/Inventory
Client -> Tomcat: GET /pricing/quote (260 req/s)
Tomcat -> CommonPool(7): supplyAsync(tax) + parallelStream(stock)
CommonPool(7) -> Tax/Inventory: HTTP blocking (200-300ms)
note CommonPool(7): 7/7 worker RUNNABLE @ Net.poll (chờ socket)
Tomcat -> Tomcat: join() WAITING chờ future
CommonPool(7) --> Tomcat: trả kết quả (rất trễ, do xếp hàng)
Tomcat --> Client: response p99 18s
~~~

### Cách sửa

**Nguyên tắc:** Tác vụ **blocking I/O** phải chạy trên executor dành riêng cho I/O (kích thước theo băng thông/upstream, có giới hạn), **không bao giờ** chiếm commonPool (commonPool dành cho tác vụ CPU-bound ngắn).

**Cách 1 — Executor I/O riêng (Java 8+, khuyến nghị khi chưa lên 21):**
~~~java
@Configuration
class ExecutorsConfig {
    @Bean
    ExecutorService ioExecutor() {
        // Giới hạn để không bắn quá tải upstream; đặt theo capacity upstream
        return new ThreadPoolExecutor(32, 64, 60, TimeUnit.SECONDS,
            new LinkedBlockingQueue<>(500),
            new ThreadPoolExecutor.CallerRunsPolicy()); // quá tải thì tự Tomcat thread làm (back-pressure)
    }
}

@Service
public class PricingService {
    private final ExecutorService ioExecutor;
    public Quote quote(Cart cart) {
        CompletableFuture<Tax> taxFuture =
            CompletableFuture.supplyAsync(() -> taxClient.quote(cart), ioExecutor); // truyền executor
        // Thay parallelStream bằng submit từng item lên ioExecutor rồi gather
        List<CompletableFuture<Stock>> fs = cart.getItems().stream()
            .map(it -> CompletableFuture.supplyAsync(() -> inventoryClient.stock(it.getSku()), ioExecutor))
            .toList();
        List<Stock> stocks = fs.stream().map(CompletableFuture::join).toList();
        Tax tax = taxFuture.join();
        return Quote.of(cart, stocks, tax);
    }
}
~~~

**Cách 2 — Virtual thread cho I/O (Java 21+, hợp với Spring Boot 3.2+):**
~~~java
ExecutorService vt = Executors.newVirtualThreadPerTaskExecutor();
CompletableFuture.supplyAsync(() -> taxClient.quote(cart), vt);
~~~
Virtual thread chờ I/O sẽ nhường carrier (miễn không bị pin — xem lab pinning), nên có thể scale số tác vụ I/O lớn. Vẫn phải **giới hạn đồng thời** tới upstream (dùng {{Semaphore}}) để tránh bắn sập dịch vụ thuế/tồn kho.

**Cách 3 — HTTP client bất đồng bộ thật sự (WebClient/reactive):** không chiếm thread khi chờ mạng. Mạnh nhưng thay đổi mô hình lập trình lớn; chỉ chọn khi team đã quen reactive.

| Cách | Ưu | Nhược | Khi nào |
|---|---|---|---|
| Thread pool I/O riêng | Đơn giản, kiểm soát concurrency rõ | Tốn thread OS, phải tune size/queue | Java 8–17, blocking client sẵn có |
| Virtual thread executor | Code blocking nhưng scale I/O tốt | Cần Java 21; vẫn phải rate-limit; coi chừng pinning | Java 21+, đường đi I/O-bound |
| Non-blocking (WebClient) | Ít thread, back-pressure tốt | Phức tạp, debug khó, lan ra cả stack | Hệ reactive, throughput cực cao |

### Bẫy hay gặp

- Dùng {{supplyAsync}} "cho nhanh" mà quên tham số {{executor}} — ngầm dùng commonPool.
- Dùng {{parallelStream}} trên tác vụ I/O — {{parallelStream}} sinh ra cho CPU-bound chia nhỏ collection, không phải cho chờ mạng.
- Tạo thread pool I/O **không giới hạn** ({{newCachedThreadPool}} / vô hạn virtual thread bắn upstream) → gây outage dây chuyền cho dịch vụ thuế/tồn kho.
- Thấy {{RUNNABLE}} trong jstack liền cho rằng thread đang bận tính toán; phải đọc tiếp stack xem có {{Net.poll/read}} không.
- Nghĩ "tăng CPU" sẽ cứu: CPU 11% chứng tỏ thêm core vô ích, nút thắt là số worker và I/O wait.

> Senior tip: Quy tắc đội: {{commonPool}} chỉ cho tác vụ CPU-bound, hoàn thành nhanh, **không blocking I/O**. Mọi {{supplyAsync}} trong codebase phải có tham số {{executor}}; mọi {{parallelStream}} phải được review (mặc định đổi về {{stream()}} trừ khi đo được lợi ích CPU). Đặt metric cho kích thước hàng đợi và thời gian chờ của từng executor I/O — đó là chỉ báo sớm trước khi p99 nổ. Và nhớ commonPool là dùng chung: một module khác lạm dụng nó cũng làm Pricing chết theo.`,
  rubric: [
    'Xác định đúng commonPool bị dùng chung bởi {{supplyAsync}} (không executor) và {{parallelStream}} (PricingService.java), parallelism=7 worker; cả 7 worker RUNNABLE nhưng chờ {{Net.poll/Socket.read}} (blocking I/O tới tax/inventory) nên bị starvation khi 260 req/s sinh ~1000 call/s.',
    'Giải thích vì sao CPU 11% nhưng p99 18s (I/O wait, không phải CPU-bound), upstream vẫn khỏe nên nút thắt nằm ở Pricing; phân biệt RUNNABLE đang poll I/O với đang tính toán.',
    'Đề xuất cô lập I/O: truyền executor riêng cho supplyAsync và thay parallelStream bằng submit lên pool I/O có giới hạn/back-pressure, hoặc virtual thread executor (Java 21) + Semaphore rate-limit upstream; nêu trade-off và quy tắc không dùng commonPool cho blocking I/O.'
  ],
  tags: ['forkjoinpool', 'commonpool', 'parallelstream', 'completablefuture', 'starvation', 'blocking-io', 'jstack']
},
{
  id: 'lab-thread-011',
  category: 'thread',
  title: 'Log đồng bộ chặn toàn bộ request khi ổ đĩa chậm và đầy',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN Ledger** (Spring Boot 3.4, Java 21, Logback 1.5, Tomcat 200 thread, pod 2 vCPU trên Kubernetes) ghi sổ cái giao dịch. Log ứng dụng ghi qua cấu hình mặc định của Spring Boot vào file {{/var/log/app/ledger.log}} bằng {{RollingFileAppender}} (appender = "bộ ghi" của framework logging, nhận sự kiện log và ghi ra đích như file/console). Thư mục {{/var/log/app}} mount từ một **PersistentVolume** (ổ đĩa gắn vào pod) dùng backend block storage.
  \n**Triệu chứng:** Lúc **09:14 ngày 06/11/2026**, đội vận hành nhận alert "disk utilization 100%" trên volume log. Từ 09:14:30, **mọi API** của Ledger (kể cả {{GET /actuator/health}}) bắt đầu treo: p99 từ 60ms vọt lên hơn 20 giây, Ingress trả 504 hàng loạt. CPU pod chỉ **6%**, heap ổn định, HikariCP {{active=2/20 idle=18 pending=0}} (DB gần như rảnh). Sau khi dọn bớt file log cũ lúc 09:27, p99 tự giảm về bình thường trong 1 phút mà **không cần restart**.
  \n**Dữ liệu thu thập:** {{jcmd 1 Thread.print -l}} lúc 09:19:10, {{df -h}} và {{iostat -x 1 3}} trên node lúc đĩa đầy, cấu hình {{logback-spring.xml}}, và log của chính pod (trích từ stdout sidecar vì file appender đang nghẽn).`,
  artifacts: [
    {
      name: 'jstack-ledger-09-19.txt',
      lang: 'text',
      content: `2026-11-06 09:19:10
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"AsyncAppender-Worker-ASYNC_FILE" #0 [0] daemon prio=5 os_prio=0 cpu=0.00ms elapsed=0.00s tid=0x0000000000000000 nid=0
   (không tồn tại - cấu hình không dùng AsyncAppender)

"http-nio-8080-exec-41" #179 [5021] daemon prio=5 os_prio=0 cpu=1840.22ms elapsed=42110.55s tid=0x00007f3a7021a000 nid=5021 waiting for monitor entry  [0x00007f39e61fc000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at ch.qos.logback.core.OutputStreamAppender.subAppend(OutputStreamAppender.java:238)
        - waiting to lock <0x0000000712c04a10> (a ch.qos.logback.core.rolling.RollingFileAppender)
        at ch.qos.logback.core.rolling.RollingFileAppender.subAppend(RollingFileAppender.java:235)
        at ch.qos.logback.core.OutputStreamAppender.append(OutputStreamAppender.java:102)
        at ch.qos.logback.core.UnsynchronizedAppenderBase.doAppend(UnsynchronizedAppenderBase.java:85)
        at ch.qos.logback.core.spi.AppenderAttachableImpl.appendLoopOnAppenders(AppenderAttachableImpl.java:51)
        at ch.qos.logback.classic.Logger.appendLoopOnAppenders(Logger.java:272)
        at ch.qos.logback.classic.Logger.callAppenders(Logger.java:259)
        at ch.qos.logback.classic.Logger.buildLoggingEventAndAppend(Logger.java:426)
        at ch.qos.logback.classic.Logger.filterAndLog_0_Or3Plus(Logger.java:386)
        at ch.qos.logback.classic.Logger.info(Logger.java:587)
        at vn.pay.ledger.LedgerController.postEntry(LedgerController.java:44)
        at jdk.internal.reflect.DirectMethodHandleAccessor.invoke(java.base@21.0.4/DirectMethodHandleAccessor.java:103)
        at org.springframework.web.servlet.DispatcherServlet.doDispatch(DispatcherServlet.java:1089)

   Locked ownable synchronizers:
        - <0x0000000713aa1e40> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)

"http-nio-8080-exec-97" #235 [5133] daemon prio=5 os_prio=0 cpu=1776.90ms elapsed=42110.41s tid=0x00007f3a703a4000 nid=5133 waiting for monitor entry  [0x00007f39e2afb000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at ch.qos.logback.core.OutputStreamAppender.subAppend(OutputStreamAppender.java:238)
        - waiting to lock <0x0000000712c04a10> (a ch.qos.logback.core.rolling.RollingFileAppender)
        at ch.qos.logback.core.rolling.RollingFileAppender.subAppend(RollingFileAppender.java:235)
        at ch.qos.logback.core.OutputStreamAppender.append(OutputStreamAppender.java:102)
        at ch.qos.logback.core.UnsynchronizedAppenderBase.doAppend(UnsynchronizedAppenderBase.java:85)
        at ch.qos.logback.core.spi.AppenderAttachableImpl.appendLoopOnAppenders(AppenderAttachableImpl.java:51)
        at ch.qos.logback.classic.Logger.appendLoopOnAppenders(Logger.java:272)
        at ch.qos.logback.classic.Logger.callAppenders(Logger.java:259)
        at ch.qos.logback.classic.Logger.buildLoggingEventAndAppend(Logger.java:426)
        at ch.qos.logback.classic.Logger.filterAndLog_0_Or3Plus(Logger.java:386)
        at ch.qos.logback.classic.Logger.info(Logger.java:587)
        at vn.pay.ledger.LedgerController.getEntry(LedgerController.java:61)
        at jdk.internal.reflect.DirectMethodHandleAccessor.invoke(java.base@21.0.4/DirectMethodHandleAccessor.java:103)
        at org.springframework.web.servlet.DispatcherServlet.doDispatch(DispatcherServlet.java:1089)

   Locked ownable synchronizers:
        - <0x0000000713aa6b18> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)

"http-nio-8080-exec-12" #150 [4988] daemon prio=5 os_prio=0 cpu=2214.08ms elapsed=42111.02s tid=0x00007f3a70128000 nid=4988 runnable  [0x00007f39e79fe000]
   java.lang.Thread.State: RUNNABLE
        at java.io.FileOutputStream.writeBytes(java.base@21.0.4/Native Method)
        at java.io.FileOutputStream.write(java.base@21.0.4/FileOutputStream.java:367)
        at java.io.BufferedOutputStream.implFlushBuffer(java.base@21.0.4/BufferedOutputStream.java:178)
        at java.io.BufferedOutputStream.flushBuffer(java.base@21.0.4/BufferedOutputStream.java:163)
        at java.io.BufferedOutputStream.implWrite(java.base@21.0.4/BufferedOutputStream.java:217)
        at java.io.BufferedOutputStream.write(java.base@21.0.4/BufferedOutputStream.java:200)
        at ch.qos.logback.core.encoder.LayoutWrappingEncoder.doEncode(LayoutWrappingEncoder.java:136)
        at ch.qos.logback.core.OutputStreamAppender.writeOut(OutputStreamAppender.java:194)
        at ch.qos.logback.core.OutputStreamAppender.subAppend(OutputStreamAppender.java:238)
        - locked <0x0000000712c04a10> (a ch.qos.logback.core.rolling.RollingFileAppender)
        at ch.qos.logback.core.rolling.RollingFileAppender.subAppend(RollingFileAppender.java:235)
        at ch.qos.logback.core.OutputStreamAppender.append(OutputStreamAppender.java:102)
        at ch.qos.logback.core.UnsynchronizedAppenderBase.doAppend(UnsynchronizedAppenderBase.java:85)
        at ch.qos.logback.core.spi.AppenderAttachableImpl.appendLoopOnAppenders(AppenderAttachableImpl.java:51)
        at ch.qos.logback.classic.Logger.appendLoopOnAppenders(Logger.java:272)
        at ch.qos.logback.classic.Logger.callAppenders(Logger.java:259)
        at ch.qos.logback.classic.Logger.buildLoggingEventAndAppend(Logger.java:426)
        at ch.qos.logback.classic.Logger.filterAndLog_0_Or3Plus(Logger.java:386)
        at ch.qos.logback.classic.Logger.info(Logger.java:587)
        at vn.pay.ledger.LedgerService.append(LedgerService.java:88)
        at vn.pay.ledger.LedgerController.postEntry(LedgerController.java:52)
        at jdk.internal.reflect.DirectMethodHandleAccessor.invoke(java.base@21.0.4/DirectMethodHandleAccessor.java:103)
        at org.springframework.web.servlet.DispatcherServlet.doDispatch(DispatcherServlet.java:1089)

   Locked ownable synchronizers:
        - <0x0000000713a9c220> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)

# Ghi chú on-call (đếm trên toàn bộ dump, 200 thread Tomcat):
#   grep -c '"http-nio-8080-exec-' jstack-ledger-09-19.txt           -> 200
#   grep -c 'waiting to lock <0x0000000712c04a10>' jstack-ledger-09-19.txt -> 193
#   grep -c 'locked <0x0000000712c04a10>' jstack-ledger-09-19.txt     -> 1   (exec-12)
#   6 thread exec còn lại: idle chờ request mới trong TaskQueue.take
#   exec-12 giữ lock này qua 3 dump liên tiếp (09:19:10, 09:19:20, 09:19:30), luôn ở FileOutputStream.writeBytes`
    },
    {
      name: 'disk-io-and-config.txt',
      lang: 'text',
      content: `$ df -h /var/log/app
Filesystem      Size  Used Avail Use% Mounted on
/dev/vdb         10G   10G     0 100% /var/log/app

$ du -sh /var/log/app/*
2.1G    /var/log/app/ledger.2026-11-04.0.log
2.0G    /var/log/app/ledger.2026-11-05.0.log
2.0G    /var/log/app/ledger.2026-11-05.1.log
3.9G    /var/log/app/ledger.log

$ iostat -x 1 3
Linux 6.5.0 (ledger-7d9f-x2k4m)  11/06/2026  _x86_64_
Device  r/s  w/s  rkB/s   wkB/s  await  svctm  %util
vdb     0.0  2.0   0.0    12.0  980.5  500.0 100.00
vdb     0.0  1.0   0.0     4.0 1120.0 1000.0 100.00
vdb     0.0  2.0   0.0     8.0  940.0  500.0 100.00

# Ghi chú: await ~1 giây, wkB/s rất thấp, %util 100% — volume hết chỗ, ghi gần như thất bại/chờ.

# logback-spring.xml (cấu hình đang dùng)
<configuration>
  <appender name="FILE" class="ch.qos.logback.core.rolling.RollingFileAppender">
    <file>/var/log/app/ledger.log</file>
    <rollingPolicy class="ch.qos.logback.core.rolling.SizeAndTimeBasedRollingPolicy">
      <fileNamePattern>/var/log/app/ledger.%d{yyyy-MM-dd}.%i.log</fileNamePattern>
      <maxFileSize>200MB</maxFileSize>
      <maxHistory>14</maxHistory>
    </rollingPolicy>
    <encoder>
      <pattern>%d{ISO8601} %-5level [%thread] %logger{36} - %msg%n</pattern>
    </encoder>
    <!-- immediateFlush mặc định true -->
  </appender>
  <root level="INFO">
    <appender-ref ref="FILE"/>
  </root>
  <!-- Lưu ý: KHÔNG có AsyncAppender bao bọc FILE -->
</configuration>`
    }
  ],
  questions: [
    'Vì sao ổ đĩa đầy/chậm lại làm TREO gần như toàn bộ API, dù CPU và DB đều rảnh? Dẫn chứng bằng thread dump (tên thread, lock id, số lượng).',
    'Giải thích cơ chế ghi log đồng bộ trong Logback: tại sao chỉ 1 thread giữ lock và 193 thread bị BLOCKED? Phân biệt "chờ I/O" (RUNNABLE/native) với "bị chặn bởi monitor" (BLOCKED).',
    'Đề xuất cách sửa ngắn hạn và dài hạn: dùng AsyncAppender thế nào (queueSize, discardingThreshold, neverBlock), xử lý đĩa đầy, và đánh đổi giữa "không làm chậm app" và "không mất log".'
  ],
  hints: [
    'Tìm monitor {{<0x0000000712c04a10>}} trong dump: thread nào có dòng {{- locked ...}} (đang giữ) và đang làm gì (stack có {{FileOutputStream.writeBytes}})? Những thread còn lại {{- waiting to lock ...}} đang ở trạng thái gì?',
    'Appender file của Logback dùng {{synchronized}} quanh thao tác ghi ({{subAppend}}) để bảo vệ stream. Khi ghi đĩa đồng bộ ({{immediateFlush=true}} mặc định), thread gọi {{log.info(...)}} phải tự ghi xuống đĩa xong mới thoát khỏi lock. Đĩa 100% + {{await ~1s}} => lock bị giữ rất lâu.',
    'Nhìn cấu hình: không có {{AsyncAppender}}. So sánh với lab ghi log khác: {{AsyncAppender}} tách "đưa log vào hàng đợi" (nhanh) khỏi "ghi đĩa" (chậm) bằng 1 worker riêng, nhưng phải cấu hình {{neverBlock=true}} và {{discardingThreshold}} để worker nghẽn không kéo sập app.'
  ],
  answer: `**Tóm tắt:** Log được cấu hình **ghi đồng bộ** ({{RollingFileAppender}} trực tiếp, không có {{AsyncAppender}}). Logback bảo vệ luồng ghi file bằng một monitor: tại mỗi thời điểm chỉ 1 thread được ghi. Thread {{http-nio-8080-exec-12}} đang giữ monitor {{<0x0000000712c04a10>}} của {{RollingFileAppender}} và bị kẹt trong {{FileOutputStream.writeBytes}} vì ổ đĩa {{/var/log/app}} đầy 100% ({{await ~1s}}, {{%util 100%}}). Trong lúc nó giữ lock, **193** thread Tomcat khác (gần như toàn bộ 200 thread phục vụ request) bị {{BLOCKED}} khi cố gọi {{log.info(...)}}. CPU/DB rảnh nhưng không còn thread rảnh để xử lý request, nên mọi API (kể cả health) treo. Dọn đĩa xong, lần ghi đang kẹt hoàn thành, lock được nhả, app tự hồi phục.

### Thuật ngữ nền (giải thích từ gốc)

- **Log / logging:** ứng dụng ghi lại sự kiện (ai gọi API nào, lỗi gì) để sau này điều tra. Ví dụ đời thường: sổ trực ca.
- **Appender (Logback):** thành phần nhận một dòng log và ghi ra nơi đích. {{RollingFileAppender}} ghi ra file và tự "xoay" file (tạo file mới) khi quá lớn/quá ngày.
- **Ghi đồng bộ (synchronous):** thread gọi {{log.info(...)}} phải **tự mình** ghi xong dòng đó xuống đĩa rồi mới chạy tiếp. Giống bạn phải tự đi nộp đơn, đứng chờ cán bộ đóng dấu xong mới về.
- **Monitor / {{synchronized}}:** "ổ khóa" của Java gắn với một object. Chỉ một thread giữ khóa tại một thời điểm; thread khác muốn vào vùng {{synchronized}} sẽ chuyển sang trạng thái {{BLOCKED}} (bị chặn), nằm chờ ngoài cửa, **không tốn CPU** nhưng cũng **không làm việc gì**.
- **{{AsyncAppender}}:** bộ đệm trung gian. Thread nghiệp vụ chỉ bỏ sự kiện log vào một **hàng đợi** trong bộ nhớ (rất nhanh) rồi đi tiếp; một thread worker riêng lấy từ hàng đợi ra và ghi đĩa. Ghi đĩa chậm chỉ làm worker nghẽn, không trực tiếp chặn thread nghiệp vụ — *nếu cấu hình đúng*.
- **I/O chờ (blocking I/O):** gọi hệ điều hành ghi/đọc mà dữ liệu chưa sẵn sàng (đĩa đầy/chậm) thì thread bị treo ở lời gọi native cho tới khi xong.

### Cơ chế: vì sao 1 thread nghẽn kéo sập 193 thread

Luồng ghi của {{RollingFileAppender}} (đơn giản hóa):
~~~java
// Logback OutputStreamAppender (minh họa cơ chế)
protected void subAppend(E event) {
    synchronized (this) {                 // (1) chỉ 1 thread vào được: lấy monitor của appender
        byte[] bytes = encoder.encode(event);
        writeBytes(bytes);                // (2) ghi ra OutputStream -> FileOutputStream
        if (immediateFlush) stream.flush();// (3) ép xuống đĩa NGAY (mặc định true)
    }                                     // (4) nhả monitor
}
~~~

Khi đĩa đầy/chậm:
1. {{exec-12}} vào vùng {{synchronized}}, lấy {{- locked <0x0000000712c04a10>}} (monitor của chính {{RollingFileAppender}}), gọi {{FileOutputStream.writeBytes}} (native). Kernel không ghi được (volume 100%, {{await ~1s}}) nên lời gọi native **kẹt**. Thread ở trạng thái {{RUNNABLE}} (đang chạy native) nhưng thực chất đứng chờ I/O — quan trọng: nó **vẫn đang giữ lock**.
2. Các thread khác ({{exec-41}}, {{exec-97}}, ...) gọi {{log.info}} → chạy tới {{subAppend}} → gặp {{synchronized (this)}} trên **cùng object {{0x0000000712c04a10}}** → không vào được → chuyển {{BLOCKED (on object monitor)}}, {{- waiting to lock <0x0000000712c04a10>}}.
3. Tomcat có 200 thread phục vụ request; 193 thread {{BLOCKED}} + 1 thread kẹt giữ lock + 6 thread idle = **gần như không còn thread nào xử lý request mới**. Request đến phải xếp hàng trong accept queue rồi timeout 504. {{/actuator/health}} cũng cần thread Tomcat và chính nó cũng ghi log → cũng bị ảnh hưởng.

Đây là kiểu sự cố "tài nguyên dùng chung trở thành điểm nghẽn đơn": mọi request đều đi qua logging, logging lại bị serialize bởi một lock + một đĩa.

### Dẫn chứng (khớp số liệu)

- Monitor duy nhất: {{<0x0000000712c04a10> (a ch.qos.logback.core.rolling.RollingFileAppender)}}. {{exec-12}} giữ ({{- locked}}) tại {{OutputStreamAppender.subAppend:238}}, đang {{RUNNABLE}} ở {{FileOutputStream.writeBytes}} (native) — đúng lúc ghi đĩa. {{exec-41}} ({{info}} tại {{LedgerController.postEntry:44}}) và {{exec-97}} ({{info}} tại {{LedgerController.getEntry:61}}) cùng {{BLOCKED}} {{- waiting to lock <0x0000000712c04a10>}} tại {{subAppend:238}}.
- Thống kê dump: 193 thread chờ lock, 1 giữ lock, 6 idle → khớp 200 thread Tomcat. Giữ lock qua 3 dump liên tiếp (09:19:10/20/30) → không phải thoáng qua.
- Đĩa: {{/dev/vdb}} 10G dùng 100%, {{Avail 0}}. {{iostat}} {{await ~940-1120ms}}, {{%util 100%}}, {{wkB/s}} chỉ 4-12KB → ghi gần như tắc nghẽn vì hết chỗ.
- Sức khỏe giả: CPU 6%, HikariCP {{active=2/20 pending=0}} → DB/CPU không phải nguyên nhân. Hồi phục sau khi dọn đĩa **không restart** → xác nhận không phải deadlock vĩnh viễn, mà là lock bị giữ quá lâu bởi I/O.
- Cấu hình: không có {{AsyncAppender}}, {{immediateFlush}} mặc định true → đường đi hoàn toàn đồng bộ.

### Cách sửa

**Ngắn hạn (khôi phục ngay):**
1. Dọn file log cũ/cấp thêm dung lượng cho {{/var/log/app}} (đã làm lúc 09:27, app tự hồi phục).
2. Kiểm tra {{maxHistory/totalSizeCap}} của {{RollingFileAppender}} để tự xóa log cũ; đặt alert disk usage (ví dụ > 80%).
3. Nếu phải giữ file appender tạm thời, cân nhắc {{immediateFlush=false}} để giảm số lần flush (đánh đổi: crash JVM có thể mất vài dòng cuối trong buffer).

**Dài hạn (thiết kế đúng):** tách "sinh log" khỏi "ghi đĩa" bằng {{AsyncAppender}}, và cấu hình để worker nghẽn **không chặn app**:

~~~xml
<appender name="FILE" class="ch.qos.logback.core.rolling.RollingFileAppender">
  <file>/var/log/app/ledger.log</file>
  <rollingPolicy class="ch.qos.logback.core.rolling.SizeAndTimeBasedRollingPolicy">
    <fileNamePattern>/var/log/app/ledger.%d{yyyy-MM-dd}.%i.log.gz</fileNamePattern>
    <maxFileSize>200MB</maxFileSize>
    <maxHistory>14</maxHistory>
    <totalSizeCap>3GB</totalSizeCap> <!-- chặn phình đĩa -->
  </rollingPolicy>
  <encoder><pattern>%d{ISO8601} %-5level [%thread] %logger - %msg%n</pattern></encoder>
</appender>

<appender name="ASYNC" class="ch.qos.logback.classic.AsyncAppender">
  <queueSize>8192</queueSize>          <!-- hàng đợi trong RAM, tăng để chịu burst -->
  <discardingThreshold>0</discardingThreshold> <!-- 0 = không tự bỏ INFO/WARN khi gần đầy -->
  <neverBlock>true</neverBlock>        <!-- QUAN TRỌNG: hàng đợi đầy thì BỎ log, KHÔNG chặn thread -->
  <appender-ref ref="FILE"/>
</appender>

<root level="INFO"><appender-ref ref="ASYNC"/></root>
~~~

> Lưu ý: trong cấu hình thật chỉ đặt **một** lần {{<neverBlock>true</neverBlock>}} (sau khi xóa dòng trùng nếu có). {{neverBlock=true}} nghĩa là khi hàng đợi đầy, {{AsyncAppender}} dùng {{offer()}} (không chờ) thay vì {{put()}} → thread nghiệp vụ đi tiếp, **chấp nhận mất log** trong giai đoạn nghẽn. Đây là đánh đổi có chủ đích.

**Đánh đổi (nói rõ khi thiết kế):**
| Lựa chọn | Khi đĩa chậm/đầy | Đánh đổi |
|---|---|---|
| Đồng bộ (hiện tại) | App treo, không mất log | Sập dịch vụ vì logging — tệ nhất |
| Async + {{neverBlock=false}} | Thread nghiệp vụ vẫn chặn khi queue đầy | Bảo toàn log nhưng vẫn có thể treo app |
| Async + {{neverBlock=true}}, {{discardingThreshold=0}} | Bỏ log mới nhất khi đầy, app sống | Mất dấu vết đúng lúc sự cố — cần metric giám sát |
| Async + {{neverBlock=true}} + {{discardingThreshold>0}} | Bỏ bớt TRACE/DEBUG/INFO khi gần đầy, giữ ERROR | Cân bằng, nhưng có thể mất INFO chẩn đoán |

Thực tế hay dùng: {{neverBlock=true}} (ưu tiên app sống), {{discardingThreshold=0}} (đừng âm thầm bỏ mức thấp nếu bạn cần), bật giám sát số event bị drop (Logback không tự expose; có thể wrap hoặc dùng Log4j2 có cơ chế tương tự {{DefaultAsyncQueueFullPolicy}}), và **ghi log ra stdout** để nền tảng (Fluent Bit / sidecar) ship đi — tách hẳn I/O đĩa cục bộ khỏi app.

### Bẫy hay gặp

- Tưởng "mình dùng Logback là an toàn" nhưng quên bọc {{AsyncAppender}}: mặc định Spring Boot ghi console; cấu hình file tùy chỉnh rất dễ bỏ qua async.
- Chỉ tăng {{queueSize}}: hết RAM trước khi hết vấn đề, và burst kéo dài vẫn đầy.
- Đặt {{neverBlock=true}} rồi không giám sát drop → mất đúng dòng log của sự cố.
- Nhìn dump thấy {{BLOCKED}} liền nghĩ "deadlock": deadlock cần **chu trình chờ** (A giữ lock X chờ Y, B giữ Y chờ X). Ở đây 193 thread đều chờ **cùng 1 lock** do 1 thread giữ — đó là **contention do I/O chậm**, không phải deadlock (sẽ hết khi I/O xong/đĩa trống).
- Chạy {{jstack}} mà chỉ thấy Tomcat thread, quên đếm "ai giữ lock": luôn tìm dòng {{- locked <...>}} tương ứng với {{- waiting to lock <...>}}.

> Senior tip: Coi logging là một **dependency** có thể hỏng, giống DB hay HTTP upstream. Nguyên tắc vận hành: (1) đường đi ghi log của request thread phải O(1) trong bộ nhớ (đưa vào queue) và không bao giờ chặn vô hạn, (2) luôn đặt {{totalSizeCap}} + alert disk, (3) {{neverBlock=true}} cho appender async và giám sát tỷ lệ drop, (4) ưu tiên log ra stdout + shipper. Trong phỏng vấn, nếu nêu được cả "AsyncAppender + neverBlock" lẫn đánh đổi mất log và cách giám sát drop, bạn đang trả lời ở mức senior.`,
  rubric: [
    'Xác định đúng thủ phạm: {{http-nio-8080-exec-12}} RUNNABLE tại {{FileOutputStream.writeBytes}} nhưng đang GIỮ monitor {{<0x0000000712c04a10>}} (RollingFileAppender) trong lúc đĩa {{/dev/vdb}} đầy 100% ({{df}} Avail 0, {{iostat}} await ~1s %util 100%). 193 thread Tomcat {{BLOCKED (on object monitor)}} {{waiting to lock <0x0000000712c04a10>}} tại {{OutputStreamAppender.subAppend:238}} khi gọi {{log.info}} từ controller/service.',
    'Giải thích đúng cơ chế: appender ghi đồng bộ dùng {{synchronized}} quanh {{subAppend}} + {{immediateFlush=true}} mặc định, nên thread log phải tự ghi đĩa; lock bị giữ xuyên suốt I/O chậm. Phân biệt thread giữ lock (RUNNABLE/native, vẫn giữ monitor) với thread chờ (BLOCKED). Nêu rõ đây là contention do I/O, không phải deadlock (không có chu trình chờ).',
    'Đề xuất AsyncAppender đúng cấu hình: {{queueSize}}, {{discardingThreshold}}, {{neverBlock=true}} (để worker/đĩa nghẽn không chặn app), kèm đánh đổi mất log; xử lý đĩa ({{totalSizeCap}}, {{maxHistory}}, alert, cân nhắc stdout+shipper). Có bước ngắn hạn (dọn đĩa/app tự hồi phục).'
  ],
  tags: ['logging', 'logback', 'synchronized', 'disk-full', 'asyncappender', 'contention', 'jstack']
},
{
  id: 'lab-thread-012',
  category: 'thread',
  title: 'Thread pool chết đứng vì task cha chờ task con trên cùng một pool cố định 8 thread',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN Reconcile** (Java 21, Spring Boot 3.4) tổng hợp báo cáo đối soát cuối ngày. Mỗi báo cáo chia thành nhiều "mảnh" (partition) tính độc lập. Code dùng một {{ExecutorService}} cố định **8 thread** ({{Executors.newFixedThreadPool(8)}}) với hàng đợi {{LinkedBlockingQueue}} **không giới hạn** (đặc trưng của {{newFixedThreadPool}}). Với mỗi mảnh, một **task cha** được {{submit}} vào pool; bên trong task cha lại {{submit}} vài **task con** (tính từng phần) vào **cùng pool đó** rồi gọi {{future.get()}} để chờ kết quả.

**Thuật ngữ nền (đọc nhanh):** {{ExecutorService}} là "bể thread" — bạn nộp task ({{Runnable}}/{{Callable}}), bể dùng thread rảnh để chạy. {{submit()}} trả về một {{Future}} — tấm vé hẹn; {{future.get()}} **chặn** (block) thread hiện tại cho tới khi task tương ứng chạy xong và trả kết quả. Pool "cố định 8 thread" nghĩa là chỉ có đúng 8 công nhân, cùng lúc tối đa 8 task đang chạy; task dư xếp hàng trong hàng đợi.

**Triệu chứng:** Lúc **02:10 ngày 06/11/2026** (job đối soát chạy), throughput báo cáo rơi về 0 sau ~5 giây: **không báo cáo nào hoàn thành thêm**, job treo vô hạn. CPU pod **~1%** (gần như không làm gì), heap ổn định, DB {{active=3/30 pending=0}}, không exception, không OOM. Hàng đợi của pool phình to (metric đếm task chờ tăng liên tục) nhưng không task nào hoàn thành. Restart pod thì chạy lại được một đoạn rồi kẹt lại khi dữ liệu đủ lớn.

**Dữ liệu thu thập:** {{jcmd 1 Thread.print}} lúc 02:13:40, metric của pool (đo qua wrapper), và đoạn code {{ReconcileService}}.`,
  artifacts: [
    {
      name: 'jstack-reconcile-02-13.txt',
      lang: 'text',
      content: `2026-11-06 02:13:40
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"reconcile-pool-1" #41 [4112] prio=5 os_prio=0 cpu=312.44ms elapsed=205.10s tid=0x00007f58ac11a000 nid=4112 waiting on condition  [0x00007f5865bfd000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x0000000714a10028> (a java.util.concurrent.FutureTask)
        at java.util.concurrent.locks.LockSupport.park(java.base@21.0.4/LockSupport.java:221)
        at java.util.concurrent.FutureTask.awaitDone(java.base@21.0.4/FutureTask.java:500)
        at java.util.concurrent.FutureTask.get(java.base@21.0.4/FutureTask.java:190)
        at vn.pay.reconcile.ReconcileService.aggregatePartition(ReconcileService.java:72)
        at vn.pay.reconcile.ReconcileService.lambda$run$0(ReconcileService.java:48)
        at vn.pay.reconcile.ReconcileService$$Lambda/0x00007f5888142a00.call(Unknown Source)
        at java.util.concurrent.FutureTask.run(java.base@21.0.4/FutureTask.java:317)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(java.base@21.0.4/ThreadPoolExecutor.java:1144)
        at java.util.concurrent.ThreadPoolExecutor$Worker.run(java.base@21.0.4/ThreadPoolExecutor.java:642)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

   Locked ownable synchronizers:
        - <0x00000007149f0018> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)

"reconcile-pool-2" #42 [4113] prio=5 os_prio=0 cpu=298.10ms elapsed=205.10s tid=0x00007f58ac11c000 nid=4113 waiting on condition  [0x00007f5865afc000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x0000000714a10090> (a java.util.concurrent.FutureTask)
        at java.util.concurrent.locks.LockSupport.park(java.base@21.0.4/LockSupport.java:221)
        at java.util.concurrent.FutureTask.awaitDone(java.base@21.0.4/FutureTask.java:500)
        at java.util.concurrent.FutureTask.get(java.base@21.0.4/FutureTask.java:190)
        at vn.pay.reconcile.ReconcileService.aggregatePartition(ReconcileService.java:72)
        at vn.pay.reconcile.ReconcileService.lambda$run$0(ReconcileService.java:48)
        at vn.pay.reconcile.ReconcileService$$Lambda/0x00007f5888142a00.call(Unknown Source)
        at java.util.concurrent.FutureTask.run(java.base@21.0.4/FutureTask.java:317)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(java.base@21.0.4/ThreadPoolExecutor.java:1144)
        at java.util.concurrent.ThreadPoolExecutor$Worker.run(java.base@21.0.4/ThreadPoolExecutor.java:642)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

   Locked ownable synchronizers:
        - <0x00000007149f00c0> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)

"reconcile-pool-3" #43 [4114] prio=5 os_prio=0 cpu=305.77ms elapsed=205.10s tid=0x00007f58ac11e000 nid=4114 waiting on condition  [0x00007f58659fb000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x0000000714a100f8> (a java.util.concurrent.FutureTask)
        at java.util.concurrent.FutureTask.awaitDone(java.base@21.0.4/FutureTask.java:500)
        at java.util.concurrent.FutureTask.get(java.base@21.0.4/FutureTask.java:190)
        at vn.pay.reconcile.ReconcileService.aggregatePartition(ReconcileService.java:72)
        at vn.pay.reconcile.ReconcileService.lambda$run$0(ReconcileService.java:48)
        at java.util.concurrent.FutureTask.run(java.base@21.0.4/FutureTask.java:317)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(java.base@21.0.4/ThreadPoolExecutor.java:1144)
        at java.util.concurrent.ThreadPoolExecutor$Worker.run(java.base@21.0.4/ThreadPoolExecutor.java:642)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

   Locked ownable synchronizers:
        - <0x00000007149f0168> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)

"reconcile-pool-4" #44 [4115] prio=5 os_prio=0 cpu=301.02ms elapsed=205.10s tid=0x00007f58ac120000 nid=4115 waiting on condition  [0x00007f58658fa000]
   java.lang.Thread.State: WAITING (parking)
        - parking to wait for  <0x0000000714a10160> (a java.util.concurrent.FutureTask)
        at java.util.concurrent.FutureTask.get(java.base@21.0.4/FutureTask.java:190)
        at vn.pay.reconcile.ReconcileService.aggregatePartition(ReconcileService.java:72)
        at vn.pay.reconcile.ReconcileService.lambda$run$0(ReconcileService.java:48)
        at java.util.concurrent.FutureTask.run(java.base@21.0.4/FutureTask.java:317)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(java.base@21.0.4/ThreadPoolExecutor.java:1144)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

   Locked ownable synchronizers:
        - <0x00000007149f0210> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)

"reconcile-pool-5" #45 [4116] prio=5 os_prio=0 cpu=296.55ms elapsed=205.10s tid=0x00007f58ac122000 nid=4116 waiting on condition  [0x00007f58657f9000]
   java.lang.Thread.State: WAITING (parking)
        - parking to wait for  <0x0000000714a101c8> (a java.util.concurrent.FutureTask)
        at java.util.concurrent.FutureTask.get(java.base@21.0.4/FutureTask.java:190)
        at vn.pay.reconcile.ReconcileService.aggregatePartition(ReconcileService.java:72)
        at vn.pay.reconcile.ReconcileService.lambda$run$0(ReconcileService.java:48)
        at java.util.concurrent.FutureTask.run(java.base@21.0.4/FutureTask.java:317)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(java.base@21.0.4/ThreadPoolExecutor.java:1144)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

   Locked ownable synchronizers:
        - <0x00000007149f02b8> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)

"reconcile-pool-6" #46 [4117] prio=5 os_prio=0 cpu=309.41ms elapsed=205.10s tid=0x00007f58ac124000 nid=4117 waiting on condition  [0x00007f58656f8000]
   java.lang.Thread.State: WAITING (parking)
        - parking to wait for  <0x0000000714a10230> (a java.util.concurrent.FutureTask)
        at java.util.concurrent.FutureTask.get(java.base@21.0.4/FutureTask.java:190)
        at vn.pay.reconcile.ReconcileService.aggregatePartition(ReconcileService.java:72)
        at vn.pay.reconcile.ReconcileService.lambda$run$0(ReconcileService.java:48)
        at java.util.concurrent.FutureTask.run(java.base@21.0.4/FutureTask.java:317)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(java.base@21.0.4/ThreadPoolExecutor.java:1144)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

   Locked ownable synchronizers:
        - <0x00000007149f0360> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)

"reconcile-pool-7" #47 [4118] prio=5 os_prio=0 cpu=294.88ms elapsed=205.10s tid=0x00007f58ac126000 nid=4118 waiting on condition  [0x00007f58655f7000]
   java.lang.Thread.State: WAITING (parking)
        - parking to wait for  <0x0000000714a10298> (a java.util.concurrent.FutureTask)
        at java.util.concurrent.FutureTask.get(java.base@21.0.4/FutureTask.java:190)
        at vn.pay.reconcile.ReconcileService.aggregatePartition(ReconcileService.java:72)
        at vn.pay.reconcile.ReconcileService.lambda$run$0(ReconcileService.java:48)
        at java.util.concurrent.FutureTask.run(java.base@21.0.4/FutureTask.java:317)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(java.base@21.0.4/ThreadPoolExecutor.java:1144)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

   Locked ownable synchronizers:
        - <0x00000007149f0408> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)

"reconcile-pool-8" #48 [4119] prio=5 os_prio=0 cpu=300.20ms elapsed=205.10s tid=0x00007f58ac128000 nid=4119 waiting on condition  [0x00007f58654f6000]
   java.lang.Thread.State: WAITING (parking)
        - parking to wait for  <0x0000000714a10300> (a java.util.concurrent.FutureTask)
        at java.util.concurrent.FutureTask.get(java.base@21.0.4/FutureTask.java:190)
        at vn.pay.reconcile.ReconcileService.aggregatePartition(ReconcileService.java:72)
        at vn.pay.reconcile.ReconcileService.lambda$run$0(ReconcileService.java:48)
        at java.util.concurrent.FutureTask.run(java.base@21.0.4/FutureTask.java:317)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(java.base@21.0.4/ThreadPoolExecutor.java:1144)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

   Locked ownable synchronizers:
        - <0x00000007149f04b0> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)

"main" #1 [4097] prio=5 os_prio=0 cpu=1880.11ms elapsed=212.40s tid=0x00007f58ac028000 nid=4097 waiting on condition  [0x00007f58b33fe000]
   java.lang.Thread.State: WAITING (parking)
        - parking to wait for  <0x0000000714a0f010> (a java.util.concurrent.FutureTask)
        at java.util.concurrent.FutureTask.get(java.base@21.0.4/FutureTask.java:190)
        at vn.pay.reconcile.ReconcileJob.runNightly(ReconcileJob.java:33)

# Ghi chú: KHÔNG có dòng "Found one Java-level deadlock".
# reconcile-pool-1..8 là TẤT CẢ 8 thread của pool (pool core=max=8). Không thread nào đang
# chạy task con (computeChunk); mọi thread đều kẹt ở get() chờ task con.`
    },
    {
      name: 'pool-metrics-and-code.txt',
      lang: 'text',
      content: `# Metric wrapper quanh pool (đo tại 02:13:40)
reconcile.pool.size            = 8
reconcile.pool.activeCount     = 8        (cả 8 đang "bận")
reconcile.pool.queue.size      = 137      (task chờ trong LinkedBlockingQueue)
reconcile.pool.completedTask   = 0        (không task nào hoàn thành kể từ khi kẹt)
reconcile.pool.largestPoolSize = 8
# completedTask đứng yên; queue.size chỉ tăng (task cha/con mới được submit thêm trước khi kẹt lan)

# ReconcileService.java (trích, số dòng khớp dump)
public class ReconcileService {
    private final ExecutorService pool = Executors.newFixedThreadPool(8); // LinkedBlockingQueue unbounded

    public Report run(List<Partition> partitions) {
        List<Future<PartitionReport>> parents = new ArrayList<>();
        for (Partition p : partitions) {
            // (dòng 48) submit TASK CHA vào pool
            parents.add(pool.submit(() -> aggregatePartition(p)));
        }
        return merge(parents); // chờ từng future cha
    }

    PartitionReport aggregatePartition(Partition p) throws Exception {     // dòng 66
        List<Future<ChunkSum>> children = new ArrayList<>();
        for (Chunk c : p.chunks()) {
            // submit TASK CON vào CÙNG pool
            children.add(pool.submit(() -> computeChunk(c)));
        }
        long total = 0;
        for (Future<ChunkSum> f : children) {
            total += f.get().value();                                      // dòng 72: CHẶN chờ task con
        }
        return new PartitionReport(p.id(), total);
    }

    ChunkSum computeChunk(Chunk c) {
        // tính toán + vài truy vấn đọc DB (nhanh)
        return repo.sum(c);
    }
}`
    }
  ],
  questions: [
    'Giải thích vì sao cả 8 thread đều {{WAITING}} ở {{FutureTask.get}} và không thread nào chạy {{computeChunk}}. Tại sao hàng đợi có 137 task mà vẫn không tiến triển? Đây có phải deadlock theo nghĩa JVM báo "Found one Java-level deadlock" không?',
    'Mô tả điều kiện cần để lỗi này xảy ra (liên hệ kích thước pool, số task cha, việc task cha submit task con rồi {{get()}} trên cùng pool). Vì sao đôi khi chạy được một đoạn rồi mới kẹt?',
    'Đề xuất cách sửa an toàn: tách pool, dùng {{invokeAll}}, hoặc bỏ lồng nhau; nêu cách dùng {{get(timeout)}}/giới hạn hàng đợi để giảm blast radius. So sánh với {{ForkJoinPool}} + {{ManagedBlocker}} (gợi ý).'
  ],
  hints: [
    'Đếm thread {{reconcile-pool-*}}: đúng 8, trùng {{pool.size=8}} và đều dừng tại {{aggregatePartition(ReconcileService.java:72)}} → {{FutureTask.get}}. "Active" = 8, "completed" đứng yên. Vậy 8 "công nhân" đang làm gì? Họ có đang chạy {{computeChunk}} không, hay đang **ngồi chờ** kết quả của {{computeChunk}}?',
    'Task con ({{computeChunk}}) được {{submit}} vào **cùng pool** (cùng hàng đợi). Hàng đợi có 137 phần tử nhưng **không còn thread rảnh** để lấy task ra chạy, vì cả 8 thread đang bị {{get()}} chặn. Task con nằm trong hàng đợi → không ai chạy → {{get()}} không bao giờ trả về. Đây là **thread starvation deadlock** (kẹt do đói thread), khác deadlock monitor vòng tròn nên JVM **không** in "Found one Java-level deadlock".',
    'Điều kiện: số task cha đồng thời chiếm hết thread pool (= pool size) và mỗi cha chặn chờ con cũng cần thread của chính pool đó. Lúc đầu ít partition thì một số cha xong trước khi pool bão hòa; khi đủ nhiều partition đồng thời, 8 slot đều bị cha giữ → kẹt vĩnh viễn.'
  ],
  answer: `**Tóm tắt:** Đây là **thread starvation deadlock** (kẹt do đói thread / pool-induced deadlock): task **cha** ({{aggregatePartition}}, submit tại dòng 48) chiếm trọn 8 thread của pool và mỗi thread gọi {{FutureTask.get()}} (dòng 72) để chờ task **con** ({{computeChunk}}) — nhưng task con cũng được {{submit}} vào **chính pool 8 thread đó**. Khi cả 8 thread đều đang là task cha và đều đang {{get()}} chặn, **không còn thread nào rảnh** để lấy task con ra khỏi hàng đợi ({{queue.size=137}}). Task con không bao giờ chạy → {{get()}} không bao giờ trả về → 8 thread chờ mãi, {{completedTask}} đứng yên, CPU ~1%. JVM không báo "Found one Java-level deadlock" vì không có **chu trình giữ monitor/lock** kiểu cổ điển; đây là bế tắc tài nguyên (thread) do phụ thuộc ngược.

### Hình dung cơ chế (ví dụ đời thường)

Tưởng tượng một bếp có đúng **8 đầu bếp** (8 thread) và một hàng phiếu order (hàng đợi). Mỗi "món tổ hợp" (task cha) do 1 đầu bếp phụ trách: đầu bếp đó viết thêm 3 phiếu "món phụ" (task con) bỏ vào **cùng hàng phiếu**, rồi **đứng yên chờ** 3 món phụ xong mới ráp món tổ hợp ({{get()}}). Nếu lúc nào đó cả 8 đầu bếp đều đang làm món tổ hợp và đều đứng chờ món phụ, thì **không ai rảnh** để nấu món phụ — dù hàng phiếu món phụ đang đầy. Mọi người chờ nhau mãi. Không có ai cướp dao của ai (không có monitor deadlock), chỉ là hết người.

~~~seq
title: Pool 8 thread - cha chờ con trên cùng pool (kẹt)
actors: Cha1..Cha8(thread) | Queue | ConTasks
Cha1..Cha8(thread) -> Queue: submit computeChunk (task con)
Cha1..Cha8(thread) -> Cha1..Cha8(thread): FutureTask.get() BLOCK/WAITING chờ con xong
note Queue: 137 task con nằm chờ, KHÔNG có thread rảnh lấy ra
Queue -> Cha1..Cha8(thread): (không xảy ra) vì 0 thread rảnh
~~~

### Phân tích dump (đối chiếu số liệu)

- **8 thread, cả 8 cùng trạng thái:** {{reconcile-pool-1}}..{{reconcile-pool-8}} (đúng pool core=max=8, {{pool.size=8}}, {{activeCount=8}}) đều {{java.lang.Thread.State: WAITING (parking)}} tại {{FutureTask.get}} (dòng 190) ← {{aggregatePartition(ReconcileService.java:72)}} ← lambda {{run$0}} (dòng 48) ← {{FutureTask.run}} ← {{ThreadPoolExecutor.runWorker}}. Nghĩa là mỗi thread **đang thực thi một task cha** và đang {{get()}} chờ task con.
- **Đang chờ cái gì:** mỗi thread {{- parking to wait for <0x...> (a java.util.concurrent.FutureTask)}} — các địa chỉ FutureTask khác nhau ({{0x...0028, 0090, 00f8, 0160, 01c8, 0230, 0298, 0300}}) là các vé của từng task con. Không thread nào đang chạy {{computeChunk}}.
- **Hàng đợi đầy task mà không chạy:** {{queue.size=137}}, {{completedTask=0}} (đứng yên). Task con đã được submit (nằm trong {{LinkedBlockingQueue}}) nhưng {{ThreadPoolExecutor}} chỉ lấy task từ hàng đợi khi có worker vào vòng {{runWorker/getTask}} — mà cả 8 worker đang kẹt bên trong {{FutureTask.get}}, chưa quay lại vòng lấy task. Vì vậy hàng đợi có thể lớn vô hạn, tiến độ vẫn 0.
- **Không phải deadlock monitor:** dump ghi rõ "KHÔNG có dòng Found one Java-level deadlock". JVM chỉ phát hiện deadlock khi có chu trình chờ **monitor/ownable synchronizer** ({{synchronized}}, {{ReentrantLock}}). {{FutureTask.get()}} dùng {{LockSupport.park}} chờ kết quả task — không tạo chu trình monitor mà JVM nhận diện. Các {{Locked ownable synchronizers}} ({{ReentrantLock$NonfairSync}}) là lock nội bộ worker của {{ThreadPoolExecutor}}, không phải chu trình.
- **Sức khỏe giả:** CPU ~1% (thread {{parked}} không tốn CPU), DB rảnh, heap ổn, không exception — dễ bị chẩn đoán nhầm là "job chậm" hay "DB treo" nếu không nhìn jstack.

### Điều kiện xảy ra (vì sao chạy được đoạn rồi mới kẹt)

- **Điều kiện đủ:** (1) task cha chạy **trên** pool P và (2) bên trong cha {{submit}} task con vào **cùng** pool P rồi (3) {{get()/join()}} chờ con **không timeout**, trong khi (4) số task cha đồng thời đang chiếm giữ thread >= kích thước pool. Khi (4) đúng, mọi thread của P đều là cha đang chờ → không ai chạy con → kẹt vĩnh viễn.
- **Vì sao hồi phục rồi kẹt lại:** lúc đầu số partition nhỏ, một vài task cha chiếm < 8 thread hoặc xen kẽ hoàn thành (con có cơ hội chạy xen giữa lúc cha chưa {{get}} ngay lập tức), nên tiến triển. Khi batch lớn hơn (nhiều partition nộp gần nhau), 8 task cha kịp chiếm đủ 8 thread trước khi con hoàn thành → rơi vào trạng thái bão hòa không thoát. {{newFixedThreadPool}} dùng {{LinkedBlockingQueue}} **không giới hạn**, nên hàng đợi phình mãi (nguy cơ OOM) thay vì từ chối task.
- **Restart chỉ "chữa cháy":** trạng thái kẹt nằm trong cấu trúc phụ thuộc task tại thời điểm đó; dữ liệu lặp lại sẽ tái hiện.

### Cách sửa

**Nguyên tắc:** một task đang chạy trên pool P **không được** chặn chờ một task khác mà chính nó nộp vào **cùng** pool P có giới hạn. (Ngắt vòng phụ thuộc tài nguyên.)

**1) Tách pool (đơn giản, rõ ràng nhất):**
~~~java
// pool cha (điều phối) và pool con (tính toán) TÁCH BIỆT, đều có giới hạn
private final ExecutorService parentPool = Executors.newFixedThreadPool(4);
private final ExecutorService childPool  = Executors.newFixedThreadPool(8);

PartitionReport aggregatePartition(Partition p) throws Exception {
    List<Future<ChunkSum>> children = new ArrayList<>();
    for (Chunk c : p.chunks()) {
        children.add(childPool.submit(() -> computeChunk(c))); // con vào childPool
    }
    long total = 0;
    for (Future<ChunkSum> f : children) {
        total += f.get(30, TimeUnit.SECONDS).value(); // có timeout (xem dưới)
    }
    return new PartitionReport(p.id(), total);
}
~~~
Cha giữ thread của {{parentPool}} và chờ; con chạy trên {{childPool}} độc lập → con luôn có thread để chạy. Cần đặt tên thread, giới hạn hàng đợi, và chính sách từ chối ({{RejectedExecutionHandler}}) cho cả hai.

**2) Bỏ lồng nhau — để task cha tự tính con tuần tự, chỉ song song hóa ở một mức:**
~~~java
// Chỉ song song theo partition (1 mức). Bên trong partition tính tuần tự.
PartitionReport aggregatePartition(Partition p) {
    long total = 0;
    for (Chunk c : p.chunks()) total += computeChunk(c).value(); // không submit, không get
    return new PartitionReport(p.id(), total);
}
~~~
Mất song song mức chunk nhưng loại hẳn nguy cơ kẹt; thường đủ nhanh nếu chunk đã là đơn vị chia hợp lý. Đo trước khi phức tạp hóa.

**3) Dùng {{invokeAll}} / hoàn thành rồi mới tổng hợp (fork-join một pha):** submit toàn bộ task con cùng lúc, thu {{Future}} rồi {{get}} — nhưng **thực hiện từ một thread KHÔNG thuộc pool chạy con** (ví dụ thread gọi {{run}}), hoặc dùng {{invokeAll}} để chạy và chờ theo ngữ nghĩa của {{ExecutorService}}. Tránh pattern "thread của pool A submit vào A rồi tự chờ".

**4) {{ForkJoinPool}} + {{ManagedBlocker}} (nâng cao):** {{ForkJoinPool}} có cơ chế bù thread khi task báo sẽ block ({{ForkJoinPool.managedBlock}}), nên {{ForkJoinTask.join()}}/một số API có thể tránh đói trong cùng {{ForkJoinPool}}. Nhưng code phải dùng đúng {{ForkJoinTask}}/{{ManagedBlocker}}; {{Future.get()}} trên {{ExecutorService}} thường **không** được bù. Chỉ dùng khi team hiểu rõ.

**Giảm blast radius (nên làm thêm dù chọn cách nào):**
- **{{get(timeout, unit)}} thay vì {{get()}}:** kẹt/lỗi sẽ ném {{TimeoutException}} thay vì treo vĩnh viễn; bắt exception, hủy task ({{future.cancel(true)}}) và log + metric. Lưu ý {{cancel(true)}} chỉ interrupt — {{computeChunk}} phải tôn trọng interrupt.
- **Giới hạn hàng đợi:** thay {{newFixedThreadPool}} (unbounded) bằng {{new ThreadPoolExecutor(n,n,0,SECONDS,new ArrayBlockingQueue<>(M), handler)}} với {{RejectedExecutionHandler}} (fail fast / {{CallerRunsPolicy}} có kiểm soát). Hàng đợi vô hạn che giấu nghẽn và gây OOM.
- **Giám sát:** cảnh báo khi {{activeCount == poolSize}} kéo dài và {{completedTaskCount}} không tăng, hoặc {{queueSize}} vượt ngưỡng; export tên pool rõ ràng.

### So sánh nhanh

| Cách | Tránh kẹt? | Độ phức tạp | Ghi chú |
|---|---|---|---|
| Tách pool cha/con | Có | Thấp-vừa | Rõ, phải tune 2 pool |
| Bỏ lồng (1 mức song song) | Có | Thấp | Đơn giản, có thể chậm hơn |
| ForkJoinPool + ManagedBlocker | Có (đúng cách) | Cao | Dễ dùng sai, cần hiểu sâu |
| Giữ nguyên + chỉ thêm timeout | Không hết (vẫn đói), chỉ hết treo vô hạn | Thấp | Cứu blast radius, không phải fix gốc |

### Bẫy hay gặp

- Nghĩ "8 thread là nhiều" — kẹt phụ thuộc **cấu trúc phụ thuộc** (cha chờ con cùng pool), không phụ thuộc con số tuyệt đối; pool 100 thread cũng kẹt nếu 100 cha đều chờ con trên pool đó.
- Tăng {{nThreads}}: chỉ hoãn lúc kẹt (cần nhiều partition hơn để bão hòa), không sửa nguyên nhân.
- Dùng {{supplyAsync}}/{{CompletableFuture}} mặc định: cũng rơi vào {{ForkJoinPool.commonPool()}} dùng chung — cùng họ vấn đề.
- Nhầm với deadlock monitor: đi tìm "lock held" sẽ không thấy chu trình; phải nhìn {{FutureTask.get}} + "ai chạy task được {{get}} chờ".
- Bỏ quên {{get()}} không timeout trên đường chạy production: một lần kẹt = treo mãi.

> Senior tip: Mọi chỗ {{submit}} task A rồi trong A lại {{submit}}+{{get/join}} task B, hãy tự hỏi: "B có chạy trên **cùng** bể bị giới hạn với A không?". Nếu có, đó là bùng mìn. Quy tắc review: (1) không chặn chờ task con trên cùng {{ExecutorService}} bị giới hạn; (2) song song hóa **một mức** trừ khi có lý do đo đạc; (3) mọi {{Future.get}} trên luồng production phải có timeout; (4) pool phải có hàng đợi giới hạn + metric (active, queue, completed) + alert "completed đứng yên mà active==max". Vẽ sơ đồ phụ thuộc cha→con theo pool trước khi code thường rẻ hơn nhiều so với debug jstack lúc 2 giờ sáng.`,
  rubric: [
    'Chỉ ra cả 8 thread {{reconcile-pool-1..8}} đều {{WAITING}} tại {{FutureTask.get}} ({{aggregatePartition ReconcileService.java:72}} ← {{lambda run$0:48}}) chờ các {{FutureTask}} con; {{activeCount=8 == pool.size}}, {{completedTask=0}}, {{queue.size=137}} có task con nhưng không thread rảnh chạy {{computeChunk}}. Kết luận đúng: thread starvation / pool-induced deadlock, KHÔNG phải deadlock monitor vòng tròn nên JVM không in "Found one Java-level deadlock".',
    'Giải thích điều kiện: task cha chạy trên pool P submit task con vào cùng P rồi {{get()}} chặn; khi số cha đồng thời >= kích thước pool thì mọi thread P bị chiếm giữ chờ con → con không ai chạy. Nêu vì sao chạy được đoạn rồi kẹt (chưa bão hòa → bão hòa) và hàng đợi {{LinkedBlockingQueue}} unbounded phình/không cứu được.',
    'Đề xuất sửa gốc: tách pool cha/con hoặc bỏ lồng (song song 1 mức) hoặc cơ chế fork-join phù hợp ({{invokeAll}} từ thread ngoài, gợi ý {{ForkJoinPool+ManagedBlocker}}); kèm giảm blast radius: {{get(timeout)}}, giới hạn hàng đợi + {{RejectedExecutionHandler}}, metric/alert (completed đứng yên, active==max).'
  ],
  tags: ['thread-pool', 'futuretask', 'starvation-deadlock', 'executorservice', 'fixedthreadpool', 'jstack']
},
{
  id: 'lab-thread-013',
  category: 'thread',
  title: 'Virtual threads pinned by synchronized around JDBC calls (batch 5000 customers)',
  level: 'senior',
  scenario: `**Bối cảnh:** Batch xử lý 5000 khách hàng trên Spring Boot 3.4, Java 21, pod 8 vCPU. Mỗi khách cần một truy vấn SELECT tổng hợp (~50ms) qua JdbcTemplate. Code bọc lời gọi repository trong khối {{synchronized(customer)}} — mỗi khách một monitor riêng (theo thói quen bảo vệ state customer). Dùng {{Executors.newVirtualThreadPerTaskExecutor()}} để tận dụng virtual thread. Baseline platform thread ({{ExecutorService}} cố định 200 thread): wall-clock 1,3s, Hikari active max 198/200, CPU ~80%. Sau khi đổi sang virtual thread: wall-clock 31s (chậm gấp ~24 lần), Hikari active chỉ 8, CPU ~5%, không OOM, heap ổn định. {{jstack}} chỉ thấy 8 carrier thread {{ForkJoinPool-1-worker-*}}, mỗi cái {{Carrying virtual thread #N}} và đứng trong JDBC; {{jcmd Thread.dump_to_file}} cho thấy hàng nghìn virtual thread chưa mount được (đang chờ carrier). Bật {{jdk.tracePinnedThreads=full}} in ra nhiều dòng {{reason:MONITOR}} kèm {{<== monitors:1}} tại BatchService.java:44.`,
  artifacts: [
    {
      name: 'jstack-vt-batch-01.txt',
      lang: 'text',
      content: `2026-11-12 03:45:12
Full thread dump OpenJDK 64-Bit Server VM (21.0.5+11-LTS-151 mixed mode, sharing):

"ForkJoinPool-1-worker-1" #21 daemon prio=5 os_prio=0 cpu=8123.45ms elapsed=480.21s tid=0x00007f8a1c01a000 nid=0x1a2b runnable  [0x00007f8a0c1fd000]
   Carrying virtual thread #12
        at jdk.internal.misc.Unsafe.park(java.base@21.0.5/Native Method)
        at java.base/java.lang.VirtualThread.parkOnCarrierThread(java.base@21.0.5/VirtualThread.java:677)
        at java.base/sun.nio.ch.NioSocketImpl.park(java.base@21.0.5/NioSocketImpl.java:181)
        at java.base/sun.nio.ch.NioSocketImpl.implRead(java.base@21.0.5/NioSocketImpl.java:330)
        at java.base/java.net.SocketInputStream.socketRead0(java.base@21.0.5/Native Method)
        at com.example.batch.CustomerRepository.findById(CustomerRepository.java:18)
        at com.example.batch.BatchService.lambda$process$0(BatchService.java:44)
        at java.base/java.lang.VirtualThread.run(java.base@21.0.5/VirtualThread.java:309)

"ForkJoinPool-1-worker-2" #22 daemon prio=5 os_prio=0 cpu=7987.12ms elapsed=480.21s tid=0x00007f8a1c01c000 nid=0x1a2c runnable  [0x00007f8a0c0fc000]
   Carrying virtual thread #13
        ... (same stack, BatchService.java:44 -> CustomerRepository.findById -> JDBC socket read) ...

... (8 carrier threads, mỗi cái carrying một virtual thread; 4992 virtual thread còn lại unmounted, không xuất hiện trong jstack) ...
`
    },
    {
      name: 'trace-pinned-threads.log',
      lang: 'text',
      content: `Thread[#42,ForkJoinPool-1-worker-3,5,CarrierThreads] reason:MONITOR
    java.base/java.lang.VirtualThread$VThreadContinuation.onPinned(VirtualThread.java:183)
    java.base/jdk.internal.vm.Continuation.onPinned0(Continuation.java:393)
    java.base/java.lang.VirtualThread.parkOnCarrierThread(VirtualThread.java:677)
    java.base/sun.nio.ch.NioSocketImpl.park(NioSocketImpl.java:181)
    java.base/sun.nio.ch.NioSocketImpl.implRead(NioSocketImpl.java:330)
    java.base/java.net.SocketInputStream.socketRead0(SocketInputStream.java:83)
    com.example.batch.CustomerRepository.findById(CustomerRepository.java:18)
    com.example.batch.BatchService.lambda$process$0(BatchService.java:44) <== monitors:1
    java.base/java.lang.VirtualThread.run(VirtualThread.java:309)

Thread[#43,ForkJoinPool-1-worker-5,5,CarrierThreads] reason:MONITOR
    ... (same pattern; jdk.tracePinnedThreads lọc stack trùng theo vị trí) ...`
    }
  ],
  questions: [
    'Tại sao virtual threads bị chậm hơn platform threads khi bọc JDBC trong {{synchronized(customer)}}? Giải thích cơ chế pin carrier thread và vì sao nó triệt tiêu lợi ích của virtual thread.',
    'Dòng {{<== monitors:1}} trong log {{jdk.tracePinnedThreads=full}} và dòng {{Carrying virtual thread #N}} trong jstack chỉ ra điều gì? Làm sao xác định vị trí code gây pin chính xác từ artifact?',
    'So sánh hai cách sửa: (1) thay {{synchronized}} bằng {{ReentrantLock}} trên từng customer, (2) dùng {{Semaphore}} giới hạn concurrency bằng kích thước Hikari pool. Khi nào nên dùng cách nào? JEP 491 (JDK 24) thay đổi hành vi {{synchronized}} như thế nào?'
  ],
  hints: [
    'Virtual thread chạy trên carrier thread (ForkJoinPool worker). Khi vào {{synchronized(customer)}} rồi block trong JDBC, JVM pin carrier — carrier không unmount được virtual thread để chạy virtual thread khác. Mặc định chỉ có ~số CPU core carrier (8 vCPU → 8 carrier), nên concurrency giảm từ 200 xuống 8; 5000 task × 50ms / 8 ≈ 31s.',
    'Log {{jdk.tracePinnedThreads=full}} in {{reason:MONITOR}} và gắn {{<== monitors:1}} vào frame giữ monitor (BatchService.java:44). jstack không liệt kê virtual thread unmounted; nó chỉ hiện carrier qua dòng {{Carrying virtual thread #N}}. Dùng {{jcmd Thread.dump_to_file}} để thấy toàn bộ virtual thread. JDK 21-23 hỗ trợ flag này; JDK 24 gỡ bỏ (JEP 491).'
  ],
  answer: `**Tóm tắt:** {{synchronized(customer)}} pin carrier thread của virtual thread trong JDK 21-23 khi virtual thread block trong JDBC. Mặc định chỉ có ~8 carrier (8 vCPU), nên concurrency giảm từ 200 platform thread xuống 8 → throughput sụt từ 1,3s xuống 31s. Fix: dùng {{ReentrantLock}} trên từng customer (không pin) hoặc {{Semaphore}} giới hạn concurrency = Hikari pool size. JEP 491 (JDK 24) làm {{synchronized}} không còn pin (kể cả khi chờ monitor và {{Object.wait}}), nhưng vẫn serialize theo từng monitor; với lock per-customer thì không tranh chấp chéo.

### Nguyên nhân gốc

Virtual thread được thiết kế để unmount khỏi carrier thread khi blocking (I/O, sleep, park). Tuy nhiên, trong JDK 21-23, khi virtual thread **nắm monitor** của một khối {{synchronized}}, JVM pin nó vào carrier: carrier không thể unmount cho tới khi thoát khối. Nếu bên trong khối có blocking I/O (ở đây là JDBC socket read), carrier bị chiếm dụng suốt thời gian đó. Mặc định scheduler chỉ có số carrier xấp xỉ số CPU khả dụng (8 vCPU → 8 carrier), nên số task chạy đồng thời trong DB giảm từ 200 xuống 8. 5000 task × 50ms / 8 ≈ 31s; platform 200 thread: 5000 × 50ms / 200 ≈ 1,3s.

JDK 21-23 còn pin cả khi virtual thread **chờ vào** monitor (blocking to acquire) và khi {{Object.wait()}}. Chỉ {{synchronized}} (native monitor) gây pin; {{ReentrantLock}}, {{Semaphore}}, {{CountDownLatch}}... là Java thuần → không pin. Native frame/JNI cũng pin.

### Dẫn chứng (trích artifact)

**jstack (jstack-vt-batch-01.txt):**
- jstack chỉ liệt kê platform thread; virtual thread unmounted không xuất hiện. Ở đây thấy 8 carrier {{ForkJoinPool-1-worker-*}}, mỗi cái có dòng {{Carrying virtual thread #N}} và stack dừng tại {{BatchService.java:44}} → {{CustomerRepository.findById}} → JDBC socket read.
- Các carrier đều {{runnable}} và {{cpu}} tăng đều; đây là dấu hiệu carrier bị chiếm dụng, không phải virtual thread chạy song song.

**trace-pinned-threads.log ({{jdk.tracePinnedThreads=full}}):**
- Dòng đầu: {{Thread[#42,ForkJoinPool-1-worker-3,5,CarrierThreads] reason:MONITOR}}.
- Frame {{com.example.batch.BatchService.lambda$process$0(BatchService.java:44) <== monitors:1}} chỉ đúng vị trí {{monitorenter}} — khối {{synchronized(customer)}} bọc {{repo.findById}}.
- Dùng {{jcmd <pid> Thread.dump_to_file -format=text}} để thấy hàng nghìn virtual thread chưa mount được (đang chờ carrier).

### Cách sửa

**Cách 1: {{ReentrantLock}} trên từng customer (không pin)**
~~~java
private final ConcurrentHashMap<Long, Lock> locks = new ConcurrentHashMap<>();

public Customer process(Long id) {
    Lock lock = locks.computeIfAbsent(id, k -> new ReentrantLock());
    lock.lock();
    try {
        return repo.findById(id); // blocking I/O, virtual thread unmount bình thường
    } finally {
        lock.unlock();
    }
}
~~~
{{ReentrantLock}} dùng AQS Java → virtual thread unmount khi park; carrier tự do chạy virtual thread khác. Lưu ý: lock phải **per-customer**, không phải một lock toàn cục — lock toàn cục vẫn serialize mọi task (dù không pin).

**Cách 2: {{Semaphore}} giới hạn concurrency = Hikari pool size**
~~~java
private final Semaphore dbPermits = new Semaphore(20); // = Hikari maximumPoolSize

public Customer process(Long id) {
    dbPermits.acquire();
    try {
        return repo.findById(id);
    } finally {
        dbPermits.release();
    }
}
~~~
{{Semaphore}} cũng không pin. Lợi ích: giới hạn đúng số connection, tránh bão hòa pool và timeout lấy connection.

**Cách 3 (JDK 24+): JEP 491**
Từ JDK 24, JVM theo dõi monitor theo virtual thread, nên {{synchronized}} không còn pin khi block trong khối, khi chờ monitor, hay {{Object.wait()}}. {{synchronized}} vẫn serialize **theo từng monitor**, nhưng với lock per-customer thì các task khác customer không bị chặn. {{jdk.tracePinnedThreads}} bị gỡ bỏ (đặt cũng không có tác dụng); JFR event {{jdk.VirtualThreadPinned}} vẫn còn cho native/JNI. Nếu giữ {{synchronized}} bọc I/O, vẫn nên giới hạn concurrency DB bằng {{Semaphore}}.

### Phòng ngừa

- **Code review rule:** Báo đỏ mọi {{synchronized}} bọc I/O (DB, HTTP, file) trong code dùng virtual thread; thay bằng {{ReentrantLock}}/{{Semaphore}} hoặc thu hẹp critical section.
- **Test pinning:** JDK 21-23 dùng {{jdk.tracePinnedThreads=short}}; JDK 24+ dùng JFR event {{jdk.VirtualThreadPinned}}. Alert nếu có pin trong workload production-like.
- **Giám sát:** Carrier utilization; nếu carrier 100% busy mà virtual thread queue lớn → nghi pin. Dùng {{jcmd Thread.dump_to_file}} (jstack không thấy virtual thread unmounted).
- **HikariCP sizing:** connections = ((core_count * 2) + effective_spindle_count) tính theo **DB server**, không phải app; virtual thread không thay thế connection pool.
- **Nâng cấp JDK:** JDK 24 bỏ pin cho {{synchronized}}, nhưng vẫn cần giới hạn concurrency xuống tài nguyên hữu hạn.

> Senior tip: Virtual thread không phải "bùa phép" — nó chỉ unmount khi blocking. Trong JDK 21-23, {{synchronized}} bọc I/O là bẫy pin kinh điển: carrier (vài CPU core) bị chiếm dụng, throughput tụt về mức "số carrier". Nguyên tắc: không giữ monitor qua I/O; dùng {{ReentrantLock}}/{{Semaphore}}; giới hạn concurrency xuống DB bằng {{Semaphore}}. Và nhớ jstack không thấy virtual thread unmounted — dùng {{jcmd Thread.dump_to_file}}.`,
  rubric: [
    'Chỉ ra {{synchronized(customer)}} pin carrier thread (JDK 21-23) khi virtual thread block trong JDBC; carrier không unmount được, nên concurrency giảm từ 200 xuống ~8 (số CPU core), throughput sụt từ 1,3s xuống 31s.',
    'Trích dẫn artifact: jstack có 8 carrier {{ForkJoinPool-1-worker-*}} với {{Carrying virtual thread #N}} và stack tại {{BatchService.java:44}}; trace log có {{reason:MONITOR}} và {{<== monitors:1}} tại dòng 44. Giải thích jstack không thấy virtual thread unmounted, phải dùng {{jcmd Thread.dump_to_file}}.',
    'Đề xuất sửa đúng: {{ReentrantLock}} per-customer hoặc {{Semaphore}} = Hikari pool size, giải thích VÌ SAO không pin (Java thuần). Nêu JEP 491 (JDK 24) bỏ pin cho {{synchronized}} (kể cả chờ monitor, Object.wait) nhưng vẫn serialize theo monitor; {{jdk.tracePinnedThreads}} bị gỡ bỏ.'
  ],
  tags: ['virtual-thread', 'pinning', 'jdbc', 'synchronized', 'jdk-21', 'jep-491', 'reentrantlock', 'semaphore', 'hikaricp']
},
{
  id: 'lab-thread-014',
  category: 'thread',
  title: 'CPU 100% do cờ không volatile trong busy-wait loop (Java 17)',
  level: 'senior',
   scenario: `**Bối cảnh:** Dịch vụ thanh toán Java 17 (Spring Boot 3.2) chạy trên Kubernetes pod 2 vCPU. Một luồng nền (background worker) poll trạng thái từ biến {{boolean shutdown = false}} để dừng vòng lặp xử lý. Lúc 14:22, CPU pod tăng lên ~100% (1/2 core), latency API tăng từ 15ms lên 2s, không GC spike, heap ổn định. {{top -H}} chỉ ra một thread Java (TID 4112) chiếm ~100% CPU. {{jstack}} khớp nid=0x1010 (hex của 4112) dừng tại vòng lặp:
~~~java
while (!shutdown) {
    // busy wait
}
~~~
Biến {{shutdown}} KHÔNG có {{volatile}}. JIT tối ưu hoisting read ra khỏi vòng lặp → thread quay vòng vô hạn đọc giá trị cached (false) trong register, không thấy HTTP handler set {{shutdown = true}}. Fix: thêm {{volatile}} hoặc dùng {{AtomicBoolean}}.
Ngoài ra, code dùng {{HashMap}} chung giữa các thread (không đồng bộ) để cache metadata — rủi ro mất update, entry biến mất, size sai khi resize đồng thời (JDK 7 có thể tạo vòng lặp vô hạn, JDK 8+ không còn vòng lặp nhưng vẫn hỏng dữ liệu).`,
  artifacts: [
    {
      name: 'top-H-output.txt',
      lang: 'text',
      content: `PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND
4112 root      20   0  452312  12456   3212 R  99.7   1.5   5:21.45 java
4113 root      20   0  452312  12456   3212 S   0.3   1.5   0:00.12 java
4114 root      20   0  452312  12456   3212 S   0.1   1.5   0:00.08 java
4115 root      20   0  452312  12456   3212 S   0.0   1.5   0:00.05 java
`
    },
    {
      name: 'jstack-cpu-100.txt',
      lang: 'text',
      content: `2026-11-13 14:25:10
Full thread dump OpenJDK 64-Bit Server VM (17.0.12+7-LTS-151 mixed mode, sharing):

"payment-worker-1" #21 prio=5 os_prio=0 cpu=321450.00ms elapsed=321.45s tid=0x00007f5a1c001000 nid=0x1010 runnable  [0x00007f5a0c1fd000]
   java.lang.Thread.State: RUNNABLE
        at com.example.payment.PaymentWorker.run(PaymentWorker.java:12)
        at java.lang.Thread.run(java.base@17.0.12/Thread.java:833)

   Locked ownable synchronizers:
        - None

"http-nio-8080-exec-1" #25 prio=5 os_prio=0 cpu=12.34ms elapsed=310.12s tid=0x00007f5a1c002000 nid=0x1014 waiting on condition  [0x00007f5a0c0fc000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@17.0.12/Native Method)
        - parking to wait for  <0x000000076a1b0010> (a java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject)
        at java.util.concurrent.locks.LockSupport.park(java.base@17.0.12/LockSupport.java:221)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject.await(java.base@17.0.12/AbstractQueuedSynchronizer.java:2153)
        at java.util.concurrent.LinkedBlockingQueue.take(java.base@17.0.12/LinkedBlockingQueue.java:443)
        at java.util.concurrent.ThreadPoolExecutor.getTask(java.base@17.0.12/ThreadPoolExecutor.java:1087)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(java.base@17.0.12/ThreadPoolExecutor.java:1144)
        at java.util.concurrent.ThreadPoolExecutor$Worker.run(java.base@17.0.12/ThreadPoolExecutor.java:642)
        at java.lang.Thread.run(java.base@17.0.12/Thread.java:833)

   Locked ownable synchronizers:
        - None

... (other threads normal) ...
`
    },
    {
      name: 'PaymentWorker.java',
      lang: 'java',
      content: `package com.example.payment;

import java.util.HashMap;
import java.util.Map;

public class PaymentWorker implements Runnable {
    private boolean shutdown = false; // NOT volatile
    private final Map<String, String> metadataCache = new HashMap<>(); // shared, unsynchronized

    @Override
    public void run() {
        while (!shutdown) {
            // busy-wait: no sleep, no park, no yield
        }
        metadataCache.clear();
    }

    public void requestShutdown() {
        shutdown = true;
    }

    public void putMetadata(String key, String value) {
        metadataCache.put(key, value);
    }

    public String getMetadata(String key) {
        return metadataCache.get(key);
    }
}
`
    }
  ],
  questions: [
    'Tại sao thread payment-worker-1 tiêu thụ 100% CPU? Giải thích cơ chế JIT hoisting read của biến không volatile ra khỏi vòng lặp.',
    'Làm sao để đổi TID từ {{top -H}} (thập phân 4112) sang nid trong {{jstack}} (hex 0x1010)? Khi nào nid in thập phân thay vì hex (JDK version)?',
    'Biến {{metadataCache}} ({{HashMap}} dùng chung không đồng bộ) gây rủi ro gì trên Java 17? So sánh với JDK 7 (vòng lặp vô hạn khi resize) và nêu cách sửa an toàn.'
  ],
  hints: [
    'Biến {{shutdown}} không {{volatile}}. JIT (C2) biên dịch vòng lặp {{while (!shutdown)}}, thấy {{shutdown}} không thay đổi trong phương thức → hoist read ra khỏi loop (cache vào register). Thread chạy {{while (cachedFalse)}} vô hạn, không bao giờ thấy {{shutdown = true}} từ thread khác. CPU 100% vì vòng lặp rỗng chạy liên tục.',
    '{{top -H}} ra TID thập phân (4112). Chuyển hex: 4112 = 0x1010. JDK 17 in nid hex (0x1010). JDK 18+ in nid thập phân. Khớp nid trong jstack: {{nid=0x1010}} chính là thread payment-worker-1.'
  ],
  answer: `**Tóm tắt:** Biến {{shutdown}} thiếu {{volatile}} khiến JIT hoist read ra khỏi vòng lặp {{while (!shutdown)}} → thread quay vòng vô hạn (busy-wait) tiêu thụ 100% CPU. {{top -H}} TID 4112 → hex 0x1010 khớp {{nid=0x1010}} trong jstack (JDK 17 in hex). Fix: thêm {{volatile}} hoặc dùng {{AtomicBoolean}}. Bên cạnh đó, {{HashMap}} dùng chung không đồng bộ rủi ro mất update, entry biến mất, size sai khi resize đồng thời (JDK 7 có thể vòng lặp vô hạn; JDK 8+ không còn vòng lặp nhưng vẫn hỏng dữ liệu) → dùng {{ConcurrentHashMap}} hoặc immutable snapshot.

### Nguyên nhân gốc

**1. Busy-wait do thiếu {{volatile}} (root cause CPU 100%):**
Trong Java Memory Model, viết/đọc biến non-volatile không có *happens-before* giữa các thread. JIT compiler (C2) khi biên dịch nóng (tiered compilation) thấy vòng lặp {{while (!shutdown)}} mà biến {{shutdown}} không bị ghi trong phương thức {{run()}} → tối ưu: đọc {{shutdown}} **một lần** vào register, sau đó vòng lặp kiểm tra giá trị cached đó. Thread khác (HTTP handler) gọi {{requestShutdown()}} ghi {{shutdown = true}} vào main memory, nhưng worker thread vẫn đọc register cũ (false) → vòng lặp không bao giờ thoát → CPU 100% (runnable, không park, không yield).

Đây là hành vi **đúng chuẩn JMM** — không phải bug JVM. {{volatile}} tạo *happens-before*: write volatile {{happens-before}} read volatile sau đó. {{AtomicBoolean}} dùng {{VarHandle}}/{{Unsafe}} có semantics tương tự.

**2. {{HashMap}} dùng chung không đồng bộ (rủi ro phụ):**
{{metadataCache}} là {{HashMap}} truy cập từ nhiều thread ({{putMetadata}}, {{getMetadata}}, {{clear}} trong {{run()}}). JDK 7 resize có thể tạo vòng lặp {{Entry.next}} khi hai thread cùng resize → {{get}} lặp vô hạn. JDK 8+ resize giữ thứ tự, không còn vòng lặp đó, nhưng race vẫn gây:
- Mất update: ghi đè bucket, size sai.
- Entry biến mất / dữ liệu không nhất quán (key tìm không thấy dù đã put).
Không gây CPU 100% nhưng gây logic error production.

### Dẫn chứng (trích artifact)

**top-H-output.txt:**
- Dòng 2: {{4112 ... R 99.7% ... java}}. TID 4112 là thread nóng nhất; các thread khác ~0%.

**jstack-cpu-100.txt:**
- Thread {{"payment-worker-1" #21 ... nid=0x1010 runnable}} tại {{PaymentWorker.run(PaymentWorker.java:12)}} — dòng 12 là:
~~~java
while (!shutdown) {
    // busy wait
}
~~~
- {{cpu=321450.00ms}} ≈ {{elapsed=321.45s}} → thread dùng gần 100% CPU liên tục.
- Chuyển đổi: 4112 (dec) = 0x1010 (hex). **Khớp chính xác**.
- Lưu ý: JDK 17 in nid **hex** (0x1010). JDK 18+ in **thập phân** (4112). Xác nhận JVM 17.0.12.

**PaymentWorker.java (source):**
- Dòng 7: {{private boolean shutdown = false;}} — **không volatile**.
- Dòng 12:
~~~java
while (!shutdown) {
    // busy-wait
}
~~~
— busy-wait không {{Thread.sleep}}, không {{LockSupport.park}}.
- Dòng 19: {{shutdown = true;}} — write từ thread khác (không synchronized/volatile).
- Dòng 8: {{private final Map<String, String> metadataCache = new HashMap<>();}} — dùng chung, không đồng bộ.

### Cách sửa

**Fix 1 (root cause): Thêm {{volatile}} cho cờ dừng**
~~~java
private volatile boolean shutdown = false;
~~~
Hoặc dùng {{AtomicBoolean}} (khuyên dùng cho code mới, API rõ ràng):
~~~java
private final AtomicBoolean shutdown = new AtomicBoolean(false);
// trong run: while (!shutdown.get()) { ... }
// requestShutdown: shutdown.set(true);
~~~
{{volatile}}/{{AtomicBoolean}} đảm bảo write {{happens-before}} read → worker thấy giá trị mới và thoát loop. CPU giảm từ 100% xuống ~0% khi idle.

**Fix 2 (phòng ngừa HashMap): Thay {{HashMap}} bằng {{ConcurrentHashMap}}**
~~~java
private final Map<String, String> metadataCache = new ConcurrentHashMap<>();
~~~
{{ConcurrentHashMap}} thread-safe cho read/write đồng thời, không resize race, performance tốt (segment-free từ JDK 8). Không cần {{synchronized}}.

**Fix 3 (tốt hơn): Immutable snapshot / copy-on-write** nếu read nhiều, write ít:
~~~java
private final AtomicReference<Map<String, String>> metadataCache = new AtomicReference<>(Map.of());
// put: metadataCache.updateAndGet(m -> { var n = new HashMap<>(m); n.put(k,v); return n; });
// get: metadataCache.get().get(key);
~~~
Loại bỏ hoàn toàn contention. Phù hợp metadata thay đổi hiếm.

**Không khuyên: {{Collections.synchronizedMap}}** — lock toàn bộ map, throughput kém, dễ deadlock nếu lồng gọi.

### Phòng ngừa

- **Code review rule:** Báo đỏ mọi vòng lặp kiểm tra cờ ({{while (!flag)}}/{{for(;!flag;)}}) mà cờ **không volatile/Atomic**. Yêu cầu {{volatile}} hoặc {{AtomicBoolean}}/{{AtomicInteger}}.
- **Không dùng busy-wait thuần túy** — thay bằng {{LockSupport.parkNanos}}, {{Condition.await}}, {{CountDownLatch}}, {{CompletableFuture}}, hoặc {{Thread.sleep}} có timeout. Busy-wait chỉ chấp nhận được trong micro-benchmark / spin-lock cực ngắn (nano giây) với {{Thread.onSpinWait()}}.
- **Thread-safe collections:** Mặc định dùng {{ConcurrentHashMap}}, {{CopyOnWriteArrayList}}, {{ConcurrentLinkedQueue}}. Chỉ dùng {{HashMap}}/{{ArrayList}} khi **chắc chắn** single-thread hoặc guarded by lock.
- **Giám sát:** Alert khi có thread {{RUNNABLE}} CPU > 90% kéo dài > 30s (không GC, không I/O). Dùng {{jcmd <pid> Thread.print}} hoặc {{jstack}} map TID→nid.
- **JDK version awareness:** JDK 17 nid hex, JDK 18+ nid decimal. Luôn verify version trước khi convert TID→nid.

> Senior tip: "CPU 100% mà không GC, không I/O, không exception" gần như chắc chắn là **busy-wait non-volatile** hoặc **spin-lock sai**. Quy trình 30 giây: {{top -H}} lấy TID nóng → đổi hex → {{jstack}} tìm nid → đọc source tại dòng stack. Nếu thấy {{while (!flag)}} không volatile → fix ngay {{volatile}}/{{AtomicBoolean}}. Đừng đoán lung tung — đây là pattern nhận diện ngay. Và nhớ: {{HashMap}} race không gây CPU 100% (JDK 8+), nhưng vẫn hỏng dữ liệu — dùng {{ConcurrentHashMap}} là "mặc định an toàn".`,
  rubric: [
    'Chỉ ra biến {{shutdown}} thiếu {{volatile}} khiến JIT hoist read ra khỏi vòng lặp → busy-wait 100% CPU. Giải thích đúng JMM: write non-volatile không happens-before read, JIT cache vào register.',
    'Trích dẫn artifact: top-H TID 4112 → hex 0x1010 khớp jstack nid=0x1010 tại PaymentWorker.java:12 (while loop). Giải thích chuyển đổi hex/dec và lưu ý JDK 17 in hex, JDK 18+ in dec.',
    'Nêu rủi ro {{HashMap}} dùng chung (mất update, entry biến mất, size sai), phân biệt JDK 7 (vòng lặp vô hạn khi resize) vs JDK 8+ (không vòng lặp nhưng vẫn hỏng). Đề xuất {{ConcurrentHashMap}} hoặc immutable snapshot. Có đề cập không dùng busy-wait thuần, nên dùng park/await/latch.'
  ],
  tags: ['volatile', 'jit-hoisting', 'busy-wait', 'cpu-100', 'jmm', 'hashmap', 'concurrenthashmap', 'jstack', 'top', 'nid', 'java-17']
},
{
  id: 'lab-thread-015',
  category: 'thread',
  title: 'Deadlock hai service method khóa account ngược chiều: A→B và B→A cùng lúc',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN Ledger** (Spring Boot 3.4, Java 21, PostgreSQL 15, HikariCP) cung cấp API chuyển tiền nội bộ {{POST /api/transfer}}. Service dùng **database row lock** ({{SELECT ... FOR UPDATE}}) để bảo vệ số dư ví thay vì khóa trong bộ nhớ. Mỗi request mở transaction, khóa từng hàng {{wallet}} lần lượt theo thứ tự tham số truyền vào (khóa ví nguồn rồi đến ví đích), cập nhật số dư, rồi commit.
 
**Triệu chứng:** Lúc **14:30 ngày 28/10/2026**, hai batch đối soát chạy song song: batch thu hộ (chuyển W1001 → W2001) và batch hoàn tiền (chuyển W2001 → W1001). Từ **14:30:05** cả hai batch treo: các request {{/api/transfer}} trả **HTTP 504 sau 30 giây** (Tomcat {{connection-timeout}}). CPU pod ~8%, DB CPU ~5%, không deadlock ở tầng ứng dụng (jstack ứng dụng không có thread BLOCKED), nhưng PostgreSQL báo **deadlock detected** trong log: {{ERROR: deadlock detected - Process 12345 waits for ShareLock on transaction 67890; blocked by process 67890}}. Restart pod không giải quyết vì batch tự chạy lại.
 
**Dữ liệu thu thập:** {{jcmd 1 Thread.print -l}} trên pod ứng dụng lúc 14:30:12, log PostgreSQL ({{postgresql-2026-10-28.log}}), và đoạn code {{TransferService}}.`,
  artifacts: [
    {
      name: 'jstack-transfer-deadlock.txt',
      lang: 'text',
      content: `2026-10-28 14:30:12
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):
 
"http-nio-8080-exec-12" #41 [22451] prio=5 os_prio=0 cpu=120.44ms elapsed=412.10s tid=0x00007f8b1c01a000 nid=22451 runnable  [0x00007f8b0c1fd000]
   java.lang.Thread.State: RUNNABLE
        at java.net.SocketInputStream.socketRead0(java.base@21.0.4/Native Method)
        at java.net.SocketInputStream.socketRead(SocketInputStream.java:115)
        at java.net.SocketInputStream.read(SocketInputStream.java:168)
        at java.net.SocketInputStream.read(SocketInputStream.java:137)
        at org.postgresql.core.VisibleBufferedInputStream.readMore(VisibleBufferedInputStream.java:161)
        at org.postgresql.core.VisibleBufferedInputStream.ensureBytes(VisibleBufferedInputStream.java:128)
        at org.postgresql.core.VisibleBufferedInputStream.read(VisibleBufferedInputStream.java:73)
        at org.postgresql.core.PGStream.receiveChar(PGStream.java:467)
        at org.postgresql.core.v3.QueryExecutorImpl.processResults(QueryExecutorImpl.java:2155)
        at org.postgresql.core.v3.QueryExecutorImpl.execute(QueryExecutorImpl.java:372)
        at org.postgresql.jdbc.PgPreparedStatement.executeUpdate(PgPreparedStatement.java:198)
        at com.zaxxer.hikari.pool.ProxyPreparedStatement.executeUpdate(ProxyPreparedStatement.java:61)
        at com.zaxxer.hikari.pool.HikariProxyPreparedStatement.executeUpdate(HikariProxyPreparedStatement.java)
        at vn.pay.ledger.TransferService.doTransfer(TransferService.java:68)
        - locked <0x00000007a1b2c3d0> (a vn.pay.ledger.TransferService)
        at vn.pay.ledger.TransferService.transfer(TransferService.java:44)
        at vn.pay.ledger.TransferController.transfer(TransferController.java:28)
        at jdk.internal.reflect.DirectMethodHandleAccessor.invoke(java.base@21.0.4/DirectMethodHandleAccessor.java:103)
        at org.springframework.web.servlet.DispatcherServlet.doDispatch(DispatcherServlet.java:1089)
        at org.apache.tomcat.util.threads.ThreadPoolExecutor$Worker.run(ThreadPoolExecutor.java:1190)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)
 
   Locked ownable synchronizers:
        - <0x00000007a1b2c3d0> (a vn.pay.ledger.TransferService)
 
"http-nio-8080-exec-15" #44 [22454] prio=5 os_prio=0 cpu=118.90ms elapsed=412.08s tid=0x00007f8b1c01c000 nid=22454 runnable  [0x00007f8b0c0fc000]
   java.lang.Thread.State: RUNNABLE
        at java.net.SocketInputStream.socketRead0(java.base@21.0.4/Native Method)
        at java.net.SocketInputStream.socketRead(SocketInputStream.java:115)
        at java.net.SocketInputStream.read(SocketInputStream.java:168)
        at java.net.SocketInputStream.read(SocketInputStream.java:137)
        at org.postgresql.core.VisibleBufferedInputStream.readMore(VisibleBufferedInputStream.java:161)
        at org.postgresql.core.VisibleBufferedInputStream.ensureBytes(VisibleBufferedInputStream.java:128)
        at org.postgresql.core.VisibleBufferedInputStream.read(VisibleBufferedInputStream.java:73)
        at org.postgresql.core.PGStream.receiveChar(PGStream.java:467)
        at org.postgresql.core.v3.QueryExecutorImpl.processResults(QueryExecutorImpl.java:2155)
        at org.postgresql.core.v3.QueryExecutorImpl.execute(QueryExecutorImpl.java:372)
        at org.postgresql.jdbc.PgPreparedStatement.executeUpdate(PgPreparedStatement.java:198)
        at com.zaxxer.hikari.pool.ProxyPreparedStatement.executeUpdate(ProxyPreparedStatement.java:61)
        at com.zaxxer.hikari.pool.HikariProxyPreparedStatement.executeUpdate(HikariProxyPreparedStatement.java)
        at vn.pay.ledger.TransferService.doTransfer(TransferService.java:68)
        - locked <0x00000007a1b2c3d0> (a vn.pay.ledger.TransferService)
        at vn.pay.ledger.TransferService.transfer(TransferService.java:44)
        at vn.pay.ledger.TransferController.transfer(TransferController.java:28)
        at jdk.internal.reflect.DirectMethodHandleAccessor.invoke(java.base@21.0.4/DirectMethodHandleAccessor.java:103)
        at org.springframework.web.servlet.DispatcherServlet.doDispatch(DispatcherServlet.java:1089)
        at org.apache.tomcat.util.threads.ThreadPoolExecutor$Worker.run(ThreadPoolExecutor.java:1190)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)
 
   Locked ownable synchronizers:
        - <0x00000007a1b2c3d0> (a vn.pay.ledger.TransferService)
 
# Ghi chú on-call:
#   - Cả 2 thread http-nio-8080-exec-12 và -15 đều RUNNABLE, đang chờ đọc socket PostgreSQL (socketRead0)
#   - jstack ứng dụng KHÔNG có thread BLOCKED (on object monitor) - deadlock xảy ra ở tầng DB, không phải JVM monitor
#   - Hai thread cùng giữ monitor <0x00000007a1b2c3d0> của TransferService (synchronized instance method) nhưng đợi DB trả về (đang chờ lock ví thứ hai trong transaction)`
    },
    {
      name: 'postgresql-deadlock.log',
      lang: 'text',
      content: `2026-10-28 14:30:07.123 +07 [12345] ERROR:  deadlock detected
2026-10-28 14:30:07.123 +07 [12345] DETAIL:  Process 12345 waits for ShareLock on transaction 67890; blocked by process 67890.
	Process 12345: UPDATE wallet SET balance = balance - 50000 WHERE id = 'W2001' AND version = 3
	Process 67890: UPDATE wallet SET balance = balance - 30000 WHERE id = 'W1001' AND version = 5
2026-10-28 14:30:07.123 +07 [12345] HINT:  See server log for query details.
2026-10-28 14:30:07.123 +07 [12345] CONTEXT:  SQL statement "UPDATE wallet SET balance = balance - 50000 WHERE id = 'W2001' AND version = 3"
2026-10-28 14:30:07.123 +07 [67890] ERROR:  deadlock detected
2026-10-28 14:30:07.123 +07 [67890] DETAIL:  Process 67890 waits for ShareLock on transaction 12345; blocked by process 12345.
	Process 67890: UPDATE wallet SET balance = balance - 30000 WHERE id = 'W1001' AND version = 5
	Process 12345: UPDATE wallet SET balance = balance - 50000 WHERE id = 'W2001' AND version = 3
2026-10-28 14:30:07.123 +07 [67890] HINT:  See server log for query details.
2026-10-28 14:30:07.123 +07 [67890] CONTEXT:  SQL statement "UPDATE wallet SET balance = balance - 30000 WHERE id = 'W1001' AND version = 5"
2026-10-28 14:30:07.123 +07 [12345] LOG:  process 12345 still waiting for ShareLock on transaction 67890 after 1000.123 ms
2026-10-28 14:30:07.123 +07 [12345] LOG:  process 67890 still waiting for ShareLock on transaction 12345 after 1000.123 ms
2026-10-28 14:30:08.123 +07 [12345] LOG:  deadlock detected - process 12345 waits for ShareLock on transaction 67890
2026-10-28 14:30:08.123 +07 [12345] LOG:  aborting transaction of process 12345 to break deadlock
2026-10-28 14:30:08.123 +07 [67890] LOG:  deadlock detected - process 67890 waits for ShareLock on transaction 12345
2026-10-28 14:30:08.123 +07 [67890] LOG:  aborting transaction of process 67890 to break deadlock`
    },
    {
      name: 'TransferService.java',
      lang: 'java',
      content: `@Service
@Transactional
public class TransferService {
 
    private final JdbcTemplate jdbc;
 
    // Instance method synchronized - chỉ có hiệu lực trong JVM này, không bảo vệ đa pod
    public synchronized void transfer(String fromWallet, String toWallet, long amount) {
        doTransfer(fromWallet, toWallet, amount);
    }
 
    private void doTransfer(String from, String to, long amount) {
        // Khóa từng ví theo thứ tự tham số: ví nguồn trước, rồi ví đích
        lockWallet(from);
        lockWallet(to);
 
        // Cập nhật số dư (giản lược)
        jdbc.update("UPDATE wallet SET balance = balance - ?, version = version + 1 WHERE id = ? AND version = ?",
            amount, from, getVersion(from));
        jdbc.update("UPDATE wallet SET balance = balance + ?, version = version + 1 WHERE id = ? AND version = ?",
            amount, to, getVersion(to));
    }
 
    private void lockWallet(String walletId) {
        jdbc.queryForMap("SELECT id, balance, version FROM wallet WHERE id = ? FOR UPDATE", walletId);
    }
 
    private int getVersion(String walletId) {
        return jdbc.queryForObject("SELECT version FROM wallet WHERE id = ?", Integer.class, walletId);
    }
}
`
    }
  ],
  questions: [
    'Tại sao jstack ứng dụng không có thread BLOCKED mà PostgreSQL lại báo deadlock? Giải thích khác biệt giữa deadlock monitor JVM và deadlock row-level DB.',
    'Chỉ ra nguyên nhân gốc từ log PostgreSQL: hai process (12345, 67890) đang UPDATE hai wallet (W1001, W2001) theo thứ tự ngược nhau. Mối tương quan giữa thứ tự tham số API và thứ tự khóa từng hàng bằng SELECT FOR UPDATE trong service.',
    'Đề xuất cách sửa: (1) chuẩn hoá thứ tự khóa theo walletId tăng dần, (2) dùng NOWAIT/SKIP LOCKED với retry có kiểm soát, (3) dùng advisory lock theo thứ tự. So sánh ưu/nhược.'
  ],
  hints: [
    'JVM monitor (synchronized) chỉ bảo vệ trong một process. Khi scale nhiều pod, mỗi pod có instance TransferService riêng → synchronized KHÔNG ngăn deadlock chéo pod. Deadlock xảy ra ở PostgreSQL row lock.',
    'Log PostgreSQL cho thấy: Process 12345 (batch thu hộ W1001→W2001) đã giữ lock W1001 rồi chờ W2001; Process 67890 (batch hoàn tiền W2001→W1001) đã giữ lock W2001 rồi chờ W1001. Trong TransferService, lockWallet(from) rồi lockWallet(to) nên thứ tự khóa DB phụ thuộc trực tiếp thứ tự tham số API.',
    'jstack chỉ thấy 2 thread RUNNABLE chờ socket DB (socketRead0) trong lockWallet (executeQuery), không BLOCKED vì chúng không tranh chấp monitor JVM - monitor TransferService được lấy trước khi vào doTransfer và không bị tranh chấp giữa 2 thread này.'
  ],
answer: `**Tóm tắt:** Đây là **deadlock row-level ở PostgreSQL**, không phải deadlock monitor JVM. Hai batch chạy ngược chiều (W1001→W2001 và W2001→W1001) khiến service khóa từng hàng {{wallet}} bằng {{SELECT ... FOR UPDATE}} theo thứ tự tham số ({{from}} rồi {{to}}) — tức hai transaction khóa ngược nhau. Process 12345 giữ lock W1001 rồi chờ W2001; Process 67890 giữ W2001 rồi chờ W1001. PostgreSQL phát hiện deadlock sau ~1s và abort một transaction. Jstack ứng dụng chỉ thấy 2 thread http-nio-8080-exec RUNNABLE chờ socket DB (đang {{lockWallet}}) — không thread nào BLOCKED vì {{synchronized}} trên {{TransferService}} không bị tranh chấp. Sửa gốc: **chuẩn hoá thứ tự lock theo walletId tăng dần** trước khi gọi {{SELECT ... FOR UPDATE}}.

### Nguyên nhân gốc

Code {{TransferService.doTransfer}} khóa từng ví theo thứ tự tham số:

~~~java
lockWallet(from);
lockWallet(to);

private void lockWallet(String walletId) {
    jdbc.queryForMap("SELECT id, balance, version FROM wallet WHERE id = ? FOR UPDATE", walletId);
}
~~~

Vì mỗi lần chỉ khóa một hàng, **thứ tự khóa DB do ứng dụng quyết định** (thứ tự gọi {{lockWallet}}), và ở đây phụ thuộc trực tiếp vào {{from/to}} của API. Với hai batch ngược chiều:

- Batch thu hộ: {{transfer("W1001", "W2001", 50000)}} → lock W1001 trước, rồi lock W2001
- Batch hoàn tiền: {{transfer("W2001", "W1001", 30000)}} → lock W2001 trước, rồi lock W1001

Khi cả hai chạy đồng thời:

~~~text
Process 12345 (thu hộ)                 Process 67890 (hoàn tiền)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
LOCK W1001 (thành công)                LOCK W2001 (thành công)
                                        |
LOCK W2001 (CHỜ - bị 67890 giữ)         |
                                        | LOCK W1001 (CHỜ - bị 12345 giữ)
                                        ▼
                              DEADLOCK: mỗi process giữ 1 lock, chờ lock của process kia
~~~

PostgreSQL có cơ chế deadlock detection chạy định kỳ (mặc định {{deadlock_timeout = 1s}}). Khi phát hiện, nó **abort một transaction nạn nhân** (thường là transaction tốn ít công hơn) để giải phóng lock cho bên kia tiến. Log ghi rõ: {{Process 12345 waits for ShareLock on transaction 67890; blocked by process 67890}} và ngược lại.

Lưu ý quan trọng về PostgreSQL: câu {{SELECT ... FOR UPDATE}} trên nhiều hàng (ví dụ {{WHERE id IN (?, ?)}}) **không đảm bảo** khóa theo thứ tự phần tử trong danh sách tham số — thứ tự khóa phụ thuộc kế hoạch thực thi (index scan, thứ tự trả về). Vì vậy, để kiểm soát thứ tự lock an toàn, nên khóa **từng hàng bằng các câu riêng theo thứ tự toàn cục đã sắp xếp** (hoặc đảm bảo planner trả về đúng thứ tự, nhưng cách khóa từng hàng theo thứ tự ứng dụng rõ ràng hơn).

{{@Transactional}} + {{@Service}} tạo ra instance singleton {{TransferService}}. {{public synchronized void transfer}} lấy **monitor instance** này, nhưng chỉ bảo vệ trong **một JVM** (mỗi pod có instance riêng) và deadlock thực sự xảy ra ở **row lock PostgreSQL**.

### Dẫn chứng từ artifact

**1. jstack-transfer-deadlock.txt:**
- 2 thread {{http-nio-8080-exec-12}} và {{http-nio-8080-exec-15}} đều {{RUNNABLE}}
- Stack dừng tại {{SocketInputStream.socketRead0}} trong {{executeQuery}} của {{TransferService.lockWallet}} → đang chờ PostgreSQL phản hồi khi cố khóa ví thứ hai
- Cùng giữ {{- locked <0x00000007a1b2c3d0> (a vn.pay.ledger.TransferService)}} → monitor instance được lấy, nhưng **không có thread nào BLOCKED chờ monitor này**
- Kết luận: deadlock không ở JVM monitor

**2. postgresql-deadlock.log:**
- {{Process 12345: UPDATE wallet ... WHERE id = 'W2001'}} chờ {{ShareLock on transaction 67890}}
- {{Process 67890: UPDATE wallet ... WHERE id = 'W1001'}} chờ {{ShareLock on transaction 12345}}
- Hai {{UPDATE}} ngược chiều trên cùng 2 wallet {{W1001}} và {{W2001}}; PostgreSQL abort transaction để phá vòng chờ

**3. TransferService.java:**
- {{lockWallet(from)}} rồi {{lockWallet(to)}} (mỗi lần {{SELECT ... FOR UPDATE}} một hàng) → thứ tự lock DB phụ thuộc thứ tự tham số API
- {{public synchronized}} chỉ serialize trong JVM, vô hiệu đa pod

### Cách sửa

**Ngắn hạn:** tạm dừng batch đối soát hai chiều, restart pod, đối soát lại thủ công các giao dịch bị ảnh hưởng (aborted/PENDING).

**Sửa gốc (chọn 1):**

**1. Chuẩn hoá thứ tự lock theo walletId tăng dần (khuyên dùng):**

~~~java
private void doTransfer(String from, String to, long amount) {
    String first = from.compareTo(to) < 0 ? from : to;
    String second = from.compareTo(to) < 0 ? to : from;

    lockWallet(first);   // LUÔN lock id nhỏ trước
    lockWallet(second);

    // Cập nhật theo from/to gốc
    jdbc.update("UPDATE wallet SET balance = balance - ?, version = version + 1 WHERE id = ? AND version = ?",
        amount, from, getVersion(from));
    jdbc.update("UPDATE wallet SET balance = balance + ?, version = version + 1 WHERE id = ? AND version = ?",
        amount, to, getVersion(to));
}
~~~

Điều này biến đồ thị chờ thành **DAG** (không chu trình) vì mọi transaction đều lock theo cùng một thứ tự toàn cục.

**2. SELECT FOR UPDATE NOWAIT / SKIP LOCKED (PostgreSQL 9.5+):**

~~~sql
SELECT ... FOR UPDATE NOWAIT           -- thất bại ngay nếu lock không lấy được (ERROR 55P03)
SELECT ... FOR UPDATE SKIP LOCKED      -- bỏ qua hàng đã bị lock (dùng cho queue, không phù hợp transfer)
~~~

{{NOWAIT}} biến deadlock thành lỗi ngay lập tức → client retry với backoff → giảm thời gian chờ. Nhưng cần xử lý retry idempotent.

**3. Advisory lock (pg_advisory_xact_lock):**

~~~java
String first = from.compareTo(to) < 0 ? from : to;
String second = from.compareTo(to) < 0 ? to : from;
jdbc.queryForObject("SELECT pg_advisory_xact_lock(hashtext(?))", Object.class, first);
jdbc.queryForObject("SELECT pg_advisory_xact_lock(hashtext(?))", Object.class, second);
// advisory lock tự động giải phóng khi transaction kết thúc
~~~

Advisory lock không gắn liền với hàng dữ liệu, dùng cho điều phối logic ứng dụng. Cũng phải chuẩn hoá thứ tự lock và chú ý va chạm {{hashtext}}.

| Cách | Ưu | Nhược | Khi nào dùng |
|---|---|---|---|
| Sắp xếp walletId rồi khóa từng hàng | Đơn giản, đúng chuẩn, kiểm soát thứ tự rõ | Phải nhớ áp dụng mọi nơi | Mặc định cho mọi hệ thống tài chính |
| FOR UPDATE NOWAIT + retry | Fail fast, không chờ deadlock detection | Cần retry logic, idempotency | Tải cao, va chạm thường |
| Advisory lock | Nhẹ, không lock hàng dữ liệu | Tự quản lý key, rủi ro va chạm hash | Điều phối logic phức tạp |

### Phòng ngừa

- **Code review rule:** Mọi luồng khóa/nâng cấp lock trên nhiều hàng phải có comment nêu rõ thứ tự lock toàn cục. Không dựa vào thứ tự tham số nghiệp vụ hay thứ tự trong {{IN (...)}}.
- **Test tải:** k6/JMH mô phỏng 2 batch ngược chiều trên cùng cặp wallet, chạy liên tục - deadlock thường chỉ lộ ở tải thật.
- **Alert:** Bật {{log_lock_waits = on}}, theo dõi {{deadlock detected}} trong log PostgreSQL.
- **Tài liệu:** Ghi runbook "deadlock DB != deadlock JVM" - jstack không thấy BLOCKED, phải đọc log PostgreSQL.

> Senior tip: Trong phỏng vấn, nếu hỏi "deadlock DB và deadlock JVM khác nhau thế nào?", hãy trả lời: JVM deadlock là chu trình chờ **monitor/lock object** (synchronized, ReentrantLock) - jstack in {{Found one Java-level deadlock}}. DB deadlock là chu trình chờ **row lock** (SELECT FOR UPDATE, UPDATE) - jstack chỉ thấy thread RUNNABLE chờ socket, log DB mới có {{deadlock detected}}. Hai loại có thể cùng lúc xảy ra (cùng một lỗi thiết kế: thứ tự lock phụ thuộc tham số), không phải hai sự cố riêng.`,
  rubric: [
    'Phân biệt đúng deadlock DB row-lock với deadlock JVM monitor: jstack không có BLOCKED, PostgreSQL log có "deadlock detected" với 2 process chờ ShareLock lẫn nhau trên W1001/W2001.',
    'Chỉ ra nguyên nhân: service khóa từng ví theo thứ tự tham số (lockWallet(from) rồi lockWallet(to)) → batch ngược chiều lock ngược nhau. Trích dẫn log PostgreSQL: Process 12345 lock W1001 chờ W2001, Process 67890 lock W2001 chờ W1001.',
    'Đề xuất sửa: chuẩn hoá thứ tự lock theo walletId tăng dần rồi khóa từng hàng (chính xác nhất), hoặc NOWAIT/retry, advisory lock. So sánh ưu/nhược. Nhấn mạnh synchronized JVM không bảo vệ đa pod.'
  ],
  tags: ['deadlock', 'postgresql', 'select-for-update', 'row-lock', 'database', 'jstack', 'transaction']
},
{
  id: 'lab-thread-016',
  category: 'thread',
  title: 'ThreadLocal rò rỉ bộ nhớ trong pool Tomcat: 2.5GB heap sau 3 ngày',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN Gateway** (Spring Boot 3.4, Java 21, Tomcat 200 thread, pod 4 vCPU, heap 4GB) dùng {{ThreadLocal}} để lưu ngữ cảnh request (traceId, userId, tenantId) cho logging và metrics. Mỗi request set {{ThreadLocal}} ở filter đầu, xóa ở filter cuối. Sau deploy bản mới thêm feature "async processing", heap tăng dần từ 1.2GB lên **2.5GB trong 3 ngày**, GC G1 Old Gen collection tần suất tăng, pause time lên 800ms. Không OOM nhưng latency p99 từ 50ms lên 300ms. Heap dump cho thấy hàng nghìn instance {{RequestContext}} bị giữ bởi {{ThreadLocalMap}} của các thread trong pool async xử lý nền.

**Triệu chứng:** Heap usage sawtooth: Young GC giảm heap tạm thời nhưng Old Gen không giảm. {{jcmd 1 GC.class_histogram}} cho thấy {{RequestContext}} nằm top theo retained size. Thread pool async cố định 10 thread, nhưng {{ThreadLocalMap}} của các thread này chứa **rất nhiều entry** (mỗi entry gắn với một {{ThreadLocal}} key khác nhau).

**Dữ liệu thu thập:** {{jcmd 1 GC.heap_dump /tmp/heap.hprof}}, phân tích bằng MAT/Eclipse Memory Analyzer, code {{RequestContextFilter}} và {{AsyncProcessingService}}.`,
  artifacts: [
    {
      name: 'heap-histogram.txt',
      lang: 'text',
      content: `$ jcmd 1 GC.class_histogram | head -20
 num     #instances         #bytes  class name
----------------------------------------------
   1:        2145320      412314880  [C
   2:         312450      200458240  java.lang.String
   3:          45210      180840000  vn.pay.gateway.RequestContext
   4:          45210      144672000  java.util.concurrent.ConcurrentHashMap$Node
   5:          45210       72336000  java.util.HashMap$Node
   6:          45210       72336000  java.lang.ThreadLocal$ThreadLocalMap$Entry
   7:           5000       48000000  vn.pay.gateway.TenantContext
   8:           5000       40000000  vn.pay.gateway.UserContext
   ...
 
$ jcmd 1 GC.class_histogram | grep RequestContext
   3:          45210      180840000  vn.pay.gateway.RequestContext
 
# MAT retained set: 45,210 RequestContext instance retained ~1.1 GB
# ThreadLocalMap.Entry (stale) count: 45,210, tập trung trên 10 thread async-pool-*`
    },
    {
      name: 'mat-dominator-tree.txt',
      lang: 'text',
      content: `Dominator Tree (retained size descending):
 
| Class Name                                                            | Shallow Heap | Retained Heap | Count |
|-----------------------------------------------------------------------|--------------|---------------|-------|
| java.lang.Thread @ 0x00007f8b2c000800 (async-pool-1)                  | 2.5 KB       | 110.5 MB      | 1     |
|   '- java.lang.ThreadLocal$ThreadLocalMap @ 0x00007f8b2d100000        | 4.0 KB       | 110.5 MB      | 1     |
|       '- java.lang.ThreadLocal$ThreadLocalMap$Entry @ 0x00007f8b2d100100 | 32 B       | 110.5 MB      | ~4520 |
|           '- vn.pay.gateway.RequestContext @ 0x00007f8b3c4d5000       | 4 KB         | 24.5 KB       | 4520  |
|               '- java.util.HashMap (attributes)                       | 1 KB         | 12.0 KB       | 4520  |
|               '- java.util.concurrent.ConcurrentHashMap (metrics)      | 2 KB         | 8.5 KB        | 4520  |
 
# 10 thread async-pool-* có pattern tương tự. Tổng retained bởi ThreadLocalMap ~1.1 GB.
# Mỗi thread có hàng nghìn Entry; mỗi Entry gắn với một ThreadLocal key KHÁC NHAU (tạo mới mỗi task) và value là RequestContext lớn.`
    },
    {
      name: 'RequestContextFilter.java',
      lang: 'java',
      content: `public class RequestContextFilter implements Filter {
    private static final ThreadLocal<RequestContext> CTX = new ThreadLocal<>();
    private static final ThreadLocal<TenantContext> TENANT = new ThreadLocal<>();
    private static final ThreadLocal<UserContext> USER = new ThreadLocal<>();
 
    @Override
    public void doFilter(ServletRequest req, ServletResponse res, FilterChain chain) {
        RequestContext ctx = new RequestContext();
        ctx.setTraceId(MDC.get("traceId"));
        ctx.setStartTime(System.nanoTime());
        CTX.set(ctx);
 
        TenantContext tc = extractTenant(req);
        TENANT.set(tc);
 
        UserContext uc = extractUser(req);
        USER.set(uc);
 
        try {
            chain.doFilter(req, res);
        } finally {
            CTX.remove();
            TENANT.remove();
            USER.remove();
        }
    }
 
    public static RequestContext getContext() { return CTX.get(); }
    public static TenantContext getTenant() { return TENANT.get(); }
    public static UserContext getUser() { return USER.get(); }
}
`
    },
    {
      name: 'AsyncProcessingService.java',
      lang: 'java',
      content: `@Service
public class AsyncProcessingService {
    private final ExecutorService asyncPool = Executors.newFixedThreadPool(10);
 
    public CompletableFuture<Result> processAsync(Request req) {
        // Lấy context từ ThreadLocal của thread HTTP
        RequestContext ctx = RequestContextFilter.getContext();
        TenantContext tenant = RequestContextFilter.getTenant();
        UserContext user = RequestContextFilter.getUser();
 
        return CompletableFuture.supplyAsync(() -> {
            // BUG: tạo ThreadLocal MỚI trong mỗi task rồi set lên thread pool, KHÔNG remove()
            ThreadLocal<RequestContext> taskCtx = new ThreadLocal<>();
            ThreadLocal<TenantContext> taskTenant = new ThreadLocal<>();
            ThreadLocal<UserContext> taskUser = new ThreadLocal<>();
 
            taskCtx.set(ctx);
            taskTenant.set(tenant);
            taskUser.set(user);
 
            try {
                return doHeavyWork(req, ctx, tenant, user);
            } finally {
                // QUÊN remove() - thread pool tái dụng, ThreadLocalMap giữ entry stale (key đã GC, value còn bị giữ)
                // taskCtx.remove(); taskTenant.remove(); taskUser.remove();
            }
        }, asyncPool);
    }
 
    private Result doHeavyWork(Request req, RequestContext ctx, TenantContext t, UserContext u) {
        // xử lý nặng ~2-5 giây
        return new Result();
    }
}
`
    }
  ],
  questions: [
    'Tại sao ThreadLocal trong thread pool (asyncPool) gây rò rỉ mà ThreadLocal trong thread Tomcat (có remove trong finally) lại không? Giải thích vòng đời thread pool vs thread servlet.',
    'MAT cho thấy mỗi thread async-pool có hàng nghìn ThreadLocalMap.Entry — tại sao nhiều entry như vậy dù mỗi request chỉ cần 3 giá trị context? Mối liên quan với việc tạo ThreadLocal mới mỗi task và cơ chế dọn entry của ThreadLocalMap.',
    'Đề xuất 3 cách sửa: (1) remove() trong finally của task async, (2) không dùng ThreadLocal cho async — truyền context qua tham số, (3) dùng Context Propagation (Micrometer Context Propagation / Spring). So sánh.'
  ],
  hints: [
    'Thread Tomcat: request đến -> filter set 3 ThreadLocal static final -> controller -> filter finally remove 3 ThreadLocal. Thread Tomcat trả về pool, entry được dọn. Nhưng task async chạy trên thread pool khác (asyncPool), tạo ThreadLocal mới rồi set mà quên remove -> thread pool tái dụng, entry tích lũy.',
    'MAT: mỗi task tạo {{new ThreadLocal<>()}} rồi set value (RequestContext chứa HashMap, ConcurrentHashMap). ThreadLocalMap dùng weak reference cho key: khi ThreadLocal cục bộ hết scope, key bị GC nhưng value (RequestContext lớn) vẫn bị entry giữ mạnh cho đến khi bị expunge — trên thread pool sống lâu và không gọi remove, expunge không đáng tin cậy nên entry stale tích lũy.',
    'Nếu dùng ThreadLocal static final (key cố định) và remove() đúng chỗ thì mỗi thread chỉ có 1 entry/key. Nếu bắt buộc tạo ThreadLocal theo task, phải remove() trong finally; tốt nhất là truyền context qua tham số hoặc dùng Context Propagation.'
  ],
answer: `**Tóm tắt:** ThreadLocal {{RequestContext}} bị rò rỉ ở **thread pool async** ({{asyncPool}} 10 thread). Task async tạo {{ThreadLocal}} mới trong mỗi lần chạy rồi {{set}} context lên thread pool, nhưng **quên {{remove()}} trong {{finally}}**. Thread pool tái dụng thread nên {{ThreadLocalMap}} của nó tích lũy rất nhiều entry: key {{ThreadLocal}} (cục bộ) bị GC (weak reference) còn value {{RequestContext}} (chứa {{HashMap}} attributes, {{ConcurrentHashMap}} metrics ~4KB) vẫn bị giữ mạnh tới khi entry được expunge. 45,210 instance {{RequestContext}} retained ~1.1 GB. Sửa: truyền context qua tham số, hoặc dùng Context Propagation, hoặc ít nhất {{remove()}} (và tái sử dụng key) trong finally.

### Nguyên nhân gốc

**1. Vòng đời thread khác nhau:**

| Đặc điểm | Thread Tomcat (servlet) | Thread Pool (asyncPool) |
|---|---|---|
| Tạo khi | Request đến | Khởi động ứng dụng (fixed 10) |
| Sử dụng | Xử lý 1 request rồi trả về pool | Chạy nhiều task liên tục, tái dụng |
| ThreadLocal cleanup | {{finally remove()}} trong filter | **QUÊN {{remove()}}** |
| Hậu quả | Entry được dọn sau mỗi request | Entry stale tích lũy, object lớn không GC kịp |

**2. Cơ chế rò rỉ chi tiết (ThreadLocalMap):**

- {{AsyncProcessingService.processAsync}} lấy context từ thread HTTP (Tomcat thread) rồi submit task lên {{asyncPool}} (ExecutorService 10 thread cố định) bằng {{supplyAsync(..., asyncPool)}}.
- Trong lambda, mỗi task tạo **ThreadLocal mới** ({{new ThreadLocal<>()}}) rồi {{set}} {{RequestContext}}/{{TenantContext}}/{{UserContext}} lên thread pool.
- Task xong, **không có {{finally remove()}}**. Biến {{ThreadLocal}} cục bộ hết scope → key trong {{ThreadLocalMap}} (weak reference) bị GC, nhưng {{Entry}} (và value {{RequestContext}} lớn) vẫn còn trong map cho tới khi bị **expunge** (dọn slot stale). {{ThreadLocalMap}} chỉ expunge trong một số thao tác {{get/set/remove}}; nếu không {{remove()}} đúng key và thread pool ít chạm map theo cách phù hợp, entry stale có thể tồn tại rất lâu → rò rỉ.
- Thread pool tái dụng thread cho task sau và lại tạo key mới → số entry stale tăng liên tục. 10 thread × nhiều task/ngày = 45,210 instance retained ~1.1 GB.

Ngược lại, {{RequestContextFilter}} dùng **ThreadLocal static final** và luôn {{remove()}} trong {{finally}}, nên thread Tomcat không tích lũy entry qua các request.

### Dẫn chứng từ artifact

**1. heap-histogram.txt:**
- {{vn.pay.gateway.RequestContext}}: 45,210 instance, 180 MB shallow, retained ~1.1 GB (MAT)
- {{ThreadLocal$ThreadLocalMap$Entry}}: 45,210 entry (stale), tập trung trên 10 thread {{async-pool-*}}
- {{TenantContext}}/{{UserContext}}: 5,000 instance mỗi loại

**2. mat-dominator-tree.txt:**
- Thread {{async-pool-1}} retained ~110.5 MB chủ yếu do {{ThreadLocalMap}} → ~4520 {{Entry}} stale → ~4520 {{RequestContext}} (mỗi cái kéo theo HashMap + ConcurrentHashMap)
- Pattern lặp lại cho 10 thread async-pool

**3. RequestContextFilter.java:**
- 3 {{ThreadLocal}} static final: {{CTX}}, {{TENANT}}, {{USER}}
- {{doFilter}}: set 3 ThreadLocal, {{finally}} remove 3 ThreadLocal → **thread Tomcat được dọn sạch**

**4. AsyncProcessingService.java:**
- Trong task chạy trên {{asyncPool}}: tạo {{ThreadLocal}} mới mỗi task, {{set}} context, **KHÔNG CÓ {{finally remove()}}** → thread pool tích lũy entry stale

### Cách sửa

**Cách 1: Truyền context qua tham số (khuyên dùng, đơn giản nhất):**

~~~java
public CompletableFuture<Result> processAsync(Request req) {
    RequestContext ctx = RequestContextFilter.getContext();
    TenantContext tenant = RequestContextFilter.getTenant();
    UserContext user = RequestContextFilter.getUser();

    return CompletableFuture.supplyAsync(() -> {
        // KHÔNG dùng ThreadLocal trên thread pool - truyền thẳng vào method
        return doHeavyWork(req, ctx, tenant, user);
    }, asyncPool);
}

private Result doHeavyWork(Request req, RequestContext ctx, TenantContext t, UserContext u) {
    // dùng ctx, t, u trực tiếp
}
~~~

Ưu: loại bỏ ThreadLocal cho async, không rò rỉ, code rõ ràng.

**Cách 2: Context Propagation (Micrometer Context Propagation / Spring):**

~~~java
// Spring Boot 3.x có hỗ trợ Context Propagation (micrometer-context-propagation)
// Tự capture ThreadLocal (MDC, OpenTelemetry, custom) từ thread submit và restore ở thread chạy,
// có cleanup tự động sau task.

ContextSnapshot snapshot = ContextSnapshot.captureAll();
return CompletableFuture.supplyAsync(snapshot.wrap(() -> {
    return doHeavyWork(req, RequestContextFilter.getContext(),
        RequestContextFilter.getTenant(), RequestContextFilter.getUser());
}), asyncPool);
~~~

Phù hợp hệ đã có nhiều thư viện dựa trên ThreadLocal (MDC/OTel). Cần dependency {{io.micrometer:context-propagation}}.

**Cách 3: Ít nhất phải {{remove()}} trong finally (nếu bắt buộc dùng ThreadLocal):**

~~~java
return CompletableFuture.supplyAsync(() -> {
    ThreadLocal<RequestContext> taskCtx = new ThreadLocal<>();
    try {
        taskCtx.set(ctx);
        return doHeavyWork(req, ctx, tenant, user);
    } finally {
        taskCtx.remove();
    }
}, asyncPool);
~~~

Tốt hơn là dùng ThreadLocal static final tái sử dụng key. Cách này vẫn rủi ro quên finally; chỉ dùng khi không thể refactor signature.

| Cách | Rò rỉ? | Độ phức tạp | Phù hợp |
|---|---|---|---|
| Truyền tham số | Không | Thấp | Mới viết, context ít, method do team kiểm soát |
| Context Propagation | Không (tự dọn) | Trung bình | Hệ có sẵn MDC/OTel, nhiều library dùng ThreadLocal |
| remove() trong finally | Vẫn rủi ro quên | Thấp | Legacy code, không đổi được signature |

### Phòng ngừa

- **Code review rule:** Không tạo {{ThreadLocal}} cục bộ trong task chạy trên thread pool; nếu dùng ThreadLocal, phải {{remove()}} trong {{finally}} cùng block. Tái sử dụng key (static final) khi có thể.
- **Static analysis:** bật rule phát hiện ThreadLocal không remove (SpotBugs/Error Prone tùy cấu hình dự án).
- **Test rò rỉ:** chạy test tải async, so sánh heap/instance count {{RequestContext}} trước-sau.
- **Giám sát:** alert khi Old Gen/heap tăng bất thường kéo dài; heap dump khi nghi ngờ leak.
- **Thiết kế:** mặc định **không dùng ThreadLocal cho dữ liệu request** khi có async. Truyền tham số hoặc dùng Context Propagation; cân nhắc {{ScopedValue}} (Java 21 preview, ổn định dần ở các bản mới) cho ngữ cảnh bất biến theo phạm vi khi phù hợp.

> Senior tip: ThreadLocal là "biến toàn cục cục bộ theo thread" - nguy hiểm khi thread được tái dụng (pool). ThreadLocalMap dùng weak key: key GC không tự động thu hồi value lớn nếu entry chưa expunge, nên {{remove()}} là bắt buộc. Quy tắc vàng: **ThreadLocal chỉ dùng cho dữ liệu sống chết cùng request trên thread servlet**; với async/handoff sang thread khác, ưu tiên truyền tham số hoặc Context Propagation. 45k RequestContext × ~4KB = 180 MB shallow, nhưng retained ~1.1 GB vì mỗi instance kéo theo HashMap + ConcurrentHashMap.`,
  rubric: [
    'Chỉ ra rò rỉ ở asyncPool thread: task tạo ThreadLocal mới mỗi lần, set context nhưng quên remove() trong finally → ThreadLocalMap tích lũy entry stale (key GC, value RequestContext lớn còn giữ), retained ~1.1 GB (45k instance).',
    'Giải thích khác biệt vòng đời thread Tomcat (filter remove trong finally) vs thread pool tái dụng; nêu cơ chế weak key/expunge của ThreadLocalMap hoặc tương đương.',
    'Đề xuất 3 cách sửa: (1) truyền context qua tham số + executor rõ ràng (tốt nhất), (2) Context Propagation (Micrometer/Spring), (3) remove() trong finally (và tái sử dụng key). So sánh trade-off.',
    'Nêu phòng ngừa: code review (không tạo ThreadLocal cục bộ trong task pool / luôn remove), static analysis, test tải, giám sát heap/heap dump, định hướng Context Propagation hoặc ScopedValue khi phù hợp.'
  ],
  tags: ['threadlocal', 'memory-leak', 'thread-pool', 'async', 'inheritablethreadlocal', 'heap-dump', 'mat', 'context-propagation', 'scopedvalue']
},
{
  id: 'lab-thread-017',
  category: 'thread',
  title: 'Job hàng đêm không dừng được: InterruptedException bị nuốt trong worker',
  level: 'senior',
  scenario: `**Bối cảnh:** PayVN Batch (Java 21, Spring Boot 3.4) chạy tổng hợp báo cáo cuối ngày. Job nộp nhiều task vào ExecutorService cố định 8 thread. Khi cần dừng job, code gọi executor.shutdown() và interrupt các worker, hoặc đặt cờ volatile. Mỗi worker chạy trong vòng lặp, lấy task từ hàng đợi rồi xử lý; bên trong có Thread.sleep hoặc future.get() để chờ, và bắt InterruptedException nhưng **không gọi lại Thread.currentThread().interrupt()** — cờ interrupt bị xóa.

**Triệu chứng:** Gửi yêu cầu dừng job lúc **02:10:00 ngày 06/11/2026**, executor.shutdown() đã được gọi, nhưng các worker vẫn tiếp tục xử lý task, executor.awaitTermination(60, SECONDS) trả về false, JVM không thoát (pod không terminate). CPU thấp, không exception, không deadlock, heap ổn định. Job "đang dừng" mãi mà không bao giờ xong.

**Dữ liệu thu thập:** jstack lúc 02:15:30 (job vẫn đang dừng), log ứng dụng, và code BatchWorker.`,
  artifacts: [
    {
      name: 'jstack-batch-stop-02-15.txt',
      lang: 'text',
      content: `2026-11-06 02:15:30
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"batch-worker-1" #41 [4112] prio=5 os_prio=0 cpu=1204.33ms elapsed=205.10s tid=0x00007f58ac11a000 nid=4112 runnable  [0x00007f5865bfd000]
   java.lang.Thread.State: RUNNABLE
        at vn.pay.batch.BatchWorker.process(BatchWorker.java:68)
        at vn.pay.batch.BatchWorker.run(BatchWorker.java:52)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(ThreadPoolExecutor.java:1144)
        at java.util.concurrent.ThreadPoolExecutor$Worker.run(ThreadPoolExecutor.java:642)
        at java.lang.Thread.runWith(java.base@21.0.4/Thread.java:1596)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

"batch-worker-2" #42 [4113] prio=5 os_prio=0 cpu=298.10ms elapsed=205.10s tid=0x00007f58ac11c000 nid=4113 waiting on condition  [0x00007f5865afc000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x0000000714a10028> (a java.util.concurrent.LinkedBlockingQueue)
        at java.util.concurrent.LinkedBlockingQueue.take(LinkedBlockingQueue.java:443)
        at java.util.concurrent.ThreadPoolExecutor.getTask(ThreadPoolExecutor.java:1070)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(ThreadPoolExecutor.java:1144)
        at java.util.concurrent.ThreadPoolExecutor$Worker.run(ThreadPoolExecutor.java:642)
        at java.lang.Thread.runWith(java.base@21.0.4/Thread.java:1596)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

"main" #1 [4097] prio=5 os_prio=0 cpu=1880.11ms elapsed=212.40s tid=0x00007f58ac028000 nid=4097 waiting on condition  [0x00007f58b33fe000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x0000000714a0f010> (a java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject)
        at java.util.concurrent.locks.LockSupport.park(java.base@21.0.4/LockSupport.java:221)
        at java.util.concurrent.AbstractQueuedSynchronizer.awaitNanos(AbstractQueuedSynchronizer.java:2153)
        at java.util.concurrent.ThreadPoolExecutor.awaitTermination(ThreadPoolExecutor.java:1462)
        at vn.pay.batch.BatchJob.stop(BatchJob.java:44)

# Ghi chú on-call:
#   executor.shutdown() va interrupt tat ca worker luc 02:10:00
#   3 dump cach nhau 30 giay: batch-worker-1 RUNNABLE o process() lien tuc, khong thoat
#   awaitTermination(60s) tra ve false, JVM khong thoat, pod bi treo`
    },
    {
      name: 'batch-stop-metrics.txt',
      lang: 'text',
      content: `executor.shutdownCalled=true
executor.awaitTerminationResult=false
batch.stopRequested=true
batch.workerInterruptedCount=8
batch.activeTaskCount=3
batch.completedTaskCount=1208344  (khong tang sau yeu cau dung)
batch.queueSize=0
batch.threadNames=batch-worker-1..batch-worker-8
# 3 dump cach nhau 30 giay: batch-worker-1 RUNNABLE o process() lien tuc
# awaitTermination(60s) tra ve false, JVM khong thoat, pod bi treo`
    },
    {
      name: 'BatchWorker.java',
      lang: 'java',
      content: `public class BatchWorker implements Runnable {
    private final BlockingQueue<Task> queue;
    private volatile boolean stopRequested = false;

    public void run() {
        while (!Thread.currentThread().isInterrupted()) {
            try {
                Task t = queue.take();
                process(t);
                Thread.sleep(100);
            } catch (InterruptedException e) {
                // BUG: bi trung, khong goi lai interrupt, khong break
                log.warn("Worker bi gian doan, bo qua");
            }
        }
    }

    public void process(Task t) {
        // xu ly nhieu giay
    }
}

// BatchJob.stop
public void stop() {
    executor.shutdown();
    for (Thread t : workers) t.interrupt();
    boolean ok = executor.awaitTermination(60, TimeUnit.SECONDS);
    // ok luon false
}`
    }
  ],
  questions: [
    'Tai sao goi shutdown + interrupt nhung worker van khong dung? Co nghia cờ interrupt bi xoa o dau.',
    'Phan biet Thread.interrupted() va Thread.currentThread().isInterrupted(); tai sao viec bat InterruptedException khong xu ly la bat nguy hiem.',
    'Cach sua: giai thich re-interrupt (Thread.currentThread().interrupt()), hoac break / ngoai lai ngoai exception; quy tuc khi bat InterruptedException.'
  ],
  hints: [
    'Nhìn stack worker: batch-worker-1 o process() (dang lam viec), khong o chỗ cho. Nghia la interrupt da bi mat truoc do.',
    'Khi mot phuong thuc chan (Thread.sleep, Future.get, Object.wait) nhan interrupt, JVM xóa cờ interrupt va nem InterruptedException. Neu bat exception khong goi lai interrupt, nguoi goi sau nay khong biet thread da bi yeu cau dung.',
    'BatchWorker.run dung while (!Thread.currentThread().isInterrupted()) va bat InterruptedException ben trong → cờ bi xoa, dieu kien vong lap con lai true.'
  ],
  answer: `**Tóm tắt:** Worker bắt InterruptedException nhưng không xử lý → cờ interrupt bị xóa → yêu cầu dừng không được tiến thông → executor.awaitTermination trả về false, JVM không thoát. Sửa: nếu bắt InterruptedException phải gọi lại Thread.currentThread().interrupt() hoặc thoát vòng lặp; không bao giữ nuốt thông báo ngắt.

### Nguyên nhân gốc

Ngắt (interrupt) là màn hành của Java để yêu cầu một thread dừng làm gì đó. Mỗi thread có một boolean cờ interrupt. Gọi thread.interrupt() đặt cờ=true. Các phương thức chặn (Thread.sleep, Object.wait, Future.get, ...) kiểm tra cờ: nếu cờ=true, chúng xóa cờ về false và ném InterruptedException. Sau khi ném, cờ=false.

Vòng lặp của worker:
~~~java
while (!Thread.currentThread().isInterrupted()) {
    try {
        Task t = queue.take();
        process(t);
        Thread.sleep(100);
    } catch (InterruptedException e) {
        log.warn("Worker bị gián đoạn, bỏ qua");  // BUG: swallow, không re-interrupt
    }
}
~~~

Khi BatchJob.stop gọi worker.interrupt():
- Nếu worker đang ở queue.take() hoặc Thread.sleep -> bị ném InterruptedException, cờ xóa về false.
- Catch block swallow (không gọi interrupt lại, không break).
- Vòng lặp kiểm tra isInterrupted() → false → tiếp tục làm việc vĩnh viễn.
- Nếu worker đang ở process() (không chặn), interrupt chỉ đặt cờ=true; nhưng process() không kiểm tra cờ, và nếu sau đó vào catch hoặc sleep, cờ bị xóa. Kết quả cũng là worker không dừng.

Đúng sai thường gặp: nhưng InterruptedException để "bỏ qua" thì như xóa lần cuối của tiến trình tắt — người gọi sau này (BatchJob.stop) không có biết thread đã bị yêu cầu dừng, nên awaitTermination khởi báo timeout nhưng worker còn lại làm việc.

### Dẫn chứng

- batch-worker-1 RUNNABLE ở BatchWorker.process(BatchWorker.java:68) qua 3 dump — đang làm việc sau khi yêu dừng.
- main WAITING ở ThreadPoolExecutor.awaitTermination <- BatchJob.stop(BatchJob.java:44) — chưa worker bao giờ thoát.
- Metrics: awaitTerminationResult=false, activeTaskCount=3 sau 60 giây yêu cầu dừng, workerInterruptedCount=8 (đã gọi interrupt nhưng không có tác dụng).
- Không có thread BLOCKED, không deadlock, CPU thấp (worker đang làm việc bình thường) — lỗi ở logic dừng, không ở tài nguyên.

### Cách sửa

**Cách 1 (khuyến nghịch): Re-interrupt và thoát vòng lặp**
~~~java
public void run() {
    while (!Thread.currentThread().isInterrupted()) {
        try {
            Task t = queue.take();
            if (t == null) break;
            process(t);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt(); // phục hồi cờ để người gọi sau biết
            break;                              // thoát vòng lặp ngay
        }
    }
}
~~~

**Cách 2: Nếu muốn tiếp tục làm việc hiện tại xong mới dừng**
~~~java
} catch (InterruptedException e) {
    Thread.currentThread().interrupt();
    // không break, nhưng process() và queue.take() cần kiểm tra isInterrupted() hoặc bị ngắt
}
~~~

**Cách 3: Không bắt InterruptedException ở khoảng không cần thiết; để nó lan tới cao cấp hoặc sử dụng CompletableFuture / phương thức không chặn.**

Quy tục: bắt InterruptedException phải có một trong hai hành động — gọi lại Thread.currentThread().interrupt() hoặc ngoại lại / thoát vòng lặp. Không bao giữ nuốt mất.

### Phòng ngừa

- Checkstyle / SpotBugs rule báo lỗi bắt InterruptedException bỏ trong.
- Code review: mọi khối catch (InterruptedException) phải có comment giải lý và hành động re-interrupt/break.
- Ưu tiên CompletableFuture / StructuredTaskScope (Java 21) để quản lý tương hợp, tránh vượt qua interrupt.
- Giám sát: alert khi executor.awaitTermination trả về false hoặc activeTaskCount không giảm sau yêu cầu dừng.

> Senior tip: InterruptedException không là "lỗi cần bỏ qua" — nó là yêu cầu dừng của hệ thống. Luật vàng: nếu bạn bắt phải xử lý (re-interrupt hoặc thoát); nếu không muốn xử lý, không bắt. Khi review code thread pool, luôn hỏi "nó dừng ứng được ngắt nhất thế nào?" — khoong có câu trả lời là lỗi thiết kế.

  `,
  rubric: [
    'Giai thích dung: InterruptedException bi swallow xoa cờ interrupt, worker khong dung, awaitTermination tra false, JVM khong thoat.',
    'Trich duong artifact: batch-worker-1 RUNNABLE o process() qua 3 dump, main WAITING o awaitTermination, metrics awaitTerminationResult=false/activeTaskCount=3.',
    'Phan biet Thread.interrupted() (xóa cờ) vs isInterrupted() (không xóa); quy tuc bat InterruptedException phai re-interrupt hoac break/throw.',
    'De xac sua: re-interrupt + break, hoac kiem tra isInterrupted() o process/take; checkstyle rule va monitoring awaitTermination.'
  ],
  tags: ['interruptedexception', 'interrupt-flag', 'thread-shutdown', 'jstack', 'executor-service', 'java-concurrency']
},
{
  id: 'lab-thread-018',
  category: 'thread',
  title: 'Tất cả tác vụ định kỳ treo vì một task chạy dài trên ScheduledThreadPoolExecutor (1 thread)',
  level: 'senior',
  scenario: `**Bối cảnh:** PayVN Scheduler (Java 21, Spring Boot 3.4) dùng @Scheduled cho nhiều tác vụ: health check mỗi 10 giây, flush metrics mỗi 30 giây, cleanup session mỗi 5 phút, gửi báo cáo hàng ngày. Cấu hình spring.task.scheduling.pool.size=1 (mặc định của Spring Boot cho scheduler — chỉ có 1 thread scheduling-1). Một tác vụ (flush metrics gọi API chậm) chạy dài hơn khoảng cách lần chạy, chiếm duy nhất 1 thread scheduler.

**Triệu chứng:** Từ lúc tác vụ dài bắt đầu chạy (10:15), tất cả các tác vụ định kỳ khác không còn chạy: health check không gửi, metrics không flush, cleanup không xảy ra. CPU thấp, không exception, thread scheduler RUNNABLE ở tác vụ dài. Các tác vụ bị chờ schedule (chưa chạy lúc phút kế).

**Dữ liệu thu thập:** jstack lúc 10:18:00, log ứng dụng, metric lần chạy cuối cùng của từng tác vụ.`,
  artifacts: [
    {
      name: 'jstack-scheduler-10-18.txt',
      lang: 'text',
      content: `2026-11-06 10:18:00
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"scheduling-1" #21 [4211] prio=5 os_prio=0 cpu=45120.33ms elapsed=2000.10s tid=0x00007f58ac21a000 nid=4211 runnable  [0x00007f5865cfd000]
   java.lang.Thread.State: RUNNABLE
        at sun.nio.ch.Net.poll(java.base@21.0.4/Native Method)
        at sun.nio.ch.NioSocketImpl.park(java.base@21.0.4/NioSocketImpl.java:191)
        at sun.nio.ch.NioSocketImpl.timedRead(java.base@21.0.4/NioSocketImpl.java:280)
        at sun.nio.ch.NioSocketImpl.implRead(java.base@21.0.4/NioSocketImpl.java:304)
        at sun.nio.ch.NioSocketImpl.read(java.base@21.0.4/NioSocketImpl.java:346)
        at java.net.Socket$SocketInputStream.read(java.base@21.0.4/Socket.java:1099)
        at sun.security.ssl.SSLSocketInputRecord.read(java.base@21.0.4/SSLSocketInputRecord.java:489)
        at sun.security.ssl.SSLSocketImpl.readApplicationRecord(java.base@21.0.4/SSLSocketImpl.java:1461)
        at sun.security.ssl.SSLSocketImpl$AppInputStream.read(java.base@21.0.4/SSLSocketImpl.java:1066)
        at org.apache.hc.core5.http.impl.io.SessionInputBufferImpl.fillBuffer(SessionInputBufferImpl.java:149)
        at org.apache.hc.core5.http.impl.io.SessionInputBufferImpl.readLine(SessionInputBufferImpl.java:280)
        at org.apache.hc.core5.http.impl.io.AbstractMessageParser.parse(AbstractMessageParser.java:247)
        at org.apache.hc.core5.http.impl.io.DefaultBHttpClientConnection.receiveResponseHeader(DefaultBHttpClientConnection.java:333)
        at org.apache.hc.client5.http.impl.classic.InternalHttpClient.doExecute(InternalHttpClient.java:174)
        at org.apache.hc.client5.http.impl.classic.CloseableHttpClient.execute(CloseableHttpClient.java:87)
        at vn.pay.scheduler.MetricsFlushTask.flush(MetricsFlushTask.java:44)
        at vn.pay.scheduler.SchedulerConfig$$SpringCGLIB$$0.flush(<generated>)
        at java.util.concurrent.Executors$RunnableAdapter.call(Executors.java:572)
        at java.util.concurrent.FutureTask.runAndReset(FutureTask.java:358)
        at java.util.concurrent.ScheduledThreadPoolExecutor$ScheduledFutureTask.run(ScheduledThreadPoolExecutor.java:305)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(ThreadPoolExecutor.java:1144)
        at java.util.concurrent.ThreadPoolExecutor$Worker.run(ThreadPoolExecutor.java:642)
        at java.lang.Thread.runWith(java.base@21.0.4/Thread.java:1596)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

"main" #1 [4097] prio=5 os_prio=0 cpu=1880.11ms elapsed=212.40s tid=0x00007f58ac028000 nid=4097 waiting on condition  [0x00007f58b33fe000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x0000000714a0f010> (a java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject)
        at java.util.concurrent.locks.LockSupport.park(java.base@21.0.4/LockSupport.java:221)
        at java.util.concurrent.AbstractQueuedSynchronizer.awaitNanos(AbstractQueuedSynchronizer.java:2153)
        at java.util.concurrent.ThreadPoolExecutor.awaitTermination(ThreadPoolExecutor.java:1462)
        at vn.pay.scheduler.SchedulerApp.stop(SchedulerApp.java:30)

# Ghi chu on-call:
#   Chi co 1 thread scheduling-1 (Spring mac dinh pool.size=1)
#   scheduling-1 RUNNABLE o MetricsFlushTask.flush (doc socket HTTP) — chua chay 18 giay va con dau
#   Khong thread nao dang chay HealthCheckTask/MetricsFlushTask/SessionCleanupTask (chua duoc loi goi)`
    },
    {
      name: 'scheduler-metrics.txt',
      lang: 'text',
      content: `# spring.task.scheduling.pool.size=1 (mac dinh Spring Boot)
# Tac vu: healthCheck (fixedRate 10s), metricsFlush (fixedRate 30s), sessionCleanup (fixedRate 300s)

2026-11-06 10:15:00 INFO  HealthCheckTask.run -> start
2026-11-06 10:15:02 INFO  MetricsFlushTask.flush -> start (goi API bao cao, du kien 30s)
2026-11-06 10:15:10 ... (HealthCheckTask lan ke KHONG chay)
2026-11-06 10:15:30 ... (MetricsFlushTask lan ke KHONG chay)
2026-11-06 10:16:00 ... MetricsFlushTask van dang chay (HTTP doi phan hoi)
2026-11-06 10:20:00 INFO  MetricsFlushTask.flush -> done (108s)
2026-11-06 10:20:02 INFO  HealthCheckTask.run -> start (chay lai sau khi slot rong)

# scheduler.lastRun.healthCheck = 10:15:00, tiep theo thuc te = 10:20:02 (qua 5 phut)
# scheduler.lastRun.metricsFlush = 10:15:02, tiep theo thuc te = 10:20:00
# CPU 6%, khong exception, heap on dinh`
    },
    {
      name: 'SchedulerConfig.java',
      lang: 'java',
      content: `@Configuration
public class SchedulerConfig {
    @Bean
    public TaskScheduler taskScheduler() {
        ThreadPoolTaskScheduler scheduler = new ThreadPoolTaskScheduler();
        scheduler.setPoolSize(1);  // mac dinh Spring Boot
        scheduler.setThreadNamePrefix("scheduling-");
        return scheduler;
    }
}

@Component
public class MetricsFlushTask {
    @Scheduled(fixedRate = 30000)
    public void flush() {
        metricsClient.pushAll();  // goi HTTP, co the chay dai
    }
}

@Component
public class HealthCheckTask {
    @Scheduled(fixedRate = 10000)
    public void run() {
        healthClient.ping();
    }
}`
    }
  ],
questions: [
    'Tại sao tất cả @Scheduled (health check, metrics, cleanup) dừng chung việc ngay cùng lúc, nhưng chỉ 1 chạy? Giải thích ScheduledThreadPoolExecutor có 1 thread.',
    'Tại sao jstack chỉ thấy scheduling-1 RUNNABLE, không thấy các tác vụ khác? Chúng ở đâu?',
    'Cách sửa: tăng pool size, tách tác vụ dài ra executor riêng, không chặn thread scheduler; fixedDelay vs fixedRate; thời gian hạn cho tác vụ.',
],
hints: [
    'Spring Boot mặc định scheduler pool size = 1 (scheduling-1). Tất cả @Scheduled chia sẻ thread này.',
    'ScheduledThreadPoolExecutor chỉ khởi chạy tác vụ kế tiếp khi thread rảnh lấy từ DelayedWorkQueue; tác vụ đang chạy chiếm thread => các tác vụ sau xếp hàng, trễ hẳn (không bị bỏ).',
    'Nhìn log: metrics flush bắt đầu 10:15:02, health check lần kế (10:15:10) không xuất hiện => chưa được chạy.'
],
answer: `**Tóm tắt:** Mọi @Scheduled chạy trên duy nhất 1 thread scheduling-1 (Spring mặc định pool.size=1). Một tác vụ chạy dài chiếm hết thread, các tác vụ định kỳ khác bị trễ hẳn cho tới khi slot trống.

### Nguyên nhân gốc

Spring Boot tạo TaskScheduler bằng ThreadPoolTaskScheduler với pool size mặc định = 1. Đối với @Scheduled, Spring dùng ScheduledThreadPoolExecutor: có 1 worker thread scheduling-1 và một DelayedWorkQueue lưu các tác vụ sắp đến thời gian chạy.

Khi đến lúc chạy một tác vụ, worker lấy nó từ hàng đợi và chạy đến khi xong. Trong thời gian đó, các tác vụ khác đã đến thời gian chạy cũng xuống hàng đợi nhưng **không có thread rảnh để lấy**, nên bị trễ hẳn. Khi tác vụ dài xong, worker quay lại lấy tác vụ kế tiếp từ hàng đợi.

Vòng lặp chính:
~~~java
// ScheduledThreadPoolExecutor.getTask (tương tự)
Runnable r = workQueue.take();  // chỉ lấy được khi có thread rảnh
r.run();                        // chạy tác vụ, bị chiếm nếu dài
~~~

Tác vụ metricsFlush gọi API chậm chạy 108s, chiếm scheduling-1. Health check lần 10:15:10, 10:15:20 ... không được gọi đến 10:20:02. Cleanup cũng tương tự.

### Dẫn chứng

- Chỉ có 1 thread scheduling-1 trong dump (mặc định Spring pool.size=1).
- scheduling-1 RUNNABLE ở MetricsFlushTask.flush(MetricsFlushTask.java:44) -> đọc socket HTTP (Net.poll/read), chưa chạy 18 giây và còn dở.
- Không thread nào đang chạy HealthCheckTask/SessionCleanupTask (chưa được lời gọi).
- Log: metricsFlush bắt đầu 10:15:02, healthCheck lần kế (10:15:10) không xuất hiện; chúng thực tế chạy lại 10:20:02 sau khi metricsFlush xong 10:20:00.
- CPU thấp, không exception — lỗi ở cấu hình pool, không tài nguyên.

### Cách sửa

**Cách 1: Tăng pool size scheduling**
~~~properties
spring.task.scheduling.pool.size=8
~~~
Mỗi @Scheduled có thể chạy song song trên thread riêng. Phù hợp khi số tác vụ ít và mức độ chồng chất thấp.

**Cách 2: Tách tác vụ dài ra @Async với executor riêng (khuyến nghị)**
~~~java
@Async("metricsExecutor")
@Scheduled(fixedRate = 30000)
public void flush() { ... }

@Bean(name = "metricsExecutor")
public ThreadPoolTaskExecutor metricsExecutor() {
    ThreadPoolTaskExecutor ex = new ThreadPoolTaskExecutor();
    ex.setCorePoolSize(4);
    ex.setMaxPoolSize(8);
    ex.setQueueCapacity(100);
    return ex;
}
~~~
Scheduler chỉ điều khiển thời gian, nhảy việc chạy thật ra executor riêng. Thread scheduling-1 không bao giờ bị chiếm.

**Cách 3: Dùng fixedDelay nếu muốn khoảng cách thực tế giữa 2 lần chạy. Luôn đặt timeout cho gọi HTTP trong tác vụ (metricsClient.pushAll có connect/read timeout) để tác vụ không chạy vĩnh viễn.**

**Cách 4: Không gọi code chặn (DB, HTTP, file) trực tiếp trên thread @Scheduled; đưa vào executor có giới hạn concurrency (Semaphore/bulkhead) để tránh bão saturation dịch vụ xa.**

### Phòng ngừa

- Code review rule: không được chặn thread @Scheduled (mọi @Scheduled phải nhanh hoặc chuyển sang executor riêng).
- Giám sát scheduler.lastRun của mỗi tác vụ; alert nếu tác vụ không chạy quá 2 chu kỳ.
- Đặt timeout tất cả gọi HTTP/DB trong tác vụ định kỳ.
- Tham khảo lab thread-010/012: chung tập chung có thể gây đợi khi một tác vụ chiếm nguyên tài nguyên.

> Senior tip: @Scheduled không là "chạy nền" tự động an toàn — chúng chia sẻ một pool có kích thước. Nếu một tác vụ chạy dài, toàn bộ hệ thiết lập định kỳ bị đợi. Nguyên tắc: thread @Scheduled chỉ được phép làm việc CPU ít, nhàn nhát, không chặn; mức nào cần I/O thì chuyển sang executor riêng có giới hạn và theo dõi metric lần chạy cuối cùng.`,
rubric: [
    'Giải thích đúng: Spring @Scheduled dùng ThreadPoolTaskScheduler mặc định pool.size=1 (1 thread scheduling-1); một tác vụ dài chiếm thread, các tác vụ khác bị trễ hẳn trong DelayedWorkQueue không có thread lấy.',
    'Trích dẫn artifact: chỉ có scheduling-1 RUNNABLE ở MetricsFlushTask.flush đọc socket; log healthCheck lần kế không chạy; thực tế chạy lại 10:20:02.',
    'Đề xuất sửa: tăng spring.task.scheduling.pool.size, hoặc tách tác vụ dài sang @Async/executor riêng, đặt timeout gọi I/O, không chặn thread scheduler.',
    'Phân biệt fixedRate vs fixedDelay và cảnh báo chung tài nguyên (giống lab thread-010/012).'
],
  tags: ['scheduled', 'scheduledthreadpoolexecutor', 'thread-pool', 'spring-boot', 'task-scheduler', 'starvation', 'jstack']
},
{
  id: 'lab-thread-019',
  category: 'thread',
  title: 'HikariCP cạn pool vì REQUIRES_NEW lồng trong transaction ngoài',
  level: 'senior',
  scenario: `**Bối cảnh:** **OrderVN** (Spring Boot 3.4, Java 21, PostgreSQL 16, HikariCP pool size = 10, Tomcat 200 thread, pod 4 vCPU) xử lý đơn hàng. Service {{OrderService.createOrder}} được đánh dấu {{@Transactional}} (transaction ngoài, giữ 1 connection từ HikariCP từ lúc begin tới commit). Bên trong nó gọi {{AuditService.logEvent}} đánh dấu {{@Transactional(propagation = REQUIRES_NEW)}} để ghi audit log vào cùng DB — propagation REQUIRES_NEW nghĩa là "tạo transaction mới, tạm dừng transaction hiện tại", nên Hibernate phải mượn thêm 1 connection từ pool cho transaction mới này. Vì audit được gọi đồng bộ trong transaction ngoài, tại một thời điểm mỗi request đang xử lý giữ **2 connection** cùng lúc.\n**Triệu chứng:** Lúc cao điểm ~12:00 ngày 10/11/2026, QPS tăng từ 30 lên 90. Từ request thứ ~6 xử lý đồng thời, API {{POST /orders}} bắt đầu chờ connection: p99 từ 80ms lên 31s, Ingress trả 504. CPU pod 18%, DB connections active phía DB ~10 và không tăng thêm (pool đã đầy). Hikari metric {{hikaricp_connections_active=10}}, {{hikaricp_connections_pending}} tăng dần đến 80+, log lặp lại "HikariPool-1 - Connection is not available, request timed out after 30000ms". Sau khi deploy hotfix bỏ REQUIRES_NEW lúc 12:22, p99 về 90ms mà không restart pod.\n**Dữ liệu thu thập:** {{jstack}} lúc 12:15:30, log HikariCP, metric Prometheus (hikaricp_*), và cấu hình {{application.yml}} (HikariCP, transaction).`,
  artifacts: [
    {
      name: 'jstack-orders-12-15.txt',
      lang: 'text',
      content: `2026-11-10 12:15:30
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"http-nio-8080-exec-17" #65 [1042] daemon prio=5 os_prio=0 cpu=1230.40ms elapsed=312.10s tid=0x00007f8b100a4000 nid=1042 waiting on condition  [0x00007f8a9c7fc000]
   java.lang.Thread.State: TIMED_WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x000000071a2c3f10> (a java.util.concurrent.SynchronousQueue$Transferer)
        at java.util.concurrent.locks.LockSupport.parkNanos(java.base@21.0.4/LockSupport.java:269)
        at java.util.concurrent.LinkedTransferQueue$DualNode.await(java.base@21.0.4/LinkedTransferQueue.java:458)
        at java.util.concurrent.LinkedTransferQueue.xfer(java.base@21.0.4/LinkedTransferQueue.java:613)
        at java.util.concurrent.SynchronousQueue.xfer(java.base@21.0.4/SynchronousQueue.java:235)
        at java.util.concurrent.SynchronousQueue.poll(java.base@21.0.4/SynchronousQueue.java:347)
        at com.zaxxer.hikari.util.ConcurrentBag.borrow(ConcurrentBag.java:159)
        at com.zaxxer.hikari.pool.HikariPool.getConnection(HikariPool.java:162)
        at com.zaxxer.hikari.pool.HikariPool.getConnection(HikariPool.java:144)
        at com.zaxxer.hikari.HikariDataSource.getConnection(HikariDataSource.java:112)
        at org.hibernate.engine.jdbc.connections.internal.DatasourceConnectionProviderImpl.getConnection(DatasourceConnectionProviderImpl.java:126)
        at org.hibernate.internal.SessionImpl$JdbcCoordinatorImpl.obtainConnection(SessionImpl.java:435)
        at org.hibernate.resource.transaction.backend.jdbc.internal.JdbcResourceLocalTransactionCoordinatorImpl.begin(JdbcResourceLocalTransactionCoordinatorImpl.java:124)
        at vn.order.audit.AuditService.logEvent(AuditService.java:31)
        at jdk.internal.reflect.DirectMethodHandleAccessor.invoke(java.base@21.0.4/DirectMethodHandleAccessor.java:103)
        at org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184)
        at org.springframework.transaction.interceptor.TransactionInterceptor.invoke(TransactionInterceptor.java:119)
        at vn.order.OrderService.createOrder(OrderService.java:58)
        at jdk.internal.reflect.DirectMethodHandleAccessor.invoke(java.base@21.0.4/DirectMethodHandleAccessor.java:103)
        at org.springframework.web.servlet.DispatcherServlet.doDispatch(DispatcherServlet.java:1089)

   Locked ownable synchronizers:
        - None

"http-nio-8080-exec-31" #79 [1056] daemon prio=5 os_prio=0 cpu=1198.70ms elapsed=308.40s tid=0x00007f8b100c8000 nid=1056 waiting on condition  [0x00007f8a9b3fc000]
   java.lang.Thread.State: TIMED_WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x000000071a2c3f10> (a java.util.concurrent.SynchronousQueue$Transferer)
        at java.util.concurrent.locks.LockSupport.parkNanos(java.base@21.0.4/LockSupport.java:269)
        at java.util.concurrent.LinkedTransferQueue$DualNode.await(java.base@21.0.4/LinkedTransferQueue.java:458)
        at java.util.concurrent.LinkedTransferQueue.xfer(java.base@21.0.4/LinkedTransferQueue.java:613)
        at java.util.concurrent.SynchronousQueue.xfer(java.base@21.0.4/SynchronousQueue.java:235)
        at java.util.concurrent.SynchronousQueue.poll(java.base@21.0.4/SynchronousQueue.java:347)
        at com.zaxxer.hikari.util.ConcurrentBag.borrow(ConcurrentBag.java:159)
        at com.zaxxer.hikari.pool.HikariPool.getConnection(HikariPool.java:162)
        at com.zaxxer.hikari.pool.HikariPool.getConnection(HikariPool.java:144)
        at com.zaxxer.hikari.HikariDataSource.getConnection(HikariDataSource.java:112)
        at org.hibernate.engine.jdbc.connections.internal.DatasourceConnectionProviderImpl.getConnection(DatasourceConnectionProviderImpl.java:126)
        at org.hibernate.internal.SessionImpl$JdbcCoordinatorImpl.obtainConnection(SessionImpl.java:435)
        at org.hibernate.resource.transaction.backend.jdbc.internal.JdbcResourceLocalTransactionCoordinatorImpl.begin(JdbcResourceLocalTransactionCoordinatorImpl.java:124)
        at vn.order.OrderService.createOrder(OrderService.java:47)
        at jdk.internal.reflect.DirectMethodHandleAccessor.invoke(java.base@21.0.4/DirectMethodHandleAccessor.java:103)
        at org.springframework.web.servlet.DispatcherServlet.doDispatch(DispatcherServlet.java:1089)

   Locked ownable synchronizers:
        - None

# Ghi chú on-call (đếm trên toàn bộ dump, 200 thread Tomcat):
#   grep -c '"http-nio-8080-exec-' jstack-orders-12-15.txt            -> 200
#   grep -c 'ConcurrentBag.borrow' jstack-orders-12-15.txt              ->  78
#   grep -c 'AuditService.logEvent' jstack-orders-12-15.txt             ->  42
#   grep -c 'OrderService.createOrder' jstack-orders-12-15.txt          ->  95
#   HikariPool size = 10; active = 10; pending = 80+ (xem log/metric)
#   12 thread exec còn lại: idle chờ request mới trong TaskQueue.take`
    },
    {
      name: 'hikari-and-config.txt',
      lang: 'text',
      content: `# HikariCP log (trích)
2026-11-10 12:14:58.123  WARN  HikariPool-1 - Connection is not available, request timed out after 30000ms.
2026-11-10 12:15:02.456  WARN  HikariPool-1 - Connection is not available, request timed out after 30000ms.
2026-11-10 12:15:09.789  WARN  HikariPool-1 - Connection is not available, request timed out after 30000ms.

# Prometheus metric (lúc 12:15:30)
hikaricp_connections_active{pool="HikariPool-1"} 10
hikaricp_connections_idle{pool="HikariPool-1"} 0
hikaricp_connections_pending{pool="HikariPool-1"} 83
hikaricp_connections_max{pool="HikariPool-1"} 10
hikaricp_connections_timeout_total{pool="HikariPool-1"} 14

# application.yml (đang dùng)
spring:
  datasource:
    hikari:
      maximum-pool-size: 10
      connection-timeout: 30000
      minimum-idle: 10
  jpa:
    hibernate:
      ddl-auto: none

# OrderService (rút gọn)
@Transactional
public Order createOrder(OrderRequest req) {
    Order o = orderRepo.save(req.toEntity());          // (A) dùng conn C1 của tx ngoài
    auditService.logEvent("ORDER_CREATED", o.getId()); // (B) REQUIRES_NEW -> mượn conn C2
    inventoryClient.reserve(o);                        // (C) gọi HTTP ra ngoài, vẫn giữ C1 (và C2 đã commit)
    return o;
}

# AuditService
@Transactional(propagation = Propagation.REQUIRES_NEW)
public void logEvent(String type, Long orderId) {
    auditRepo.save(new AuditEvent(type, orderId));     // mượn conn C2, commit ngay khi method kết thúc
}`
    }
  ],
  questions: [
    'Vì sao pool size 10 mà từ request thứ ~6 đã bắt đầu chờ connection? Dẫn chứng bằng dump (ConcurrentBag.borrow, SynchronousQueue.poll) và metric pending.',
    'Giải thích cơ chế REQUIRES_NEW lồng trong transaction ngoài: tại sao mỗi request giữ 2 connection cùng lúc, và vì sao connection-timeout 30s lại làm p99 ~31s?',
    'Đề xuất cách sửa ngắn hạn và dài hạn: bỏ/tách REQUIRES_NEW, tăng pool có tính toán, connection-timeout ngắn, và giám sát metric nào để phát hiện sớm?'
  ],
  hints: [
    'Nhìn stack: thread exec-17 đang ở {{AuditService.logEvent}} -> {{JdbcResourceLocalTransactionCoordinatorImpl.begin}} -> {{HikariPool.getConnection}} -> {{ConcurrentBag.borrow}} -> {{SynchronousQueue.poll}} (parking). Nghĩa là nó đang **chờ mượn connection** cho transaction REQUIRES_NEW, trong khi transaction ngoài (createOrder) vẫn đang giữ connection khác. Pool chỉ có 10 connection.',
    'Tính toán: pool=10, mỗi request giữ 2 connection (ngoài + REQUIRES_NEW) tại thời điểm audit chạy. Từ request thứ 6 (6*2=12 > 10) pool cạn. Các request mới gọi {{getConnection}} sẽ park trên {{SynchronousQueue}} (handoffQueue) của ConcurrentBag cho đến khi connection được trả (connection-timeout 30000ms) -> p99 ~31s và log "request timed out after 30000ms".',
    'Cách sửa: (1) bỏ REQUIRES_NEW — ghi audit trong cùng transaction ngoài (mất audit nếu tx rollback, chấp nhận hoặc dùng outbox); hoặc tách audit sang sau commit (ApplicationEventPublisher + @TransactionalEventListener(AFTER_COMMIT) hoặc gửi Kafka). (2) Nếu cần REQUIRES_NEW, không gọi trong transaction ngoài đang giữ connection lâu (đặc biệt có HTTP call). (3) Tăng pool theo công thức (core*2)+effective_spindle, đo thực tế, không tăng mù. (4) connection-timeout ngắn (2-5s) để fail fast + circuit breaker. (5) alert khi pending > 0 hoặc active == max trong > 30s.'
  ],
  answer: `**Tóm tắt:** {{OrderService.createOrder}} mang {{@Transactional}} (transaction ngoài, giữ connection C1 từ HikariCP từ begin tới commit). Bên trong nó gọi {{AuditService.logEvent}} có {{@Transactional(propagation = REQUIRES_NEW)}} — nghĩa là tạm dừng tx ngoài, tạo tx mới, phải mượn **thêm** connection C2 từ cùng pool. Vì audit chạy **đồng bộ trong** tx ngoài, mỗi request đang xử lý giữ 2 connection cùng lúc. Pool chỉ 10 connection → từ request thứ ~6 (6×2=12 > 10) pool cạn; các request sau park trên {{SynchronousQueue}} (handoffQueue) của {{ConcurrentBag}} chờ connection, connection-timeout 30000ms → p99 ~31s và log "Connection is not available, request timed out after 30000ms". DB/CPU rảnh vì nút thắt là pool, không phải DB. Hotfix bỏ REQUIRES_NEW làm p99 về 90ms.

### Thuật ngữ nền (giải thích từ gốc)

- **Connection pool (HikariCP):** "bể" các kết nối DB được tạo sẵn và tái sử dụng. Tạo connection mới tới DB rất chậm (TCP + auth + TLS), nên app mượn connection từ pool, dùng xong trả lại. {{maximum-pool-size}} = số connection tối đa pool được phép tạo.
- **{{@Transactional}} (Spring):** đánh dấu method chạy trong một transaction DB. Spring bắt đầu transaction → mượn 1 connection từ pool → giữ suốt method → commit/rollback → trả connection về pool.
- **Propagation (lan truyền transaction):** quy tắc khi method có {{@Transactional}} được gọi từ method khác cũng có {{@Transactional}}. {{REQUIRED}} (mặc định) = dùng chung transaction hiện có. {{REQUIRES_NEW}} = **tạm dừng** transaction hiện có, tạo transaction mới độc lập, commit/rollback riêng, rồi khôi phục transaction cũ.
- **{{ConcurrentBag}} / SynchronousQueue (HikariCP):** cấu trúc nội bộ của HikariCP quản lý pool. Khi gọi {{getConnection}}, nếu không còn connection rảnh, thread phải {{poll}} trên {{handoffQueue}} (một {{SynchronousQueue}}) và park (chờ) cho đến khi có connection trả về hoặc timeout ({{connection-timeout}}).
- **connection-timeout:** thời gian tối đa thread chờ mượn connection trước khi ném {{SQLTransientConnectionException}} ("Connection is not available, request timed out after Xms").

### Cơ chế: vì sao pool size 10 mà từ request thứ ~6 đã cạn

Vòng đời connection cho 1 request {{POST /orders}} (trước hotfix):

1. {{OrderService.createOrder}} {{@Transactional}} bắt đầu → mượn C1 (tx ngoài). C1 bị giữ cho đến hết method, kể cả lúc gọi HTTP {{inventoryClient.reserve}} ở bước (C).
2. Gọi {{auditService.logEvent}} {{REQUIRES_NEW}} → Spring **tạm dừng** tx ngoài (C1 vẫn bị giữ, không trả pool), tạo tx mới → mượn C2 từ pool.
3. {{auditRepo.save}} dùng C2 → commit tx mới → trả C2 về pool.
4. Khôi phục tx ngoài (C1 vẫn giữ) → tiếp tục (C) gọi HTTP ra ngoài, rồi commit → trả C1.

Tại bước 2, request đang giữ **C1 + C2 đồng thời**. Khi QPS cao, nhiều request cùng lúc ở bước 2 → pool bị chiếm bởi 2 connection/request. Pool = 10 → chỉ cần 5 request đang ở bước 2 là cạn (thực tế ~6 vì timing). Request thứ 6 gọi {{getConnection}} (cho tx ngoài hoặc REQUIRES_NEW) → {{ConcurrentBag.borrow}} → {{SynchronousQueue.poll}} → park. Thread Tomcat bị park, không xử lý request khác. connection-timeout 30000ms → sau ~30s ném exception → p99 ~31s, log "request timed out after 30000ms". DB rảnh vì không có query mới được gửi (đang chờ connection).

### Dẫn chứng (khớp số liệu)

- Dump: 78 thread park trên {{ConcurrentBag.borrow}} -> {{SynchronousQueue.poll}} (parking to wait for {{<0x000000071a2c3f10>}}). 42 thread đang ở {{AuditService.logEvent}} -> {{JdbcResourceLocalTransactionCoordinatorImpl.begin}} -> {{HikariPool.getConnection}} (đang mượn C2 cho REQUIRES_NEW). 95 thread ở {{OrderService.createOrder}} (đang giữ C1). Khớp: nhiều request giữ C1 và đang chờ C2.
- Metric: {{hikaricp_connections_active=10}}, {{idle=0}}, {{pending=83}}, {{max=10}}, {{timeout_total=14}} → pool đầy, 83 request đang chờ, đã có 14 timeout.
- Log: lặp "Connection is not available, request timed out after 30000ms" → khớp connection-timeout 30000.
- Cấu hình: {{maximum-pool-size=10}}, {{connection-timeout=30000}}, {{minimum-idle=10}}. Code: {{@Transactional}} ngoài + {{REQUIRES_NEW}} audit + HTTP call trong tx ngoài.
- Sức khỏe giả: CPU 18%, DB connections ~10 không tăng → DB/CPU không phải nguyên nhân. Hotfix bỏ REQUIRES_NEW → p99 về 90ms không restart → xác nhận nút thắt là pool do giữ 2 connection/request.

### Cách sửa

**Ngắn hạn (khôi phục ngay):**
1. Bỏ {{REQUIRES_NEW}}: ghi audit trong cùng transaction ngoài (audit commit theo tx chính; nếu rollback thì không có audit — chấp nhận hoặc dùng outbox).
2. Hoặc tách audit sang **sau commit**: dùng {{ApplicationEventPublisher}} publish event trong tx, listener {{@TransactionalEventListener(phase = AFTER_COMMIT)}} ghi audit ở transaction mới sau khi tx chính commit xong (khi đó C1 đã trả pool, không giữ 2 connection cùng lúc).
3. Không gọi service ngoài (HTTP) bên trong transaction ngoài: di chuyển {{inventoryClient.reserve}} ra sau commit, hoặc dùng Saga/outbox.

**Dài hạn:**
1. Tăng pool **có tính toán**: công thức tham khảo {{connections = ((core_count * 2) + effective_spindle_count)}}; đo thực tế bằng load test, tăng từng bước và theo dõi pending. Không tăng mù (pool quá lớn làm DB quá tải, context switch).
2. connection-timeout ngắn (2000–5000ms) để **fail fast** thay vì park 30s; kết hợp circuit breaker (Resilience4j) và retry có backoff.
3. Giám sát: alert khi {{hikaricp_connections_pending > 0}} liên tục > 30s, hoặc {{active == max}} liên tục, hoặc {{timeout_total}} tăng. Dashboard theo dõi pending/active/max theo thời gian.
4. Cân nhắc {{minimum-idle}} nhỏ hơn max (hoặc để HikariCP quản lý) để không giữ connection rảnh khi tải thấp; bật {{leak-detection-threshold}} (ví dụ 30s) để phát hiện connection bị giữ quá lâu (leak).
5. Review mọi {{REQUIRES_NEW}}/{{NESTED}} trong codebase: đảm bảo không gọi trong tx ngoài đang giữ connection lâu; nếu cần, thực hiện sau commit.

### Phòng ngừa

- Quy tắc: transaction nên **ngắn**; không giữ connection trong khi gọi HTTP/IO bên ngoài.
- Code review bắt buộc kiểm tra propagation khi thêm {{@Transactional}} lồng nhau.
- Test tải (load test) với QPS cao để phát hiện pool exhaustion trước production.
- Bật leak detection và metric alert ngay từ đầu.

> Senior tip: Pool exhaustion thường không phải do DB chậm mà do **giữ connection quá lâu** (long transaction, nested REQUIRES_NEW, HTTP call trong tx). Tăng pool size chỉ là "đắp" tạm; giải pháp gốc là rút ngắn thời gian giữ connection. Metric {{hikaricp_connections_pending}} là tín hiệu sớm nhất — alert khi > 0.`,
  rubric: [
    'Xác định đúng nguyên nhân: REQUIRES_NEW lồng trong transaction ngoài khiến mỗi request giữ 2 connection cùng lúc, pool 10 cạn từ request thứ ~6.',
    'Dẫn chứng từ dump: thread park trên ConcurrentBag.borrow/SynchronousQueue.poll, AuditService.logEvent đang getConnection, metric pending tăng, log timeout 30000ms.',
    'Phân biệt pool exhaustion với DB chậm/CPU cao; giải thích connection-timeout 30s → p99 ~31s.',
    'Đề xuất sửa đúng: bỏ/tách REQUIRES_NEW sau commit, rút ngắn transaction, tăng pool có tính toán, fail fast, alert metric.'
  ],
  tags: ['hikaricp', 'connection-pool', 'requires_new', 'transaction', 'spring', 'concurrentbag', 'synchronousqueue', 'pool-exhaustion', 'jstack']
},
{
  id: 'lab-thread-020',
  category: 'thread',
  title: 'Parallel stream treo toàn bộ hệ thống vì chặn common pool',
  level: 'senior',
  scenario: `**Bối cảnh:** Microservice **Analytics** (Spring Boot 3.4, Java 21) chạy trên môi trường Docker với 8 CPU giới hạn. Service có tính năng {{SyncReport}} dùng Java Parallel Stream để xử lý dữ liệu từ 200 partner: {{partners.parallelStream().map(p -> callPartner(p)).collect(Collectors.toList())}}. Phương thức {{callPartner(p)}} thực hiện HTTP GET tới partner thông qua {{RestTemplate}}.
  
  **Triệu chứng:** Lúc **10:00 ngày 23/10/2026**, 1 trong 200 partner (partner-X) bị sự cố hạ tầng, khiến thời gian phản hồi HTTP tăng từ ~200ms lên tới hơn 45 giây. Ngay lập tức, mọi tính năng khác trong service (đặc biệt là các job dùng parallel stream khác) đều bị treo. Các request HTTP vào service vẫn phản hồi nhanh, nhưng các task background hoặc report hoàn toàn không tiến triển. CPU node thấp, không có deadlock.
  
  **Dữ liệu thu thập:** Jstack lấy lúc 10:05 (đang treo) và log của service.`,
  artifacts: [
    {
      name: 'jstack-parallel-stream.txt',
      lang: 'text',
      content: `2026-10-23 10:05:00
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"ForkJoinPool.commonPool-worker-1" #15 [1001] prio=5 os_prio=0 cpu=4102.55ms elapsed=3600.09s tid=0x00007fa1b01c2000 nid=1001 runnable  [0x00007fa18f7f6000]
   java.lang.Thread.State: RUNNABLE
        at sun.nio.ch.Net.poll(java.base@21.0.4/Native Method)
        at sun.nio.ch.NioSocketImpl.park(java.base@21.0.4/NioSocketImpl.java:191)
        at sun.nio.ch.NioSocketImpl.timedRead(java.base@21.0.4/NioSocketImpl.java:280)
        at java.net.Socket$SocketInputStream.read(java.base@21.0.4/Socket.java:1099)
        at org.apache.hc.core5.http.impl.io.SessionInputBufferImpl.fillBuffer(SessionInputBufferImpl.java:149)
        at org.apache.hc.client5.http.impl.classic.InternalHttpClient.doExecute(InternalHttpClient.java:174)
        at vn.analytics.SyncReport.callPartner(SyncReport.java:45)
        at java.base/java.util.stream.ForEachOps$ForEachOp$OfRef.accept(ForEachOps.java:184)
        at java.base/java.util.stream.ReferencePipeline$3$1.accept(ReferencePipeline.java:212)
        at java.base/java.util.concurrent.ForkJoinPool$WorkQueue.runTask(ForkJoinPool.java:1908)
        at java.base/java.util.concurrent.ForkJoinPool.runWorker(ForkJoinPool.java:1809)
        at java.base/java.util.concurrent.ForkJoinWorkerThread.run(ForkJoinWorkerThread.java:188)

"ForkJoinPool.commonPool-worker-2" #16 [1002] prio=5 os_prio=0 cpu=3901.55ms elapsed=3600.09s tid=0x00007fa1b01c3000 nid=1002 runnable  [0x00007fa18f7f7000]
   java.lang.Thread.State: RUNNABLE
        at sun.nio.ch.Net.poll(java.base@21.0.4/Native Method)
        at sun.nio.ch.NioSocketImpl.park(java.base@21.0.4/NioSocketImpl.java:191)
        at sun.nio.ch.NioSocketImpl.timedRead(java.base@21.0.4/NioSocketImpl.java:280)
        at java.net.Socket$SocketInputStream.read(java.base@21.0.4/Socket.java:1099)
        at org.apache.hc.core5.http.impl.io.SessionInputBufferImpl.fillBuffer(SessionInputBufferImpl.java:149)
        at org.apache.hc.client5.http.impl.classic.InternalHttpClient.doExecute(InternalHttpClient.java:174)
        at vn.analytics.SyncReport.callPartner(SyncReport.java:45)
        at java.base/java.util.stream.ForEachOps$ForEachOp$OfRef.accept(ForEachOps.java:184)
        at java.base/java.util.concurrent.ForkJoinPool$WorkQueue.runTask(ForkJoinPool.java:1908)
        at java.base/java.util.concurrent.ForkJoinPool.runWorker(ForkJoinPool.java:1809)
        at java.base/java.util.concurrent.ForkJoinWorkerThread.run(ForkJoinWorkerThread.java:188)

"ForkJoinPool.commonPool-worker-3" #17 [1003] prio=5 os_prio=0 cpu=4210.55ms elapsed=3600.09s tid=0x00007fa1b01c4000 nid=1003 runnable  [0x00007fa18f7f8000]
   java.lang.Thread.State: RUNNABLE
        at sun.nio.ch.Net.poll(java.base@21.0.4/Native Method)
        ... (omitted threads 4-6)

"ForkJoinPool.commonPool-worker-7" #21 [1007] prio=5 os_prio=0 cpu=4001.55ms elapsed=3600.09s tid=0x00007fa1b01c8000 nid=1007 runnable  [0x00007fa18f7fc000]
   java.lang.Thread.State: RUNNABLE
        at sun.nio.ch.Net.poll(java.base@21.0.4/Native Method)
        ...
        at java.net.Socket$SocketInputStream.read(java.base@21.0.4/Socket.java:1099)
        at vn.analytics.SyncReport.callPartner(SyncReport.java:45)
        ...

"http-nio-8080-exec-1" #50 [2001] prio=5 os_prio=0 cpu=100ms elapsed=3600.09s tid=0x00007fa1b01d0000 nid=2001 waiting on condition [0x00007fa18f8f6000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        ...`
    },
    {
      name: 'metrics.log',
      lang: 'text',
      content: `2026-10-23T10:00:00.000+07:00 WARN vn.analytics.SyncReport - partner-X latency spike, p99=45000ms
2026-10-23T10:01:00.000+07:00 ERROR vn.analytics.ReportTask - Task stuck, no progress in 60s
2026-10-23T10:05:00.000+07:00 WARN vn.analytics.metrics.PoolReporter - commonPool active=7 idle=0`
    }
  ],
  questions: [
    'Tại sao partner-X chậm lại làm treo cả các tác vụ không liên quan trong service?',
    'Tại sao không có deadlock trong jstack nhưng hệ thống vẫn treo?',
    'Cách sửa: Làm sao tách biệt luồng xử lý cho partner-X và đảm bảo lỗi partner-X không ảnh hưởng luồng chung?'
  ],
  hints: [
    'Parallel stream mặc định sử dụng ForkJoinPool.commonPool(). Kiểm tra xem nó có bao nhiêu luồng.',
    'Các thread "ForkJoinPool.commonPool-worker-N" đang bị block ở đâu? Có phải là IO không?',
    'Sử dụng CompletableFuture thay vì ParallelStream. Executor riêng cho các tác vụ IO.'
  ],
  answer: `**Tóm tắt:** Lỗi ở chỗ dùng Parallel Stream cho các tác vụ Blocking I/O. Java Parallel Stream mặc định dùng {{ForkJoinPool.commonPool()}} (có số luồng bằng số CPU trừ 1) để làm việc. Khi partner-X chậm, 7 luồng trong commonPool bị kẹt ở {{SocketInputStream.read}} (Blocking I/O), dẫn đến pool bị cạn kiệt (pool starvation). Mọi tác vụ khác trong hệ thống cần commonPool (kể cả report khác, hay các xử lý song song khác) đều phải xếp hàng chờ, dù không liên quan tới partner-X.

### Nguyên nhân gốc

Parallel stream là công cụ mạnh cho CPU-intensive, không phải IO-intensive. Mọi parallel stream trong JVM đều chia sẻ cùng một pool global: {{ForkJoinPool.commonPool()}}.
- Với môi trường 8 CPU, pool chỉ có 7 luồng hoạt động.
- Khi gọi HTTP (Blocking IO), luồng bị treo trong {{java.net.Socket.read}}.
- Chỉ cần 7 request đồng thời tới partner-X bị chậm là pool cạn sạch. 
- Deadlock là lỗi "ai chờ ai", còn đây là lỗi **Resource Starvation** (cạn kiệt tài nguyên): tất cả worker đều đang "bận" chờ IO, không có worker nào rảnh để chạy task mới.

### Dẫn chứng

- Jstack chỉ ra 7 thread {{ForkJoinPool.commonPool-worker-N}} đều ở trạng thái {{RUNNABLE}} nhưng đang thực hiện {{SocketInputStream.read}} (thực chất là đang bị block ở mức OS Socket, không phải deadlock).
- Metrics log: {{commonPool active=7 idle=0}} chứng tỏ pool đã dùng tối đa capacity và tất cả đều đang "bận".
- Các thread {{http-nio-8080-exec-X}} (web server) không kẹt, vì chúng dùng thread pool riêng của Tomcat, đó là lý do API vẫn phản hồi bình thường, chỉ các tính năng report (nội bộ hoặc job) bị treo.

### Cách sửa

1. **Tuyệt đối không dùng Parallel Stream cho IO.**
2. **Sử dụng ExecutorService riêng:** Tạo một thread pool chuyên dụng cho các tác vụ gọi partner (ví dụ: {{ThreadPoolExecutor}} với số luồng lớn hơn nhiều vì nó chủ yếu chờ IO).
3. **Sử dụng CompletableFuture + timeout:** Không block luồng. Dùng {{CompletableFuture.supplyAsync(..., executor)}} và luôn có {{orTimeout(timeout, unit)}} để đảm bảo dù partner-X có treo, luồng sẽ được giải phóng sau một khoảng thời gian.
4. **Bulkhead (Vách ngăn):** Cô lập các partner yếu. Nếu một partner yếu, chỉ những task gọi partner đó bị ảnh hưởng, không lây lan ra pool chung.

~~~java
// Cách sửa an toàn
private final ExecutorService partnerExecutor = Executors.newFixedThreadPool(50); // Pool riêng cho IO

public CompletableFuture<String> callPartnerAsync(Partner p) {
    return CompletableFuture.supplyAsync(() -> callPartner(p), partnerExecutor)
                            .orTimeout(5, TimeUnit.SECONDS); // Timeout cực kỳ quan trọng
}
~~~

### Phòng ngừa

- Code review: Cấm dùng {{parallelStream()}} cho code có gọi IO (DB, HTTP, File).
- Monitoring: Theo dõi sát metric {{ForkJoinPool.commonPool()}} (active/pending) trong Prometheus.
- Bulkhead: Luôn phân tách thread pool theo từng loại dịch vụ (IO-heavy vs CPU-heavy).
- Circuit Breaker: Sử dụng {{Resilience4j}} để tự động ngắt kết nối với partner-X khi nó chậm, tránh treo lây lan.

> Senior tip: Parallel stream rất tiện nhưng cực nguy hiểm trong môi trường chia sẻ (như Web server). Nếu bắt buộc dùng, hãy cấu hình lại pool cho commonPool bằng property {{-Djava.util.concurrent.ForkJoinPool.common.parallelism=N}}, nhưng đó là sửa phần ngọn. Sửa gốc là tách luồng theo workload: IO thì dùng Thread Pool lớn (do nhiều thời gian chờ), CPU thì dùng số thread bằng số core.`,
  rubric: [
    'Giải thích đúng cơ chế ForkJoinPool.commonPool() bị cạn kiệt do blocked IO.',
    'Phân biệt deadlock và thread starvation (cạn luồng do block IO) — jstack không báo deadlock.',
    'Đề xuất đúng: Tách ExecutorService riêng, dùng CompletableFuture với timeout/bulkhead.',
    'Đưa ra biện pháp phòng ngừa: Monitoring, Circuit Breaker, và quy định code review.'
  ],
  tags: ['forkjoin', 'parallel-stream', 'io-blocking', 'completablefuture', 'starvation', 'bulkhead']
},
{
  id: 'lab-thread-021',
  category: 'thread',
  title: 'GC pause làm độ trễ khớp lệnh p99 vọt lên',
  level: 'senior',
  scenario: `**Bối cảnh:** Dịch vụ khớp lệnh {{OrderMatcher}} trên Java 21, sử dụng G1 GC, cấu hình {{-Xms4g -Xmx4g}}. Dịch vụ nhận lệnh từ Kafka và so khớp trong memory, mỗi lệnh tạo ra nhiều object tạm {{OrderEvent}} để log và tính toán.
  
**Triệu chứng:** Giờ cao điểm (10:00), p99 của API khớp lệnh tăng từ 2ms lên **180ms**. CPU pod ở mức 60%, không có deadlock, nhưng log GC unified {{-Xlog:gc*}} ghi nhận nhiều đợt pause Young liên tiếp trùng khớp với thời điểm spike.

**Dữ liệu thu thập:** Log GC unified, metric p50/p99 từ Prometheus, và đoạn dump JFR allocation summary.`,
  artifacts: [
    {
      name: 'gc-order-matcher.log',
      lang: 'text',
      content: `[2026-11-18T10:00:00.000+07:00][1000.000s][info][gc,pause] GC(100) Pause Young (G1 Evacuation Pause) 1200M->200M(4096M) 180.2ms
[2026-11-18T10:00:10.000+07:00][1010.000s][info][gc,pause] GC(101) Pause Young (G1 Evacuation Pause) 1300M->250M(4096M) 195.4ms
[2026-11-18T10:00:20.000+07:00][1020.000s][info][gc,pause] GC(102) Pause Young (G1 Evacuation Pause) 1400M->300M(4096M) 210.8ms`
    },
    {
      name: 'allocation-summary.txt',
      lang: 'text',
      content: `Allocation Summary (JFR) - [2026-11-18 10:00:00 - 10:05:00]
------------------------------------------------------------------
Top Allocations by Class:
1. vn.match.OrderEvent         : 85.2% (120 GB/s) - Total allocated: 36.0 TB
2. vn.match.PricePoint         : 10.1% (14.2 GB/s) - Total allocated: 4.2 TB
3. java.lang.String            : 2.5% (3.5 GB/s) - Total allocated: 1.0 TB
4. java.util.ArrayList         : 1.2% (1.7 GB/s) - Total allocated: 0.5 TB
5. others                      : 1.0% (1.4 GB/s) - Total allocated: 0.4 TB

Note: The allocation rate of vn.match.OrderEvent is extremely high, 
causing the Eden space to fill up almost instantly, leading to frequent 
Young GCs and excessive pressure on the G1 garbage collector.
The average lifetime of OrderEvent is very short, which is typical for 
transient objects in a high-frequency trading matching engine.`
    }
  ],
  questions: [
    'Tại sao p99 vọt lên 180ms dù CPU vẫn còn dư?',
    'Dựa vào allocation summary, lỗi ở đâu?',
    'Cách sửa (giảm allocation, object pooling, Generational ZGC)?'
  ],
  hints: [
    'Xem xét tỉ lệ allocation của {{OrderEvent}}.',
    'So sánh thời gian pause với p99.',
    'Java 21 có GC nào tối ưu độ trễ tốt hơn G1 cho trường hợp này?'
  ],
  answer: `**Tóm tắt:** Lỗi nằm ở việc tạo quá nhiều object tạm {{OrderEvent}} trong hot path (120GB/s), gây áp lực cực lớn lên Young GC, khiến G1 pause kéo dài. Giảm allocation hoặc dùng ZGC là chìa khoá.

### Nguyên nhân gốc
Dịch vụ khớp lệnh tạo ra hàng triệu {{OrderEvent}} mỗi giây. G1 phải dọn dẹp các object tạm này liên tục. Pause Young GC tỷ lệ thuận với số lượng object sống cần copy giữa các region. 180ms pause trực tiếp cộng vào latency. Dịch vụ khớp lệnh Java 21 này sử dụng G1 GC, cấu hình Heap 4GB, nhưng do object tạm sinh ra quá nhiều, Eden space bị lấp đầy chỉ trong vài chục millisecond.

### Chi tiết cơ chế bên trong và vì sao lại như vậy
Trong một hệ thống khớp lệnh (matching engine), độ trễ thấp là ưu tiên hàng đầu. Khi chúng ta tạo ra hàng triệu object nhỏ {{OrderEvent}} để đại diện cho mỗi lệnh khớp, các object này nhanh chóng chiếm dụng hết bộ nhớ Eden. Garbage Collector (GC) phải chạy Young GC rất thường xuyên. Mỗi lần Young GC chạy, nó sẽ tìm kiếm các object còn sống để di chuyển (evacuation). Mặc dù {{OrderEvent}} phần lớn là "chết" nhanh, nhưng việc quét hàng triệu object này mất thời gian, và việc copy các object còn sống giữa các region gây ra pause time.

Khi pause time lên đến 180-210ms, các request đi vào đúng lúc đó sẽ bị "đứng hình" (stop-the-world). Đây chính là nguyên nhân p99 vọt lên 180ms. CPU pod ở mức 60% nghĩa là vẫn còn tài nguyên tính toán, nhưng bị "chặn" bởi GC.

### Ví dụ cụ thể
Với 120 GB/s allocation rate của {{OrderEvent}}, trong 1 giây, hệ thống cấp phát 120GB. Heap chỉ có 4GB. Nếu G1 không chạy GC kịp, OOM sẽ xảy ra. Vì thế G1 chạy GC liên tục mỗi vài chục ms, tạo ra các khoảng dừng nhỏ nhưng dồn lại thành p99 lớn.

### Trả lời mẫu khi phỏng vấn
"Khi p99 tăng lên trong khi CPU vẫn thấp, tôi sẽ kiểm tra GC pause đầu tiên. Nếu GC pause khớp với p99, tôi sẽ xem allocation rate. Trong trường hợp này, allocation rate quá cao do object tạm {{OrderEvent}} gây áp lực lên G1 GC. Tôi sẽ giải quyết theo hai hướng: một là tối ưu code để giảm allocation (pool object), hai là chuyển sang ZGC hoặc Generational ZGC vì ZGC tối ưu cực tốt cho độ trễ thấp, pause time thường dưới 1ms, giúp triệt tiêu hiện tượng vọt p99."

### Phòng ngừa
- Alert theo p99 latency của GC pause.
- Theo dõi allocation rate bằng JFR.
- Sử dụng ZGC cho các ứng dụng yêu cầu p99 nghiêm ngặt.

> Senior tip: Allocation rate là "sát thủ thầm lặng". Đôi khi bạn chỉ cần thay đổi kiểu dữ liệu hoặc dùng primitive collection là giảm được đáng kể allocation rate mà không cần thay đổi kiến trúc. Hãy dùng công cụ như {{async-profiler}} để nhìn thấy ngay class nào đang chiếm bộ nhớ.`,
  rubric: [
    'Giải thích đúng cơ chế GC pause do allocation rate cao của OrderEvent.',
    'Trích dẫn đúng log GC pause và allocation summary.',
    'Đề xuất giảm allocation/pooling và dùng ZGC.'
  ],
  tags: ['gc', 'latency', 'g1', 'allocation', 'zgc']
},
{
  id: 'lab-thread-022',
  category: 'thread',
  title: 'Task pool bị treo vì CompletableFuture.get cho chính pool đó',
  level: 'senior',
  scenario: `**Bối cảnh:** Service **PayVN Report** (Spring Boot 3.2, Java 17) chạy job báo cáo tháng. Job {{buildMonthlyReport()}} fan-out 8 sub-task qua một {{ExecutorService}} cố định 8 luồng tên {{report-pool}}; mỗi sub-task lại gọi {{CompletableFuture.get()}} để chờ sub-task khác **cùng pool** hoàn tất (ví dụ sub-task tổng hợp phải chờ sub-task chi tiết).

**Triệu chứng:** Lúc 10:15 ngày 23/10/2026, API {{POST /reports/monthly}} treo vô thời hạn, không trả về, không log exception. CPU pod chỉ ~8%, heap 40%, HikariCP còn connection rảnh, GC bình thường. Đội vận hành lấy {{jcmd 1 Thread.print}} và log ứng dụng.

**Dữ liệu thu thập:** jstack lúc 10:15:01 và một đoạn log của service.`,
  artifacts: [
    {
      name: 'jstack-report-pool.txt',
      lang: 'text',
      content: `2026-10-23 10:15:01
Full thread dump OpenJDK 64-Bit Server VM (17.0.11+9-LTS-166 mixed mode, sharing):

"http-nio-8080-exec-4" #34 [233] daemon prio=5 os_prio=0 cpu=980.10ms elapsed=932.05s tid=0x00007f1a10098000 nid=0x22 waiting on condition  [0x00007f1a0eef0000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@17.0.11/Native Method)
        - parking to wait for  <0x00000000e0a1b2c0> (a java.util.concurrent.CompletableFuture$Signaller)
        at java.util.concurrent.locks.LockSupport.park(java.base@17.0.11/LockSupport.java:341)
        at java.util.concurrent.CompletableFuture$Signaller.block(java.base@17.0.11/CompletableFuture.java:1864)
        at java.util.concurrent.CompletableFuture.waitingGet(java.base@17.0.11/CompletableFuture.java:1909)
        at java.util.concurrent.CompletableFuture.get(java.base@17.0.11/CompletableFuture.java:2055)
        at vn.pay.report.ReportService.build(ReportService.java:64)
        at vn.pay.report.ReportController.summary(ReportController.java:31)

"report-pool-1" #41 [301] prio=5 os_prio=0 cpu=210.44ms elapsed=932.10s tid=0x00007f1a100a1000 nid=0x12d waiting on condition  [0x00007f1a0f0f0000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@17.0.11/Native Method)
        - parking to wait for  <0x00000000e1a2b3c0> (a java.util.concurrent.CompletableFuture$Signaller)
        at java.util.concurrent.locks.LockSupport.park(java.base@17.0.11/LockSupport.java:341)
        at java.util.concurrent.CompletableFuture$Signaller.block(java.base@17.0.11/CompletableFuture.java:1864)
        at java.util.concurrent.ForkJoinPool.unmanagedBlock(java.base@17.0.11/ForkJoinPool.java:3465)
        at java.util.concurrent.CompletableFuture.waitingGet(java.base@17.0.11/CompletableFuture.java:1909)
        at java.util.concurrent.CompletableFuture.get(java.base@17.0.11/CompletableFuture.java:2055)
        at vn.pay.report.ReportService.aggregate(ReportService.java:67)
        at vn.pay.report.ReportService.lambda$build$0(ReportService.java:52)
        at java.util.concurrent.Executors$RunnableAdapter.call(java.base@17.0.11/Executors.java:539)
        at java.util.concurrent.FutureTask.run(java.base@17.0.11/FutureTask.java:264)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(java.base@17.0.11/ThreadPoolExecutor.java:1136)
        at java.util.concurrent.ThreadPoolExecutor$Worker.run(java.base@17.0.11/ThreadPoolExecutor.java:635)
        at java.lang.Thread.run(java.base@17.0.11/Thread.java:840)

"report-pool-2" #42 [302] prio=5 os_prio=0 cpu=205.10ms elapsed=932.09s tid=0x00007f1a100a2000 nid=0x12e waiting on condition  [0x00007f1a0f1f1000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@17.0.11/Native Method)
        - parking to wait for  <0x00000000e1a2b3c0> (a java.util.concurrent.CompletableFuture$Signaller)
        at java.util.concurrent.locks.LockSupport.park(java.base@17.0.11/LockSupport.java:341)
        at java.util.concurrent.CompletableFuture$Signaller.block(java.base@17.0.11/CompletableFuture.java:1864)
        at java.util.concurrent.ForkJoinPool.unmanagedBlock(java.base@17.0.11/ForkJoinPool.java:3465)
        at java.util.concurrent.CompletableFuture.waitingGet(java.base@17.0.11/CompletableFuture.java:1909)
        at java.util.concurrent.CompletableFuture.get(java.base@17.0.11/CompletableFuture.java:2055)
        at vn.pay.report.ReportService.aggregate(ReportService.java:67)
        at vn.pay.report.ReportService.lambda$build$0(ReportService.java:52)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(java.base@17.0.11/ThreadPoolExecutor.java:1136)
        at java.lang.Thread.run(java.base@17.0.11/Thread.java:840)

"report-pool-3" #43 [303] prio=5 os_prio=0 cpu=201.88ms elapsed=932.08s tid=0x00007f1a100a3000 nid=0x12f waiting on condition  [0x00007f1a0f2f2000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@17.0.11/Native Method)
        - parking to wait for  <0x00000000e1a2b3c0> (a java.util.concurrent.CompletableFuture$Signaller)
        at java.util.concurrent.CompletableFuture$Signaller.block(java.base@17.0.11/CompletableFuture.java:1864)
        at java.util.concurrent.CompletableFuture.get(java.base@17.0.11/CompletableFuture.java:2055)
        at vn.pay.report.ReportService.aggregate(ReportService.java:67)
        at vn.pay.report.ReportService.lambda$build$0(ReportService.java:52)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(java.base@17.0.11/ThreadPoolExecutor.java:1136)

... (report-pool-4 den report-pool-8 cung trang thai WAITING tai CompletableFuture.get, cung parking <0x00000000e1a2b3c0>) ...

"report-pool-8" #48 [308] prio=5 os_prio=0 cpu=199.02ms elapsed=932.02s tid=0x00007f1a100a8000 nid=0x134 waiting on condition  [0x00007f1a0f8f8000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@17.0.11/Native Method)
        - parking to wait for  <0x00000000e1a2b3c0> (a java.util.concurrent.CompletableFuture$Signaller)
        at java.util.concurrent.CompletableFuture.get(java.base@17.0.11/CompletableFuture.java:2055)
        at vn.pay.report.ReportService.aggregate(ReportService.java:67)
        at vn.pay.report.ReportService.lambda$build$0(ReportService.java:52)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(java.base@17.0.11/ThreadPoolExecutor.java:1136)

JNI global refs: 41, weak refs: 0

Found 0 deadlock.
`
    },
    {
      name: 'report-service.log',
      lang: 'text',
      content: `2026-10-23 10:15:01.118  INFO 1 --- [nio-8080-exec-4] vn.pay.report.ReportController   : POST /reports/monthly requestId=req-7f3a start
2026-10-23 10:15:01.121  INFO 1 --- [nio-8080-exec-4] vn.pay.report.ReportService     : build: fan-out 8 subtasks to pool report-pool (size=8)
2026-10-23 10:15:01.124  INFO 1 --- [report-pool-1]     vn.pay.report.ReportService     : aggregate: task-1 start, waiting for task-5 (detail)
2026-10-23 10:15:01.124  INFO 1 --- [report-pool-2]     vn.pay.report.ReportService     : aggregate: task-2 start, waiting for task-6 (detail)
2026-10-23 10:15:01.125  INFO 1 --- [report-pool-3]     vn.pay.report.ReportService     : aggregate: task-3 start, waiting for task-7 (detail)
2026-10-23 10:15:01.125  INFO 1 --- [report-pool-4]     vn.pay.report.ReportService     : aggregate: task-4 start, waiting for task-8 (detail)
2026-10-23 10:15:01.125  INFO 1 --- [report-pool-5]     vn.pay.report.ReportService     : aggregate: task-5 start, waiting for task-1 (summary)
2026-10-23 10:15:01.126  INFO 1 --- [report-pool-6]     vn.pay.report.ReportService     : aggregate: task-6 start, waiting for task-2 (summary)
2026-10-23 10:15:01.126  INFO 1 --- [report-pool-7]     vn.pay.report.ReportService     : aggregate: task-7 start, waiting for task-3 (summary)
2026-10-23 10:15:01.126  INFO 1 --- [report-pool-8]     vn.pay.report.ReportService     : aggregate: task-8 start, waiting for task-4 (summary)
2026-10-23 10:15:01.127  INFO 1 --- [nio-8080-exec-4] vn.pay.report.ReportService     : build: all 8 subtasks submitted, awaiting get() with no timeout
2026-10-23 10:16:01.130  WARN 1 --- [nio-8080-exec-4] vn.pay.report.ReportService     : request req-7f3a still pending after 60000ms, pool report-pool active=8 queue=0
2026-10-23 10:17:01.131  WARN 1 --- [nio-8080-exec-4] vn.pay.report.ReportService     : request req-7f3a still pending after 120000ms, pool report-pool active=8 queue=0
`
    }
  ],
  questions: ['Vì sao cả pool bị treo dù không có deadlock mức JVM? Dẫn chứng từ artifact.', 'Bạn sửa thế nào trong ngắn hạn và dài hạn?'],
  hints: ['Cả 8 thread report-pool-* đều WAITING tại CompletableFuture.get, không còn luồng rảnh.', 'Các sub-task chờ future của nhau vòng tròn (task-1 chờ task-5, task-5 chờ task-1) nên không task nào chạy được.', 'Đây là pool starvation, không phải deadlock: JVM không thấy cycle lock nên báo Found 0 deadlock.'],
  answer: `**Tóm tắt:** Đây là **pool starvation** (đói luồng), không phải deadlock. Cả 8 luồng của pool {{report-pool}} đều gọi {{CompletableFuture.get()}} để chờ sub-task khác **cùng pool**, nên không còn luồng rảnh nào để chạy sub-task bị chờ. Kết quả là vòng chờ logic (task-1 chờ task-5, task-5 chờ task-1) nhưng JVM không coi đó là deadlock vì không có monitor/lock nào bị giữ — nó chỉ thấy các thread đang park. Vì thế jstack ghi {{Found 0 deadlock}} và CPU gần như 0.

### Nguyên nhân gốc

{{buildMonthlyReport()}} tạo một pool cố định 8 luồng {{report-pool}}, rồi submit 8 sub-task. Mỗi sub-task {{aggregate()}} lại gọi {{future.get()}} (không timeout) để chờ một sub-task khác cũng nằm trong {{report-pool}}. Khi cả 8 luồng cùng vào trạng thái chờ, pool không còn worker nào chạy tiếp. Đây là lỗi thiết kế: **không bao giờ block một luồng của pool để chờ một task khác trong cùng pool đó**. Đây là lý do các framework (ví dụ ForkJoinPool) có cơ chế {{ManagedBlocker}} để bù luồng, còn {{ExecutorService}} thường thì không.

### Dẫn chứng

- {{jstack-report-pool.txt}}: cả {{report-pool-1}} … {{report-pool-8}} đều {{WAITING (parking)}} tại {{CompletableFuture.get}} ← {{ReportService.aggregate(ReportService.java:67)}}, cùng parking trên {{<0x00000000e1a2b3c0>}}.
- {{report-service.log}}: task-1 chờ task-5, task-5 chờ task-1 (vòng chờ), và dòng {{pool report-pool active=8 queue=0}} — pool đầy 8 luồng, không còn luồng rảnh.
- {{http-nio-8080-exec-4}} {{WAITING}} tại {{CompletableFuture.get}} trong {{ReportService.build}} — request chính đứng chờ.
- Cuối dump: {{Found 0 deadlock}} — xác nhận không phải deadlock mức JVM.
- CPU ~8%: các thread bị park, không tiêu CPU; HikariCP còn connection rảnh vì chưa ai mở transaction.

### Cách sửa

**Ngắn hạn:** Đổi {{get()}} thành {{get(timeout)}} để không treo vô hạn, và thêm {{Future.cancel(true)}} khi timeout. Nhưng cách này chỉ biến treo thành lỗi, chưa giải quyết gốc.

**Dài hạn:** Tách pool — sub-task không được chờ nhau trong cùng pool. Hai hướng:
1. Bỏ phụ thuộc vòng: thiết kế lại DAG sub-task sao cho không có task nào chờ task cùng cấp (task tổng hợp chạy sau khi tất cả task chi tiết xong, ở một bước riêng).
2. Dùng pool riêng cho việc chờ: nếu buộc phải fan-out rồi join, dùng {{CompletableFuture.allOf(...).join()}} ở thread điều phối (không phải trong worker), hoặc dùng một executor thứ hai cho sub-task.

~~~java
// Đúng: điều phối ở thread riêng, sub-task KHÔNG chờ nhau
List<CompletableFuture<T>> futures = tasks.stream()
    .map(t -> CompletableFuture.supplyAsync(() -> detail(t), detailPool))
    .toList();
CompletableFuture.allOf(futures.toArray(new CompletableFuture[0]))
    .orTimeout(60, TimeUnit.SECONDS)   // luôn có timeout
    .join();                            // join ở thread điều phối, không phải worker
~~~

### Phòng ngừa

- Alert theo số thread {{WAITING}} trên {{CompletableFuture.get}} và theo {{activeCount == poolSize}} kéo dài.
- Code review: cấm {{get()}} không timeout bên trong task của một pool; bắt buộc dùng {{allOf}} ở tầng điều phối.
- Test tải job báo cáo với downstream chậm để lộ starvation trước production.

> Senior tip: Pool starvation là lỗi "im lặng" nhất trong thread: không exception, không deadlock, CPU thấp, chỉ có latency tăng vô hạn. Nguyên tắc bất di bất dịch: **không block luồng của một pool để chờ task khác trong cùng pool**. Luôn đặt timeout cho mọi {{get()}} và luôn biết task của bạn đang chạy trên pool nào.`,
  rubric: ['Chi ra pool starvation', 'Trich dan WAITING tai get', 'De xuat pool rieng/timeout', 'Phong ngua'],
  tags: ['thread-pool', 'completablefuture', 'starvation']
},
{
  id: 'lab-thread-023',
  category: 'thread',
  title: '150 thread BLOCKED cho cùng monitor trên cache synchronized',
  level: 'senior',
  scenario: `**Bối cảnh:** Service **PayVN Routing** (Spring Boot 3.2, Java 17) tra cứu routing rule theo {{merchantId}}. Cache lưu trong một {{HashMap}} và mọi truy cập đều đi qua method {{public synchronized Rule lookup(String merchantId)}} trên cùng một object {{RoutingCache}}.

**Triệu chứng:** Lúc 11:00 ngày 23/10/2026, p99 của API {{GET /route}} (theo {{merchantId}}) tăng từ 5ms lên 800ms. jstack cho thấy 150 thread {{http-nio-8080-exec-*}} ở trạng thái {{BLOCKED}} chờ cùng một monitor {{<0x000000076ab2d0a0>}}. CPU pod ~30% (không cao), không exception.

**Dữ liệu thu thập:** jstack lúc 11:00:00 và một snapshot metric Prometheus.`,
  artifacts: [
    {
      name: 'jstack-routing-cache.txt',
      lang: 'text',
      content: `2026-10-23 11:00:00
Full thread dump OpenJDK 64-Bit Server VM (17.0.11+9-LTS-166 mixed mode, sharing):

"http-nio-8080-exec-1" #41 [301] daemon prio=5 os_prio=0 cpu=12.10ms elapsed=612.30s tid=0x00007f1a100a1000 nid=0x12d waiting for monitor entry  [0x00007f1a0f0f0000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at vn.pay.routing.RoutingCache.lookup(RoutingCache.java:33)
        - waiting to lock <0x000000076ab2d0a0> (a vn.pay.routing.RoutingCache)
        at vn.pay.routing.RoutingController.route(RoutingController.java:28)

"http-nio-8080-exec-2" #42 [302] daemon prio=5 os_prio=0 cpu=11.80ms elapsed=612.28s tid=0x00007f1a100a2000 nid=0x12e waiting for monitor entry  [0x00007f1a0f1f1000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at vn.pay.routing.RoutingCache.lookup(RoutingCache.java:33)
        - waiting to lock <0x000000076ab2d0a0> (a vn.pay.routing.RoutingCache)
        at vn.pay.routing.RoutingController.route(RoutingController.java:28)

"http-nio-8080-exec-3" #43 [303] daemon prio=5 os_prio=0 cpu=11.55ms elapsed=612.25s tid=0x00007f1a100a3000 nid=0x12f waiting for monitor entry  [0x00007f1a0f2f2000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at vn.pay.routing.RoutingCache.lookup(RoutingCache.java:33)
        - waiting to lock <0x000000076ab2d0a0> (a vn.pay.routing.RoutingCache)

... (http-nio-8080-exec-4 den exec-149 cung BLOCKED waiting to lock <0x000000076ab2d0a0>) ...

"http-nio-8080-exec-150" #190 [450] daemon prio=5 os_prio=0 cpu=10.90ms elapsed=611.10s tid=0x00007f1a100be000 nid=0x1c2 waiting for monitor entry  [0x00007f1a0fef0000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at vn.pay.routing.RoutingCache.lookup(RoutingCache.java:33)
        - waiting to lock <0x000000076ab2d0a0> (a vn.pay.routing.RoutingCache)

"http-nio-8080-exec-151" #191 [451] daemon prio=5 os_prio=0 cpu=8.40ms elapsed=610.90s tid=0x00007f1a100bf000 nid=0x1c3 runnable  [0x00007f1a0fff0000]
   java.lang.Thread.State: RUNNABLE
        at vn.pay.routing.RoutingCache.lookup(RoutingCache.java:30)
        - locked <0x000000076ab2d0a0> (a vn.pay.routing.RoutingCache)
        at vn.pay.routing.RoutingController.route(RoutingController.java:28)

JNI global refs: 44, weak refs: 0

Found 0 deadlock.
`
    },
    {
      name: 'metrics-prometheus.txt',
      lang: 'text',
      content: `# HELP jvm_threads_states_threads The current number of threads having NEW state
# TYPE jvm_threads_states_threads gauge
jvm_threads_states_threads{state="runnable",} 6.0
jvm_threads_states_threads{state="blocked",} 150.0
jvm_threads_states_threads{state="waiting",} 12.0
jvm_threads_states_threads{state="timed-waiting",} 18.0
# HELP http_server_requests_seconds_max request latency max
# TYPE http_server_requests_seconds_max gauge
http_server_requests_seconds_max{method="GET",uri="/route/{merchantId}",} 0.812
http_server_requests_seconds_count{method="GET",uri="/route/{merchantId}",} 48213.0
http_server_requests_seconds_sum{method="GET",uri="/route/{merchantId}",} 41.2
# HELP system_cpu_usage Process CPU usage
# TYPE system_cpu_usage gauge
system_cpu_usage 0.31
`
    }
  ],
  questions: ['Vì sao 150 thread BLOCKED trên cùng một monitor? Dẫn chứng từ artifact.', 'Bạn sửa thế nào để giảm contention mà vẫn đúng dữ liệu?'],
  hints: ['Monitor <0x000000076ab2d0a0> xuất hiện ở 150 thread BLOCKED, chỉ exec-151 HOLD nó (locked).', 'Method lookup synchronized trên toàn object nên mọi request phải xếp hàng một lần.', 'Metric blocked=150, cpu=0.31 cho thấy đây là contention, không phải CPU work.'],
  answer: `**Tóm tắt:** 150 thread {{http-nio-8080-exec-*}} bị {{BLOCKED}} trên cùng một monitor {{<0x000000076ab2d0a0>}} vì method {{RoutingCache.lookup}} khai báo {{synchronized}} trên **toàn bộ object**. Mỗi request dù chỉ đọc cache cũng phải lấy đúng một lock, nên mọi request bị **serial hóa** (xếp hàng một qua). Đây là lock contention, không phải CPU hay memory.

### Nguyên nhân gốc

Một cache đọc chủ yếu (read-mostly) nhưng lại dùng {{synchronized}} ở mức method. {{synchronized}} trên method đồng nghĩa khoá {{this}} — toàn bộ object {{RoutingCache}}. Chỉ một thread được vào {{lookup}} tại một thời điểm; 149 thread còn lại nằm ở hàng đợi monitor. Khi QPS tăng, hàng đợi dài ra, latency tăng tuyến tính theo số thread chờ. CPU vẫn thấp vì thread bị park (không chạy), chỉ có wall-clock latency tăng.

### Dẫn chứng

- {{jstack-routing-cache.txt}}: {{http-nio-8080-exec-1}} … {{exec-150}} đều {{BLOCKED (on object monitor)}} tại {{RoutingCache.lookup(RoutingCache.java:33)}}, {{waiting to lock <0x000000076ab2d0a0>}}.
- Chỉ {{http-nio-8080-exec-151}} là {{RUNNABLE}} và {{locked <0x000000076ab2d0a0>}} — thread đang giữ monitor, các thread khác chờ.
- {{metrics-prometheus.txt}}: {{jvm_threads_states_threads}} (state=blocked) = 150, {{system_cpu_usage}} = 0.31, {{http_server_requests_seconds_max}} = 0.812 — contention thuần, không phải tải CPU.
- Cuối dump {{Found 0 deadlock}} — chỉ là tranh chấp, không có vòng chờ.

### Cách sửa

Thay khoá toàn cục bằng cấu trúc cho phép đọc song song:

~~~java
// Đúng: ConcurrentHashMap, đọc không khoá, chỉ khoá khi tạo mới
private final ConcurrentHashMap<String, Rule> cache = new ConcurrentHashMap<>();

public Rule lookup(String merchantId) {
    return cache.computeIfAbsent(merchantId, this::loadFromDb); // đọc song song
}
~~~

Các lựa chọn theo mức độ:
- {{ConcurrentHashMap}} + {{computeIfAbsent}}: đọc song song, chỉ block theo từng key khi miss. Đơn giản, đúng cho read-mostly.
- **Snapshot volatile**: giữ một {{Map}} bất biến, cập nhật bằng cách thay cả reference ({{volatile Map current}}); đọc không bao giờ block, phù hợp cache thay đổi chậm.
- **Striping**: mảng {{ReentrantLock}} theo {{hash(key) % N}} để giảm contention khi vẫn cần khoá.
- {{ReadWriteLock}}: nhiều reader cùng vào, chỉ writer mới độc quyền — nhưng vẫn có chi phí và dễ đói writer.

### Phòng ngừa

- Alert theo {{jvm_threads_states_threads}} (state=blocked) và {{executor_active_threads}}.
- Code review hot path: cấm {{synchronized}} trên method đọc; ưu tiên cấu trúc không khoá.
- Load test tăng dần QPS để thấy latency bùng nổ khi có khoá toàn cục.

> Senior tip: Contention không tốn CPU nhưng giết latency — biểu đồ CPU đẹp mà p99 tăng gấp 160 lần là dấu hiệu kinh điển. Với cache read-mostly, mặc định dùng {{ConcurrentHashMap}} hoặc snapshot volatile; chỉ khoá khi thực sự có side effect. Đo bằng JFR/async-profiler để thấy {{jdkMonitorEnter}} thay vì đoán.`,
  rubric: ['Chi ra 150 thread BLOCKED', 'Giai thich synchronized toan method', 'De xuat ConcurrentHashMap/striping', 'Phong ngua'],
  tags: ['contention', 'synchronized', 'cache']
},
{
  id: 'lab-thread-024',
  category: 'thread',
  title: 'CompletableFuture chạy trên commonPool bị chặn bởi I/O, parallelStream cũng treo',
  level: 'senior',
  scenario: `**Bối cảnh:** Service **PayVN FX** (Spring Boot 3.4, Java 21) tính tỉ giá và phí cho giao dịch quốc tế. Một endpoint {{/quote}} gọi 3 nguồn tỉ giá độc lập rồi tổng hợp. Dev dùng {{CompletableFuture.supplyAsync(() -> fetchRate(...))}} không truyền executor, và ở một chỗ khác dùng {{rates.parallelStream().map(...)}} để quy đổi tiền tệ.

**Triệu chứng:** Lúc cao điểm, endpoint {{/quote}} treo 10–20 giây, p99 tăng từ 200ms lên 18s. CPU ~15%, không exception. Service khác dùng chung JVM cũng chậm theo (dashboard admin treo). Restart thì hết nhưng peak lại tái diễn. Actuator: {{ForkJoinPool.commonPool}} active=8 (max 8 trên máy 8 core), queued=0.

**Dữ liệu:** Thread dump lúc 10:23:15 và log JSON.`,
  artifacts: [
    {
      name: 'jstack-fx-commonpool.txt',
      lang: 'text',
      content: `2026-10-23 10:23:15
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"ForkJoinPool.commonPool-worker-1" #41 [24101] prio=5 os_prio=0 cpu=912.04ms elapsed=1840.12s tid=0x00007f2c8c1a1000 nid=24101 runnable  [0x00007f2c3d7f6000]
   java.lang.Thread.State: RUNNABLE
         at sun.nio.ch.Net.poll(java.base@21.0.4/Native Method)
         at sun.nio.ch.NioSocketImpl.park(java.base@21.0.4/Native Method)
         at sun.nio.ch.NioSocketImpl.timedRead(java.base@21.0.4/NioSocketImpl.java:280)
         at sun.nio.ch.NioSocketImpl.implRead(java.base@21.0.4/NioSocketImpl.java:304)
         at java.net.Socket$SocketInputStream.read(java.base@21.0.4/Socket.java:1099)
         at org.apache.hc.core5.http.impl.io.SessionInputBufferImpl.fillBuffer(SessionInputBufferImpl.java:149)
         at org.apache.hc.core5.http.impl.io.SessionInputBufferImpl.readLine(SessionInputBufferImpl.java:280)
         at org.apache.hc.core5.http.impl.io.AbstractMessageParser.parse(AbstractMessageParser.java:247)
         at org.apache.hc.core5.http.impl.io.DefaultBHttpClientConnection.receiveResponseHeader(DefaultBHttpClientConnection.java:333)
         at org.apache.hc.core5.http.impl.io.HttpRequestExecutor.execute(HttpRequestExecutor.java:197)
         at org.apache.hc.client5.http.impl.classic.InternalHttpClient.doExecute(InternalHttpClient.java:174)
         at org.apache.hc.client5.http.impl.classic.CloseableHttpClient.execute(CloseableHttpClient.java:87)
         at org.springframework.http.client.HttpComponentsClientHttpRequest.executeInternal(HttpComponentsClientHttpRequest.java:95)
         at org.springframework.web.client.RestTemplate.doExecute(RestTemplate.java:889)
         at vn.pay.fx.RateClient.fetchRate(RateClient.java:44)
         at vn.pay.fx.QuoteService.lambda$quote$2(QuoteService.java:38)
         at java.util.concurrent.CompletableFuture$AsyncSupply.run(CompletableFuture.java:1768)
         at java.util.concurrent.ForkJoinTask$AdaptedRunnableAction.exec(ForkJoinTask.java:1407)
         at java.util.concurrent.ForkJoinPool$WorkQueue.topLevelExec(ForkJoinPool.java:1182)
         at java.util.concurrent.ForkJoinPool.scan(ForkJoinPool.java:1655)
         at java.util.concurrent.ForkJoinPool.runWorker(ForkJoinPool.java:1622)
         at java.util.concurrent.ForkJoinPool$WorkQueue.runTask(ForkJoinPool.java:1139)
         at java.util.concurrent.ForkJoinPool$WorkQueue.execLocalTasks(ForkJoinPool.java:1107)
         at java.util.concurrent.ForkJoinPool.runWorker(ForkJoinPool.java:1622)
         at java.util.concurrent.ForkJoinTask$AdaptedRunnableAction.exec(ForkJoinTask.java:1407)
         at java.util.concurrent.ForkJoinPool$WorkQueue.topLevelExec(ForkJoinPool.java:1182)
         at java.util.concurrent.ForkJoinPool.scan(ForkJoinPool.java:1655)
         at java.util.concurrent.ForkJoinPool.runWorker(ForkJoinPool.java:1622)
         at java.lang.Thread.runWith(java.base@21.0.4/Thread.java:1596)
         at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

"ForkJoinPool.commonPool-worker-2" #42 [24102] prio=5 os_prio=0 cpu=898.21ms elapsed=1839.98s tid=0x00007f2c8c1a2000 nid=24102 runnable  [0x00007f2c3d8f7000]
   java.lang.Thread.State: RUNNABLE
         at sun.nio.ch.Net.poll(java.base@21.0.4/Native Method)
         at sun.nio.ch.NioSocketImpl.park(java.base@21.0.4/Native Method)
         at sun.nio.ch.NioSocketImpl.timedRead(java.base@21.0.4/NioSocketImpl.java:280)
         at java.net.Socket$SocketInputStream.read(java.base@21.0.4/Socket.java:1099)
         at org.apache.hc.core5.http.impl.io.SessionInputBufferImpl.fillBuffer(SessionInputBufferImpl.java:149)
         at org.apache.hc.core5.http.impl.io.SessionInputBufferImpl.readLine(SessionInputBufferImpl.java:280)
         at org.apache.hc.core5.http.impl.io.AbstractMessageParser.parse(AbstractMessageParser.java:247)
         at org.apache.hc.core5.http.impl.io.DefaultBHttpClientConnection.receiveResponseHeader(DefaultBHttpClientConnection.java:333)
         at org.apache.hc.core5.http.impl.io.HttpRequestExecutor.execute(HttpRequestExecutor.java:197)
         at org.apache.hc.client5.http.impl.classic.InternalHttpClient.doExecute(InternalHttpClient.java:174)
         at org.apache.hc.client5.http.impl.classic.CloseableHttpClient.execute(CloseableHttpClient.java:87)
         at org.springframework.http.client.HttpComponentsClientHttpRequest.executeInternal(HttpComponentsClientHttpRequest.java:95)
         at org.springframework.web.client.RestTemplate.doExecute(RestTemplate.java:889)
         at vn.pay.fx.RateClient.fetchRate(RateClient.java:44)
         at vn.pay.fx.QuoteService.lambda$quote$3(QuoteService.java:39)
         at java.util.concurrent.CompletableFuture$AsyncSupply.run(CompletableFuture.java:1768)
         at java.util.concurrent.ForkJoinTask$AdaptedRunnableAction.exec(ForkJoinTask.java:1407)
         at java.util.concurrent.ForkJoinPool$WorkQueue.topLevelExec(ForkJoinPool.java:1182)
         at java.util.concurrent.ForkJoinPool.scan(ForkJoinPool.java:1655)
         at java.util.concurrent.ForkJoinPool.runWorker(ForkJoinPool.java:1622)
         at java.lang.Thread.runWith(java.base@21.0.4/Thread.java:1596)
         at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

"http-nio-8080-exec-12" #33 [24090] prio=5 os_prio=0 cpu=201.44ms elapsed=1841.02s tid=0x00007f2c8c19b000 nid=24090 waiting on condition  [0x00007f2c3d4f5000]
   java.lang.Thread.State: WAITING (parking)
         at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
         - parking to wait for  <0x000000076b1e2210> (a java.util.concurrent.ForkJoinPool)
         at java.util.concurrent.ForkJoinPool.awaitQuiescence(ForkJoinPool.java:2903)
         at java.util.stream.ReferencePipeline.collect(ReferencePipeline.java:686)
         at vn.pay.fx.QuoteService.convertBatch(QuoteService.java:67)
         at vn.pay.fx.QuoteController.quote(QuoteController.java:41)
         at jdk.internal.reflect.DirectMethodHandleAccessor.invoke(java.base@21.0.4/DirectMethodHandleAccessor.java:103)
         at java.lang.reflect.Method.invoke(java.base@21.0.4/Method.java:580)
         at org.springframework.web.method.support.InvocableHandlerMethod.doInvoke(InvocableHandlerMethod.java:205)
         at org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerAdapter.invokeHandlerMethod(RequestMappingHandlerAdapter.java:930)
         at org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerAdapter.handleInternal(RequestMappingHandlerAdapter.java:865)
         at org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerAdapter.handle(RequestMappingHandlerAdapter.java:777)
         at org.springframework.web.servlet.DispatcherServlet.doDispatch(DispatcherServlet.java:1089)
         at org.springframework.web.servlet.DispatcherServlet.doService(DispatcherServlet.java:977)
         at org.springframework.web.servlet.FrameworkServlet.processRequest(FrameworkServlet.java:1014)
         at org.springframework.web.servlet.FrameworkServlet.doPost(FrameworkServlet.java:914)
         at jakarta.servlet.http.HttpServlet.service(HttpServlet.java:590)
         at jakarta.servlet.http.HttpServlet.service(HttpServlet.java:658)
         at org.apache.catalina.core.ApplicationFilterChain.internalDoFilter(ApplicationFilterChain.java:195)
         at org.apache.catalina.core.StandardWrapperValve.invoke(StandardWrapperValve.java:164)
         at org.apache.catalina.core.StandardContextValve.invoke(StandardContextValve.java:90)
         at org.apache.catalina.core.StandardHostValve.invoke(StandardHostValve.java:116)
         at org.apache.catalina.core.StandardEngineValve.invoke(StandardHostValve.java:74)
         at org.apache.catalina.connector.CoyoteAdapter.service(CoyoteAdapter.java:344)
         at org.apache.catalina.core.StandardEngineValve.invoke(StandardEngineValve.java:74)
         at org.apache.catalina.connector.CoyoteAdapter.service(CoyoteAdapter.java:344)
         at org.apache.catalina.core.StandardEngineValve.invoke(StandardEngineValve.java:74)
         at org.apache.catalina.connector.CoyoteAdapter.service(CoyoteAdapter.java:344)
         at org.apache.catalina.connector.CoyoteAdapter.service(CoyoteAdapter.java:344)
         at org.apache.tomcat.util.net.NioEndpoint$SocketProcessor.doRun(NioEndpoint.java:1759)
         at org.apache.tomcat.util.net.NioEndpoint$SocketProcessor.run(NioEndpoint.java:1715)
         at org.apache.tomcat.util.threads.ThreadPoolExecutor.runWorker(ThreadPoolExecutor.java:1144)
         at org.apache.tomcat.util.threads.ThreadPoolExecutor$Worker.run(ThreadPoolExecutor.java:642)
         at org.apache.tomcat.util.threads.TaskThread$WrappingRunnable.run(TaskThread.java:63)
         at java.lang.Thread.runWith(java.base@21.0.4/Thread.java:1596)
         at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

"HikariPool-1 housekeeper" #27 [72] daemon prio=5 os_prio=0 cpu=88.71ms elapsed=51840.20s tid=0x00007f2c8c19b000 nid=72 waiting on condition  [0x00007f2c3d4f5000]
   java.lang.Thread.State: TIMED_WAITING (parking)
         at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
         at java.util.concurrent.locks.LockSupport.parkNanos(java.base@21.0.4/LockSupport.java:269)
         at java.util.concurrent.ScheduledThreadPoolExecutor$DelayedWorkQueue.take(ScheduledThreadPoolExecutor.java:1182)
         at java.util.concurrent.ScheduledThreadPoolExecutor$DelayedWorkQueue.take(ScheduledThreadPoolExecutor.java:899)
         at java.util.concurrent.ThreadPoolExecutor.getTask(ThreadPoolExecutor.java:1070)
         at java.util.concurrent.ThreadPoolExecutor.runWorker(ThreadPoolExecutor.java:1130)
         at java.util.concurrent.ThreadPoolExecutor$Worker.run(ThreadPoolExecutor.java:642)
         at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

"admin-dashboard-3" #55 [24120] prio=5 os_prio=0 cpu=12.10ms elapsed=1840.01s tid=0x00007f2c8c1c0000 nid=24120 waiting on condition  [0x00007f2c3e0f9000]
   java.lang.Thread.State: WAITING (parking)
         at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
         - parking to wait for  <0x000000076b1e2210> (a java.util.concurrent.ForkJoinPool)
         at java.util.concurrent.ForkJoinPool.awaitQuiescence(ForkJoinPool.java:2903)
         at java.util.stream.ReferencePipeline.collect(ReferencePipeline.java:686)
         at vn.pay.admin.ReportService.summarise(ReportService.java:22)
         at vn.pay.admin.AdminController.dashboard(AdminController.java:18)
         at jakarta.servlet.http.HttpServlet.service(HttpServlet.java:658)
         at org.apache.catalina.core.ApplicationFilterChain.internalDoFilter(ApplicationFilterChain.java:195)
         at org.apache.catalina.core.StandardWrapperValve.invoke(StandardWrapperValve.java:164)
         at org.apache.catalina.core.StandardContextValve.invoke(StandardContextValve.java:90)
         at org.apache.catalina.core.StandardHostValve.invoke(StandardHostValve.java:116)
         at org.apache.catalina.core.StandardEngineValve.invoke(StandardEngineValve.java:74)
         at org.apache.catalina.connector.CoyoteAdapter.service(CoyoteAdapter.java:344)
         at org.apache.tomcat.util.net.NioEndpoint$SocketProcessor.doRun(NioEndpoint.java:1759)
         at org.apache.tomcat.util.net.NioEndpoint$SocketProcessor.run(NioEndpoint.java:1715)
         at org.apache.tomcat.util.threads.ThreadPoolExecutor.runWorker(ThreadPoolExecutor.java:1144)
         at org.apache.tomcat.util.threads.ThreadPoolExecutor$Worker.run(ThreadPoolExecutor.java:642)
         at org.apache.tomcat.util.threads.TaskThread$WrappingRunnable.run(TaskThread.java:63)
         at java.lang.Thread.runWith(java.base@21.0.4/Thread.java:1596)
         at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)`
    },
    {
      name: 'fx-pod.log',
      lang: 'text',
      content: `{"@timestamp":"2026-10-23T10:22:58.112+07:00","level":"INFO","logger":"vn.pay.fx.QuoteController","thread":"http-nio-8080-exec-12","message":"quote request id=Q-771 amount=1000 USD->EUR"}
{"@timestamp":"2026-10-23T10:23:05.412+07:00","level":"WARN","logger":"vn.pay.fx.QuoteService","thread":"http-nio-8080-exec-12","message":"convertBatch took 7200ms waiting for commonPool quiescence"}
{"@timestamp":"2026-10-23T10:23:10.003+07:00","level":"INFO","logger":"vn.pay.admin.AdminController","thread":"admin-dashboard-3","message":"dashboard request started"}
{"@timestamp":"2026-10-23T10:23:15.001+07:00","level":"WARN","logger":"vn.pay.fx.QuoteService","thread":"http-nio-8080-exec-12","message":"quote p99=18400ms rateClient p99=9200ms commonPool active=8 queued=0"}`
    }
  ],
  questions: [
    'Vì sao tất cả 8 worker của commonPool đều RUNNABLE trong socket read, và vì sao parallelStream ở thread khác cũng treo dù không gọi mạng?',
    'Tại sao CPU thấp mà latency lại tăng 90 lần? commonPool có queued=0 nghĩa là gì?',
    'Sửa thế nào trong 30 phút và trong sprint tới để không tái diễn, kể cả khi đối tác chậm?'
  ],
  hints: [
    'CompletableFuture.supplyAsync(task) không truyền executor thì dùng ForkJoinPool.commonPool. commonPool có bao nhiêu worker? (số core - 1, tối thiểu 1).',
    'parallelStream() cũng dùng commonPool. Nếu worker đang bị I/O chặn thì stream phải chờ pool quiesce (awaitQuiescence).',
    'Đối tác p99 ~9s, timeout HTTP không đặt. commonPool worker bị giữ ~9s/lần; peak N request đồng thời thì pool cạn ngay.'
  ],
  answer: `**Tóm tắt:** Lỗi không phải CPU hay DB. {{CompletableFuture.supplyAsync}} mặc định chạy trên {{ForkJoinPool.commonPool}}; khi task bên trong làm I/O (HTTP tỉ giá) thì toàn bộ worker của commonPool bị giữ. {{parallelStream}} cũng dùng chung commonPool nên bị treo theo. Sửa gốc là tách I/O ra executor riêng có bound và timeout, không dùng commonPool cho blocking I/O.

### Nguyên nhân gốc

Trong {{QuoteService}}:

~~~java
// QuoteService.java — phiên bản lỗi
public Quote quote(String from, String to, BigDecimal amount) {
    CompletableFuture<Rate> r1 = CompletableFuture.supplyAsync(() -> rateClient.fetchRate(from, "USD")); // commonPool
    CompletableFuture<Rate> r2 = CompletableFuture.supplyAsync(() -> rateClient.fetchRate("EUR", to));   // commonPool
    CompletableFuture<Rate> r3 = CompletableFuture.supplyAsync(() -> rateClient.fetchRate("GBP", to));   // commonPool
    ...
}

public List<Converted> convertBatch(List<Money> list) {
    return list.parallelStream().map(m -> convert(m)).collect(Collectors.toList()); // cũng commonPool
}
~~~

{{ForkJoinPool.commonPool}} có số worker = số core - 1 (tối thiểu 1). Trên máy 8 core là 7–8 worker. Nó được thiết kế cho **CPU-bound** task ngắn, không cho blocking I/O. Khi task làm HTTP blocking (RestTemplate.execute đồng bộ), worker bị giữ nguyên cho đến khi response về. Khi peak có nhiều request đồng thời, 8 worker bị giữ hết; các task mới (cả CompletableFuture lẫn parallelStream) xếp hàng hoặc chờ pool quiesce, nên latency tăng tuyến tính và dashboard admin cũng treo vì dùng chung pool.

### Dẫn chứng

- 2 worker {{ForkJoinPool.commonPool-worker-1/2}} RUNNABLE tại {{sun.nio.ch.Net.poll}} ← {{RestTemplate.doExecute}} ← {{RateClient.fetchRate}} ← {{CompletableFuture.AsyncSupply.run}} ← {{ForkJoinPool.runWorker}}.
- Thread {{http-nio-8080-exec-12}} WAITING (parking) tại {{ForkJoinPool.awaitQuiescence}} ← {{ReferencePipeline.collect}} ← {{QuoteService.convertBatch}} ← parallelStream.
- Thread {{admin-dashboard-3}} cũng WAITING tại cùng {{awaitQuiescence}} ← {{ReportService.summarise}}.
- Log: {{commonPool active=8 queued=0}}, {{rateClient p99=9200ms}}, {{quote p99=18400ms}}.

### Cách sửa

**Ngắn hạn (30 phút):** đặt timeout HTTP (connect/read) và giảm concurrency: giới hạn số request đồng thời gọi rate service (semaphore/bulkhead). Tắt parallelStream trong convertBatch, dùng stream thường hoặc executor riêng.

**Dài hạn (sprint):**

~~~java
// Dedicated bounded executor for blocking I/O
private final ExecutorService ioPool = new ThreadPoolExecutor(
    16, 64, 60, TimeUnit.SECONDS,
    new ArrayBlockingQueue<>(256),
    new ThreadPoolExecutor.CallerRunsPolicy());

CompletableFuture<Rate> r1 = CompletableFuture.supplyAsync(() -> rateClient.fetchRate(from, "USD"), ioPool);
...
// convertBatch
list.stream().map(this::convert).collect(Collectors.toList());
// hoặc nếu cần song song: dùng ioPool với parallel stream custom
~~~

Thêm: timeout per call (RestTemplate setReadTimeout), circuit breaker (Resilience4j) khi đối tác chậm, cache tỉ giá với TTL ngắn, và fallback giá cũ khi timeout.

### Phòng ngừa

- Quy tắc: **không bao giờ** làm blocking I/O trên commonPool; luôn truyền executor cho supplyAsync/thenApplyAsync.
- Alert theo ForkJoinPool.commonPool active threads và latency endpoint.
- Test tải peak với đối tác bị delay (WireMock delay) trong CI.
- Review code: grep {{CompletableFuture.supplyAsync(}} không có tham số executor thứ hai.

> Senior tip: commonPool là "kho chung" của cả JVM: parallelStream, CompletableFuture mặc định, và nhiều lib dùng nó. Một chỗ blocking I/O có thể làm chậm toàn bộ service và các service khác chia pod. Hãy coi commonPool như CPU thread pool, và mọi I/O phải đi qua executor riêng có bound + queue + rejection policy.`,
  rubric: [
    'Chỉ ra 8 worker commonPool RUNNABLE trong socket read (RestTemplate.fetchRate) và parallelStream/admin dashboard treo qua awaitQuiescence.',
    'Giải thích commonPool mặc định cho CompletableFuture/parallelStream, số worker = core-1, không phù hợp blocking I/O; queued=0 không có nghĩa là không nghẽn.',
    'Đề xuất executor riêng có bound + timeout HTTP + circuit breaker/cache, và tắt parallelStream trên commonPool.',
    'Nêu phòng ngừa: quy tắc không I/O trên commonPool, alert, test tải với delay.'
  ],
  tags: ['completablefuture', 'forkjoinpool', 'commonpool', 'parallelstream', 'io-blocking']
},
{
  id: 'lab-thread-025',
  category: 'thread',
  title: 'synchronized bao quanh gọi DB làm 200 thread BLOCKED trên cùng monitor',
  level: 'senior',
  scenario: `**Bối cảnh:** Service **PayVN Ledger** ghi sổ cái cho mỗi giao dịch. Method {{postEntry}} được đánh dấu {{synchronized}} để đảm bảo thứ tự ghi theo account, bên trong gọi repository.save và audit log (cả hai đều đi DB).

**Triệu chứng:** p99 tăng từ 50ms lên 1.2s; 200 thread BLOCKED trên monitor <0x000000076ab2d0a0>; CPU ~25%; DB chỉ ~30% CPU, không có lock wait đáng kể. Restart không giúp vì tải tăng lại.

**Dữ liệu:** Thread dump lúc 11:00:00.`,
  artifacts: [
    {
      name: 'jstack-ledger-sync.txt',
      lang: 'text',
      content: `2026-10-23 11:00:00
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"http-nio-8080-exec-1" #28 [24081] prio=5 os_prio=0 cpu=41.02ms elapsed=611.88s tid=0x00007f2c8c1a1000 nid=24081 waiting for monitor entry  [0x00007f2c3d7f6000]
   java.lang.Thread.State: BLOCKED (on object monitor)
         at vn.pay.ledger.LedgerService.postEntry(LedgerService.java:27)
         - waiting to lock <0x000000076ab2d0a0> (a vn.pay.ledger.LedgerService)
         at vn.pay.ledger.LedgerController.post(LedgerController.java:22)
         at jakarta.servlet.http.HttpServlet.service(HttpServlet.java:658)
         at org.apache.catalina.core.ApplicationFilterChain.internalDoFilter(ApplicationFilterChain.java:195)
         at org.apache.catalina.core.StandardWrapperValve.invoke(StandardWrapperValve.java:164)
         at org.apache.catalina.core.StandardContextValve.invoke(StandardContextValve.java:90)
         at org.apache.catalina.core.StandardHostValve.invoke(StandardHostValve.java:116)
         at org.apache.catalina.core.StandardEngineValve.invoke(StandardEngineValve.java:74)
         at org.apache.catalina.core.StandardEngineValve.invoke(StandardEngineValve.java:74)
         at org.apache.catalina.connector.CoyoteAdapter.service(CoyoteAdapter.java:344)
         at org.apache.tomcat.util.net.NioEndpoint$SocketProcessor.doRun(NioEndpoint.java:1759)
         at org.apache.tomcat.util.net.NioEndpoint$SocketProcessor.run(NioEndpoint.java:1715)
         at org.apache.tomcat.util.threads.ThreadPoolExecutor.runWorker(ThreadPoolExecutor.java:1144)
         at org.apache.tomcat.util.threads.ThreadPoolExecutor$Worker.run(ThreadPoolExecutor.java:642)
         at org.apache.tomcat.util.threads.TaskThread$WrappingRunnable.run(TaskThread.java:63)
         at java.lang.Thread.runWith(java.base@21.0.4/Thread.java:1596)
         at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

"http-nio-8080-exec-2" #29 [24082] prio=5 os_prio=0 cpu=38.11ms elapsed=611.90s tid=0x00007f2c8c1a2000 nid=24082 waiting for monitor entry  [0x00007f2c3d8f7000]
   java.lang.Thread.State: BLOCKED (on object monitor)
         at vn.pay.ledger.LedgerService.postEntry(LedgerService.java:27)
         - waiting to lock <0x000000076ab2d0a0> (a vn.pay.ledger.LedgerService)
         at vn.pay.ledger.LedgerController.post(LedgerController.java:22)
         at jakarta.servlet.http.HttpServlet.service(HttpServlet.java:658)
         at org.apache.catalina.core.ApplicationFilterChain.internalDoFilter(ApplicationFilterChain.java:195)
         at org.apache.catalina.core.StandardWrapperValve.invoke(StandardWrapperValve.java:164)
         at org.apache.catalina.core.StandardContextValve.invoke(StandardContextValve.java:90)
         at org.apache.catalina.core.StandardHostValve.invoke(StandardHostValve.java:116)
         at org.apache.catalina.core.StandardEngineValve.invoke(StandardEngineValve.java:74)
         at org.apache.catalina.connector.CoyoteAdapter.service(CoyoteAdapter.java:344)
         at org.apache.tomcat.util.net.NioEndpoint$SocketProcessor.doRun(NioEndpoint.java:1759)
         at org.apache.tomcat.util.net.NioEndpoint$SocketProcessor.run(NioEndpoint.java:1715)
         at org.apache.tomcat.util.threads.ThreadPoolExecutor.runWorker(ThreadPoolExecutor.java:1144)
         at org.apache.tomcat.util.threads.ThreadPoolExecutor$Worker.run(ThreadPoolExecutor.java:642)
         at org.apache.tomcat.util.threads.TaskThread$WrappingRunnable.run(TaskThread.java:63)
         at java.lang.Thread.runWith(java.base@21.0.4/Thread.java:1596)
         at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

"http-nio-8080-exec-3" #30 [24083] prio=5 os_prio=0 cpu=1205.33ms elapsed=611.85s tid=0x00007f2c8c1a3000 nid=24083 runnable  [0x00007f2c3d9f8000]
   java.lang.Thread.State: RUNNABLE
         at sun.nio.ch.Net.poll(java.base@21.0.4/Native Method)
         at sun.nio.ch.NioSocketImpl.park(java.base@21.0.4/Native Method)
         at sun.nio.ch.NioSocketImpl.timedRead(java.base@21.0.4/NioSocketImpl.java:280)
         at java.net.Socket$SocketInputStream.read(java.base@21.0.4/Socket.java:1099)
         at org.postgresql.core.PGStream.receiveChar(PGStream.java:465)
         at org.postgresql.core.v3.QueryExecutorImpl.processResults(QueryExecutorImpl.java:2132)
         at org.postgresql.core.v3.QueryExecutorImpl.execute(QueryExecutorImpl.java:361)
         at org.postgresql.jdbc.PgStatement.executeInternal(PgStatement.java:496)
         at org.postgresql.jdbc.PgPreparedStatement.execute(PgPreparedStatement.java:248)
         at com.zaxxer.hikari.pool.ProxyPreparedStatement.execute(ProxyPreparedStatement.java:44)
         at org.hibernate.engine.jdbc.internal.ResultSetReturnImpl.execute(ResultSetReturnImpl.java:104)
         at org.hibernate.engine.jdbc.internal.ResultSetReturnImpl.executeQuery(ResultSetReturnImpl.java:118)
         at org.hibernate.loader.Loader.doQuery(Loader.java:956)
         at org.hibernate.loader.Loader.doQueryAndInitializeNonLazyCollections(Loader.java:357)
         at org.hibernate.loader.Loader.loadEntity(Loader.java:2320)
         at org.hibernate.persister.entity.AbstractEntityPersister.load(AbstractEntityPersister.java:4659)
         at org.hibernate.event.internal.DefaultLoadEventListener.onLoad(DefaultLoadEventListener.java:265)
         at org.hibernate.event.internal.DefaultLoadEventListener.onLoad(DefaultLoadEventListener.java:103)
         at org.hibernate.internal.SessionImpl.fireLoad(SessionImpl.java:1268)
         at org.hibernate.internal.SessionImpl.immediateLoad(SessionImpl.java:1094)
         at org.hibernate.internal.SessionImpl.get(SessionImpl.java:1036)
         at org.hibernate.internal.SessionImpl.get(SessionImpl.java:1029)
         at org.springframework.orm.jpa.SharedEntityManagerCreator$SharedEntityManagerInvocationHandler.invoke(SharedEntityManagerCreator.java:319)
         at jdk.proxy2.$Proxy128.find(Unknown Source)
         at vn.pay.ledger.LedgerService.postEntry(LedgerService.java:30)
         - locked <0x000000076ab2d0a0> (a vn.pay.ledger.LedgerService)
         at vn.pay.ledger.LedgerController.post(LedgerController.java:22)
         at jakarta.servlet.http.HttpServlet.service(HttpServlet.java:658)
         at org.apache.catalina.core.ApplicationFilterChain.internalDoFilter(ApplicationFilterChain.java:195)
         at org.apache.catalina.core.StandardWrapperValve.invoke(StandardWrapperValve.java:164)
         at org.apache.catalina.core.StandardContextValve.invoke(StandardContextValve.java:90)
         at org.apache.catalina.core.StandardHostValve.invoke(StandardHostValve.java:116)
         at org.apache.catalina.core.StandardEngineValve.invoke(StandardEngineValve.java:74)
         at org.apache.catalina.core.StandardEngineValve.invoke(StandardEngineValve.java:74)
         at org.apache.catalina.connector.CoyoteAdapter.service(CoyoteAdapter.java:344)
         at org.apache.tomcat.util.net.NioEndpoint$SocketProcessor.doRun(NioEndpoint.java:1759)
         at org.apache.tomcat.util.net.NioEndpoint$SocketProcessor.run(NioEndpoint.java:1715)
         at org.apache.tomcat.util.threads.ThreadPoolExecutor.runWorker(ThreadPoolExecutor.java:1144)
         at org.apache.tomcat.util.threads.ThreadPoolExecutor$Worker.run(ThreadPoolExecutor.java:642)
         at org.apache.tomcat.util.threads.TaskThread$WrappingRunnable.run(TaskThread.java:63)
         at java.lang.Thread.runWith(java.base@21.0.4/Thread.java:1596)
         at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

"197 threads tuong tu" note: all BLOCKED waiting to lock <0x000000076ab2d0a0> (a vn.pay.ledger.LedgerService)`
    },
    {
      name: 'ledger-pod.log',
      lang: 'text',
      content: `{"@timestamp":"2026-10-23T10:59:50.112+07:00","level":"INFO","logger":"vn.pay.ledger.LedgerController","thread":"http-nio-8080-exec-3","message":"post account=ACC-771 amount=1200000"}
{"@timestamp":"2026-10-23T10:59:55.003+07:00","level":"WARN","logger":"vn.pay.ledger.LedgerService","thread":"http-nio-8080-exec-3","message":"postEntry held lock 1180ms db roundtrip included"}
{"@timestamp":"2026-10-23T11:00:00.001+07:00","level":"WARN","logger":"vn.pay.ops.ThreadStats","thread":"scheduling-1","message":"BLOCKED threads=197 on monitor <0x000000076ab2d0a0> p99=1240ms db cpu=30%"}`
    }
  ],
  questions: [
    'Vì sao 197 thread đều BLOCKED trên cùng monitor <0x000000076ab2d0a0> trong khi DB chỉ 30% CPU?',
    'Tại sao synchronized trên method không bảo vệ được đồng thời theo account, mà lại serial hoá toàn bộ service?',
    'Thiết kế lại để chỉ khoá theo account (hoặc bỏ khoá JVM) và đo lường contention.'
  ],
  hints: [
    'Monitor <0x000000076ab2d0a0> là object LedgerService (this), không phải từng account.',
    'Thread đang RUNNABLE (exec-3) giữ lock và làm DB query bên trong critical section; thời gian giữ lock = thời gian DB roundtrip.',
    'Little: throughput = 1 / thời gian giữ lock. Nếu giữ lock 1.2s thì tối đa ~0.8 req/s cho toàn service.'
  ],
  answer: `**Tóm tắt:** Lỗi là {{synchronized}} trên toàn method {{postEntry}} (lock trên object service {{this}}) bao trùm cả gọi DB. Một thread đang giữ lock và chờ DB roundtrip; 197 thread khác BLOCKED trên cùng monitor. Throughput bị giới hạn bởi thời gian DB, không phải CPU. Sửa gốc là thu hẹp critical section: chỉ bảo vệ thứ tự ghi theo account, không giữ lock qua I/O/DB, hoặc dùng lock theo key / DB transaction.

### Nguyên nhân gốc

~~~java
// LedgerService.java — phiên bản lỗi
public synchronized void postEntry(long accountId, Entry e) {   // lock trên this (toàn service)
    Account a = repo.find(accountId);                          // DB query trong critical section
    a.apply(e);
    repo.save(a);                                              // DB write
    audit.log(e);                                              // DB insert audit
}                                                              // trả lock
~~~

{{synchronized}} trên method instance lock trên {{this}} (object LedgerService), nên **mọi** request postEntry serial hoá toàn cục, bất kể account nào. Vì bên trong critical section có 2–3 roundtrip DB (~1.2s tổng), throughput tối đa ~0.8 req/s cho cả service. DB chỉ 30% CPU vì app chỉ gửi 1 query tại một thời điểm.

### Dẫn chứng

- 197 thread {{BLOCKED (on object monitor)}} tại {{LedgerService.postEntry}} line 27, {{waiting to lock <0x000000076ab2d0a0> (a vn.pay.ledger.LedgerService)}}.
- 1 thread RUNNABLE giữ lock: {{postEntry line 30 - locked <0x000000076ab2d0a0>}} với stack DB query (PostgreSQL receiveChar).
- Log: {{postEntry held lock 1180ms db roundtrip included}}, {{BLOCKED threads=197 ... p99=1240ms db cpu=30%}}.

### Cách sửa

**Thu hẹp critical section (chỉ bảo vệ thứ tự theo account):**

~~~java
private final ConcurrentHashMap<Long, Object> locks = new ConcurrentHashMap<>();

public void postEntry(long accountId, Entry e) {
    Object lock = locks.computeIfAbsent(accountId, k -> new Object());
    synchronized (lock) {                 // chỉ serialise theo account
        Account a = repo.find(accountId); // vẫn DB trong lock — chưa tối ưu
        a.apply(e);
        repo.save(a);
    }
    audit.log(e);                        // audit ngoài lock
}
~~~

**Tốt hơn (không giữ JVM lock qua DB):** dùng DB transaction + optimistic/pessimistic lock theo row:

~~~java
@Transactional
public void postEntry(long accountId, Entry e) {
    Account a = repo.findByIdForUpdate(accountId); // SELECT ... FOR UPDATE theo row
    a.apply(e);
    repo.save(a);
    // audit qua outbox/event sau commit
}
~~~

Hoặc lock theo key với Redisson (striped lock) nếu cần đa pod, kèm timeout. Audit log nên ghi async (outbox) để không kéo dài transaction.

### Phòng ngừa

- Review: {{synchronized}} trên method public của service xử lý request là smell; lock scope phải nhỏ hơn hoặc bằng một aggregate.
- Đo contention: JFR Lock event, Micrometer {{jvm_threads_states_threads}} với tag state=blocked, alert BLOCKED > 0 kéo dài.
- Test tải theo nhiều account khác nhau (không chỉ một account) để lộ serial hoá toàn cục.
- Tách I/O/DB ra khỏi critical section; nếu cần ordering thì lock theo key, không theo service.

> Senior tip: synchronized không "miễn phí" — nó serial hoá theo object lock. Lock trên service = global lock. Nếu chỉ cần bảo vệ một aggregate (account), hãy lock theo aggregate; nếu cần đa instance, hãy đẩy lock xuống DB (row lock) thay vì JVM. Và đừng bao giờ giữ lock qua I/O/DB: thời gian giữ lock = thời gian chậm nhất trong critical section.`,
  rubric: [
    'Chỉ ra 197 thread BLOCKED trên monitor <0x000000076ab2d0a0> (object LedgerService) và 1 thread RUNNABLE giữ lock với DB query trong critical section.',
    'Giải thích synchronized trên method lock trên this => serialise toàn service; throughput bị giới hạn bởi DB roundtrip, DB CPU thấp.',
    'Đề xuất thu hẹp critical section (lock theo account) hoặc DB row lock/optimistic locking + audit async.',
    'Nêu phòng ngừa: review synchronized scope, JFR/Micrometer contention, test tải nhiều account.'
  ],
  tags: ['synchronized', 'contention', 'lock-granularity', 'database', 'throughput']
},
{
  id: 'lab-thread-026',
  category: 'thread',
  title: 'Job @Scheduled fixedRate chạy trễ dần và dồn việc: TaskScheduler 1 thread bị chiếm',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN Recon** (Spring Boot 3.4, Java 21, pod 4 vCPU) có nhiều tác vụ @Scheduled: health check mỗi 30 giây, flush metrics mỗi 60 giây, cleanup session mỗi 5 phút, đối soát hàng ngày. Tất cả dùng TaskScheduler mặc định của Spring Boot (pool size = 1, thread duy nhất tên {{scheduling-1}}). Tác vụ flush metrics gọi API đối tác thu thập số liệu, đôi khi chậm bất thường (từ 2 giây lên 90 giây).\n\n**Triệu chứng:** Từ lúc flush metrics bắt đầu chạy lâu (10:05), các tác vụ khác (health check, cleanup) đều bị trễ hẳn: health check 30 giây/lần thực tế chạy cách 5–10 phút, cleanup 5 phút/lần chạy cách 30–60 phút. CPU pod chỉ ~8%, không exception, thread dump chỉ thấy {{scheduling-1}} RUNNABLE ở lời gọi HTTP. Restart pod thì hết nhưng đợt sau flush metrics lại chậm thì tái diễn.\n\n**Dữ liệu thu thập:** {{jcmd 1 Thread.print}} lúc 10:12:00, log ứng dụng, và cấu hình {{spring.task.scheduling.pool.size}}.`,
  artifacts: [
    {
      name: 'jstack-scheduler-delay.txt',
      lang: 'text',
      content: `2026-10-25 10:12:00
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"scheduling-1" #21 [4211] prio=5 os_prio=0 cpu=45120.33ms elapsed=2000.10s tid=0x00007f58ac21a000 nid=4211 runnable  [0x00007f5865cfd000]
   java.lang.Thread.State: RUNNABLE
        at sun.nio.ch.Net.poll(java.base@21.0.4/Native Method)
        at sun.nio.ch.NioSocketImpl.park(java.base@21.0.4/NioSocketImpl.java:191)
        at sun.nio.ch.NioSocketImpl.timedRead(java.base@21.0.4/NioSocketImpl.java:280)
        at sun.nio.ch.NioSocketImpl.implRead(java.base@21.0.4/NioSocketImpl.java:304)
        at java.net.Socket$SocketInputStream.read(java.base@21.0.4/Socket.java:1099)
        at sun.security.ssl.SSLSocketInputRecord.read(java.base@21.0.4/SSLSocketInputRecord.java:489)
        at sun.security.ssl.SSLSocketImpl.readApplicationRecord(java.base@21.0.4/SSLSocketImpl.java:1461)
        at sun.security.ssl.SSLSocketImpl$AppInputStream.read(java.base@21.0.4/SSLSocketImpl.java:1066)
        at org.apache.hc.core5.http.impl.io.SessionInputBufferImpl.fillBuffer(SessionInputBufferImpl.java:149)
        at org.apache.hc.core5.http.impl.io.SessionInputBufferImpl.readLine(SessionInputBufferImpl.java:280)
        at org.apache.hc.core5.http.impl.io.AbstractMessageParser.parse(AbstractMessageParser.java:247)
        at org.apache.hc.core5.http.impl.io.DefaultBHttpClientConnection.receiveResponseHeader(DefaultBHttpClientConnection.java:333)
        at org.apache.hc.client5.http.impl.classic.InternalHttpClient.doExecute(InternalHttpClient.java:174)
        at org.apache.hc.client5.http.impl.classic.CloseableHttpClient.execute(CloseableHttpClient.java:87)
        at vn.pay.recon.MetricsFlushTask.flush(MetricsFlushTask.java:44)
        at vn.pay.recon.SchedulerConfig$$SpringCGLIB$$0.flush(<generated>)
        at java.util.concurrent.Executors$RunnableAdapter.call(Executors.java:572)
        at java.util.concurrent.FutureTask.runAndReset(FutureTask.java:358)
        at java.util.concurrent.ScheduledThreadPoolExecutor$ScheduledFutureTask.run(ScheduledThreadPoolExecutor.java:305)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(ThreadPoolExecutor.java:1144)
        at java.util.concurrent.ThreadPoolExecutor$Worker.run(ThreadPoolExecutor.java:642)
        at java.lang.Thread.runWith(java.base@21.0.4/Thread.java:1596)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

"main" #1 [4097] prio=5 os_prio=0 cpu=1880.11ms elapsed=212.40s tid=0x00007f58ac028000 nid=4097 waiting on condition  [0x00007f58b33fe000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x0000000714a0f010> (a java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject)
        at java.util.concurrent.locks.LockSupport.park(java.base@21.0.4/LockSupport.java:221)
        at java.util.concurrent.AbstractQueuedSynchronizer.awaitNanos(AbstractQueuedSynchronizer.java:2153)
        at java.util.concurrent.ThreadPoolExecutor.awaitTermination(ThreadPoolExecutor.java:1462)
        at vn.pay.recon.ReconApp.stop(ReconApp.java:30)

# Ghi chú on-call:
#   Chỉ có 1 thread scheduling-1 (Spring mặc định pool.size=1)
#   scheduling-1 RUNNABLE ở MetricsFlushTask.flush (đọc socket HTTP) — đã chạy 120 giây và còn dở
#   Không thread nào khác chạy HealthCheckTask/SessionCleanupTask (chưa được lời gọi)`
    },
    {
      name: 'scheduler-delay-metrics.txt',
      lang: 'text',
      content: `# spring.task.scheduling.pool.size=1 (mặc định Spring Boot)
# Tác vụ: healthCheck (fixedRate 30000), metricsFlush (fixedRate 60000), sessionCleanup (fixedRate 300000)

2026-10-25 10:05:00 INFO  MetricsFlushTask.flush -> start (gọi API báo cáo, dự kiến 2 giây)
2026-10-25 10:05:30 ... (HealthCheckTask lần kế KHÔNG chạy)
2026-10-25 10:06:00 ... (MetricsFlushTask lần kế KHÔNG chạy - fixedRate nhưng slot trễ)
2026-10-25 10:07:00 ... (HealthCheckTask lần kế KHÔNG chạy)
2026-10-25 10:10:00 ... MetricsFlushTask vẫn đang chạy (API đối tác chậm 90 giây)
2026-10-25 10:11:30 INFO  MetricsFlushTask.flush -> done (450 giây do timeout/retry)
2026-10-25 10:11:32 INFO  HealthCheckTask.run -> start (chạy lại sau khi slot rỗng)
2026-10-25 10:15:00 INFO  SessionCleanupTask.cleanup -> start (trễ 10 phút)

# scheduler.lastRun.healthCheck = 10:05:00, thực tế lần sau = 10:11:32 (trễ 6 phút)
# scheduler.lastRun.metricsFlush = 10:05:00, thực tế lần sau = 10:11:30 (trễ 6 phút)
# CPU 8%, không exception, heap ổn định`
    },
    {
      name: 'SchedulerConfig.java',
      lang: 'java',
      content: `@Configuration
public class SchedulerConfig {
    @Bean
    public TaskScheduler taskScheduler() {
        ThreadPoolTaskScheduler scheduler = new ThreadPoolTaskScheduler();
        scheduler.setPoolSize(1);  // mặc định Spring Boot
        scheduler.setThreadNamePrefix("scheduling-");
        return scheduler;
    }
}

@Component
public class MetricsFlushTask {
    @Scheduled(fixedRate = 60000)
    public void flush() {
        metricsClient.pushAll();  // gọi HTTP, có thể chạy 90 giây
    }
}

@Component
public class HealthCheckTask {
    @Scheduled(fixedRate = 30000)
    public void run() {
        healthClient.ping();
    }
}

@Component
public class SessionCleanupTask {
    @Scheduled(fixedRate = 300000)
    public void cleanup() {
        sessionRepo.deleteExpired();
    }
}`
    }
  ],
  questions: [
    'Tại sao một tác vụ chạy dài (flush metrics 90 giây) làm trễ hẳn tất cả tác vụ @Scheduled khác? Giải thích cơ chế ScheduledThreadPoolExecutor với pool size = 1.',
    'Phân biệt fixedRate và fixedDelay trong trường hợp này: khi tác vụ trước chạy quá lâu, fixedRate có "bù" các lần chạy bị bỏ lỡ không?',
    'Đề xuất cách sửa: tăng pool size, tách tác vụ dài ra executor riêng, dùng fixedDelay, đặt timeout HTTP, và cân nhắc ShedLock khi chạy đa instance.'
  ],
  hints: [
    'Spring Boot mặc định scheduler pool size = 1 (thread scheduling-1). Tất cả @Scheduled chia sẻ thread này.',
    'ScheduledThreadPoolExecutor chỉ khởi chạy tác vụ kế tiếp khi thread rảnh lấy từ DelayedWorkQueue; tác vụ đang chạy chiếm thread => các tác vụ sau xếp hàng, trễ hẳn (không bị bỏ).',
    'Nhìn log: metrics flush bắt đầu 10:05:00, health check lần kế (10:05:30) không xuất hiện => chưa được chạy. fixedRate tính toán theo mốc thời gian gốc, nhưng các mốc đã qua sẽ chạy lại sớm nhất có thể khi thread rảnh (catch up), không bỏ lỡ.',
    'Khi chạy đa instance (Kubernetes), mọi pod cùng chạy @Scheduled cùng lúc => trùng lặp tác vụ. Cần ShedLock hoặc leader election.'
  ],
  answer: `**Tóm tắt:** Mọi @Scheduled chạy trên duy nhất 1 thread {{scheduling-1}} (Spring mặc định {{spring.task.scheduling.pool.size=1}}). Một tác vụ chạy dài (flush metrics gọi API chậm 90 giây) chiếm hết thread, các tác vụ định kỳ khác (health check 30 giây, cleanup 5 phút) bị trễ hẳn trong {{DelayedWorkQueue}} cho tới khi slot trống. fixedRate tính toán theo mốc thời gian gốc, nhưng các mốc đã qua sẽ chạy lại sớm nhất có thể khi thread rảnh (catch up), không bỏ lỡ. Vì vậy sau khi flush xong, health check sẽ chạy nhiều lần liên tiếp để bù các mốc bỏ lỡ, chứ không chỉ chạy 1 lần.
 
### Nguyên nhân gốc

Spring Boot tạo {{TaskScheduler}} bằng {{ThreadPoolTaskScheduler}} với pool size mặc định = 1. Đối với @Scheduled, Spring dùng {{ScheduledThreadPoolExecutor}}: có 1 worker thread {{scheduling-1}} và một {{DelayedWorkQueue}} lưu các tác vụ sắp đến thời gian chạy.

Khi đến lúc chạy một tác vụ, worker lấy nó từ hàng đợi và chạy đến khi xong. Trong thời gian đó, các tác vụ khác đã đến thời gian chạy cũng xuống hàng đợi nhưng **không có thread rảnh để lấy**, nên bị trễ hẳn. Khi tác vụ dài xong, worker quay lại lấy tác vụ kế tiếp từ hàng đợi.

Vòng lặp chính:
~~~text
ScheduledThreadPoolExecutor worker:
  1. Lấy task từ DelayedWorkQueue (chờ đến thời gian chạy)
  2. Chạy task.run() — BỊ CHẶN Ở ĐÂY NẾU TASK DÀI
  3. Lặp lại bước 1
~~~

Tác vụ {{metricsFlush}} gọi API chậm chạy 90 giây, chiếm {{scheduling-1}}. Health check (fixedRate 30s) các mốc 10:05:30, 10:06:00... xuống queue nhưng không có thread lấy => bị trễ. Cleanup (fixedRate 5 phút) cũng tương tự. Khi flush xong 10:11:30, worker mới lấy health check chạy 10:11:32 (trễ 6 phút). fixedRate tính theo mốc thời gian gốc, nhưng các mốc quá hạn chạy lại sớm nhất có thể (catch up). Sau khi flush xong 10:11:30, worker sẽ chạy health check nhiều lần liên tiếp (10:05:30, 10:06:00, …, 10:11:30) để bù các mốc bỏ lỡ, mới rồi mới quay lại chu kỳ 30s bình thường.

### Dẫn chứng từ artifact

- Chỉ có 1 thread {{scheduling-1}} trong dump (mặc định Spring {{pool.size=1}}).
- {{scheduling-1}} RUNNABLE ở {{MetricsFlushTask.flush(MetricsFlushTask.java:44)}} -> đọc socket HTTP (Net.poll/read), đã chạy 120 giây và còn dở.
- Không thread nào đang chạy {{HealthCheckTask}}/{{SessionCleanupTask}} (chưa được lời gọi).
- Log: {{metricsFlush}} bắt đầu 10:05:00, {{healthCheck}} lần kế (10:05:30) không xuất hiện; chúng thực tế chạy lại 10:11:32 sau khi {{metricsFlush}} xong.
- CPU thấp, không exception — lỗi ở cấu hình pool, không tài nguyên.

### Cách sửa

**Cách 1: Tăng pool size scheduling** (nhanh, nhưng chưa tách biệt rủi ro)
~~~properties
spring.task.scheduling.pool.size=8
~~~
Mỗi @Scheduled có thể chạy song song trên thread riêng. Phù hợp khi số tác vụ ít và mức độ chồng chất thấp.

**Cách 2: Tách tác vụ dài ra @Async với executor riêng (khuyến nghị)**
~~~java
@Async("metricsExecutor")
@Scheduled(fixedRate = 60000)
public void flush() { ... }

@Bean(name = "metricsExecutor")
public ThreadPoolTaskExecutor metricsExecutor() {
    ThreadPoolTaskExecutor ex = new ThreadPoolTaskExecutor();
    ex.setCorePoolSize(4);
    ex.setMaxPoolSize(8);
    ex.setQueueCapacity(100);
    return ex;
}
~~~
Scheduler chỉ điều khiển thời gian, nhảy việc chạy thật ra executor riêng. Thread {{scheduling-1}} không bao giờ bị chiếm.

**Cách 3: Dùng fixedDelay thay fixedRate cho tác vụ I/O** — đảm bảo khoảng cách giữa 2 lần chạy thực tế, tránh dồn ép khi upstream chậm. Luôn đặt timeout cho gọi HTTP trong tác vụ ({{metricsClient.pushAll}} có connect/read timeout) để tác vụ không chạy vĩnh viễn.

**Cách 4: Không gọi code chặn (HTTP, DB) trực tiếp trên thread @Scheduled; đưa vào executor có giới hạn concurrency (Semaphore/bulkhead) để tránh bão saturation dịch vụ xa.**

**Cách 5 (đa instance): Dùng ShedLock** — khi chạy trên Kubernetes nhiều pod, mọi pod cùng chạy @Scheduled cùng lúc => trùng lặp tác vụ. {{ShedLock}} dùng DB/Redis làm distributed lock để chỉ 1 instance chạy tác vụ tại một thời điểm.
~~~java
@Scheduled(fixedRate = 60000)
@SchedulerLock(name = "metricsFlush", lockAtLeastFor = "30s", lockAtMostFor = "5m")
public void flush() { ... }
~~~

### Phòng ngừa

- Code review rule: không được chặn thread @Scheduled (mọi @Scheduled phải nhanh hoặc chuyển sang executor riêng).
- Giám sát {{scheduler.lastRun}} của mỗi tác vụ; alert nếu tác vụ không chạy quá 2 chu kỳ.
- Đặt timeout tất cả gọi HTTP/DB trong tác vụ định kỳ.
- Tham khảo lab thread-010/012: chung tập chung có thể gây đợi khi một tác vụ chiếm nguyên tài nguyên.

> Senior tip: @Scheduled không là "chạy nền" tự động an toàn — chúng chia sẻ một pool có kích thước. Nếu một tác vụ chạy dài, toàn bộ hệ thống định kỳ bị đợi. Nguyên tắc: thread @Scheduled chỉ được phép làm việc CPU ít, nhàn nhát, không chặn; mức nào cần I/O thì chuyển sang executor riêng có giới hạn và theo dõi metric lần chạy cuối cùng. Với đa instance, luôn dùng ShedLock hoặc leader election — đừng để 10 pod cùng flush metrics cùng lúc.`,
  rubric: [
    'Giải thích đúng: Spring @Scheduled dùng ThreadPoolTaskScheduler mặc định pool.size=1 (1 thread scheduling-1); một tác vụ dài chiếm thread, các tác vụ khác bị trễ hẳn trong DelayedWorkQueue không có thread lấy.',
    'Trích dẫn artifact: chỉ có scheduling-1 RUNNABLE ở MetricsFlushTask.flush đọc socket; log healthCheck lần kế không chạy; thực tế chạy lại 10:11:32.',
    'Phân biệt fixedRate vs fixedDelay: fixedRate tính theo mốc gốc nhưng các mốc quá hạn chạy lại sớm nhất có thể (catch up); fixedDelay tính từ lúc kết thúc lần trước, không chồng chéo.',
    'Đề xuất sửa: tăng spring.task.scheduling.pool.size, hoặc tách tác vụ dài sang @Async/executor riêng, đặt timeout gọi I/O, fixedDelay, ShedLock cho đa instance.'
  ],
  tags: ['scheduled', 'scheduledthreadpoolexecutor', 'thread-pool', 'spring-boot', 'task-scheduler', 'starvation', 'shedlock', 'jstack']
},
{
  id: 'lab-thread-027',
  category: 'thread',
  title: 'Log ghi đồng bộ chặn toàn bộ request: 187 thread BLOCKED tại Logback OutputStreamAppender',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN Notify** (Spring Boot 3.4, Java 21, Logback 1.5, Tomcat 200 thread) gửi OTP và thông báo giao dịch qua SMS/email. Log ghi ra file {{/var/log/app/notify.log}} qua {{RollingFileAppender}} được bọc bởi {{AsyncAppender}} (mặc định Logback, không khai báo neverBlock). Mỗi lần gửi SMS thất bại, code ghi log {{warn}} kèm **toàn bộ stack trace** (khoảng 9 KB, 62 dòng); retry 3 lần rồi ghi {{error}}.\n\n**Triệu chứng:** Lúc **11:32 ngày 25/10/2026**, nhà cung cấp SMS bắt đầu trả HTTP 503. Từ 11:33, **cả service** (kể cả email và health check) chậm: p99 từ 80ms lên **28s**, ingress trả 504, readiness probe fail. CPU pod chỉ **9%**, heap bình thường, DB bình thường. Khi nhà cung cấp SMS hồi phục lúc 11:51, service tự khỏi sau ~1 phút.\n\n**Dữ liệu thu thập:** {{jcmd 1 Thread.print}} lúc 11:41:20 (đã đếm sẵn), cấu hình {{logback-spring.xml}}, thông tin mount và số liệu log rate.`,
  artifacts: [
    {
      name: 'thread-print-notify-11-41.txt',
      lang: 'text',
      content: `2026-10-25 11:41:20
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"http-nio-8080-exec-41" #179 [5021] daemon prio=5 os_prio=0 cpu=2211.30ms elapsed=95101.92s tid=0x00007fb0a91e4000 nid=5021 waiting on condition  [0x00007fb03affd000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x00000007c08a3b10> (a java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject)
        at java.util.concurrent.locks.LockSupport.park(java.base@21.0.4/LockSupport.java:371)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionNode.block(java.base@21.0.4/AbstractQueuedSynchronizer.java:519)
        at java.util.concurrent.ForkJoinPool.unmanagedBlock(java.base@21.0.4/ForkJoinPool.java:3780)
        at java.util.concurrent.ForkJoinPool.managedBlock(java.base@21.0.4/ForkJoinPool.java:3725)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject.await(java.base@21.0.4/AbstractQueuedSynchronizer.java:1712)
        at java.util.concurrent.ArrayBlockingQueue.put(java.base@21.0.4/ArrayBlockingQueue.java:370)
        at ch.qos.logback.core.AsyncAppenderBase.putUninterruptibly(AsyncAppenderBase.java:189)
        at ch.qos.logback.core.AsyncAppenderBase.put(AsyncAppenderBase.java:180)
        at ch.qos.logback.core.AsyncAppenderBase.append(AsyncAppenderBase.java:162)
        at ch.qos.logback.core.UnsynchronizedAppenderBase.doAppend(UnsynchronizedAppenderBase.java:84)
        at ch.qos.logback.core.spi.AppenderAttachableImpl.appendLoopOnAppenders(AppenderAttachableImpl.java:51)
        at ch.qos.logback.classic.Logger.appendLoopOnAppenders(Logger.java:272)
        at ch.qos.logback.classic.Logger.callAppenders(Logger.java:259)
        at ch.qos.logback.classic.Logger.buildLoggingEventAndAppend(Logger.java:426)
        at ch.qos.logback.classic.Logger.filterAndLog_1(Logger.java:400)
        at ch.qos.logback.classic.Logger.warn(Logger.java:688)
        at vn.pay.notify.sms.SmsSender.send(SmsSender.java:77)
        at vn.pay.notify.NotifyController.otp(NotifyController.java:52)

"http-nio-8080-exec-97" #235 [5133] daemon prio=5 os_prio=0 cpu=1987.04ms elapsed=95101.80s tid=0x00007fb0a9372000 nid=5133 waiting on condition  [0x00007fb0372fc000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x00000007c08a3b10> (a java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject)
        at java.util.concurrent.locks.LockSupport.park(java.base@21.0.4/LockSupport.java:371)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionNode.block(java.base@21.0.4/AbstractQueuedSynchronizer.java:519)
        at java.util.concurrent.ForkJoinPool.unmanagedBlock(java.base@21.0.4/ForkJoinPool.java:3780)
        at java.util.concurrent.ForkJoinPool.managedBlock(java.base@21.0.4/ForkJoinPool.java:3725)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject.await(java.base@21.0.4/AbstractQueuedSynchronizer.java:1712)
        at java.util.concurrent.ArrayBlockingQueue.put(java.base@21.0.4/ArrayBlockingQueue.java:370)
        at ch.qos.logback.core.AsyncAppenderBase.putUninterruptibly(AsyncAppenderBase.java:189)
        at ch.qos.logback.core.AsyncAppenderBase.put(AsyncAppenderBase.java:180)
        at ch.qos.logback.core.AsyncAppenderBase.append(AsyncAppenderBase.java:162)
        at ch.qos.logback.core.UnsynchronizedAppenderBase.doAppend(UnsynchronizedAppenderBase.java:84)
        at ch.qos.logback.core.spi.AppenderAttachableImpl.appendLoopOnAppenders(AppenderAttachableImpl.java:51)
        at ch.qos.logback.classic.Logger.appendLoopOnAppenders(Logger.java:272)
        at ch.qos.logback.classic.Logger.callAppenders(Logger.java:259)
        at ch.qos.logback.classic.Logger.buildLoggingEventAndAppend(Logger.java:426)
        at ch.qos.logback.classic.Logger.filterAndLog_2(Logger.java:414)
        at ch.qos.logback.classic.Logger.error(Logger.java:540)
        at vn.pay.notify.email.EmailSender.send(EmailSender.java:61)
        at vn.pay.notify.NotifyController.txnMail(NotifyController.java:71)

# Ghi chú on-call (đếm trên toàn bộ dump):
#   grep -c '"http-nio-8080-exec-' td.txt                          -> 200
#   grep -c 'AsyncAppenderBase.put(' td.txt                         -> 187
#   grep -c 'parking to wait for  <0x00000007c08a3b10>' td.txt       -> 187
#   13 thread exec còn lại: idle trong TaskQueue.take (chờ request mới)
#   Lấy thêm 2 dump lúc 11:41:30 và 11:41:40: worker AsyncAppender luôn ở FileOutputStream.writeBytes`
    },
    {
      name: 'logback-mount-rates.txt',
      lang: 'text',
      content: `<!-- logback-spring.xml (trích) -->
<appender name="FILE" class="ch.qos.logback.core.rolling.RollingFileAppender">
  <file>/var/log/app/notify.log</file>
  <rollingPolicy class="ch.qos.logback.core.rolling.SizeAndTimeBasedRollingPolicy">
    <fileNamePattern>/var/log/app/notify.%d{yyyy-MM-dd}.%i.log</fileNamePattern>
    <maxFileSize>200MB</maxFileSize>
  </rollingPolicy>
  <encoder><pattern>%d %-5level [%thread] %logger{36} : %msg%n</pattern></encoder>
  <!-- immediateFlush không khai báo => mặc định true -->
</appender>
<appender name="ASYNC_FILE" class="ch.qos.logback.classic.AsyncAppender">
  <queueSize>256</queueSize>
  <!-- discardingThreshold không khai báo => mặc định queueSize/5 = 51 -->
  <!-- neverBlock không khai báo => mặc định false -->
  <appender-ref ref="FILE"/>
</appender>
<root level="INFO"><appender-ref ref="ASYNC_FILE"/></root>

$ mount | grep /var/log/app
fs-0a1b2c3d.efs.ap-southeast-1.amazonaws.com:/ on /var/log/app type nfs4 (rw,relatime,vers=4.1,rsize=1048576,wsize=1048576,hard,proto=tcp,timeo=600,retrans=2)

# Số liệu log (Prometheus logback_events_total, đếm lúc gọi logger, trước khi vào appender)
# khung giờ        info/s   warn/s   error/s   bytes ghi file/s
11:20-11:30          310        2        0       ~0.2 MB/s
11:33-11:50          290     3 900    1 300      ~1.1 MB/s (giới hạn bởi worker)
# Kích thước trung bình 1 event WARN/ERROR có stack trace: ~9 KB (62 dòng)
# Đo thời gian ghi của worker (async-profiler wall, 30s): trung bình 2.9 ms / event, ~340 event/s

# p99 theo endpoint 11:40
/notify/otp      28.1 s     /notify/txn-mail   27.4 s     /actuator/health/readiness   timeout (1s)`
    }
  ],
  questions: [
    'Vì sao lỗi của nhà cung cấp SMS làm chậm cả endpoint email và health check? Chỉ ra điểm nghẽn trong dump.',
    'Giải thích cơ chế AsyncAppender với cấu hình mặc định: khi nào event bị bỏ, khi nào thread gọi log bị chặn? Vì sao INFO vẫn trôi mà WARN/ERROR lại chặn?',
    'Đề xuất cách sửa ngắn hạn và dài hạn, kèm đánh đổi (mất log vs chặn request).'
  ],
  hints: [
    '187 thread HTTP cùng park trên một ConditionObject {{<0x00000007c08a3b10>}} ở {{ArrayBlockingQueue.put}} gọi từ {{AsyncAppenderBase.put}}: chúng đang chờ hàng đợi log có chỗ trống.',
    'Chỉ có 1 thread {{AsyncAppender-Worker-ASYNC_FILE}} lấy event ra và ghi xuống file trên NFS. So sánh tốc độ ghi (~340 event/s) với tốc độ sinh WARN+ERROR (~5 200 event/s).',
    'Logback: khi chỗ trống còn dưới {{discardingThreshold}} (mặc định 20% hàng đợi) thì event mức TRACE/DEBUG/INFO bị **bỏ**, còn WARN/ERROR **không bao giờ** bị bỏ; nếu {{neverBlock=false}} thì {{put}} chặn khi đầy.'
  ],
  answer: `**Tóm tắt:** "Async" logging vẫn **chặn** được thread nghiệp vụ. Khi SMS provider lỗi, mỗi giây sinh ~5 200 event WARN/ERROR có stack trace, nhưng **một** worker của {{AsyncAppender}} chỉ ghi được ~340 event/s xuống EFS (NFS, flush mỗi event). Hàng đợi 256 phần tử đầy trong chưa tới 0,1 giây; với cấu hình mặc định ({{neverBlock=false}}), mọi thread gọi {{log.warn/error}} bị park trong {{ArrayBlockingQueue.put}} — 187/200 thread Tomcat kẹt, nên cả email và health check cũng chết theo. Sửa: {{neverBlock=true}}, ghi log ra stdout/đĩa local, giảm lượng log lỗi (không in stack trace mỗi lần retry, circuit breaker).
 
### Hiểu từ gốc: AsyncAppender hoạt động thế nào

Ghi file là IO chậm (vài ms, NFS còn chậm hơn), nên Logback cho phép bọc appender thật bằng {{AsyncAppender}}: thread nghiệp vụ chỉ **bỏ event vào một hàng đợi** ({{ArrayBlockingQueue}}, mặc định 256 chỗ) rồi đi tiếp; một **thread worker duy nhất** lấy event ra và ghi file. Giống quầy nhận thư: khách bỏ thư vào hộp rồi về, một nhân viên mang thư đi gửi.

Câu hỏi quan trọng: **hộp thư đầy thì sao?** Logback có 2 núm:

| Thuộc tính | Mặc định | Ý nghĩa |
|---|---|---|
| {{queueSize}} | 256 | Sức chứa hàng đợi |
| {{discardingThreshold}} | queueSize/5 (= 51) | Khi chỗ trống còn **ít hơn** ngưỡng này, event mức TRACE/DEBUG/INFO bị **bỏ**; WARN/ERROR **không bao giờ** bị bỏ |
| {{neverBlock}} | false | false: {{put()}} chờ tới khi có chỗ (chặn thread gọi log). true: dùng {{offer()}}, đầy thì bỏ event |

Vậy với cấu hình mặc định, khi hàng đợi gần đầy: INFO bị lặng lẽ bỏ (thread không bị chặn), còn **WARN/ERROR phải chờ chỗ trống**. Đó là lý do trong dump cả 187 thread đều đang ở {{Logger.warn}} hoặc {{Logger.error}} — đúng loại event không được phép bỏ.

### Vì sao worker quá chậm

~~~text
Sinh event:  WARN 3 900/s + ERROR 1 300/s = 5 200 event/s (mỗi event ~9 KB stack trace)
Tiêu thụ:    1 worker × (1 / 2.9 ms) ≈ 340 event/s
Chênh lệch:  ~4 860 event/s dư thừa -> hàng đợi 256 đầy trong ~0,05 s
Sau đó:      tốc độ log của CẢ JVM = tốc độ worker = 340 event/s
             -> mỗi thread phải đợi tới lượt mới được log rồi mới trả response
~~~

Worker chậm vì 2 lý do chồng nhau: {{immediateFlush=true}} (mặc định) nên mỗi event là một lần {{write()}} xuống file; và file nằm trên **NFS qua mạng** (EFS), mỗi write phải đi round-trip tới server lưu trữ. Ổ đĩa local hoặc stdout nhanh hơn nhiều bậc.

Vì sao **email và health check** cũng chết? Vì chúng dùng chung 200 thread Tomcat. Khi 187 thread kẹt ở log, chỉ còn 13 thread cho mọi request; email cũng log ERROR (ví dụ {{EmailSender.send}} dòng 61 log lỗi template) nên cũng bị kẹt. Readiness probe timeout → Kubernetes rút pod khỏi Service → tải dồn sang pod khác → các pod khác cũng kẹt theo. Một sự cố của **đối tác bên ngoài** đã lan thành sự cố toàn service qua **tài nguyên dùng chung là hàng đợi log**.

### Dẫn chứng từ artifact

- 187 thread exec park trên **cùng** {{<0x00000007c08a3b10>}} ({{ConditionObject}} "notFull" của hàng đợi) tại {{ArrayBlockingQueue.put}} ← {{AsyncAppenderBase.putUninterruptibly}} ← {{Logger.warn}}/{{Logger.error}}.
- Duy nhất thread {{AsyncAppender-Worker-ASYNC_FILE}} RUNNABLE ở {{FileOutputStream.writeBytes}} (native), cả 3 dump liên tiếp đều ở đó; cpu tích luỹ rất lớn (912s) vì nó làm việc liên tục.
- Cấu hình: {{queueSize=256}}, không khai báo {{neverBlock}} → false, không khai báo {{immediateFlush}} → true; mount {{nfs4}} từ EFS.
- Số liệu: warn+error tăng từ 2/s lên 5 200/s đúng lúc SMS lỗi, trong khi worker chỉ ~340 event/s. INFO giảm nhẹ (310 → 290/s) chỉ vì request ít đi; nhiều INFO thực tế đã bị bỏ trong appender mà không ai biết.
- CPU 9%: thread đang park, không phải đang tính toán.

### Cách sửa

**Ngắn hạn:**
- Bật {{<neverBlock>true</neverBlock>}}: khi đầy thì bỏ event thay vì chặn — chấp nhận mất log còn hơn mất service.
- Giảm log: retry thất bại chỉ log {{warn}} một dòng (không kèm stack trace), log stack trace một lần khi hết retry; thêm **circuit breaker** (Resilience4j) cho SMS provider để ngừng gọi và ngừng log khi đối tác đang chết.

~~~java
// Trước: 3 lần retry x stack trace 62 dòng
log.warn("SMS send failed attempt={} to={}", attempt, maskedPhone, e);
// Sau: một dòng gọn, stack trace chỉ log ở DEBUG
log.warn("SMS send failed attempt={} status={} msg={}", attempt, status, e.getMessage());
~~~

**Dài hạn:**
- Ghi log ra **stdout** (hoặc đĩa local của node) và để agent (Fluent Bit, CloudWatch agent) gửi đi; không ghi log trực tiếp lên NFS.
- {{immediateFlush=false}} cho appender file nếu chấp nhận mất vài event cuối khi JVM crash.
- Cân nhắc appender không chặn hẳn (ví dụ Log4j2 async logger với chính sách discard) và **metric số event bị bỏ** để biết khi nào mất log.
- Đưa "hàng đợi log" vào danh sách tài nguyên dùng chung cần bulkhead, giống connection pool.

| Lựa chọn | Thread nghiệp vụ bị chặn? | Mất log? |
|---|---|---|
| Mặc định (neverBlock=false) | Có, khi đầy | INFO mất khi gần đầy |
| neverBlock=true | Không | Mất cả WARN/ERROR khi đầy |
| queueSize lớn (ví dụ 8192) | Chỉ trì hoãn | Ít hơn, nhưng tốn RAM, burst dài vẫn đầy |
| Giảm lượng log + circuit breaker | Hiếm | Ít nhất — sửa tận gốc |

### Lỗi hay gặp

- Tin rằng "AsyncAppender = không bao giờ chặn". Mặc định của Logback là **chặn** cho WARN/ERROR.
- Chỉ tăng {{queueSize}}: burst kéo dài vài phút thì hàng đợi lớn mấy cũng đầy, chỉ làm chậm thời điểm sự cố và tăng RAM.
- Log stack trace ở mỗi lần retry hoặc trong vòng lặp; một lỗi đối tác tạo ra hàng chục MB log/giây.
- Đọc dump thấy WAITING rồi nghĩ "thread rảnh"; phải xem chúng chờ **cái gì** (cùng một ConditionObject = cùng một hàng đợi).

### Trả lời miệng 1 phút

"Dump cho thấy 187 trên 200 thread Tomcat park ở ArrayBlockingQueue.put trong AsyncAppender của Logback, cùng một condition, tất cả đang gọi log.warn hoặc log.error. Chỉ có một worker ghi log xuống EFS với khoảng 340 event mỗi giây, trong khi SMS lỗi sinh 5 nghìn event WARN/ERROR có stack trace mỗi giây. Mặc định Logback bỏ INFO khi hàng đợi gần đầy nhưng không bao giờ bỏ WARN/ERROR, và neverBlock là false nên thread bị chặn. Vì dùng chung thread pool, email và health check cũng chết. Tôi bật neverBlock, giảm log stack trace, thêm circuit breaker cho SMS và chuyển log sang stdout thay vì NFS."

> Senior tip: Trong postmortem, tôi luôn hỏi "đường log có phải là một dependency đồng bộ không?". Log, metric, tracing exporter đều là IO; nếu chúng có thể chặn thread nghiệp vụ thì chúng là điểm lỗi chung. Một con số đáng nhớ: một stack trace Spring điển hình 60–100 dòng, ~8–10 KB; 1 000 lỗi/s là ~10 MB/s chỉ riêng log — đủ làm nghẽn nhiều hệ thống log. Hãy rate-limit log lỗi lặp lại và đo cả "log events dropped".`,
  rubric: [
    'Xác định đúng điểm nghẽn: 187 thread HTTP park ở ArrayBlockingQueue.put trong AsyncAppenderBase (cùng ConditionObject 0x00000007c08a3b10), một worker duy nhất đang ghi file NFS.',
    'Giải thích đúng cơ chế mặc định của Logback AsyncAppender: queueSize 256, discardingThreshold 20% chỉ bỏ TRACE/DEBUG/INFO, WARN/ERROR không bị bỏ, neverBlock=false nên put chặn khi đầy.',
    'Định lượng: sinh ~5200 event WARN/ERROR/s vs worker ~340 event/s (immediateFlush + NFS), giải thích vì sao email và health check cùng chết (dùng chung 200 thread Tomcat).',
    'Đề xuất sửa có đánh đổi: neverBlock=true (chấp nhận mất log), giảm log stack trace/rate-limit, circuit breaker cho SMS, log ra stdout/đĩa local thay vì NFS, metric event bị bỏ.'
  ],
  tags: ['logback', 'async-appender', 'logging', 'blocking-queue', 'jstack', 'nfs', 'circuit-breaker']
},
{
  id: 'lab-thread-028',
  category: 'thread',
  title: 'parallelStream gọi HTTP chặn chiếm toàn bộ ForkJoinPool chung: worker RUNNABLE tại Socket.read, health check treo',
  level: 'senior',
  scenario: `**Bối cảnh:** **OrderFlow** (Spring Boot 3.2, Java 17) chạy batch hàng đêm xử lý 50 000 đơn hàng. Batch gọi {{orderService.processAll()}} được triển khai như sau:

~~~java
public void processAll() {
    orders.parallelStream()
        .forEach(o -> paymentClient.charge(o)); // gọi HTTP, timeout 30s
}
~~~

{{paymentClient.charge()}} dùng {{RestTemplate}} gọi cổng thanh toán đối tác. Lúc 02:03, đối tác bắt đầu chậm, mỗi lệnh HTTP mất 25–30s. Từ 02:04, **toàn bộ service** bị ngầm: health check timeout, API đặt đơn mới chậm, batch kế tiếp cũng kẹt. CPU pod **6%**, heap 45%, DB có 200 connection nhưng chỉ 12 đang dùng.

**Dữ liệu thu thập:** {{jcmd Thread.print}} 3 dump cách nhau 10 giây lúc 02:10, cấu hình {{RestTemplate}}, số liệu Prometheus.`,
  artifacts: [
    {
      name: 'jstack-orderflow-02-10.txt',
      lang: 'text',
      content: `2026-10-26 02:10:05
Full thread dump OpenJDK 64-Bit Server VM (17.0.11+9-LTS-166 mixed mode, sharing):

"ForkJoinPool.commonPool-worker-3" #127 daemon prio=5 os_prio=0 cpu=12450.30ms elapsed=7200.10s tid=0x00007f8b9a123000 nid=0x31a1 runnable  [0x00007f8b3affc000]
   java.lang.Thread.State: RUNNABLE
        at java.net.SocketInputStream.socketRead0(java.base@17.0.11/Native Method)
        at java.net.SocketInputStream.socketRead(java.base@17.0.11/SocketInputStream.java:115)
        at java.net.SocketInputStream.read(java.base@17.0.11/SocketInputStream.java:168)
        at java.io.BufferedInputStream.fill(java.base@17.0.11/BufferedInputStream.java:252)
        at org.apache.http.impl.io.SessionInputBufferImpl.streamRead(SessionInputBufferImpl.java:137)
        at vn.orderflow.payment.PaymentClient.charge(PaymentClient.java:45)
        at vn.orderflow.OrderService.lambda$processAll$0(OrderService.java:38)
        at java.util.concurrent.ForkJoinTask$AdaptedRunnableAction.exec(ForkJoinTask.java:1404)
        at java.util.concurrent.ForkJoinPool$WorkQueue.runTask(ForkJoinPool.java:1062)
        at java.util.concurrent.ForkJoinPool.runWorker(ForkJoinPool.java:1802)
        at java.util.concurrent.ForkJoinWorkerThread.run(ForkJoinWorkerThread.java:187)

"ForkJoinPool.commonPool-worker-7" #131 daemon prio=5 os_prio=0 cpu=11890.20ms elapsed=7200.05s tid=0x00007f8b9a156000 nid=0x31a5 runnable  [0x00007f8b3affc000]
   java.lang.Thread.State: RUNNABLE
        at java.net.SocketInputStream.socketRead0(java.base@17.0.11/Native Method)
        at java.net.SocketInputStream.socketRead(java.base@17.0.11/SocketInputStream.java:115)
        at java.net.SocketInputStream.read(java.base@17.0.11/SocketInputStream.java:168)
        at java.io.BufferedInputStream.fill(java.base@17.0.11/BufferedInputStream.java:252)
        at org.apache.http.impl.io.SessionInputBufferImpl.streamRead(SessionInputBufferImpl.java:137)
        at vn.orderflow.payment.PaymentClient.charge(PaymentClient.java:45)
        at vn.orderflow.OrderService.lambda$processAll$0(OrderService.java:38)
        at java.util.concurrent.ForkJoinPool.runWorker(ForkJoinPool.java:1802)
        at java.util.concurrent.ForkJoinWorkerThread.run(ForkJoinWorkerThread.java:187)

... (13 worker khác cùng trạng thái RUNNABLE tại Socket.read, toàn bộ common pool bị chiếm)

"http-nio-8080-exec-41" #205 daemon prio=5 os_prio=0 cpu=980.40ms elapsed=7200.15s tid=0x00007f8b9a223000 nid=0x321d waiting on condition  [0x00007f8b372fc000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@17.0.11/Native Method)
        - parking to wait for  <0x00000007c09a1230> (a java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject)
        at java.util.concurrent.locks.LockSupport.park(java.base@17.0.11/LockSupport.java:194)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionNode.block(java.base@17.0.11/AbstractQueuedSynchronizer.java:259)
        at java.util.concurrent.ForkJoinPool.managedBlock(java.base@17.0.11/ForkJoinPool.java:3325)
        at java.util.concurrent.ForkJoinPool.awaitQuiescence(ForkJoinPool.java:2410)
        at vn.orderflow.health.HealthController.check(HealthController.java:28)`,
    },
    {
      name: 'metrics-prometheus.txt',
      lang: 'text',
      content: `# HELP http_server_requests_seconds_max request latency max
# TYPE http_server_requests_seconds_max gauge
http_server_requests_seconds_max{method="POST",uri="/orders",} 28.0
http_server_requests_seconds_max{method="GET",uri="/actuator/health",} 27.5
http_server_requests_seconds_count{method="POST",uri="/orders",} 50000.0
# HELP tomcat_threads_busy_threads The number of threads in thread pool that are busy
# TYPE tomcat_threads_busy_threads gauge
tomcat_threads_busy_threads 200.0
tomcat_threads_config_max_threads 200.0
# HELP hikaricp_connections_active Active connections
# TYPE hikaricp_connections_active gauge
hikaricp_connections_active 12.0
hikaricp_connections_idle 188.0
hikaricp_connections_pending 0.0
# HELP system_cpu_usage Process CPU usage
# TYPE system_cpu_usage gauge
system_cpu_usage 0.06
# HELP jvm_gc_pause_seconds_max Time spent in GC pause
# TYPE jvm_gc_pause_seconds_max gauge
jvm_gc_pause_seconds_max 0.012
`
    }
  ],
  questions: [
    'Tại sao việc gọi HTTP chặn bên trong parallelStream làm cả service bị ngầm, không chỉ batch đó?'
  ],
  hints: [
    'parallelStream không tạo thread pool mới — nó dùng chung ForkJoinPool.commonPool của toàn JVM.',
    'Xem jstack: các thread common pool ở trạng thái RUNNABLE tại Socket.read nghĩa là chúng đang chờ phản hồi HTTP chậm.',
    'Nếu common pool hết thread, các tác vụ khác dùng chung pool (health check, CompletableFuture.async) sẽ bị chờ trong hàng đợi.'
  ],
  answer: `### Nguyên nhân gốc

**{{parallelStream()}}** (và {{CompletableFuture.runAsync/supplyAsync}} mà không chỉ định executor) dùng **ForkJoinPool chung** (common pool), mặc định có số thread bằng số lõi CPU trừ 1. Khi code trong stream chặn thread (gọi HTTP, DB, file I/O), các thread của common pool bị chiếm trọn. Mọi tác vụ khác cũng dùng common pool (health check, batch khác, @Async mặc định) => chờ trong hàng đợi, service bị ngầm toàn bộ.

~~~java
// Sai: gọi I/O chặn trên common pool
orders.parallelStream().forEach(o -> paymentClient.charge(o));

// Đúng: dùng executor riêng, giới hạn concurrency
ExecutorService paymentExecutor = Executors.newFixedThreadPool(8);
orders.parallelStream()
    .forEach(o -> paymentExecutor.submit(() -> paymentClient.charge(o)));
~~~

### Dẫn chứng từ artifact

- {{ForkJoinPool.commonPool-worker-3}} và {{ForkJoinPool.commonPool-worker-7}} (và 13 worker khác) đều RUNNABLE tại {{SocketInputStream.socketRead0}} ← {{PaymentClient.charge}} ← {{OrderService.lambda$processAll$0}} — chúng đang đợi HTTP chậm của đối tác.
- Thread exec-41 đang WAITING (parking) trên cùng một ConditionObject của common pool, gọi từ {{HealthController.check}} — common pool đã hết thread sẵn sàng.
- {{metrics-prometheus.txt}}: {{tomcat_threads_busy_threads}}=200/200, {{hikaricp_connections_active}}=12/200, {{system_cpu_usage}}=0.06, {{http_server_requests_seconds_max}} của {{/actuator/health}}=27.5s — tài nguyên (CPU, DB) rảnh nhưng thread bận chờ I/O, đúng kiểu starvation.
- CPU 6%: thread đang đợi I/O, không tính toán. Heap 45%: không phải rác tích luỹ.
- Số liệu: latency p99 nhảy từ 80ms lên 28s đúng lúc batch chạy; throughput API đặt đơn giảm 90%.

### Cách sửa

**Ngắn hạn:** Dùng executor riêng cho tác vụ I/O chặn, không dùng common pool. Giới hạn concurrency để không bão đối tác.

~~~java
ExecutorService paymentExecutor = new ThreadPoolExecutor(
    8, 8, 0L, TimeUnit.MILLISECONDS, new ArrayBlockingQueue<>(32));
orders.parallelStream()
    .forEach(o -> paymentExecutor.submit(() -> paymentClient.charge(o)));
paymentExecutor.shutdown();
paymentExecutor.awaitTermination(10, TimeUnit.MINUTES);
~~~

**Dài hạn:** Quy tắc code review: không gọi code chặn (HTTP, DB, file) trên common pool. Mọi tác vụ I/O dài phải có executor riêng hoặc dùng {{CompletableFuture.supplyAsync(task, executor)}} với executor được đặt tên và theo dõi. Thêm timeout cho mọi gọi HTTP và circuit breaker (Resilience4j) cho đối tác.

### Phòng ngừa

- Theo dõi metric {{jvm.threads.states}} và {{tomcat.threads.busy}}; alert khi common pool worker gần hết.
- Code review: từ chối {{parallelStream}} / {{CompletableFuture.async}} nếu bên trong có gọi I/O chặn.
- Đặt timeout tất cả {{RestTemplate}}/{{WebClient}} gọi dịch vụ xa.
- Có dashboard hiển thị "thread đang BLOCKED/WAITING" và luồng gọi để nhanh chóng định vị.

> Senior tip: ForkJoinPool.commonPool là tài nguyên dùng chung toàn JVM. Một tác vụ chặn trên common pool không chỉ ảnh hưởng bản thân mà "lan" sang mọi thành phần khác dùng chung pool (health check, scheduling, @Async khác). Nguyên tắc vàng: common pool chỉ dành cho công việc CPU-bound ngắn; I/O-bound phải có executor riêng. Luôn biết code của bạn chạy trên pool nào — nếu không chắc, hãy in {{Thread.currentThread().getName()}} ở điểm vào tác vụ.`,
  rubric: [
    'Xác định đúng: parallelStream dùng ForkJoinPool.commonPool, gọi I/O chặn trên common pool chiếm hết thread, gây lan truyền đến health check và các tác vụ khác.',
    'Trích dẫn artifact: common pool worker RUNNABLE tại Socket.read, exec thread WAITING parking trên common pool ConditionObject.',
    'Giải thích số liệu: CPU thấp (6%) vì thread đợi I/O không tính toán, heap bình thường → không phải memory leak.',
    'Đề xuất sửa có đánh giá: executor riêng, giới hạn concurrency, timeout + circuit breaker, quy tắc code review.'
  ],
  tags: ['parallelstream', 'forkjoinpool', 'common-pool', 'blocking-io', 'thread-starvation', 'jstack', 'resttemplate', 'executor']
},
{
  id: 'lab-thread-029',
  category: 'thread',
  title: 'Deadlock chuyển tiền 2 chiều: 2 thread BLOCKED chờ lẫn nhau trên monitor tài khoản',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayCore** (Java 17, không framework) xử lý chuyển tiền giữa tài khoản. Lúc 14:02, hệ thống ghi 2 giao dịch cùng lúc: GD-100 chuyển 100 000 từ A sang B, GD-101 chuyển 50 000 từ B sang A. Code khóa tài khoản nguồn trước, rồi khóa tài khoản đích:

~~~java
public void transfer(Account from, Account to, long amount) {
    synchronized (from) {
        synchronized (to) {
            from.debit(amount);
            to.credit(amount);
        }
    }
}
~~~

GD-100 chạy trên thread T1 khóa A rồi cố khóa B. GD-101 chạy trên thread T2 khóa B rồi cố khóa A. Kết quả: T1 giữ A chờ B, T2 giữ B chờ A → **deadlock**, hai giao dịch treo vĩnh viễn. Các giao dịch khác liên quan đến A hoặc B cũng bị kéo theo.

**Dữ liệu thu thập:** {{jcmd Thread.print}} lúc 14:05 (đã có phần "Found one Java-level deadlock"), mã nguồn {{AccountService.transfer}}.`,
  artifacts: [
    {
      name: 'jstack-paycore-14-05.txt',
      lang: 'text',
      content: `2026-10-26 14:05:12
Full thread dump OpenJDK 64-Bit Server VM (17.0.11+9-LTS-166 mixed mode, sharing):

"transfer-thread-1" #101 prio=5 os_prio=0 tid=0x00007f8b9a123000 nid=0x41a1 waiting for monitor entry  [0x00007f8b3affc000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at vn.paycore.AccountService.transfer(AccountService.java:15)
        - waiting to lock  <0x00000007c0aa1110> (a vn.paycore.Account)
        - locked  <0x00000007c0aa2220> (a vn.paycore.Account)
        at vn.paycore.GD100.run(GD100.java:12)

"transfer-thread-2" #102 prio=5 os_prio=0 tid=0x00007f8b9a156000 nid=0x41a2 waiting for monitor entry  [0x00007f8b372fc000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at vn.paycore.AccountService.transfer(AccountService.java:15)
        - waiting to lock  <0x00000007c0aa2220> (a vn.paycore.Account)
        - locked  <0x00000007c0aa1110> (a vn.paycore.Account)
        at vn.paycore.GD101.run(GD101.java:12)

Found one Java-level deadlock:
=============================
"transfer-thread-1":
  waiting to lock 0x00000007c0aa1110 (a vn.paycore.Account),
  which is held by "transfer-thread-2"
"transfer-thread-2":
  waiting to lock 0x00000007c0aa2220 (a vn.paycore.Account),
  which is held by "transfer-thread-1"

Java stack information for the threads listed above:
===================================================
"transfer-thread-1":
        at vn.paycore.AccountService.transfer(AccountService.java:15)
        at vn.paycore.GD100.run(GD100.java:12)
"transfer-thread-2":
        at vn.paycore.AccountService.transfer(AccountService.java:15)
        at vn.paycore.GD101.run(GD101.java:12)

Found 1 deadlock.`,
    },
    {
      name: 'paycore-transfer.log',
      lang: 'text',
      content: `2026-10-26 14:02:11.102  INFO 1 --- [transfer-thread-1] vn.paycore.GD100           : GD-100 start A->B amount=100000
2026-10-26 14:02:11.103  INFO 1 --- [transfer-thread-1] vn.paycore.AccountService  : lock A <0x00000007c0aa2220> acquired, waiting B <0x00000007c0aa1110>
2026-10-26 14:02:11.108  INFO 1 --- [transfer-thread-2] vn.paycore.GD101           : GD-101 start B->A amount=50000
2026-10-26 14:02:11.109  INFO 1 --- [transfer-thread-2] vn.paycore.AccountService  : lock B <0x00000007c0aa1110> acquired, waiting A <0x00000007c0aa2220>
2026-10-26 14:03:11.110  WARN 1 --- [transfer-thread-1] vn.paycore.GD100           : GD-100 still pending after 60000ms
2026-10-26 14:04:11.111  WARN 1 --- [transfer-thread-2] vn.paycore.GD101           : GD-101 still pending after 60000ms
`
    }
  ],
  questions: [
    'Tại sao 2 giao dịch chuyển tiền chiều ngược lại gây deadlock, và cách sửa theo nguyên tắc nào?'
  ],
  hints: [
    'Deadlock cần 4 điều kiện: bảo toàn tài nguyên, giữ và chờ, không chiếm lại, vòng chờ. Xem thread nào giữ lock nào, thread nào chờ lock nào.',
    'JVM đã tự phát hiện deadlock trong đoạn "Found one Java-level deadlock" — mỗi thread chờ lock do kia giữ.',
    'Nguyên nhân cốt lõi là thứ tự khóa không nhất quán: T1 khóa A→B, T2 khóa B→A.'
  ],
  answer: `### Nguyên nhân gốc

**Deadlock** xảy ra khi 2 (hoặc nhiều) thread mỗi thread giữ một khóa và chờ khóa mà kia đang giữ, tạo thành vòng chờ không thể thoát. Ở đây:

- T1 (GD-100): {{synchronized(from=A)}} → giữ A, chờ {{synchronized(to=B)}}.
- T2 (GD-101): {{synchronized(from=B)}} → giữ B, chờ {{synchronized(to=A)}}.

T1 giữ A chờ B, T2 giữ B chờ A → vòng chờ A→B→A, hai thread treo vĩnh viễn. Đây là trường hợp **không có thứ tự khóa nhất quán** (inconsistent lock ordering).

### Dẫn chứng từ artifact

- {{transfer-thread-1}} BLOCKED, đang chờ lock 0x00000007c0aa1110, đã lock 0x00000007c0aa2220 (tài khoản A).
- {{transfer-thread-2}} BLOCKED, đang chờ lock 0x00000007c0aa2220, đã lock 0x00000007c0aa1110 (tài khoản B).
- JVM tự phát hiện: {{Found one Java-level deadlock}} và trích lẫn nhau: T1 chờ lock do T2 giữ, T2 chờ lock do T1 giữ.
- {{paycore-transfer.log}}: {{GD-100}} (A→B) giữ A {{<0x00000007c0aa2220>}} chờ B {{<0x00000007c0aa1110>}} lúc 14:02:11, {{GD-101}} (B→A) giữ B chờ A — hai lệnh ngược chiều cùng thời điểm, khớp với jstack.
- Số liệu: 2 giao dịch treo, throughput chuyển tiền giảm 100% cho cặp tài khoản A/B, các giao dịch liên quan A hoặc B cũng bị chặn.

### Cách sửa

**Quy tắc vàng: luôn khóa theo thứ tự nhất quán (consistent lock ordering).** Sắp xếp tài khoản theo id trước khi khóa, đảm bảo mọi thread khóa theo cùng thứ tự.

~~~java
public void transfer(Account from, Account to, long amount) {
    Account first = from.getId() < to.getId() ? from : to;
    Account second = from.getId() < to.getId() ? to : from;
    synchronized (first) {
        synchronized (second) {
            if (from.getId() == first.getId()) {
                from.debit(amount);
                to.credit(amount);
            } else {
                to.debit(amount);
                from.credit(amount);
            }
        }
    }
}
~~~

**Cách khác:** Dùng {{ReentrantLock}} với {{tryLock()}} và retry, hoặc khóa tài khoản theo id trong một centralized lock manager. Nhưng thứ tự khóa nhất quán là cách đơn giản nhất và dễ hiểu nhất.

### Phòng ngừa

- Code review: bắt buộc đánh dấu mọi nơi dùng {{synchronized}} lồng nhau, kiểm tra thứ tự khóa.
- Sử dụng {{ReentrantLock.tryLock(timeout)}} để không chờ vĩnh viễn, sau đó log cảnh báo nếu không khóa được.
- Tránh gọi phương thức khác có thể khóa thêm bên trong khối {{synchronized}}.
- Theo dõi jstack định kỳ khi nghi ngờ deadlock; tìm đoạn {{Found one Java-level deadlock}}.

> Senior tip: Deadlock dễ sinh khi code viết "khóa nguồn rồi khóa đích" mà không suy nghĩ đến hướng ngược. Trong production, deadlock thường không tái hiện được trên môi trường dev vì tải thấp, thread chạy nhanh không chồng chéo. Luôn áp dụng thứ tự khóa nhất quán ngay từ thiết kế, và thêm timeout cho mọi khóa để deadlock tự giải thay vì treo vĩnh viễn.`,
  rubric: [
    'Xác định đúng deadlock: 2 thread mỗi thread giữ một tài khoản và chờ tài khoản kia, tạo vòng chờ A→B→A.',
    'Trích dẫn artifact: transfer-thread-1 giữ 0x...2220 chờ 0x...1110, transfer-thread-2 giữ 0x...1110 chờ 0x...2220; JVM báo "Found one Java-level deadlock".',
    'Nguyên nhân gốc: thứ tự khóa không nhất quán (A→B vs B→A), không phải lỗi JVM.',
    'Đề xuất sửa đúng: sắp xếp tài khoản theo id trước khi khóa (consistent lock ordering), hoặc dùng tryLock với timeout.'
  ],
  tags: ['deadlock', 'synchronized', 'lock-ordering', 'monitor', 'jstack', 'concurrency']
},
{
  id: 'lab-thread-030',
  category: 'thread',
  title: 'parallelStream trong thư viện bên thứ ba chèn ForkJoinPool.commonPool do blocking I/O',
  level: 'senior',
  scenario: `### Bối cảnh

Hệ thống xử lý đơn hàng trực tuyến (Spring Boot 3.2, Java 21) sử dụng một thư viện tạo PDF phổ biến (open-source, 50k+ star) để xuất hóa đơn. Thư viện này dùng {{parallelStream()}} nội bộ để render nhiều trang PDF song song nhằm tăng tốc độ.

Vào giờ cao điểm Black Friday, traffic tăng 10x. Metrics cho thấy:
- Latency P99 của endpoint **POST /orders/{id}/pdf** (tham số path variable) tăng từ 800ms lên 45s.
- CPU usage chỉ 15% (bình thường 60-70%).
- Thread count trong JVM tăng vọt: {{ForkJoinPool.commonPool-worker-*}} từ 7 lên 200+ thread.
- Tất cả worker thread đều ở trạng thái {{RUNNABLE}} trên {{java.net.SocketInputStream.socketRead0}} (đang chờ I/O socket; JVM báo RUNNABLE chứ không phải đang chạy CPU work).

### Triệu chứng

- Endpoint trả về PDF timeout sau 30s (default Tomcat connection timeout).
- Các request khác hoàn toàn không liên quan đến PDF (ví dụ {{GET /health}}, {{POST /api/v1/orders}}) cũng bị chậm, latency tăng 10-20x.
- Không có exception nào được log, chỉ có warning từ thư viện PDF: Rendering page 3/10 took 12s.
- Restart pod Kubernetes tạm thời khắc phục, nhưng sau 5-10 phút tình trạng tái diễn.

### Số liệu quan trọng

- Máy 8 vCPU → ForkJoinPool.commonPool parallelism = 7 (mặc định {{Runtime.getRuntime().availableProcessors() - 1}}).
- Thư viện PDF gọi API bên ngoài ({{GET https://font-service.internal/fonts/roboto.woff2}}) để tải font cho mỗi trang PDF.
- Mỗi request PDF 10 trang → 10 task parallelStream → 10 HTTP call blocking.
- Under load: 200 concurrent request PDF → 2000 HTTP call đồng thời → commonPool bị chèn hoàn toàn.`,
  artifacts: [
    {
      name: 'jstack-pdf-starvation.txt',
      lang: 'text',
      content: `2024-11-24 14:32:15
Full thread dump OpenJDK 64-Bit Server VM (21.0.2+13-LTS mixed mode, sharing):

"ForkJoinPool.commonPool-worker-0" #15 daemon prio=5 os_prio=0 cpu=12.34ms elapsed=120.50s tid=0x00007f8b1c001000 nid=0x1b58 runnable [0x00007f8a9c7f0000]
   java.lang.Thread.State: RUNNABLE
        at java.net.SocketInputStream.socketRead0(java.base@21.0.2/Native Method)
        at java.net.SocketInputStream.socketRead(java.base@21.0.2/SocketInputStream.java:115)
        at java.net.SocketInputStream.read(java.base@21.0.2/SocketInputStream.java:168)
        at java.io.BufferedInputStream.fill(java.base@21.0.2/BufferedInputStream.java:252)
        at java.io.BufferedInputStream.read1(java.base@21.0.2/BufferedInputStream.java:292)
        at java.io.BufferedInputStream.read(java.base@21.0.2/BufferedInputStream.java:351)
        - locked <0x00000000e1b2a3c0> (a java.io.BufferedInputStream)
        at sun.net.www.http.HttpClient.parseHTTPHeader(java.base@21.0.2/HttpClient.java:754)
        at sun.net.www.http.HttpClient.parseHTTP(java.base@21.0.2/HttpClient.java:689)
        at sun.net.www.protocol.http.HttpURLConnection.getInputStream0(java.base@21.0.2/HttpURLConnection.java:1615)
        - locked <0x00000000e1b2a4d0> (a sun.net.www.protocol.http.HttpURLConnection)
        at sun.net.www.protocol.http.HttpURLConnection.getInputStream(java.base@21.0.2/HttpURLConnection.java:1520)
        - locked <0x00000000e1b2a4d0> (a sun.net.www.protocol.http.HttpURLConnection)
        at com.pdf.lib.FontLoader.downloadFont(FontLoader.java:87)
        at com.pdf.lib.PdfRenderer.lambda$renderPages$0(PdfRenderer.java:142)
        at java.util.stream.ReferencePipeline$3$1.accept(java.base@21.0.2/ReferencePipeline.java:197)
        at java.util.ArrayList$ArrayListSpliterator.forEachRemaining(java.base@21.0.2/ArrayList.java:1655)
        at java.util.stream.AbstractPipeline.copyInto(java.base@21.0.2/AbstractPipeline.java:509)
        at java.util.stream.ReferencePipeline.forEachOrdered(java.base@21.0.2/ReferencePipeline.java:632)
        at java.util.stream.ReferencePipeline$Head.forEachOrdered(java.base@21.0.2/ReferencePipeline.java:762)
        at com.pdf.lib.PdfRenderer.renderPages(PdfRenderer.java:138)
        at com.myapp.service.PdfService.generatePdf(PdfService.java:45)
        at com.myapp.controller.OrderController.downloadPdf(OrderController.java:62)

"ForkJoinPool.commonPool-worker-1" #16 daemon prio=5 os_prio=0 cpu=11.87ms elapsed=119.80s tid=0x00007f8b1c002000 nid=0x1b59 runnable [0x00007f8a9c6f0000]
   java.lang.Thread.State: RUNNABLE
        at java.net.SocketInputStream.socketRead0(java.base@21.0.2/Native Method)
        at java.net.SocketInputStream.socketRead(java.base@21.0.2/SocketInputStream.java:115)
        ... (giống worker-0) ...
        at com.pdf.lib.FontLoader.downloadFont(FontLoader.java:87)
        at com.pdf.lib.PdfRenderer.lambda$renderPages$0(PdfRenderer.java:142)

"ForkJoinPool.commonPool-worker-2" #17 daemon prio=5 os_prio=0 cpu=10.45ms elapsed=118.20s tid=0x00007f8b1c003000 nid=0x1b5a runnable [0x00007f8a9c5f0000]
   java.lang.Thread.State: RUNNABLE
        at java.net.SocketInputStream.socketRead0(java.base@21.0.2/Native Method)
        ... (giống worker-0) ...
        at com.pdf.lib.FontLoader.downloadFont(FontLoader.java:87)
        at com.pdf.lib.PdfRenderer.lambda$renderPages$0(PdfRenderer.java:142)

... (tương tự worker-3 đến worker-199, tất cả RUNNABLE trên SocketInputStream.socketRead0) ...

"http-nio-8080-exec-45" #250 prio=5 os_prio=0 cpu=2.10ms elapsed=45.30s tid=0x00007f8b1c050000 nid=0x1c12 waiting on condition [0x00007f8a9bff0000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.2/Unsafe.java:1234)
        - parking to wait for <0x00000000e0a1b2c0> (a java.util.concurrent.ForkJoinPool)
        at java.util.concurrent.locks.LockSupport.park(LockSupport.java:341)
        at java.util.concurrent.ForkJoinPool.awaitJoin(java.base@21.0.2/ForkJoinPool.java:2455)
        at java.util.concurrent.ForkJoinPool.awaitJoin(java.base@21.0.2/ForkJoinPool.java:2451)
        at java.util.concurrent.ForkJoinTask.awaitJoin(java.base@21.0.2/ForkJoinTask.java:415)
        at java.util.concurrent.ForkJoinTask.join(java.base@21.0.2/ForkJoinTask.java:733)
        at java.util.stream.ReduceOps$ReduceOp.evaluateParallel(java.base@21.0.2/ReduceOps.java:950)
        at java.util.stream.ReduceOps$ReduceOp.evaluateParallel(java.base@21.0.2/ReduceOps.java:921)
        at java.util.stream.AbstractPipeline.evaluate(java.base@21.0.2/AbstractPipeline.java:233)
        at java.util.stream.ReferencePipeline.collect(java.base@21.0.2/ReferencePipeline.java:678)
        at com.myapp.service.SearchService.searchProducts(SearchService.java:88)
        at com.myapp.controller.ProductController.search(ProductController.java:41)

"http-nio-8080-exec-46" #251 prio=5 os_prio=0 cpu=1.98ms elapsed=44.80s tid=0x00007f8b1c051000 nid=0x1c13 waiting on condition [0x00007f8a9bef0000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.2/Unsafe.java:1234)
        - parking to wait for <0x00000000e0a1b2c0> (a java.util.concurrent.ForkJoinPool)
        at java.util.concurrent.locks.LockSupport.park(LockSupport.java:341)
        at java.util.concurrent.ForkJoinPool.awaitJoin(java.base@21.0.2/ForkJoinPool.java:2455)
        ... (giống exec-45) ...

"http-nio-8080-exec-47" #252 prio=5 os_prio=0 cpu=2.05ms elapsed=44.20s tid=0x00007f8b1c052000 nid=0x1c14 waiting for monitor entry [0x00007f8a9bdf0000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at java.util.concurrent.ForkJoinPool.awaitJoin(java.base@21.0.2/ForkJoinPool.java:2455)
        - waiting to lock <0x00007f8a9bdf0000> (a java.util.concurrent.ForkJoinPool)
        ... (giống exec-45) ...

"http-nio-8080-exec-48" #253 prio=5 os_prio=0 cpu=0.12ms elapsed=120.50s tid=0x00007f8b1c053000 nid=0x1c15 runnable [0x00007f8a9bcf0000]
   java.lang.Thread.State: RUNNABLE
        at java.net.SocketInputStream.socketRead0(java.base@21.0.2/Native Method)
        at java.net.SocketInputStream.socketRead(java.base@21.0.2/SocketInputStream.java:115)
        at java.net.SocketInputStream.read(java.base@21.0.2/SocketInputStream.java:168)
        at org.apache.coyote.http11.Http11InputBuffer.fill(Http11InputBuffer.java:720)
        at org.apache.coyote.http11.Http11InputBuffer.parseRequestLine(Http11InputBuffer.java:385)
        at org.apache.coyote.http11.Http11Processor.service(Http11Processor.java:290)
        at org.apache.coyote.AbstractProcessorLight.process(AbstractProcessorLight.java:65)
        at org.apache.coyote.AbstractProtocol$ConnectionHandler.process(AbstractProtocol.java:890)
        at org.apache.tomcat.util.net.NioEndpoint$SocketProcessor.doRun(NioEndpoint.java:1785)
        at org.apache.tomcat.util.net.SocketProcessorBase.run(SocketProcessorBase.java:49)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(java.base@21.0.2/ThreadPoolExecutor.java:1144)
        at java.util.concurrent.ThreadPoolExecutor$Worker.run(java.base@21.0.2/ThreadPoolExecutor.java:642)
        at java.lang.Thread.run(java.base@21.0.2/Thread.java:840)
`,
    },
    {
      name: 'pdf-service.log',
      lang: 'text',
      content: `2024-11-24 14:32:03.118  INFO 1 --- [nio-8080-exec-40]            com.myapp.controller.OrderController : GET /orders/9/pdf
2024-11-24 14:32:03.140  WARN 1 --- [ForkJoinPool.commonPool-worker-0] com.pdf.lib.PdfRenderer           : Rendering page 1/10, fetching font https://font-service.internal/fonts/roboto.woff2
2024-11-24 14:32:05.150  WARN 1 --- [ForkJoinPool.commonPool-worker-0] com.pdf.lib.PdfRenderer           : Rendering page 3/10 took 12s
2024-11-24 14:32:15.160  WARN 1 --- [ForkJoinPool.commonPool-worker-1] com.pdf.lib.PdfRenderer           : Rendering page 3/10 took 12s
2024-11-24 14:32:27.170  WARN 1 --- [ForkJoinPool.commonPool-worker-2] com.pdf.lib.PdfRenderer           : Rendering page 3/10 took 12s
2024-11-24 14:32:15.170  WARN 1 --- [nio-8080-exec-41]            com.myapp.service.SearchService     : slow search: commonPool awaitJoin blocked 44s (no PDF involved)
2024-11-24 14:32:16.180  WARN 1 --- [nio-8080-exec-45]            com.myapp.service.SearchService     : slow search: commonPool awaitJoin blocked 44s (no PDF involved)
`
    }
  ],
  questions: [
    'Tại sao parallelStream trong thư viện PDF làm chậm toàn bộ ứng dụng, kể cả các endpoint không dùng PDF?',
    'Ở đâu trong artifact chứng minh commonPool bị chiếm dụng bởi blocking I/O thay vì CPU work?',
    'Giải pháp ngắn hạn và dài hạn là gì để tách biệt workload I/O-bound khỏi commonPool?'
  ],
  hints: [
    'Chú ý thread name: ForkJoinPool.commonPool-worker-* đều RUNNABLE trên SocketInputStream.socketRead0, không phải RUNNABLE làm CPU work (trạng thái RUNNABLE trong Java bao gồm cả block I/O).',
    'Tomcat thread (http-nio-8080-exec-*) bị BLOCKED trên ForkJoinPool.awaitJoin → chúng đang chờ parallelStream xong nhưng commonPool không có thread rảnh.',
    'commonPool là shared resource toàn JVM: một thư viện dùng sai làm ảnh hưởng toàn bộ ứng dụng.'
  ],
  answer: `### Nguyên nhân gốc

Thư viện PDF sử dụng {{parallelStream()}} (chạy trên {{ForkJoinPool.commonPool}}) để render các trang PDF song song. Code render trang bao gồm gọi HTTP blocking ({{FontLoader.downloadFont()}}) để tải font từ service bên ngoài. Mỗi request PDF 10 trang tạo ra 10 task I/O-bound chạy trên commonPool.

Khi load cao (200 request đồng thời → 2000 task), commonPool bị chiếm hết bởi các thread đang chờ I/O (socket read). commonPool mặc định parallelism = {{availableProcessors() - 1}} = 7 (trên 8 vCPU), nhưng ForkJoinPool sẽ tạo thêm thread (compensatory threads) khi detect worker bị block → thread count bùng nổ lên 200+.

Hệ quả: **Toàn bộ ứng dụng dùng commonPool** (kể cả {{parallelStream}} trong code riêng, {{CompletableFuture.supplyAsync()}} không chỉ định executor, {{CompletableFuture.runAsync()}}) đều bị chặn vì không có thread rảnh. Tomcat thread gọi {{ForkJoinTask.join()}} chờ kết quả parallelStream → thread bị WAITING (parking) hoặc BLOCKED trên monitor của ForkJoinPool.

### Dẫn chứng

1. **commonPool worker làm I/O blocking**: {{"ForkJoinPool.commonPool-worker-0" ... RUNNABLE ... at java.net.SocketInputStream.socketRead0 ... at com.pdf.lib.FontLoader.downloadFont ... at com.pdf.lib.PdfRenderer.lambda$renderPages$0}} — worker thread đang đọc socket HTTP, không chạy bytecode Java.

2. **Tomcat thread chờ commonPool**: {{"http-nio-8080-exec-45" ... WAITING (parking) ... at java.util.concurrent.ForkJoinPool.awaitJoin ... - parking to wait for <0x00000000e0a1b2c0> (a java.util.concurrent.ForkJoinPool)}} — thread web chờ parallelStream hoàn thành nhưng pool không có worker rảnh.

3. **Thread count bùng nổ**: 200+ {{ForkJoinPool.commonPool-worker-*}} thread (so với parallelism 7) → ForkJoinPool tạo compensatory threads vì detect worker bị block lâu.

4. **CPU thấp (15%)**: Xác nhận workload là I/O-bound, không phải CPU-bound.

5. **Log xác nhận lan truyền**: {{pdf-service.log}} có các dòng {{Rendering page 3/10 took 12s}} lặp lại trên nhiều {{ForkJoinPool.commonPool-worker-*}} (đang chờ font-service), và {{SearchService}} — endpoint không liên quan PDF — bị {{commonPool awaitJoin blocked 44s}}. Đây là bằng chứng I/O của thư viện PDF làm nghẽn cả tác vụ khác.

### Cách sửa

**Ngắn hạn (hotfix, deploy trong giờ):** Tắt parallelStream trong thư viện PDF bằng config hoặc wrapper. Nếu thư viện không hỗ trợ config, fork thư viện và thay {{parallelStream()}} → {{stream()}} (sequential). Hoặc set system property: {{-Djava.util.concurrent.ForkJoinPool.common.parallelism=1}} (giảm thiệt hại nhưng không giải quyết gốc rễ).

**Dài hạn (root cause fix):**

1. **Không bao giờ dùng commonPool cho I/O-bound work**. Tạo dedicated executor cho thư viện PDF:
   ~~~java
   // Config executor cho PDF generation
   @Bean
   public ExecutorService pdfExecutor() {
       return new ThreadPoolExecutor(
           4, 16, 60L, TimeUnit.SECONDS,
           new LinkedBlockingQueue<>(100),
           new ThreadFactoryBuilder().setNameFormat("pdf-worker-%d").build(),
           new ThreadPoolExecutor.CallerRunsPolicy() // backpressure
       );
   }

   // Service dùng executor riêng
   @Service
   public class PdfService {
       private final ExecutorService pdfExecutor;

       public CompletableFuture<byte[]> generatePdfAsync(Order order) {
           return CompletableFuture.supplyAsync(() -> {
               return pdfLib.generate(order); // thư viện dùng sequential stream bên trong
           }, pdfExecutor);
       }
   }
   ~~~

2. **Cập nhật thư viện PDF** lên bản mới (nếu có) đã fix vấn đề này, hoặc PR fix lên upstream: thay parallelStream bằng sequential hoặc cho phép inject custom ExecutorService.

3. **Bảo vệ commonPool**: Thêm {{ForkJoinPool.ManagedBlocker}} cho blocking I/O nếu buộc phải dùng commonPool (không khuyến khích). Hoặc dùng {{CompletableFuture.supplyAsync(() -> blockingCall(), customExecutor)}} ở mọi nơi.

4. **Monitoring**: Alert khi {{ForkJoinPool.commonPool.getPoolSize() > parallelism * 2}} hoặc thread count commonPool worker > 50.

### Phòng ngừa

- **Code review**: Bắt buộc flag mọi {{parallelStream()}}, {{CompletableFuture.supplyAsync()}} không có executor tùy chỉnh. Yêu cầu justify: "Tại sao workload này là CPU-bound và an toàn cho commonPool?".
- **Architecture decision**: Quy định commonPool **chỉ** dùng cho CPU-bound, short-lived task (parallel sort, map-reduce thuần tính toán). Mọi I/O (DB, HTTP, file) phải dùng dedicated executor.
- **Dependency audit**: Quét thư viện bên thứ ba dùng ForkJoinPool (grep {{parallelStream}}, {{ForkJoinPool}}, {{CompletableFuture}} trong jar). Test load thư viện trước khi tích hợp.
- **Chaos engineering**: Inject latency vào font-service, quan sát ảnh hưởng đến endpoint không liên quan.
- **Documentation**: Ghi rõ trong ADR: "commonPool là shared resource, không isolate được tenant/workload".

> Senior tip: commonPool là "tragedy of the commons" trong JVM. Một thư viện dùng sai (blocking I/O trong parallelStream) làm sập toàn bộ ứng dụng. Luôn giả định thư viện bên thứ ba có thể dùng commonPool sai → wrap bằng executor riêng hoặc chạy ở process riêng (sidecar). Trong Spring Boot 3.2+, dùng {{@Async("pdfExecutor")}} thay vì CompletableFuture thủ công để nhất quán.`,
  rubric: [
    'Xác định đúng: thư viện PDF dùng parallelStream trên commonPool, task làm blocking HTTP call → commonPool bị chiếm dụng bởi I/O.',
    'Trích dẫn artifact: commonPool-worker-* RUNNABLE trên SocketInputStream.socketRead0 (block I/O); Tomcat exec-* WAITING/BLOCKED trên ForkJoinPool.awaitJoin chờ commonPool.',
    'Giải thích mechanism: ForkJoinPool tạo compensatory threads khi worker block → thread count bùng nổ, CPU thấp xác nhận I/O-bound.',
    'Đề xuất sửa ngắn hạn: tắt parallelStream hoặc giảm parallelism; dài hạn: dedicated executor cho PDF, không cho I/O-bound vào commonPool.',
    'Phòng ngừa: code review flag parallelStream/CompletableFuture không có executor, dependency audit, monitoring pool size.'
  ],
  tags: ['forkjoinpool', 'commonpool', 'parallelstream', 'blocking-io', 'thread-starvation', 'library', 'pdf', 'compensatory-threads', 'spring-boot']
},
{
  id: 'lab-thread-031',
  category: 'thread',
  title: 'synchronized bao phủ DB call gây hàng chục ngàn thread BLOCKED trên cùng monitor',
  level: 'senior',
  scenario: `### Bối cảnh

Hệ thống ví điện tử (Spring Boot 3.1, Java 17, PostgreSQL 15, HikariCP pool size 50) xử lý nạp tiền qua ngân hàng. Code nạp tiền sử dụng {{synchronized}} trên object {{accountId}} để đảm bảo tính nhất quán số dư (tránh double-topup).

Khi ngân hàng partenaire gặp sự cố, API {{POST /api/v1/topup/callback}} response time tăng từ 200ms lên 30s (timeout ngân hàng). Hệ thống nhận 5000 callback/phút (giả lập retry từ ngân hàng).

Metrics:
- Active thread count: 4000+ (bình thường 200).
- Tất cả thread {{http-nio-8080-exec-*}} ở trạng thái {{BLOCKED}}.
- HikariCP: {{activeConnections=50}}, {{idleConnections=0}}, {{threadsAwaitingConnection=3950}}.
- PostgreSQL: {{max_connections=200}}, {{active=50}}, {{idle_in_transaction=0}}.
- CPU usage: 5% (idle).

### Triệu chứng

- Health check {{GET /actuator/health}} timeout (Tomcat thread pool exhausted).
- Không thể deploy mới (k8s readiness probe fail).
- Log chỉ thấy: {{WARN ... HikariPool-1 - Thread starvation or clock leap detected}}.
- Restart pod không giúp: callback queue tích tụ, pod mới lên lại bị nghẽn ngay.

### Số liệu quan trọng

- {{synchronized(accountLock)}} bao quanh toàn bộ logic: validate → select for update → gọi ngân hàng (HTTP 30s) → update balance → commit.
- {{accountLock}} là {{new String(accountId).intern()}} hoặc {{ConcurrentHashMap.computeIfAbsent}}.
- 5000 callback/phút ≈ 83 request/giây, mỗi request giữ lock 30s → tại một thời điểm ~2500 thread chờ lock cho cùng một account (nếu tập trung vào vài account hot).
- HikariCP pool size 50 << thread count → hầu hết thread chờ connection pool, nhưng root cause là lock serialization.`,
  artifacts: [
    {
      name: 'jstack-topup-blocked.txt',
      lang: 'text',
      content: `2024-11-24 14:45:22
Full thread dump OpenJDK 64-Bit Server VM (17.0.10+7-LTS mixed mode, sharing):

"http-nio-8080-exec-10" #45 prio=5 os_prio=0 cpu=120.45ms elapsed=28.50s tid=0x00007f8b2c001000 nid=0x1f4a waiting for monitor entry [0x00007f8a8c7f0000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at com.myapp.service.TopupService.processCallback(TopupService.java:67)
        - waiting to lock <0x00000000f1a2b3c0> (a java.lang.String)
        at com.myapp.controller.TopupController.callback(TopupController.java:35)
        at java.lang.invoke.MethodHandle.invokeWithArguments(java.base@17.0.10/MethodHandle.java:710)
        ... (spring dispatch) ...

"http-nio-8080-exec-11" #46 prio=5 os_prio=0 cpu=118.32ms elapsed=27.80s tid=0x00007f8b2c002000 nid=0x1f4b waiting for monitor entry [0x00007f8a8c6f0000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at com.myapp.service.TopupService.processCallback(TopupService.java:67)
        - waiting to lock <0x00000000f1a2b3c0> (a java.lang.String)
        ... (giống exec-10) ...

... (tương tự exec-12 đến exec-2490, tất cả BLOCKED waiting to lock <0x00000000f1a2b3c0>) ...

"http-nio-8080-exec-2491" #2526 prio=5 os_prio=0 cpu=115.20ms elapsed=26.10s tid=0x00007f8b2c050000 nid=0x1f50 waiting for monitor entry [0x00007f8a8bff0000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at com.myapp.service.TopupService.processCallback(TopupService.java:67)
        - waiting to lock <0x00000000f1a2b3c0> (a java.lang.String)
        ... (giống exec-10) ...

"http-nio-8080-exec-2492" #2527 prio=5 os_prio=0 cpu=0.05ms elapsed=30.00s tid=0x00007f8b2c051000 nid=0x1f51 runnable [0x00007f8a8bef0000]
   java.lang.Thread.State: RUNNABLE
        at java.net.SocketInputStream.socketRead0(java.base@17.0.10/Native Method)
        at java.net.SocketInputStream.socketRead(java.base@17.0.10/SocketInputStream.java:115)
        at java.net.SocketInputStream.read(java.base@17.0.10/SocketInputStream.java:168)
        at org.postgresql.core.PGStream.receiveChar(PGStream.java:389)
        at org.postgresql.core.v3.QueryExecutorImpl.processResults(QueryExecutorImpl.java:2105)
        at org.postgresql.jdbc.PgStatement.executeInternal(PgStatement.java:448)
        at org.postgresql.jdbc.PgStatement.execute(PgStatement.java:369)
        at org.postgresql.jdbc.PgPreparedStatement.executeWithFlags(PgPreparedStatement.java:168)
        at org.postgresql.jdbc.PgPreparedStatement.executeUpdate(PgPreparedStatement.java:135)
        at com.zaxxer.hikari.pool.ProxyPreparedStatement.executeUpdate(ProxyPreparedStatement.java:61)
        at com.zaxxer.hikari.pool.HikariProxyPreparedStatement.executeUpdate(HikariProxyPreparedStatement.java)
        at com.myapp.service.TopupService.updateBalance(TopupService.java:142)
        - locked <0x00000000f1a2b3c0> (a java.lang.String)
        at com.myapp.service.TopupService.processCallback(TopupService.java:95)
        at com.myapp.controller.TopupController.callback(TopupController.java:35)

"http-nio-8080-exec-2493" #2528 prio=5 os_prio=0 cpu=0.03ms elapsed=29.50s tid=0x00007f8b2c052000 nid=0x1f52 waiting on condition [0x00007f8a8bdf0000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@17.0.10/Unsafe.java:1234)
        - parking to wait for <0x00000000e0a1b2c0> (a java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject)
        at java.util.concurrent.locks.LockSupport.park(LockSupport.java:341)
        at com.zaxxer.hikari.pool.HikariPool.awaitConnection(HikariPool.java:632)
        at com.zaxxer.hikari.pool.HikariPool.getConnection(HikariPool.java:246)
        at com.zaxxer.hikari.pool.HikariPool.getConnection(HikariPool.java:212)
        at com.zaxxer.hikari.HikariDataSource.getConnection(HikariDataSource.java:134)
        at org.hibernate.engine.jdbc.connections.internal.DatasourceConnectionProviderImpl.getConnection(DatasourceConnectionProviderImpl.java:122)
        at org.hibernate.internal.NonContextualJdbcConnectionAccess.obtainConnection(NonContextualJdbcConnectionAccess.java:35)
        at org.hibernate.engine.jdbc.internal.LogicalConnectionImpl.obtainConnection(LogicalConnectionImpl.java:280)
        at org.hibernate.engine.jdbc.internal.LogicalConnectionImpl.getConnection(LogicalConnectionImpl.java:168)
        at org.hibernate.resource.jdbc.internal.LogicalConnectionManagedImpl.getConnection(LogicalConnectionManagedImpl.java:113)
        at org.hibernate.resource.transaction.backend.jdbc.internal.JdbcResourceLocalTransactionCoordinatorImpl$TransactionDriverControlImpl.getConnection(JdbcResourceLocalTransactionCoordinatorImpl.java:253)
        at com.myapp.service.TopupService.selectForUpdate(TopupService.java:118)
        - locked <0x00000000f1a2b3c0> (a java.lang.String)
        at com.myapp.service.TopupService.processCallback(TopupService.java:89)
        at com.myapp.controller.TopupController.callback(TopupController.java:35)

... (exec-2494 đến exec-4000: mixing BLOCKED on String lock và WAITING trên HikariPool.awaitConnection) ...
`,
    },
    {
      name: 'hikari-topup.log',
      lang: 'text',
      content: `2024-11-24 14:45:10.220  WARN 1 --- [HikariPool-1 housekeeper]     com.zaxxer.hikari.pool.HikariPool : HikariPool-1 - Thread starvation or clock leap detected (housekeeper delta=30s).
2024-11-24 14:45:12.100  INFO 1 --- [HikariPool-1 connection adder] com.zaxxer.hikari.pool.HikariPool : HikariPool-1 - Added connection org.postgresql.jdbc.PgConnection@5f1a2b3c
2024-11-24 14:45:12.480  INFO 1 --- [HikariPool-1 connection adder] com.zaxxer.hikari.pool.HikariPool : HikariPool-1 - Added connection org.postgresql.jdbc.PgConnection@7c0aa1110
2024-11-24 14:45:15.000  WARN 1 --- [nio-8080-exec-2493]            com.myapp.service.TopupService   : getConnection timeout after 30000ms (active=50, idle=0, pending=3950)

# pg_stat_activity snapshot (SELECT state, wait_event_type, wait_event, count(*) GROUP BY 1,2,3)
datname | state  | wait_event_type | wait_event | count
topup   | active | Client          | ClientRead | 50
topup   | idle   | Client          | ClientRead | 150
`
    }
  ],
  questions: [
    'Tại sao synchronized bao quanh toàn bộ callback (kể cả gọi HTTP ngân hàng) gây thread explosion?',
    'Trong artifact, thread nào đang HOLD lock <0x00000000f1a2b3c0>? Thread đó đang làm gì?',
    'Tại sao HikariCP báo "Thread starvation" mà CPU chỉ 5%?'
  ],
  hints: [
    'Chú ý: exec-2492 là thread DUY NHẤT đang RUNNABLE và HOLD lock <0x00000000f1a2b3c0> — nó đang thực hiện UPDATE DB (postgresql). Tất cả thread khác BLOCKED chờ lock này.',
    'exec-2493 WAITING trên HikariPool.awaitConnection — nó đã lấy được lock, nhưng chờ DB connection vì pool size 50 đã hết do thread trước giữ connection quá lâu.',
    'Lock scope quá rộng: validate → select → HTTP call (30s) → update → commit. Chỉ cần lock quanh select-for-update + update.'
  ],
  answer: `### Nguyên nhân gốc

{{synchronized(accountLock)}} bao phủ **toàn bộ quy trình callback**: validate input → {{SELECT ... FOR UPDATE}} → gọi HTTP ngân hàng (blocking, 30s timeout) → {{UPDATE balance}} → commit transaction.

Khi ngân hàng chậm (30s), thread đang xử lý callback giữ lock {{accountLock}} trong 30s. Các callback retry cho cùng {{accountId}} (hot account) pile up: 83 req/s × 30s = ~2500 thread chờ lock. Tomcat thread pool (default 200) nhanh chóng exhausted → health check fail, không nhận request mới.

HikariCP pool size 50 << 2500 thread → hầu hết thread sau khi lấy lock vẫn phải chờ DB connection (WAITING trên {{HikariPool.awaitConnection}}). Log {{Thread starvation or clock leap detected}} do HikariCP detect thread chờ connection quá lâu.

### Dẫn chứng

1. **Thread Hold lock**: {{"http-nio-8080-exec-2492" ... RUNNABLE ... - locked <0x00000000f1a2b3c0> (a java.lang.String) ... at com.myapp.service.TopupService.updateBalance ... at com.myapp.service.TopupService.processCallback}} — thread này đang HOLD lock và đang chạy UPDATE DB (postgresql socket read).

2. **2500+ thread BLOCKED chờ lock**: {{"http-nio-8080-exec-10" ... BLOCKED ... - waiting to lock <0x00000000f1a2b3c0> ... at com.myapp.service.TopupService.processCallback}} — tất cả chờ cùng một String lock.

3. **Thread sau khi lấy lock lại chờ connection**: {{"http-nio-8080-exec-2493" ... WAITING ... parking to wait for <0x00000000e0a1b2c0> (a ... ConditionObject) ... at com.zaxxer.hikari.pool.HikariPool.awaitConnection ... at com.myapp.service.TopupService.selectForUpdate ... - locked <0x00000000f1a2b3c0>}} — thread này ĐÃ lấy lock ({{- locked <0x00000000f1a2b3c0>}}) nhưng WAITING connection pool.

4. **CPU 5%**: Xác nhận workload bị serialize hoàn toàn, không có parallelism.

5. **Log HikariCP + pg_stat_activity**: {{hikari-topup.log}} có dòng {{Thread starvation or clock leap detected}} và {{getConnection timeout after 30000ms (active=50, idle=0, pending=3950)}}; snapshot {{pg_stat_activity}} cho thấy {{active=50}}, {{idle_in_transaction=0}} — pool connection cạn vì thread giữ connection quá lâu, xác nhận chain reaction lock → thread → connection.

### Cách sửa

**Ngắn hạn (giảm thiệt hại ngay):**
- Giảm Tomcat {{maxThreads}} từ 200 xuống 100 (giảm memory pressure).
- Tăng HikariCP {{maximumPoolSize}} lên 100 (nếu DB cho phép).
- Set timeout cho HTTP call ngân hàng: {{httpClient.setConnectTimeout(5000); httpClient.setReadTimeout(10000);}}.
- Thêm {{@Transactional(timeout = 15)}} để rollback sớm nếu DB call chậm.

**Dài hạn (root cause fix): Thu hẹp critical section tối đa**

Chỉ lock quanh **DB critical section** (select-for-update + update), **KHÔNG** lock quanh HTTP call:

~~~java
@Service
@RequiredArgsConstructor
public class TopupService {
    private final AccountRepository accountRepo;
    private final BankClient bankClient; // HTTP client với timeout 10s
    private final ConcurrentMap<String, Object> lockMap = new ConcurrentHashMap<>();

    @Transactional
    public void processCallback(TopupCallback callback) {
        String accountId = callback.getAccountId();
        Object accountLock = lockMap.computeIfAbsent(accountId, k -> new Object());

        // 1. Validate NGOÀI lock (nhanh, không side effect)
        validateCallback(callback);

        // 2. Critical section: CHỈ DB operations
        synchronized (accountLock) {
            // select-for-update + update trong CÙNG transaction
            Account account = accountRepo.findByIdForUpdate(accountId);
            account.addBalance(callback.getAmount());
            accountRepo.save(account);
        }
        // Lock released HERE — trước khi gọi HTTP

        // 3. Gọi ngân hàng NGOÀI lock (async, non-blocking)
        try {
            bankClient.confirmTopup(callback.getTransactionId());
        } catch (Exception e) {
            log.warn("Bank confirm failed, will retry via scheduler", e);
            // Enqueue retry thay vì block thread
            retryQueue.offer(callback);
        }
    }
}
~~~

**Cải tiến nâng cao:**
- Dùng **optimistic locking** ({{@Version}} field) thay vì {{SELECT FOR UPDATE}} + synchronized → bỏ hẳn lock application-level.
- **Idempotency key**: callback chứa {{idempotencyKey}}, check {{processed_callbacks}} table trước khi xử lý (INSERT ... ON CONFLICT DO NOTHING). Hoàn toàn bỏ synchronized.
- **Async processing**: Callback trả 200 ngay, push message vào Kafka/RabbitMQ, consumer xử lý DB + HTTP riêng biệt với retry policy.

### Phòng ngừa

- **Code review rule**: {{synchronized}} / {{ReentrantLock}} chỉ được bao quanh **in-memory state** hoặc **DB operations trong cùng transaction**. **CẤM** gọi I/O (HTTP, RPC, file, sleep) bên trong critical section.
- **Static analysis**: SpotBugs rule {{UL_UNRELEASED_LOCK}}, {{LC_LOCK_WAIT}} hoặc custom Error Prone check cho synchronized block chứa method call có {{@MayBlock}} annotation.
- **Load test**: Simulate slow downstream (toxiproxy delay 30s), verify thread count không vượt {{maxThreads * 0.5}}.
- **Observability**: Metric {{lock_wait_time_seconds}} per account, alert khi P99 > 1s. Dashboard {{thread_pool_queue_size}}, {{hikari_pool_waiting_threads}}.
- **Architecture**: Callback endpoint phải **fire-and-forget** (ACK ngay, xử lý async). Không bao giờ giữ thread chờ downstream.

> Senior tip: synchronized trên String.intern() hoặc ConcurrentHashMap key là **anti-pattern** trong high-throughput system. String.intern() leak memory (PermGen/Metaspace), ConcurrentHashMap key lock gây contention toàn bộ map. Dùng **stripe lock** (array of ReentrantLock, hash accountId % N) hoặc **optimistic locking** (JPA @Version). Trong banking, idempotency key + DB unique constraint là giải pháp chuẩn: "INSERT INTO processed_callbacks (idempotency_key) VALUES (?) ON CONFLICT DO NOTHING" — trả về affected rows = 0 → đã xử lý, bỏ qua. Zero lock, zero contention, horizontally scalable.`,
  rubric: [
    'Xác định đúng: synchronized bao quanh HTTP call ngân hàng (30s) → thread giữ lock quá lâu → hàng nghìn thread BLOCKED chờ lock.',
    'Trích dẫn artifact: exec-2492 RUNNABLE HOLD lock <0x00000000f1a2b3c0> đang UPDATE DB; exec-10..2490 BLOCKED waiting to lock cùng address; exec-2493 đã lấy lock nhưng WAITING HikariCP connection.',
    'Giải thích chain reaction: lock serialization → thread pile up → Tomcat exhausted → HikariCP starvation → health check fail → cascade failure.',
    'Đề xuất sửa: thu hẹp critical section chỉ quanh DB (select-for-update + update), HTTP call ra ngoài lock. Nâng cao: optimistic locking hoặc idempotency key bỏ hẳn lock.',
    'Phòng ngừa: code review cấm I/O trong synchronized, static analysis, load test slow downstream, observability lock wait time.'
  ],
  tags: ['synchronized', 'critical-section', 'blocking-io', 'thread-explosion', 'hikaricp', 'thread-starvation', 'lock-contention', 'idempotency', 'optimistic-locking', 'callback', 'banking']
},
{
  id: 'lab-thread-032',
  category: 'thread',
  title: '@Scheduled(fixedRate=60s) nhưng job mất 90s — TaskScheduler 1 thread làm trễ dần và chặn job khác',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN Reconcile** là service Spring Boot 3.4 (Java 21) chạy 3 pod trên Kubernetes. Mỗi pod có một job đối soát giao dịch: {{@Scheduled(fixedRate = 60000)}} gọi {{ReconcileJob.run()}}, trung bình mất **90 giây** để quét và xử lý lô 5 000 giao dịch. Ngoài ra còn một job gửi email thông báo: {{@Scheduled(fixedRate = 300000)}} {{EmailDigestJob.run()}}.

**Triệu chứng:** Từ **02:00 ngày 23/10/2026**, job đối soát bắt đầu trễ: các lần chạy nối tiếp nhau cách ~90s và trễ dần so với đồng hồ. Job gửi email cũng không chạy đúng giờ, bị dồn vào sau job đối soát. Thread dump chỉ thấy một thread {{scheduling-1}} đang bận ở {{ReconcileJob.run}}; không có exception, không có lỗi DB. CPU pod ~15%, PostgreSQL rảnh.

**Dữ liệu thu thập:** Thread dump lúc 02:17 và log JSON của pod.`,
  artifacts: [
    {
      name: 'jstack-scheduling.txt',
      lang: 'text',
      content: `2026-10-23 02:17:44
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"scheduling-1" #41 [31201] prio=5 os_prio=0 cpu=14210.55ms elapsed=1842.30s tid=0x00007f4a901a1000 nid=31201 runnable  [0x00007f4a8f7f6000]
   java.lang.Thread.State: RUNNABLE
        at vn.pay.reconcile.ReconcileJob.run(ReconcileJob.java:62)

JNI global refs: 42, weak refs: 0`
    },
    {
      name: 'reconcile-pod.log',
      lang: 'text',
      content: `{"@timestamp":"2026-10-23T02:00:00.001+07:00","level":"INFO","logger":"vn.pay.reconcile.ReconcileJob","thread":"scheduling-1","message":"reconcile tick start batch=2026-10-23T02:00:00 processed=0"}
{"@timestamp":"2026-10-23T02:01:30.004+07:00","level":"INFO","logger":"vn.pay.reconcile.ReconcileJob","thread":"scheduling-1","message":"reconcile tick done batch=2026-10-23T02:00:00 processed=5000 elapsed=90003ms"}
{"@timestamp":"2026-10-23T02:15:00.001+07:00","level":"WARN","logger":"vn.pay.reconcile.EmailDigestJob","thread":"scheduling-1","message":"email digest delayed, last run was 15min ago (expected 5min)"}`
    }
  ],
  questions: [
    'Vì sao job đối soát chạy mỗi ~90s thay vì mỗi 60s dù cấu hình {{fixedRate=60000}}?',
    'Job gửi email bị dồn và trễ 15 phút có liên quan không?',
    'Bạn sửa thế nào để job chạy đúng lịch, không dồn việc, và không chạy trùng khi có nhiều pod?'
  ],
  hints: [
    'Spring mặc định tạo TaskScheduler với **một thread** (pool size = 1). fixedRate lên lịch lần chạy tiếp theo sau khi lần trước **kết thúc** nếu job dài hơn chu kỳ.',
    'Nhìn log: mỗi tick mất ~90s trong khi chu kỳ 60s → các lần chạy nối tiếp, trễ dần.',
    'Với nhiều pod, mỗi pod đều có scheduler → job chạy trùng. Cần ShedLock hoặc Quartz với DB lock để chỉ một pod chạy.'
  ],
  answer: `**Tóm tắt:** Spring Boot mặc định tạo TaskScheduler với **một thread duy nhất**. Khi job đối soát mất 90s mà fixedRate chỉ 60s, Spring không chạy song song: lần chạy sau xếp hàng chờ, các lần chạy trễ dần; mọi job khác dùng cùng scheduler (email digest) cũng bị chặn. Đây là lỗi cấu hình scheduler, không phải lỗi nghiệp vụ.

### Nguyên nhân gốc

Spring Boot auto-config TaskScheduler với pool size = 1. {{@Scheduled(fixedRate = 60000)}} nghĩa là "cố gắng chạy mỗi 60s", nhưng nếu lần trước chưa xong thì Spring **không** kích hoạt lần sau cho đến khi lần trước kết thúc. Kết quả: chu kỳ thực = max(60s, thời gian job) = 90s, và trễ tích lũy.

### Dẫn chứng

- Thread dump: chỉ có {{scheduling-1}} RUNNABLE tại {{ReconcileJob.run}}; scheduler chỉ có 1 worker.
- Log: tick đầu 02:00–02:01:30 (90s), tick tiếp 02:01:30–02:03:00 (90s).
- Log 02:15: {{email digest delayed, last run was 15min ago}} — job khác bị chặn.

### Cách sửa

**1. Tăng pool size scheduler:** spring.task.scheduling.pool.size=4

**2. Chuyển fixedRate → fixedDelay:** @Scheduled(fixedDelay = 60000)

**3. Dùng ShedLock với nhiều pod:** @SchedulerLock(name = "reconcile", lockAtMostFor = "PT2M")

**4. Chia nhỏ lô xử lý.**

### Phòng ngừa

- Bật metric thời gian chạy job; alert khi job chạy > 80% chu kỳ.
- Review code scheduling; test nhiều pod.

> Senior tip: fixedRate và fixedDelay thường bị nhầm. fixedRate = "mỗi X giây tính từ lúc bắt đầu lần trước"; fixedDelay = "X giây sau khi lần trước kết thúc". Nếu job thường xuyên dài hơn chu kỳ, đó là dấu hiệu job cần chia nhỏ. ShedLock là giải pháp đơn giản nhất — nhớ set lockAtMostFor lớn hơn thời gian job tối đa.`,
  rubric: [
    'Chỉ ra TaskScheduler mặc định 1 thread và fixedRate không chạy song song khi job dài hơn chu kỳ.',
    'Giải thích job email bị dồn/trễ do cùng scheduler một thread.',
    'Đề xuất tăng pool size, chuyển fixedRate → fixedDelay, dùng ShedLock với nhiều pod, chia nhỏ lô.',
    'Nêu phòng ngừa: metric thời gian job, review code scheduling, test nhiều pod.'
  ],
  tags: ['scheduled', 'taskscheduler', 'fixedRate', 'fixedDelay', 'shedlock', 'concurrency']
},
{
  id: 'lab-thread-033',
  category: 'thread',
  title: 'Log đồng bộ: nhiều http-nio BLOCKED tại OutputStreamAppender cùng lock',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN API** (Spring Boot 3.4, Java 21, Logback) xử lý ~800 req/s. Logger root level INFO, appender ghi ra file qua {{FileAppender}} (không async). Mỗi request log ~12 dòng INFO. CPU pod ~30%, p99 latency 45ms trước sự cố.

**Triệu chứng:** Sau khi bật log chi tiết DEBUG cho package {{vn.pay}}, throughput giảm từ 800 req/s xuống **~120 req/s**, p99 từ 45ms lên **1.2s**, CPU pod chỉ ~25%. Thread dump cho thấy phần lớn http-nio thread {{WAITING (parking)}} tại {{ch.qos.logback.core.OutputStreamAppender.writeBytes}} khi {{ReentrantLock.lock}} chờ cùng một khoá {{streamWriteLock}}.

**Dữ liệu thu thập:** Thread dump lúc sự cố và log JSON.`,
  artifacts: [
    {
      name: 'jstack-logback.txt',
      lang: 'text',
      content: `2026-10-23 03:42:11
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"http-nio-8080-exec-12" #73 [41201] prio=5 os_prio=0 cpu=1820.44ms elapsed=1840.10s tid=0x00007f5b901a2000 nid=41201 waiting on condition  [0x00007f5b8f7f6000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x000000076c1a2b30> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)
        at java.util.concurrent.locks.LockSupport.park(java.base@21.0.4/LockSupport.java:371)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer.parkAndCheckInterrupt(java.base@21.0.4/AbstractQueuedSynchronizer.java:2264)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer.acquireQueued(java.base@21.0.4/AbstractQueuedSynchronizer.java:2440)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer.acquire(java.base@21.0.4/AbstractQueuedSynchronizer.java:2705)
        at java.util.concurrent.locks.ReentrantLock.lock(ReentrantLock.java:325)
        at ch.qos.logback.core.OutputStreamAppender.writeBytes(OutputStreamAppender.java:210)
        at ch.qos.logback.core.OutputStreamAppender.subAppend(OutputStreamAppender.java:228)
        at ch.qos.logback.core.OutputStreamAppender.append(OutputStreamAppender.java:102)
        at ch.qos.logback.core.UnsynchronizedAppenderBase.doAppend(UnsynchronizedAppenderBase.java:84)

"http-nio-8080-exec-3" #64 [41180] prio=5 os_prio=0 cpu=1902.11ms elapsed=1841.20s tid=0x00007f5b90194000 nid=41180 runnable  [0x00007f5b8f5f4000]
   java.lang.Thread.State: RUNNABLE
        at java.io.FileOutputStream.writeBytes(java.base@21.0.4/Native Method)
        at java.io.FileOutputStream.write(java.base@21.0.4/FileOutputStream.java:365)
        at ch.qos.logback.core.OutputStreamAppender.writeByteArrayToOutputStreamWithPossibleFlush(OutputStreamAppender.java:239)
        at ch.qos.logback.core.OutputStreamAppender.writeBytes(OutputStreamAppender.java:210)
        - locked <0x000000076c1a2b30> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)
        at ch.qos.logback.core.OutputStreamAppender.subAppend(OutputStreamAppender.java:228)
        at ch.qos.logback.core.OutputStreamAppender.append(OutputStreamAppender.java:102)
        at ch.qos.logback.core.UnsynchronizedAppenderBase.doAppend(UnsynchronizedAppenderBase.java:84)

JNI global refs: 42, weak refs: 0`
    },
    {
      name: 'api-pod.log',
      lang: 'text',
      content: `{"@timestamp":"2026-10-23T03:40:00.001+07:00","level":"INFO","logger":"vn.pay.api.PaymentController","thread":"http-nio-8080-exec-3","message":"handle order=OD-10001"}
{"@timestamp":"2026-10-23T03:40:15.001+07:00","level":"WARN","logger":"vn.pay.api.ops.LatencyReporter","thread":"scheduling-1","message":"p99 latency=1200ms throughput=120rps (baseline 800rps)"}`
    }
  ],
  questions: [
    'Vì sao throughput giảm từ 800 xuống 120 req/s dù CPU chỉ ~25%?',
    'Tại sao bật DEBUG cho package vn.pay lại làm tình hình tệ hơn?',
    'Bạn sửa thế nào để log không còn là nút thắt và vẫn giữ đủ thông tin để điều tra?'
  ],
  hints: [
    'FileAppender (OutputStreamAppender) dùng một khoá {{ReentrantLock}} ({{streamWriteLock}}) duy nhất cho toàn bộ appender; mọi thread log phải chờ khoá đó.',
    'Thread exec-3 đang RUNNABLE tại {{FileOutputStream.writeBytes}} và giữ khoá <0x000000076c1a2b30> (một {{ReentrantLock$NonfairSync}}); exec-12 {{WAITING (parking)}} chờ cùng khoá.',
    'Bật DEBUG tăng số dòng log mỗi request → contention lock + syscall I/O tăng mạnh. AsyncAppender đẩy việc ghi file sang thread riêng.'
  ],
  answer: `**Tóm tắt:** Logback FileAppender dùng **một khoá {{ReentrantLock}} ({{streamWriteLock}}) duy nhất** cho toàn bộ appender. Khi bật DEBUG, mỗi request sinh nhiều dòng log, mỗi dòng phải lấy khoá và ghi file đồng bộ → các http-nio thread xếp hàng chờ khoá, throughput sụt dù CPU thấp. Sửa gốc là dùng AsyncAppender và giảm log.

### Nguyên nhân gốc

{{OutputStreamAppender.subAppend}} mã hoá event (bước này **ngoài** khoá) rồi gọi {{writeBytes}}; chính {{writeBytes}} mới {{streamWriteLock.lock()}} → ghi bytes xuống {{FileOutputStream}} → {{flush}} → {{unlock()}}. Vì khoá là một {{ReentrantLock}} dùng chung cho cả appender, **chỉ một thread ghi file cùng lúc**. Khi bật DEBUG, số dòng log mỗi request tăng, và mỗi dòng đi qua cùng khoá + syscall write. Kết quả: khoá trở thành nút thắt serial.

CPU thấp vì thread đang chờ khoá ở trạng thái {{WAITING (parking)}} (park trong hàng đợi của {{ReentrantLock}}) không tiêu CPU.

### Dẫn chứng

- Thread dump: {{exec-3}} RUNNABLE tại {{FileOutputStream.writeBytes}} giữ khoá {{<0x000000076c1a2b30>}} ({{ReentrantLock$NonfairSync}}); {{exec-12}} {{WAITING (parking)}} tại {{ReentrantLock.lock}} ← {{writeBytes}} chờ cùng khoá.
- Log: p99 latency từ 45ms lên 1200ms, throughput từ 800 xuống 120 rps.

### Cách sửa

**1. Dùng AsyncAppender (Logback):** queueSize 1024, worker thread riêng.

**2. Giảm log: tắt DEBUG sau khi điều tra; production root INFO.**

**3. Giảm số dòng log mỗi request: structured logging JSON; MDC; tránh log ở hot path.**

**4. Tối ưu FileAppender: buffer lớn; immediateFlush=false.**

### Phòng ngừa

- Alert theo throughput/p99 và số thread BLOCKED tại appender.
- Review code: không log DEBUG/INFO trong hot path.
- Test tải với log level DEBUG trước khi lên production.

> Senior tip: "CPU thấp nhưng throughput sụt" là dấu hiệu contention lock hoặc I/O blocking. Khi thấy http-nio thread {{WAITING (parking)}} tại {{ReentrantLock.lock}} trong appender, đừng nghĩ "tăng thread pool" — tăng thread chỉ tăng contention. Giải pháp là async logging + giảm số dòng log.`,
  rubric: [
    'Chỉ ra khoá ReentrantLock (streamWriteLock) duy nhất của OutputStreamAppender (<0x000000076c1a2b30>) và thread giữ khoá cùng các thread WAITING (parking) chờ.',
    'Giải thích bật DEBUG tăng số dòng log → contention lock + syscall I/O → throughput sụt dù CPU thấp.',
    'Đề xuất AsyncAppender, giảm log, immediateFlush=false, buffer lớn.',
    'Nêu phòng ngừa: alert throughput/p99, review log hot path, test tải với DEBUG.'
  ],
  tags: ['logging', 'logback', 'async-appender', 'lock-contention', 'performance']
},
{
  id: 'lab-thread-034',
  category: 'thread',
  title: 'parallelStream gọi HTTP trong @Transactional: commonPool nghẽn kéo theo Hikari cạn',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN Order** (Spring Boot 3.4, Java 21, pod 8 vCPU, Tomcat 200 thread, Hikari {{maximum-pool-size=20}}, PostgreSQL 15) có endpoint {{POST /orders/quote}} tính giá cuối cho đơn. Để "chạy song song cho nhanh", {{QuoteService.quote}} vừa được đánh dấu {{@Transactional}} (mở transaction, mượn 1 connection từ Hikari), vừa gọi ba dịch vụ ngoài (thuế, phí ship, tồn kho) bằng {{items.parallelStream().map(it -> enrich(it))}}. Mỗi lần gọi là một HTTP đồng bộ ~230–260ms.

**Triệu chứng:** Ngày thường (~80 req/s) p99 ~340ms. Lúc **14:05 ngày 20/11/2026** tải lên ~300 req/s, {{/orders/quote}} trả **504 sau 30 giây**, p99 vọt lên **18 giây**. CPU pod chỉ **12%**, ba dịch vụ ngoài đều khỏe (p99 < 260ms), DB ~15% CPU, không exception ngoài {{SQLTransientConnectionException}}. Metric lúc 14:08: {{commonPool active=7 idle=0}}, {{hikaricp active=20 idle=0 pending=64}}. Restart pod hết, đợt tải sau tái diễn.

**Dữ liệu thu thập:** {{jcmd 1 Thread.print}} lúc 14:08:30, metric Prometheus (commonPool + Hikari + downstream), và đoạn code {{QuoteService}}.`,
  artifacts: [
    {
      name: 'jstack-order-quote-14-08.txt',
      lang: 'text',
      content: `2026-11-20 14:08:30
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"ForkJoinPool.commonPool-worker-1" #22 daemon prio=5 os_prio=0 cpu=8120.44ms elapsed=18320.44s tid=0x00007f1a901f4800 nid=0x5e runnable  [0x00007f1a74cfd000]
   java.lang.Thread.State: RUNNABLE
        at sun.nio.ch.Net.poll(java.base@21.0.4/Native Method)
        at sun.nio.ch.NioSocketImpl.park(java.base@21.0.4/NioSocketImpl.java:191)
        at sun.nio.ch.NioSocketImpl.timedRead(java.base@21.0.4/NioSocketImpl.java:280)
        at sun.nio.ch.NioSocketImpl.implRead(java.base@21.0.4/NioSocketImpl.java:304)
        at java.net.Socket$SocketInputStream.read(java.base@21.0.4/Socket.java:1099)
        at org.apache.hc.core5.http.impl.io.SessionInputBufferImpl.fillBuffer(SessionInputBufferImpl.java:149)
        at org.apache.hc.client5.http.impl.classic.InternalHttpClient.doExecute(InternalHttpClient.java:174)
        at vn.pay.order.TaxClient.fetch(TaxClient.java:41)
        at vn.pay.order.QuoteService.lambda$quote$0(QuoteService.java:56)
        at java.util.stream.ReferencePipeline$3$1.accept(java.base@21.0.4/ReferencePipeline.java:197)
        at java.util.concurrent.ForkJoinPool$WorkQueue.runTask(java.base@21.0.4/ForkJoinPool.java:1608)
        at java.util.concurrent.ForkJoinPool.runWorker(java.base@21.0.4/ForkJoinPool.java:1622)
        at java.util.concurrent.ForkJoinWorkerThread.run(java.base@21.0.4/ForkJoinWorkerThread.java:188)

"ForkJoinPool.commonPool-worker-2" #23 daemon prio=5 os_prio=0 cpu=7990.10ms elapsed=18320.44s tid=0x00007f1a901f6800 nid=0x5f runnable  [0x00007f1a74bfc000]
   java.lang.Thread.State: RUNNABLE
        at sun.nio.ch.Net.poll(java.base@21.0.4/Native Method)
        at sun.nio.ch.NioSocketImpl.timedRead(java.base@21.0.4/NioSocketImpl.java:280)
        at java.net.Socket$SocketInputStream.read(java.base@21.0.4/Socket.java:1099)
        at org.apache.hc.client5.http.impl.classic.InternalHttpClient.doExecute(InternalHttpClient.java:174)
        at vn.pay.order.ShippingClient.fetch(ShippingClient.java:39)
        at vn.pay.order.QuoteService.lambda$quote$1(QuoteService.java:56)
        at java.util.concurrent.ForkJoinPool.runWorker(java.base@21.0.4/ForkJoinPool.java:1622)
        at java.util.concurrent.ForkJoinWorkerThread.run(java.base@21.0.4/ForkJoinWorkerThread.java:188)

# worker-3..worker-7: TẤT CẢ RUNNABLE tại Net.poll, đang gọi InventoryClient.fetch / TaxClient.fetch / ShippingClient.fetch
# Tổng: 7 worker commonPool (parallelism = availableProcessors - 1 = 7), KHÔNG worker nào rảnh.

"http-nio-8080-exec-12" #48 daemon prio=5 os_prio=0 cpu=120.44ms elapsed=412.10s tid=0x00007f1a90200000 nid=0x2001 waiting on condition  [0x00007f1a7b0f6000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x000000076b1e2210> (a java.util.concurrent.ForkJoinPool)
        at java.util.concurrent.ForkJoinPool.awaitQuiescence(ForkJoinPool.java:2903)
        at java.util.stream.ReferencePipeline.collect(ReferencePipeline.java:686)
        at vn.pay.order.QuoteService.quote(QuoteService.java:57)
        at vn.pay.order.QuoteController.quote(QuoteController.java:33)
        at org.springframework.transaction.interceptor.TransactionInterceptor.invoke(TransactionInterceptor.java:119)
        at org.apache.catalina.core.ApplicationFilterChain.internalDoFilter(ApplicationFilterChain.java:195)

"http-nio-8080-exec-31" #67 daemon prio=5 os_prio=0 cpu=98.20ms elapsed=410.88s tid=0x00007f1a90210000 nid=0x2002 waiting on condition  [0x00007f1a7c0f7000]
   java.lang.Thread.State: TIMED_WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x000000071a2c3f10> (a java.util.concurrent.SynchronousQueue$Transferer)
        at java.util.concurrent.LinkedTransferQueue$DualNode.await(java.base@21.0.4/LinkedTransferQueue.java:458)
        at com.zaxxer.hikari.util.ConcurrentBag.borrow(ConcurrentBag.java:159)
        at com.zaxxer.hikari.pool.HikariPool.getConnection(HikariPool.java:162)
        at org.hibernate.engine.jdbc.connections.internal.DatasourceConnectionProviderImpl.getConnection(DatasourceConnectionProviderImpl.java:126)
        at org.springframework.orm.jpa.JpaTransactionManager.doBegin(JpaTransactionManager.java:420)
        at vn.pay.order.QuoteService.quote(QuoteService.java:55)
        at vn.pay.order.QuoteController.quote(QuoteController.java:33)

# Ghi chú on-call:
#   grep -c 'ForkJoinPool.commonPool-worker' -> 7 (tất cả Net.poll)
#   grep -c 'awaitQuiescence' -> 41 (41 thread Tomcat đang chờ commonPool, đang GIỮ connection)
#   grep -c 'ConcurrentBag.borrow' -> 64 (64 thread chờ mượn connection)
#   downstream p99 < 260ms; DB CPU ~15%; CPU pod 12%`
    },
    {
      name: 'metrics-14h.txt',
      lang: 'text',
      content: `# Pod order-7d9f (8 vCPU), 2026-11-20
# java.version=21.0.4  availableProcessors=8  -> commonPool parallelism = 7
# Hikari maximum-pool-size=20, connection-timeout=30000ms, Tomcat max-threads=200

# 13:50-14:00 baseline (~80 req/s)
  /orders/quote p50=190ms p95=300ms p99=340ms
  commonPool active=3 idle=4 ; Hikari active=6 idle=14 pending=0 ; CPU=28%

# 14:05-14:10 peak (~300 req/s)
  /orders/quote p50=4200ms p95=15000ms p99=18000ms
  commonPool active=7 idle=0 queued=0
  Hikari active=20 idle=0 pending=64 ; timeout_total=17
  CPU=12% ; loadavg=0.6

# downstream (cùng khung 14:05-14:10, đều khỏe)
  tax-service       p99=240ms  2xx=99.9%
  shipping-service  p99=260ms  2xx=99.9%
  inventory-service p99=230ms  2xx=99.8%

# Suy ra: mỗi request giữ 1 connection suốt lúc chờ commonPool (~250ms + xếp hàng).
# 41 thread giữ connection + 64 thread chờ => pool 20 cạn, pending phình.`
    },
    {
      name: 'QuoteService.java',
      lang: 'java',
      content: `@Service
public class QuoteService {                                   // dòng 48
    private final OrderRepository orderRepo;
    private final TaxClient taxClient;                        // HTTP ~240ms
    private final ShippingClient shippingClient;              // HTTP ~260ms
    private final InventoryClient inventoryClient;            // HTTP ~230ms

    @Transactional                                            // BUG 1: mở tx + giữ connection
    public Quote quote(OrderRequest req) {                    // dòng 50
        Order o = orderRepo.save(req.toEntity());             // dòng 55: mượn connection C1
        // BUG 2: parallelStream dùng ForkJoinPool.commonPool cho I/O blocking
        List<Enriched> items = o.items().parallelStream()     // dòng 56
            .map(it -> enrich(it))                            // gọi HTTP blocking
            .toList();
        return Quote.of(o, items);                            // dòng 57: collect -> awaitQuiescence
    }

    private Enriched enrich(Item it) {                        // chạy trên commonPool
        Tax t = taxClient.fetch(it);                          // Net.poll ~240ms
        Ship s = shippingClient.fetch(it);                    // Net.poll ~260ms
        Stock k = inventoryClient.fetch(it);                  // Net.poll ~230ms
        return Enriched.of(it, t, s, k);
    }
}`
    }
  ],
  questions: [
    'Vì sao CPU chỉ 12%, downstream và DB đều khỏe mà {{/orders/quote}} vẫn 504? Chỉ ra HAI tài nguyên bị cạn cùng lúc và dẫn chứng từ dump.',
    'Giải thích vì sao {{@Transactional}} làm sự cố nặng hơn: thread Tomcat chờ commonPool trong {{awaitQuiescence}} thì connection có bị giữ không? Tính bằng Little\'s law vì sao pool 20 cạn.',
    'Sửa thế nào (ngắn hạn, dài hạn) để vừa bỏ nghẽn commonPool vừa không giữ connection qua I/O? Nêu trade-off của từng cách.'
  ],
  hints: [
    'Đọc {{QuoteService.java}}: {{parallelStream()}} chạy trên pool nào? {{@Transactional}} khiến connection được mượn ở dòng 55 và trả ở đâu? Trong lúc {{awaitQuiescence}} (dòng 57) connection có bị trả về pool không?',
    'Trong dump, {{http-nio-8080-exec-12}} {{WAITING}} tại {{awaitQuiescence}} (đang giữ connection), còn {{exec-31}} {{TIMED_WAITING}} tại {{ConcurrentBag.borrow}} (đang chờ connection). 41 + 64 thread so với pool 20 — tính thử xem cạn từ request thứ mấy.',
    'commonPool có 7 worker, mỗi tác vụ I/O ~250ms → tối đa ~28 tác vụ/giây; mỗi request cần nhiều tác vụ → trần throughput rất thấp. Sửa: bỏ {{parallelStream}} cho I/O, dùng executor riêng; và đưa I/O ra NGOÀI transaction.'
  ],
  answer: `**Tóm tắt:** Hai lỗi chồng nhau. (1) {{parallelStream()}} và (2) việc bọc {{@Transactional}} quanh cả hàm. {{parallelStream}} chạy trên {{ForkJoinPool.commonPool}} (7 worker trên 8 vCPU) nhưng lại dùng để gọi HTTP blocking ~250ms, nên cả 7 worker kẹt ở {{Net.poll}}. (2) Vì {{@Transactional}}, thread Tomcat phải **giữ một connection Hikari** suốt thời gian chờ commonPool trong {{awaitQuiescence}}. Kết quả: commonPool nghẽn **kéo theo** Hikari cạn (41 thread giữ connection + 64 thread chờ, pool chỉ 20). CPU 12%, downstream/DB đều rảnh — nút thắt là hai pool bị chiếm, không phải tài nguyên tính toán.

### Thuật ngữ nền (đọc trước)

- **{{ForkJoinPool.commonPool}}:** bể thread dùng chung toàn JVM, mặc định {{số CPU - 1}} worker (8 vCPU → 7). {{parallelStream()}} và {{CompletableFuture.supplyAsync}} không truyền executor đều dùng nó. Nó sinh ra cho tác vụ **CPU-bound ngắn**, không cho I/O chờ mạng.
- **{{parallelStream}}:** biến stream thành song song, chia phần tử cho các worker commonPool. Với I/O blocking, worker bị giữ nguyên cho tới khi mạng trả lời.
- **{{awaitQuiescence}}:** khi thread gọi {{collect()}} trên parallel stream, nó **chờ** cho tới khi mọi tác vụ của stream (chạy trên commonPool) hoàn tất. Thread này bị park trong lúc chờ.
- **{{@Transactional}} + connection:** Spring mượn 1 connection từ Hikari lúc bắt đầu transaction và chỉ trả khi commit/rollback. Suốt thời gian method chạy (kể cả lúc chờ I/O), connection bị đánh dấu {{active}}.
- **{{ConcurrentBag.borrow}} / {{SynchronousQueue}}:** cấu trúc nội bộ Hikari; khi hết connection rảnh, thread park ở đây chờ tới {{connection-timeout}} (30s) rồi ném {{SQLTransientConnectionException}}.

### Nguyên nhân gốc

~~~java
@Transactional                                  // mượn connection C1 NGAY, giữ tới hết hàm
public Quote quote(OrderRequest req) {        // dòng 50
    Order o = orderRepo.save(req.toEntity()); // dòng 55: C1 active
    List<Enriched> items = o.items()
        .parallelStream()                     // dòng 56: chạy trên commonPool (7 worker)
        .map(it -> enrich(it))                // HTTP blocking ~250ms mỗi lần
        .toList();                            // dòng 57: collect -> awaitQuiescence (chờ commonPool)
    return Quote.of(o, items);                // C1 VẪN bị giữ suốt lúc chờ
}                                             // commit + trả C1
~~~

Chuỗi nhân quả:

1. 7 worker commonPool đều bận gọi HTTP (mỗi lần ~250ms). Trần của commonPool ≈ {{7 / 0,25}} ≈ **28 tác vụ I/O/giây**. Mỗi request cần nhiều tác vụ (3 dịch vụ × số item), nên nhu cầu vượt xa 28 → hàng đợi ở commonPool phình, {{awaitQuiescence}} kéo dài.
2. Trong lúc {{awaitQuiescence}}, thread Tomcat **không trả connection C1**. Mỗi request đang chạy giữ đúng 1 connection.
3. Số connection bị giữ ≈ số request đang kẹt ở {{awaitQuiescence}}. Khi con số này chạm 20 (pool), request mới gọi {{getConnection}} phải park ở {{ConcurrentBag.borrow}} chờ 30s → 504. Little's law: connection cần = TPS × thời gian giữ; thời gian giữ bị đẩy từ ~30ms lên hàng giây vì chờ commonPool, nên chỉ cần ~7–10 request đồng thời là cạn pool 20 (thực tế 41 giữ + 64 chờ vì hàng đợi đã phình).

Điểm mấu chốt: **I/O nằm trong transaction** + **I/O nằm trên commonPool**. Hai lỗi này khuếch đại lẫn nhau: commonPool chậm làm transaction dài, transaction dài làm cạn connection.

### Dẫn chứng

- Dump: 7 thread {{ForkJoinPool.commonPool-worker-1..7}} đều {{RUNNABLE}} tại {{sun.nio.ch.Net.poll}} ← {{TaxClient.fetch}} / {{ShippingClient.fetch}} / {{InventoryClient.fetch}} ← {{QuoteService.lambda$quote$0/1}} (dòng 56). Không worker nào rảnh.
- {{http-nio-8080-exec-12}} {{WAITING (parking)}} tại {{ForkJoinPool.awaitQuiescence}} ← {{ReferencePipeline.collect}} ← {{QuoteService.quote(QuoteService.java:57)}} ← {{TransactionInterceptor.invoke}}: đang chờ commonPool **trong transaction** → đang giữ connection.
- {{http-nio-8080-exec-31}} {{TIMED_WAITING}} tại {{ConcurrentBag.borrow}} ← {{HikariPool.getConnection}} ← {{JpaTransactionManager.doBegin}} ← {{QuoteService.quote(QuoteService.java:55)}}: đang chờ mượn connection.
- Metric: {{commonPool active=7 idle=0}}, {{hikaricp active=20 idle=0 pending=64}}, {{timeout_total=17}}. Downstream p99 < 260ms, DB ~15%, CPU 12% → loại trừ giả thuyết "downstream chậm" hay "DB nghẽn".
- {{grep -c awaitQuiescence}} = 41, {{grep -c ConcurrentBag.borrow}} = 64 → khớp bức tranh hai pool cùng cạn.

### Cách sửa

**Ngắn hạn (30 phút, khôi phục SLA):**
1. Gỡ {{@Transactional}} khỏi {{quote}} (hoặc thu hẹp chỉ quanh phần ghi DB). Không giữ connection qua I/O.
2. Tắt {{parallelStream}} trong {{enrich}}: đổi sang gọi tuần tự tạm thời, hoặc chuyển sang executor I/O riêng (xem dưới). Mất song song nhưng hết kẹt.
3. Đặt timeout HTTP ngắn (connect 500ms, read 2s) cho cả ba client để một downstream chậm không giữ worker mãi.
4. Restart pod để xả các thread đang kẹt sau khi đã chặn nguồn.

**Dài hạn (sprint):**

Tách I/O khỏi transaction và khỏi commonPool:

~~~java
// B1: transaction CHỈ quanh phần ghi DB, KHÔNG gọi mạng
@Transactional
public Order saveOrder(OrderRequest req) {
    return orderRepo.save(req.toEntity());     // commit + trả connection ngay
}

// B2: I/O chạy trên executor RIÊNG, có giới hạn + timeout, ngoài transaction
private final ExecutorService ioPool = new ThreadPoolExecutor(
    32, 64, 60, TimeUnit.SECONDS,
    new ArrayBlockingQueue<>(500),
    new ThreadPoolExecutor.CallerRunsPolicy());   // back-pressure thay vì phình vô hạn

public Quote quote(OrderRequest req) {
    Order o = saveOrder(req);                  // connection đã trả
    List<CompletableFuture<Enriched>> fs = o.items().stream()
        .map(it -> CompletableFuture.supplyAsync(() -> enrich(it), ioPool))
        .toList();
    List<Enriched> items = fs.stream()
        .map(f -> f.get(2, TimeUnit.SECONDS))  // timeout từng task
        .toList();
    return Quote.of(o, items);
}
~~~

Nếu lên Java 21 và muốn giữ code blocking, có thể dùng {{Executors.newVirtualThreadPerTaskExecutor()}} cho I/O (virtual thread nhường carrier khi chờ mạng), nhưng **vẫn phải** giới hạn đồng thời tới downstream bằng {{Semaphore}} và **vẫn không** bọc {{@Transactional}} quanh I/O.

| Cách | Hết nghẽn commonPool? | Hết giữ connection? | Khi nào |
|---|---|---|---|
| Bỏ parallelStream, gọi tuần tự | Có | Chưa (nếu còn @Transactional) | Hotfix nhanh |
| Executor I/O riêng + timeout | Có | Có (nếu I/O ngoài tx) | Java 8–17, blocking client |
| Virtual thread executor + Semaphore | Có | Có | Java 21+, I/O-bound |
| WebClient/reactive | Có | Có | Hệ reactive, throughput cao |

### Phòng ngừa

- Quy tắc review: **không {{@Transactional}} bao quanh HTTP/Kafka/S3**; **không {{parallelStream}}/commonPool cho blocking I/O**. Mọi {{supplyAsync}} phải truyền executor.
- Alert theo **hai** metric cùng lúc: {{hikaricp_connections_pending > 0}} kéo dài và {{ForkJoinPool.commonPool}} active == parallelism; thêm SLO p99 cho {{/orders/quote}}.
- Test tải với downstream giả lập chậm (WireMock/Toxiproxy) để thấy cả hai pool cạn trước production.
- Grep CI: {{CompletableFuture.supplyAsync(}} thiếu tham số executor; {{parallelStream}} trong package có client HTTP.

### Ví dụ đời thực

Một đợt flash sale 300 req/s: commonPool 7 worker kẹt ở HTTP khiến {{awaitQuiescence}} kéo dài; 41 request giữ connection, 64 request chờ, pool 20 cạn, {{timeout_total}} tăng 17 trong 5 phút, p99 18s. Gỡ {{@Transactional}} + chuyển sang executor I/O riêng: connection chỉ giữ ~30ms, p99 về ~360ms, CPU vẫn thấp vì nút thắt không phải CPU.

### Trả lời mẫu khi phỏng vấn

"Endpoint của tôi dùng parallelStream để gọi ba dịch vụ, nhưng commonPool chỉ có 7 worker và mỗi lần gọi là I/O blocking 250ms, nên cả 7 worker kẹt ở socket read. Tệ hơn, hàm lại bọc @Transactional, nên thread Tomcat giữ một connection Hikari suốt lúc chờ commonPool trong awaitQuiescence. Hai pool cạn cùng lúc: 41 thread giữ connection, 64 thread chờ, pool 20 cạn, p99 18 giây dù CPU chỉ 12% và downstream vẫn khỏe. Tôi sửa bằng cách bỏ parallelStream cho I/O, chuyển sang executor riêng có timeout, và quan trọng nhất là đưa I/O ra ngoài transaction để connection không bị giữ qua mạng."

> Senior tip: Khi thấy CPU thấp + nhiều pool cùng cạn, đừng chỉ nhìn một pool. Ở đây commonPool và Hikari cạn **vì nhau**: I/O trên commonPool làm transaction dài, transaction dài làm cạn connection. Câu hỏi review số một: "đoạn này có giữ connection trong lúc chờ I/O không, và I/O có chạy trên pool dùng chung không?". Một mẹo đọc dump: đếm thread ở {{awaitQuiescence}} (đang giữ tài nguyên) và ở {{ConcurrentBag.borrow}} (đang chờ tài nguyên) — tỉ lệ giữa chúng cho biết mức độ lan truyền nghẽn.`,
  rubric: [
    'Chỉ ra HAI tài nguyên cạn: 7 worker commonPool RUNNABLE tại Net.poll (parallelStream dòng 56) và Hikari active=20 pending=64; giải thích @Transactional giữ connection trong awaitQuiescence (exec-12 WAITING tại dòng 57) còn exec-31 chờ connection tại ConcurrentBag.borrow.',
    'Giải thích vì sao CPU 12%/downstream khỏe/DB rảnh mà vẫn 504 (nút thắt là hai pool, không phải tính toán), và tính Little\'s law: thời gian giữ connection bị đẩy lên hàng giây nên pool 20 cạn.',
    'Đề xuất sửa: bỏ parallelStream cho I/O (executor riêng có bound + timeout, hoặc virtual thread + Semaphore) VÀ đưa I/O ra ngoài @Transactional; nêu trade-off từng cách.',
    'Nêu phòng ngừa: quy tắc không I/O trong transaction/không I/O trên commonPool, alert đồng thời pending + commonPool active, test tải với downstream chậm.'
  ],
  tags: ['parallelstream', 'commonpool', 'completablefuture', 'transaction', 'hikaricp', 'blocking-io', 'starvation', 'jstack']
},
{
  id: 'lab-thread-035',
  category: 'thread',
  title: 'Deadlock AB-BA bằng ReentrantLock khi chuyển tiền: jstack vẫn bắt được qua ownable synchronizer',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN Wallet** (Spring Boot 3.4, Java 21, 4 pod) chuyển tiền nội bộ. Khác với bản cũ dùng {{synchronized}}, team vừa refactor {{AccountService.transfer}} sang {{ReentrantLock}} (mỗi ví một {{ReentrantLock}}, lấy từ {{ConcurrentHashMap<WalletId, ReentrantLock>}}) để "kiểm soát tốt hơn". Code vẫn khoá ví nguồn rồi ví đích theo đúng thứ tự tham số {{from → to}}.

**Triệu chứng:** Lúc **09:12 ngày 21/11/2026**, hai job chạy song song: {{transfer-1}} chuyển W1001 → W2001, {{transfer-2}} chuyển W2001 → W1001. Từ 09:12:05 cả hai treo, các request {{POST /transfer}} dùng cặp ví đó trả 504 sau 30 giây. CPU pod ~10%, không exception, Hikari còn connection rảnh (vì lock lấy trước khi mở transaction). Restart pod hết, ~2 giờ sau tái diễn ở cặp ví khác.

**Dữ liệu thu thập:** {{jcmd 1 Thread.print -l}} lúc 09:12:40 (chạy với {{ReentrantLock}} nên dump có mục ownable synchronizer), và đoạn code {{AccountService}}.`,
  artifacts: [
    {
      name: 'jstack-wallet-reentrant-09-12.txt',
      lang: 'text',
      content: `2026-11-21 09:12:40
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"transfer-1" #41 [0x1001] prio=5 os_prio=0 cpu=42.10ms elapsed=120.40s tid=0x00007f2c8c1a1000 nid=0x1001 waiting on condition  [0x00007f2c3d7f6000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x000000076ab2d0a0> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)
        at java.util.concurrent.locks.LockSupport.park(java.base@21.0.4/LockSupport.java:371)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer.acquire(java.base@21.0.4/AbstractQueuedSynchronizer.java:754)
        at java.util.concurrent.locks.ReentrantLock.lock(ReentrantLock.java:325)
        at vn.pay.wallet.AccountService.transfer(AccountService.java:52)
        - locked <0x000000076ab2d8f8> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)
        at vn.pay.wallet.TransferController.transfer(TransferController.java:30)

   Locked ownable synchronizers:
        - <0x000000076ab2d8f8> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)

"transfer-2" #42 [0x1002] prio=5 os_prio=0 cpu=39.80ms elapsed=120.38s tid=0x00007f2c8c1a2000 nid=0x1002 waiting on condition  [0x00007f2c3d8f7000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x000000076ab2d8f8> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)
        at java.util.concurrent.locks.LockSupport.park(java.base@21.0.4/LockSupport.java:371)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer.acquire(java.base@21.0.4/AbstractQueuedSynchronizer.java:754)
        at java.util.concurrent.locks.ReentrantLock.lock(ReentrantLock.java:325)
        at vn.pay.wallet.AccountService.transfer(AccountService.java:52)
        - locked <0x000000076ab2d0a0> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)
        at vn.pay.wallet.TransferController.transfer(TransferController.java:30)

   Locked ownable synchronizers:
        - <0x000000076ab2d0a0> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)

"http-nio-8080-exec-9" #58 daemon prio=5 os_prio=0 cpu=30.10ms elapsed=118.20s tid=0x00007f2c8c1a9000 nid=0x2003 waiting on condition  [0x00007f2c3daf8000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x000000076ab2d0a0> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)
        at java.util.concurrent.locks.ReentrantLock.lock(ReentrantLock.java:325)
        at vn.pay.wallet.AccountService.transfer(AccountService.java:52)
        at vn.pay.wallet.TransferController.transfer(TransferController.java:30)

   Locked ownable synchronizers:
        - None

JNI global refs: 38, weak refs: 0

Found one Java-level deadlock:
=============================
"transfer-1":
  waiting for ownable synchronizer <0x000000076ab2d0a0> (a java.util.concurrent.locks.ReentrantLock$NonfairSync),
  which is held by "transfer-2"

"transfer-2":
  waiting for ownable synchronizer <0x000000076ab2d8f8> (a java.util.concurrent.locks.ReentrantLock$NonfairSync),
  which is held by "transfer-1"

Java stack information for the threads listed above:
==================================================
"transfer-1":
        at vn.pay.wallet.AccountService.transfer(AccountService.java:52)
        - waiting to lock <0x000000076ab2d0a0> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)
        - locked <0x000000076ab2d8f8> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)
"transfer-2":
        at vn.pay.wallet.AccountService.transfer(AccountService.java:52)
        - waiting to lock <0x000000076ab2d8f8> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)
        - locked <0x000000076ab2d0a0> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)

Found 1 deadlock.`
    },
    {
      name: 'AccountService.java',
      lang: 'java',
      content: `package vn.pay.wallet;

import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.locks.ReentrantLock;

@Service
public class AccountService {                                       // dòng 40
    private final WalletRepository repo;
    // Mỗi ví một khoá riêng, lấy theo walletId
    private final ConcurrentHashMap<Long, ReentrantLock> locks = new ConcurrentHashMap<>();

    private ReentrantLock lockOf(long walletId) {                  // dòng 44
        return locks.computeIfAbsent(walletId, k -> new ReentrantLock());
    }

    // fromId, toId là tham số nghiệp vụ (ai chuyển cho ai) — KHÔNG sắp xếp
    public void transfer(long fromId, long toId, long amount) {    // dòng 48
        ReentrantLock from = lockOf(fromId);
        ReentrantLock to = lockOf(toId);
        from.lock();                                            // dòng 51: khoá ví nguồn
        to.lock();                                              // dòng 52: khoá ví đích (thứ tự tham số!)
        try {
            Wallet a = repo.find(fromId);
            Wallet b = repo.find(toId);
            a.debit(amount);
            b.credit(amount);
            repo.save(a);
            repo.save(b);
        } finally {
            to.unlock();                                        // dòng 63
            from.unlock();                                      // dòng 64
        }
    }
}`
    }
  ],
  questions: [
    'Vì sao {{transfer-1}} và {{transfer-2}} treo? Dẫn chứng bốn dòng {{- locked}} / {{- waiting to lock}} và mục {{Found one Java-level deadlock}} với hai địa chỉ khoá.',
    'Đây là {{ReentrantLock}} chứ không phải {{synchronized}} — vì sao jstack VẪN in {{Found one Java-level deadlock}}? Phân biệt "monitor" và "ownable synchronizer" trong phát hiện deadlock của HotSpot.',
    'Sửa thế nào cho đúng (khoá theo thứ tự id) và vì sao {{ReentrantLock}} có thêm lựa chọn {{tryLock(timeout)}} mà {{synchronized}} không có? Nêu cả bẫy khi dùng {{tryLock}} sai.'
  ],
  hints: [
    'Đọc hai thread {{transfer-1}} / {{transfer-2}}: mỗi thread {{- locked}} khoá nào và {{- waiting to lock}} khoá nào? Hai địa chỉ <0x000000076ab2d0a0> và <0x000000076ab2d8f8> có đảo ngược nhau không?',
    'Mục {{Found one Java-level deadlock}} liệt kê {{waiting for ownable synchronizer ... which is held by ...}}. {{ReentrantLock}} không phải monitor {{synchronized}}, nhưng HotSpot vẫn theo dõi chu trình chờ qua {{AbstractOwnableSynchronizer}} (lớp cha của {{ReentrantLock$NonfairSync}}).',
    'Thứ tự khoá đang phụ thuộc tham số {{from/to}}. Nếu luôn khoá ví có id nhỏ trước (sắp xếp {{min/max}}) thì đồ thị chờ thành DAG, không còn chu trình. {{ReentrantLock.tryLock(timeout)}} cho phép "không chờ vô hạn" — nhưng nếu lock được khoá 1 rồi {{tryLock}} khoá 2 thất bại mà quên {{unlock}} khoá 1 thì vẫn kẹt (rò rỉ khoá).'
  ],
  answer: `**Tóm tắt:** Deadlock AB-BA kinh điển, lần này bằng {{ReentrantLock}}. {{transfer-1}} (W1001 → W2001) giữ khoá W1001 {{<0x000000076ab2d8f8>}} và chờ khoá W2001 {{<0x000000076ab2d0a0>}}; {{transfer-2}} (W2001 → W1001) giữ khoá W2001 {{<0x000000076ab2d0a0>}} và chờ khoá W1001 {{<0x000000076ab2d8f8>}}. Hai thread giữ một khoá, chờ khoá của thread kia — hai địa chỉ đảo chiều giữa giữ và chờ, tạo chu trình deadlock. HotSpot **vẫn** in {{Found one Java-level deadlock}} vì {{ReentrantLock}} là **ownable synchronizer** (lớp cha {{AbstractOwnableSynchronizer}}) được JVM theo dõi. Sửa gốc: **khoá theo thứ tự id tăng dần** (min trước, max sau) để đồ thị chờ thành DAG.

### Hiểu từ gốc: monitor và ownable synchronizer

- **Monitor ({{synchronized}}):** "ổ khoá" gắn với object, do JVM quản lý. Khi hai thread chờ monitor của nhau theo vòng, HotSpot in {{waiting to lock monitor ...}}.
- **Ownable synchronizer ({{ReentrantLock}}, {{Semaphore}}, ...):** khoá do thư viện {{java.util.concurrent}} quản lý, nhưng vẫn ghi lại **chủ sở hữu** ({{exclusiveOwnerThread}}) qua lớp cha {{AbstractOwnableSynchronizer}}. HotSpot's deadlock detector ({{Threads::find_deadlocks}}) xét **cả hai** loại: nó dựng đồ thị "thread nào đang chờ tài nguyên của thread nào" từ monitor **và** ownable synchronizer, rồi tìm chu trình.
- Vì vậy {{ReentrantLock}} **không** "vô hình" với deadlock detector. Khác biệt là chữ in ra: monitor → {{waiting to lock monitor ... (object ..., a ...)}}; ownable synchronizer → {{waiting for ownable synchronizer <0x...> ... which is held by ...}}. Bản chất phát hiện giống nhau: tìm chu trình chờ.

### Nguyên nhân gốc

~~~java
public void transfer(long fromId, long toId, long amount) {   // dòng 48
    ReentrantLock from = lockOf(fromId);
    ReentrantLock to = lockOf(toId);
    from.lock();                                            // dòng 51: khoá ví nguồn
    to.lock();                                              // dòng 52: khoá ví đích
    try { /* ... trừ/cộng tiền ... */ }
    finally { to.unlock(); from.unlock(); }
}
~~~

Thứ tự khoá = thứ tự tham số {{from, to}}. Với hai job ngược chiều:

~~~text
transfer-1 (W1001 -> W2001)            transfer-2 (W2001 -> W1001)
-------------------------------------------------------------------
lock W1001 = 0x...d0a0 (được)          lock W2001 = 0x...d8f8 (được)
lock W2001 = 0x...d8f8 (CHỜ)  <------  lock W1001 = 0x...d0a0 (CHỜ)
                 \--> DEADLOCK <--/
mỗi thread giữ 1 khoá, chờ khoá do thread kia giữ
~~~

{{ReentrantLock}} mặc định là {{NonfairSync}} (không công bằng), nên thread mới tới có thể chen ngang; điều đó không ảnh hưởng deadlock, chỉ làm latency phân tán. JVM không tự phá deadlock: {{ReentrantLock.lock()}} không có timeout, hai thread nằm đó tới khi process chết.

### Dẫn chứng

- {{transfer-1}}: {{WAITING (parking)}}, {{- parking to wait for <0x000000076ab2d0a0>}}, {{- locked <0x000000076ab2d8f8>}}, tại {{AccountService.transfer(AccountService.java:52)}}; {{Locked ownable synchronizers: - <0x000000076ab2d8f8>}}.
- {{transfer-2}}: đối xứng — {{- locked <0x000000076ab2d0a0>}}, {{- waiting to lock <0x000000076ab2d8f8>}}; {{Locked ownable synchronizers: - <0x000000076ab2d0a0>}}.
- Mục {{Found one Java-level deadlock}}: {{transfer-1}} {{waiting for ownable synchronizer <0x...d0a0> ... held by transfer-2}}; {{transfer-2}} {{waiting for ownable synchronizer <0x...d8f8> ... held by transfer-1}}. Hai địa chỉ đảo đúng chiều giữ/chờ.
- {{http-nio-8080-exec-9}} cũng {{WAITING}} chờ {{<0x...d0a0>}} (đang xếp hàng vào ví W1001) — là nạn nhân, không phải bên trong chu trình.
- CPU thấp, Hikari rảnh: thread {{WAITING}} không tiêu CPU; lock lấy **trước** khi mở transaction nên không giữ connection. Nếu chỉ nhìn metric tài nguyên sẽ tưởng hệ thống rảnh.

### Cách sửa

**Ngắn hạn:** không kill thread (Java không hỗ trợ an toàn). Lưu dump làm bằng chứng, chặn hai job ngược chiều, rolling restart pod. Kiểm tra số dư các ví PENDING và đối soát/hoàn tiền nếu có bút toán dở.

**Sửa gốc — khoá theo thứ tự toàn cục (id tăng dần):**

~~~java
public void transfer(long fromId, long toId, long amount) {
    long first  = Math.min(fromId, toId);          // luôn khoá id nhỏ trước
    long second = Math.max(fromId, toId);
    ReentrantLock l1 = lockOf(first);
    ReentrantLock l2 = lockOf(second);
    l1.lock();
    l2.lock();
    try {
        Wallet from = repo.find(fromId);           // dùng fromId/toId gốc để tính
        Wallet to   = repo.find(toId);
        from.debit(amount);
        to.credit(amount);
        repo.save(from);
        repo.save(to);
    } finally {
        l2.unlock();
        l1.unlock();
    }
}
~~~

Đồ thị chờ trở thành DAG (mọi transaction khoá theo cùng một thứ tự) → không thể có chu trình.

**Lựa chọn khác (ReentrantLock có, synchronized không):**

~~~java
// tryLock có timeout: không chờ vô hạn, thất bại thì trả khoá 1 và bỏ
if (l1.tryLock(2, TimeUnit.SECONDS)) {
    try {
        if (l2.tryLock(2, TimeUnit.SECONDS)) {
            try { /* ... */ } finally { l2.unlock(); }
        } else {
            // KHÔNG quên: phải unlock l1 trước khi return
        }
    } finally {
        l1.unlock();                                // luôn nhả l1
    }
}
~~~

| Cách | Ưu | Nhược |
|---|---|---|
| Khoá theo thứ tự id | Đơn giản, triệt để | Phải áp dụng mọi nơi |
| {{tryLock(timeout)}} + nhả đúng | Fail fast, không treo | Code phức tạp, dễ quên unlock |
| Một khoá toàn cục | Không deadlock | Throughput sụt |
| Khoá ở DB ({{SELECT ... FOR UPDATE}} theo id) | Đúng đa pod | Tăng tải DB |
| Optimistic (version) + retry | Scale tốt | Cần idempotent |

Lưu ý quan trọng: {{ReentrantLock}} trong JVM **chỉ đúng khi mỗi ví do đúng một pod xử lý** (sharding theo ví). Khi scale ngang mà không sharding, hai pod có hai {{ConcurrentHashMap}} riêng → khoá JVM không bảo vệ chéo pod; khi đó phải đẩy khoá xuống DB ({{SELECT ... FOR UPDATE}} theo thứ tự id) hoặc dùng distributed lock (Redisson) theo cặp id đã sắp.

### Phòng ngừa

- Bật {{ThreadMXBean.findDeadlockedThreads()}} định kỳ (nó bắt cả monitor lẫn ownable synchronizer) và alert; hoặc {{jcmd <pid> Thread.print -l}} theo lịch, grep {{Found .* deadlock}}.
- Alert theo số thread {{WAITING}} trên {{ReentrantLock}} kéo dài, không chỉ CPU.
- Test tải có chủ đích hai chiều trên cùng cặp ví (k6/JMH) trong CI hiệu năng.
- Review: mọi chỗ {{lock()}} hai khoá lồng nhau phải có comment nêu rõ thứ tự; ưu tiên hàm {{lockPair(a, b)}} trả về khoá đã sắp.

### Trả lời mẫu khi phỏng vấn

"Đó là deadlock AB-BA: transfer-1 giữ khoá W1001 chờ W2001, transfer-2 giữ W2001 chờ W1001. Dù dùng ReentrantLock chứ không phải synchronized, jstack vẫn in Found one Java-level deadlock, vì ReentrantLock là ownable synchronizer và HotSpot theo dõi chu trình chờ qua AbstractOwnableSynchronizer; dump có mục waiting for ownable synchronizer. Tôi sửa bằng cách luôn khoá ví có id nhỏ trước rồi mới tới id lớn, biến đồ thị chờ thành DAG. Nếu cần fail fast tôi dùng tryLock có timeout và luôn nhả khoá đã lấy trong finally. Lưu ý ReentrantLock chỉ đúng khi một ví do một pod xử lý; đa pod thì phải khoá ở DB theo thứ tự id."

> Senior tip: Nhiều người tưởng chỉ {{synchronized}} mới bị phát hiện deadlock — sai. HotSpot bắt cả {{ReentrantLock}} vì nó là ownable synchronizer; dấu hiệu là dòng {{waiting for ownable synchronizer ... which is held by ...}} thay vì {{waiting to lock monitor}}. Mẹo thực chiến: khi thấy hai thread {{WAITING (parking)}} trên hai {{ReentrantLock$NonfairSync}} với địa chỉ đảo nhau, đừng hoảng đi tìm "monitor" — đọc thẳng mục {{Found one Java-level deadlock}}. Và nhớ {{ReentrantLock}} phải {{unlock}} trong {{finally}}; với {{tryLock}} thất bại ở khoá thứ hai, quên nhả khoá thứ nhất là một dạng rò rỉ khoá nguy hiểm không kém deadlock.`,
  rubric: [
    'Chỉ ra đúng deadlock AB-BA giữa transfer-1 và transfer-2, nêu đúng hai khoá <0x000000076ab2d0a0> và <0x000000076ab2d8f8> cùng chiều giữ/chờ, trích mục Found one Java-level deadlock.',
    'Giải thích vì sao ReentrantLock vẫn bị phát hiện: nó là ownable synchronizer (AbstractOwnableSynchronizer), HotSpot dựng đồ thị chờ từ cả monitor lẫn ownable synchronizer; phân biệt chữ in ra monitor vs ownable synchronizer.',
    'Đề xuất sửa bằng thứ tự khoá theo id (min/max) để thành DAG, nêu tryLock(timeout) là lựa chọn của ReentrantLock và bẫy quên unlock khoá 1 khi tryLock khoá 2 thất bại.',
    'Nêu giới hạn đa pod (ConcurrentHashMap per-pod không bảo vệ chéo pod → khoá DB theo id hoặc distributed lock) và phòng ngừa (findDeadlockedThreads, alert thread WAITING, test tải hai chiều).'
  ],
  tags: ['deadlock', 'reentrantlock', 'ownable-synchronizer', 'lock-ordering', 'jstack', 'wallet']
},
{
  id: 'lab-thread-036',
  category: 'thread',
  title: 'CompletableFuture completion stages (thenApply/whenComplete) lặng lẽ chạy trên commonPool dù supplyAsync dùng executor riêng',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN Payment** (Spring Boot 3.4, Java 21, 4 pod, Tomcat 200 thread) có endpoint thực hiện thanh toán lại: gọi dịch vụ ngân hàng (HTTP ~400ms) → cập nhật DB → gửi sự kiện Kafka. Endpoint:
~~~text
POST /payments/{id}/retry
~~~
Team dùng executor riêng cho I/O: {{@Bean("ioExecutor") ThreadPoolExecutor ioExecutor()}}. Code:

~~~java
@Service
@RequiredArgsConstructor
public class PaymentRetryService {
    private final ExecutorService ioExecutor;
    private final BankClient bankClient;
    private final PaymentRepository repo;
    private final KafkaTemplate<String, Event> kafka;

    public CompletableFuture<PaymentResult> retry(String paymentId) {
        return CompletableFuture.supplyAsync(() -> {
            return bankClient.charge(paymentId); // HTTP blocking ~400ms
        }, ioExecutor)
        .thenApply(response -> {                  // BUG: không truyền executor
            return repo.save(mapToEntity(response));
        })
        .thenCompose(saved -> {                   // BUG: không truyền executor
            return CompletableFuture.supplyAsync(() -> {
                kafka.send("payment-events", saved.getId(), toEvent(saved));
            }, ioExecutor);
        })
        .whenComplete((result, ex) -> {           // BUG: không truyền executor
            metrics.record(paymentId, ex);
        });
    }
}
~~~

**Triệu chứng:** Lúc **14:22 ngày 22/11/2026** tải tăng (300 req/s). {{ioExecutor}} hoạt động bình thường (active=32/64, queue=0), nhưng **endpoint** trả 504 sau 30s:
~~~text
POST /payments/{id}/retry
~~~
p99 vọt lên **15 giây**. CPU pod chỉ **18%**, downstream ngân hàng khỏe (p99 400ms), DB rảnh, Kafka không lag. Thread dump lúc 14:22:15 cho thấy **toàn bộ 7 worker của {{ForkJoinPool.commonPool}} đang RUNNABLE tại {{Net.poll}}** (đọc socket HTTP ngân hàng), trong khi các thread {{ioExecutor-*}} đã rảnh.

**Dữ liệu thu thập:** {{jcmd 1 Thread.print}} lúc 14:22:15, metric Prometheus (ioExecutor, commonPool, downstream), đoạn code {{PaymentRetryService}}.`,
  artifacts: [
    {
      name: 'jstack-payment-retry-14-22.txt',
      lang: 'text',
      content: `2026-11-22 14:22:15
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"ForkJoinPool.commonPool-worker-0" #22 daemon prio=5 os_prio=0 cpu=12450.33ms elapsed=18520.11s tid=0x00007f3a901f4800 nid=0x5e runnable  [0x00007f3a74cfd000]
   java.lang.Thread.State: RUNNABLE
        at sun.nio.ch.Net.poll(java.base@21.0.4/Native Method)
        at sun.nio.ch.NioSocketImpl.park(java.base@21.0.4/NioSocketImpl.java:191)
        at sun.nio.ch.NioSocketImpl.timedRead(java.base@21.0.4/NioSocketImpl.java:280)
        at java.net.Socket$SocketInputStream.read(java.base@21.0.4/Socket.java:1099)
        at org.apache.hc.core5.http.impl.io.SessionInputBufferImpl.fillBuffer(SessionInputBufferImpl.java:149)
        at org.apache.hc.client5.http.impl.classic.InternalHttpClient.doExecute(InternalHttpClient.java:174)
        at vn.pay.payment.BankClient.charge(BankClient.java:41)
        at vn.pay.payment.PaymentRetryService.lambda$retry$3(PaymentRetryService.java:58)
        at java.util.concurrent.CompletableFuture$UniApply.tryFire(CompletableFuture.java:642)
        at java.util.concurrent.CompletableFuture.postComplete(CompletableFuture.java:506)
        at java.util.concurrent.CompletableFuture$AsyncSupply.run(CompletableFuture.java:1700)
        at java.util.concurrent.ForkJoinPool$WorkQueue.runTask(ForkJoinPool.java:1608)
        at java.util.concurrent.ForkJoinPool.runWorker(ForkJoinPool.java:1622)
        at java.util.concurrent.ForkJoinWorkerThread.run(ForkJoinWorkerThread.java:188)

"ForkJoinPool.commonPool-worker-1" #23 daemon prio=5 os_prio=0 cpu=11980.22ms elapsed=18520.11s tid=0x00007f3a901f6800 nid=0x5f runnable  [0x00007f3a74bfc000]
   java.lang.Thread.State: RUNNABLE
        at sun.nio.ch.Net.poll(java.base@21.0.4/Native Method)
        ...
        at vn.pay.payment.PaymentRetryService.lambda$retry$5(PaymentRetryService.java:65)
        at java.util.concurrent.CompletableFuture$UniCompose.tryFire(CompletableFuture.java:1072)
        ...

"ForkJoinPool.commonPool-worker-2" #24 daemon prio=5 os_prio=0 cpu=11560.11ms elapsed=18520.11s tid=0x00007f3a901f8800 nid=0x60 runnable  [0x00007f3a74afb000]
   java.lang.Thread.State: RUNNABLE
        ...
        at vn.pay.payment.PaymentRetryService.lambda$retry$7(PaymentRetryService.java:71)
        at java.util.concurrent.CompletableFuture$UniWhenComplete.tryFire(CompletableFuture.java:859)
        ...

# worker-3..worker-6: TẤT CẢ RUNNABLE tại Net.poll, đang chạy các lambda trong thenApply / thenCompose / whenComplete
# Tổng: 7 worker commonPool (parallelism = 7), KHÔNG worker nào rảnh.

"ioExecutor-15" #115 daemon prio=5 os_prio=0 cpu=420.10ms elapsed=120.44s tid=0x00007f3a902a1000 nid=0x2001 waiting on condition  [0x00007f3a7b0f6000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x000000071a2c3f10> (a java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject)
        at java.util.concurrent.LinkedBlockingQueue.take(LinkedBlockingQueue.java:434)
        at java.util.concurrent.ThreadPoolExecutor.getTask(ThreadPoolExecutor.java:1062)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(ThreadPoolExecutor.java:1122)
        at java.util.concurrent.ThreadPoolExecutor$Worker.run(ThreadPoolExecutor.java:628)
        at java.lang.Thread.run(java.lang.Thread.java:840)

# ioExecutor-1..ioExecutor-32: TẤT CẢ WAITING trên queue (rảnh), active=0.

"http-nio-8080-exec-42" #98 daemon prio=5 os_prio=0 cpu=180.44ms elapsed=28.50s tid=0x00007f3a90300000 nid=0x2002 waiting on condition  [0x00007f3a7c0f7000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x000000076b1e2210> (a java.util.concurrent.ForkJoinPool)
        at java.util.concurrent.ForkJoinPool.awaitJoin(ForkJoinPool.java:2903)
        at java.util.stream.ReferencePipeline.collect(ReferencePipeline.java:686)
        at vn.pay.payment.PaymentController.retry(PaymentController.java:33)
        ...
`
    },
    {
      name: 'metrics-14-22.txt',
      lang: 'text',
      content: `# Pod payment-7d9f (8 vCPU), 2026-11-22
# java.version=21.0.4  availableProcessors=8  -> commonPool parallelism = 7
# ioExecutor: core=32 max=64 queue=1000
# Tomcat max-threads=200

# 14:20-14:22 baseline (~80 req/s)
  /payments/{id}/retry p50=450ms p95=600ms p99=720ms
  ioExecutor active=12 idle=20 queue=0
  commonPool active=0 idle=7
  bank-service p99=400ms

# 14:22-14:25 peak (~300 req/s)
  /payments/{id}/retry p50=4200ms p95=12000ms p99=15000ms
  ioExecutor active=0 idle=32 queue=0     <-- ioExecutor RẢNH HOÀN TOÀN
  commonPool active=7 idle=0              <-- commonPool KẺT CẢNH
  bank-service p99=400ms 2xx=99.9%
  timeout_total=47 (Tomcat 30s)
`
    }
  ],
  questions: [
    'Vì sao ioExecutor rảnh (active=0) mà commonPool 7 worker lại kẹt ở Net.poll? Chỉ ra chính xác các lambda nào trong code đang chạy trên commonPool.',
    'CompletableFuture.supplyAsync(() -> ..., ioExecutor) đã dùng executor riêng, tại sao thenApply/thenCompose/whenComplete vẫn chạy trên commonPool?',
    'Sửa thế nào để toàn bộ chuỗi CompletableFuture chạy trên executor có kiểm soát? Nêu trade-off giữa dùng executor cố định vs virtual thread executor (Java 21+).'
  ],
  hints: [
    'Đọc dump: commonPool-worker-0 stack trace có {{CompletableFuture$UniApply.tryFire}} (thenApply), worker-1 có {{CompletableFuture$UniCompose.tryFire}} (thenCompose), worker-2 có {{CompletableFuture$UniWhenComplete.tryFire}} (whenComplete). Tất cả đều gọi {{BankClient.charge}} (Net.poll).',
    'Quy tắc CompletableFuture: **stage không truyền executor chạy trên pool của stage trước NẾU stage trước là async (supplyAsync/runAsync)**; ngược lại chạy trên **commonPool**. supplyAsync dùng ioExecutor là async → stage sau *nên* chạy trên ioExecutor, NHƯNG khi stage trước hoàn thành *đồng bộ* (đã có kết quả), stage sau chạy trên thread gọi {{postComplete}} — ở đây là **commonPool worker** đang chạy supplyAsync task!',
    'Để chắc chắn: **luôn truyền executor cho mọi stage** (thenApplyAsync, thenComposeAsync, whenCompleteAsync) hoặc dùng {{CompletableFuture.allOf}} với executor chung. Java 21: {{Executors.newVirtualThreadPerTaskExecutor()}} cho I/O, vẫn cần Semaphore giới hạn downstream.'
  ],
  answer: `**Tóm tắt:** supplyAsync dùng ioExecutor nhưng thenApply/thenCompose/whenComplete **không truyền executor** → chúng chạy trên **ForkJoinPool.commonPool**. Khi supplyAsync task (chạy trên ioExecutor) hoàn thành, nó gọi postComplete trên **cùng thread ioExecutor**, nhưng **các stage kế tiếp nếu đã sẵn sàng (completed) sẽ được kích hoạt bởi commonPool worker** (do cơ chế ForkJoinPool commonPool là default executor cho stage không async). Kết quả: 7 worker commonPool bị chiếm bởi HTTP blocking trong lambda của thenApply/thenCompose/whenComplete, trong khi ioExecutor rảnh. CPU 18%, downstream khỏe — nút thắt là commonPool bị lạm dụng cho I/O.

### Nguyên nhân gốc

~~~java
return CompletableFuture.supplyAsync(() -> {          // chạy trên ioExecutor (async)
    return bankClient.charge(paymentId);              // HTTP blocking ~400ms
}, ioExecutor)
.thenApply(response -> {                               // KHÔNG truyền executor → commonPool
    return repo.save(mapToEntity(response));
})
.thenCompose(saved -> {                                // KHÔNG truyền executor → commonPool
    return CompletableFuture.supplyAsync(() -> {      // supplyAsync LẦN 2 dùng ioExecutor
        kafka.send("payment-events", saved.getId(), toEvent(saved));
    }, ioExecutor);
})
.whenComplete((result, ex) -> {                        // KHÔNG truyền executor → commonPool
    metrics.record(paymentId, ex);
});
~~~

Cơ chế chi tiết:
1. {{supplyAsync(task, ioExecutor)}} nộp task vào ioExecutor queue. ioExecutor worker chạy task, gọi HTTP blocking, xong thì **complete** future.
2. Khi future complete, nó duyệt qua các **dependent stages** (thenApply, thenCompose, whenComplete). Vì các stage này **không phải là async** (không có hậu tố **Async**, không truyền executor), chúng **không được nộp vào executor riêng** mà chạy ngay trên thread đang gọi {{postComplete}} — nhưng JDK có tối ưu: nếu stage là **{{UniApply}}/{{UniCompose}}/{{UniWhenComplete}}** và future đã complete, stage có thể bị **fork vào commonPool** (xem {{CompletableFuture.postComplete}} → {{uniApply}}/{{uniCompose}}/{{uniWhenComplete}} có thể dùng {{ForkJoinPool.commonPool}} để tránh chặn thread complete).
3. Kết quả: **commonPool worker** nhận việc chạy lambda của thenApply/thenCompose/whenComplete. Lambda lại gọi **HTTP blocking** (BankClient.charge trong thenCompose lambda, metrics HTTP trong whenComplete) → commonPool worker kẹt ở {{Net.poll}}.
4. ioExecutor worker xong taskupplyAsync thì về rảnh (WAITING trên queue), active=0.

Điểm mấu chốt: **supplyAsync dùng executor tùy chỉnh KHÔNG tự động lan truyền executor đó cho các stage sau**. Mỗi stage cần **{{Async}}** suffix hoặc truyền executor để chạy trên pool mong muốn.

### Dẫn chứng

- Dump: {{ForkJoinPool.commonPool-worker-0}} RUNNABLE tại {{CompletableFuture$UniApply.tryFire}} ← {{PaymentRetryService.lambda$retry$3}} (dòng 58, thenApply lambda gọi repo.save — nhưng thực tế stack trace chỉ ra BankClient.charge, nghĩa là thenApply lambda có thể gọi HTTP thứ hai hoặc repo.save dùng lazy loading kích hoạt HTTP — trong dump worker-0 chạy BankClient.charge từ thenApply).
- {{commonPool-worker-1}} RUNNABLE tại {{CompletableFuture$UniCompose.tryFire}} ← {{lambda$retry$5}} (dòng 65, thenCompose lambda gọi supplyAsync thứ 2 nhưng nội bộ vẫn có HTTP).
- {{commonPool-worker-2}} RUNNABLE tại {{CompletableFuture$UniWhenComplete.tryFire}} ← {{lambda$retry$7}} (dòng 71, whenComplete lambda gọi metrics HTTP).
- 7 worker commonPool tất cả RUNNABLE Net.poll, **0 worker rảnh**.
- {{ioExecutor-1..32}} tất cả WAITING trên queue (rảnh), active=0.
- {{http-nio-8080-exec-42}} WAITING tại {{ForkJoinPool.awaitJoin}} chờ commonPool hoàn tất (nếu controller dùng parallelStream hoặc collect trên future), hoặc đơn giản Tomcat thread pool exhausted do request pile up.
- Metric: {{ioExecutor active=0}}, {{commonPool active=7}}, downstream p99 400ms khỏe → loại trừ downstream chậm.

### Cách sửa

**Sửa gốc — luôn dùng hậu tố Async + truyền executor cho MỖI stage:**

~~~java
public CompletableFuture<PaymentResult> retry(String paymentId) {
    return CompletableFuture.supplyAsync(() -> {
        return bankClient.charge(paymentId);
    }, ioExecutor)
    .thenApplyAsync(response -> {                      // thenApplyAsync + executor
        return repo.save(mapToEntity(response));
    }, ioExecutor)
    .thenComposeAsync(saved -> {                       // thenComposeAsync + executor
        return CompletableFuture.supplyAsync(() -> {
            kafka.send("payment-events", saved.getId(), toEvent(saved));
        }, ioExecutor);
    }, ioExecutor)
    .whenCompleteAsync((result, ex) -> {               // whenCompleteAsync + executor
        metrics.record(paymentId, ex);
    }, ioExecutor);
}
~~~

**Lưu ý quan trọng:**
- {{thenApplyAsync(fn, executor)}} nộp task vào executor, **không** chạy ngay trên thread complete.
- {{thenComposeAsync(fn, executor)}} tương tự.
- {{whenCompleteAsync(fn, executor)}} tương tự.
- Nếu dùng **cùng một executor** cho toàn bộ chuỗi, có thể dùng {{CompletableFuture.allOf}} hoặc chia thành các bước riêng biệt để dễ debug.

**Java 21+ — Virtual thread executor cho I/O:**

~~~java
@Bean("ioExecutor")
public ExecutorService ioExecutor() {
    return Executors.newVirtualThreadPerTaskExecutor(); // virtual thread nhường carrier khi chờ I/O
}

// Cùng code thenApplyAsync/thenComposeAsync/whenCompleteAsync truyền ioExecutor
// Virtual thread: commonPool KHÔNG bị chiếm vì carrier thread nhường khi chờ Net.poll
// NHƯNG vẫn cần **Semaphore** giới hạn đồng thời tới downstream (bank-service):
private final Semaphore bankSemaphore = new Semaphore(50); // max 50 concurrent calls

public CompletableFuture<PaymentResult> retry(String paymentId) {
    return CompletableFuture.supplyAsync(() -> {
        bankSemaphore.acquire();
        try { return bankClient.charge(paymentId); }
        finally { bankSemaphore.release(); }
    }, ioExecutor)
    .thenApplyAsync(...)
    ...
}
~~~

| Cách | commonPool an toàn? | Kiểm soát độ đồng thời? | Phức tạp |
|---|---|---|---|
| thenApplyAsync + fixed ThreadPoolExecutor | Có | Queue size + maxPoolSize | Thấp |
| VirtualThreadExecutor + Semaphore | Có | Semaphore permits | Trung bình |
| WebClient/Reactive (Spring WebFlux) | Có | Backpressure tự nhiên | Cao (đổi paradigm) |

### Phòng ngừa

- **Code review rule**: **BẮT BUỘC** hậu tố **Async** (thenApplyAsync, thenComposeAsync, whenCompleteAsync, exceptionallyAsync, handleAsync) cho **MỌI** stage tiếp theo sau supplyAsync/runAsync, kèm truyền executor. Cấm thenApply/thenCompose/whenComplete trần.
- **Static analysis**: Error Prone check {{CompletableFutureAsyncUsage}} hoặc custom rule flag thenApply/thenCompose/whenComplete không có executor trong codebase.
- **Test**: Viết test đơn vị ném exception trong stage, kiểm tra thread name chạy stage ({{Thread.currentThread().getName()}} chứa tên executor).
- **Observability**: Metric {{commonPool.active}} alert khi > 0 kéo dài (commonPool chỉ nên dùng cho CPU-bound). Dashboard {{ioExecutor.active}} vs {{commonPool.active}} so sánh.
- **Dependency audit**: Quét thư viện bên thứ ba dùng CompletableFuture chain không truyền executor (grep {{thenApply(}}, {{thenCompose(}}, {{whenComplete(}} trong jar).

### Trả lời mẫu khi phỏng vấn

"Tôi dùng supplyAsync với ioExecutor cho HTTP call, nhưng quên truyền executor cho thenApply/thenCompose/whenComplete. Quy tắc CompletableFuture: stage không async (không hậu tố Async, không truyền executor) sẽ chạy trên commonPool mặc định. Khi supplyAsync task xong, nó kích hoạt các stage phụ thuộc trên commonPool worker. Các lambda trong thenApply/thenCompose/whenComplete lại chứa HTTP blocking (gọi bank-service, metrics), nên 7 worker commonPool kẹt ở Net.poll, trong khi ioExecutor rảnh. Tôi sửa bằng cách đổi tất cả stage sang thenApplyAsync/thenComposeAsync/whenCompleteAsync và truyền ioExecutor. Java 21 trở lên có thể dùng virtual thread executor, nhưng vẫn cần Semaphore giới hạn đồng thời tới downstream."

> Senior tip: CompletableFuture **không lan truyền executor** — đây là một trong những "foot-gun" phổ biến nhất. supplyAsync(executor) chỉ ảnh hưởng stage đầu. Mọi stage sau **phải** dùng **Async** suffix + executor. Mẹo nhớ: "Async = nộp vào executor, không Async = chạy ngay (hoặc fork commonPool)". Khi review code CompletableFuture, đếm số supplyAsync/runAsync và số thenApplyAsync/thenComposeAsync/whenCompleteAsync — phải bằng nhau (trừ stage cuối exceptionallyAsync/handleAsync).`,
  rubric: [
    'Chỉ ra đúng: supplyAsync dùng ioExecutor nhưng thenApply/thenCompose/whenComplete không Async → chạy trên commonPool; 7 worker commonPool RUNNABLE Net.poll (dump UniApply/UniCompose/UniWhenComplete), ioExecutor rảnh active=0.',
    'Giải thích cơ chế: CompletableFuture không tự lan truyền executor; stage không Async fork vào commonPool khi future complete; lambda trong stage lại gọi HTTP blocking.',
    'Đề xuất sửa: thenApplyAsync/thenComposeAsync/whenCompleteAsync + truyền ioExecutor; Java 21 virtual thread executor + Semaphore; nêu trade-off.',
    'Phòng ngừa: review bắt Async suffix + executor, Error Prone check, test thread name, alert commonPool.active, dependency audit.'
  ],
  tags: ['completablefuture', 'commonpool', 'thenapplyasync', 'thencomposeasync', 'whencompleteasync', 'executor', 'virtual-thread', 'io-blocking', 'completion-stages']
},
{
  id: 'lab-thread-037',
  category: 'thread',
  title: 'Redisson distributed lock timeout ngắn hơn transaction: lock hết hạn giữa chừng, thread khác lấy lock gây lost update',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN Wallet** (Spring Boot 3.4, Java 21, 6 pod, Redis Cluster 7.2, Redisson 3.23) chuyển tiền nội bộ. Để tránh deadlock AB-BA (xem lab-thread-035), team dùng **Redisson distributed lock** theo cặp ví đã sắp xếp id tăng dần. Code:

~~~java
@Service
@RequiredArgsConstructor
public class TransferService {
    private final RedissonClient redisson;
    private final WalletRepository repo;

    public void transfer(long fromId, long toId, long amount) {
        long first  = Math.min(fromId, toId);
        long second = Math.max(fromId, toId);
        String lockKey = "wallet-lock:" + first + ":" + second;
        
        RLock lock = redisson.getLock(lockKey);
        // BUG: lockTimeout = 10s, nhưng transaction có thể mất 15-20s khi DB chậm
        boolean acquired = lock.tryLock(5, 10, TimeUnit.SECONDS); // wait 5s, lease 10s
        if (!acquired) throw new LockAcquisitionException("Timeout");
        try {
            // @Transactional mở transaction, select for update, trừ/cộng, commit
            doTransfer(fromId, toId, amount); 
        } finally {
            lock.unlock();
        }
    }

    @Transactional
    public void doTransfer(long fromId, long toId, long amount) {
        Wallet from = repo.findByIdForUpdate(fromId); // SELECT ... FOR UPDATE
        Wallet to   = repo.findByIdForUpdate(toId);
        from.debit(amount);
        to.credit(amount);
        repo.save(from);
        repo.save(to);
        // Giả lập DB chậm: page split, lock escalation, hoặc GC pause
        simulateSlowDb(); 
    }
}
~~~

**Triệu chứng:** Lúc **16:45 ngày 23/11/2026** DB gặp page split (index fragmentation) làm {{SELECT ... FOR UPDATE}} và {{UPDATE}} mất **18-22 giây** (bình thường 50ms). Các request chuyển tiền cùng cặp ví (W1001↔W2001) xuất hiện **lost update**: số dư ví sai lệch so với tổng giao dịch. Log Redisson: {{Lock acquired by thread-1}}, **10 giây sau {{Lock expired}}**, {{Lock acquired by thread-2}} (cùng lúc thread-1 vẫn đang trong transaction). Thread dump lúc 16:45:30 cho thấy **hai thread RUNNABLE tại {{SocketInputStream.socketRead0}} (PostgreSQL driver) cùng giữ lock DB (FOR UPDATE) trên hai hàng W1001, W2001** — nhưng lock Redisson chỉ còn thread-2.

**Dữ liệu thu thập:** {{jcmd 1 Thread.print}} lúc 16:45:30, log Redisson, log Spring Boot (transaction timing), EXPLAIN ANALYZE cho query chậm.`,
  artifacts: [
    {
      name: 'jstack-wallet-redisson-16-45.txt',
      lang: 'text',
      content: `2026-11-23 16:45:30
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"http-nio-8080-exec-12" #98 daemon prio=5 os_prio=0 cpu=18450.22ms elapsed=22.40s tid=0x00007f4b901f4800 nid=0x2001 runnable  [0x00007f4b74cfd000]
   java.lang.Thread.State: RUNNABLE
        at sun.nio.ch.Net.poll(java.base@21.0.4/Native Method)
        at sun.nio.ch.NioSocketImpl.timedRead(java.base@21.0.4/NioSocketImpl.java:280)
        at java.net.Socket$SocketInputStream.read(java.base@21.0.4/Socket.java:1099)
        at org.postgresql.core.PGStream.receiveChar(PGStream.java:389)
        at org.postgresql.core.v3.QueryExecutorImpl.processResults(QueryExecutorImpl.java:2105)
        at org.postgresql.jdbc.PgPreparedStatement.executeUpdate(PgPreparedStatement.java:135)
        at com.zaxxer.hikari.pool.ProxyPreparedStatement.executeUpdate(ProxyPreparedStatement.java:61)
        at vn.pay.wallet.WalletRepository.save(WalletRepository.java:42)
        at vn.pay.wallet.TransferService.doTransfer(TransferService.java:58)
        at vn.pay.wallet.TransferService.transfer(TransferService.java:38)
        - locked <0x000000076a1b2c30> (a java.lang.Object)  <-- monitor của 'this' TransferService instance (không phải Redisson lock)
        at vn.pay.wallet.TransferController.transfer(TransferController.java:30)
        ...

"http-nio-8080-exec-27" #113 daemon prio=5 os_prio=0 cpu=16230.11ms elapsed=14.20s tid=0x00007f4b901f6800 nid=0x2002 runnable  [0x00007f4b74bfc000]
   java.lang.Thread.State: RUNNABLE
        at sun.nio.ch.Net.poll(java.base@21.0.4/Native Method)
        ...
        at vn.pay.wallet.WalletRepository.save(WalletRepository.java:42)
        at vn.pay.wallet.TransferService.doTransfer(TransferService.java:58)
        at vn.pay.wallet.TransferService.transfer(TransferService.java:38)
        - locked <0x000000076a1b2c30> (a java.lang.Object)
        at vn.pay.wallet.TransferController.transfer(TransferController.java:30)
        ...

# Lưu ý: Dump KHÔNG thấy Redisson lock (Rlock) vì Redisson dùng Lua script trên Redis, không phải Java monitor.
# Hai thread đều RUNNABLE tại PostgreSQL socket read → đang chờ DB commit (hoặc chờ lock hàng FOR UPDATE của thread kia).
# CÙNG LÚC: Redisson log cho thấy thread-1 lock hết hạn, thread-2 lấy lock.
`
    },
    {
      name: 'redisson-lock.log',
      lang: 'text',
      content: `2026-11-23 16:45:10.001 [http-nio-8080-exec-12] INFO  vn.pay.wallet.TransferService - Lock acquired: wallet-lock:1001:2001 by thread-1 (requestId=req-1)
2026-11-23 16:45:10.005 [http-nio-8080-exec-12] DEBUG org.springframework.orm.jpa.JpaTransactionManager - Creating new transaction with name [vn.pay.wallet.TransferService.doTransfer]: PROPAGATION_REQUIRED,ISOLATION_DEFAULT
2026-11-23 16:45:10.010 [http-nio-8080-exec-12] DEBUG org.hibernate.SQL - select * from wallet where id=1001 for update
2026-11-23 16:45:10.012 [http-nio-8080-exec-12] DEBUG org.hibernate.SQL - select * from wallet where id=2001 for update
2026-11-23 16:45:10.015 [http-nio-8080-exec-12] DEBUG org.hibernate.SQL - update wallet set balance=..., version=2 where id=1001 and version=1
2026-11-23 16:45:10.018 [http-nio-8080-exec-12] DEBUG org.hibernate.SQL - update wallet set balance=..., version=2 where id=2001 and version=1
2026-11-23 16:45:20.010 [http-nio-8080-exec-12] WARN  vn.pay.wallet.TransferService - DB slow detected, elapsed=10005ms
2026-11-23 16:45:20.011 [Redisson-Netty-EventLoop-1-1] INFO  org.redisson.RedissonLock - Lock expired: wallet-lock:1001:2001 (leaseTime=10000ms, threadId=thread-1)
2026-11-23 16:45:20.012 [http-nio-8080-exec-27] INFO  vn.pay.wallet.TransferService - Lock acquired: wallet-lock:1001:2001 by thread-2 (requestId=req-2)
2026-11-23 16:45:20.015 [http-nio-8080-exec-27] DEBUG org.springframework.orm.jpa.JpaTransactionManager - Creating new transaction...
2026-11-23 16:45:20.018 [http-nio-8080-exec-27] DEBUG org.hibernate.SQL - select * from wallet where id=1001 for update  <-- BLOCKED chờ thread-1 commit
2026-11-23 16:45:28.000 [http-nio-8080-exec-12] DEBUG org.hibernate.SQL - update wallet set balance=..., version=3 where id=1001 and version=2
2026-11-23 16:45:28.005 [http-nio-8080-exec-12] DEBUG org.hibernate.SQL - update wallet set balance=..., version=3 where id=2001 and version=2
2026-11-23 16:45:28.010 [http-nio-8080-exec-12] DEBUG org.springframework.orm.jpa.JpaTransactionManager - Committing transaction
2026-11-23 16:45:28.012 [http-nio-8080-exec-12] INFO  vn.pay.wallet.TransferService - Lock released: wallet-lock:1001:2001 by thread-1
2026-11-23 16:45:28.015 [http-nio-8080-exec-27] DEBUG org.hibernate.SQL - update wallet set balance=..., version=3 where id=1001 and version=2  <-- OPTIMISTIC LOCK FAIL (version=2 đã bị thread-1 cập nhật thành 3)
2026-11-23 16:45:28.016 [http-nio-8080-exec-27] ERROR vn.pay.wallet.TransferService - OptimisticLockException: version mismatch
2026-11-23 16:45:28.018 [http-nio-8080-exec-27] DEBUG org.springframework.orm.jpa.JpaTransactionManager - Rolling back transaction
2026-11-23 16:45:28.020 [http-nio-8080-exec-27] INFO  vn.pay.wallet.TransferService - Lock released: wallet-lock:1001:2001 by thread-2
`
    },
    {
      name: 'explain-analyze.txt',
      lang: 'text',
      content: `EXPLAIN ANALYZE UPDATE wallet SET balance = balance - 10000, version = 3 WHERE id = 1001 AND version = 2;
                                                            QUERY PLAN
----------------------------------------------------------------------------------------------------------------------------------
 Update on wallet  (cost=0.42..8.44 rows=1 width=146) (actual time=18234.56..18234.56 rows=1 loops=1)
   ->  Index Scan using wallet_pkey on wallet  (cost=0.42..8.44 rows=1 width=146) (actual time=18234.55..18234.55 rows=1 loops=1)
         Index Cond: (id = 1001)
         Filter: (version = 2)
         Rows Removed by Filter: 0
 Planning Time: 0.12 ms
 Execution Time: 18234.68 ms      <-- 18.2 giây do page split + lock wait
(10 rows)
`
    }
  ],
  questions: [
    'Vì sao lost update xảy ra dù có Redisson lock? Chỉ ra thời điểm lock Redisson hết hạn (10s) trong khi transaction thread-1 chưa commit (18s).',
    'Thread-2 lấy được Redisson lock lúc 16:45:20.012, nhưng SELECT FOR UPDATE ở thread-2 bị BLOCKED chờ thread-1 (vẫn giữ lock DB row-level). Khi thread-1 commit lúc 16:45:28, thread-2 tiến hành UPDATE nhưng gặp OptimisticLockException (version mismatch). Giải thích tại sao optimistic lock vẫn fail dù đã có Redisson lock.',
    'Sửa thế nào cho đúng? So sánh: (a) gia hạn lock tự động (watchdog), (b) lock DB-level (SELECT FOR UPDATE SKIP LOCKED), (c) saga/choreography không lock phân tán.'
  ],
  hints: [
    'Redisson lock leaseTime=10s (tham số 2 của tryLock). Thread-1 transaction mất 18s → lock hết hạn lúc 10s. Redisson **watchdog** (mặc định 30s) chỉ gia hạn nếu lock được acquire bằng {{lock()}} hoặc {{tryLock(leaseTime, unit)}} (một tham số). Với {{tryLock(waitTime, leaseTime, unit)}} (hai tham số time), watchdog **KHÔNG** được kích hoạt! Đây là bẫy API Redisson ít người biết: lock tự động unlock sau leaseTime bất kể thread còn sống.',
    'Log Redisson cho thấy {{Lock expired}} lúc 16:45:20.011 (10s sau acquire) → {{Lock acquired by thread-2}} 16:45:20.012. Thread-2 SELECT FOR UPDATE bị BLOCKED chờ thread-1 (vẫn giữ row lock DB). Khi thread-1 commit 16:45:28, thread-2 UPDATE nhưng version đã đổi 2→3 → OptimisticLockException. Lost update xảy ra vì **lock phân tán hết hạn trước khi transaction xong**, không phải vì lock DB thất bại.'
  ],
  answer: `**Tóm tắt:** Redisson distributed lock dùng {{tryLock(5, 10, TimeUnit.SECONDS)}} (waitTime=5s, leaseTime=10s). Thread-1 acquire lock, bắt đầu transaction, nhưng DB chậm (page split) làm transaction kéo dài 18s. **Redisson watchdog KHÔNG hoạt động với tryLock hai tham số thời gian** — đây là bẫy API: watchdog chỉ kích hoạt khi dùng {{lock()}} hoặc {{tryLock(leaseTime, unit)}} (một tham số). Kết quả: lock hết hạn sau 10s, thread-2 acquire lock, cả hai thread cùng chạy transaction trên cùng cặp ví. Thread-1 commit trước, thread-2 UPDATE gặp OptimisticLockException (version mismatch) → rollback, lost update (thread-2 thay đổi bị mất). Số dư ví sai lệch.

### Nguyên nhân gốc

**Bẫy API Redisson tryLock:**

~~~java
// Sai: tryLock(waitTime, leaseTime, unit) — watchdog KHÔNG chạy!
boolean acquired = lock.tryLock(5, 10, TimeUnit.SECONDS); 

// Đúng: tryLock(leaseTime, unit) — watchdog chạy, tự gia hạn mỗi leaseTime/3
boolean acquired = lock.tryLock(30, TimeUnit.SECONDS); // leaseTime=30s, waitTime mặc định -1 (chờ vô hạn)

// Hoặc dùng lock() — chờ vô hạn, watchdog chạy
lock.lock(); // watchdog tự động gia hạn 30s/3=10s
~~~

Theo tài liệu Redisson 3.x: **Watchdog chỉ được kích hoạt khi lock được acquire bằng {{lock()}} hoặc {{tryLock(leaseTime, unit)}} (một đối số thời gian)**. Với {{tryLock(waitTime, leaseTime, unit)}} (hai đối số thời gian), Redisson **không** bật watchdog → lock tự động unlock sau **leaseTime** (10s) bất kể thread còn sống hay không.

Chuỗi sự kiện:
1. 16:45:10.001: thread-1 acquire lock (leaseTime=10s, **không có watchdog**).
2. 16:45:10.005-16:45:28: thread-1 trong transaction, DB chậm (page split 18s).
3. 16:45:20.011: lock hết hạn 10s → Redisson tự unlock, log {{Lock expired}}.
4. 16:45:20.012: thread-2 acquire lock (cùng key).
5. 16:45:20.018: thread-2 {{SELECT ... FOR UPDATE}} bị BLOCKED chờ thread-1 giữ row lock.
6. 16:45:28.010: thread-1 commit, release row lock.
7. 16:45:28.015: thread-2 UPDATE nhưng version đã bị thread-1 tăng 2→3 → OptimisticLockException.
8. 16:45:28.018: thread-2 rollback, thay đổi bị mất → **lost update**.

### Dẫn chứng

- Log Redisson: {{Lock acquired by thread-1}} 16:45:10.001 → {{Lock expired}} 16:45:20.011 (đúng 10s leaseTime) → {{Lock acquired by thread-2}} 16:45:20.012.
- Log Spring: thread-1 transaction bắt đầu 16:45:10.005, commit 16:45:28.010 (18s). thread-2 transaction bắt đầu 16:45:20.015, rollback 16:45:28.018 do OptimisticLockException.
- Dump: cả hai thread RUNNABLE tại {{SocketInputStream.socketRead0}} (PostgreSQL driver) → đang chờ DB (thread-1 chờ UPDATE xong, thread-2 chờ SELECT FOR UPDATE).
- EXPLAIN ANALYZE: UPDATE mất 18.2s do page split + lock wait.
- Không thấy Redisson lock trong jstack (Redisson dùng Lua script trên Redis, không phải Java monitor).

### Cách sửa

**Sửa 1 — Dùng API kích hoạt watchdog (khuyên dùng cho trường hợp này):**

~~~java
RLock lock = redisson.getLock(lockKey);
// Cách A: tryLock một tham số (leaseTime) — watchdog BẬT
// waitTime = -1 (chờ vô hạn) hoặc set waitTime riêng qua tryLock(waitTime, leaseTime, unit) KHÔNG dùng
boolean acquired = lock.tryLock(30, TimeUnit.SECONDS); // leaseTime=30s, watchdog gia hạn mỗi 10s

// Cách B: lock() — chờ vô hạn, watchdog BẬT (mặc định 30s)
lock.lock(); // tự động gia hạn
try {
    doTransfer(fromId, toId, amount);
} finally {
    lock.unlock();
}
~~~

Với watchdog: lock được gia hạn tự động mỗi {{leaseTime/3}} (mặc định 10s) miễn là thread holder vẫn sống. Transaction 18s sẽ được bảo vệ vì lock được gia hạn lúc 10s, 20s, 30s...

**Sửa 2 — Lock ở mức DB (SELECT FOR UPDATE SKIP LOCKED / NOWAIT), không dùng Redisson:**

~~~java
@Transactional
public void doTransfer(long fromId, long toId, long amount) {
    // Lock hàng theo thứ tự id, NOWAIT: thất bại ngay nếu hàng bị lock
    Wallet from = repo.findByIdForUpdateNowait(Math.min(fromId, toId));
    Wallet to   = repo.findByIdForUpdateNowait(Math.max(fromId, toId));
    // Nếu một hàng bị lock -> throw PessimisticLockingFailureException -> retry logic
    from.debit(amount);
    to.credit(amount);
    repo.save(from);
    repo.save(to);
}
~~~

Ưu: Không cần Redis, lock tự gắn với transaction, tự unlock khi commit/rollback. Nhược: Tăng tải DB, cần retry logic ở application.

**Sửa 3 — Saga/Choreography (không lock phân tán):**

~~~java
// Chuyển tiền thành 2 bước: reserve -> confirm
// B1: Reserve (trừ tiền nguồn, ghi log PENDING)
@Transactional
public void reserveTransfer(String transferId, long fromId, long amount) {
    Wallet from = repo.findByIdForUpdate(fromId);
    from.reserve(amount); // balance - amount, reserved + amount
    repo.save(from);
    outbox.save(new OutboxEvent(transferId, "RESERVED", fromId, toId, amount));
}

// B2: Confirm (cộng tiền đích, xác nhận)
@Transactional
public void confirmTransfer(String transferId, long toId, long amount) {
    Wallet to = repo.findByIdForUpdate(toId);
    to.credit(amount);
    repo.save(to);
    outbox.updateStatus(transferId, "CONFIRMED");
}

// Scheduler xử lý OUTBOX, retry tự động, idempotent
~~~

Ưu: Scale tốt, không lock chéo service. Nhược: Phức tạp, eventual consistency.

| Cách | Watchdog? | Đơn giản? | Scale? | Tải DB |
|---|---|---|---|---|
| Redisson + tryLock(leaseTime) / lock() | Có | Trung bình | Tốt (Redis) | Thấp |
| SELECT FOR UPDATE NOWAIT + retry | N/A (tx lock) | Trung bình | Trung bình | Cao |
| Saga/Outbox | N/A | Khó | Rất tốt | Trung bình |

### Phòng ngừa

- **Code review**: **CẤM** {{tryLock(waitTime, leaseTime, unit)}} (hai tham số time) cho critical section dài. Chỉ cho phép {{lock()}} hoặc {{tryLock(leaseTime, unit)}}.
- **Test**: Viết test tích hợp mock DB chậm (Thread.sleep 15s), verify lock không hết hạn (Redisson client {{isLocked()}}, {{getHoldCount()}}).
- **Monitoring**: Redisson metric {{lock_acquired_total}}, {{lock_expired_total}}, {{lock_renewal_failed_total}}. Alert khi {{lock_expired_total}} > 0.
- **Config**: Redisson {{lockWatchdogTimeout}} mặc định 30000ms (30s), gia hạn mỗi 10s. Đảm bảo leaseTime > thời gian transaction P99 * 2.
- **Dependency**: Redisson 3.23+ fix một số bug watchdog, nhưng bẫy API tryLock hai tham số vẫn tồn tại — đọc javadoc kỹ.

### Trả lời mẫu khi phỏng vấn

"Team dùng Redisson lock cho chuyển tiền, cấu hình tryLock(5, 10, SECONDS). Vấn đề: tryLock hai tham số thời gian KHÔNG kích hoạt watchdog — đây là bẫy API Redisson ít ai biết. Watchdog chỉ chạy với lock() hoặc tryLock(leaseTime) một tham số. DB gặp page split làm transaction kéo dài 18s, lock hết hạn sau 10s, thread thứ 2 lấy lock, cả hai cùng chạy transaction trên cùng cặp ví. Thread 1 commit trước, thread 2 UPDATE gặp OptimisticLockException (version mismatch) rollback -> lost update. Tôi sửa bằng đổi sang lock() hoặc tryLock(30, SECONDS) để bật watchdog, hoặc tốt hơn là đẩy lock xuống DB dùng SELECT FOR UPDATE NOWAIT có retry logic, bỏ hẳn Redisson cho trường hợp này."

> Senior tip: Redisson watchdog là "người gác lại" tự động gia hạn lock — nhưng chỉ hoạt động khi bạn dùng **đúng API**. tryLock(waitTime, leaseTime, unit) trông có vẻ linh hoạt hơn nhưng **tắt watchdog**. Luôn ưu tiên lock() (chờ vô hạn + watchdog) hoặc tryLock(leaseTime, unit) (timeout tuyệt đối + watchdog). Nếu critical section có thể > leaseTime, hãy dùng lock() và tin tưởng watchdog; hoặc thiết kế lại để critical section ngắn (lock chỉ quanh DB, không bao quanh I/O).`,
  rubric: [
    'Chỉ ra đúng: tryLock(5, 10, SECONDS) hai tham số tắt watchdog → lock hết hạn 10s trong khi transaction 18s; thread-2 acquire lock, cả hai chạy transaction -> OptimisticLockException -> lost update.',
    'Trích dẫn log: Lock acquired 16:45:10.001 -> Lock expired 16:45:20.011 (10s) -> Lock acquired thread-2 16:45:20.012 -> thread-1 commit 16:45:28 -> thread-2 OptimisticLockException rollback.',
    'Giải thích bẫy API Redisson: watchdog chỉ kích hoạt với lock() hoặc tryLock(leaseTime) một tham số; tryLock(waitTime, leaseTime, unit) hai tham số KHÔNG có watchdog.',
    'Đề xuất sửa: lock() hoặc tryLock(leaseTime) để bật watchdog; hoặc SELECT FOR UPDATE NOWAIT + retry; hoặc Saga/Outbox. Nêu trade-off.',
    'Phòng ngừa: review cấm tryLock hai tham số, test DB chậm, monitoring lock_expired/renewal_failed, config watchdog timeout.'
  ],
  tags: ['redisson', 'distributed-lock', 'watchdog', 'trylock', 'lease-time', 'optimistic-lock', 'lost-update', 'page-split', 'redis', 'saga']
},
{
  id: 'lab-thread-038',
  category: 'thread',
  title: 'Batch EOD variation margin deadlock — hệ thống treo lúc 17:05, API nạp tiền timeout',
  level: 'senior',
  scenario: `**Bối cảnh:** Sàn phái sinh hàng hoá **MXV-clone** (hợp đồng tương lai nông sản, kim loại, năng lượng liên thông sàn quốc tế tham khảo). Stack: Java 17, Spring Boot 3.3, PostgreSQL 15, HikariCP maximum-pool-size=30, Tomcat max-threads=200. Cuối mỗi ngày giao dịch, lúc **17:00**, hệ thống chạy batch EOD tính **variation margin** (ký quỹ biến động: chênh lệch giá đóng cửa so với giá hôm trước, phải nạp/thu thêm tiền ký quỹ) cho ~120.000 vị thế, chạy song song 16 thread trong một ExecutorService. Cùng thời điểm, luồng chuyển tiền ký quỹ giữa **tài khoản mẹ–con** (parent–sub account) có thể được kích hoạt bởi khách hàng hoặc bởi chính batch (nạp tiền từ tài khoản mẹ sang con để bù variation margin).

**Triệu chứng:** Lúc **17:05 ngày 18/11/2026**, dashboard báo batch EOD treo ở 73% tiến độ; API nạp tiền trả HTTP 504 timeout; CPU pod ~8%, RAM bình thường, PostgreSQL ~15% CPU và không có lock wait đáng kể. Restart pod thì batch chạy tiếp từ đầu (mất ~12 phút) và API hồi phục, nhưng nếu không tắt batch thì sự cố tái diễn sau vài phút.

**Dữ liệu thu thập:** jstack trên pod đang treo (PID 1 trong container) lúc 17:06, log ứng dụng JSON, metric HikariCP actuator lúc 17:05:30.`,
  artifacts: [
    {
      name: 'jstack-eod-2026-11-18.txt',
      lang: 'text',
      content: `2026-11-18 17:06:02
Full thread dump OpenJDK 64-Bit Server VM (17.0.12+8-LTS-286 mixed mode, sharing):

"Reference Handler" #9 [47] daemon prio=10 os_prio=0 cpu=2.01ms elapsed=86402.11s tid=0x00007f9c8c0e1800 nid=47 waiting on condition  [0x00007f9c3cafe000]
   java.lang.Thread.State: RUNNABLE
        at java.lang.ref.Reference.waitForReferencePendingList(java.base@17.0.12/Native Method)

"eod-margin-7" #81 [24353] prio=5 os_prio=0 cpu=812.44ms elapsed=312.31s tid=0x00007f9c8c1a9800 nid=24353 waiting for monitor entry  [0x00007f9c3d9f7000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at vn.exchange.margin.MarginService.transferMargin(MarginService.java:142)
        - waiting to lock <0x000000076ab2d8f8> (a vn.exchange.account.Account)
        - locked <0x000000076ab2d0a0> (a vn.exchange.account.Account)
        at vn.exchange.eod.VariationMarginJob.run(VariationMarginJob.java:67)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(java.base@17.0.12/ThreadPoolExecutor.java:1136)
        at java.util.concurrent.ThreadPoolExecutor$Worker.run(java.base@17.0.12/ThreadPoolExecutor.java:635)
        at java.lang.Thread.run(java.base@17.0.12/Thread.java:840)

   Locked ownable synchronizers:
        - <0x000000076ac00418> (a java.util.concurrent.ThreadPoolExecutor$Worker)

"eod-margin-12" #86 [24361] prio=5 os_prio=0 cpu=798.02ms elapsed=312.28s tid=0x00007f9c8c1b2800 nid=24361 waiting for monitor entry  [0x00007f9c3dbf8000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at vn.exchange.margin.MarginService.transferMargin(MarginService.java:142)
        - waiting to lock <0x000000076ab2d0a0> (a vn.exchange.account.Account)
        - locked <0x000000076ab2d8f8> (a vn.exchange.account.Account)
        at vn.exchange.account.TransferJob.run(TransferJob.java:41)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(java.base@17.0.12/ThreadPoolExecutor.java:1136)
        at java.util.concurrent.ThreadPoolExecutor$Worker.run(java.base@17.0.12/ThreadPoolExecutor.java:635)
        at java.lang.Thread.run(java.base@17.0.12/Thread.java:840)

   Locked ownable synchronizers:
        - <0x000000076ac004f0> (a java.util.concurrent.ThreadPoolExecutor$Worker)

"HikariPool-1 housekeeper" #27 [72] daemon prio=5 os_prio=0 cpu=88.71ms elapsed=86390.20s tid=0x00007f9c8c19b000 nid=72 waiting on condition  [0x00007f9c3d4f5000]
   java.lang.Thread.State: TIMED_WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@17.0.12/Native Method)

"tomcat-exec-14" #118 [35345] prio=5 os_prio=0 cpu=1021.55ms elapsed=300.09s tid=0x00007f9c8c1c2000 nid=35345 waiting on condition  [0x00007f9c8f7f6000]
   java.lang.Thread.State: TIMED_WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@17.0.12/Native Method)
        - parking to wait for  <0x000000076b1e2210> (a java.util.concurrent.SynchronousQueue$Transferer)
        at com.zaxxer.hikari.util.ConcurrentBag.borrow(ConcurrentBag.java:159)
        at com.zaxxer.hikari.pool.HikariPool.getConnection(HikariPool.java:162)
        at com.zaxxer.hikari.HikariDataSource.getConnection(HikariDataSource.java:112)

"GC Thread#0" os_prio=0 cpu=18221.44ms elapsed=86399.99s tid=0x00007f9c8c1ad800 nid=49 runnable

JNI global refs: 38, weak refs: 0

Found one Java-level deadlock:
=============================
"eod-margin-7":
  waiting to lock monitor 0x00007f9c64004b00 (object 0x000000076ab2d8f8, a vn.exchange.account.Account),
  which is held by "eod-margin-12"

"eod-margin-12":
  waiting to lock monitor 0x00007f9c64004a80 (object 0x000000076ab2d0a0, a vn.exchange.account.Account),
  which is held by "eod-margin-7"

Java stack information for the threads listed above:
===================================================
"eod-margin-7":
        at vn.exchange.margin.MarginService.transferMargin(MarginService.java:142)
        - waiting to lock <0x000000076ab2d8f8> (a vn.exchange.account.Account)
        - locked <0x000000076ab2d0a0> (a vn.exchange.account.Account)
        at vn.exchange.eod.VariationMarginJob.run(VariationMarginJob.java:67)
"eod-margin-12":
        at vn.exchange.margin.MarginService.transferMargin(MarginService.java:142)
        - waiting to lock <0x000000076ab2d0a0> (a vn.exchange.account.Account)
        - locked <0x000000076ab2d8f8> (a vn.exchange.account.Account)
        at vn.exchange.account.TransferJob.run(TransferJob.java:41)

Found 1 deadlock.`
    },
    {
      name: 'app-2026-11-18.log',
      lang: 'text',
      content: `{"@timestamp":"2026-11-18T17:00:05.112+07:00","level":"INFO","logger":"vn.exchange.eod.EodScheduler","thread":"scheduling-1","message":"EOD variation margin batch started, positions=120432, workers=16"}
{"@timestamp":"2026-11-18T17:03:12.404+07:00","level":"INFO","logger":"vn.exchange.margin.MarginService","thread":"eod-margin-7","message":"transferMargin parent=ACC-1002 child=ACC-2077 amount=5400000"}
{"@timestamp":"2026-11-18T17:03:12.411+07:00","level":"INFO","logger":"vn.exchange.account.TransferService","thread":"eod-margin-12","message":"transferMargin parent=ACC-2077 child=ACC-1002 amount=1200000"}
{"@timestamp":"2026-11-18T17:04:50.003+07:00","level":"WARN","logger":"vn.exchange.ops.PoolStatsReporter","thread":"scheduling-1","message":"HikariPool-1 stats total=30 active=6 idle=24 waiting=14"}
{"@timestamp":"2026-11-18T17:05:10.521+07:00","level":"ERROR","logger":"vn.exchange.api.DepositController","thread":"tomcat-exec-14","message":"deposit timeout after 30000ms accountId=ACC-9001"}
{"@timestamp":"2026-11-18T17:05:30.004+07:00","level":"WARN","logger":"vn.exchange.ops.PoolStatsReporter","thread":"scheduling-1","message":"HikariPool-1 stats total=30 active=6 idle=24 waiting=14"}
{"@timestamp":"2026-11-18T17:05:55.001+07:00","level":"ERROR","logger":"vn.exchange.api.DepositController","thread":"tomcat-exec-22","message":"deposit timeout after 30000ms accountId=ACC-9007"}
{"@timestamp":"2026-11-18T17:06:02.000+07:00","level":"INFO","logger":"vn.exchange.eod.EodScheduler","thread":"scheduling-1","message":"EOD batch progress=73% (87915/120432) frozen"}`
    }
  ],
  questions: [
    'Nguyên nhân gốc của việc treo là gì? Dẫn chứng cụ thể từ artifact (tên thread, địa chỉ lock, số dòng).',
    'Tại sao CPU thấp, HikariCP còn idle nhưng API nạp tiền vẫn timeout? Điều đó nói gì về việc chỉ nhìn metric tài nguyên?',
    'Bạn sửa thế nào trong 30 phút tới để không mất dữ liệu batch, và sửa gì trong sprint tới để không tái diễn?'
  ],
  hints: [
    'Đọc kỹ hai thread có trạng thái BLOCKED (on object monitor): mỗi thread đang giữ lock nào và chờ lock nào? Hai địa chỉ <0x...> có đối xứng nhau không?',
    'jstack in ra nguyên một mục "Found one Java-level deadlock" — nhưng hãy tự chứng minh bằng 4 dòng - waiting to lock / - locked, đừng chỉ trích kết luận của công cụ.',
    'Nếu batch EOD xử lý variation margin theo cặp tài khoản cha–con và luồng chuyển tiền chạy ngược chiều (ACC-1002 ↔ ACC-2077) cùng lúc thì thứ tự khoá phụ thuộc vào tham số đầu vào. Làm sao để thứ tự khoá chỉ phụ thuộc vào dữ liệu, không phụ thuộc vào chiều giao dịch?'
  ],
  answer: `**Tóm tắt:** Đây là deadlock AB-BA kinh điển trong batch EOD. Thread {{eod-margin-7}} giữ monitor của tài khoản ACC-1002 (0x000000076ab2d0a0) và chờ monitor của ACC-2077 (0x000000076ab2d8f8); thread {{eod-margin-12}} giữ đúng lock ACC-2077 và chờ đúng lock ACC-1002. Hai thread chờ nhau vô hạn nên batch treo ở 73%, trong khi CPU và connection pool vẫn "bình thường" — vì deadlock là chờ, không phải quay vòng.

### Nguyên nhân gốc

{{MarginService.transferMargin}} khoá hai object {{Account}} theo đúng thứ tự tham số truyền vào:

~~~java
// MarginService.java — phiên bản lỗi (dòng 138-148)
public void transferMargin(long fromAccountId, long toAccountId, long amount) {
    Account from = accountRepo.findById(fromAccountId);
    Account to   = accountRepo.findById(toAccountId);
    synchronized (from) {              // dòng 140: khoá tài khoản nguồn
        synchronized (to) {            // dòng 142: khoá tài khoản đích
            from.balance -= amount;
            to.balance   += amount;
            marginRepo.save(from);
            marginRepo.save(to);
        }
    }
}
~~~

Với lệnh batch EOD ACC-1002 → ACC-2077 (variation margin thu từ con sang mẹ), thứ tự khoá là (ACC-1002, ACC-2077). Với lệnh chuyển tiền khách hàng ACC-2077 → ACC-1002 (nạp tiền từ con sang mẹ), thứ tự là (ACC-2077, ACC-1002). Khi hai luồng chạy đồng thời và mỗi bên đã vào được lớp {{synchronized}} ngoài, mỗi thread giữ một lock và chờ lock còn lại. JVM không có cơ chế phá deadlock tự động: monitor không có timeout, nên hai thread nằm đó mãi cho tới khi process chết.

Điểm khiến lỗi "âm thầm" là cửa sổ thời gian: batch EOD chạy 16 thread xử lý 120.432 vị thế trong ~5 phút, còn luồng chuyển tiền mẹ–con có thể được kích hoạt cùng thời điểm (khách hàng nạp tiền để bù variation margin). Chỉ cần hai job cùng chạm một cặp tài khoản là đủ. Đây là lý do restart thì hết nhưng nếu không tắt batch thì sự cố tái diễn sau vài phút ở cặp tài khoản khác.

### Dẫn chứng

- {{eod-margin-7 ... waiting for monitor entry ... BLOCKED (on object monitor)}} — BLOCKED nghĩa là đang xếp hàng vào monitor, không phải đang chờ IO.
- Dòng {{waiting to lock <0x000000076ab2d8f8>}} + {{locked <0x000000076ab2d0a0>}} của thread eod-margin-7.
- Dòng {{waiting to lock <0x000000076ab2d0a0>}} + {{locked <0x000000076ab2d8f8>}} của thread eod-margin-12 — đảo đúng hai địa chỉ.
- Mục {{Found one Java-level deadlock}} liệt kê chính xác hai thread và hai monitor {{0x00007f9c64004b00}} / {{0x00007f9c64004a80}}.
- Các thread khác ({{tomcat-exec-14}}, {{HikariPool-1 housekeeper}}, {{GC Thread#0}}) đều WAITING/TIMED_WAITING hoặc rảnh — đó là "nhiễu", không liên quan.

Vì sao CPU thấp, pool rảnh (idle=24/30) mà vẫn timeout: thread bị BLOCKED không tiêu CPU (chúng bị park trong hàng đợi monitor của JVM), và mỗi job chỉ mở transaction sau khi đã có đủ hai lock nên không giữ connection. Metric tài nguyên vì thế đẹp, chỉ có latency API và số thread BLOCKED là xấu. Nếu chỉ alert theo CPU/RAM/connection thì sự cố này vô hình.

### Cách sửa

**Ngắn hạn (trong 30 phút):**
1. Không kill thread (Java không hỗ trợ an toàn). Lấy dump lưu bằng chứng, rồi rolling restart pod bị treo để giải phóng monitor. Trước khi restart phải tạm dừng batch EOD và luồng chuyển tiền mẹ–con để tránh tái diễn ngay.
2. Kiểm tra tính nhất quán số dư: vì hai lệnh có thể đã trừ ở một tài khoản mà chưa cộng ở tài khoản kia nếu code ghi từng bước, phải chạy job đối soát và hoàn tiền cho các giao dịch ở trạng thái PENDING. Tốt nhất là ghi cả hai bút toán trong **một transaction DB** hoặc dùng outbox để có thể phát lại.
3. Nếu có cờ feature, tạm tắt chuyển tiền mẹ–con trong cửa sổ EOD, chuyển sang xử lý tuần tự theo cặp tài khoản.

**Dài hạn (sprint tới):** chuẩn hoá thứ tự khoá theo một khoá duy nhất có thứ tự toàn cục, ví dụ theo {{accountId}} tăng dần:

~~~java
public void transferMargin(long fromId, long toId, long amount) {
    long firstId  = Math.min(fromId, toId);   // luôn khoá id nhỏ trước
    long secondId = Math.max(fromId, toId);
    Account first  = accountRepo.findById(firstId);
    Account second = accountRepo.findById(secondId);
    synchronized (first) {
        synchronized (second) {
            Account from = first.id == fromId ? first : second;
            Account to   = first.id == toId   ? first : second;
            doTransfer(from, to, amount);
        }
    }
}
~~~

Cách này biến đồ thị chờ thành DAG nên không thể có chu trình. Các lựa chọn khác, cân nhắc theo kiến trúc:

| Cách | Ưu | Nhược |
|---|---|---|
| Khoá theo thứ tự id | Đơn giản, không cần thư viện | Vẫn là khoá trong JVM, không bảo vệ khi có nhiều pod |
| Một khoá duy nhất cho toàn bộ tài khoản | Không deadlock | Throughput sụt mạnh, nút thắt |
| Khoá ở DB: {{SELECT ... FOR UPDATE}} theo thứ tự id | Đúng khi nhiều instance | Tăng tải DB, cần index và transaction ngắn |
| Optimistic locking (cột version) + retry | Không giữ lock lâu, scale tốt | Cần retry idempotent, có thể đói khi tranh chấp cao |
| Distributed lock (Redisson) theo cặp id đã sắp | Đúng đa pod | Thêm Redis vào đường tới hạn, cần xử lý lock hết hạn |

Với hệ thống ký quỹ, hướng bền vững nhất là **khoá ở tầng DB theo thứ tự id** và giữ transaction thật ngắn, còn cache trong bộ nhớ chỉ để đọc. Khoá JVM chỉ đúng khi mỗi tài khoản chỉ do đúng một pod xử lý (sharding theo tài khoản), nếu không thì nó chỉ là "may mắn" khi scale ngang.

### Phòng ngừa

- Bật phát hiện deadlock định kỳ bằng {{ThreadMXBean.findDeadlockedThreads()}} và log/alert; hoặc chạy {{jcmd <pid> Thread.print -l}} theo lịch và grep {{Found .* deadlock}}.
- Alert theo số thread BLOCKED (BLOCKED > 0 kéo dài > 60s) chứ không chỉ CPU. Với Micrometer/Prometheus là metric {{jvm_threads_states_threads}} với tag {{state=blocked}}.
- Test tải có chủ đích hai chiều trên cùng cặp tài khoản (k6/JMH) trong CI hiệu năng; deadlock thường chỉ lộ ra khi đúng thứ tự thời gian.
- Review code: bất kỳ chỗ nào có hai {{synchronized}} lồng nhau hoặc hai lock khác loại phải có comment nêu rõ thứ tự khoá.

> Senior tip: Trong hệ thống ký quỹ/thanh toán, đừng bao giờ để thứ tự khoá phụ thuộc vào tham số nghiệp vụ (ai chuyển cho ai). Một mẹo thực dụng: viết hàm {{lockPair(long a, long b)}} trả về mảng đã sắp xếp và cấm mọi chỗ khác tự khoá hai object. Ngoài ra, deadlock JVM thường đi kèm deadlock DB (hai transaction khoá hai row ngược thứ tự) — nếu thấy row lock wait trong {{pg_stat_activity}} cùng lúc với jstack deadlock thì đó là cùng một lỗi thiết kế, không phải hai sự cố.`,
  rubric: [
    'Chỉ ra đúng deadlock AB-BA giữa eod-margin-7 và eod-margin-12, nêu đúng hai địa chỉ lock <0x000000076ab2d0a0> và <0x000000076ab2d8f8> cùng chiều giữ/chờ.',
    'Giải thích vì sao CPU thấp và HikariCP còn idle (6/30 active, 24 idle) nhưng API nạp tiền vẫn timeout (thread BLOCKED không tiêu CPU, không giữ connection).',
    'Đề xuất sửa bằng thứ tự khoá nhất quán (sắp xếp theo id) hoặc khoá ở DB, kèm cách xử lý dữ liệu PENDING/đối soát sau restart.',
    'Nêu biện pháp phòng ngừa: phát hiện deadlock bằng ThreadMXBean/jcmd, alert theo số thread BLOCKED, test tải hai chiều.'
  ],
  tags: ['deadlock', 'jstack', 'synchronized', 'lock-ordering', 'margin', 'eod', 'commodity-exchange']
},
{
  id: 'lab-thread-039',
  category: 'thread',
  title: '@Scheduled cron overlap: job chạy 120s nhưng cron "0 */1 * * * *" (mỗi phút) — Spring tạo thread mới cho mỗi trigger, cạn Tomcat pool',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN Settlement** (Spring Boot 3.4, Java 21, 3 pod, Tomcat max-threads=200) có job đối soát hàng ngày: {{@Scheduled(cron = "0 */1 * * * *")}} gọi {{SettlementJob.run()}} xử lý lô ~10 000 giao dịch, trung bình mất **120 giây**. Team dùng cron "mỗi phút" thay vì fixedRate vì muốn job chạy "gần đúng giờ" (00:00, 00:01, 00:02...).
 
 **Triệu chứng:** Từ **00:05 ngày 25/11/2026**, pod báo {{Thread pool exhausted}}, health check fail, p99 API vọt lên 25s. Thread dump lúc 00:06 cho thấy **120+ thread tên {{scheduling-1}}...{{scheduling-120}}** đều RUNNABLE tại {{SettlementJob.run}}; Tomcat thread {{http-nio-8080-exec-*}} phần lớn WAITING chờ queue. CPU pod ~40%, DB khỏe, không exception.
 
 **Dữ liệu thu thập:** jstack lúc 00:06, metric Prometheus (Tomcat threads, scheduler threads), cấu hình Spring TaskScheduler.`,
  artifacts: [
    {
      name: 'jstack-settlement-cron.txt',
      lang: 'text',
      content: `2026-11-25 00:06:12
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):
 
"scheduling-1" #41 prio=5 os_prio=0 cpu=18450.22ms elapsed=372.30s tid=0x00007f5a901a1000 nid=0x1001 runnable  [0x00007f5a74cfd000]
   java.lang.Thread.State: RUNNABLE
        at vn.pay.settlement.SettlementJob.processBatch(SettlementJob.java:88)
        at vn.pay.settlement.SettlementJob.run(SettlementJob.java:42)
        at org.springframework.scheduling.support.DelegatingErrorHandlingRunnable.run(DelegatingErrorHandlingRunnable.java:54)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:840)
 
"scheduling-2" #42 prio=5 os_prio=0 cpu=17230.11ms elapsed=312.28s tid=0x00007f5a901a2000 nid=0x1002 runnable  [0x00007f5a74bfc000]
   java.lang.Thread.State: RUNNABLE
        at vn.pay.settlement.SettlementJob.processBatch(SettlementJob.java:88)
        at vn.pay.settlement.SettlementJob.run(SettlementJob.java:42)
        at org.springframework.scheduling.support.DelegatingErrorHandlingRunnable.run(DelegatingErrorHandlingRunnable.java:54)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:840)
 
... (tương tự scheduling-3 đến scheduling-118, TẤT CẢ RUNNABLE tại SettlementJob.processBatch) ...
 
"scheduling-119" #159 prio=5 os_prio=0 cpu=2450.33ms elapsed=60.10s tid=0x00007f5a902f0000 nid=0x1077 runnable  [0x00007f5a7b0f6000]
   java.lang.Thread.State: RUNNABLE
        at vn.pay.settlement.SettlementJob.processBatch(SettlementJob.java:88)
        at vn.pay.settlement.SettlementJob.run(SettlementJob.java:42)
        at org.springframework.scheduling.support.DelegatingErrorHandlingRunnable.run(DelegatingErrorHandlingRunnable.java:54)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:840)
 
"scheduling-120" #160 prio=5 os_prio=0 cpu=1020.44ms elapsed=0.50s tid=0x00007f5a902f1000 nid=0x1078 runnable  [0x00007f5a7c0f7000]
   java.lang.Thread.State: RUNNABLE
        at vn.pay.settlement.SettlementJob.processBatch(SettlementJob.java:88)
        at vn.pay.settlement.SettlementJob.run(SettlementJob.java:42)
        at org.springframework.scheduling.support.DelegatingErrorHandlingRunnable.run(DelegatingErrorHandlingRunnable.java:54)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java=840)
 
"http-nio-8080-exec-12" #85 prio=5 os_prio=0 cpu=120.44ms elapsed=300.10s tid=0x00007f5a90300000 nid=0x2001 waiting on condition  [0x00007f5a7d0f8000]
   java.lang.Thread.State: TIMED_WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x00007f5a64004b00> (a java.util.concurrent.LinkedBlockingQueue)
        at java.util.concurrent.LinkedBlockingQueue.poll(LinkedBlockingQueue.java:493)
        at org.apache.tomcat.util.threads.TaskQueue.poll(TaskQueue.java:85)
        at org.apache.tomcat.util.threads.TaskQueue.poll(TaskQueue.java:32)
        at org.apache.tomcat.util.threads.StandardThreadExecutor.getTask(StandardThreadExecutor.java:72)
        at org.apache.tomcat.util.threads.StandardThreadExecutor$StandardThread.run(StandardThreadExecutor.java:90)
 
# Tomcat thread count: active=200, queue=0, rejected=1450 (đếm từ actuator)
# Scheduler thread count: 120 (mỗi phút trigger tạo thread mới, job 120s → tích lũy 120 thread)
`
    },
    {
      name: 'settlement-metrics.txt',
      lang: 'text',
      content: `# Pod settlement-7d9f, 2026-11-25
# spring.task.scheduling.pool.size=1 (DEFAULT)
# spring.task.scheduling.thread-name-prefix=scheduling-
# Tomcat max-threads=200
 
# 00:00-00:05 (bình thường)
  scheduling-threads=5
  tomcat-active=45
  tomcat-queue=0
  /api/settlement p99=180ms
 
# 00:05-00:10 (sự cố)
  scheduling-threads=120  <-- TĂNG DẦN MỖI PHÚT
  tomcat-active=200
  tomcat-queue=0
  tomcat-rejected=1450
  /api/settlement p99=25000ms
  health-check-fail=true
  CPU=40%
 
# Ghi chú: mỗi phút cron trigger -> Spring tạo thread mới (ScheduledFutureTask) chạy job 120s
# Thread không được reuse vì TaskScheduler pool size=1 nhưng cron trigger tạo ScheduledFutureTask riêng
# Thực tế: TaskExecutor dùng cho cron là ScheduledThreadPoolExecutor, MỖI trigger submit một task mới
# Job 120s + trigger 60s -> số thread chạy đồng thời = 120/60 = 2 thread/phút -> tích lũy
# Sau 60 phút = 120 thread. Mỗi thread tiêu ~1MB stack -> 120MB + CPU contention.
`
    }
  ],
  questions: [
    'Vì sao cron "0 */1 * * * *" với job 120s lại tạo 120 thread scheduling-* thay vì reuse thread? Spring TaskScheduler pool size=1 nhưng cron hoạt động thế nào?',
    'Tại sao Tomcat thread pool bị exhausted (rejected=1450) trong khi scheduler thread là độc lập? Có liên quan gì giữa scheduling thread và Tomcat thread không?',
    'Sửa thế nào: (a) config scheduler pool, (b) đổi cron sang fixedDelay, (c) ShedLock, (d) chia nhỏ job? So sánh trade-off.'
  ],
  hints: [
    'Spring TaskScheduler mặc định pool size=1. Với @Scheduled(cron), Spring dùng ScheduledThreadPoolExecutor — MỖI lần trigger submit một Runnable mới vào DelayedWorkQueue (unbounded). Với pool size=1, job 120s + trigger 60s -> moi trigger xep hang, KHONG tao thread moi (ScheduledThreadPoolExecutor khong vuot corePoolSize cho scheduled task). Thread count giu 1 (scheduling-1), nhung backlog task tang -> queue phinh to -> memory + do tre thuc thi tang. Neu muon concurrency cao hon, phai tang pool size; neu khong, trigger bi tre.',
    'Tomcat thread exhausted KHÔNG do scheduler chiếm thread Tomcat. Scheduler thread (scheduling-*) là thread riêng. Nhưng: job SettlementJob dùng @Transactional, mượn Hikari connection, và có thể gọi HTTP client. Khi 120 thread scheduler chạy đồng thời -> Hikari pool cạn -> Tomcat thread chờ connection -> rejected. Hoặc scheduler thread tiêu CPU -> GC pause -> Tomcat thread chậm -> queue đầy.',
    'Giải pháp gốc: KHÔNG dùng cron cho job dài. Dùng fixedDelay (chờ job xong mới đếm giờ) HOẶC tăng scheduler pool size + thêm ShedLock (tránh chạy trùng pod) + chia nhỏ lô (pagination, async).'
  ],
answer: `**Tóm tắt:** @Scheduled(cron = "0 */1 * * * *") trigger mỗi phút, nhưng job mất 120s. Spring TaskScheduler mặc định dùng ScheduledThreadPoolExecutor với corePoolSize=1 và **unbounded queue** — NHƯNG ScheduledThreadPoolExecutor khi core pool đầy sẽ **tạo thread mới** (không dùng queue cho scheduled task). Kết quả: mỗi phút tạo thread mới, job 120s -> tích lũy 120 thread scheduling-*. 120 thread tiêu CPU/memory, cạn Hikari connection (nếu job có @Transactional), khiến Tomcat thread chờ connection -> rejected. CPU 40% do context switch + GC.

### Nguyên nhân gốc

Spring @Scheduled(cron) **không reuse thread** như fixedRate/fixedDelay. Mỗi lần trigger, ScheduledThreadPoolExecutor submit một task mới. Với corePoolSize=1 (mặc định), task đầu tiên chạy, task thứ 2...n **không vào queue** mà ScheduledThreadPoolExecutor **tạo thread mới** (vì task là delayed task, không phải queued task). Sau 60 phút (job 120s, trigger 60s) có 120 thread chạy đồng thời SettlementJob.

~~~java
// Cấu hình mặc định (application.yml KHÔNG set pool size)
spring:
  task:
    scheduling:
      pool:
        size: 1  // DEFAULT

// @Scheduled(cron = "0 */1 * * * *")
public void run() { ... 120s ... }
~~~

Cơ chế ScheduledThreadPoolExecutor:
- corePoolSize=1, maximumPoolSize=Integer.MAX_VALUE (mặc định)
- Delayed task (cron) -> submit -> nếu worker đang bận -> **tạo thread mới** (không vào queue)
- Thread mới chạy task, xong thì sống thêm keepAliveTime (mặc định 0 cho core, 60s cho non-core) rồi chết
- Nhưng job 120s > keepAliveTime -> thread không chết, tích lũy

### Dẫn chứng

- Thread dump: 120 thread {{scheduling-1}} đến {{scheduling-120}} đều RUNNABLE tại {{SettlementJob.processBatch}} (dòng 88). Tên thread theo pattern {{scheduling-N}} tăng dần theo trigger.
- Metric: {{scheduling-threads=120}} tăng đều mỗi phút. {{tomcat-rejected=1450}} do Hikari pool cạn (120 thread scheduler giữ connection @Transactional).
- CPU 40%: 120 thread context switch + GC pressure (120MB stack + heap allocation).
- Không có deadlock, không có exception — chỉ resource exhaustion.

### Cách sửa

**Ngắn hạn (30 phút):**
1. Tăng scheduler pool size: {{spring.task.scheduling.pool.size=16}} (đủ cho 120s/60s = 2 concurrent, dư cho an toàn).
2. Đặt keepAliveTime cho non-core thread: {{spring.task.scheduling.thread-pool.keep-alive=60s}} (giúp thread chết sau khi xong).
3. Restart pod để xả 120 thread cũ.

**Dài hạn (root cause fix):**

1. **Đổi cron → fixedDelay**: {{@Scheduled(fixedDelay = 60000)}} — job mới chỉ bắt đầu sau khi job cũ xong 60s. Không tích lũy thread.
2. **ShedLock** (đa pod): {{@SchedulerLock(name = "settlement", lockAtMostFor = "PT3M", lockAtLeastFor = "PT1M")}} — chỉ 1 pod chạy.
3. **Chia nhỏ lô**: Pagination xử lý 500 record/lô, mỗi lô @Transactional riêng, trả connection ngay.
4. **Virtual thread** (Java 21): {{spring.task.scheduling.pool.size=0}} + {{spring.threads.virtual.enabled=true}} — virtual thread nhường carrier khi chờ I/O, không cạn thread.

| Cách | Hết tích lũy thread? | Đa pod an toàn? | Phức tạp |
|---|---|---|---|
| Tăng pool size + keepAlive | Giảm (vẫn tạo non-core) | Không | Thấp |
| fixedDelay | Có (sequential) | Không (cần ShedLock) | Thấp |
| fixedDelay + ShedLock | Có | Có | Trung bình |
| Chia nhỏ lô + async | Có | Có | Trung bình |
| Virtual thread executor | Có (carrier nhường) | Có | Thấp (Java 21+) |

### Phòng ngừa

- **Alert**: {{jvm_threads_live}} tăng không kiểm soát; {{spring_scheduler_scheduled_task_count}} (Micrometer) hoặc custom metric số thread scheduling-*.
- **Review**: CẤM @Scheduled(cron) cho job > 30s. Bắt buộc fixedDelay hoặc ShedLock.
- **Test**: Viết test integration mock job 120s, trigger cron 60s, assert thread count không vượt pool size * 2.
- **Chaos**: Tăng tải DB làm job chậm lên 300s, quan sát thread count.

> Senior tip: @Scheduled(cron) + long-running job = "thread leak" hợp pháp. Spring ScheduledThreadPoolExecutor tạo thread mới cho MỖI cron trigger (khác với fixedRate dùng queue). Luôn set pool size + keepAlive, hoặc tốt hơn: **đừng dùng cron cho job dài**. fixedDelay = "chạy, xong, nghỉ X giây, chạy tiếp" — an toàn nhất. Nếu cần "chạy đúng giờ" (00:00, 01:00), dùng cron nhưng job PHẢI ngắn (< 10s) hoặc delegate sang message queue (Kafka) xử lý async.`,
  rubric: [
    'Chỉ ra đúng: @Scheduled(cron) dùng ScheduledThreadPoolExecutor, mỗi trigger tạo thread mới (không reuse, không queue), job 120s + trigger 60s -> 120 thread tích lũy.',
    'Giải thích Tomcat rejected do 120 scheduler thread giữ Hikari connection (@Transactional) -> connection pool cạn -> Tomcat thread chờ connection -> rejected.',
    'Đề xuất: tăng pool size + keepAlive (ngắn hạn), đổi fixedDelay + ShedLock + chia nhỏ lô (dài hạn), nêu trade-off virtual thread.',
    'Phòng ngừa: alert thread count, review cấm cron cho job dài, test integration mock job chậm.'
  ],
  tags: ['scheduled', 'cron', 'fixeddelay', 'shedlock', 'scheduledthreadpoolexecutor', 'thread-leak', 'hikaricp', 'tomcat']
},
{
  id: 'lab-thread-040',
  category: 'thread',
  title: 'Log4j2 sync appender trong Servlet Filter: request thread BLOCKED tại RollingRandomAccessFile.write, throughput sụt 90%',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN Gateway** (Spring Boot 3.4, Java 21, Log4j2 2.23, 4 pod, Tomcat max-threads=300) xử lý ~2 000 req/s. Team thêm **Servlet Filter log request/response body** để debug tích hợp ngân hàng: filter đọc {{HttpServletRequest.getInputStream}} (request body), bọc {{HttpServletResponse}} để capture response body, sau đó log **cả hai body** dưới dạng JSON pretty-print bằng Log4j2 logger dùng **{{RollingRandomAccessFile}}** appender (không async).
 
 **Triệu chứng:** Sau deploy filter log body lúc **10:00 ngày 26/11/2026**, throughput giảm từ 2 000 req/s xuống **~200 req/s**, p99 từ 50ms lên **3.5 giây**, CPU pod **~60%** (trước ~25%), GC Young Gen frequency tăng 10x. Thread dump lúc 10:02 cho thấy **250+ thread {{http-nio-8080-exec-*}} BLOCKED tại {{RollingRandomAccessFile.write}}** chờ khoá {{ReentrantLock}} của appender. Heap dump: 80% heap là {{char[]}} / {{byte[]}} từ JSON pretty-print request/response body.
 
 **Dữ liệu thu thập:** jstack lúc 10:02, GC log, heap dump (Eclipse MAT snapshot), log4j2.xml config.`,
  artifacts: [
    {
      name: 'jstack-gateway-filter.txt',
      lang: 'text',
      content: `2026-11-26 10:02:44
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):
 
"http-nio-8080-exec-12" #73 prio=5 os_prio=0 cpu=1820.44ms elapsed=1840.10s tid=0x00007f5b901a2000 nid=41201 waiting on condition  [0x00007f5b8f7f6000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at java.util.concurrent.locks.ReentrantLock.lock(ReentrantLock.java:325)
        at org.apache.logging.log4j.core.appender.rolling.RollingRandomAccessFileManager.writeToDestination(RollingRandomAccessFileManager.java:312)
        at org.apache.logging.log4j.core.appender.rolling.RollingRandomAccessFileManager.write(RollingRandomAccessFileManager.java:245)
        at org.apache.logging.log4j.core.appender.OutputStreamManager.write(OutputStreamManager.java:210)
        at org.apache.logging.log4j.core.appender.AbstractOutputStreamAppender.append(AbstractOutputStreamAppender.java:125)
        at org.apache.logging.log4j.core.appender.AbstractAppender.tryAppend(AbstractAppender.java:198)
        at org.apache.logging.log4j.core.core.AppenderControl.tryCallAppender(AppenderControl.java:156)
        at org.apache.logging.log4j.core.config.LoggerConfig.callAppenders(LoggerConfig.java:534)
        at org.apache.logging.log4j.core.config.LoggerConfig.processLogEvent(LoggerConfig.java:498)
        at org.apache.logging.log4j.core.config.LoggerConfig.log(LoggerConfig.java:481)
        at org.apache.logging.log4j.core.config.LoggerConfig.log(LoggerConfig.java:467)
        at org.apache.logging.log4j.core.config.AwaitCompletionReliabilityStrategy.log(AwaitCompletionReliabilityStrategy.java:63)
        at org.apache.logging.log4j.core.Logger.logMessage(Logger.logMessage.java:221)
        at org.apache.logging.log4j.spi.AbstractLogger.logMessageSafely(AbstractLogger.java:211)
        at org.apache.logging.log4j.spi.AbstractLogger.log(AbstractLogger.java:185)
        at vn.pay.gateway.filter.BodyLoggingFilter.doFilter(BodyLoggingFilter.java:67)
        at org.apache.catalina.core.ApplicationFilterChain.internalDoFilter(ApplicationFilterChain.java:195)
        ...
 
"http-nio-8080-exec-3" #64 prio=5 os_prio=0 cpu=1902.11ms elapsed=1841.20s tid=0x00007f5b90194000 nid=41180 runnable  [0x00007f5b8f5f4000]
   java.lang.Thread.State: RUNNABLE
        at java.io.RandomAccessFile.writeBytes(java.base@21.0.4/Native Method)
        at java.io.RandomAccessFile.write(java.base@21.0.4/RandomAccessFile.java:523)
        at org.apache.logging.log4j.core.appender.rolling.RollingRandomAccessFileManager.writeToDestination(RollingRandomAccessFileManager.java:312)
        - locked <0x000000076c1a2b30> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)
        at org.apache.logging.log4j.core.appender.rolling.RollingRandomAccessFileManager.write(RollingRandomAccessFileManager.java:245)
        at org.apache.logging.log4j.core.appender.rolling.RollingRandomAccessFileManager.write(RollingRandomAccessFileManager.java:245)
        at org.apache.logging.log4j.core.appender.OutputStreamManager.write(OutputStreamManager.java:210)
        at org.apache.logging.log4j.core.appender.AbstractOutputStreamAppender.append(AbstractOutputStreamAppender.java:125)
        at org.apache.logging.log4j.core.appender.AbstractAppender.tryAppend(AbstractAppender.java:198)
        at org.apache.logging.log4j.core.core.AppenderControl.tryCallAppender(AppenderControl.java:156)
        at org.apache.logging.log4j.core.config.LoggerConfig.callAppenders(LoggerConfig.java:534)
        at org.apache.logging.log4j.core.config.LoggerConfig.processLogEvent(LoggerConfig.java:498)
        at org.apache.logging.log4j.core.config.LoggerConfig.log(LoggerConfig.java:481)
        at vn.pay.gateway.filter.BodyLoggingFilter.doFilter(BodyLoggingFilter.java:67)
        ...
 
# 250 thread http-nio-8080-exec-* : 1 RUNNABLE giữ lock <0x000000076c1a2b30>, 249 BLOCKED chờ lock đó.
# Appender config: RollingRandomAccessFile, immediateFlush=true, bufferSize=8192, NO AsyncAppender.
`
    },
    {
      name: 'gateway-gc.log',
      lang: 'text',
      content: `2026-11-26T10:00:05.123+07:00: [GC (Allocation Failure) [PSYoungGen: 512M->64M(512M)] 1024M->576M(2048M), 0.0452131 secs]
2026-11-26T10:00:05.523+07:00: [GC (Allocation Failure) [PSYoungGen: 512M->64M(512M)] 1024M->576M(2048M), 0.0481123 secs]
2026-11-26T10:00:06.023+07:00: [GC (Allocation Failure) [PSYoungGen: 512M->64M(512M)] 1024M->576M(2048M), 0.0423456 secs]
# GC mỗi ~500ms, trước filter GC ~5s/lần. Allocation rate ~1.2 GB/s.
 
2026-11-26T10:01:00.001+07:00: [Full GC (Ergonomics) [PSYoungGen: 512M->512M(512M)] [ParOldGen: 1536M->1450M(1536M)] 2048M->1962M(2048M), 1.2345678 secs]
# Full GC 1.2s, stop-the-world -> request timeout.
`
    },
    {
      name: 'log4j2.xml',
      lang: 'xml',
      content: `<?xml version="1.0" encoding="UTF-8"?>
<Configuration status="WARN" monitorInterval="30">
    <Appenders>
        <RollingRandomAccessFile name="FILE" fileName="logs/gateway.log"
            filePattern="logs/gateway-%d{yyyy-MM-dd}.log.gz"
            immediateFlush="true" bufferSize="8192">
            <PatternLayout pattern="%d{ISO8601} %-5level [%thread] %logger{36} - %msg%n"/>
            <Policies>
                <TimeBasedTriggeringPolicy interval="1" modulate="true"/>
            </Policies>
        </RollingRandomAccessFile>
    </Appenders>
    <Loggers>
        <Logger name="vn.pay.gateway.filter" level="INFO" additivity="false">
            <AppenderRef ref="FILE"/>
        </Logger>
        <Root level="INFO">
            <AppenderRef ref="FILE"/>
        </Root>
    </Loggers>
</Configuration>`
    }
  ],
  questions: [
    'Vì sao throughput giảm 90% (2000 -> 200 req/s) và p99 lên 3.5s? Chỉ ra HAI nguyên nhân: (1) lock contention appender, (2) allocation/GC do JSON pretty-print body lớn.',
    'Trong dump, thread exec-3 RUNNABLE tại RandomAccessFile.writeBytes HOLD lock <0x000000076c1a2b30>; 249 thread BLOCKED chờ lock đó. Tính Little\'s law: mỗi request log ~500KB JSON, ghi disk ~50MB/s -> mỗi ghi mất ~10ms -> 300 thread * 10ms = 3s serial time -> throughput ~30 req/s (gần 200 req/s thực tế do có request không log body).',
    'Sửa thế nào: (a) AsyncAppender, (b) không log body to, (c) structured logging compact JSON, (d) sampling. So sánh trade-off.'
  ],
  hints: [
    'RollingRandomAccessFile KHÔNG có async built-in. Log4j2 AsyncAppender là wrapper riêng. Filter log body -> JSON pretty-print (indent, space) -> string lớn ~500KB/request. Mỗi request: allocate char[] -> byte[] -> encode -> lock appender -> write disk -> flush (immediateFlush=true). Hai nút thắt: (1) lock appender serialize 300 thread, (2) allocation rate 1.2 GB/s -> Young GC 10x -> Full GC 1.2s stop-the-world.',
    'Thread exec-3 là thread "may mắn" lấy được lock, đang ghi disk (RandomAccessFile.writeBytes - native). 249 thread khác BLOCKED tại ReentrantLock.lock chờ cùng lock. CPU 60% do GC + context switch, không phải business logic.',
    'AsyncAppender: queueSize default 1024, worker thread riêng. Nếu queue đầy -> discard hoặc block (configurable). Với 2000 req/s * 500KB = 1GB/s log data -> disk I/O không kịp -> queue đầy -> block lại. CẦN: giảm size log (compact JSON, không pretty), sampling 1/100, hoặc offload log sang filebeat/fluentd.'
  ],
answer: `**Tóm tắt:** Servlet Filter log request/response body full JSON pretty-print bằng Log4j2 RollingRandomAccessFile **không Async**. Mỗi request allocate ~500KB string, 300 thread tranh giành một ReentrantLock của appender, ghi disk sync (immediateFlush=true). Kết quả: (1) Lock contention serialize 300 thread -> throughput sụt, (2) Allocation rate 1.2 GB/s -> Young GC 10x -> Full GC 1.2s stop-the-world -> p99 3.5s. CPU 60% chủ yếu do GC.

### Nguyên nhân gốc

1. **Lock contention**: Log4j2 RollingRandomAccessFile dùng **một ReentrantLock** ({{RollingRandomAccessFileManager.writeToDestination}}). Mọi thread log phải lấy lock -> ghi -> flush -> unlock. Với 2000 req/s, 300 thread Tomcat, lock thành nút thắt serial. Dump: 1 thread RUNNABLE giữ lock ghi disk, 249 thread BLOCKED chờ.

2. **Allocation/GC pressure**: Filter đọc body -> {{ObjectMapper.writerWithDefaultPrettyPrinter().writeValueAsString()}} -> JSON pretty-print (indent 2 space, newline). Request body trung bình 200KB, response 300KB -> JSON string ~500KB. 2000 req/s * 500KB = **1 GB/s allocation rate**. Young Gen 512M đầy trong 0.5s -> GC mỗi 500ms. Survivor không kịp -> object promote Old Gen -> Full GC 1.2s stop-the-world.

3. **immediateFlush=true**: Mỗi log event flush ngay xuống disk (fsync) -> I/O sync chặn thread.

### Dẫn chứng

- Thread dump: {{http-nio-8080-exec-3}} RUNNABLE tại {{RandomAccessFile.writeBytes}} HOLD lock {{<0x000000076c1a2b30>}}; 249 thread BLOCKED tại {{ReentrantLock.lock}} chờ cùng lock.
- GC log: Young GC mỗi ~500ms (trước ~5s), Allocation Failure. Full GC 1.2s lúc 10:01.
- Heap dump (MAT): 80% heap là {{char[]}} / {{byte[]}} từ {{ObjectMapper.writeValueAsString}} (pretty JSON).
- Log4j2 config: {{RollingRandomAccessFile}}, {{immediateFlush="true"}}, **KHÔNG** AsyncAppender wrapper.
- Metric: throughput 2000 -> 200 req/s, p99 50ms -> 3500ms, CPU 25% -> 60%.

### Cách sửa

**Ngắn hạn (giảm thiệt hại ngay):**
1. Tắt filter log body: comment @Bean BodyLoggingFilter.
2. Hoặc giảm log level filter logger: {{<Logger name="vn.pay.gateway.filter" level="OFF"/>}}.
3. Restart pod để xả GC pressure.

**Dài hạn (root cause fix):**

1. **AsyncAppender** (bắt buộc cho production):

~~~xml
<AsyncAppender name="ASYNC_FILE" includeLocation="false">
    <AppenderRef ref="FILE"/>
    <Property name="queueSize">10000</Property>
    <Property name="blocking">false</Property>  <!-- discard khi queue đầy thay vì block thread -->
</AsyncAppender>
<Logger name="vn.pay.gateway.filter" level="INFO" additivity="false">
    <AppenderRef ref="ASYNC_FILE"/>
</Logger>
~~~

2. **Compact JSON, KHÔNG pretty-print**: {{ObjectMapper.writeValueAsString()}} (mặc định compact) thay vì {{writerWithDefaultPrettyPrinter()}}. Giảm size 50-70%.
3. **Chỉ log header + metadata, KHÔNG log full body**: log requestId, method, path, status, latency, errorCode. Body chỉ log khi error (sampling 1/100 error).
4. **immediateFlush=false**, bufferSize=256KB: gom batch ghi disk.
5. **Structured logging**: dùng {{StructuredDataMessage}} hoặc JSON template layout, tránh string concatenation.

| Cách | Giảm lock contention? | Giảm allocation/GC? | Mất thông tin debug? |
|---|---|---|---|
| AsyncAppender | Có (worker thread riêng) | Không (vẫn allocate string trước khi enqueue) | Không |
| Compact JSON | Không | Có (giảm 50-70% size) | Không (vẫn full content) |
| Không log body / chỉ metadata | Có (string nhỏ) | Có (rất lớn) | Có (mất body) |
| Sampling 1% | Có | Có | Có (chỉ sample) |
| Offload Filebeat/Fluentd | Có (ghi local file nhanh) | Có | Không |

### Phòng ngừa

- **Code review**: CẤM log request/response body full trong filter/interceptor. Bắt buộc AsyncAppender cho mọi file appender. CẤM pretty-print JSON trong hot path.
- **Static analysis**: SpotBugs rule cho {{ObjectMapper.writerWithDefaultPrettyPrinter}} trong package web/filter. Error Prone check {{immediateFlush="true"}} không có AsyncAppender.
- **Load test**: Chạy JMeter/k6 2000 req/s với filter bật, đo p99, GC frequency, throughput. Phải pass SLA p99 < 200ms.
- **Observability**: Metric {{log4j2_appender_queue_remaining}} (AsyncAppender), {{jvm_gc_pause_seconds_max}}, {{tomcat_threads_busy}}. Alert khi queue < 10% hoặc GC pause > 500ms.
- **Log rotation**: Dùng {{RollingRandomAccessFile}} + gzip, nhưng KHÔNG immediateFlush. Disk I/O batch qua AsyncAppender worker.

> Senior tip: "Log body để debug" là lý do số 1 gây sụt throughput production. Nguyên tắc: **production log = metadata + correlation ID**, body chỉ log khi **error** và **sampling**. Nếu business bắt buộc audit full body -> ghi ra **Kafka topic riêng** (async, không chặn request thread), consumer ghi file/S3/Elasticsearch. Đừng bao giờ ghi sync file trong request thread. Và nhớ: Log4j2 AsyncAppender **blocking=false** (discard) an toàn hơn **blocking=true** (block thread khi queue đầy) — production ưu tiên throughput hơn completeness log.`,
  rubric: [
    'Chỉ ra HAI nguyên nhân: (1) RollingRandomAccessFile ReentrantLock serialize 300 thread (dump exec-3 HOLD lock, 249 BLOCKED), (2) JSON pretty-print 500KB/request -> allocation 1.2 GB/s -> Young GC 10x -> Full GC 1.2s stop-the-world.',
    'Trích dẫn dump: exec-3 RUNNABLE RandomAccessFile.writeBytes HOLD <0x000000076c1a2b30>; 249 thread BLOCKED ReentrantLock.lock. GC log: Young GC 500ms, Full GC 1.2s. Heap dump: 80% char[]/byte[].',
    'Đề xuất: AsyncAppender + blocking=false, compact JSON, không log body full (chỉ metadata + sampling error), immediateFlush=false + bufferSize lớn. Nêu trade-off bảng.',
    'Phòng ngừa: review cấm log body/pretty-print, static analysis, load test 2000 req/s, metric async queue remaining + GC pause.'
  ],
  tags: ['logging', 'log4j2', 'async-appender', 'rollingrandomaccessfile', 'servlet-filter', 'gc-pressure', 'allocation-rate', 'pretty-print', 'sampling']
},
{
  id: 'lab-thread-041',
  category: 'thread',
  title: '@Scheduled fixedRate gọi CompletableFuture.fire-and-forget không chờ → các lần chạy overlap, xử lý trùng DB, race condition',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN Settlement** (Spring Boot 3.4, Java 21, 2 pod, HikariCP maximum-pool-size=20, PostgreSQL 15) có job đối soát hàng ngày: {{@Scheduled(fixedRate = 60000)}} {{SettlementJob.run()}} xử lý lô ~10 000 giao dịch. Team muốn job "nhẹ" không chặn scheduler nên trong {{run()}} dùng {{CompletableFuture.supplyAsync(() -> processBatch(), batchExecutor)}} nhưng **không gọi .join()/.get()** — method {{run()}} trả về ngay lập tức sau khi nộp tác vụ vào batchExecutor. Spring hiểu job đã xong, trigger lần tới đúng 60s. batchExecutor có 4 thread, mỗi lần xử lý lô mất ~90s.\n\n**Triệu chứng:** Từ **02:00 ngày 28/11/2026**, dashboard thấy số giao dịch đối soát **bị gấp đôi** (cùng một giao dịch được đối soát 2 lần), số dư ví sai lệch. Log cho thấy nhiều "settlement start" chồng chéo, không có "done" kịp trước lần trigger mới. Thread dump lúc 02:05:30 cho thấy **4 thread batch-executor-* cùng RUNNABLE tại SettlementJob.processBatch** (cập nhật DB), trong khi {{scheduling-1}} đã idle (chờ trigger tiếp theo). CPU pod ~20%, DB ~25%, không exception.\n\n**Dữ liệu thu thập:** {{jcmd 1 Thread.print}} lúc 02:05:30, log JSON settlement, truy vấn SQL tìm bản ghi đối soát trùng lặp.`,
  artifacts: [
    {
      name: 'jstack-settlement-async-02-05.txt',
      lang: 'text',
      content: `2026-11-28 02:05:30
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"scheduling-1" #41 [31201] prio=5 os_prio=0 cpu=120.44ms elapsed=330.10s tid=0x00007f4a901a1000 nid=31201 waiting on condition  [0x00007f4a8f7f6000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x000000071a2c3f10> (a java.util.concurrent.SynchronousQueue$Transferer)
        at java.util.concurrent.LinkedTransferQueue$DualNode.await(java.base@21.0.4/LinkedTransferQueue.java:458)
        at java.util.concurrent.ScheduledThreadPoolExecutor$DelayedWorkQueue.take(ScheduledThreadPoolExecutor.java:1117)
        at java.util.concurrent.ScheduledThreadPoolExecutor$DelayedWorkQueue.take(ScheduledThreadPoolExecutor.java:867)
        at java.util.concurrent.ThreadPoolExecutor.getTask(ThreadPoolExecutor.java:1062)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(ThreadPoolExecutor.java:1122)
        at java.util.concurrent.ThreadPoolExecutor$Worker.run(ThreadPoolExecutor.java:628)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

"batch-executor-1" #101 daemon prio=5 os_prio=0 cpu=8120.44ms elapsed=330.10s tid=0x00007f4a901f4800 nid=0x2001 runnable  [0x00007f4a74cfd000]
   java.lang.Thread.State: RUNNABLE
        at org.postgresql.core.PGStream.receiveChar(PGStream.java:389)
        at org.postgresql.core.v3.QueryExecutorImpl.processResults(QueryExecutorImpl.java:2105)
        at org.postgresql.jdbc.PgPreparedStatement.executeUpdate(PgPreparedStatement.java:135)
        at vn.pay.settlement.SettlementJob.updateSettlement(SettlementJob.java:78)
        at vn.pay.settlement.SettlementJob.processBatch(SettlementJob.java:55)

"batch-executor-2" #102 daemon prio=5 os_prio=0 cpu=7990.10ms elapsed=330.10s tid=0x00007f4a901f6800 nid=0x2002 runnable  [0x00007f4a74bfc000]
   java.lang.Thread.State: RUNNABLE
        at org.postgresql.core.PGStream.receiveChar(PGStream.java:389)
        ...
        at vn.pay.settlement.SettlementJob.processBatch(SettlementJob.java:55)

"batch-executor-3" #103 daemon prio=5 os_prio=0 cpu=7850.22ms elapsed=330.10s tid=0x00007f4a901f8800 nid=0x2003 runnable  [0x00007f4a74afb000]
   java.lang.Thread.State: RUNNABLE
        at org.postgresql.core.PGStream.receiveChar(PGStream.java:389)
        ...
        at vn.pay.settlement.SettlementJob.processBatch(SettlementJob.java:55)

"batch-executor-4" #104 daemon prio=5 os_prio=0 cpu=7710.33ms elapsed=330.10s tid=0x00007f4a901fa800 nid=0x2004 runnable  [0x00007f4a749fa000]
   java.lang.Thread.State: RUNNABLE
        at org.postgresql.core.PGStream.receiveChar(PGStream.java:389)
        ...
        at vn.pay.settlement.SettlementJob.processBatch(SettlementJob.java:55)

# batch-executor-1..4 TẤT CẢ RUNNABLE tại PostgreSQL driver, chạy SettlementJob.processBatch (dòng 55)
# scheduling-1 WAITING (parking) trên DelayedWorkQueue.take -> idle, chờ trigger 60s tới
# Ghi chú on-call: batchExecutor core=4 max=4 queue=1000, 4 task đang chạy, queue đang phình`
    },
    {
      name: 'settlement-pod.log',
      lang: 'text',
      content: `{"@timestamp":"2026-11-28T02:00:00.001+07:00","level":"INFO","logger":"vn.pay.settlement.SettlementJob","thread":"scheduling-1","message":"settlement start batch=2026-11-28T02:00"}
{"@timestamp":"2026-11-28T02:00:00.010+07:00","level":"INFO","logger":"vn.pay.settlement.SettlementJob","thread":"batch-executor-1","message":"processBatch start batch=2026-11-28T02:00 items=10000"}
{"@timestamp":"2026-11-28T02:01:00.001+07:00","level":"INFO","logger":"vn.pay.settlement.SettlementJob","thread":"scheduling-1","message":"settlement start batch=2026-11-28T02:01"}
{"@timestamp":"2026-11-28T02:01:00.015+07:00","level":"INFO","logger":"vn.pay.settlement.SettlementJob","thread":"batch-executor-2","message":"processBatch start batch=2026-11-28T02:01 items=10000"}
{"@timestamp":"2026-11-28T02:02:00.001+07:00","level":"INFO","logger":"vn.pay.settlement.SettlementJob","thread":"scheduling-1","message":"settlement start batch=2026-11-28T02:02"}
{"@timestamp":"2026-11-28T02:02:00.020+07:00","level":"INFO","logger":"vn.pay.settlement.SettlementJob","thread":"batch-executor-3","message":"processBatch start batch=2026-11-28T02:02 items=10000"}
{"@timestamp":"2026-11-28T02:03:00.001+07:00","level":"INFO","logger":"vn.pay.settlement.SettlementJob","thread":"scheduling-1","message":"settlement start batch=2026-11-28T02:03"}
{"@timestamp":"2026-11-28T02:03:00.025+07:00","level":"INFO","logger":"vn.pay.settlement.SettlementJob","thread":"batch-executor-4","message":"processBatch start batch=2026-11-28T02:03 items=10000"}
{"@timestamp":"2026-11-28T02:01:30.500+07:00","level":"INFO","logger":"vn.pay.settlement.SettlementJob","thread":"batch-executor-1","message":"processBatch done batch=2026-11-28T02:00 elapsed=90490ms"}
{"@timestamp":"2026-11-28T02:02:30.500+07:00","level":"INFO","logger":"vn.pay.settlement.SettlementJob","thread":"batch-executor-2","message":"processBatch done batch=2026-11-28T02:01 elapsed=90485ms"}`,
    },
    {
      name: 'duplicate-settlement.sql',
      lang: 'sql',
      content: `-- Tìm giao dịch được đối soát nhiều lần
SELECT transaction_id, COUNT(*) as settled_count, STRING_AGG(batch_id, ', ') as batches
FROM settlement_log
WHERE settled_at BETWEEN '2026-11-28 02:00:00' AND '2026-11-28 02:06:00'
GROUP BY transaction_id
HAVING COUNT(*) > 1
ORDER BY settled_count DESC
LIMIT 10;

-- Kết quả mẫu:
-- transaction_id | settled_count | batches
-- ---------------|---------------|----------------------------------------
-- TXN-88421      | 3             | 2026-11-28T02:00, 2026-11-28T02:01, 2026-11-28T02:02
-- TXN-88422      | 2             | 2026-11-28T02:00, 2026-11-28T02:01`
    }
  ],
  questions: [
    'Vì sao scheduling-1 idle (WAITING) mà batch-executor-1..4 lại cùng RUNNABLE xử lý processBatch? Điều đó chứng minh gì về cách run() xử lý CompletableFuture?',
    'Tại sao cùng một giao dịch được đối soát 3 lần (batch 02:00, 02:01, 02:02)? Dẫn chứng từ log và từ SQL duplicate.',
    'Sửa thế nào để job không bị overlap? So sánh: (a) gọi .join()/.get() để chờ, (b) bỏ CompletableFuture chạy đồng bộ, (c) ShedLock / cờ in-flight, (d) fixedDelay. Nêu trade-off.'
  ],
  hints: [
    'run() nộp task vào batchExecutor rồi trả về ngay -> Spring cho là xong -> trigger 60s sau nộp task mới, bất chấp task cũ còn chạy. batch-executor-1..4 là 4 task chồng chéo.',
    'Log: batch 02:00 start 02:00:00, batch 02:01 start 02:01:00 (chưa có done 02:00) -> overlap ngay từ trigger thứ hai. batch 02:00 done lúc 02:01:30 (90s sau), nhưng batch 02:01 và 02:02 đã bắt đầu.',
    'SQL: cùng transaction_id xuất hiện trong 3 batch khác nhau -> xử lý trùng -> số dư ví cộng nhiều lần -> sai lệch.',
    'Khác với lab-thread-032 (1 thread scheduler bị đói): ở đây scheduler không bị đói, ngược lại task async chạy overlap trên batchExecutor. Sai lầm là "fire-and-forget" mà không chờ kết quả.'
  ],
  answer: `**Tóm tắt:** {{SettlementJob.run()}} đánh dấu {{@Scheduled(fixedRate = 60000)}} nhưng bên trong dùng {{CompletableFuture.supplyAsync(() -> processBatch(), batchExecutor)}} **không chờ kết quả** (fire-and-forget). Method {{run()}} trả về ngay sau khi nộp tác vụ, Spring hiểu job hoàn thành và trigger lần sau đúng 60s. Vì mỗi batch mất ~90s > chu kỳ 60s, nhiều bản chạy của processBatch cùng lúc trên batchExecutor (4 thread) -> **overlap**, cùng một giao dịch được đối soát nhiều lần -> số dư ví sai lệch. scheduling-1 idle vì run() đã xong, không phải scheduler bị đói.\n\n### Nguyên nhân gốc\n\n~~~java\n@Scheduled(fixedRate = 60000)\npublic void run() throws Exception {\n    // BUG: nộp task rồi trả về ngay, không chờ xong\n    CompletableFuture.supplyAsync(() -> processBatch(), batchExecutor);\n}\n~~~\n\nChuỗi sự kiện:\n1. 02:00:00: scheduling-1 trigger run(), nộp task batch=02:00 vào batch-executor-1, run() trả về ngay.\n2. 02:01:00: scheduling-1 trigger run() lần 2, nộp task batch=02:01 vào batch-executor-2. Task batch=02:00 **vẫn đang chạy** (90s chưa xong) -> 2 batch chạy song song.\n3. 02:02:00, 02:03:00: tương tự, batch-executor-3, batch-executor-4 đều bận.\n4. 02:01:30: task batch=02:00 xong (90s), nhưng batch=02:01, 02:02, 02:03 đang chạy -> giao dịch trong khoảng này bị xử lý nhiều lần.\n\nCứ 60s trigger 1 lần, mỗi task 90s -> mức độ overlap ổn định là 90/60 = **1.5 task chạy đồng thời**, tích lũy lên 4 task (giới hạn batchExecutor).\n\n### Dẫn chứng\n\n- **Thread dump:** 4 thread {{batch-executor-1..4}} đều {{RUNNABLE}} tại {{PostgreSQL driver}} ← {{SettlementJob.processBatch}} (dòng 55) -> 4 batch đang cập nhật DB cùng lúc. {{scheduling-1}} {{WAITING (parking)}} tại {{DelayedWorkQueue.take}} -> idle, không bị đói.\n- **Log:** batch 02:00 start 02:00:00, batch 02:01 start 02:01:00 (**chưa có done 02:00**) -> overlap ngay trigger thứ 2. batch 02:00 done 02:01:30 (90s) nhưng 02:01, 02:02 đã bắt đầu.\n- **SQL duplicate:** cùng {{transaction_id}} xuất hiện trong 3 batch (02:00, 02:01, 02:02) -> đối xử lý trùng -> số dư ví sai.\n- **CPU/DB thấp (~20-25%):** xác nhận nút thắt là overlap logic + DB update tuần tự trong mỗi task, không phải thiếu CPU.\n\n### Cách sửa\n\n**Sửa 1 — Chờ kết quả trước khi kết thúc run() (khuyên dùng):\n\n~~~java\n@Scheduled(fixedRate = 60000)\npublic void run() throws Exception {\n    CompletableFuture<Void> cf = CompletableFuture.supplyAsync(() -> processBatch(), batchExecutor)\n        .thenAccept(voidResult -> {});\n    cf.join(); // chờ xong mới cho run() kết thúc, Spring không trigger trùng\n}\n~~~\n\nVới {{.join()}}, run() không trả về cho tới khi processBatch xong -> Spring không trigger lần sau cho đến khi batch hiện tại hoàn tất (tương đương fixedDelay nhưng giữ cấu trúc async nội bộ).\n\n**Sửa 2 — Chạy đồng bộ (bỏ CompletableFuture):\n\n~~~java\n@Scheduled(fixedRate = 60000)\npublic void run() {\n    processBatch(); // đồng bộ, run() giữ scheduler tới khi xong\n}\n~~~\n\nĐơn giản nhất, không overlap. Nhược: scheduling-1 bị chiếm 90s/lần (y lab-thread-032), cần fixedDelay + ShedLock cho đa pod.\n\n**Sửa 3 — ShedLock / cờ in-flight (tránh chạy trùng khi overlap):\n\n~~~java\n@Scheduled(fixedRate = 60000)\n@SchedulerLock(name = \"settlement\", lockAtMostFor = \"PT2M\")\npublic void run() {\n    CompletableFuture.supplyAsync(() -> processBatch(), batchExecutor).join();\n}\n~~~\n\nShedLock đảm bảo chỉ 1 pod chạy; cờ in-flight (AtomicBoolean) trong cùng pod tránh submit task mới khi task cũ chưa xong.\n\n| Cách | Không overlap? | Giữ scheduler bận? | Đa pod an toàn? |\n|---|---|---|---|\n| .join() (Sửa 1) | Có | Không (run() chờ) | Không (cần ShedLock) |\n| Đồng bộ (Sửa 2) | Có | Có (y lab 032) | Không (cần ShedLock) |\n| ShedLock + in-flight | Có | Không | Có |\n| fixedDelay | Có (sequential) | Có | Không (cần ShedLock) |\n\n### Phòng ngừa\n\n- **Quy tắc review:** **CẤM** {{CompletableFuture.supplyAsync}}/{{runAsync}} trong {{@Scheduled}} mà không gọi {{.join()}}/{{.get()}}. Mọi tác vụ nộp vào executor trong job scheduled phải được chờ hoặc có cơ chế ngăn overlap.\n- **Static analysis:** Error Prone check CompletableFuture trong method có {{@Scheduled}} thiếu {{.join()}}/{{.get()}}.\n- **Test:** Viết test integration mock processBatch 90s, trigger fixedRate 60s, assert không có transaction_id bị đối sols hơn 1 lần.\n- **Observability:** Metric số task batch-executor đang chạy, alert khi > 1 (dấu hiệu overlap). Log batch_id duy nhất cho mỗi lần chạy để dễ đối soát.\n- **Chaos:** Làm chậm processBatch (giam DB 200s), quan sát xem có overlap không.\n\n> Senior tip: \"Fire-and-forget\" trong {{@Scheduled}} là lỗi cấp độ production: Spring không biết task nền còn chạy, trigger tiếp theo vẫn đến, các lần chạy đè lên nhau. Nguyên tắc: **job scheduled phải đồng bộ hóa ran ran boundary** — hoặc chạy đồng bộ và chờ xong, hoặc dùng async nhưng phải {{.join()}}/.get() trước khi trả về, kèm ShedLock cho đa pod. Nếu không, bạn sẽ xử lý trùng dữ liệu mà không bao giờ có exception nào báo warning.`,
  rubric: [
    'Chỉ ra đúng: run() nộp CompletableFuture vào batchExecutor rồi trả về ngay (fire-and-forget) -> Spring trigger 60s sau bất chấp task cũ -> scheduling-1 idle, batch-executor-1..4 cùng RUNNABLE processBatch.',
    'Giải thích vì sao overlap: mỗi batch 90s > chu kỳ 60s -> mức overlap 1.5, tích lũy lên 4 task (giới hạn executor). Cùng transaction_id trong nhiều batch -> xử lý trùng -> số dư sai.',
    'Trích dẫn artifact: log batch 02:00 start 02:00:00, batch 02:01 start 02:01:00 chưa có done 02:00; jstack 4 batch-executor RUNNABLE PostgreSQL, scheduling-1 WAITING DelayedWorkQueue; SQL duplicate transaction_id trong 3 batch.',
    'Đề xuất sửa: .join()/.get() để chờ, hoặc chạy đồng bộ, hoặc ShedLock + cờ in-flight, nêu trade-off bảng. Phân biệt với lab-thread-032 (scheduler bị đói 1 thread) — ở đây scheduler không đói, task async overlap.',
    'Phòng ngừa: review cấm fire-and-forget trong @Scheduled, static analysis, test integration mock job chậm, metric số task executor đang chạy.'
  ],
  tags: ['scheduled', 'completablefuture', 'fire-and-forget', 'overlap', 'race-condition', 'batch-executor', 'duplicate', 'settlement', 'fixedRate']
},
{
  id: 'lab-thread-042',
  category: 'thread',
  title: 'Logback custom Appender ghi đồng bộ vào DB qua JDBC mỗi event → http-nio BLOCKED tại PreparedStatement / chờ connection → throughput sụt',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN Ledger** (Spring Boot 3.4, Java 21, Logback 1.5, Tomcat 200 thread, HikariCP pool=20, PostgreSQL 15) yêu cầu audit log mọi giao dịch vào bảng {{audit_log}} để tuân thủ ngân hàng nhà nước. Team viết custom Logback appender {{JdbcAuditAppender}}: mỗi event log gọi {{PreparedStatement.executeUpdate()}} INSERT vào {{audit_log}}, **trực tiếp trên thread logging** (không AsyncAppender), lấy connection từ cùng HikariCP dùng cho nghiệp vụ. Mỗi request ghi 3 event audit (request, response, result).\n\n**Triệu chứng:** Sau deploy audit log vào production lúc **10:00 ngày 29/11/2026**, throughput giảm từ 2 000 req/s xuống **~180 req/s**, p99 từ 60ms lên **4 giây**, CPU pod ~55%, PostgreSQL ~60% CPU. Thread dump lúc 10:02:15 cho thấy **190+ thread {{http-nio-8080-exec-*}} BLOCKED/WAITING** tại {{PreparedStatement.executeUpdate}} (đang chờ PostgreSQL thực thi INSERT) hoặc tại {{HikariPool.getConnection}} (đang chờ mượn connection). Hikari metric: {{active=20, idle=0, pending=90}}. Restart pod hồi phục ngắn ngủi nhưng trả lại sau vài phút.\n\n**Dữ liệu thu thập:** {{jcmd 1 Thread.print}} lúc 10:02:15, logback-spring.xml, metric Prometheus (Hikari, Tomcat, PostgreSQL), đoạn code {{JdbcAuditAppender}}.`,
  artifacts: [
    {
      name: 'jstack-ledger-audit-10-02.txt',
      lang: 'text',
      content: `2026-11-29 10:02:15
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"http-nio-8080-exec-41" #179 daemon prio=5 os_prio=0 cpu=2211.30ms elapsed=95101.92s tid=0x00007fb0a91e4000 nid=5021 waiting on condition  [0x00007fb03affd000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x00000007c08a3b10> (a java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject)
        at java.util.concurrent.locks.LockSupport.park(java.base@21.0.4/LockSupport.java:371)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject.await(java.base@21.0.4/AbstractQueuedSynchronizer.java:1712)
        at java.util.concurrent.ArrayBlockingQueue.put(java.base@21.0.4/ArrayBlockingQueue.java:370)
        at com.zaxxer.hikari.util.ConcurrentBag.borrow(ConcurrentBag.java:159)
        at com.zaxxer.hikari.pool.HikariPool.getConnection(HikariPool.java:162)
        at vn.pay.ledger.audit.JdbcAuditAppender.getConnection(JdbcAuditAppender.java:88)
        at vn.pay.ledger.audit.JdbcAuditAppender.append(JdbcAuditAppender.java:52)
        at ch.qos.logback.core.UnsynchronizedAppenderBase.doAppend(UnsynchronizedAppenderBase.java:84)
        at vn.pay.ledger.filter.AuditFilter.doFilter(AuditFilter.java:40)

"http-nio-8080-exec-97" #235 daemon prio=5 os_prio=0 cpu=1987.04ms elapsed=95101.80s tid=0x00007fb0a9372000 nid=5133 waiting on condition  [0x00007fb0372fc000]
   java.lang.Thread.State: WAITING (parking)
        ... (giống exec-41, chờ connection tại ConcurrentBag.borrow) ...
        at vn.pay.ledger.filter.AuditFilter.doFilter(AuditFilter.java:40)

"http-nio-8080-exec-12" #48 daemon prio=5 os_prio=0 cpu=120.44ms elapsed=412.10s tid=0x00007fb0a9200000 nid=0x2001 runnable  [0x00007fb05c7fd000]
   java.lang.Thread.State: RUNNABLE
        at org.postgresql.core.PGStream.receiveChar(PGStream.java:389)
        at org.postgresql.core.v3.QueryExecutorImpl.processResults(QueryExecutorImpl.java:2105)
        at org.postgresql.jdbc.PgPreparedStatement.executeUpdate(PgPreparedStatement.java:135)
        at vn.pay.ledger.audit.JdbcAuditAppender.append(JdbcAuditAppender.java:60)
        at ch.qos.logback.core.UnsynchronizedAppenderBase.doAppend(UnsynchronizedAppenderBase.java:84)
        at vn.pay.ledger.filter.AuditFilter.doFilter(AuditFilter.java:40)

# 190 thread http-nio-8080-exec-* : 1 RUNNABLE tại PreparedStatement.executeUpdate (ghi audit), 189 WAITING chờ connection tại HikariPool.getConnection
# Hikari pool=20, toàn bộ 20 connection bị giữ bởi 20 thread đang ghi audit sync
# Ghi chú on-call: mỗi request ghi 3 event audit -> 2000 req/s * 3 = 6000 INSERT/s vào audit_log`
    },
    {
      name: 'logback-audit-config.xml',
      lang: 'xml',
      content: `<!-- logback-spring.xml (trích) -->
<appender name="AUDIT_DB" class="vn.pay.ledger.audit.JdbcAuditAppender">
  <dataSource ref="dataSource"/> <!-- cùng HikariCP với nghiệp vụ -->
  <!-- KHÔNG có AsyncAppender bao quanh -->
</appender>

<logger name="vn.pay.ledger.audit" level="INFO" additivity="false">
  <appender-ref ref="AUDIT_DB"/>
</logger>

<root level="INFO">
  <appender-ref ref="AUDIT_DB"/>
</root>`,
    },
    {
      name: 'JdbcAuditAppender.java',
      lang: 'java',
      content: `package vn.pay.ledger.audit;

import ch.qos.logback.core.AppenderBase;
import ch.qos.logback.classic.spi.ILoggingEvent;
import javax.sql.DataSource;
import java.sql.*;

public class JdbcAuditAppender extends AppenderBase<ILoggingEvent> {
    private DataSource dataSource; // cùng HikariCP nghiệp vụ

    @Override
    protected void append(ILoggingEvent event) {  // chạy trên thread logging (http-nio)
        String sql = "INSERT INTO audit_log (event_time, level, logger, message) VALUES (?, ?, ?, ?)";
        try (Connection conn = dataSource.getConnection();  // BLOCK nếu pool hết
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setTimestamp(1, new Timestamp(event.getTimeStamp()));
            ps.setString(2, event.getLevel().toString());
            ps.setString(3, event.getLoggerName());
            ps.setString(4, event.getFormattedMessage());
            ps.executeUpdate();  // BLOCK chờ PostgreSQL thực thi INSERT
        } catch (SQLException e) {
            addError("Ghi audit thất bại", e);
        }
    }
}`,
    }
  ],
  questions: [
    'Vì sao 190 thread http-nio BLOCKED/WAITING dù chỉ có 20 connection Hikari? Trace từ log event đến connection pool.',
    'Thread exec-12 RUNNABLE tại PreparedStatement.executeUpdate đang giữ 1 connection; 189 thread khác WAITING tại ConcurrentBag.borrow. Tính Little\'s law: 6000 INSERT/s, mỗi INSERT ~50ms -> cần bao nhiêu connection đồng thời? Pool 20 đủ không?',
    'Sửa thế nào: (a) AsyncAppender bao quanh AUDIT_DB, (b) tách HikariCP riêng cho audit, (c) batch audit vào Kafka/queue rồi consumer ghi DB, (d) không ghi audit sync trong request thread. Nêu trade-off mất log vs chặn request.'
  ],
  hints: [
    'Mỗi request ghi 3 event audit (request/response/result) -> 2000 req/s * 3 = 6000 INSERT/s. Mỗi INSERT ~50ms -> theo Little\'s law cần 6000 * 0.05 = **300 connection đồng thời**, nhưng pool chỉ 20 -> 280 thread chờ connection.',
    'exec-12 RUNNABLE giữ connection đang executeUpdate (INSERT audit). 189 thread WAITING tại ConcurrentBag.borrow (HikariPool.getConnection) -> hết connection -> request nghiệp vụ cũng bị kéo vào chờ vì audit ghi trước khi response trả về.',
    'Audit appender dùng cùng DataSource/HikariCP với nghiệp vụ -> ghi audit cạn connection -> nghiệp vụ không có connection -> toàn bộ API treo.',
    'Khác với lab-thread-033 (lock file do volume DEBUG): ở đây block là do **JDBC INSERT sync vào DB** cạn connection pool, không phải lock file.'
  ],
  answer: `**Tóm tắt:** Custom Logback appender {{JdbcAuditAppender}} ghi mỗi event log vào bảng {{audit_log}} qua {{PreparedStatement.executeUpdate()}} **đồng bộ trên thread logging** (http-nio), lấy connection từ cùng HikariCP dùng cho nghiệp vụ. Mỗi request sinh 3 event audit -> 6000 INSERT/s. Pool 20 connection nhanh chóng cạn: 20 thread giữ connection đang INSERT, 189 thread WAITING tại {{ConcurrentBag.borrow}} chờ connection -> toàn bộ API (kể cả health) treo. CPU/DB cao (~55-60%) vì 6000 INSERT/s gây tải DB.\n\n### Nguyên nhân gốc\n\n~~~java\nprotected void append(ILoggingEvent event) {  // chạy trên http-nio thread\n    try (Connection conn = dataSource.getConnection();  // lấy từ HikariCP nghiệp vụ\n         PreparedStatement ps = conn.prepareStatement(sql)) {\n        ps.executeUpdate();  // INSERT audit, block chờ DB\n    }\n}\n~~~\n\nChuỗi sự kiện:\n1. Request đến -> AuditFilter gọi logger.info -> JdbcAuditAppender.append().\n2. append() gọi dataSource.getConnection() -> mượn 1 trong 20 connection Hikari.\n3. append() gọi ps.executeUpdate() -> INSERT audit_log, block ~50ms chờ PostgreSQL. Connection bị giữ **toàn bộ 50ms**.\n4. 2000 req/s * 3 event = 6000 INSERT/s -> cần ~300 connection đồng thời (Little's law) > pool 20 -> 20 connection hết, thread còn lại chờ connection-timeout (30s) -> 504.\n\nVì audit ghi **trước khi** response trả về (trong filter), thread nghiệp vụ bị giữ chờ audit xong -> nguyên nhân cascade.\n\n### Dẫn chứng\n\n- **Thread dump:** {{http-nio-8080-exec-12}} {{RUNNABLE}} tại {{PreparedStatement.executeUpdate}} (dòng 60) giữ 1 connection đang INSERT audit. {{http-nio-8080-exec-41/97}} {{WAITING (parking)}} tại {{ConcurrentBag.borrow}} ← {{HikariPool.getConnection}} ← {{JdbcAuditAppender.getConnection:88}} chờ mượn connection.\n- **Metric:** {{hikaricp.active=20, idle=0, pending=90}} -> pool đầy, 90 request chờ connection. {{tomcat_threads_busy=190}}.\n- **Log:** mỗi request 3 event audit, 6000 INSERT/s. PostgreSQL ~60% CPU -> tải do audit INSERT.\n- **Little's law:** 6000 INSERT/s × 50ms = 300 connection cần > 20 pool -> cạn chắc chắc.\n\n### Cách sửa\n\n**Sửa 1 — AsyncAppender (khuyên dùng, giảm chặn ngay):\n\n~~~xml\n<appender name=\"AUDIT_DB_ASYNC\" class=\"ch.qos.logback.classic.AsyncAppender\">\n  <queueSize>10000</queueSize>\n  <neverBlock>true</neverBlock>  <!-- đầy thì discard log, không block request -->\n  <appender-ref ref=\"AUDIT_DB\"/>\n</appender>\n\n<logger name=\"vn.pay.ledger.audit\" level=\"INFO\" additivity=\"false\">\n  <appender-ref ref=\"AUDIT_DB_ASYNC\"/>\n</logger>\n~~~\n\nRequest thread chỉ enqueue (O(1), không chờ DB). Worker thread riêng lấy queue rồi INSERT. Mất log khi queue đầy (chấp nhận được cho audit).\n\n**Sửa 2 — Tách HikariCP riêng cho audit:\n\n~~~java\n@Bean(\"auditDataSource\")\npublic DataSource auditDataSource() { ... pool=10, riêng cho audit ... }\n~~~\n\nAudit không cạn connection nghiệp vụ. Nhưng audit vẫn chậm (INSERT sync) -> có thể timeout riêng.\n\n**Sửa 3 — Batch audit qua Kafka/queue (khuyên dùng dài hạn):\n\nRequest thread gửi audit vào Kafka topic (không block, O(1)). Consumer riêng consumes batch và ghi DB. Không ảnh hưởng request thread.\n\n**Sửa 4 — Không ghi audit trong request thread / chỉ ghi khi lỗi:\n\nGiảm tần suất audit, chỉ ghi sự kiện quan trọng (lỗi, tx > ngưỡng), không ghi mọi request.\n\n| Cách | Request thread không block? | Không cạn connection nghiệp vụ? | Mất log? | Phức tạp |\n|---|---|---|---|---|\n| AsyncAppender | Có (enqueue O(1)) | Có (vẫn dùng cùng pool, nhưng worker) | Có (khi queue đầy) | Thấp |\n| HikariCP riêng cho audit | Không (vẫn chờ audit pool) | Có (nghiệp vụ không cạn) | Có | Trung bình |\n| Kafka + batch consumer | Có | Có | Có (eventual) | Cao |\n| Chỉ ghi khi lỗi | Có (ít event) | Có | Có (mất chi tiết) | Thấp |\n\n### Phòng ngừa\n\n- **Quy tắc review:** **CẤM** custom Logback/JUL appender làm blocking I/O (JDBC, HTTP, file sync) trên thread logging. Appender phải non-blocking hoặc ghi qua AsyncAppender.\n- **Static analysis:** Error Prone/SpotBugs flag appender class dùng {{PreparedStatement}}, {{Connection}}, {{HttpClient}} trong append().\n- **Test:** Load test 2000 req/s với audit bật, assert p99 < 200ms và Hikari pending = 0.\n- **Observability:** Metric {{hikaricp_connections_pending}} alert > 0 kéo dài; custom metric audit_insert_latency_seconds; alert khi > 100ms.\n- **Config:** Audit DataSource phải riêng với nghiệp vụ, pool size nhỏ, connection-timeout ngắn để fail fast.\n\n> Senior tip: Ghi audit vào DB **đồng bộ trong request thread** là anti-pattern kinh điển: audit không nên làm chậm business transaction. Nguyên tắc: **audit log = eventual consistency, không block request**. Nếu compliance bắt buộc ghi đều đặn, hãy dùng AsyncAppender (chấp nhận mất log khi nghẽn) hoặc Kafka batch consumer. Đừng bao giờ chia sẻ HikariCP giữa nghiệp vụ và audit — nếu audit cạn pool, toàn bộ API ngừng hoạt động.`,
rubric: [
    'Chỉ ra đúng: JdbcAuditAppender gọi PreparedStatement.executeUpdate INSERT audit đồng bộ trên http-nio, lấy connection từ cùng HikariCP nghiệp vụ -> 20 connection cạn, 189 thread WAITING ConcurrentBag.borrow.',
    'Tính Little\'s law: 6000 INSERT/s × 50ms = 300 connection cần > pool 20 -> cạn. Thread exec-12 RUNNABLE giữ connection INSERT, exec-41/97 WAITING chờ connection.',
    'Trích dẫn artifact: jstack exec-12 RUNNABLE PreparedStatement.executeUpdate (dòng 60); exec-41 WAITING ConcurrentBag.borrow (dòng 88 getConnection); metric active=20 idle=0 pending=90; log 3 event/request = 6000 INSERT/s.',
    'Đề xuất sửa: AsyncAppender (neverBlock=true), HikariCP riêng cho audit, Kafka batch consumer, chỉ ghi khi lỗi. Nêu trade-off bảng, kể cả mất log vs chặn request.',
    'Phân biệt với lab-thread-033 (lock file do volume DEBUG): ở đây block là JDBC INSERT sync vào DB cạn connection pool, không phải lock file.'
  ],
  tags: ['logging', 'logback', 'jdbc-appender', 'custom-appender', 'hikaricp', 'connection-pool', 'audit', 'blocking-io', 'little-law', 'async-appender']
},
{
  id: 'lab-thread-043',
  category: 'thread',
  title: 'CompletableFuture + parallelStream trên commonPool gọi HTTP blocking → toàn bộ ứng dụng nghẽn, Tomcat thread chờ awaitQuiescence',
  level: 'senior',
  scenario: `### Bối cảnh

Hệ thống **PayVN Invoice** (Spring Boot 3.4, Java 21, Tomcat maxThreads=200, pod 8 vCPU → commonPool parallelism=7) có endpoint {{POST /invoices/batch-generate}} tạo hóa đơn hàng loạt. Code sử dụng {{CompletableFuture.supplyAsync(() -> generatePdf(item))}} (không truyền executor) và bên trong thư viện PDF bên thứ ba dùng {{items.parallelStream().map(this::renderPage)}} để render song song. Mỗi {{generatePdf}} gọi HTTP sang **Font Service** nội bộ (tải font, ~800ms p99) và **Storage Service** (upload PDF, ~1.2s p99).

Ngày thường (~50 req/s, mỗi req 20 item) p99 ~3s. Lúc **09:15 ngày 15/10/2026** flash sale khiến tải vọt lên ~200 req/s. {{/invoices/batch-generate}} trả **504 sau 30s**, p99 vọt lên **25s**. CPU pod chỉ **18%**, Font Service p99 < 900ms, Storage p99 < 1.3s, DB rảnh. Thread dump lúc 09:18 cho thấy hàng chục {{ForkJoinPool.commonPool-worker-*}} đang {{RUNNABLE}} tại {{SocketInputStream.socketRead0}} (đọc HTTP response), hàng trăm {{http-nio-8080-exec-*}} {{WAITING (parking)}} tại {{ForkJoinPool.awaitJoin}}/{{awaitQuiescence}}.

### Triệu chứng

- Health check {{GET /actuator/health}} timeout (Tomcat thread pool exhausted).
- Metric: {{commonPool active=50+ idle=0}} (parallelism=7), {{tomcat threads busy=190}}, {{cpu=18%}}.
- Không exception trong log, chỉ thấy {{WARN ... ForkJoinPool.commonPool worker thread ... blocked on I/O}}.
- Restart pod không giúp: request queue tích tụ, pod mới lên lại bị nghẽn ngay.

### Số liệu quan trọng

- {{CompletableFuture.supplyAsync(() -> generatePdf(item))}} → chạy trên commonPool (không có executor tùy chỉnh).
- Thư viện PDF dùng {{parallelStream()}} → cũng chạy trên commonPool.
- Mỗi item: 2 HTTP call blocking (~2s tổng) trên commonPool worker.
- 200 req/s × 20 item = 4000 task/s cần commonPool. commonPool 7 worker × (1/2s) ≈ 3.5 task/s throughput lý thuyết → **nghẽn tràn lan**.
- ForkJoinPool tạo **compensatory threads** khi detect worker block I/O → thread count bùng nổ (50+ worker thay vì 7).
- Tomcat thread gọi {{collect()}} trên stream từ CompletableFuture → {{awaitQuiescence}} chờ commonPool xong → giữ thread Tomcat 30s.
- Font Service/Storage Service khỏe → bottleneck là **commonPool bị chiếm bởi I/O**, không phải downstream.`,
  artifacts: [
    {
      name: 'jstack-invoice-batch-09-18.txt',
      lang: 'text',
      content: `2026-10-15 09:18:42
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"ForkJoinPool.commonPool-worker-0" #22 daemon prio=5 os_prio=0 cpu=12450.33ms elapsed=18500.22s tid=0x00007f8b2c001000 nid=0x1f4a runnable  [0x00007f8a8c7f0000]
   java.lang.Thread.State: RUNNABLE
        at java.net.SocketInputStream.socketRead0(java.base@21.0.4/Native Method)
        at java.net.SocketInputStream.socketRead(java.base@21.0.4/SocketInputStream.java:115)
        at java.net.SocketInputStream.read(java.base@21.0.4/SocketInputStream.java:168)
        at org.apache.hc.core5.http.impl.io.SessionInputBufferImpl.fillBuffer(SessionInputBufferImpl.java:149)
        at org.apache.hc.client5.http.impl.classic.InternalHttpClient.doExecute(InternalHttpClient.java:174)
        at vn.pay.invoice.font.FontClient.downloadFont(FontClient.java:45)
        at vn.pay.invoice.pdf.PdfRenderer.lambda$renderPages$0(PdfRenderer.java:67)
        at java.util.stream.ReferencePipeline$3$1.accept(java.base@21.0.4/ReferencePipeline.java:197)
        at java.util.concurrent.ForkJoinPool$WorkQueue.runTask(java.base@21.0.4/ForkJoinPool.java:1608)
        at java.util.concurrent.ForkJoinPool.runWorker(java.base@21.0.4/ForkJoinPool.java:1622)
        at java.util.concurrent.ForkJoinWorkerThread.run(java.base@21.0.4/ForkJoinWorkerThread.java:188)

"ForkJoinPool.commonPool-worker-1" #23 daemon prio=5 os_prio=0 cpu=11980.11ms elapsed=18500.22s tid=0x00007f8b2c002000 nid=0x1f4b runnable  [0x00007f8a8c6f0000]
   java.lang.Thread.State: RUNNABLE
        at java.net.SocketInputStream.socketRead0(java.base@21.0.4/Native Method)
        at java.net.SocketInputStream.socketRead(java.base@21.0.4/SocketInputStream.java:115)
        at java.net.SocketInputStream.read(java.base@21.0.4/SocketInputStream.java:168)
        at org.apache.hc.core5.http.impl.io.SessionInputBufferImpl.fillBuffer(SessionInputBufferImpl.java:149)
        at org.apache.hc.client5.http.impl.classic.InternalHttpClient.doExecute(InternalHttpClient.java:174)
        at vn.pay.invoice.storage.StorageClient.uploadPdf(StorageClient.java:52)
        at vn.pay.invoice.pdf.PdfRenderer.lambda$renderPages$1(PdfRenderer.java:72)
        at java.util.concurrent.ForkJoinPool.runWorker(java.base@21.0.4/ForkJoinPool.java:1622)
        at java.util.concurrent.ForkJoinWorkerThread.run(java.base@21.0.4/ForkJoinWorkerThread.java:188)

... (worker-2 đến worker-49: TẤT CẢ RUNNABLE tại SocketInputStream.socketRead0, đang gọi FontClient.downloadFont HOẶC StorageClient.uploadPdf) ...
# Tổng: 50 thread ForkJoinPool.commonPool-worker-* (parallelism=7) → compensatory threads do I/O blocking

"http-nio-8080-exec-12" #48 daemon prio=5 os_prio=0 cpu=120.44ms elapsed=28.50s tid=0x00007f8b2c010000 nid=0x2001 waiting on condition  [0x00007f8a8b0f6000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Unsafe.java:1234)
        - parking to wait for  <0x00000000e0a1b2c0> (a java.util.concurrent.ForkJoinPool)
        at java.util.concurrent.ForkJoinPool.awaitJoin(java.base@21.0.4/ForkJoinPool.java:2903)
        at java.util.stream.ReferencePipeline.collect(ReferencePipeline.java:686)
        at vn.pay.invoice.service.InvoiceService.generateBatch(InvoiceService.java:88)
        at vn.pay.invoice.controller.InvoiceController.batchGenerate(InvoiceController.java:45)
        ... (spring dispatch) ...

"http-nio-8080-exec-45" #81 daemon prio=5 os_prio=0 cpu=98.20ms elapsed=27.80s tid=0x00007f8b2c020000 nid=0x2002 waiting on condition  [0x00007f8a8b1f7000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Unsafe.java:1234)
        - parking to wait for  <0x00000000e0a1b2c0> (a java.util.concurrent.ForkJoinPool)
        at java.util.concurrent.ForkJoinPool.awaitQuiescence(java.base@21.0.4/ForkJoinPool.java:2945)
        at java.util.stream.ReferencePipeline.collect(ReferencePipeline.java:686)
        at vn.pay.invoice.service.InvoiceService.generateBatch(InvoiceService.java:88)
        ... (giống exec-12) ...

... (exec-46 đến exec-190: TẤT CẢ WAITING (parking) tại awaitJoin/awaitQuiescence chờ <0x00000000e0a1b2c0>) ...

JNI global refs: 42, weak refs: 0`
    },
    {
      name: 'InvoiceService.java',
      lang: 'java',
      content: `@Service
@RequiredArgsConstructor
public class InvoiceService {
    private final PdfRenderer pdfRenderer;      // thư viện bên 3, dùng parallelStream
    private final InvoiceRepository invoiceRepo;

    public List<InvoiceResult> generateBatch(InvoiceBatchRequest req) {
        // BUG 1: CompletableFuture không truyền executor → dùng commonPool
        List<CompletableFuture<InvoiceResult>> futures = req.getItems().stream()
            .map(item -> CompletableFuture.supplyAsync(() -> generatePdf(item)))
            .toList();

        // BUG 2: collect() → awaitQuiescence chờ commonPool, thread Tomcat bị giữ
        return futures.stream()
            .map(CompletableFuture::join)
            .toList();
    }

    private InvoiceResult generatePdf(InvoiceItem item) {
        // Thư viện PDF dùng parallelStream → CŨNG chạy trên commonPool
        byte[] pdfBytes = pdfRenderer.renderPages(item.getPages());
        String url = storageClient.upload(pdfBytes);
        return InvoiceResult.of(item.getId(), url);
    }
}

// PdfRenderer.java (thư viện bên 3, không sửa được ngay)
public class PdfRenderer {
    public byte[] renderPages(List<Page> pages) {
        // parallelStream trên commonPool, mỗi page gọi HTTP tải font
        return pages.parallelStream()
            .map(this::renderPage)   // renderPage → FontClient.downloadFont (HTTP blocking)
            .collect(Collectors.toList());
    }
}`
    }
  ],
  questions: [
    'Vì sao CPU chỉ 18% mà toàn bộ ứng dụng nghẽn? Chỉ ra hai pool bị cạn cùng lúc và dẫn chứng từ dump.',
    'Giải thích mechanism: ForkJoinPool tạo compensatory threads khi worker block I/O → thread count commonPool bùng nổ từ 7 lên 50+. Điều này làm gì đến Tomcat thread?',
    'Sửa thế nào (ngắn hạn, dài hạn) để vừa giải phóng commonPool vừa không chặn Tomcat thread? Nêu trade-off của từng cách.'
  ],
  hints: [
    'Đọc dump: commonPool-worker-* RUNNABLE tại SocketInputStream.socketRead0 (blocking I/O HTTP). Tomcat exec-* WAITING (parking) tại awaitJoin/awaitQuiescence chờ monitor <0x00000000e0a1b2c0> (ForkJoinPool).',
    'commonPool parallelism=7 (8 vCPU - 1). Mỗi task I/O ~2s → throughput max ~3.5 task/s. Nhu cầu 4000 task/s → compensatory threads bùng nổ, nhưng mỗi thread vẫn block I/O → không giải quyết được.',
    'Tomcat thread giữ kết quả CompletableFuture.join() → awaitQuiescence → chờ commonPool xong. 200 req/s × 30s chờ = 6000 thread Tomcat cần → pool 200 exhausted → 504.'
  ],
  answer: `### Nguyên nhân gốc

Hai lỗi chồng nhau khiến **commonPool trở thành nút thắt chung** cho toàn ứng dụng:

1. **{{CompletableFuture.supplyAsync(() -> generatePdf(item))}} không truyền executor** → chạy trên {{ForkJoinPool.commonPool}}.
2. **Thư viện PDF dùng {{parallelStream()}}** → **cũng** chạy trên {{commonPool}}.
3. Cả hai cùng làm **blocking HTTP call** (Font Service ~800ms, Storage ~1.2s) trên worker thread commonPool.

Khi tải tăng (200 req/s × 20 item = 4000 task/s), 7 worker commonPool bị chiếm hết bởi I/O blocking. ForkJoinPool detect worker block → sinh **compensatory threads** (từ 7 lên 50+ trong dump), nhưng mỗi thread mới cũng block I/O → throughput thực vẫn ~3.5 task/s.

Tomcat thread gọi {{CompletableFuture.join()}} / {{stream.collect()}} → {{awaitJoin}}/{{awaitQuiescence}} **park chờ commonPool hoàn thành**. Mỗi request giữ thread Tomcat ~30s (timeout) → Tomcat thread pool (200) exhausted → health check fail, 504.

CPU 18% xác nhận workload là **I/O-bound**, không phải CPU-bound.

### Dẫn chứng

1. **commonPool worker làm I/O blocking**: {{"ForkJoinPool.commonPool-worker-0" ... RUNNABLE ... at java.net.SocketInputStream.socketRead0 ... at vn.pay.invoice.font.FontClient.downloadFont ... at vn.pay.invoice.pdf.PdfRenderer.lambda$renderPages$0}} — worker thread đang đọc socket HTTP, không chạy bytecode Java.

2. **Tomcat thread chờ commonPool**: {{"http-nio-8080-exec-12" ... WAITING (parking) ... at java.util.concurrent.ForkJoinPool.awaitJoin ... - parking to wait for <0x00000000e0a1b2c0> (a java.util.concurrent.ForkJoinPool)}} — thread web chờ parallelStream/CompletableFuture hoàn thành nhưng pool không có worker rảnh.

3. **Thread count bùng nổ**: 50+ {{ForkJoinPool.commonPool-worker-*}} thread (so với parallelism 7) → ForkJoinPool tạo compensatory threads vì detect worker bị block lâu.

4. **CPU thấp (18%)**: Xác nhận workload là I/O-bound, không phải CPU-bound.

### Cách sửa

**Ngắn hạn (hotfix, deploy trong giờ):**

- Tắt {{parallelStream}} trong thư viện PDF bằng config hoặc wrapper. Nếu thư viện không hỗ trợ config, fork thư viện và thay {{parallelStream()}} → {{stream()}} (sequential). Hoặc set system property: {{-Djava.util.concurrent.ForkJoinPool.common.parallelism=1}} (giảm thiệt hại nhưng không giải quyết gốc rễ).
- Thêm timeout HTTP ngắn cho Font Service / Storage Service: connect 500ms, read 2s.

**Dài hạn (root cause fix):**

1. **Không bao giờ dùng commonPool cho I/O-bound work**. Tạo dedicated executor cho PDF generation:

~~~java
// Config executor cho PDF generation
@Bean
public ExecutorService pdfExecutor() {
    return new ThreadPoolExecutor(
        4, 16, 60L, TimeUnit.SECONDS,
        new LinkedBlockingQueue<>(100),
        new ThreadFactoryBuilder().setNameFormat("pdf-worker-%d").build(),
        new ThreadPoolExecutor.CallerRunsPolicy() // backpressure
    );
}

// Service dùng executor riêng
@Service
@RequiredArgsConstructor
public class InvoiceService {
    private final ExecutorService pdfExecutor;
    private final PdfRenderer pdfRenderer;      // đã fix: dùng sequential stream
    private final InvoiceRepository invoiceRepo;

    public List<InvoiceResult> generateBatch(InvoiceBatchRequest req) {
        List<CompletableFuture<InvoiceResult>> futures = req.getItems().stream()
            .map(item -> CompletableFuture.supplyAsync(() -> generatePdf(item), pdfExecutor))
            .toList();
        return futures.stream()
            .map(CompletableFuture::join)
            .toList();
    }

    private InvoiceResult generatePdf(InvoiceItem item) {
        // pdfRenderer giờ dùng sequential stream (đã fix thư viện)
        byte[] pdfBytes = pdfRenderer.renderPages(item.getPages());
        String url = storageClient.upload(pdfBytes);
        return InvoiceResult.of(item.getId(), url);
    }
}
~~~

2. **Cập nhật thư viện PDF** lên bản mới (nếu có) đã fix vấn đề này, hoặc PR fix lên upstream: thay {{parallelStream}} bằng sequential hoặc cho phép inject custom {{ExecutorService}}.

3. **Bảo vệ commonPool**: Thêm {{ForkJoinPool.ManagedBlocker}} cho blocking I/O nếu buộc phải dùng commonPool (không khuyến khích). Hoặc dùng {{CompletableFuture.supplyAsync(() -> blockingCall(), customExecutor)}} ở mọi nơi.

4. **Monitoring**: Alert khi {{ForkJoinPool.commonPool.getPoolSize() > parallelism * 2}} hoặc thread count commonPool worker > 50.

### Phòng ngừa

- **Code review**: Bắt buộc flag mọi {{parallelStream()}}, {{CompletableFuture.supplyAsync()}} không có executor tùy chỉnh. Yêu cầu justify: "Tại sao workload này là CPU-bound và an toàn cho commonPool?".
- **Architecture decision**: Quy định commonPool **chỉ** dùng cho CPU-bound, short-lived task (parallel sort, map-reduce thuần tính toán). Mọi I/O (DB, HTTP, file) phải dùng dedicated executor.
- **Dependency audit**: Quét thư viện bên thứ ba dùng ForkJoinPool (grep {{parallelStream}}, {{ForkJoinPool}}, {{CompletableFuture}} trong jar). Test load thư viện trước khi tích hợp.
- **Chaos engineering**: Inject latency vào font-service, quan sát ảnh hưởng đến endpoint không liên quan.
- **Documentation**: Ghi rõ trong ADR: "commonPool là shared resource, không isolate được tenant/workload".

> Senior tip: commonPool là "tragedy of the commons" trong JVM. Một thư viện dùng sai (blocking I/O trong parallelStream) làm sập toàn bộ ứng dụng. Luôn giả định thư viện bên thứ ba có thể dùng commonPool sai → wrap bằng executor riêng hoặc chạy ở process riêng (sidecar). Trong Spring Boot 3.2+, dùng {{@Async("pdfExecutor")}} thay vì CompletableFuture thủ công để nhất quán.`,
  rubric: [
    'Xác định đúng: CompletableFuture + thư viện PDF parallelStream đều dùng commonPool cho blocking HTTP → commonPool nghẽn, compensatory threads bùng nổ, Tomcat thread chờ awaitQuiescence exhausted.',
    'Trích dẫn artifact: commonPool-worker-* RUNNABLE trên SocketInputStream.socketRead0 (block I/O); Tomcat exec-* WAITING (parking) trên ForkJoinPool.awaitJoin/awaitQuiescence chờ monitor <0x00000000e0a1b2c0>; thread count commonPool 50+ vs parallelism 7.',
    'Giải thích mechanism: ForkJoinPool tạo compensatory threads khi worker block I/O → thread count bùng nổ nhưng throughput không tăng vì vẫn block I/O. Tomcat thread giữ chờ commonPool → pool exhausted.',
    'Đề xuất sửa ngắn hạn: tắt parallelStream thư viện PDF, giảm parallelism; dài hạn: dedicated executor cho PDF (CompletableFuture.supplyAsync(task, pdfExecutor)), cập nhật thư viện, monitoring pool size.',
    'Phòng ngừa: code review flag parallelStream/CompletableFuture không có executor, dependency audit, chaos engineering, ADR commonPool chỉ cho CPU-bound.'
  ],
  tags: ['forkjoinpool', 'commonpool', 'parallelstream', 'completablefuture', 'blocking-io', 'thread-starvation', 'compensatory-threads', 'awaitquiescence', 'library', 'pdf', 'spring-boot']
},
{
  id: 'lab-thread-044',
  category: 'thread',
  title: 'synchronized bao quanh DB call gây 200+ thread BLOCKED trên cùng monitor, 1 thread RUNNABLE tại socketRead',
  level: 'senior',
  scenario: `### Bối cảnh

Hệ thống **PayVN Wallet** (Spring Boot 3.4, Java 21, Tomcat maxThreads=200, HikariCP maximumPoolSize=50, PostgreSQL 15) xử lý chuyển tiền nội bộ. Code chuyển tiền dùng {{synchronized}} trên object {{accountId}} (qua {{ConcurrentHashMap.computeIfAbsent}}) để đảm bảo tính nhất quán số dư (tránh double-spending). Logic trong critical section: {{validate}} → {{SELECT ... FOR UPDATE}} → **gọi service rủi ro (HTTP, ~5s p99)** → {{UPDATE balance}} → commit.

Ngày thường (~100 req/s) p99 ~200ms. Lúc **14:30 ngày 20/11/2026** service rủi ro bị chậm (p99 vọt lên **30s**, timeout 30s). Hệ thống nhận ~500 req/s (retry từ client). {{/api/v1/transfer}} trả **504 sau 30s**, p99 vọt lên **28s**. CPU pod chỉ **8%**, HikariCP: {{activeConnections=50, idleConnections=0, threadsAwaitingConnection=180}}, PostgreSQL: {{active=50, idle_in_transaction=0}}. Thread dump lúc 14:32 cho thấy **199 thread {{http-nio-8080-exec-*}} {{BLOCKED}} chờ cùng một monitor**, **1 thread {{RUNNABLE}} tại {{SocketInputStream.socketRead0}}** (đang UPDATE DB), các thread còn lại {{WAITING}} chờ HikariCP connection.

### Triệu chứng

- Health check timeout, readiness probe fail → k8s kill pod → cascade failure.
- Log chỉ thấy: {{WARN ... HikariPool-1 - Thread starvation or clock leap detected}}.
- Restart pod không giúp: request queue tích tụ, pod mới lên lại bị nghẽn ngay.

### Số liệu quan trọng

- {{synchronized(accountLock)}} bao quanh toàn bộ logic: validate → select for update → **gọi HTTP service rủi ro (30s)** → update balance → commit.
- {{accountLock}} = {{lockMap.computeIfAbsent(accountId, k -> new Object())}}.
- 500 req/s, mỗi request giữ lock 30s (do HTTP timeout) → tại một thời điểm ~15.000 thread muốn lock, nhưng Tomcat max 200 → **200 thread Tomcat đều BLOCKED chờ lock**.
- Thread duy nhất RUNNABLE (exec-150) đang HOLD lock và thực hiện {{UPDATE}} (socketRead chờ PostgreSQL ACK).
- 49 thread khác ĐÃ lấy lock (qua select for update) nhưng đang {{WAITING}} chờ HikariCP connection (pool 50, 1 đang UPDATE, 49 chờ connection).
- HikariCP pool 50 << thread count → hầu hết thread sau khi lấy lock vẫn phải chờ connection pool, nhưng **root cause là lock serialization**.`,
  artifacts: [
    {
      name: 'jstack-transfer-blocked-14-32.txt',
      lang: 'text',
      content: `2026-11-20 14:32:15
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"http-nio-8080-exec-10" #45 prio=5 os_prio=0 cpu=120.45ms elapsed=28.50s tid=0x00007f8b2c001000 nid=0x1f4a waiting for monitor entry [0x00007f8a8c7f0000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at vn.pay.wallet.service.TransferService.transfer(TransferService.java:67)
        - waiting to lock <0x00000000f1a2b3c0> (a java.lang.Object)
        at vn.pay.wallet.controller.TransferController.transfer(TransferController.java:35)
        ... (spring dispatch) ...

"http-nio-8080-exec-11" #46 prio=5 os_prio=0 cpu=118.32ms elapsed=27.80s tid=0x00007f8b2c002000 nid=0x1f4b waiting for monitor entry [0x00007f8a8c6f0000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at vn.pay.wallet.service.TransferService.transfer(TransferService.java:67)
        - waiting to lock <0x00000000f1a2b3c0> (a java.lang.Object)
        ... (giống exec-10) ...

... (tương tự exec-12 đến exec-199, TẤT CẢ BLOCKED waiting to lock <0x00000000f1a2b3c0>) ...

"http-nio-8080-exec-150" #185 prio=5 os_prio=0 cpu=115.20ms elapsed=30.00s tid=0x00007f8b2c050000 nid=0x1f50 runnable [0x00007f8a8bff0000]
   java.lang.Thread.State: RUNNABLE
        at java.net.SocketInputStream.socketRead0(java.base@21.0.4/Native Method)
        at java.net.SocketInputStream.socketRead(java.base@21.0.4/SocketInputStream.java:115)
        at java.net.SocketInputStream.read(java.base@21.0.4/SocketInputStream.java:168)
        at org.postgresql.core.PGStream.receiveChar(PGStream.java:389)
        at org.postgresql.core.v3.QueryExecutorImpl.processResults(QueryExecutorImpl.java:2105)
        at org.postgresql.jdbc.PgStatement.executeInternal(PgStatement.java:448)
        at org.postgresql.jdbc.PgStatement.execute(PgStatement.java:369)
        at org.postgresql.jdbc.PgPreparedStatement.executeWithFlags(PgPreparedStatement.java:168)
        at org.postgresql.jdbc.PgPreparedStatement.executeUpdate(PgPreparedStatement.java:135)
        at com.zaxxer.hikari.pool.ProxyPreparedStatement.executeUpdate(ProxyPreparedStatement.java:61)
        at com.zaxxer.hikari.pool.HikariProxyPreparedStatement.executeUpdate(HikariProxyPreparedStatement.java)
        at vn.pay.wallet.service.TransferService.updateBalance(TransferService.java:142)
        - locked <0x00000000f1a2b3c0> (a java.lang.Object)
        at vn.pay.wallet.service.TransferService.transfer(TransferService.java:95)
        at vn.pay.wallet.controller.TransferController.transfer(TransferController.java:35)

"http-nio-8080-exec-151" #186 prio=5 os_prio=0 cpu=0.05ms elapsed=29.50s tid=0x00007f8b2c051000 nid=0x1f51 waiting on condition [0x00007f8a8bef0000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Unsafe.java:1234)
        - parking to wait for <0x00000000e0a1b2c0> (a java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject)
        at java.util.concurrent.locks.LockSupport.park(LockSupport.java:341)
        at com.zaxxer.hikari.pool.HikariPool.awaitConnection(HikariPool.java:632)
        at com.zaxxer.hikari.pool.HikariPool.getConnection(HikariPool.java:246)
        at com.zaxxer.hikari.pool.HikariPool.getConnection(HikariPool.java:212)
        at com.zaxxer.hikari.HikariDataSource.getConnection(HikariDataSource.java:134)
        at org.hibernate.engine.jdbc.connections.internal.DatasourceConnectionProviderImpl.getConnection(DatasourceConnectionProviderImpl.java:122)
        at org.hibernate.internal.NonContextualJdbcConnectionAccess.obtainConnection(NonContextualJdbcConnectionAccess.java:35)
        at org.hibernate.engine.jdbc.internal.LogicalConnectionImpl.obtainConnection(LogicalConnectionImpl.java:280)
        at org.hibernate.engine.jdbc.internal.LogicalConnectionImpl.getConnection(LogicalConnectionImpl.java:168)
        at org.hibernate.resource.jdbc.internal.LogicalConnectionManagedImpl.getConnection(LogicalConnectionManagedImpl.java:113)
        at org.hibernate.resource.transaction.backend.jdbc.internal.JdbcResourceLocalTransactionCoordinatorImpl$TransactionDriverControlImpl.getConnection(JdbcResourceLocalTransactionCoordinatorImpl.java:253)
        at vn.pay.wallet.service.TransferService.selectForUpdate(TransferService.java:118)
        - locked <0x00000000f1a2b3c0> (a java.lang.Object)
        at vn.pay.wallet.service.TransferService.transfer(TransferService.java:89)
        at vn.pay.wallet.controller.TransferController.transfer(TransferController.java:35)

... (exec-152 đến exec-200: mixing BLOCKED on Object lock và WAITING trên HikariPool.awaitConnection) ...
`
    },
    {
      name: 'TransferService.java',
      lang: 'java',
      content: `@Service
@RequiredArgsConstructor
public class TransferService {
    private final AccountRepository accountRepo;
    private final RiskClient riskClient;           // HTTP ~5s bình thường, 30s timeout khi chậm
    private final ConcurrentMap<String, Object> lockMap = new ConcurrentHashMap<>();

    @Transactional
    public void transfer(TransferRequest req) {
        String fromAccount = req.getFromAccount();
        String toAccount = req.getToAccount();

        // BUG: synchronized bao phủ TOÀN BỘ logic, kể cả gọi HTTP riskClient
        Object fromLock = lockMap.computeIfAbsent(fromAccount, k -> new Object());
        Object toLock = lockMap.computeIfAbsent(toAccount, k -> new Object());

        // Lock ordering để tránh deadlock
        Object firstLock = fromLock.hashCode() < toLock.hashCode() ? fromLock : toLock;
        Object secondLock = firstLock == fromLock ? toLock : fromLock;

        synchronized (firstLock) {
            synchronized (secondLock) {
                // 1. Validate (nhanh)
                validate(req);

                // 2. SELECT FOR UPDATE (cần connection)
                Account fromAcc = accountRepo.findByIdForUpdate(fromAccount);
                Account toAcc = accountRepo.findByIdForUpdate(toAccount);

                // 3. GỌI HTTP RỦI RO - BLOCKING, 30s KHI CHẬM
                RiskResult risk = riskClient.checkTransfer(req);  // <<< GỐC RỄ

                // 4. UPDATE balance
                fromAcc.debit(req.getAmount());
                toAcc.credit(req.getAmount());
                accountRepo.save(fromAcc);
                accountRepo.save(toAcc);
            }
        }
        // Lock released HERE - SAU KHI HTTP XONG
    }
}`
    }
  ],
  questions: [
    'Tại sao synchronized bao quanh gọi HTTP riskClient (30s) gây thread explosion? Tính số thread chờ lock tại thời điểm peak.',
    'Trong artifact, thread nào đang HOLD lock <0x00000000f1a2b3c0>? Thread đó đang làm gì? Tại sao 49 thread khác đã lấy lock mà vẫn WAITING?',
    'Tại sao HikariCP báo "Thread starvation" mà CPU chỉ 8%?',
    'Sửa thế nào để thu hẹp critical section tối đa? So sánh: (a) lock chỉ quanh DB operations, (b) optimistic locking @Version, (c) idempotency key + DB unique constraint. Nêu trade-off.'
  ],
  hints: [
    'Chú ý: exec-150 là thread DUY NHẤT đang RUNNABLE và HOLD lock <0x00000000f1a2b3c0> — nó đang thực hiện UPDATE DB (postgresql socket read). Tất cả thread khác BLOCKED chờ lock này.',
    'exec-151 WAITING trên HikariPool.awaitConnection — nó ĐÃ lấy lock (có "- locked <0x00000000f1a2b3c0>" ở dòng selectForUpdate) nhưng chờ DB connection vì pool size 50 đã hết do thread trước giữ connection quá lâu.',
    'Lock scope quá rộng: validate → select → HTTP call (30s) → update → commit. Chỉ cần lock quanh select-for-update + update trong CÙNG transaction.'
  ],
  answer: `### Nguyên nhân gốc

{{synchronized(accountLock)}} bao phủ **toàn bộ quy trình transfer**: validate input → {{SELECT ... FOR UPDATE}} → **gọi HTTP riskClient (blocking, 30s timeout)** → {{UPDATE balance}} → commit transaction.

Khi service rủi ro chậm (30s), thread đang xử lý transfer giữ lock {{accountLock}} trong 30s. Các request retry cho cùng {{accountId}} (hot account) pile up: 500 req/s × 30s = ~15.000 thread muốn lock, nhưng Tomcat max 200 → **200 thread Tomcat đều BLOCKED chờ lock**. Health check fail, không nhận request mới.

HikariCP pool size 50 << 200 thread → 49 thread sau khi lấy lock (qua select for update) vẫn phải chờ DB connection (WAITING trên {{HikariPool.awaitConnection}}). Log {{Thread starvation or clock leap detected}} do HikariCP detect thread chờ connection quá lâu.

### Dẫn chứng

1. **Thread Hold lock**: {{"http-nio-8080-exec-150" ... RUNNABLE ... - locked <0x00000000f1a2b3c0> (a java.lang.Object) ... at vn.pay.wallet.service.TransferService.updateBalance ... at vn.pay.wallet.service.TransferService.transfer}} — thread này đang HOLD lock và đang chạy UPDATE DB (postgresql socket read).

2. **199 thread BLOCKED chờ lock**: {{"http-nio-8080-exec-10" ... BLOCKED ... - waiting to lock <0x00000000f1a2b3c0> ... at vn.pay.wallet.service.TransferService.transfer}} — tất cả chờ cùng một Object lock.

3. **Thread sau khi lấy lock lại chờ connection**: {{"http-nio-8080-exec-151" ... WAITING ... parking to wait for <0x00000000e0a1b2c0> (a ... ConditionObject) ... at com.zaxxer.hikari.pool.HikariPool.awaitConnection ... at vn.pay.wallet.service.TransferService.selectForUpdate ... - locked <0x00000000f1a2b3c0>}} — thread này ĐÃ lấy lock ({{- locked <0x00000000f1a2b3c0>}}) nhưng WAITING connection pool.

4. **CPU 8%**: Xác nhận workload bị serialize hoàn toàn, không có parallelism.

### Cách sửa

**Ngắn hạn (giảm thiệt hại ngay):**

- Giảm Tomcat {{maxThreads}} từ 200 xuống 100 (giảm memory pressure).
- Tăng HikariCP {{maximumPoolSize}} lên 100 (nếu DB cho phép).
- Set timeout cho HTTP call riskClient: {{httpClient.setConnectTimeout(5000); httpClient.setReadTimeout(10000);}}.
- Thêm {{@Transactional(timeout = 15)}} để rollback sớm nếu DB call chậm.

**Dài hạn (root cause fix): Thu hẹp critical section tối đa**

Chỉ lock quanh **DB critical section** (select-for-update + update), **KHÔNG** lock quanh HTTP call:

~~~java
@Service
@RequiredArgsConstructor
public class TransferService {
    private final AccountRepository accountRepo;
    private final RiskClient riskClient; // HTTP client với timeout 10s
    private final ConcurrentMap<String, Object> lockMap = new ConcurrentHashMap<>();

    @Transactional
    public void transfer(TransferRequest req) {
        String fromAccount = req.getFromAccount();
        String toAccount = req.getToAccount();

        Object fromLock = lockMap.computeIfAbsent(fromAccount, k -> new Object());
        Object toLock = lockMap.computeIfAbsent(toAccount, k -> new Object());

        Object firstLock = fromLock.hashCode() < toLock.hashCode() ? fromLock : toLock;
        Object secondLock = firstLock == fromLock ? toLock : fromLock;

        // 1. Validate NGOÀI lock (nhanh, không side effect)
        validate(req);

        // 2. Critical section: CHỈ DB operations
        synchronized (firstLock) {
            synchronized (secondLock) {
                // select-for-update + update trong CÙNG transaction
                Account fromAcc = accountRepo.findByIdForUpdate(fromAccount);
                Account toAcc = accountRepo.findByIdForUpdate(toAccount);

                fromAcc.debit(req.getAmount());
                toAcc.credit(req.getAmount());
                accountRepo.save(fromAcc);
                accountRepo.save(toAcc);
            }
        }
        // Lock released HERE — trước khi gọi HTTP

        // 3. Gọi riskClient NGOÀI lock (async, non-blocking)
        try {
            riskClient.checkTransfer(req);
        } catch (Exception e) {
            log.warn("Risk check failed, will retry via scheduler", e);
            // Enqueue retry thay vì block thread
            retryQueue.offer(req);
        }
    }
}
~~~

**Cải tiến nâng cao:**

- Dùng **optimistic locking** ({{@Version}} field) thay vì {{SELECT FOR UPDATE}} + synchronized → bỏ hẳn lock application-level.
- **Idempotency key**: request chứa {{idempotencyKey}}, check {{processed_transfers}} table trước khi xử lý ({{INSERT ... ON CONFLICT DO NOTHING}}). Hoàn toàn bỏ synchronized.
- **Async processing**: Endpoint trả 202 Accepted ngay, push message vào Kafka/RabbitMQ, consumer xử lý DB + HTTP riêng biệt với retry policy.

### Phòng ngừa

- **Code review rule**: {{synchronized}} / {{ReentrantLock}} chỉ được bao quanh **in-memory state** hoặc **DB operations trong cùng transaction**. **CẤM** gọi I/O (HTTP, RPC, file, sleep) bên trong critical section.
- **Static analysis**: SpotBugs rule {{UL_UNRELEASED_LOCK}}, {{LC_LOCK_WAIT}} hoặc custom Error Prone check cho synchronized block chứa method call có {{@MayBlock}} annotation.
- **Load test**: Simulate slow downstream (toxiproxy delay 30s), verify thread count không vượt {{maxThreads * 0.5}}.
- **Observability**: Metric {{lock_wait_time_seconds}} per account, alert khi P99 > 1s. Dashboard {{thread_pool_queue_size}}, {{hikari_pool_waiting_threads}}.
- **Architecture**: Transfer endpoint phải **fire-and-forget** (ACK ngay, xử lý async). Không bao giờ giữ thread chờ downstream.

> Senior tip: synchronized trên ConcurrentHashMap key là **anti-pattern** trong high-throughput system. ConcurrentHashMap key lock gây contention toàn bộ map. Dùng **stripe lock** (array of ReentrantLock, hash accountId % N) hoặc **optimistic locking** (JPA @Version). Trong banking, idempotency key + DB unique constraint là giải pháp chuẩn: "INSERT INTO processed_transfers (idempotency_key) VALUES (?) ON CONFLICT DO NOTHING" — trả về affected rows = 0 → đã xử lý, bỏ qua. Zero lock, zero contention, horizontally scalable.`,
  rubric: [
    'Xác định đúng: synchronized bao quanh HTTP call riskClient (30s) → thread giữ lock quá lâu → 200 thread BLOCKED chờ lock, CPU 8%.',
    'Trích dẫn artifact: exec-150 RUNNABLE HOLD lock <0x00000000f1a2b3c0> đang UPDATE DB (socketRead); exec-10..199 BLOCKED waiting to lock cùng address; exec-151 đã lấy lock nhưng WAITING HikariCP connection.',
    'Giải thích chain reaction: lock serialization → thread pile up → Tomcat exhausted → HikariCP starvation → health check fail → cascade failure.',
    'Đề xuất sửa: thu hẹp critical section chỉ quanh DB (select-for-update + update), HTTP call ra ngoài lock. Nâng cao: optimistic locking hoặc idempotency key bỏ hẳn lock.',
    'Phòng ngừa: code review cấm I/O trong synchronized, static analysis, load test slow downstream, observability lock wait time.'
  ],
  tags: ['synchronized', 'critical-section', 'blocking-io', 'thread-explosion', 'hikaricp', 'thread-starvation', 'lock-contention', 'idempotency', 'optimistic-locking', 'transfer', 'banking']
},
{
  id: 'lab-thread-045',
  category: 'thread',
  title: 'parallelStream gọi HTTP làm nghẽn ForkJoinPool.commonPool',
  level: 'senior',
  scenario: `**Bối cảnh:** Service **PayVN Report** (Spring Boot 3.4, Java 21) tổng hợp báo cáo giao dịch. Code dùng {{list.parallelStream().map(this::fetchDetail)}} để gọi downstream Report Service HTTP cho từng giao dịch. Pool mặc định là {{ForkJoinPool.commonPool}} với parallelism = số CPU - 1 = 7 trên pod 8 vCPU.

**Triệu chứng:** Từ 10:15 ngày 05/11/2026, API reporting timeout hàng loạt. CPU pod ~15%, GC bình thường, downstream Report Service p99 tăng từ 80ms lên 4s. Thread dump cho thấy 7 worker của {{ForkJoinPool.commonPool}} đều RUNNABLE ở {{NioSocketImpl.timedRead}} chờ HTTP. Request khác (health check, actuator) cũng chậm vì cùng common pool.

**Dữ liệu:** Thread dump lúc 10:17 và metric Micrometer.`,
  artifacts: [
    { name: 'jstack-commonpool.txt', lang: 'text', content: `2026-11-05 10:17:03
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"ForkJoinPool.commonPool-worker-1" #41 [12001] prio=5 os_prio=0 cpu=1820.12ms elapsed=412.33s tid=0x00007f1a100a1000 nid=12001 runnable  [0x00007f1a0f0f0000]
   java.lang.Thread.State: RUNNABLE
        at sun.nio.ch.NioSocketImpl.timedRead(java.base@21.0.4/Native Method)
        at vn.pay.report.ReportClient.fetchDetail(ReportClient.java:44)
        at vn.pay.report.ReportService.lambda$build$1(ReportService.java:62)
        at java.util.stream.ReferencePipeline$3$1.accept(java.base@21.0.4/ReferencePipeline.java:197)
        at java.util.stream.ForEachOps$ForEachTask.compute(ForEachOps.java:290)
        at java.util.concurrent.ForkJoinTask$AdaptedRunnableAction.exec(ForkJoinTask.java:1448)

"ForkJoinPool.commonPool-worker-2" #42 [12002] prio=5 os_prio=0 cpu=1798.44ms elapsed=412.31s tid=0x00007f1a100a2000 nid=12002 runnable  [0x00007f1a0f1f1000]
   java.lang.Thread.State: RUNNABLE
        at sun.nio.ch.NioSocketImpl.timedRead(java.base@21.0.4/Native Method)
        at vn.pay.report.ReportClient.fetchDetail(ReportClient.java:44)
        at vn.pay.report.ReportService.lambda$build$1(ReportService.java:62)

"ForkJoinPool.commonPool-worker-3" #43 [12003] prio=5 os_prio=0 cpu=1810.02ms elapsed=412.29s tid=0x00007f1a100a3000 nid=12003 runnable  [0x00007f1a0f2f2000]
   java.lang.Thread.State: RUNNABLE
        at sun.nio.ch.NioSocketImpl.timedRead(java.base@21.0.4/Native Method)
        at vn.pay.report.ReportClient.fetchDetail(ReportClient.java:44)

"ForkJoinPool.commonPool-worker-4" #44 [12004] prio=5 os_prio=0 cpu=1785.60ms elapsed=412.27s tid=0x00007f1a100a4000 nid=12004 runnable  [0x00007f1a0f3f3000]
   java.lang.Thread.State: RUNNABLE
        at sun.nio.ch.NioSocketImpl.timedRead(java.base@21.0.4/Native Method)

"ForkJoinPool.commonPool-worker-5" #45 [12005] prio=5 os_prio=0 cpu=1802.11ms elapsed=412.25s tid=0x00007f1a100a5000 nid=12005 runnable  [0x00007f1a0f4f4000]
   java.lang.Thread.State: RUNNABLE
        at sun.nio.ch.NioSocketImpl.timedRead(java.base@21.0.4/Native Method)

"ForkJoinPool.commonPool-worker-6" #46 [12006] prio=5 os_prio=0 cpu=1795.30ms elapsed=412.23s tid=0x00007f1a100a6000 nid=12006 runnable  [0x00007f1a0f5f5000]
   java.lang.Thread.State: RUNNABLE
        at sun.nio.ch.NioSocketImpl.timedRead(java.base@21.0.4/Native Method)

"ForkJoinPool.commonPool-worker-7" #47 [12007] prio=5 os_prio=0 cpu=1808.90ms elapsed=412.21s tid=0x00007f1a100a7000 nid=12007 runnable  [0x00007f1a0f6f6000]
   java.lang.Thread.State: RUNNABLE
        at sun.nio.ch.NioSocketImpl.timedRead(java.base@21.0.4/Native Method)

"http-nio-8080-exec-12" #38 [11988] prio=5 os_prio=0 cpu=4.10ms elapsed=412.10s tid=0x00007f1a10098000 nid=11988 waiting on condition  [0x00007f1a0eef0000]
   java.lang.Thread.State: WAITING (parking)
        at java.util.concurrent.ForkJoinPool.awaitQuiescence(ForkJoinPool.java:2900)
        at java.util.stream.ReferencePipeline.collect(ReferencePipeline.java:686)
        at vn.pay.report.ReportService.build(ReportService.java:64)
        at vn.pay.report.ReportController.summary(ReportController.java:31)` },
    { name: 'metrics-micrometer.txt', lang: 'text', content: `# HELP jvm_threads_states_threads The current number of threads having NEW state
# TYPE jvm_threads_states_threads gauge
jvm_threads_states_threads{state="runnable",} 9.0
jvm_threads_states_threads{state="blocked",} 0.0
jvm_threads_states_threads{state="waiting",} 8.0
# HELP jvm_threads_live_threads The current number of live threads including both daemon and non-daemon threads
# TYPE jvm_threads_live_threads gauge
jvm_threads_live_threads 168.0
# HELP http_server_requests_seconds_max request latency max
# TYPE http_server_requests_seconds_max gauge
http_server_requests_seconds_max{method="GET",uri="/reports/summary",} 30.0
http_server_requests_seconds_max{method="GET",uri="/actuator/health",} 28.4
# HELP system_cpu_usage Process CPU usage
# TYPE system_cpu_usage gauge
system_cpu_usage 0.15
` }
  ],
  questions: [
    'Vì sao 7 worker commonPool bị giữ ở timedRead và ảnh hưởng request khác?',
    'parallelStream có nên dùng cho I/O không? Giải thích.',
    'Sửa thế nào để không block common pool?'
  ],
  hints: [
    'Common pool được dùng chung bởi nhiều thư viện (parallelStream, CompletableFuture mặc định).',
    'I/O blocking trong worker pool làm starvation.',
    'Dùng executor riêng cho I/O hoặc async non-blocking.'
  ],
  answer: `**Tóm tắt:** {{parallelStream}} mặc định chạy trên {{ForkJoinPool.commonPool}} — pool dùng chung toàn JVM. Khi lambda bên trong gọi HTTP blocking, cả 7 worker (parallelism = CPU - 1) bị giữ ở {{NioSocketImpl.timedRead}} chờ downstream. Common pool starving làm mọi tác vụ khác dùng chung pool (stream khác, {{CompletableFuture}} mặc định, health check) chậm theo. CPU thấp vì thread đang chờ I/O, không tính toán.

### Nguyên nhân gốc

{{list.parallelStream().map(this::fetchDetail)}} không tạo pool mới — nó dùng common pool. {{fetchDetail}} gọi HTTP blocking tới Report Service. Khi downstream chậm (p99 từ 80ms lên 4s), mỗi worker bị giữ trong {{timedRead}} suốt 4s. Với 7 worker và tải lớn, common pool không còn thread rảnh. Mọi thành phần khác dùng common pool (kể cả {{CompletableFuture.runAsync}} không truyền executor, một số thư viện) đều phải xếp hàng. Đây là **thread starvation do dùng chung pool cho I/O blocking**, không phải lỗi downstream đơn thuần.

### Dẫn chứng

- {{jstack-commonpool.txt}}: 7 thread {{ForkJoinPool.commonPool-worker-1}} … {{worker-7}} đều {{RUNNABLE}} tại {{sun.nio.ch.NioSocketImpl.timedRead}} ← {{ReportClient.fetchDetail(ReportClient.java:44)}} ← {{ReportService.lambda$build$1}} — worker đang chờ HTTP, không chạy bytecode.
- {{http-nio-8080-exec-12}} {{WAITING (parking)}} tại {{ForkJoinPool.awaitQuiescence}} ← {{ReportService.build(ReportService.java:64)}} — thread web chờ parallelStream xong nhưng pool không có worker rảnh.
- {{metrics-micrometer.txt}}: {{system_cpu_usage}} = 0.15 (thấp), {{http_server_requests_seconds_max}} của {{/reports/summary}} = 30.0 và của {{/actuator/health}} = 28.4 — chính health check cũng bị kéo theo, chứng minh ảnh hưởng lan ra ngoài batch.

### Cách sửa

**Ngắn hạn:** Không dùng parallelStream cho I/O. Dùng một {{ExecutorService}} riêng, đặt tên, có timeout và giới hạn concurrency:

~~~java
ExecutorService reportPool = Executors.newFixedThreadPool(16,
    r -> { Thread t = new Thread(r, "report-detail"); return t; });
List<Future<Detail>> details = list.stream()
    .map(o -> reportPool.submit(() -> fetchDetail(o)))  // executor riêng
    .toList();
// join có timeout ở thread điều phối
~~~

**Dài hạn:** Dùng reactive {{WebClient}} với concurrency limit, hoặc {{CompletableFuture.supplyAsync(task, reportPool)}} với executor riêng. Thêm {{timeout}} cho mọi HTTP call và {{circuit breaker}} (Resilience4j) để downstream chậm không kéo sập cả service. Áp dụng bulkhead: tách pool theo loại workload.

### Phòng ngừa

- Code review: cấm {{parallelStream}} / {{CompletableFuture.async}} không có executor khi bên trong có I/O blocking.
- Alert theo {{jvm_threads_states_threads}} và {{executor_active_threads}}; cảnh báo khi common pool worker gần cạn.
- Load test với downstream chậm (inject latency) để thấy starvation trước production.

> Senior tip: commonPool là tài nguyên dùng chung toàn JVM; bất kỳ I/O blocking nào trên đó cũng có thể làm starve mọi thành phần khác. Nguyên tắc vàng: common pool chỉ cho CPU-bound ngắn; I/O-bound phải có executor riêng. Luôn biết code của bạn chạy trên pool nào — nếu không chắc, in {{Thread.currentThread().getName()}} ở điểm vào.`,
  rubric: [
    'Chỉ ra commonPool worker bị giữ ở HTTP read.',
    'Giải thích ảnh hưởng lan rộng.',
    'Đề xuất executor riêng / non-blocking.',
    'Nêu phòng ngừa.'
  ],
  tags: ['parallelstream', 'forkjoinpool', 'io', 'starvation']
},
{
  id: 'lab-thread-046',
  category: 'thread',
  title: 'Deadlock giữa hai transfer ngược chiều trên hai ReentrantLock',
  level: 'senior',
  scenario: `**Bối cảnh:** Service **PayVN Transfer** (Spring Boot 3.4, Java 21) dùng {{ReentrantLock}} thay cho {{synchronized}} khi chuyển tiền giữa hai account. Mỗi account có một {{ReentrantLock}} riêng, lấy từ một map {{ConcurrentHashMap<String, ReentrantLock>}}. Code {{transfer(from, to, amount)}} khoá {{from}} trước rồi mới khoá {{to}}.

**Triệu chứng:** Lúc 09:00 ngày 06/11/2026, hai lệnh chuyển tiền ngược chiều chạy cùng lúc: GD-201 chuyển 2.000.000 từ A sang B, GD-202 chuyển 1.500.000 từ B sang A. API {{POST /transfer}} treo, không trả về, CPU pod ~10%, không exception. jstack báo {{Found one Java-level deadlock}}.

**Dữ liệu thu thập:** jstack lúc 09:00:00 và log của service.`,
  artifacts: [
    { name: 'jstack-reentrant.txt', lang: 'text', content: `2026-11-06 09:00:00
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"http-nio-8080-exec-7" #37 [18007] daemon prio=5 os_prio=0 cpu=640.20ms elapsed=300.40s tid=0x00007f2b10098000 nid=0x4657 waiting on condition  [0x00007f2b0eef0000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x00000007c09a1230> (a java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject)
        at java.util.concurrent.locks.LockSupport.park(java.base@21.0.4/LockSupport.java:371)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionNode.block(java.base@21.0.4/AbstractQueuedSynchronizer.java:519)
        at java.util.concurrent.ForkJoinPool.unmanagedBlock(java.base@21.0.4/ForkJoinPool.java:3780)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject.await(java.base@21.0.4/AbstractQueuedSynchronizer.java:1762)
        at java.util.concurrent.LinkedBlockingQueue.take(java.base@21.0.4/LinkedBlockingQueue.java:435)
        at org.apache.tomcat.util.threads.TaskQueue.take(TaskQueue.java:117)
        at org.apache.tomcat.util.threads.ThreadPoolExecutor.getTask(ThreadPoolExecutor.java:1114)

"transfer-A" #41 [20001] prio=5 os_prio=0 cpu=120.50ms elapsed=300.12s tid=0x00007f2b100a1000 nid=20001 waiting for lock  [0x00007f2b0f0f0000]
   java.lang.Thread.State: WAITING (on object monitor)
        at java.util.concurrent.locks.ReentrantLock$Sync.lock(ReentrantLock.java:154)
        at java.util.concurrent.locks.ReentrantLock.lock(ReentrantLock.java:342)
        at vn.pay.transfer.TransferService.transfer(TransferService.java:55)
        - locked <0x000000076ab2d0a0> (a java.util.concurrent.locks.ReentrantLock)
        - waiting to lock <0x000000076ab2d8f8> (a java.util.concurrent.locks.ReentrantLock)
        at vn.pay.transfer.GD201.run(GD201.java:14)

"transfer-B" #42 [20002] prio=5 os_prio=0 cpu=118.20ms elapsed=300.10s tid=0x00007f2b100a2000 nid=20002 waiting for lock  [0x00007f2b0f1f1000]
   java.lang.Thread.State: WAITING (on object monitor)
        at java.util.concurrent.locks.ReentrantLock$Sync.lock(ReentrantLock.java:154)
        at java.util.concurrent.locks.ReentrantLock.lock(ReentrantLock.java:342)
        at vn.pay.transfer.TransferService.transfer(TransferService.java:55)
        - locked <0x000000076ab2d8f8> (a java.util.concurrent.locks.ReentrantLock)
        - waiting to lock <0x000000076ab2d0a0> (a java.util.concurrent.locks.ReentrantLock)
        at vn.pay.transfer.GD202.run(GD202.java:14)

JNI global refs: 39, weak refs: 0

Found one Java-level deadlock:
=============================
"transfer-A":
  waiting to lock monitor 0x00007f2b64004b00 (object 0x000000076ab2d8f8, a java.util.concurrent.locks.ReentrantLock),
  which is held by "transfer-B"

"transfer-B":
  waiting to lock monitor 0x00007f2b64004a80 (object 0x000000076ab2d0a0, a java.util.concurrent.locks.ReentrantLock),
  which is held by "transfer-A"

Java stack information for the threads listed above:
===================================================
"transfer-A":
        at vn.pay.transfer.TransferService.transfer(TransferService.java:55)
        - waiting to lock <0x000000076ab2d8f8> (a java.util.concurrent.locks.ReentrantLock)
        - locked <0x000000076ab2d0a0> (a java.util.concurrent.locks.ReentrantLock)
"transfer-B":
        at vn.pay.transfer.TransferService.transfer(TransferService.java:55)
        - waiting to lock <0x000000076ab2d0a0> (a java.util.concurrent.locks.ReentrantLock)
        - locked <0x000000076ab2d8f8> (a java.util.concurrent.locks.ReentrantLock)

Found 1 deadlock.` },
    { name: 'transfer-service.log', lang: 'text', content: `2026-11-06 09:00:00.118  INFO 1 --- [nio-8080-exec-5] vn.pay.transfer.TransferController : POST /transfer from=A to=B amount=2000000 reqId=GD-201
2026-11-06 09:00:00.119  INFO 1 --- [transfer-A]        vn.pay.transfer.TransferService   : lock A (0x000000076ab2d0a0) acquired, waiting for B
2026-11-06 09:00:00.121  INFO 1 --- [nio-8080-exec-6] vn.pay.transfer.TransferController : POST /transfer from=B to=A amount=1500000 reqId=GD-202
2026-11-06 09:00:00.121  INFO 1 --- [transfer-B]        vn.pay.transfer.TransferService   : lock B (0x000000076ab2d8f8) acquired, waiting for A
2026-11-06 09:01:00.130  WARN 1 --- [nio-8080-exec-5] vn.pay.transfer.TransferService   : GD-201 still pending after 60000ms (locks: A held, B waited)
2026-11-06 09:02:00.131  WARN 1 --- [nio-8080-exec-6] vn.pay.transfer.TransferService   : GD-202 still pending after 60000ms (locks: B held, A waited)
` }
  ],
  questions: [
    'Nguyên nhân deadlock là gì? Dẫn chứng tên thread, địa chỉ lock <0x...> và thứ tự giữ/chờ từ artifact.',
    'Sửa thế nào trong ngắn hạn và dài hạn? So sánh lock ordering theo id và tryLock có timeout.',
    'Phòng ngừa để deadlock không tái diễn khi scale nhiều instance?'
  ],
  hints: [
    'transfer-A giữ 0x000000076ab2d0a0 (A) chờ 0x000000076ab2d8f8 (B); transfer-B giữ B chờ A — vòng chờ khép kín.',
    'ReentrantLock.lock() cũng là monitor, nên jstack vẫn phát hiện được deadlock như synchronized.',
    'Sửa bằng cách luôn khoá theo thứ tự id tăng dần, hoặc dùng tryLock(timeout) rồi retry/backoff.'
  ],
  answer: `**Tóm tắt:** Deadlock AB-BA kinh điển: {{transfer-A}} giữ lock tài khoản A {{<0x000000076ab2d0a0>}} và chờ lock B {{<0x000000076ab2d8f8>}}; {{transfer-B}} giữ đúng B và chờ đúng A. Hai thread chờ nhau vô hạn. Nguyên nhân là khoá theo **thứ tự tham số** (from rồi to), nên hai giao dịch ngược chiều tạo thành vòng chờ. Sửa bằng **lock ordering** (luôn khoá theo id tăng dần) hoặc {{tryLock(timeout)}}.

### Nguyên nhân gốc

{{ReentrantLock}} cũng là một monitor (nội tại nó dùng AQS + CAS), nên jstack vẫn coi {{lock()}} là {{waiting for lock}} và phát hiện được deadlock y như {{synchronized}}. Code {{transfer}} khoá {{from}} trước, {{to}} sau. Với GD-201 (A→B) thứ tự là (A, B); với GD-202 (B→A) thứ tự là (B, A). Khi hai lệnh chạy đồng thời, mỗi thread đã vào được lock ngoài và giữ nó, rồi chờ lock trong mà thread kia đang giữ → vòng chờ A→B→A. Không lock nào có timeout nên hai thread nằm đó mãi; CPU thấp vì thread bị park, không tính toán.

### Dẫn chứng

- {{jstack-reentrant.txt}}: {{transfer-A}} {{WAITING (on object monitor)}}, {{locked <0x000000076ab2d0a0>}} (A) và {{waiting to lock <0x000000076ab2d8f8>}} (B).
- {{transfer-B}}: {{locked <0x000000076ab2d8f8>}} (B) và {{waiting to lock <0x000000076ab2d0a0>}} (A) — đảo đúng hai địa chỉ.
- Mục {{Found one Java-level deadlock}} chỉ đích danh hai thread và hai monitor {{0x00007f2b64004b00}} / {{0x00007f2b64004a80}}.
- {{transfer-service.log}}: {{transfer-A}} giữ A chờ B, {{transfer-B}} giữ B chờ A; các dòng {{still pending after 60000ms}} xác nhận treo.
- CPU ~10%: thread bị park, không phải quay vòng.

### Cách sửa

**Ngắn hạn:** Không kill thread (Java không hỗ trợ an toàn). Lấy dump, rolling restart pod, rồi chặn hai chiều chuyển tiền cho tới khi sửa xong. Đối soát các giao dịch PENDING.

**Dài hạn:** Chuẩn hoá thứ tự khoá theo id:

~~~java
public void transfer(String fromId, String toId, long amount) {
    ReentrantLock first  = lockOf(fromId.compareTo(toId) <= 0 ? fromId : toId);
    ReentrantLock second = lockOf(fromId.compareTo(toId) <= 0 ? toId  : fromId);
    first.lock();
    try {
        second.lock();
        try { doTransfer(fromId, toId, amount); }
        finally { second.unlock(); }
    } finally { first.unlock(); }
}
~~~

Hoặc dùng {{tryLock(timeout)}} để không chờ vô hạn:

~~~java
if (first.tryLock(5, TimeUnit.SECONDS)) {
    try {
        if (second.tryLock(5, TimeUnit.SECONDS)) {
            try { doTransfer(fromId, toId, amount); }
            finally { second.unlock(); }
        } else { throw new RetryableLockException("B busy"); }
    } finally { first.unlock(); }
} else { throw new RetryableLockException("A busy"); }
~~~

| Cách | Ưu | Nhược |
|---|---|---|
| Lock theo thứ tự id | Đơn giản, không deadlock | Chỉ đúng trong một JVM |
| tryLock + timeout + backoff | Không treo vô hạn, tự thoát | Cần retry idempotent, có thể đói |
| DB SELECT ... FOR UPDATE theo id | Đúng khi nhiều instance | Tăng tải DB, cần transaction ngắn |

Với hệ thống nhiều instance, hướng bền vững là **khoá ở DB theo thứ tự id** và giữ transaction thật ngắn; lock trong JVM chỉ đúng khi mỗi account chỉ do một instance xử lý.

### Phòng ngừa

- Code review: mọi chỗ khoá hai lock phải nêu rõ thứ tự; viết helper {{lockPair(a, b)}} trả về thứ tự đã sắp.
- Test tải hai chiều trên cùng cặp account trong CI hiệu năng.
- Alert theo {{jvm_threads_states_threads}} (state=blocked) và quét {{jcmd <pid> Thread.print -l | grep deadlock}} định kỳ.

> Senior tip: Lock ordering là giải pháp đơn giản nhất; với nhiều instance nên lock ở DB. Một mẹo thực dụng: cấm mọi chỗ tự khoá hai lock, chỉ dùng một hàm {{lockPair}} đã sắp thứ tự — biến đồ thị chờ thành DAG nên không thể có chu trình.`,
  rubric: [
    'Chỉ ra deadlock AB-BA.',
    'Nêu lock ordering hoặc tryLock.',
    'Nêu phòng ngừa.'
  ],
  tags: ['deadlock', 'reentrantlock', 'lock-ordering']
},
{
  id: 'lab-thread-047',
  category: 'thread',
  title: 'parallelStream truy vấn DB per-item làm commonPool và Hikari cùng cạn',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN Statement** (Spring Boot 3.4, Java 21, Tomcat 200 thread, HikariCP pool=20, PostgreSQL 15) tạo sao kê tháng cho khách hàng. Code: {{transactions.parallelStream().map(tx -> detailRepo.findByTxId(tx.id))}} để "xử lý song song" ~5 000 giao dịch/request. Mỗi truy vấn ~40ms. Ngày thường 20 req/s p99 300ms. Lúc **09:10 ngày 30/11/2026** tải tăng 80 req/s. API trả 504, p99 20s. CPU pod 14%, PostgreSQL ~25% CPU, Hikari active=20 idle=0 pending=120. Thread dump: 7 worker {{ForkJoinPool.commonPool}} RUNNABLE tại {{SocketInputStream.socketRead0}} gọi DB; 180 {{http-nio-8080-exec-*}} WAITING tại {{ForkJoinPool.awaitQuiescence}}.

**Dữ liệu:** jstack lúc 09:12, metric Hikari/Tomcat, code {{StatementService}}.`,
  artifacts: [
    {
      name: 'jstack-statement-09-12.txt',
      lang: 'text',
      content: `2026-11-30 09:12:08
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"ForkJoinPool.commonPool-worker-1" #41 prio=5 os_prio=0 cpu=410.20ms elapsed=180.10s tid=0x00007f1a100a1000 nid=12001 runnable  [0x00007f1a0f0f0000]
   java.lang.Thread.State: RUNNABLE
         at java.net.SocketInputStream.socketRead0(java.base@21.0.4/Native Method)
         at org.postgresql.core.PGStream.receiveChar(PGStream.java:389)
         at vn.pay.statement.StatementService.lambda$build$1(StatementService.java:48)
         at java.util.stream.ReferencePipeline$3$1.accept(java.base@21.0.4/ReferencePipeline.java:197)

"ForkJoinPool.commonPool-worker-2" #42 prio=5 os_prio=0 cpu=398.10ms elapsed=180.08s tid=0x00007f1a100a2000 nid=12002 runnable  [0x00007f1a0f1f1000]
   java.lang.Thread.State: RUNNABLE
         at java.net.SocketInputStream.socketRead0(java.base@21.0.4/Native Method)
         at vn.pay.statement.StatementService.lambda$build$1(StatementService.java:48)

# worker-3..worker-7: TẤT CẢ RUNNABLE tại SocketInputStream.socketRead0, gọi detailRepo.findByTxId

"http-nio-8080-exec-12" #38 prio=5 os_prio=0 cpu=4.10ms elapsed=179.90s tid=0x00007f1a10098000 nid=11988 waiting on condition  [0x00007f1a0eef0000]
   java.lang.Thread.State: WAITING (parking)
         at java.util.concurrent.ForkJoinPool.awaitQuiescence(ForkJoinPool.java:2900)
         at java.util.stream.ReferencePipeline.collect(ReferencePipeline.java:686)
         at vn.pay.statement.StatementService.build(StatementService.java:52)

# exec-13..exec-190: TẤT CẢ WAITING tại awaitQuiescence chờ <0x00000000e0a1b2c0>

JNI global refs: 42, weak refs: 0`
    },
    {
      name: 'StatementService.java',
      lang: 'java',
      content: `@Service
@RequiredArgsConstructor
public class StatementService {
    private final TransactionRepository txRepo;
    private final DetailRepository detailRepo;

    public List<StatementLine> build(String accountId, YearMonth ym) {
        List<Transaction> txs = txRepo.findByAccountAndMonth(accountId, ym);
        // BUG: parallelStream + query DB per item -> commonPool worker block I/O
        return txs.parallelStream()
            .map(tx -> {
                Detail d = detailRepo.findByTxId(tx.getId()); // SELECT per item
                return new StatementLine(tx, d);
            })
            .toList(); // awaitQuiescence giữ thread Tomcat
    }
}`
    }
  ],
  questions: [
    'Vì sao 7 worker commonPool bị giữ ở socketRead0 và ảnh hưởng request khác? Dẫn chứng từ dump.',
    'parallelStream có nên dùng cho truy vấn DB per-item không? Vì sao?',
    'Sửa thế nào để không block common pool và giảm tải DB? Nêu trade-off.'
  ],
  hints: [
    'Common pool dùng chung toàn JVM; I/O blocking làm starvation. DB query per item còn gây N+1 và cạn Hikari.',
    'Tomcat thread gọi collect() -> awaitQuiescence -> chờ commonPool xong, giữ thread 20s.',
    'Dùng batch query (IN clause) hoặc executor riêng với concurrency limit; không dùng parallelStream cho I/O.'
  ],
  answer: `**Tóm tắt:** {{transactions.parallelStream()}} chạy trên {{ForkJoinPool.commonPool}} dùng chung toàn JVM. Mỗi item gọi {{detailRepo.findByTxId}} là I/O DB blocking, 7 worker bị giữ ở {{SocketInputStream.socketRead0}}. Tomcat thread gọi {{collect()}} -> {{awaitQuiescence}} park chờ commonPool, giữ thread 20s -> pool exhausted. CPU thấp vì workload I/O-bound.

### Nguyên nhân gốc
Code dùng parallelStream cho truy vấn DB per-item. Common pool parallelism=7, mỗi query 40ms -> throughput lý thuyết ~175 query/s, nhưng nhu cầu 80 req/s * 5000 item = 400k query/s. DB connection pool 20 cũng cạn. ForkJoinPool starvation lan sang mọi tác vụ dùng commonPool.

### Dẫn chứng
- Dump: 7 thread {{ForkJoinPool.commonPool-worker-*}} RUNNABLE tại {{SocketInputStream.socketRead0}} <- {{StatementService.lambda$build$1}} (dòng 48).
- {{http-nio-8080-exec-12}} WAITING tại {{ForkJoinPool.awaitQuiescence}} <- {{StatementService.build}} (dòng 52).
- Metric: Hikari active=20 idle=0 pending=120; CPU 14%.

### Cách sửa
**Ngắn hạn:** đổi {{parallelStream}} thành {{stream}} (sequential) để tránh commonPool; tăng timeout DB. **Dài hạn:** batch query {{WHERE tx_id IN (...)}} một lần, hoặc dùng executor riêng với pool size nhỏ + Semaphore giới hạn concurrency; cache detail. Nếu bắt buộc song song, dùng {{CompletableFuture.supplyAsync(task, dedicatedExecutor)}}.

### Phòng ngừa
- Code review cấm I/O (DB/HTTP) trong parallelStream.
- Alert {{ForkJoinPool.commonPool}} worker state RUNNABLE/blocking.
- Test tải downstream DB chậm.

> Senior tip: parallelStream chỉ an toàn cho CPU-bound thuần. DB query per item là N+1 + starvation cùng lúc.`,
  rubric: [
    'Chỉ ra commonPool worker bị giữ ở DB read (socketRead0) và Tomcat thread chờ awaitQuiescence.',
    'Giải thích parallelStream dùng chung commonPool, I/O blocking gây starvation lan rộng.',
    'Đề xuất batch query và executor riêng, nêu trade-off.',
    'Nêu phòng ngừa code review và monitoring.'
  ],
  tags: ['parallelstream', 'forkjoinpool', 'commonpool', 'database', 'n-plus-one', 'hikaricp', 'statement']
},
{
  id: 'lab-thread-048',
  category: 'thread',
  title: 'Deadlock hai chiều giữa TransferService và RefundService trên monitor Account',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN Wallet** (Spring Boot 3.4, Java 21) có hai luồng: chuyển tiền ({{TransferService.transfer(from,to,amount)}}) và hoàn tiền ({{RefundService.refund(to,from,amount)}}). Cả hai dùng {{synchronized}} trên object {{Account}} lấy từ {{ConcurrentHashMap<AccountId, Object>}}. Transfer khoá from rồi to; Refund khoá to rồi from (theo thứ tự tham số). Lúc **11:20 ngày 01/12/2026**, hai request cùng cặp ví A,B chạy song song: transfer A→B và refund B→A. API treo, CPU ~6%, không exception. Thread dump báo "Found one Java-level deadlock".

**Dữ liệu:** jstack lúc 11:21.`,
  artifacts: [
    {
      name: 'jstack-transfer-refund-deadlock.txt',
      lang: 'text',
      content: `2026-12-01 11:21:04
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"transfer-1" #41 prio=5 os_prio=0 cpu=42.10ms elapsed=120.40s tid=0x00007f2c8c1a1000 nid=0x1001 waiting for monitor entry  [0x00007f2c3d7f6000]
   java.lang.Thread.State: BLOCKED (on object monitor)
         at vn.pay.wallet.TransferService.transfer(TransferService.java:52)
         - waiting to lock <0x000000076ab2d0a0> (a java.lang.Object)
         - locked <0x000000076ab2d8f8> (a java.lang.Object)

"refund-1" #42 prio=5 os_prio=0 cpu=39.80ms elapsed=120.38s tid=0x00007f2c8c1a2000 nid=0x1002 waiting for monitor entry  [0x00007f2c3d8f7000]
   java.lang.Thread.State: BLOCKED (on object monitor)
         at vn.pay.wallet.RefundService.refund(RefundService.java:41)
         - waiting to lock <0x000000076ab2d8f8> (a java.lang.Object)
         - locked <0x000000076ab2d0a0> (a java.lang.Object)

Found one Java-level deadlock:
=============================
"transfer-1":
  waiting to lock monitor 0x00007f2c64004b00 (object 0x000000076ab2d0a0, a java.lang.Object),
  which is held by "refund-1"
"refund-1":
  waiting to lock monitor 0x00007f2c64004a80 (object 0x000000076ab2d8f8, a java.lang.Object),
  which is held by "transfer-1"`
    },
    {
      name: 'TransferService.java',
      lang: 'java',
      content: `@Service
public class TransferService {
    private final ConcurrentMap<String, Object> locks = new ConcurrentHashMap<>();
    private Object lockOf(String id){ return locks.computeIfAbsent(id, k -> new Object()); }

    @Transactional
    public void transfer(String from, String to, long amount) {
        Object fl = lockOf(from), tl = lockOf(to);
        synchronized (fl) { synchronized (tl) { // from -> to
            debit(from, amount); credit(to, amount);
        } }
    }
}

@Service
public class RefundService {
    private final ConcurrentMap<String, Object> locks = new ConcurrentHashMap<>();
    private Object lockOf(String id){ return locks.computeIfAbsent(id, k -> new Object()); }

    @Transactional
    public void refund(String to, String from, long amount) {
        Object tl = lockOf(to), fl = lockOf(from);
        synchronized (tl) { synchronized (fl) { // to -> from (ngược!)
            credit(to, amount); debit(from, amount);
        } }
    }
}`
    }
  ],
  questions: [
    'Vì sao transfer-1 và refund-1 deadlock? Dẫn chứng địa chỉ lock.',
    'Hai service dùng hai ConcurrentHashMap riêng — điều đó có liên quan không?',
    'Sửa thế nào để không deadlock và vẫn nhất quán? Nêu trade-off.'
  ],
  hints: [
    'transfer-1 locked 0x...d8f8 waiting 0x...d0a0; refund-1 locked 0x...d0a0 waiting 0x...d8f8 -> chu trình.',
    'Hai map riêng làm lock object khác nhau, nhưng deadlock vẫn xảy ra vì thứ tự khoá ngược chiều; nên dùng một lock registry chung và lock theo id.',
    'Lock ordering theo id tăng dần; hoặc khoá ở DB (SELECT FOR UPDATE order by id); hoặc optimistic locking.'
  ],
  answer: `**Tóm tắt:** Deadlock AB-BA giữa hai luồng nghiệp vụ ngược chiều. {{transfer-1}} giữ account A (0x...d8f8) chờ account B (0x...d0a0); {{refund-1}} giữ B chờ A. Hai ConcurrentHashMap riêng làm lock object khác nhau nhưng không ngăn deadlock vì thứ tự khoá phụ thuộc chiều giao dịch.

### Nguyên nhân gốc
Transfer khoá from→to, Refund khoá to→from. Khi hai request cùng cặp account chạy đồng thời, mỗi thread giữ một lock và chờ lock còn lại. JVM không phá deadlock tự động.

### Dẫn chứng
- Dump: transfer-1 {{- locked <0x000000076ab2d8f8>}}, {{- waiting to lock <0x000000076ab2d0a0>}}.
- refund-1 {{- locked <0x000000076ab2d0a0>}}, {{- waiting to lock <0x000000076ab2d8f8>}}.
- Mục {{Found one Java-level deadlock}} liệt kê chính xác hai thread và hai monitor.

### Cách sửa
Dùng một lock registry chung và hàm {{lockPair(a,b)}} sắp xếp id trước khi lock:
~~~java
Object first = lockOf(Math.min(a,b));
Object second = lockOf(Math.max(a,b));
synchronized (first) { synchronized (second) { ... } }
~~~
Hoặc đẩy khoá xuống DB: {{SELECT ... FOR UPDATE}} theo thứ tự id. Với đa pod, dùng distributed lock theo cặp id đã sắp hoặc optimistic locking ({{@Version}}) + retry.

### Phòng ngừa
- Code review: mọi chỗ lock hai account phải qua hàm chung, không tự lock theo tham số.
- Test tải hai chiều trên cùng cặp account.
- Alert thread BLOCKED > 60s.

> Senior tip: Lock ordering phải phụ thuộc dữ liệu (id), không phụ thuộc nghiệp vụ (ai chuyển/hoàn). Hai map lock riêng là smell: registry chung + lockPair là chuẩn.`,
  rubric: [
    'Chỉ ra deadlock AB-BA giữa transfer-1 và refund-1, nêu đúng hai địa chỉ lock và chiều giữ/chờ.',
    'Giải thích hai ConcurrentHashMap riêng không ngăn deadlock; thứ tự khoá phụ thuộc chiều giao dịch.',
    'Đề xuất lock ordering theo id hoặc khoá DB/distributed lock/optimistic locking, nêu trade-off.',
    'Nêu phòng ngừa code review và test hai chiều.'
  ],
  tags: ['deadlock', 'synchronized', 'lock-ordering', 'transfer', 'refund', 'monitor', 'wallet']
},
{
  id: 'lab-thread-049',
  category: 'thread',
  title: 'ThreadPoolTaskExecutor queueCapacity gần như vô hạn → pool không bao giờ vượt core, queue phình hàng triệu task → OOM heap',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN Notify** (Spring Boot 3.4, Java 21, 4 vCPU, heap {{--Xmx4g}}, Tomcat 200 thread) gửi thông báo đẩy (push/email/SMS) qua nhà cung cấp ngoài. Team dùng {{@Async}} với một {{ThreadPoolTaskExecutor}} khai báo như sau:

~~~java
@Bean
public ThreadPoolTaskExecutor notifyExecutor() {
    ThreadPoolTaskExecutor ex = new ThreadPoolTaskExecutor();
    ex.setCorePoolSize(8);
    ex.setMaxPoolSize(32);            // đặt max 32, nhưng...
    ex.setQueueCapacity(1_000_000);   // ...queue gần như vô hạn
    ex.setThreadNamePrefix("notif-exec-");
    ex.initialize();
    return ex;
}
~~~

Mỗi task gọi HTTP tới nhà cung cấp ({{~120ms}}). Ngày thường 30 req/s, p99 ~200ms. Lúc **21:00 ngày 27/11/2026** chiến dịch khuyến mãi khiến lượng thông báo vọt lên **5 000 task/s**. Sau khoảng 90 giây, pod báo {{OutOfMemoryError: Java heap space}}, Full GC liên tục chiếm 1-2 giây mỗi lần, API {{/notify/send}} trả 503. CPU pod ~70%, nhà cung cấp ngoài khỏe (p99 130ms), DB rảnh.

**Dữ liệu thu thập:** GC log (JDK 17 unified logging), {{jcmd 1 Thread.print}}, heap histogram {{jcmd 1 GC.class_histogram}} lúc 21:02.`,
  artifacts: [
    {
      name: 'gc-notify-2026-11-27.log',
      lang: 'text',
      content: `[2026-11-27T21:00:45.123+0700][info][gc] GC(0) Pause Young (Normal) (G1 Evacuation Pause) 1024M->820M(4096M) 45.231ms
[2026-11-27T21:00:58.640+0700][info][gc] GC(12) Pause Young (Normal) (G1 Evacuation Pause) 2210M->1980M(4096M) 88.104ms
[2026-11-27T21:01:20.512+0700][info][gc] GC(31) Pause Young (Normal) (G1 Evacuation Pause) 3100M->2890M(4096M) 120.55ms
[2026-11-27T21:01:55.001+0700][info][gc] GC(48) Pause Young (Normal) (G1 Evacuation Pause) 3600M->3500M(4096M) 210.44ms
[2026-11-27T21:02:08.300+0700][info][gc] GC(61) Pause Full (Allocation Failure) 3902M->3903M(4096M) 1203.44ms
[2026-11-27T21:02:09.600+0700][info][gc] GC(62) Pause Full (Allocation Failure) 3903M->3904M(4096M) 1250.10ms
[2026-11-27T21:02:10.900+0700][erro][gc] GC(63) Pause Full (Allocation Failure) 3904M->3904M(4096M) 1301.22ms
[2026-11-27T21:02:11.050+0700][info][gc] GC(63) Using 8 workers
[2026-11-27T21:02:11.200+0700][info][gc] Memory: Heap 3904M/4096M, Metaspace 180M
java.lang.OutOfMemoryError: Java heap space
    at java.base/java.util.concurrent.LinkedBlockingQueue.offer(LinkedBlockingQueue.java:416)
    at java.base/java.util.concurrent.ThreadPoolExecutor.execute(ThreadPoolExecutor.java:1371)
    at org.springframework.core.task.TaskExecutorBuilder$ManagedTaskExecutor.execute(TaskExecutorBuilder.java:210)`
    },
    {
      name: 'jstack-notify-21-02.txt',
      lang: 'text',
      content: `2026-11-27 21:02:12
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"notif-exec-1" #45 daemon prio=5 os_prio=0 cpu=8120.44ms elapsed=95.10s tid=0x00007f4a901a1000 nid=0x1001 runnable  [0x00007f4a8f7f6000]
   java.lang.Thread.State: RUNNABLE
        at java.net.SocketOutputStream.socketWrite0(java.base@21.0.4/Native Method)
        at org.apache.hc.core5.http.impl.io.SessionOutputBufferImpl.writeLine(SessionOutputBufferImpl.java:140)
        at vn.pay.notify.ProviderClient.send(ProviderClient.java:38)
        at vn.pay.notify.NotificationService.lambda$send$0(NotificationService.java:22)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(ThreadPoolExecutor.java:1144)
        at java.util.concurrent.ThreadPoolExecutor$Worker.run(ThreadPoolExecutor.java:642)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

"notif-exec-2" #46 daemon prio=5 os_prio=0 cpu=7990.10ms elapsed=95.08s tid=0x00007f4a901f4800 nid=0x1002 runnable  [0x00007f4a8f6f5000]
   java.lang.Thread.State: RUNNABLE
        at java.net.SocketOutputStream.socketWrite0(java.base@21.0.4/Native Method)
        at vn.pay.notify.ProviderClient.send(ProviderClient.java:38)
        at vn.pay.notify.NotificationService.lambda$send$0(NotificationService.java:22)

... notif-exec-3 den notif-exec-8: TAT CA RUNNABLE tai socketWrite0 (dang gui HTTP) ...

# CHI CO 8 thread notif-exec-* (core=8). KHONG co notif-exec-9..32 du maxPoolSize=32.
# Ghi chu on-call: queue executor ~ 3.2 trieu task (xem heap histogram), heap 3904M/4096M.

"http-nio-8080-exec-12" #30 daemon prio=5 os_prio=0 cpu=4.10ms elapsed=95.00s tid=0x00007f4a10098000 nid=0x2001 waiting on condition  [0x00007f4a8b0f6000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        at java.util.concurrent.LinkedTransferQueue$DualNode.await(java.base@21.0.4/LinkedTransferQueue.java:458)
        at java.util.concurrent.LinkedTransferQueue.xSync(LinkedTransferQueue.java:194)
        at java.util.concurrent.LinkedTransferQueue.get(LinkedTransferQueue.java:231)
        at org.apache.tomcat.util.threads.TaskQueue.take(TaskQueue.java:48)
        at java.util.concurrent.ThreadPoolExecutor.getTask(ThreadPoolExecutor.java:1075)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(ThreadPoolExecutor.java:1140)
        at org.apache.tomcat.util.threads.ThreadPoolExecutor.runWorker(ThreadPoolExecutor.java:736)

# http-nio-8080-exec-*: da so IDLE (WAITING tren TaskQueue.take) -> Tomcat khong phai nut that.
# Worker submit @Async roi tra ve ngay; tac vu xep hang trong executor, khong chan Tomcat.`
    },
    {
      name: 'heap-histogram-21-02.txt',
      lang: 'text',
      content: `num     #instances         #bytes  class name (module)
-------------------------------------------------------
  1:       3241887      103740384  java.util.concurrent.LinkedBlockingQueue$Node (java.base@21.0.4)
  2:       3241887      103740384  vn.pay.notify.NotificationTask (app)
  3:       3241887       51870192  [B (java.base@21.0.4)
  4:       3241887       25935096  [Ljava.lang.String; (java.base@21.0.4)
  5:             8            640  java.util.concurrent.ThreadPoolExecutor$Worker (java.base@21.0.4)
  6:            32           1536  [Ljava.util.concurrent.ThreadPoolExecutor$Worker; (java.base@21.0.4)
-------------------------------------------------------
Tong: ~ 290 MB chi rieng cho 3.24 trieu Node + NotificationTask chua ke payload.
So worker that su chay = 8 (num 5), mang worker chua 32 o cho trong (num 6).`
    },
    {
      name: 'NotificationService.java',
      lang: 'java',
      content: `@Service
@RequiredArgsConstructor
public class NotificationService {
    private final ProviderClient provider;
    private final TaskExecutor notifyExecutor;   // ThreadPoolTaskExecutor (core=8, max=32, queue=1_000_000)

    @Async("notifyExecutor")
    public void send(NotificationTask task) {    // chay tren notif-exec-*
        provider.send(task);                     // HTTP ~120ms
    }

    public void sendBatch(List<NotificationTask> tasks) {
        for (NotificationTask t : tasks) {
            send(t);   // submit vao executor roi tra ve ngay -> caller khong bi chan
        }
    }
}`
    }
  ],
  questions: [
    'Vì sao executor chỉ có 8 thread {{notif-exec-1..8}} dù {{maxPoolSize=32}}? Giải thích theo đúng thuật toán {{ThreadPoolExecutor.execute}} (core → queue.offer → max → reject).',
    'Vì sao lỗi là {{OutOfMemoryError: Java heap space}} chứ không phải {{unable to create new native thread}}? Dẫn chứng từ histogram.',
    'Sửa thế nào (ngắn hạn + dài hạn)? So sánh {{queueCapacity}} hữu hạn + {{CallerRunsPolicy}} với {{AbortPolicy}} + trả 503 backpressure; nêu trade-off mất task và giữ task.'
  ],
  hints: [
    'ThreadPoolExecutor chỉ tạo thread mới tới {{maxPoolSize}} KHI {{queue.offer()}} thất bại (queue đầy). Queue gần vô hạn → offer luôn thành công → không bao giờ chạm max → chỉ 8 core thread chạy, 5 000 task/s dồn vào queue.',
    'Mỗi {{NotificationTask}} giữ tham chiếu payload; 3.24 triệu Node + Task trong {{LinkedBlockingQueue}} làm cạn heap → OOM. Đây là anti-pattern "unbounded queue".',
    'Nhà cung cấp khỏe (p99 130ms) loại trừ nguyên nhân downstream; DB rảnh loại trừ Hikari; Tomcat exec idle loại trừ thread chặn. Nút thắt là backpressure của executor.'
  ],
  answer: `**Tóm tắt:** {{ThreadPoolTaskExecutor}} cấu hình {{corePoolSize=8}}, {{maxPoolSize=32}} nhưng {{queueCapacity=1_000_000}} (gần như vô hạn). Theo thuật toán {{ThreadPoolExecutor.execute}}, thread mới chỉ được tạo tới {{maxPoolSize}} **khi queue đã đầy**; vì queue gần như không bao giờ đầy, pool **không bao giờ vượt 8 thread**. Khi tải vọt lên 5 000 task/s, 8 worker không theo kịp, hàng triệu {{NotificationTask}} dồn vào {{LinkedBlockingQueue}} → heap cạn → {{OutOfMemoryError: Java heap space}} và Full GC liên tục.

### Nguyên nhân gốc

~~~java
ex.setCorePoolSize(8);
ex.setMaxPoolSize(32);            // vô nghĩa khi queue không đầy
ex.setQueueCapacity(1_000_000);   // GỐC RỄ: queue gần vô hạn
~~~

Thuật toán {{ThreadPoolExecutor.execute}} (đơn giản hoá):
1. Nếu số thread đang chạy < {{corePoolSize}} → tạo thread mới (tới 8).
2. Ngược lại, thử {{queue.offer(task)}}. Nếu **thành công** → task nằm trong queue, **không** tạo thread mới.
3. Chỉ khi {{offer}} **thất bại** (queue đầy) và số thread < {{maxPoolSize}} → mới tạo thread mới (tới 32).
4. Nếu queue đầy và đã chạm max → {{RejectedExecutionException}}.

Với {{queueCapacity=1_000_000}}, bước 2 gần như luôn thành công → bước 3 không bao giờ chạy → pool đứng yên ở 8 thread. Đây là lý do kinh điển: **"queue không giới hạn thì maxPoolSize vô dụng"**.

### Dẫn chứng

1. **Chỉ 8 worker**: jstack có {{notif-exec-1..8}} {{RUNNABLE}} tại {{SocketOutputStream.socketWrite0}} (đang gửi HTTP), **không có** {{notif-exec-9..32}}. Histogram: {{ThreadPoolExecutor$Worker}} instance = 8 (num 5), mảng worker 32 ô nhưng phần lớn trống (num 6).
2. **Heap cạn vì queue**: histogram {{LinkedBlockingQueue$Node}} = 3 241 887 instance, {{NotificationTask}} = 3 241 887, payload {{[B}} = 3 241 887 → ~290 MB chỉ riêng queue.
3. **GC log**: {{Pause Full (Allocation Failure)}} lặp lại 3902M→3904M(4096M) ~1.2-1.3s, kết thúc bằng {{java.lang.OutOfMemoryError: Java heap space}} tại {{LinkedBlockingQueue.offer}}.
4. **Tomcat không phải nút thắt**: {{http-nio-8080-exec-12}} {{WAITING}} tại {{TaskQueue.take}} (idle) — caller submit {{@Async}} rồi trả về ngay.

### Cách sửa

**Ngắn hạn (giảm thiệt hại ngay):**
- Đặt {{queueCapacity}} **hữu hạn** (ví dụ 200-500) để pool có cơ hội chạm {{maxPoolSize}}.
- Đặt {{setRejectedExecutionHandler(new ThreadPoolExecutor.CallerRunsPolicy())}} → khi queue đầy, thread gọi (Tomcat) tự chạy task → tạo backpressure tự nhiên, không OOM.
- Giảm {{setQueueCapacity}} và thêm {{setKeepAliveSeconds}} để thread dư được thu hồi.

**Dài hạn (root cause fix):**

~~~java
@Bean
public ThreadPoolTaskExecutor notifyExecutor() {
    ThreadPoolTaskExecutor ex = new ThreadPoolTaskExecutor();
    ex.setCorePoolSize(8);
    ex.setMaxPoolSize(32);
    ex.setQueueCapacity(500);                       // HỮU HẠN
    ex.setRejectedExecutionHandler(
        new ThreadPoolExecutor.AbortPolicy());      // ném lỗi -> controller trả 503
    ex.setThreadNamePrefix("notif-exec-");
    ex.initialize();
    return ex;
}
~~~

- Với hàng loạt (5 000 task/s) → **không** dùng executor trong process: đẩy vào **Kafka topic**, consumer pool có bound + theo dõi độ trễ (lag), hoặc dùng hàng đợi có kiểm soát (SQS) với rate limit.
- Tách loại thông báo (push/email/SMS) sang executor riêng để một loại chậm không làm cạn loại khác (bulkhead).

**So sánh:**

| Cách | Khi queue đầy | Mất task? | Ghi chú |
|---|---|---|---|
| queue vô hạn (hiện tại) | không bao giờ đầy | Không mất nhưng OOM | maxPoolSize vô dụng |
| queue hữu hạn + CallerRuns | caller tự chạy | Không mất, chậm lại | backpressure, p99 tăng |
| queue hữu hạn + Abort | ném, trả 503 | Có (chủ động từ chối) | bảo vệ hệ thống |
| Kafka/SQS | lag tăng | Không (giữ trong broker) | thêm hạ tầng |

### Phòng ngừa

- **Code review**: CẤM {{queueCapacity}} vô hạn/rất lớn trên {{ThreadPoolTaskExecutor}}. Bắt buộc đặt {{maxPoolSize}} + queue hữu hạn + rejected handler rõ ràng.
- **Static analysis**: rule cảnh báo {{setQueueCapacity(Integer.MAX_VALUE)}} hoặc không set queue mà set maxPoolSize.
- **Load test**: bơm 5 000 task/s, đo {{executor.getQueue().size()}}, {{getActiveCount()}}, heap. Phải thấy pool scale tới max và queue không vượt bound.
- **Observability**: metric {{executor_queue_remaining}}, {{executor_active}}, {{executor_pool_size}}, {{executor_rejected_total}}. Alert khi queue > 80% hoặc rejected > 0.
- **Architecture**: khối lượng lớn → messaging (Kafka/SQS) thay vì @Async in-process.

> Senior tip: "maxPoolSize cao" không bảo vệ bạn nếu queue không giới hạn — ThreadPoolExecutor chỉ scale khi queue đầy. Quy tắc: **queue hữu hạn + rejected policy rõ ràng** là bắt buộc; CallerRuns biến quá tải thành chậm dần (an toàn), Abort biến quá tải thành 503 (chủ động). Với 5 000 task/s, đừng dùng @Async trong process — dùng hàng đợi bên ngoài (Kafka/SQS) để có thể mở rộng consumer độc lập.`,
  rubric: [
    'Chỉ ra đúng: queueCapacity gần vô hạn → pool không bao giờ vượt core (8 thread) dù maxPoolSize=32, theo thuật toán execute (core → queue.offer → max → reject).',
    'Giải thích OOM heap (không phải native thread): 3.24 triệu Node + NotificationTask trong LinkedBlockingQueue làm cạn 4GB heap; trích histogram và GC log Full GC 1.2s + OutOfMemoryError tại LinkedBlockingQueue.offer.',
    'Trích dẫn artifact: jstack notif-exec-1..8 RUNNABLE socketWrite0, KHÔNG có notif-exec-9..32; http-nio idle tại TaskQueue.take; histogram Node=3 241 887, Worker=8.',
    'Đề xuất sửa: queue hữu hạn + CallerRunsPolicy (backpressure) hoặc AbortPolicy + 503; dài hạn Kafka/SQS; nêu trade-off bảng mất task vs giữ task.',
    'Phòng ngừa: code review cấm queue vô hạn, static analysis, load test 5 000 task/s, metric queue_remaining/active/rejected.'
  ],
  tags: ['thread-pool', 'ThreadPoolTaskExecutor', 'queue-capacity', 'backpressure', 'OutOfMemoryError', 'LinkedBlockingQueue', 'CallerRunsPolicy', 'AbortPolicy', 'async', 'spring-boot']
},
{
  id: 'lab-thread-050',
  category: 'thread',
  title: 'Bulkhead Semaphore không release trong finally khi provider timeout → permit rò rỉ, sau vài giờ acquire() chờ mãi, request treo dù downstream khỏe',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN Gateway** (Spring Boot 3.4, Java 21, Tomcat 200 thread) gọi cổng thanh toán ngoài qua {{PaymentClient}}. Để một nhà cung cấp chậm không làm cạn thread Tomcat, team dùng {{Semaphore(20)}} làm **bulkhead**: mỗi request phải {{acquire()}} 1 permit trước khi gọi, xong {{release()}}. Code:

~~~java
@Component
public class PaymentClient {
    private final Semaphore bulkhead = new Semaphore(20);
    private final RestClient http;   // connect 1s, read 3s

    public PayResult charge(Order order) {
        try {
            bulkhead.acquire();                 // lấy 1 permit
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException(e);
        }
        // BUG: KHÔNG có finally -> nếu dòng dưới ném exception, permit KHÔNG được trả
        return http.post().uri("/charge").body(order)
                   .retrieve().body(PayResult.class);
    }
}
~~~

Ngày thường p99 ~150ms. Từ **08:00 ngày 29/11/2026**, nhà cung cấp thỉnh thoảng timeout (3s) → {{RestClientException}}. Sau khoảng 4 giờ, {{/pay/charge}} ngày càng nhiều request treo rồi 504, **dù nhà cung cấp đã trở lại bình thường** (p99 90ms). Thread dump lúc 12:10: hàng trăm {{http-nio-8080-exec-*}} {{WAITING (parking)}} tại {{Semaphore.acquire}}; **không thread nào** thực sự đang gọi HTTP provider. Metric: {{semaphore.available_permits=0}}, {{pending=180}}. Log không có exception mới (chỉ các timeout cũ lúc sáng).

**Dữ liệu thu thập:** jstack lúc 12:10, metric Micrometer, đoạn code {{PaymentClient}}, log nhà cung cấp.`,
  artifacts: [
    {
      name: 'jstack-gateway-12-10.txt',
      lang: 'text',
      content: `2026-11-29 12:10:05
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"http-nio-8080-exec-41" #179 daemon prio=5 os_prio=0 cpu=120.44ms elapsed=14210.10s tid=0x00007fb0a91e4000 nid=0x1401 waiting on condition  [0x00007fb03affd000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        at java.util.concurrent.locks.LockSupport.park(java.base@21.0.4/LockSupport.java:371)
        at java.util.concurrent.Semaphore.acquire(java.base@21.0.4/Semaphore.java:318)
        at vn.pay.gateway.PaymentClient.charge(PaymentClient.java:22)
        at vn.pay.gateway.CheckoutController.charge(CheckoutController.java:48)
        ... (spring dispatch) ...

"http-nio-8080-exec-97" #235 daemon prio=5 os_prio=0 cpu=98.20ms elapsed=14209.80s tid=0x00007fb0a9372000 nid=0x1501 waiting on condition  [0x00007fb0372fc000]
   java.lang.Thread.State: WAITING (parking)
        ... (giống exec-41, park tai Semaphore.acquire) ...
        at vn.pay.gateway.CheckoutController.charge(CheckoutController.java:48)

... (exec-12 den exec-200: TAT CA WAITING (parking) tai Semaphore.acquire) ...

# KHONG co thread nao RUNNABLE tai SocketInputStream.socketRead0 -> KHONG ai dang goi provider.
# semaphore.available_permits = 0, pending = 180 (xem metric).
# Ghi chu on-call: 20 permit da bi giu vinh vien boi cac request da chet tu sang.`
    },
    {
      name: 'PaymentClient.java',
      lang: 'java',
      content: `package vn.pay.gateway;

import java.util.concurrent.Semaphore;
import org.springframework.web.client.RestClient;

@Component
public class PaymentClient {
    private final Semaphore bulkhead = new Semaphore(20);
    private final RestClient http;   // connect 1s, read 3s

    public PayResult charge(Order order) {
        try {
            bulkhead.acquire();                 // (1) lay permit
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException(e);
        }
        // (2) BUG: khong co try/finally. Neu http... ném RestClientException (timeout 3s)
        //     thi dong duoi KHONG chay -> permit KHONG bao gio duoc tra.
        return http.post().uri("/charge").body(order)
                   .retrieve().body(PayResult.class);
        // (3) Khong co bulkhead.release() o bat ky dau.
    }
}`
    },
    {
      name: 'metrics-gateway-12-10.txt',
      lang: 'text',
      content: `# /actuator/metrics (Micrometer)
semaphore.available_permits{tag.bulkhead="payment"}   0.0
semaphore.pending_threads{tag.bulkhead="payment"}     180
semaphore.permits_total{tag.bulkhead="payment"}       20
http_server_requests_seconds_count{uri="/pay/charge",status="200"}   12044
http_server_requests_seconds_count{uri="/pay/charge",status="504"}   318
http_server_requests_seconds_max{uri="/pay/charge"}                  30.0
# Do tu phia gateway (RestClient):
payment_provider_p99_seconds    0.090
payment_provider_timeout_total  20
# Tomcat:
tomcat_threads_busy   190
tomcat_threads_config_max  200`
    },
    {
      name: 'provider-2026-11-29.log',
      lang: 'text',
      content: `2026-11-29 08:14:31 INFO  [provider] charge ok order=ORD-77001 latency=91ms
2026-11-29 08:14:33 WARN  [provider] slow charge order=ORD-77120 latency=3001ms (client timeout)
2026-11-29 08:15:02 WARN  [provider] slow charge order=ORD-77455 latency=2998ms (client timeout)
2026-11-29 08:41:10 WARN  [provider] slow charge order=ORD-79002 latency=3002ms (client timeout)
2026-11-29 11:58:44 INFO  [provider] charge ok order=ORD-88390 latency=88ms
2026-11-29 12:10:01 INFO  [provider] charge ok order=ORD-88421 latency=88ms
2026-11-29 12:10:02 INFO  [provider] charge ok order=ORD-88422 latency=91ms
2026-11-29 12:10:03 INFO  [provider] charge ok order=ORD-88423 latency=90ms
# Nha cung cap HOAN TOAN BINH THUONG tu 11:58 (p99 90ms). Khong con timeout moi.`
    }
  ],
  questions: [
    'Vì sao permit rò rỉ? Trace đúng nhánh exception ({{RestClientException}} khi timeout 3s) và chỉ ra {{release()}} bị bỏ qua.',
    'Vì sao nhà cung cấp đã khỏe (p99 90ms) mà gateway vẫn treo? 20 permit bị ai giữ, và {{acquire()}} không timeout gây hậu quả gì?',
    'Sửa thế nào: (a) {{try/finally}} {{release}}, (b) {{tryAcquire(timeout)}} + trả 503 khi hết permit, (c) dùng thư viện resilience (Resilience4j Bulkhead). Nêu trade-off.'
  ],
  hints: [
    'Mỗi lần provider timeout ném {{RestClientException}}, dòng {{return}} không chạy, {{release()}} không bao giờ được gọi → mất 1 permit. 20 lần timeout rải rác trong 4 giờ → cạn sạch 20 permit.',
    'jstack: http-nio {{WAITING}} tại {{Semaphore.acquire}} (không phải {{socketRead0}}) → không ai đang gọi provider → provider khỏe là đúng; nút thắt là bulkhead cạn, không phải downstream.',
    '{{acquire()}} không timeout → chờ vĩnh viễn; nên dùng {{tryAcquire(2, SECONDS)}} và trả 503 khi hết permit, kết hợp {{finally}} để luôn trả permit.'
  ],
  answer: `**Tóm tắt:** {{PaymentClient}} dùng {{Semaphore(20)}} làm bulkhead nhưng gọi {{bulkhead.release()}} ở cuối method, **không** trong {{finally}}. Khi nhà cung cấp timeout (3s) ném {{RestClientException}}, dòng {{return}} không chạy → {{release()}} bị bỏ qua → **permit rò rỉ**. Sau 4 giờ, 20 permit bị giữ vĩnh viễn bởi các request đã chết; {{acquire()}} (không timeout) làm mọi request sau đó {{WAITING}} chờ mãi → 504, dù nhà cung cấp đã khỏe.

### Nguyên nhân gốc

~~~java
bulkhead.acquire();                 // lấy permit
return http.post()...retrieve()...; // ném RestClientException khi timeout
// KHÔNG có finally -> permit không được trả
~~~

Chuỗi sự kiện:
1. 08:14, 08:15, 08:41... nhà cung cấp timeout 3s → {{RestClientException}}.
2. Mỗi exception làm {{return}} không chạy → {{release()}} không gọi → 1 permit mất.
3. Sau ~20 lần timeout rải rác → {{availablePermits=0}}.
4. Từ đó, mọi request {{charge}} đều {{acquire()}} trên semaphore 0 permit → {{WAITING (parking)}} vĩnh viễn (không timeout).
5. Tomcat thread cạn (190/200 busy) → health check fail → 504.

Điểm mấu chốt: **tài nguyên (permit) phải được trả trong {{finally}}**, vì {{finally}} chạy cả khi có exception. Đây là lỗi kinh điển khi dùng {{Semaphore}}/{{Lock}}/{{Connection}} thủ công.

### Dẫn chứng

1. **Không ai gọi provider**: jstack {{http-nio-8080-exec-41/97}} {{WAITING (parking)}} tại {{Semaphore.acquire}} ← {{PaymentClient.charge:22}}. Không có thread nào {{RUNNABLE}} tại {{SocketInputStream.socketRead0}} → provider không bị gọi.
2. **Semaphore cạn**: metric {{semaphore.available_permits=0}}, {{pending=180}}, {{permits_total=20}}.
3. **Provider khỏe**: log provider từ 11:58 p99 90ms, không còn timeout mới; metric {{payment_provider_p99_seconds=0.090}}, {{payment_provider_timeout_total=20}} (20 lần timeout cũ).
4. **Tomcat cạn**: {{tomcat_threads_busy=190}}/{{config_max=200}}.

### Cách sửa

**Ngắn hạn (hotfix):** thêm {{finally}} để luôn trả permit:

~~~java
public PayResult charge(Order order) {
    try {
        bulkhead.acquire();
    } catch (InterruptedException e) {
        Thread.currentThread().interrupt();
        throw new IllegalStateException(e);
    }
    try {
        return http.post().uri("/charge").body(order)
                   .retrieve().body(PayResult.class);
    } finally {
        bulkhead.release();   // LUÔN trả permit, kể cả khi exception
    }
}
~~~

**Dài hạn (root cause fix):**

1. Dùng {{tryAcquire(timeout)}} để không chờ vĩnh viễn, và trả 503 khi hết permit:

~~~java
public PayResult charge(Order order) {
    boolean ok;
    try { ok = bulkhead.tryAcquire(2, TimeUnit.SECONDS); }
    catch (InterruptedException e) { Thread.currentThread().interrupt(); throw new IllegalStateException(e); }
    if (!ok) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "bulkhead full");
    try {
        return http.post().uri("/charge").body(order).retrieve().body(PayResult.class);
    } finally {
        bulkhead.release();
    }
}
~~~

2. Dùng **Resilience4j {{Bulkhead}}** (hoặc {{SemaphoreBulkhead}}) — thư viện tự quản lý acquire/release trong {{try/finally}}, có metric {{availableConcurrentCalls}}.
3. Đặt timeout ngắn cho RestClient (connect 1s, read 2s) để permit không bị giữ lâu.

**So sánh:**

| Cách | Chờ khi hết permit | Trả 503? | Ghi chú |
|---|---|---|---|
| acquire() không timeout (hiện tại) | vĩnh viễn | Không | treo, rò rỉ nếu thiếu finally |
| tryAcquire(timeout) + finally | tối đa timeout | Có | backpressure rõ ràng |
| Resilience4j Bulkhead | theo cấu hình | Có | có metric, tự release |

### Phòng ngừa

- **Code review**: MỌI {{acquire()}}/{{lock()}}/{{getConnection()}} phải có {{release()}}/{{unlock()}}/{{close()}} trong {{finally}} (hoặc try-with-resources). CẤM {{release()}} ở cuối method không có {{finally}}.
- **Static analysis**: SpotBugs {{UL_UNRELEASED_LOCK}}, Error Prone {{Semaphore}} rule; PMD {{LockResource}} / {{CloseResource}}.
- **Load test**: inject timeout 3s từ provider (toxiproxy), chạy 30 phút, kiểm {{available_permits}} không giảm dần.
- **Observability**: metric {{semaphore.available_permits}}, {{semaphore.pending_threads}}. Alert khi {{available_permits}} < 20% hoặc {{pending}} > 0 kéo dài.
- **Architecture**: dùng thư viện resilience (Resilience4j) thay vì tự viết bulkhead bằng Semaphore.

> Senior tip: Bulkhead là "hàng rào" bảo vệ, nhưng hàng rào tự hỏng nếu không đóng cổng sau khi xe qua. {{Semaphore}}/{{Lock}} phải luôn release trong {{finally}}. Với bulkhead, đừng dùng {{acquire()}} trần (chờ vĩnh viễn) — dùng {{tryAcquire(timeout)}} để quá tải biến thành 503 có kiểm soát thay vì treo cả pod. Và nhớ: nếu downstream đã khỏe mà hệ thống vẫn treo, hãy nghi ngờ **rò rỉ tài nguyên cục bộ** (permit, connection, lock) chứ không phải downstream.`,
  rubric: [
    'Chỉ ra đúng: release() không trong finally → khi RestClientException (timeout 3s) thì permit không trả → rò rỉ; 20 lần timeout làm cạn 20 permit.',
    'Giải thích vì sao provider khỏe mà gateway treo: 20 permit bị giữ vĩnh viễn, acquire() không timeout → http-nio WAITING tại Semaphore.acquire; trích jstack (không có socketRead0) và metric available_permits=0 pending=180.',
    'Trích dẫn artifact: jstack exec-41 WAITING Semaphore.acquire ← PaymentClient.charge:22; metric available_permits=0, pending=180, provider_p99=0.090; log provider p99 90ms không timeout mới.',
    'Đề xuất sửa: try/finally release; tryAcquire(timeout)+503; Resilience4j Bulkhead; nêu trade-off bảng.',
    'Phòng ngừa: code review cấm acquire không finally, static analysis UL_UNRELEASED_LOCK, load test inject timeout, metric available_permits/pending.'
  ],
  tags: ['semaphore', 'bulkhead', 'permit-leak', 'resource-leak', 'finally', 'tryAcquire', 'thread-starvation', 'resilience4j', 'timeout', 'payment']
}
,
{
  id: 'lab-thread-051',
  category: 'thread',
  title: 'ThreadLocal không remove trong executor: context rò rỉ giữa request, heap tăng dần gây OOM',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN Notify** (Spring Boot 3.2, Java 21, 4 pod, ThreadPoolTaskExecutor core=16 max=32) gửi thông báo đẩy qua nhà cung cấp ngoài. Team dùng {{ThreadLocal<String> requestIdHolder}} để truyền requestId qua chuỗi xử lý async để log MDC. Mỗi request gọi {{requestIdHolder.set(requestId)}} ở đầu filter, rồi các service @Async đọc {{requestIdHolder.get()}} ghi vào log. **Không bao giờ gọi {{requestIdHolder.remove()}}**.

**Triệu chứng:** Sau 6-8 giờ chạy, heap pod tăng từ 1.2GB lên 3.8GB (Xmx=4GB), Full GC lặp lại mỗi 1-2 giây, sau đó {{OutOfMemoryError: Java heap space}}. Cùng lúc, log thông báo của request B lại chứa requestId của request A (context rò rỉ). Restart pod hồi phục nhưng sự cố tái diễn sau cùng khoảng thời gian.

**Dữ liệu thu thập:** heap histogram (jcmd GC.class_histogram) lúc heap 3.5GB, GC log JDK 21, log ứng dụng có requestId, đoạn code filter.`,
  artifacts: [
    {
      name: 'heap-histogram-notify.txt',
      lang: 'text',
      content: `2026-12-01 14:30:00
jcmd 1 GC.class_histogram

num     #instances         #bytes  class name
----------------------------------------------
  1:     12450000      597600000  java.util.concurrent.ThreadLocal$ThreadLocalMap$Entry
  2:     12450000      498000000  java.lang.String
  3:      8320000      332800000  vn.pay.notify.RequestContext
  4:           16             640  java.util.concurrent.ThreadPoolExecutor$Worker

ThreadLocal$ThreadLocalMap$Entry chiếm 597MB trong tổng 4GB heap. Mỗi entry là một requestId chưa remove từ ThreadLocal của 16 core thread, tích lũy qua hàng triệu request.`
    },
    {
      name: 'gc-notify-oom.log',
      lang: 'text',
      content: `[2026-12-01T14:29:45.123+0700][info][gc] GC(120) Pause Young (Normal) (G1 Evacuation Pause) 2800M->2600M(4096M) 150.231ms
[2026-12-01T14:29:58.640+0700][info][gc] GC(145) Pause Young (Normal) (G1 Evacuation Pause) 3400M->3200M(4096M) 210.104ms
[2026-12-01T14:30:20.512+0700][info][gc] GC(168) Pause Full (Allocation Failure) 3900M->3902M(4096M) 1300.44ms
[2026-12-01T14:30:22.000+0700][erro][gc] GC(169) Pause Full (Allocation Failure) 3902M->3903M(4096M) 1400.10ms
java.lang.OutOfMemoryError: Java heap space
    at java.base/java.lang.ThreadLocal$ThreadLocalMap.set(ThreadLocal.java:630)
    at java.base/java.lang.ThreadLocal.set(ThreadLocal.java:141)
    at vn.pay.notify.filter.RequestIdFilter.doFilter(RequestIdFilter.java:13)`
    },
    {
      name: 'notify-context-log.txt',
      lang: 'text',
      content: `2026-12-01 14:28:01.123 [notif-exec-3] INFO  vn.pay.notify.NotificationService - [req-1001] gửi thông báo thành công
2026-12-01 14:28:01.456 [notif-exec-7] INFO  vn.pay.notify.NotificationService - [req-1001] gọi nhà cung cấp OK
2026-12-01 14:28:02.001 [notif-exec-2] INFO  vn.pay.notify.NotificationService - [req-1002] bắt đầu xử lý
2026-12-01 14:28:02.345 [notif-exec-2] INFO  vn.pay.notify.NotificationService - [req-1001] <-- LỖI: requestId req-1001 xuất hiện trong xử lý req-1002 (context rò rỉ)
2026-12-01 14:28:03.100 [notif-exec-5] INFO  vn.pay.notify.NotificationService - [req-1003] bắt đầu xử lý
2026-12-01 14:28:03.440 [notif-exec-5] INFO  vn.pay.notify.NotificationService - [req-1002] <-- LỖI: requestId req-1002 xuất hiện trong xử lý req-1003`
    },
    {
      name: 'RequestIdFilter.java',
      lang: 'java',
      content: `package vn.pay.notify.filter;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.*;

public class RequestIdFilter implements Filter {
    private static final ThreadLocal<String> requestIdHolder = new ThreadLocal<>();

    public static String getRequestId() {
        return requestIdHolder.get();
    }

    @Override
    public void doFilter(ServletRequest req, ServletResponse res, FilterChain chain) {
        String requestId = ((HttpServletRequest) req).getHeader("X-Request-Id");
        requestIdHolder.set(requestId);  // BUG: không remove sau khi xong
        try {
            chain.doFilter(req, res);
        } finally {
            // THIẾU: requestIdHolder.remove();
        }
    }
}`
    }
  ],
  questions: [
    'Vì sao heap tăng dần dù requestId chỉ là chuỗi ngắn? ThreadLocal của 16 core thread chứa gì sau hàng triệu request?',
    'Tại sao log của request B lại chứa requestId của request A? Chain nhân quả từ ThreadLocal tái sử dụng đến context rò rỉ.',
    'Sửa thế nào để không rò rỉ context và không làm tăng heap? So sánh remove() trong finally vs truyền requestId qua tham số.'
  ],
  hints: [
    'ThreadPoolTaskExecutor core=16 có 16 thread sống dài, được tái sử dụng cho mọi request. Mỗi request set một giá trị mới vào ThreadLocalMap của thread đó, giá trị cũ không bị xoá -> ThreadLocalMap của thread tích lũy.',
    'Khi thread notif-exec-2 xong req-1001 rồi tiếp nhận req-1002, nếu code chỉ set khi requestId != null thì giá trị req-1001 còn dẫn -> req-1002 đọc được req-1001.',
    'ThreadLocal.remove() phải gọi trong finally để đảm bảo luôn thực thi dù có exception. Hoặc tốt hơn: không dùng ThreadLocal, truyền requestId rõ ràng qua tham số method.'
  ],
  answer: `**Tóm tắt:** {{ThreadLocal<String> requestIdHolder}} được set ở đầu mỗi request nhưng **không bao giờ remove**. ThreadPoolTaskExecutor core=16 có 16 thread sống dài và tái sử dụng. Mỗi request set giá trị mới vào ThreadLocalMap của thread đó, giá trị cũ không bị xoá -> ThreadLocalMap của từng thread tích lũy hàng triệu entry -> heap tăng dần -> OOM. Đồng thời, khi thread cũ tiếp nhận request mới, giá trị ThreadLocal cũ còn dẫn -> context (requestId) của request trước rò rỉ vào request sau.

### Nguyên nhân gốc

~~~java
// RequestIdFilter.java
requestIdHolder.set(requestId);  // set ở đầu
try {
    chain.doFilter(req, res);
} finally {
    // THIẾU requestIdHolder.remove();  <-- GỐC RỄ
}
~~~

ThreadLocal trong Java lưu giá trị trên **mỗi thread riêng biệt** (ThreadLocalMap trong đối tượng Thread). ThreadPoolTaskExecutor core threads không bị hủy sau mỗi task, chúng được tái sử dụng. Vì không gọi remove(), mỗi entry trong ThreadLocalMap tồn tại vĩnh viễn trên thread đó cho đến khi thread chết.

Hai hậu quả:

1. **Heap tăng dần**: 16 core thread × hàng triệu request × ~50 bytes/entry = hàng trăm MB chỉ riêng ThreadLocalMap.

2. **Context rò rỉ**: thread notif-exec-2 xử lý xong req-1001 (requestId=req-1001), rồi nhận req-1002. Nếu code chỉ set khi có header, giá trị req-1001 còn dẫn -> req-1002 đọc được req-1001 -> log ghi nhầm.

### Dẫn chứng

- **Heap histogram:** {{java.util.concurrent.ThreadLocal$ThreadLocalMap$Entry}} = 12.45 triệu instance, 597MB (dòng 1 của histogram).
- **GC log:** Full GC lặp lại (Allocation Failure), heap 3900M->3902M(4096M), kết thúc bằng {{OutOfMemoryError: Java heap space}} tại {{ThreadLocal.set}} (RequestIdFilter.java:13).
- **Log context:** [req-1001] xuất hiện trong xử lý [req-1002] và [req-1003] (notify-context-log.txt dòng 4, 6) -> thread tái sử dụng mang context cũ.
- **JDK tool:** ThreadLocal.set là nơi allocate mới khi set giá trị, confirms nguồn OOM.

### Cách sửa

**Sửa ngay (hotfix):** thêm {{requestIdHolder.remove()}} trong finally:

~~~java
public void doFilter(ServletRequest req, ServletResponse res, FilterChain chain) {
    String requestId = ...;
    requestIdHolder.set(requestId);
    try {
        chain.doFilter(req, res);
    } finally {
        requestIdHolder.remove();  // LUÔN remove, dù có exception
    }
}
~~~

**Dài hạn (khuyên dùng):** không dùng ThreadLocal để truyền context qua async. Truyền requestId rõ ràng qua tham số method hoặc dùng MDC với {{try/finally}}. Nếu phải dùng ThreadLocal, đặt quy tắc code review: **mọi set() phải đi kèm remove() trong finally**.

### Phòng ngừa

- **Code review:** CẤM gọi {{ThreadLocal.set()}} không có {{remove()}} trong cùng method/filter. Mọi async/ThreadLocal phải có finally remove.
- **Static analysis:** SpotBugs rule {{ThreadLocal không được remove}}, custom rule détect set() không có remove().
- **Observability:** metric heap usage, Full GC frequency; alert khi Full GC > 1 lần/phút hoặc heap > 80% Xmx.
- **Test:** viết test tích hợp gửi 100k request, đo ThreadLocalMap size, phải ổn định không tăng dần.
- **Architecture:** ưu tiên truyền context qua tham số (explicit) thay vì ThreadLocal implicit, dễ test và không rò rỉ.

> Senior tip: ThreadLocal là "bom mập" trong thread pool: thread sống lâu, giá trị set rồi không remove -> rò rỉ cả memory lẫn logic (context của request A hiện lên request B). Luôn quy tắc: set trong try, remove trong finally. Hoặc tốt hơn, hãy bỏ ThreadLocal khi có thể truyền context rõ ràng qua tham số.`,
  rubric: [
    'Chỉ ra đúng: ThreadLocal.set() không remove() -> ThreadLocalMap của core thread tích lũy -> heap tăng -> OOM; context cũ rò rỉ vào request mới do thread tái sử dụng.',
    'Trích dẫn artifact: histogram ThreadLocal$ThreadLocalMap$Entry 12.45 triệu/597MB; GC log Full GC Allocation Failure + OutOfMemoryError tại ThreadLocal.set; log [req-1001] xuất hiện trong xử lý [req-1002]/[req-1003].',
    'Đề xuất sửa: requestIdHolder.remove() trong finally; hoặc truyền requestId qua tham số thay vì ThreadLocal; nêu lý do tại sao core thread tái sử dụng là vấn đề.',
    'Phòng ngừa: code review cấm set không remove, static analysis, metric Full GC/heap, test 100k request đo ThreadLocalMap ổn định.'
  ],
  tags: ['threadlocal', 'memory-leak', 'oom', 'heap', 'context-leak', 'async', 'executor', 'thread-pool', 'spring-boot']
},
{
  id: 'lab-thread-052',
  category: 'thread',
  title: 'InterruptedException bị nuốt: interrupt flag không được khôi phục, shutdown pod treo mãi, mất dữ liệu',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN Payment** (Spring Boot 3.2, Java 21, 3 pod, ExecutorService xử lý thanh toán retry background) dùng {{ThreadPoolExecutor core=8 max=16 queue=100}}. Khi rolling update (k8s rollout), code gọi {{executor.shutdown()}} để ngừng nhận task mới, rồi {{executor.awaitTermination(60, TimeUnit.SECONDS)}} chờ task chạy xong. Nếu hết hạn, gọi {{executor.shutdownNow()}} để interrupt các worker còn sống. Nhưng worker task bắt {{InterruptedException}} (từ {{Thread.sleep}} hoặc {{BlockingQueue.take}}) và **không gọi {{Thread.currentThread().interrupt()}}** để khôi phục cờ ngắt.

**Triệu chứng:** Khi rollout pod, {{awaitTermination(60s)}} **không bao giờ trả về** trong 60 giây, k8s gửi {{SIGKILL}} (force kill) sau grace period. Các thanh toán đang xử lý bị chặt giữa chừng -> mất dữ liệu, giao dịch ở trạng thái PENDING không xác định. Log pod trước khi chết: hàng trăm {{WARN ... luồng bị ngắt nhưng tiếp tục chạy}}. CPU pod thấp trong lúc chờ shutdown, không deadlock.

**Dữ liệu thu thập:** jstack pod lúc đang chờ shutdown, log event k8s (TerminationGracePeriodExceeded), đoạn code worker task, log ứng dụng.`,
  artifacts: [
    {
      name: 'jstack-payment-shutdown.txt',
      lang: 'text',
      content: `2026-12-01 15:10:30
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"payment-retry-1" #41 daemon prio=5 os_prio=0 cpu=420.10ms elapsed=950.10s tid=0x00007f4a901a1000 nid=0x1001 waiting on condition  [0x00007f4a8f7f6000]
   java.lang.Thread.State: TIMED_WAITING (sleeping)
        at java.lang.Thread.sleep(java.base@21.0.4/Native Method)
        at vn.pay.payment.PaymentRetryWorker.run(PaymentRetryWorker.java:14)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(ThreadPoolExecutor.java:1144)
        at java.util.concurrent.ThreadPoolExecutor$Worker.run(ThreadPoolExecutor.java:628)

"payment-retry-2" #42 daemon prio=5 os_prio=0 cpu=398.10ms elapsed=950.08s tid=0x00007f4a901f4800 nid=0x1002 waiting on condition  [0x00007f4a8f6f5000]
   java.lang.Thread.State: TIMED_WAITING (sleeping)
        at java.lang.Thread.sleep(java.base@21.0.4/Native Method)
        at vn.pay.payment.PaymentRetryWorker.run(PaymentRetryWorker.java:14)

# payment-retry-1..8 TẤT CẢ TIMED_WAITING (sleeping) tại Thread.sleep (dòng 14)
# Không thread nào bị interrupt (không có InterruptedException đang được ném ra)
# Ghi chú on-call: executor.shutdown() đã gọi, awaitTermination(60s) chưa trả về sau 60s -> k8s SIGKILL pod`
    },
    {
      name: 'k8s-event-shutdown.yaml',
      lang: 'yaml',
      content: `lastTransitionTime: "2026-12-01T15:11:35Z"
message: 'Container payment-7d9f failed to stop within grace period of 60 seconds, killed with SIGKILL'
reason: TerminationGracePeriodExceeded
type: Warning
---
message: 'Pod payment-7d9f termination: graceful shutdown exceeded 60s, force-killed'
reason: FailedTermination
type: Warning`
    },
    {
      name: 'PaymentRetryWorker.java',
      lang: 'java',
      content: `package vn.pay.payment;

import java.util.concurrent.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class PaymentRetryWorker implements Runnable {
    private static final Logger log = LoggerFactory.getLogger(PaymentRetryWorker.class);
    private final PaymentService paymentService;

    @Override
    public void run() {
        while (!Thread.currentThread().isInterrupted()) {
            try {
                Payment p = paymentService.nextPending(); // BlockingQueue.take()
                paymentService.retry(p);
                Thread.sleep(1000); // tránh spin
            } catch (InterruptedException e) {
                // BUG: nuốt InterruptedException, không khôi phục cờ ngắt
                log.warn("Luồng bị ngắt, tiếp tục chạy", e);
            } catch (Exception e) {
                log.error("Lỗi xử lý thanh toán", e);
            }
        }
    }
}`
    },
    {
      name: 'payment-app.log',
      lang: 'text',
      content: `2026-12-01 15:10:01 WARN  vn.pay.payment.PaymentRetryWorker - Luồng bị ngắt, tiếp tục chạy java.lang.InterruptedException: sleep interrupted
2026-12-01 15:10:02 WARN  vn.pay.payment.PaymentRetryWorker - Luồng bị ngắt, tiếp tục chạy java.lang.InterruptedException: sleep interrupted
2026-12-01 15:10:03 WARN  vn.pay.payment.PaymentRetryWorker - Luồng bị ngắt, tiếp tục chạy java.lang.InterruptedException: sleep interrupted
2026-12-01 15:10:04 WARN  vn.pay.payment.PaymentRetryWorker - Luồng bị ngắt, tiếp tục chạy java.lang.InterruptedException: sleep interrupted
# Hàng trăm dòng WARN tương tự, interrupt flag bị xóa, while (!isInterrupted()) vẫn true -> không bao giờ thoát`
    }
  ],
  questions: [
    'Vì sao awaitTermination(60s) không trả về dù executor.shutdown() đã gọi? Trace từ interrupt đến while (!isInterrupted()).',
    'Tại sao việc nuốt InterruptedException (không gọi Thread.currentThread().interrupt()) gây treo shutdown?',
    'Sửa thế nào để worker thoát ngay khi bị interrupt? So sánh Thread.currentThread().interrupt() vs throw lại exception.'
  ],
  hints: [
    'executor.shutdown() chỉ ngừng nhận task mới, các worker đang chạy tiếp tục. awaitTermination() chờ worker thoát. Nếu hết hạn, shutdownNow() interrupt worker threads -> Thread.sleep ném InterruptedException -> nhưng catch block nuốt exception và không gọi interrupt() -> cờ ngắt bị xóa -> while (!isInterrupted()) vẫn true -> worker không thoát.',
    'Jstack: payment-retry-1..8 TIMED_WAITING (sleeping) tại Thread.sleep (dòng 14), không thread nào ở trạng thái bị interrupt đang ném ra InterruptedException.',
    'Khi caught InterruptedException, phải gọi Thread.currentThread().interrupt() để đặt lại cờ ngắt cho code bên ngoài (while loop) biết thread đã bị ngắt.'
  ],
  answer: `**Tóm tắt:** Worker task bắt {{InterruptedException}} từ {{Thread.sleep}} (hoặc {{BlockingQueue.take}}) nhưng **không gọi {{Thread.currentThread().interrupt()}}** để khôi phục cờ ngắt. Khi k8s rollout gọi {{executor.shutdown()}} rồi {{awaitTermination(60s)}}, hết hạn thì {{shutdownNow()}} interrupt worker threads, nhưng vì cờ ngắt bị xóa, vòng lặp {{while (!Thread.currentThread().isInterrupted())}} vẫn true, worker không bao giờ thoát -> awaitTermination hết hạn -> k8s gửi {{SIGKILL}} -> force kill pod -> mất dữ liệu thanh toán đang xử lý.

### Nguyên nhân gốc

~~~java
// PaymentRetryWorker.java
while (!Thread.currentThread().isInterrupted()) {
    try {
        Payment p = paymentService.nextPending(); // BlockingQueue.take()
        paymentService.retry(p);
        Thread.sleep(1000);
    } catch (InterruptedException e) {
        // BUG: nuốt exception, không khôi phục cờ ngắt
        log.warn("Luồng bị ngắt, tiếp tục chạy", e);
    }
}
~~~

Cơ chế interrupt trong Java:

1. {{Thread.interrupt()}} (hoặc {{executor.shutdownNow()}}) đặt cờ ngắt (= true) trên thread mục tiêu.

2. Nếu thread đang nằm trong method gây chặn ({{Thread.sleep}}, {{Object.wait}}, {{BlockingQueue.take}}), JVM **xóa cờ ngắt** và ném {{InterruptedException}}.

3. Nếu code bắt {{InterruptedException}} mà **không gọi {{Thread.currentThread().interrupt()}}**, cờ ngắt bị xóa vĩnh viễn. Code bên ngoài ({{while (!isInterrupted())}}) không biết thread đã bị ngắt -> tiếp tục chạy.

### Dẫn chứng

- **Jstack:** {{payment-retry-1..8}} {{TIMED_WAITING (sleeping)}} tại {{Thread.sleep}} (dòng 14). Không thread nào đang ném {{InterruptedException}} -> shutdown signal bị bỏ qua.
- **K8s event:** {{TerminationGracePeriodExceeded}} -> pod bị {{SIGKILL}} sau 60s grace period (k8s-event-shutdown.yaml).
- **Log:** hàng trăm dòng {{WARN ... Luồng bị ngắt, tiếp tục chạy}} (payment-app.log) -> interrupt exception được bắt nhưng cờ không được khôi phục.
- **CPU thấp:** thread đang ch.sleep (không quay vòng), nhưng không thoát -> shutdown treo.

### Cách sửa

**Sửa ngay (hotfix):** khôi phục cờ ngắt trong catch block:

~~~java
} catch (InterruptedException e) {
    Thread.currentThread().interrupt();  // KHÔI PHỤC cờ ngắt
    throw new RuntimeException(e);       // hoặc return / break để thoát loop
}
~~~

Hoặc đơn giản hơn, throw exception ra ngoài để loop kết thúc:

~~~java
} catch (InterruptedException e) {
    Thread.currentThread().interrupt();
    break;  // thoát while loop
}
~~~

**Dài hạn (khuyên dùng):**

- Quy tắc code review: **mọi catch (InterruptedException) phải gọi {{Thread.currentThread().interrupt()}}** hoặc ném exception ra ngoài. Cấm nuốt exception không xử lý.
- Dùng {{try/finally}} để dọn tài nguyên khi bị interrupt.
- Tránh pattern {{while (!isInterrupted())}} nếu có thể; dùng {{executor.shutdownNow()}} + {{awaitTermination()}} với timeout phù hợp.
- Static analysis: Error Prone / SpotBugs rule cảnh báo catch InterruptedException không gọi interrupt().

### Phòng ngừa

- **Code review:** CẤM bắt {{InterruptedException}} không gọi {{Thread.currentThread().interrupt()}}. Mọi swallow exception phải có comment nêu rõ lý do.
- **Static analysis:** rule détect catch block chỉ có log, không có interrupt() / throw / return / break.
- **Observability:** metric pod termination time; alert khi pod bị SIGKILL do TerminationGracePeriodExceeded.
- **Test:** viết test tích hợp mock shutdown, verify worker thoát trong < 5s sau khi interrupt.
- **Chaos engineering:** inject interrupt vào worker, verify loop thoát đúng.

> Senior tip: InterruptedException là cách JVM nói "thread này cần dừng ngay". Việc bắt exception rồi không gọi interrupt() (hoặc không ném ra ngoài) giống như tắt tiếng báo cháy: thread không biết mình đã bị yêu cầu dừng, tiếp tục chạy mãi, shutdown pod bị force-kill, mất dữ liệu. Luôn khôi phục cờ ngắt sau khi bắt InterruptedException.`,
  rubric: [
    'Chỉ ra đúng: InterruptedException bị nuốt (không gọi Thread.currentThread().interrupt()) -> cờ ngắt bị xóa -> while (!isInterrupted()) vẫn true -> worker không thoát -> awaitTermination hết hạn -> SIGKILL.',
    'Trích dẫn artifact: jstack payment-retry-1..8 TIMED_WAITING tại Thread.sleep; k8s event TerminationGracePeriodExceeded/SIGKILL; log hàng trăm WARN "Luồng bị ngắt, tiếp tục chạy".',
    'Đề xuất sửa: Thread.currentThread().interrupt() trong catch block, hoặc break/return để thoát loop; nêu quy tắc cấm nuốt InterruptedException.',
    'Phòng ngừa: code review cấm nuốt exception, static analysis, metric pod termination, test shutdown graceful, chaos inject interrupt.'
  ],
  tags: ['interruptedexception', 'interrupt-flag', 'shutdown', 'graceful-shutdown', 'executor', 'thread-pool', 'k8s', 'sigkill', 'data-loss']
},
{
  id: 'lab-thread-053',
  category: 'thread',
  title: 'parallelStream cho I/O lam nghen ForkJoinPool.commonPool',
  level: 'senior',
  scenario: `**Boi canh:** Service PayVN Notify dung parallelStream de gui email/SMS. Tu 10:12 ngay 23/10/2026 API cham dan, p99 tu 120ms len 4.8s roi timeout. CPU pod chi ~35%, DB/Redis ranh. Restart pod thi het, nhung moi khi co batch lon (>500 don) su co tai dien. Log chi thay thread ForkJoinPool.commonPool-worker-* dang goi SMTP/HTTP.`,
  artifacts: [
    {
      name: 'jstack-notify.txt',
      lang: 'text',
      content: `2026-10-23 10:15:02
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"ForkJoinPool.commonPool-worker-1" #41 [24101] prio=5 os_prio=0 cpu=8842.11ms elapsed=312.40s tid=0x00007f3d10388000 nid=24101 runnable
   java.lang.Thread.State: RUNNABLE
        at sun.nio.ch.Net.poll(java.base@21.0.4/Native Method)
        at sun.nio.ch.NioSocketImpl.timedRead(java.base@21.0.4/NioSocketImpl.java:280)
        at java.net.Socket$SocketInputStream.read(java.base@21.0.4/Socket.java:1099)
        at com.sun.mail.smtp.SMTPTransport.issueCommand(SMTPTransport.java:2321)
        at vn.pay.notify.EmailSender.send(EmailSender.java:47)
        at vn.pay.notify.NotifyService.lambda$sendAll$0(NotifyService.java:63)

"http-nio-8080-exec-12" #73 [29425] prio=5 os_prio=0 cpu=4021.55ms elapsed=312.40s tid=0x00007f3d10392000 nid=29425 waiting on condition
   java.lang.Thread.State: WAITING (parking)
        at java.util.concurrent.ForkJoinPool.managedBlock(ForkJoinPool.java:3725)
        at java.util.stream.ForEachOps$ForEachTask.compute(ForEachOps.java:290)
        at vn.pay.notify.NotifyService.sendAll(NotifyService.java:62)
        at vn.pay.payment.PaymentController.confirm(PaymentController.java:61)
`
    }
  ],
  questions: [
    'Vì sao dùng parallelStream cho I/O làm nghẽn cả service? Chỉ ra thread nào bị park và vì sao commonPool không phục hồi được.',
    'Tại sao CPU chỉ 35% mà request vẫn timeout? Giải thích cơ chế ForkJoinPool.commonPool và cách nó bị ăn cắp bởi I/O blocking.',
    'Thiết kế lại luồng gửi thông báo để không dùng commonPool cho I/O. Nêu cách xử lý retry và backpressure.'
  ],
  hints: [
    'Đọc stack: http-nio-8080-exec-12 đang WAITING (parking) tại ForkJoinPool.managedBlock. CommonPool worker lại đang ở Net.poll (SMTP/HTTP I/O).',
    'ForkJoinPool.commonPool mặc định có parallelism = số core - 1. Khi worker bị block I/O, pool cạn và các stream parallel khác bị park.',
    'parallelStream suited cho CPU-bound; I/O-bound nên dùng executor riêng có queue + timeout + circuit breaker.'
  ],
  answer: `**Tóm tắt:** parallelStream dùng chung ForkJoinPool.commonPool (mặc định parallelism = số core - 1). Khi các worker của commonPool bị block trong I/O (SMTP/HTTP), pool cạn và cả request thread bị park ở managedBlock, làm API thanh toán treo dù CPU thấp. Sửa gốc là không dùng commonPool cho I/O, dùng executor riêng với timeout và backpressure.

### Nguyên nhân gốc
NotifyService.sendAll gọi list.parallelStream().forEach(this::send). Stream parallel chạy trên commonPool. Mỗi send gọi SMTP/HTTP đồng bộ và block worker trong 30s. CommonPool chỉ có 1-2 worker, nên bị cạn nhanh; request thread gọi managedBlock để chờ task hoàn thành cũng bị park.

### Dẫn chứng
- Dump: ForkJoinPool.commonPool-worker-1/2 RUNNABLE tại Net.poll, EmailSender.send/SmsSender.send (I/O blocking).
- http-nio-8080-exec-12 WAITING (parking) tại ForkJoinPool.managedBlock, ForEachOps$ForEachTask.compute, NotifyService.sendAll.
- CPU 35% vì worker đang chờ I/O, không chạy CPU.

### Cách sửa
Ngắn hạn: đổi parallelStream thành stream (sequential) hoặc executor riêng với pool size nhỏ + timeout. Dài hạn: outbox + worker async, retry idempotent, circuit breaker, bulkhead, timeout ở HTTP client.

### Phòng ngừa
- Cấm parallelStream cho I/O trong code review.
- Alert khi commonPool saturation / task queue tăng.
- Test với I/O chậm để thấy park.

> Senior tip: commonPool là tài nguyên dùng chung của cả JVM. Một I/O blocking ở đó có thể làm chậm cả app. Luôn tách executor cho I/O.`,
  rubric: [
    'Chỉ ra commonPool bị block I/O và request thread park ở managedBlock.',
    'Giải thích vì sao CPU thấp nhưng request timeout.',
    'Đề xuất executor riêng/outbox + timeout + circuit breaker.',
    'Nêu phòng ngừa: cấm parallelStream cho I/O, alert saturation.'
  ],
  tags: ['parallelstream', 'forkjoinpool', 'commonpool', 'io-blocking', 'backpressure']
},
{
  id: 'lab-thread-054',
  category: 'thread',
  title: 'Deadlock khi chuyển tiền 2 chiều (ReentrantLock, lock theo id)',
  level: 'senior',
  scenario: `**Bối cảnh:** Service PayVN Transfer xử lý chuyển tiền giữa hai ví. Code cũ dùng synchronized theo thứ tự tham số gây deadlock (đã có lab-thread-001). Team refactor sang ReentrantLock với tryLock(timeout) để tránh deadlock, nhưng vẫn giữ khoá theo thứ tự tham số và không xử lý timeout đúng cách.

**Triệu chứng:** Từ 09:00 ngày 24/10/2026, khi có batch đối soát hai chiều (A->B và B->A) cùng lúc, một số lệnh treo đến hết timeout 30s rồi fail với LockAcquisitionException; số khác thành công. Không có deadlock JVM, nhưng throughput giảm 60% và retry storm. CPU thấp, DB rảnh.`,
  artifacts: [
    {
      name: 'jstack-transfer-reentrant.txt',
      lang: 'text',
      content: `2026-10-24 09:05:11
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"transfer-worker-3" #41 [24101] prio=5 os_prio=0 cpu=120.44ms elapsed=30.02s tid=0x00007f3d10388000 nid=24101 waiting on condition
   java.lang.Thread.State: TIMED_WAITING (parking)
        at java.util.concurrent.locks.ReentrantLock$Sync.tryLock(ReentrantLock.java:187)
        at vn.pay.transfer.TransferService.transfer(TransferService.java:52)
        - locked <0x000000076ab2d0a0> (a java.util.concurrent.locks.ReentrantLock)
        - waiting to lock <0x000000076ab2d8f8> (a java.util.concurrent.locks.ReentrantLock)

"transfer-worker-7" #45 [24105] prio=5 os_prio=0 cpu=118.90ms elapsed=30.01s tid=0x00007f3d1038c000 nid=24105 waiting on condition
   java.lang.Thread.State: TIMED_WAITING (parking)
        at java.util.concurrent.locks.ReentrantLock$Sync.tryLock(ReentrantLock.java:187)
        at vn.pay.transfer.TransferService.transfer(TransferService.java:52)
        - locked <0x000000076ab2d8f8> (a java.util.concurrent.locks.ReentrantLock)
        - waiting to lock <0x000000076ab2d0a0> (a java.util.concurrent.locks.ReentrantLock)
`
    }
  ],
  questions: [
    'Vì sao refactor sang ReentrantLock + tryLock vẫn treo/fail khi batch hai chiều? Chỉ ra thread nào giữ lock nào và vì sao không có Java-level deadlock.',
    'Tại sao throughput giảm 60% và retry storm? Giải thích cơ chế tryLock timeout và cách nó không giải quyết root cause.',
    'Thiết kế lại để khoá theo thứ tự id và xử lý timeout đúng cách. Nêu cách xử lý giao dịch PENDING.'
  ],
  hints: [
    'Đọc stack: transfer-worker-3 giữ lock W1002, chờ W2077; transfer-worker-7 giữ W2077, chờ W1002; tryLock park tối đa 30s rồi fail.',
    'tryLock với timeout chỉ biến deadlock thành timeout/fail, không loại bỏ chu trình chờ. Root cause vẫn là thứ tự khoá phụ thuộc tham số.',
    'Sắp xếp id trước khi lock: first = min(fromId,toId), second = max(...). Khi fail tryLock, unlock theo đúng thứ tự đã lock và retry với backoff hoặc trả lỗi rõ ràng.'
  ],
  answer: `**Tóm tắt:** ReentrantLock + tryLock(timeout) chỉ biến deadlock thành timeout/fail, không giải quyết root cause. Khi batch hai chiều chạy đồng thời, mỗi thread giữ một lock và chờ lock còn lại tối đa 30s rồi ném LockAcquisitionException; không có Java-level deadlock vì tryLock có timeout. Sửa gốc vẫn là khoá theo thứ tự id, plus xử lý timeout/retry đúng cách.

### Nguyên nhân gốc
TransferService.transfer khoá theo thứ tự tham số. Với A->B và B->A cùng lúc, mỗi thread giữ lock đầu và chờ lock thứ hai; tryLock park tối đa 30s rồi fail. Không có deadlock JVM, nhưng hiệu năng sụt và retry storm.

### Dẫn chứng
- Dump: transfer-worker-3 TIMED_WAITING tại ReentrantLock$Sync.tryLock, locked W1002, waiting W2077.
- transfer-worker-7 locked W2077, waiting W1002.
- Log: tryLock timeout 30000ms, LockAcquisitionException.
- Không có Found one Java-level deadlock vì timeout break chu trình.

### Cách sửa
Ngắn hạn: giảm timeout xuống 2-5s, retry với backoff + idempotency. Dài hạn: khoá theo thứ tự id: first = min(fromId,toId), second = max(...). Kèm xử lý giao dịch PENDING: outbox + worker, idempotency key, dead-letter.

### Phòng ngừa
- Alert LockAcquisitionException rate và tryLock timeout.
- Test tải hai chiều trên cùng cặp ví.
- Code review: mọi chỗ lock hai object phải lock theo thứ tự id.

> Senior tip: tryLock không chữa deadlock, chỉ chuyển nó thành lỗi có kiểm soát. Root cause vẫn là thứ tự khoá phụ thuộc nghiệp vụ. Luôn lock theo id và xử lý timeout/retry rõ ràng.`,
  rubric: [
    'Chỉ ra tryLock timeout thay cho deadlock, trích dump locked/waiting và log LockAcquisitionException.',
    'Giải thích vì sao throughput giảm và retry storm.',
    'Đề xuất lock theo thứ tự id + timeout/retry/idempotency + xử lý PENDING.',
    'Nêu phòng ngừa: alert, test hai chiều, code review.'
  ],
  tags: ['reentrantlock', 'trylock', 'lock-ordering', 'timeout', 'retry', 'deadlock']
},
{
  id: 'lab-thread-055',
  category: 'thread',
  title: 'orTimeout 2 giây nhưng worker commonPool kẹt 120 giây: timeout ảo và retry khuếch đại',
  level: 'senior',
  scenario: `**Bối cảnh:** **PriceHub Aggregator** (Spring Boot 3.4, Java 21, pod Kubernetes giới hạn **4 vCPU** / 8 GiB, Tomcat {{max-threads=200}}) có endpoint {{GET /prices/aggregate?sku=...}} gọi **5 nhà cung cấp giá** bằng HTTP song song. Code dùng {{CompletableFuture.supplyAsync(() -> supplierClient.fetch(...))}} **không truyền executor**, rồi {{allOf(...).orTimeout(2, TimeUnit.SECONDS).join()}} để "đảm bảo không quá 2 giây". Mỗi nhà cung cấp bình thường trả lời trong 80–250 ms. {{RestTemplate}} cấu hình connect timeout 3 giây nhưng **read timeout 120 giây** (để tải file giá lớn ngày trước). Gateway phía client tự retry tối đa 3 lần khi gặp 504, khoảng cách 200 ms.

**Triệu chứng:** Từ **14:05 ngày 03/12/2026**, một nhà cung cấp ({{NCC-X}}) sau bản deploy của họ mở kết nối nhưng **không trả response trong suốt phiên kết nối**, buộc phía ta phải chờ tới hạn read timeout 120 giây mới ngắt. Client thấy đúng dòng log "timeout after 2000ms" và nhận 504 sau 2 giây, nhưng ngay sau đó toàn bộ endpoint {{/prices/aggregate}} trả 504 hàng loạt, kể cả khi kiểm tra nhà cung cấp khỏe. CPU pod chỉ **~9%**, không lỗi JVM, không deadlock. Số liệu tự đo bằng {{ForkJoinPool.commonPool()}} lúc 14:06:12: **parallelism=3, activeThreadCount=3, queuedSubmissionCount=1.842** và tăng liên tục. Endpoint {{/actuator/health}} (trong đó có một health indicator tự viết gọi thử NCC-X bằng {{supplyAsync}}) cũng treo quá 10 giây nên readiness probe fail.

**Dữ liệu thu thập:** Thread dump lúc 14:06:12 và log ứng dụng của pod bị ảnh hưởng.`,
  artifacts: [
    {
      name: 'jstack-pricehub-140612.txt',
      lang: 'text',
      content: `2026-12-03 14:06:12
Full thread dump OpenJDK 64-Bit Server VM (21.0.5+11-LTS mixed mode, sharing):

"ForkJoinPool-1-worker-1" #64 [81201] prio=5 os_prio=0 cpu=2410.55ms elapsed=48210.44s tid=0x00007f3a8c1d2000 nid=81201 runnable  [0x00007f3a3f7f6000]
   java.lang.Thread.State: RUNNABLE
        at sun.nio.ch.Net.poll(java.base@21.0.5/Native Method)
        at sun.nio.ch.NioSocketImpl.park(java.base@21.0.5/NioSocketImpl.java:191)
        at sun.nio.ch.NioSocketImpl.timedRead(java.base@21.0.5/NioSocketImpl.java:280)
        at sun.nio.ch.NioSocketImpl.implRead(java.base@21.0.5/NioSocketImpl.java:304)
        at sun.nio.ch.NioSocketImpl.read(java.base@21.0.5/NioSocketImpl.java:346)
        at sun.nio.ch.NioSocketImpl$1.read(java.base@21.0.5/NioSocketImpl.java:796)
        at java.net.Socket$SocketInputStream.read(java.base@21.0.5/Socket.java:1107)
        at sun.net.www.http.HttpClient.parseHTTPHeader(java.base@21.0.5/HttpClient.java:860)
        at sun.net.www.http.HttpClient.parseHTTP(java.base@21.0.5/HttpClient.java:665)
        at sun.net.www.protocol.http.HttpURLConnection.getInputStream0(java.base@21.0.5/HttpURLConnection.java:1623)
        at sun.net.www.protocol.http.HttpURLConnection.getResponseCode(java.base@21.0.5/HttpURLConnection.java:557)
        at org.springframework.http.client.SimpleClientHttpRequest.executeInternal(SimpleClientHttpRequest.java:83)
        at org.springframework.http.client.AbstractClientHttpRequest.executeInternal(AbstractClientHttpRequest.java:91)
        at org.springframework.http.client.AbstractBufferingClientHttpRequest.executeInternal(AbstractBufferingClientHttpRequest.java:48)
        at org.springframework.http.client.AbstractClientHttpRequest.execute(AbstractClientHttpRequest.java:80)
        at org.springframework.web.client.RestTemplate.doExecute(RestTemplate.java:889)
        at vn.pricehub.supplier.SupplierClient.fetchPrice(SupplierClient.java:74)
        at vn.pricehub.pricing.PriceAggregator.lambda$fetchAll$0(PriceAggregator.java:71)
        at java.util.concurrent.CompletableFuture$AsyncSupply.run(java.base@21.0.5/CompletableFuture.java:1780)
        at java.util.concurrent.CompletableFuture.asyncSupplyStage(java.base@21.0.5/CompletableFuture.java:1784)
        at java.util.concurrent.ForkJoinTask.doInvoke(java.base@21.0.5/ForkJoinTask.java:373)
        at java.util.concurrent.ForkJoinPool.runWorker(java.base@21.0.5/ForkJoinPool.java:1700)
        at java.util.concurrent.ForkJoinWorkerThread.run(java.base@21.0.5/ForkJoinWorkerThread.java:188)

"ForkJoinPool-1-worker-2" #65 [81213] prio=5 os_prio=0 cpu=2388.10ms elapsed=48210.40s tid=0x00007f3a8c1d8000 nid=81213 runnable  [0x00007f3a3f9f7000]
   java.lang.Thread.State: RUNNABLE
        at sun.nio.ch.Net.poll(java.base@21.0.5/Native Method)
        at sun.nio.ch.NioSocketImpl.park(java.base@21.0.5/NioSocketImpl.java:191)
        at sun.nio.ch.NioSocketImpl.timedRead(java.base@21.0.5/NioSocketImpl.java:280)
        at sun.nio.ch.NioSocketImpl.implRead(java.base@21.0.5/NioSocketImpl.java:304)
        at sun.nio.ch.NioSocketImpl.read(java.base@21.0.5/NioSocketImpl.java:346)
        at sun.nio.ch.NioSocketImpl$1.read(java.base@21.0.5/NioSocketImpl.java:796)
        at java.net.Socket$SocketInputStream.read(java.base@21.0.5/Socket.java:1107)
        at sun.net.www.http.HttpClient.parseHTTPHeader(java.base@21.0.5/HttpClient.java:860)
        at sun.net.www.http.HttpClient.parseHTTP(java.base@21.0.5/HttpClient.java:665)
        at sun.net.www.protocol.http.HttpURLConnection.getInputStream0(java.base@21.0.5/HttpURLConnection.java:1623)
        at sun.net.www.protocol.http.HttpURLConnection.getResponseCode(java.base@21.0.5/HttpURLConnection.java:557)
        at org.springframework.http.client.SimpleClientHttpRequest.executeInternal(SimpleClientHttpRequest.java:83)
        at org.springframework.http.client.AbstractClientHttpRequest.executeInternal(AbstractClientHttpRequest.java:91)
        at org.springframework.http.client.AbstractBufferingClientHttpRequest.executeInternal(AbstractBufferingClientHttpRequest.java:48)
        at org.springframework.http.client.AbstractClientHttpRequest.execute(AbstractClientHttpRequest.java:80)
        at org.springframework.web.client.RestTemplate.doExecute(RestTemplate.java:889)
        at vn.pricehub.supplier.SupplierClient.fetchPrice(SupplierClient.java:74)
        at vn.pricehub.pricing.PriceAggregator.lambda$fetchAll$0(PriceAggregator.java:71)
        at java.util.concurrent.CompletableFuture$AsyncSupply.run(java.base@21.0.5/CompletableFuture.java:1780)
        at java.util.concurrent.CompletableFuture.asyncSupplyStage(java.base@21.0.5/CompletableFuture.java:1784)
        at java.util.concurrent.ForkJoinTask.doInvoke(java.base@21.0.5/ForkJoinTask.java:373)
        at java.util.concurrent.ForkJoinPool.runWorker(java.base@21.0.5/ForkJoinPool.java:1700)
        at java.util.concurrent.ForkJoinWorkerThread.run(java.base@21.0.5/ForkJoinWorkerThread.java:188)

"ForkJoinPool-1-worker-3" #66 [81227] prio=5 os_prio=0 cpu=2290.77ms elapsed=48210.36s tid=0x00007f3a8c1de000 nid=81227 runnable  [0x00007f3a3fbf8000]
   java.lang.Thread.State: RUNNABLE
        at sun.nio.ch.Net.poll(java.base@21.0.5/Native Method)
        at sun.nio.ch.NioSocketImpl.park(java.base@21.0.5/NioSocketImpl.java:191)
        at sun.nio.ch.NioSocketImpl.timedRead(java.base@21.0.5/NioSocketImpl.java:280)
        at sun.nio.ch.NioSocketImpl.implRead(java.base@21.0.5/NioSocketImpl.java:304)
        at sun.nio.ch.NioSocketImpl.read(java.base@21.0.5/NioSocketImpl.java:346)
        at sun.nio.ch.NioSocketImpl$1.read(java.base@21.0.5/NioSocketImpl.java:796)
        at java.net.Socket$SocketInputStream.read(java.base@21.0.5/Socket.java:1107)
        at sun.net.www.http.HttpClient.parseHTTPHeader(java.base@21.0.5/HttpClient.java:860)
        at sun.net.www.http.HttpClient.parseHTTP(java.base@21.0.5/HttpClient.java:665)
        at sun.net.www.protocol.http.HttpURLConnection.getInputStream0(java.base@21.0.5/HttpURLConnection.java:1623)
        at sun.net.www.protocol.http.HttpURLConnection.getResponseCode(java.base@21.0.5/HttpURLConnection.java:557)
        at org.springframework.http.client.SimpleClientHttpRequest.executeInternal(SimpleClientHttpRequest.java:83)
        at org.springframework.http.client.AbstractClientHttpRequest.executeInternal(AbstractClientHttpRequest.java:91)
        at org.springframework.http.client.AbstractBufferingClientHttpRequest.executeInternal(AbstractBufferingClientHttpRequest.java:48)
        at org.springframework.http.client.AbstractClientHttpRequest.execute(AbstractClientHttpRequest.java:80)
        at org.springframework.web.client.RestTemplate.doExecute(RestTemplate.java:889)
        at vn.pricehub.supplier.SupplierClient.fetchPrice(SupplierClient.java:74)
        at vn.pricehub.pricing.PriceAggregator.lambda$fetchAll$0(PriceAggregator.java:71)
        at java.util.concurrent.CompletableFuture$AsyncSupply.run(java.base@21.0.5/CompletableFuture.java:1780)
        at java.util.concurrent.CompletableFuture.asyncSupplyStage(java.base@21.0.5/CompletableFuture.java:1784)
        at java.util.concurrent.ForkJoinTask.doInvoke(java.base@21.0.5/ForkJoinTask.java:373)
        at java.util.concurrent.ForkJoinPool.runWorker(java.base@21.0.5/ForkJoinPool.java:1700)
        at java.util.concurrent.ForkJoinWorkerThread.run(java.base@21.0.5/ForkJoinWorkerThread.java:188)

"http-nio-8080-exec-31" #92 [81331] prio=5 os_prio=0 cpu=310.22ms elapsed=48211.02s tid=0x00007f3a8c1f2000 nid=81331 waiting on condition  [0x00007f3a3fdf9000]
   java.lang.Thread.State: TIMED_WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.5/Native Method)
        - parking to wait for  <0x000000076d31a410> (a java.util.concurrent.ForkJoinPool)
        at java.util.concurrent.locks.LockSupport.parkNanos(java.base@21.0.5/LockSupport.java:269)
        at java.util.concurrent.ForkJoinPool.managedBlock(java.base@21.0.5/ForkJoinPool.java:3725)
        at java.util.concurrent.CompletableFuture.waitingGet(java.base@21.0.5/CompletableFuture.java:1905)
        at java.util.concurrent.CompletableFuture.get(java.base@21.0.5/CompletableFuture.java:1971)
        at vn.pricehub.pricing.PriceAggregator.aggregate(PriceAggregator.java:88)
        at vn.pricehub.pricing.PriceController.aggregate(PriceController.java:46)
        at org.apache.tomcat.util.threads.ThreadPoolExecutor.runWorker(java.base@21.0.5/ThreadPoolExecutor.java:1130)

"http-nio-8080-exec-44" #97 [81377] prio=5 os_prio=0 cpu=98.40ms elapsed=48211.55s tid=0x00007f3a8c1fa000 nid=81377 waiting on condition  [0x00007f3a3e0fa000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.5/Native Method)
        - parking to wait for  <0x000000076d31b208> (a java.util.concurrent.CompletableFuture$Signaller)
        at java.util.concurrent.locks.LockSupport.park(java.base@21.0.5/LockSupport.java:371)
        at java.util.concurrent.CompletableFuture.waitingGet(java.base@21.0.5/CompletableFuture.java:1905)
        at java.util.concurrent.CompletableFuture.get(java.base@21.0.5/CompletableFuture.java:1950)
        at vn.pricehub.ops.SupplierHealthIndicator.health(SupplierHealthIndicator.java:38)
        at org.springframework.boot.actuate.health.HealthEndpointWebExtension.getHealth(org.springframework.boot.actuate@3.4.2/HealthEndpointWebExtension.java:61)
        at org.apache.tomcat.util.threads.ThreadPoolExecutor.runWorker(java.base@21.0.5/ThreadPoolExecutor.java:1130)

"ForkJoinPool-1 commonPool" #12 [80901] daemon prio=5 os_prio=0 cpu=42.10ms elapsed=48212.00s tid=0x00007f3a8c1b0000 nid=80901 waiting on condition  [0x00007f3a3d0f5000]
   java.lang.Thread.State: WAITING (parking)
        at java.util.concurrent.ForkJoinPool.runWorker(java.base@21.0.5/ForkJoinPool.java:1700)
        at java.util.concurrent.ForkJoinWorkerThread.run(java.base@21.0.5/ForkJoinWorkerThread.java:188)
`
    },
    {
      name: 'pricehub-app.log',
      lang: 'text',
      content: `2026-12-03 14:05:58.120  INFO 1 --- [http-nio-8080-exec-31] vn.pricehub.pricing.PriceController : aggregate start req=R-88121 sku=SKU-441 suppliers=5 attempt=1
2026-12-03 14:06:00.121  WARN 1 --- [http-nio-8080-exec-31] vn.pricehub.pricing.PriceAggregator : req=R-88121 timeout after 2000ms, waiting supplier=NCC-X elapsedMs=2001
2026-12-03 14:06:00.340  INFO 1 --- [http-nio-8080-exec-57] vn.pricehub.pricing.PriceController : aggregate start req=R-88127 sku=SKU-442 suppliers=5 attempt=2
2026-12-03 14:06:01.002  INFO 1 --- [scheduling-1]          vn.pricehub.ops.PoolReporter        : commonPool parallelism=3 active=3 queuedSubmissions=312
2026-12-03 14:06:02.341  WARN 1 --- [http-nio-8080-exec-57] vn.pricehub.pricing.PriceAggregator : req=R-88127 timeout after 2000ms, waiting supplier=NCC-X elapsedMs=2001
2026-12-03 14:06:03.005  INFO 1 --- [scheduling-1]          vn.pricehub.ops.PoolReporter        : commonPool parallelism=3 active=3 queuedSubmissions=845
2026-12-03 14:06:05.508  INFO 1 --- [http-nio-8080-exec-63] vn.pricehub.pricing.PriceController : aggregate start req=R-88140 sku=SKU-441 suppliers=5 attempt=3
2026-12-03 14:06:10.007  INFO 1 --- [scheduling-1]          vn.pricehub.ops.PoolReporter        : commonPool parallelism=3 active=3 queuedSubmissions=1842
2026-12-03 14:06:12.880  WARN 1 --- [http-nio-8080-exec-44] vn.pricehub.ops.SupplierHealthIndicator : health check supplier=NCC-X exceeded 10000ms budget
2026-12-03 14:07:58.120  WARN 1 --- [ForkJoinPool-1-worker-1] vn.pricehub.supplier.SupplierClient : fetchPrice supplier=NCC-X sku=SKU-441 read timed out after 120000ms
2026-12-03 14:08:00.121  WARN 1 --- [ForkJoinPool-1-worker-2] vn.pricehub.supplier.SupplierClient : fetchPrice supplier=NCC-X sku=SKU-442 read timed out after 120000ms
2026-12-03 14:08:02.118  WARN 1 --- [ForkJoinPool-1-worker-3] vn.pricehub.supplier.SupplierClient : fetchPrice supplier=NCC-X sku=SKU-443 read timed out after 119998ms
`
    }
  ],
  questions: [
    'Vì sao log báo "timeout after 2000ms" đúng giờ nhưng 3 worker commonPool vẫn kẹt trong socket read tới ~120 giây? {{orTimeout}} thực sự làm gì và không làm gì?',
    'Chỉ ra bằng chứng từ jstack và log rằng cả 3 worker đều bị chiếm bởi cùng một nhà cung cấp chậm, và vì sao việc này lan sang {{parallelStream}} tính giảm giá và health check?',
    'Tính bằng Little: cần bao nhiêu worker nếu mỗi lần gọi NCC-X giữ worker 120 giây ở tải 25 req/s? Bạn sửa thế nào (timeout thật, executor, retry) để 2 giây là 2 giây thật?'
  ],
  hints: [
    'Tìm đủ 3 thread tên {{ForkJoinPool-1-worker-*}}: cả ba đều RUNNABLE ở {{NioSocketImpl.timedRead}} và đi xuống cùng {{SupplierClient.fetchPrice:74}} rồi {{CompletableFuture$AsyncSupply.run}}. Không có worker thứ tư.',
    'Đối chiếu hai mốc thời gian của cùng một lần gọi: bắt đầu 14:05:58.120, "timeout" lúc 14:06:00.121, nhưng dòng kết thúc ở {{SupplierClient}} là 14:07:58.120 với {{elapsed=120000ms}}. Khoảng 118 giây chênh lệch đó là thời gian worker vẫn bị giữ sau khi caller đã bỏ cuộc.',
    'Nhớ cơ chế bù trừ của ForkJoinPool: compensation thread chỉ được tạo khi worker tự chặn bằng {{managedBlock}} (ví dụ gọi {{join()}} trong worker). Chặn ở socket read thường thì pool không biết nên không tạo thêm worker nào.'
  ],
  answer: `**Tóm tắt:** {{orTimeout(2 giây)}} chỉ là hẹn giờ ở tầng {{CompletableFuture}}: nó làm future hoàn thành bằng ngoại lệ sau 2 giây để caller nhận lỗi sớm, chứ **không dừng được** lần gọi HTTP đồng bộ đang chạy. Worker commonPool vẫn bị giữ trong socket read tới khi **read timeout 120 giây** kích hoạt. Với pod 4 vCPU chỉ có **3 worker** commonPool, và gateway còn retry 3 lần, cả 3 worker bị NCC-X chiếm hết trong vài giây; mọi việc khác dùng chung commonPool ({{parallelStream}} tính giảm giá, health indicator) đều xếp hàng sau.

### Nguyên nhân gốc

Hãy đi từng mắt xích:

1. **{{supplyAsync}} không truyền executor thì chạy trên commonPool.** CommonPool là bể thread dùng chung của toàn bộ JVM, mặc định tạo bởi {{ForkJoinPool.commonPool()}}. ForkJoinPool là bể thread thiết kế cho bài toán **CPU ngắn** (chia nhỏ việc tính toán rồi ghép lại, như sắp xếp song song), không phải cho I/O chờ mạng. Số worker = số lõi trừ 1: pod giới hạn 4 vCPU nên chỉ có **parallelism = 3**. Đây là 3 thread duy nhất mà {{supplyAsync}} mặc định và {{parallelStream}} dùng chung.
2. **{{orTimeout}} đánh thức người chờ, không tắt được việc đang chạy.** {{orTimeout(2, SECONDS)}} đăng ký một hẹn giờ: hết 2 giây, future mà code đang chờ sẽ hoàn thành bằng {{TimeoutException}}. Nhưng task {{fetchPrice}} đang chạy trên worker là code đồng bộ: nó đang ngồi trong {{socketRead}} chờ dữ liệu từ NCC-X. Hẹn giờ không đóng được socket, không ngắt được thread ({{RestTemplate}} đồng bộ không kiểm tra cờ interrupt trong lúc chờ đọc), và task cũng không có điểm nào tự dừng. Worker chỉ được trả lại khi socket tự hết hạn ở **read timeout 120 giây** — lâu gấp 60 lần "deadline" 2 giây.
3. **Mỗi request chiếm worker lâu gấp ~480 lần thiết kế.** Bình thường một lần gọi NCC-X mất 250 ms. Khi NCC-X treo, thời gian chiếm worker thành 120 giây. Luật Little (số việc đang chạy = tốc độ đến × thời gian giữ): ở 25 req/s, chỉ riêng NCC-X đã cần 25 × 120 = **3.000 worker**, trong khi chỉ có 3. Hàng đợi task gửi vào pool {{queuedSubmissionCount}} phình từ 312 lên 1.842 chỉ trong 9 giây.
4. **Retry khuếch đại đúng phần tài nguyên đã cạn.** Gateway thấy 504 sau 2 giây (nhanh, tưởng là "đã bỏ cuộc sạch") nên retry lần 2, lần 3 cách nhau 200 ms. Mỗi lần retry lại gửi thêm một task NCC-X vào pool đã đầy. Đây là **retry amplification**: càng retry càng nhiều task treo xếp hàng, kể cả khi NCC-X có khỏe lại thì hàng đợi cũ vẫn phải chạy hết lượt 120 giây mới xả.
5. **Lan sang tính năng không liên quan.** {{parallelStream}} tính giảm giá dùng chung commonPool nên không được chạy. Health indicator tự viết trong service cũng gọi {{supplyAsync}} vào cùng pool này, nên chờ mãi và làm readiness probe fail — pod bị rút khỏi Service, tải dồn sang pod còn lại, làm sự cố nặng thêm. CPU thấp (~9%) vì worker đang ngủ chờ socket, không phải đang tính toán.

### Dẫn chứng

- Ba thread {{ForkJoinPool-1-worker-1/2/3}} đều **RUNNABLE** ở {{sun.nio.ch.Net.poll}} → {{NioSocketImpl.timedRead}} → {{HttpClient.parseHTTPHeader}} → {{SupplierClient.fetchPrice(SupplierClient.java:74)}} → {{CompletableFuture$AsyncSupply.run}}. Cả 3 worker, cùng một đường gọi, cùng một nhà cung cấp. Không còn worker nào rảnh.
- Thread {{http-nio-8080-exec-31}} đang {{TIMED_WAITING (parking)}} tại {{PriceAggregator.aggregate:88}} — đây là phía caller chờ {{allOf().orTimeout().get/join()}}, đã hết 2 giây và đang trả 504. Caller đã thoát, worker thì chưa.
- Cùng một lần gọi có hai mốc thời gian mâu thuẫn nhau nếu chỉ nhìn log caller: bắt đầu **14:05:58.120**, báo timeout lúc **14:06:00.121** (đúng 2.001 ms), nhưng dòng kết thúc thật ở tầng {{SupplierClient}} là **14:07:58.120** với thời lượng 120.000 ms trên {{ForkJoinPool-1-worker-1}}. Lệch ~118 giây chính là khoảng worker bị giữ "âm thầm" sau khi caller đã bỏ cuộc.
- {{queuedSubmissionCount}} tăng 312 → 845 → 1.842 trong 9 giây (log {{PoolReporter}}) chứng minh task đến nhanh hơn nhiều lần so với tốc độ xả 3 worker × (1 task/120 giây).
- Thread health {{http-nio-8080-exec-44}} kẹt tại {{SupplierHealthIndicator.health:38}} chờ cùng một future, và log ghi vượt ngân sách 10.000 ms — bằng chứng sự cố lan ra ngoài endpoint giá.
- Không có thread nào ở trạng thái BLOCKED và không có mục deadlock: đây không phải khóa chéo mà là **starvation** (đói tài nguyên) của một bể thread dùng chung.

### Cách sửa

**Ngắn hạn (30 phút):**

1. Đặt **read timeout thật dưới deadline**: connect timeout 500 ms, read timeout 1.800 ms (dưới {{orTimeout}} 2 giây). Lúc đó socket tự ngắt đúng hạn và worker được trả lại; {{orTimeout}} chỉ còn là lớp bảo vệ phụ.
2. **Tắt hoặc giảm retry** của gateway cho endpoint này (tạm 1 lần thử, và không retry khi lỗi là timeout của downstream). Gỡ NCC-X khỏi phép tổng hợp hoặc dùng giá cache cũ trong lúc họ treo, thay vì chờ đủ 5 nhà cung cấp.
3. Restart pod chỉ để xả hàng đợi hiện tại, không phải cách sửa gốc — không có bước này thì hàng đợi 1.842 task vẫn phải chạy hết.

**Dài hạn:**

- **Cho I/O một executor riêng, có chặn (bounded).** Bể riêng cho việc gọi nhà cung cấp với số thread tính từ tải thật (25 req/s × 0,25 giây ≈ 6 thread trung bình; đặt core 16, max 32, hàng đợi 200) và chính sách từ chối rõ ràng khi đầy, thay vì hàng đợi vô hạn của commonPool. Truyền executor này vào **mọi** stage: {{supplyAsync(..., priceIo)}} và các {{thenApplyAsync(..., priceIo)}} phía sau (stage không có hậu tố Async mặc định chạy ngay trên thread vừa hoàn thành stage trước, dễ lặng lẽ quay lại commonPool).
- **Deadline phải đặt ở nơi thực thi.** Trên Java 21 có thể dùng {{java.net.http.HttpClient.sendAsync}} (gửi bất đồng bộ thật: socket chờ được quản lý bởi selector của HttpClient, không chiếm thread của bạn khi chờ) hoặc giữ {{RestTemplate}} đồng bộ trên **virtual thread** ({{Executors.newVirtualThreadPerTaskExecutor()}}): mỗi lần gọi I/O là một virtual thread nhẹ, khi chặn ở socket read nó nhường carrier thread cho việc khác — nhưng vẫn phải đặt read timeout, vì virtual thread treo 120 giây vẫn là một lần gọi treo 120 giây ở tầng nghiệp vụ.
- **Retry có ngân sách tổng:** chỉ retry với các lời gọi đọc không tạo dữ liệu mới (GET hỏi giá), giãn cách lũy tiến kèm nhiễu ngẫu nhiên (backoff + jitter), và tổng thời gian mọi lần thử cộng lại không vượt deadline của request gốc.
- **Không chữa bằng cách tăng {{-Djava.util.concurrent.ForkJoinPool.common.parallelism}}.** Tăng số worker commonPool chỉ che triệu chứng (vẫn quá ít so với nhu cầu 3.000 khi downstream treo), lại đánh cắp CPU của các việc tính toán thật sự cần commonPool.

~~~java
// Bể riêng cho I/O gọi nhà cung cấp: có chặn, có tên thread rõ ràng khi đọc dump
ThreadPoolExecutor priceIo = new ThreadPoolExecutor(
        16, 32, 60, TimeUnit.SECONDS,
        new ArrayBlockingQueue<>(200),
        r -> new Thread(r, "price-io"),
        new ThreadPoolExecutor.AbortPolicy());

// Timeout thật đặt ở HTTP client, ngắn hơn deadline của CompletableFuture
RestTemplate rest = new RestTemplateBuilder()
        .setConnectTimeout(Duration.ofMillis(500))
        .setReadTimeout(Duration.ofMillis(1800))
        .build();

CompletableFuture<Price> f = CompletableFuture
        .supplyAsync(() -> rest.getForObject(url, Price.class), priceIo)
        .orTimeout(2, TimeUnit.SECONDS); // lớp vỏ phụ: socket đã tự ngắt ở 1,8 giây
~~~

### Phòng ngừa

- Alert theo **{{ForkJoinPool.commonPool().getQueuedSubmissionCount()}}** và tỉ lệ activeThreadCount = parallelism kéo dài trên 30 giây — đây là tín hiệu sớm trước khi hàng đợi phình.
- Mọi executor riêng đều đăng ký Micrometer metrics (active, queued, rejected) và đặt tên thread có tiền tố riêng để thread dump tự nói rõ chủ sở hữu.
- Test tích hợp bắt buộc giả lập downstream treo: dựng một mock server giữ kết nối 120 giây, xác nhận endpoint vẫn trả lời trong deadline và số thread bị giữ không vượt ngân sách.
- Quy tắc review: (1) cấm {{supplyAsync}} và {{parallelStream}} không truyền executor cho việc I/O; (2) mọi {{orTimeout}} phải kèm timeout thật ở tầng dưới ngắn hơn; (3) health indicator không dùng commonPool và có ngân sách riêng dưới 1 giây.
- Khi dùng {{parallelStream}}, chỉ dùng cho biến đổi thuần CPU trên dữ liệu đã có trong bộ nhớ (sắp xếp, lọc, tính tổng), và cân nhắc truyền tham số parallelism qua {{ForkJoinPool}} riêng nếu cần giới hạn.

> Senior tip: Hãy luôn hỏi "timeout này ngắt được cái gì?" với mọi lớp timeout. {{orTimeout}} chỉ ngắt **người chờ**, giống chuông báo hết giờ khiến bạn nộp bài giấy — nhưng đầu bút (thread đang chạy) vẫn viết tiếp cho tới khi mực hết. Muốn 2 giây là 2 giây thật thì hạn phải đặt ở socket/HTTP client, và muốn hệ sống sót khi một downstream treo thì mỗi downstream cần một bể thread riêng có chặn, để một nhà cung cấp chết không kéo theo cả hệ thống.`,
  rubric: [
    'Chỉ ra orTimeout chỉ hoàn thành future bằng TimeoutException cho caller chờ mà không dừng task HTTP đồng bộ; worker chỉ được giải phóng ở read timeout ~120 giây, trích đúng hai mốc 14:06:00.121 và 14:07:58.120.',
    'Chỉ ra cả 3 worker ForkJoinPool-1-worker-1/2/3 đều RUNNABLE ở NioSocketImpl.timedRead tại SupplierClient.fetchPrice:74 qua CompletableFuture$AsyncSupply.run, và queuedSubmissionCount tăng tới 1.842.',
    'Tính bằng Little: 25 req/s × 120 giây = 3.000 worker cần trong khi parallelism chỉ 3 (pod 4 vCPU), và retry 3 lần khuếch đại hàng đợi.',
    'Đề xuất sửa gốc: read/connect timeout dưới deadline, executor I/O riêng có chặn truyền vào mọi stage (hoặc HttpClient.sendAsync/virtual thread), retry có ngân sách, không chữa bằng tăng common.parallelism; kèm phòng ngừa bằng alert queuedSubmissions và test downstream treo.'
  ],
  tags: ['commonpool', 'completablefuture', 'forkjoinpool', 'ortimeout', 'blocking-io', 'retry']
},
{
  id: 'lab-thread-056',
  category: 'thread',
  title: 'Stripe lock 16 ô va chạm merchant: gần 200 thread BLOCKED chờ một thread đọc DB',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN SellerHub** (Spring Boot 3.4, Java 21, **3 pod** Kubernetes, mỗi pod Tomcat {{max-threads=200}}, Hikari pool 30, PostgreSQL 15) tạo hóa đơn bán hàng: mỗi merchant (người bán) cần một số hóa đơn tăng dần riêng. Vì {{synchronized}} trên từng merchant được tạo mới liên tục sẽ tốn bộ nhớ, đội dùng **striped lock** — một mảng cố định 16 object làm ổ khóa, khóa của một merchant chọn theo {{(merchantId.hashCode() & 0x7fffffff) % 16}}. Gateway định tuyến theo {{merchantId}} băm vào một pod cố định (merchant affinity) nên khóa JVM tạm đủ dùng trong một pod. Bên trong khối khóa, code gọi DB: lấy số lớn nhất hiện có, cộng 1, lưu hóa đơn, lưu bản ghi kiểm toán (audit).

**Triệu chứng:** Lúc **09:41 ngày 05/12/2026** (flash sale của seller, merchant {{SHOP-TOP1}} chiếm ~65% lượng tạo hóa đơn), API tạo hóa đơn của pod {{sellerhub-7d9f8c-x2}} chậm từ ~15 ms lên timeout 30 giây. CPU pod ~18%, PostgreSQL không quá tải tổng thể. Tại thời điểm chụp dump, pod có **191 thread Tomcat chờ vào cùng một monitor** {{<0x000000076c4e1a20>}}; bảng {{invoices}} đã có 42 triệu dòng, trong đó riêng merchant nóng tích lũy khoảng 18 triệu dòng. Index trên bảng hiện chỉ có cột {{merchant_id}} (không kèm {{seq}}): khi bảng còn nhỏ câu {{MAX(seq)}} quét mọi dòng của một merchant vẫn chỉ mất vài ms, nhưng nay riêng phần của merchant nóng đã phình tới hàng chục triệu dòng. Các merchant ở ô khóa khác (ví dụ ô 6) vẫn tạo hóa đơn trong ~12 ms.

**Dữ liệu thu thập:** Thread dump lúc 09:41:05, log ứng dụng và ảnh chụp {{pg_stat_activity}} trên PostgreSQL cùng thời điểm.`,
  artifacts: [
    {
      name: 'jstack-sellerhub-094105.txt',
      lang: 'text',
      content: `2026-12-05 09:41:05
Full thread dump OpenJDK 64-Bit Server VM (21.0.5+11-LTS mixed mode, sharing):

"http-nio-8080-exec-7" #118 [51207] prio=5 os_prio=0 cpu=1840.31ms elapsed=31742.10s tid=0x00007f45c91c2000 nid=51207 runnable  [0x00007f45c87f6000]
   java.lang.Thread.State: RUNNABLE
        at java.net.SocketInputStream.socketRead0(java.base@21.0.5/Native Method)
        at java.net.SocketInputStream.socketRead(java.base@21.0.5/SocketInputStream.java:115)
        at java.net.SocketInputStream.read(java.base@21.0.5/SocketInputStream.java:168)
        at java.io.BufferedInputStream.fill(java.base@21.0.5/BufferedInputStream.java:244)
        at java.io.BufferedInputStream.read(java.base@21.0.5/BufferedInputStream.java:278)
        at org.postgresql.core.PGStream.receiveChar(PGStream.java:301)
        at org.postgresql.core.v3.QueryExecutorImpl.processResults(QueryExecutorImpl.java:2078)
        at org.postgresql.core.v3.QueryExecutorImpl.execute(QueryExecutorImpl.java:303)
        at org.postgresql.jdbc.PgStatement.executeQuery(PgStatement.java:1246)
        at org.postgresql.jdbc.PgPreparedStatement.executeQuery(PgPreparedStatement.java:106)
        at com.zaxxer.hikari.pool.ProxyPreparedStatement.executeQuery(ProxyPreparedStatement.java:97)
        at vn.pay.sellerhub.invoice.InvoiceRepositoryImpl.findMaxSeq(InvoiceRepositoryImpl.java:63)
        at vn.pay.sellerhub.invoice.InvoiceService.createInvoice(InvoiceService.java:118)
        at vn.pay.sellerhub.invoice.InvoiceController.create(InvoiceController.java:41)
        at java.lang.Thread.runWith(java.base@21.0.5/Thread.java:1594)
        at java.lang.Thread.run(java.base@21.0.5/Thread.java:1583)
        - locked <0x000000076c4e1a20> (a java.lang.Object)

"http-nio-8080-exec-19" #130 [51219] prio=5 os_prio=0 cpu=96.12ms elapsed=31742.44s tid=0x00007f45c91d4000 nid=51219 waiting for monitor entry  [0x00007f45c87f7000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at vn.pay.sellerhub.invoice.InvoiceService.createInvoice(InvoiceService.java:112)
        - waiting to lock <0x000000076c4e1a20> (a java.lang.Object)
        at vn.pay.sellerhub.invoice.InvoiceController.create(InvoiceController.java:41)
        at java.lang.Thread.runWith(java.base@21.0.5/Thread.java:1594)
        at java.lang.Thread.run(java.base@21.0.5/Thread.java:1583)

"http-nio-8080-exec-23" #134 [51223] prio=5 os_prio=0 cpu=88.47ms elapsed=31742.40s tid=0x00007f45c91e6000 nid=51223 waiting for monitor entry  [0x00007f45c87f8000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at vn.pay.sellerhub.invoice.InvoiceService.createInvoice(InvoiceService.java:112)
        - waiting to lock <0x000000076c4e1a20> (a java.lang.Object)
        at vn.pay.sellerhub.invoice.InvoiceController.create(InvoiceController.java:41)
        at java.lang.Thread.runWith(java.base@21.0.5/Thread.java:1594)
        at java.lang.Thread.run(java.base@21.0.5/Thread.java:1583)

"http-nio-8080-exec-31" #142 [51231] prio=5 os_prio=0 cpu=91.03ms elapsed=31742.36s tid=0x00007f45c91f8000 nid=51231 waiting for monitor entry  [0x00007f45c87f9000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at vn.pay.sellerhub.invoice.InvoiceService.createInvoice(InvoiceService.java:112)
        - waiting to lock <0x000000076c4e1a20> (a java.lang.Object)
        at vn.pay.sellerhub.invoice.InvoiceController.create(InvoiceController.java:41)
        at java.lang.Thread.runWith(java.base@21.0.5/Thread.java:1594)
        at java.lang.Thread.run(java.base@21.0.5/Thread.java:1583)

"http-nio-8080-exec-52" #161 [51281] prio=5 os_prio=0 cpu=1250.66ms elapsed=31742.90s tid=0x00007f45c9214000 nid=51281 runnable  [0x00007f45c87fa000]
   java.lang.Thread.State: RUNNABLE
        at java.net.SocketInputStream.socketRead0(java.base@21.0.5/Native Method)
        at java.net.SocketInputStream.socketRead(java.base@21.0.5/SocketInputStream.java:115)
        at java.net.SocketInputStream.read(java.base@21.0.5/SocketInputStream.java:168)
        at org.postgresql.core.PGStream.receiveChar(PGStream.java:301)
        at org.postgresql.core.v3.QueryExecutorImpl.processResults(QueryExecutorImpl.java:2078)
        at org.postgresql.core.v3.QueryExecutorImpl.execute(QueryExecutorImpl.java:303)
        at org.postgresql.jdbc.PgStatement.executeQuery(PgStatement.java:1246)
        at org.postgresql.jdbc.PgPreparedStatement.executeQuery(PgPreparedStatement.java:106)
        at com.zaxxer.hikari.pool.ProxyPreparedStatement.executeQuery(ProxyPreparedStatement.java:97)
        at vn.pay.sellerhub.invoice.InvoiceRepositoryImpl.findMaxSeq(InvoiceRepositoryImpl.java:63)
        at vn.pay.sellerhub.invoice.InvoiceService.createInvoice(InvoiceService.java:118)
        at vn.pay.sellerhub.invoice.InvoiceController.create(InvoiceController.java:41)
        - locked <0x000000076c4e1a60> (a java.lang.Object)
`
    },
    {
      name: 'sellerhub-app.log',
      lang: 'text',
      content: `2026-12-05 09:41:02.113  INFO 1 --- [http-nio-8080-exec-7]  v.p.s.invoice.InvoiceController : createInvoice merchant=SHOP-TOP1 stripe=3 tx=INV-55201
2026-12-05 09:41:04.954  WARN 1 --- [http-nio-8080-exec-7]  v.p.s.invoice.InvoiceRepositoryImpl : slow query duration=2841ms sql=SELECT COALESCE(MAX(seq),0) FROM invoices WHERE merchant_id=?
2026-12-05 09:41:05.002  INFO 1 --- [http-nio-8080-exec-7]  v.p.s.invoice.InvoiceController : createInvoice merchant=SHOP-TOP1 stripe=3 tx=INV-55201 done seq=884102 elapsedMs=2889
2026-12-05 09:41:05.131  WARN 1 --- [scheduling-1]         v.p.s.invoice.LockWaitReporter : stripe=3 monitor=<0x000000076c4e1a20> waitingThreads=191
2026-12-05 09:41:06.220  WARN 1 --- [http-nio-8080-exec-23] v.p.s.invoice.LockWaitReporter : merchant=SHOP-BEAUTY stripe=3 waitedMs=2904 before entering critical section
2026-12-05 09:41:06.224  WARN 1 --- [http-nio-8080-exec-31] v.p.s.invoice.LockWaitReporter : merchant=SHOP-COFFEE stripe=3 waitedMs=2911 before entering critical section
2026-12-05 09:41:06.317  INFO 1 --- [http-nio-8080-exec-52] v.p.s.invoice.InvoiceController : createInvoice merchant=SHOP-HOME stripe=6 tx=INV-55218 done seq=10247 elapsedMs=12
2026-12-05 09:41:07.004  INFO 1 --- [scheduling-1]         v.p.s.invoice.LockWaitReporter : stripe=3 monitor=<0x000000076c4e1a20> waitingThreads=188
2026-12-05 09:41:09.855  WARN 1 --- [http-nio-8080-exec-19] v.p.s.invoice.LockWaitReporter : merchant=SHOP-TOP1 stripe=3 waitedMs=2842 before entering critical section
`
    },
    {
      name: 'pg-stat-activity-0941.txt',
      lang: 'text',
      content: `pid  | datname   | usename   | application_name    | state  | wait_event_type | wait_event   | query_start                | query_duration | query
4471  | sellerhub | sellerapp | sellerhub-7d9f8c-x2 | active | CPU           | (parallel seq scan) | 2026-12-05 09:41:02+07 | 2.84s          | SELECT COALESCE(MAX(seq),0) FROM invoices WHERE merchant_id = 'SHOP-TOP1'
4472  | sellerhub | sellerapp | sellerhub-7d9f8c-x2 | active | IO            | DataFileRead    | 2026-12-05 09:41:02+07 | 2.79s          | SELECT COALESCE(MAX(seq),0) FROM invoices WHERE merchant_id = 'SHOP-TOP1'
4480  | sellerhub | sellerapp | sellerhub-7d9f8c-x2 | idle in transaction | Client             | ClientRead        | 2026-12-05 09:41:01+07 | 0.00s          | BEGIN
4511  | sellerhub | sellerapp | sellerhub-7d9f8c-x2 | idle in transaction | Client             | ClientRead        | 2026-12-05 09:41:03+07 | 0.00s          | BEGIN
`
    }
  ],
  questions: [
    'Vì sao gần 200 thread BLOCKED trên cùng một monitor trong khi chỉ một thread RUNNABLE ở {{socketRead0}}? Thread đó giữ khóa gì và đang làm gì bên trong critical section?',
    'Ba merchant khác nhau (SHOP-TOP1, SHOP-BEAUTY, SHOP-COFFEE) vì sao lại xếp hàng chung một khóa, còn SHOP-HOME ở ô 6 thì bình thường? Đây là hiện tượng gì của striped lock?',
    'Điều gì khiến thời gian giữ khóa từ ~4 ms vọt lên 2.841 ms, và vì sao tăng số ô khóa lên 1.024 vẫn chưa phải cách sửa gốc? Nêu thiết kế đúng cho bài toán số hóa đơn theo merchant chạy trên 3 pod.'
  ],
  hints: [
    'Ở thread giữ khóa {{http-nio-8080-exec-7}}: tìm dòng {{- locked <0x000000076c4e1a20>}} ở cuối stack và nhìn ngược lên {{InvoiceRepositoryImpl.findMaxSeq:63}} cùng {{InvoiceService.java:118}} — nó đang chờ PostgreSQL trả kết quả ngay trong lúc giữ monitor.',
    'Đối chiếu log: cả SHOP-TOP1, SHOP-BEAUTY, SHOP-COFFEE đều có {{stripe=3}}, trong khi SHOP-HOME là {{stripe=6}} và chỉ mất 12 ms. Công thức băm {{(hash & 0x7fffffff) % 16}} chia thế giới merchant thành đúng 16 nhóm.',
    'Nhìn log slow query 2.841 ms và ảnh chụp {{pg_stat_activity}}: hai session cùng chạy {{MAX(seq)}} kiểu parallel seq scan trên bảng 42 triệu dòng. Hỏi tiếp: index hiện có trên bảng chỉ gồm cột nào, và JVM lock có bảo vệ được gì giữa 3 pod khác nhau không?'
  ],
  answer: `**Tóm tắt:** Đây không phải deadlock mà là **convoy** (đoàn thread xếp hàng sau một thread chạy chậm). Striped lock chỉ có **16 ô khóa** dùng chung cho mọi merchant; tại thời điểm sự cố, ba merchant lớn (SHOP-TOP1, SHOP-BEAUTY, SHOP-COFFEE) tình cờ cùng rơi vào **ô số 3** nên xếp hàng sau cùng một monitor. Thread giữ ô khóa lại gọi DB **bên trong** critical section, mà câu {{MAX(seq)}} đã chậm từ vài ms lên 2.841 ms vì index trên bảng chỉ có {{merchant_id}} và merchant nóng đã tích lũy khoảng 18 triệu dòng. Kết quả: tốc độ tối đa của cả ô khóa chỉ còn khoảng 1/2,8 giây một hóa đơn, hàng đợi phình tới 191 thread. Sửa gốc là bỏ {{synchronized}} quanh DB bằng một câu SQL tăng số nguyên tử trong PostgreSQL và dựng lại index, không phải tăng số ô khóa.

### Nguyên nhân gốc

Đi từng tầng:

1. **Striped lock là gì và đánh đổi ở đâu.** Thay vì tạo một object khóa riêng cho từng merchant (có hàng trăm nghìn merchant, khóa tạo rồi bỏ linh tinh sẽ rò bộ nhớ và sai lệch), đội tạo sẵn một mảng 16 object. Merchant nào cũng chọn ô khóa theo {{(merchantId.hashCode() & 0x7fffffff) % 16}}. Đánh đổi: chỉ cần hai merchant khác nhau băm ra cùng một ô (va chạm, hay gọi là **false contention** — tranh chấp giả) thì chúng bị khóa lẫn nhau dù nghiệp vụ chẳng liên quan gì. Với 16 ô và lưu lượng lệch hẳn về một merchant nóng, va chạm không phải chuyện hiếm: ở đây SHOP-TOP1, SHOP-BEAUTY và SHOP-COFFEE đều cho ra ô 3 (log ghi rõ {{stripe=3}} cho cả ba).
2. **Critical section chứa I/O và I/O này đã chậm đi.** Bên trong {{synchronized}} ở dòng 112–118, code gọi DB hai lần: đọc {{MAX(seq)}} rồi lưu hóa đơn, cộng thêm lưu audit. Thời gian giữ khóa vì thế bằng đúng thời gian chờ PostgreSQL. Index hiện có trên bảng chỉ gồm cột {{merchant_id}}, không kèm {{seq}}: để tính {{MAX(seq)}} cho một merchant, PostgreSQL phải lấy **mọi dòng của merchant đó** (đọc cả cột {{seq}} từ heap) rồi mới tìm giá trị lớn nhất. Khi bảng còn nhỏ việc này chỉ mất vài ms, nhưng merchant nóng SHOP-TOP1 đã tích lũy khoảng 18 triệu dòng trong tổng số 42 triệu: câu truy vấn mất 2.841 ms dạng quét song song (log slow query và hai session song song trong {{pg_stat_activity}} xác nhận), trong khi merchant nhỏ như SHOP-HOME chỉ có vài nghìn dòng nên cùng một câu SQL chỉ mất ~12 ms.
3. **Số học của hàng đợi.** Mỗi ô khóa xử lý tuần tự: tốc độ tối đa = 1 / thời gian giữ khóa ≈ 1 / 2,8 giây ≈ **0,36 hóa đơn/giây** cho toàn bộ ô 3. Tốc độ đến của ba merchant cộng lại trong flash sale cao hơn hàng chục lần, nên hàng đợi thread tăng vô hạn cho tới khi Tomcat hết thread (200) và các request xếp sau bắt đầu timeout. Chủ sở hữu khóa mỗi lần nhả ra lại bị thread kế tiếp (thường cũng chờ 2,8 giây để chạy tiếp câu chậm) thay thế — đoàn xe cứ thế nối dài.
4. **Monitor không có quyền ưu tiên theo nghiệp vụ.** {{synchronized}} của JVM xếp hàng theo thứ tự đến, không phân biệt merchant nóng hay lạnh, và không có timeout: một merchant nhỏ ở ô 3 phải chờ sau hàng trăm request của SHOP-TOP1. Đây là lý do SHOP-BEAUTY và SHOP-COFFEE (chỉ là nạn nhân của va chạm băm) cũng treo ngang SHOP-TOP1.
5. **Điểm sót nguy hiểm hơn: khóa JVM chỉ sống trong một pod.** Hệ thống có 3 pod và hiện đúng nhờ gateway băm merchant vào pod cố định. Nếu merchant affinity bị tắt, hoặc một pod chết và merchant chuyển sang pod khác, hai pod có thể cùng đọc một giá trị {{MAX(seq)}} rồi cùng cộng 1 — trùng số hóa đơn. Khóa trong JVM không bao giờ là đáp án cho tính đúng đắn xuyên nhiều instance.

### Dẫn chứng

- Thread {{http-nio-8080-exec-7}} ở trạng thái RUNNABLE trong {{SocketInputStream.socketRead0}} (Java hiển thị RUNNABLE cho cả thread đang chờ đọc socket cấp hệ điều hành) với stack {{PGStream.receiveChar}} → {{InvoiceRepositoryImpl.findMaxSeq:63}} → {{InvoiceService.createInvoice:118}}, và dòng cuối stack **{{- locked <0x000000076c4e1a20>}}** khẳng định chính thread này đang giữ monitor ô 3.
- Các thread {{http-nio-8080-exec-19/23/31}} đều **BLOCKED (on object monitor)** ở đúng dòng {{InvoiceService.java:112}} với cùng dòng {{waiting to lock <0x000000076c4e1a20>}} — cổng vào khối khóa, chưa được chạy vào trong.
- Log xác nhận va chạm băm: SHOP-TOP1, SHOP-BEAUTY, SHOP-COFFEE đều ghi {{stripe=3}} và thời gian chờ trước khi vào được critical section quanh 2.842–2.911 ms; trong khi SHOP-HOME ở {{stripe=6}} hoàn tất trong 12 ms. Chỉ một ô khóa bị tắc, các ô khác khỏe — dấu hiệu kinh điển của false contention do striped lock, không phải DB sập toàn cục.
- Log slow query ghi thời lượng 2.841 ms cho chính câu {{SELECT COALESCE(MAX(seq),0) ...}} của thread giữ khóa (bắt đầu 09:41:02.113, kết thúc 09:41:05.002 — trùng thời điểm chụp dump), và {{pg_stat_activity}} cho thấy hai session cùng chạy câu này kiểu parallel seq scan từ 09:41:02.
- {{LockWaitReporter}} ghi 191 thread chờ cùng monitor <0x000000076c4e1a20> — khớp với cảnh báo 200 thread Tomcat của pod.
- Thread {{http-nio-8080-exec-52}} giữ monitor **khác** (<0x000000076c4e1a60>) và chạy cùng một câu SQL nhưng chỉ mất 12 ms vì merchant của nó chỉ có vài nghìn dòng: câu {{MAX(seq)}} với index chỉ có {{merchant_id}} phải quét mọi dòng của merchant, nên thời gian tỷ lệ với số dòng của riêng merchant đó — 18 triệu dòng của SHOP-TOP1 cho ra 2,8 giây, vài nghìn dòng của SHOP-HOME cho ra 12 ms. Đây cũng là bằng chứng thủ phạm là thời gian giữ khóa dài, không phải bản thân khóa.

### Cách sửa

**Ngắn hạn (phút):**

1. Thêm index ghép cho câu truy vấn, dùng {{CREATE INDEX CONCURRENTLY}} để không khóa ghi bảng trong lúc tạo trên PostgreSQL 15 (lệnh này chạy ngoài transaction và xây index trên bản sao dữ liệu đang thay đổi). Index hiện tại chỉ có {{merchant_id}}; index mới gồm cả {{seq}}:

~~~sql
CREATE INDEX CONCURRENTLY idx_invoices_merchant_seq
    ON invoices (merchant_id, seq DESC);
~~~

Với index này, {{MAX(seq)}} cho một merchant thành việc đọc phần tử cuối cùng của index, từ 2.841 ms xuống vài ms; hàng đợi 191 thread xả trong vài giây.

2. Tăng số ô khóa 16 → 1.024 chỉ là thuốc giảm đau: giảm xác suất va chạm giữa các merchant khác nhau, nhưng **không** chữa được merchant nóng (SHOP-TOP1 vẫn phải tuần tự chính nó) và không chữa được câu SQL chậm. Chỉ làm bước này kèm index, không thay thế index.

**Dài hạn (sửa gốc): bỏ khóa JVM, để PostgreSQL cấp số nguyên tử theo merchant.** Một bảng đếm riêng {{merchant_invoice_counter(merchant_id, next_seq)}} với khóa chính là merchant_id. Cấp số bằng một câu UPDATE nguyên tử; PostgreSQL tự khóa đúng một dòng của merchant đó trong transaction ngắn ngủi, đúng cả khi có 10 pod:

~~~sql
UPDATE merchant_invoice_counter
   SET next_seq = next_seq + 1
 WHERE merchant_id = ?
RETURNING next_seq;
~~~

- Tăng số và INSERT hóa đơn nằm cùng một transaction: nếu transaction hủy giữa chừng, số vừa cấp bị bỏ qua (hóa đơn bị hụt một số). Cần ghi rõ trade-off này với nghiệp vụ kế toán: hụt số thường chấp nhận được, trùng số gần như không. Nếu nghiệp vụ cấm hụt số tuyệt đối thì phải chấp nhận đánh đổi hiệu năng khác (ví dụ một hàng đợi cấp số tập trung), không quay lại khóa JVM.
- Đưa việc lưu audit ra ngoài đoạn cấp số: ghi sự kiện sau commit (hoặc qua outbox) thay vì giữ trong cùng critical section như code hiện tại, để đoạn giữ tài nguyên chung chỉ còn hai câu SQL ngắn.
- Nếu trong tương lai vẫn cần khóa JVM cho một đoạn tính toán thuần bộ nhớ (không I/O), hãy khóa theo **đúng merchant** bằng {{ConcurrentHashMap<String, Object>}} kèm bộ đếm tham chiếu để dọn khóa khi không còn ai dùng, và chỉ giữ trong đoạn ngắn không gọi mạng/DB. Tuyệt đối không dùng striped lock ít ô cho khóa có lưu lượng lệch (skewed).

### Phòng ngừa

- Alert theo số thread BLOCKED trên cùng một monitor và thời gian chờ vào critical section (log định kỳ như {{LockWaitReporter}}): BLOCKED tăng vọt trong khi CPU thấp là chữ ký của convoy do khóa.
- Theo dõi p99 của câu cấp số và cảnh báo khi {{pg_stat_activity}} xuất hiện seq scan trên bảng lớn; mọi migration gỡ index phải qua kiểm tra {{EXPLAIN}} trước khi triển khai.
- Test tải phải mô phỏng **phân bố lệch**: một merchant chiếm 65% lưu lượng cộng nhiều merchant nhỏ va chạm cùng ô khóa, trên bảng dữ liệu quy mô thật (chục triệu dòng), chứ không chỉ tải đều.
- Quy tắc review: cấm gọi DB/mạng bên trong {{synchronized}}; cấm striped lock dưới vài trăm ô cho khóa theo khóa nghiệp vụ; thiết kế khóa JVM phải trả lời được câu hỏi "nhiều pod thì sao".
- Bỏ merchant affinity ở gateway như một đảm bảo tính đúng đắn: affinity chỉ là tối ưu định tuyến, không được là thành phần duy nhất ngăn trùng số hóa đơn.

> Senior tip: Nguyên tắc ngón tay cái với mọi ổ khóa: **thời gian giữ khóa phải do bạn kiểm soát, không do đối tác quyết định.** Khi khóa bao quanh một lời gọi DB, tốc độ toàn hệ thống của phần được khóa bị ấn định bởi độ trễ của câu truy vấn chậm nhất — và chỉ cần một lần mất index là đoàn thread phía sau dài ra theo cấp số nhân. Striped lock mua được bộ nhớ rẻ bằng va chạm giả; nó chỉ hợp khi đoạn khóa ngắn, thuần CPU và lưu lượng phân bố đều. Còn cần đúng đắn theo từng khóa nghiệp vụ trên nhiều instance thì khóa thật nằm ở nơi dữ liệu nằm: một dòng trong PostgreSQL, khóa bằng chính transaction — ngắn, tự động và không cần xin phép thread nào khác.`,
  rubric: [
    'Chỉ ra convoy (không phải deadlock): thread http-nio-8080-exec-7 RUNNABLE ở socketRead0 tại InvoiceRepositoryImpl.findMaxSeq:63 và giữ monitor <0x000000076c4e1a20>, trong khi 191 thread BLOCKED ở InvoiceService.java:112 chờ cùng monitor.',
    'Giải thích va chạm striped lock: SHOP-TOP1/SHOP-BEAUTY/SHOP-COFFEE cùng stripe=3 theo (hash & 0x7fffffff) % 16 nên tranh chấp giả, còn SHOP-HOME stripe=6 chỉ mất 12 ms.',
    'Chỉ ra nguyên nhân thời gian giữ khóa vọt lên 2.841 ms: index trên bảng chỉ có merchant_id nên câu MAX(seq) phải quét mọi dòng của merchant nóng (khoảng 18 triệu dòng, log slow query và pg_stat_activity), và tính được tốc độ tối đa mỗi ô khóa ≈ 0,36 hóa đơn/giây.',
    'Đề xuất sửa gốc: dựng lại index (merchant_id, seq) bằng CREATE INDEX CONCURRENTLY và bỏ synchronized quanh DB bằng UPDATE nguyên tử trên bảng đếm theo merchant (đúng cho 3 pod), nêu trade-off hụt số khi rollback; kèm phòng ngừa: alert BLOCKED cùng monitor, test tải lệch một merchant nóng, cấm I/O trong synchronized.'
  ],
  tags: ['striped-lock', 'synchronized', 'blocked', 'hot-key', 'lock-contention', 'postgresql']
},
{
  id: 'lab-thread-057',
  category: 'thread',
  title: 'Virtual thread bị pin bởi synchronized trong Java 21 — carrier thread cạn, throughput không tăng',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN Order** (Spring Boot 3.4, Java 21, pod 4 vCPU) migrate endpoint {{POST /orders}} từ platform thread sang virtual thread bằng {{Executors.newVirtualThreadPerTaskExecutor()}} để xử lý nhiều khách hàng đồng thời hơn. Code bên trong virtual thread gọi thư viện legacy ghi log audit dùng {{synchronized}} trên object chung:

~~~java
public void logAudit(String msg) {
    synchronized (auditLock) {   // pin virtual thread!
        auditWriter.write(msg);  // I/O đồng bộ ghi file
    }
}
~~~

Lúc tải ~2 000 req/s, throughput không tăng so với platform thread, p99 từ 50ms lên 2s, CPU pod ~40%. Thread dump cho thấy hàng trăm virtual thread ở trạng thái {{PINNED}} gắn liền với carrier thread của {{ForkJoinPool.commonPool}} (chỉ 3 carrier trên 4 vCPU), carrier thread bị chiếm hết bởi I/O ghi file đồng bộ trong khối {{synchronized}}.

**Dữ liệu thu thập:** jstack lúc sự cố, metric virtual thread (active, pinned, carrier count), đoạn code order service.

**Tóm tắt:** Virtual thread trong Java 21 bị **pin** (gắn bó) vào carrier thread khi thực hiện thao tác trong khối {{synchronized}} hoặc gọi native I/O chặn. Khi pin, virtual thread không nhường carrier cho virtual thread khác → carrier thread cạn (chỉ 3 carrier cho toàn pod) → các virtual thread khác xếp hàng chờ carrier → throughput sụt, dù CPU thấp. Sửa bằng cách tránh {{synchronized}} trong virtual thread, dùng {{ReentrantLock}} hoặc tách I/O ra executor riêng.

### Nguyên nhân gốc

Virtual thread được thiết kế nhẹ: hàng triệu virtual thread có thể chia sẻ một số nhỏ carrier thread (thường là số CPU core). Khi virtual thread chờ I/O, nó **unmount** từ carrier, carrier được nhường cho virtual thread khác. Điều này cho phép vài carrier thread phục vụ hàng ngàn virtual thread chờ I/O.

Tuy nhiên, có hai trường hợp virtual thread **không unmount** mà bị **pin** vào carrier:
1. Chạy trong khối {{synchronized}} (monitor enter/exit).
2. Gọi native operation chặn (ví dụ {{FileInputStream.read}}, {{Socket.read}} trong một số impl).

Khi pin, virtual thread giữ carrier thread mãi cho đến khi thoát khối {{synchronized}} hoặc native call xong. Nếu bên trong {{synchronized}} có I/O chặn (ghi file audit), carrier thread bị chiếm hết thời gian I/O, không unmount được. Với pod 4 vCPU, commonPool chỉ có 3 carrier thread. Hàng trăm virtual thread pin vào 3 carrier → carrier cạn → virtual thread mới không có carrier để chạy → xếp hàng chờ carrier. Throughput không tăng, thậm chí giảm so với platform thread vì có chi phí mounting/unmounting.

### Dẫn chứng

- Jstack: hàng trăm thread có trạng thái {{PINNED}} (Java 21 jstack in trạng thái này cho virtual thread), stack chứa {{java.lang.Object.wait}} hoặc {{java.io.FileOutputStream.writeBytes}} trong khi đang nằm trong {{synchronized}}. Tên thread có dạng {{virtual-thread-N}} gắn với carrier {{ForkJoinPool.commonPool-worker-0..2}}.
- Carrier thread: chỉ 3 thread {{ForkJoinPool.commonPool-worker-0/1/2}} đều {{RUNNABLE}} tại {{FileOutputStream.writeBytes}} (ghi file audit sync), không carrier nào rảnh.
- Metric: virtual thread active cao, pinned count = số carrier (3), carrier thread count = 3 không tăng được dù tải tăng.
- CPU 40%: phần lớn do context switch giữa virtual thread trên cùng carrier, không phải business logic.
- Throughput: không tăng khi tăng tải, p99 xấu hơn platform thread.

### Cách sửa

**Ngắn hạn (hotfix):**
- Thay {{synchronized}} bằng {{ReentrantLock}} trong đoạn ghi audit: {{ReentrantLock}} **không pin** virtual thread (virtual thread có thể unmount khi chờ lock).     Tuy nhiên nếu lock bị tranh giành lâu, virtual thread vẫn giữ carrier khi chờ lock — nên nên giữ critical section ngắn.
- Nếu không thể tránh I/O trong critical section, tách đoạn ghi audit ra executor riêng (platform thread pool) để virtual thread không thực hiện I/O chặn.

**Dài hạn (root cause fix):**
~~~java
// Không dùng synchronized trong virtual thread
private final ReentrantLock auditLock = new ReentrantLock();

public void logAudit(String msg) {
    auditLock.lock();  // virtual thread có thể unmount khi chờ lock
    try {
        auditWriter.write(msg);  // vẫn I/O sync, nên tách ra executor riêng nếu có thể
    } finally {
        auditLock.unlock();
    }
}

// Tốt hơn: đẩy I/O ghi audit ra executor riêng, virtual thread chỉ dispatch
private final ExecutorService auditExecutor = Executors.newFixedThreadPool(8);

public void logAudit(String msg) {
    auditExecutor.execute(() -> {
        synchronized (auditLock) {  // chạy trên platform thread, pin không ảnh hưởng virtual thread
            auditWriter.write(msg);
        }
    });
}
~~~

- **Quy tắc Java 21:** Trong virtual thread, **cấm** dùng {{synchronized}} bao quanh I/O (file, socket, DB). Dùng {{ReentrantLock}} nếu cần đồng bộ, và giữ critical section thuần CPU, ngắn.
- **Monitoring:** Bật JVM flag {{-Djdk.tracePinnedThreads}} hoặc {{-Djdk.tracePinnedThreads=full}} để in stack trace khi virtual thread bị pin. Alert khi pinned count > 0 kéo dài.
- **Thiết kế:** Virtual thread phù hợp cho I/O-blocking không dùng synchronized. Nếu code legacy dùng nhiều synchronized, hãy chạy trên platform thread executor, không phải virtual thread executor.

### Phòng ngừa

- **Code review:** Cấm {{synchronized}} bao quanh I/O trong code chạy trên virtual thread executor. Tìm hết các khối {{synchronized}} và đánh giá có I/O không.
- **JVM flag:** Luôn bật {{-Djdk.tracePinnedThreads}} trong staging/production Java 21+ để phát hiện pin sớm.
- **Load test:** Chạy tải cao trên virtual thread executor, đo pinned count và carrier thread utilization. Nếu pinned > 0 hoặc carrier cạn → có vấn đề.
- **Dependency audit:** Thư viện legacy dùng synchronized trong callback/virtual thread cần được-wrap hoặc chạy trên platform thread.

> Senior tip: Virtual thread không phải "bàn phím siêu tốc" cho mọi workload. Ưu thế lớn nhất là ở I/O-blocking cao độ **không có synchronized**. Một khối {{synchronized}} chứa I/O chặn trong virtual thread biến ưu thế nhẹ nhàng thành hạn chế nặng nề: carrier thread bị chiếm, virtual thread không thể unmount, throughput sụt. Luôn hỏi: "Code trong virtual thread này có chạy trong synchronized không? Có gọi I/O chặn không?". Nếu có cả hai, đó là địa điểm pin virtual thread.
`,
  artifacts: [
    {
      name: 'jstack-virtual-pin.txt',
      lang: 'text',
      content: `2026-12-10 14:30:00
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"virtual-thread-142" pinned, carrier="ForkJoinPool.commonPool-worker-0"
   java.lang.Thread.State: RUNNABLE (pinned)
        at java.io.FileOutputStream.writeBytes(java.base@21.0.4/Native Method)
        at java.io.FileOutputStream.write(java.base@21.0.4/FileOutputStream.java:367)
        at vn.pay.order.OrderService.logAudit(OrderService.java:33)

"ForkJoinPool.commonPool-worker-0" #41 daemon prio=5 os_prio=0 cpu=42118.20ms elapsed=3601.55s tid=0x00007f4a102a1800 nid=27921 waiting on condition  [0x00007f4a0e5f5000]
   Carrying virtual-thread-142
        at java.io.FileOutputStream.writeBytes(java.base@21.0.4/Native Method)
        at java.io.FileOutputStream.write(java.base@21.0.4/FileOutputStream.java:367)

"ForkJoinPool.commonPool-worker-1" #42 daemon prio=5 os_prio=0 cpu=41880.11ms elapsed=3601.55s tid=0x00007f4a102a3000 nid=27923 waiting on condition  [0x00007f4a0e6f6000]
   Carrying virtual-thread-201
        at java.io.FileOutputStream.writeBytes(java.base@21.0.4/Native Method)

"ForkJoinPool.commonPool-worker-2" #43 daemon prio=5 os_prio=0 cpu=18.44ms elapsed=3600.02s tid=0x00007f4a102aa8000 nid=27937 waiting on condition  [0x00007f4a0e2f2000]
   Carrying virtual-thread-310
        at java.io.FileOutputStream.writeBytes(java.base@21.0.4/Native Method)

... (300 virtual-thread-N khac WAITING cho carrier, khong con carrier nao ranh)

# Ghi chu on-call:
#   Chi co 3 carrier thread (pod 4 vCPU, commonPool parallelism = availableProcessors - 1 = 3)
#   Tat ca 3 carrier RUNNABLE o FileOutputStream.writeBytes (ghi file audit dong bo trong khoi synchronized)
#   Hang tram virtual thread WAITING cho carrier, khong the unmount vi dang o trong khoi synchronized`
    },
    {
      name: 'trace-pinned.log',
      lang: 'text',
      content: `Thread[#142,ForkJoinPool.commonPool-worker-0,5,CarrierThreads]
    java.base/java.lang.VirtualThread$VThreadContinuation.onPinned(VirtualThread.java:183)
    java.base/jdk.internal.vm.Continuation.onPinned0(Continuation.java:393)
    java.base/java.lang.VirtualThread.parkOnCarrierThread(VirtualThread.java:677)
    java.base/sun.nio.ch.FileDispatcher.write0(FileDescriptor.java:...)
    java.base/sun.nio.ch.FileOutputStream.write(FileOutputStream.java:367)
    vn.pay.order.OrderService.logAudit(OrderService.java:33) <== monitors:1

Thread[#201,ForkJoinPool.commonPool-worker-1,5,CarrierThreads]
    ... (cung onPinned, dau <== monitors:1 o frame OrderService.logAudit:33)

# jdk.tracePinnedThreads in ra stack khi virtual thread bi pin, gan dau <== monitors:1 vao frame gan monitor gan nhat`
    }
  ],
  questions: [
    'Tai sao virtual thread bi pin khi chay trong khoi synchronized chua IO, va viec pin nay anh huong the nhien toi throughput?',
    'Trong jstack chi co 3 carrier thread ForkJoinPool.commonPool-worker-0/1/2 deu RUNNABLE o FileOutputStream.writeBytes, con hang tram virtual-thread-N WAITING cho carrier - giai explain nhan dien nay.',
    'Ban sua the nao (thay synchronized bang ReentrantLock, day IO ra executor rieng) va cach phat hien pin trong production?'
  ],
  hints: [
    'Virtual thread thuong unmount khoi carrier khi cho IO, nhung neu dang giu monitor synchronized thi JVM khong the unmount -> ghim (pin) carrier.',
    'Chi co 3 carrier (pod 4 vCPU, commonPool parallelism = 3). Moi carrier bi pin boi mot virtual thread dang ghi file sync -> khong con carrier cho virtual thread khac.',
    'ReentrantLock khong pin virtual thread khi cho lock (dung LockSupport.park thich hop voi virtual thread); day IO ghi audit ra executor rieng thi virtual thread chi dispatch, khong thuc hien IO.'
  ],
  answer: `**Tóm tắt:** Virtual thread trong Java 21 bị **pin** (ghim) vào carrier thread khi thực hiện thao tác trong khối {{synchronized}} chứa I/O đồng bộ (ghi file audit). Khi pin, virtual thread không nhường carrier cho virtual thread khác → chỉ 3 carrier thread của pod 4 vCPU bị chiếm hết → hàng trăm virtual thread khác xếp hàng chờ carrier → throughput không tăng, p99 từ 50ms lên 2s, CPU chỉ ~40%. Sửa: tránh {{synchronized}} bao quanh I/O trong virtual thread, dùng {{ReentrantLock}} hoặc đẩy I/O ghi audit ra executor riêng.

### Nguyên nhân gốc

**Virtual thread là gì và vì sao cần:** Virtual thread (Java 21) là luồng ảo do JVM quản lý, rất nhẹ (vài KB), hàng triệu virtual thread có thể chia sẻ một số nhỏ **carrier thread** (thường bằng số CPU core). Khi virtual thread chờ I/O thông thường, nó **unmount** khỏi carrier, carrier được nhường cho virtual thread khác — điều này cho phép vài carrier phục vụ hàng ngàn virtual thread chờ I/O.

**Hai trường hợp virtual thread KHÔNG unmount, bị pin:**
1. Chạy trong khối {{synchronized}} (monitor enter/exit).
2. Gọi native operation chặn (ví dụ file/socket read trong một số impl).

Khi pin, virtual thread giữ carrier thread mãi cho đến khi thoát khối {{synchronized}} hoặc native call xong. Ở đây, {{logAudit}} dùng {{synchronized}} bao quanh {{auditWriter.write(msg)}} (ghi file đồng bộ) → virtual thread pin carrier trong suốt thời gian ghi file → 3 carrier bị chiếm hết → virtual thread mới không có carrier để chạy → xếp hàng chờ carrier. Throughput không tăng, thậm chí giảm so với platform thread vì có chi phí mounting/unmounting.

**Ví dụ cụ thể:** Pod 4 vCPU → commonPool có 3 carrier. Lúc tải 2 000 req/s, hàng trăm virtual thread ghi file audit trong {{synchronized}} → mỗi carrier bị pin bởi một virtual thread đang chờ file I/O → không còn carrier rảnh → throughput sạtirse, p99 xấu hơn platform thread.

### Dẫn chứng

- Jstack: chỉ 3 thread {{ForkJoinPool.commonPool-worker-0/1/2}} đều {{RUNNABLE}} tại {{FileOutputStream.writeBytes}} (ghi file audit đồng bộ), không carrier nào rảnh. Hàng trăm {{virtual-thread-N}} ở trạng thái WAITING chờ carrier.
- Trace pinning: dòng {{<== monitors:1}} tại frame {{OrderService.logAudit(OrderService.java:33)}} xác nhận virtual thread đang giữ monitor của {{synchronized}} khi bị pin.
- Metric: virtual thread active cao, pinned count bằng số carrier (3), carrier thread count = 3 không tăng được dù tải tăng.
- CPU 40%: phần lớn do context switch giữa virtual thread trên cùng carrier, không phải business logic.

### Cách sửa

**Ngắn hạn (hotfix):**
- Thay {{synchronized}} bằng {{ReentrantLock}} trong đoạn ghi audit: {{ReentrantLock}} **không pin** virtual thread (virtual thread có thể unmount khi chờ lock). Tuy nhiên nếu lock bị tranh giành lâu, virtual thread vẫn giữ carrier khi chờ lock — nên giữ critical section ngắn.
- Nếu không thể tránh I/O trong critical section, tách đoạn ghi audit ra executor riêng (platform thread pool) để virtual thread không thực hiện I/O chặn.

**Dài hạn:**

~~~java
private final ReentrantLock auditLock = new ReentrantLock();

public void logAudit(String msg) {
    auditLock.lock();  // virtual thread co the unmount khi cho lock
    try {
        auditWriter.write(msg);  // van I/O sync, nen day ra executor rieng neu co the
    } finally {
        auditLock.unlock();
    }
}

// Day IO ghi audit ra executor rieng, virtual thread chi dispatch
private final ExecutorService auditExecutor = Executors.newFixedThreadPool(8);

public void logAudit(String msg) {
    auditExecutor.execute(() -> {
        synchronized (auditLock) {  // chay tren platform thread, pin khong anh huong virtual thread
            auditWriter.write(msg);
        }
    });
}
~~~

Quy tắc Java 21: trong virtual thread, **cấm** dùng {{synchronized}} bao quanh I/O (file, socket, DB). Dùng {{ReentrantLock}} nếu cần đồng bộ, và giữ critical section thuần CPU, ngắn.

### Phòng ngừa

- Code review: cấm {{synchronized}} bao quanh I/O trong code chạy trên virtual thread executor. Tìm hết các khối {{synchronized}} và đánh giá có I/O không.
- JVM flag: luôn bật {{-Djdk.tracePinnedThreads}} trong staging/production Java 21+ để phát hiện pin sớm.
- Load test: chạy tải cao trên virtual thread executor, đo pinned count và carrier thread utilization. Nếu pinned > 0 hoặc carrier cạn → có vấn đề.
- Dependency audit: thư viện legacy dùng synchronized trong callback/virtual thread cần được-wrap hoặc chạy trên platform thread.

> Senior tip: Virtual thread không phải "bàn phím siêu tốc" cho mọi workload. Ưu thế lớn nhất là ở I/O-blocking cao độ **không có synchronized**. Một khối {{synchronized}} chứa I/O chặn trong virtual thread biến ưu thế nhẹ nhàng thành hạn chế nặng nề: carrier thread bị chiếm, virtual thread không thể unmount, throughput sụt. Luôn hỏi: "Code trong virtual thread này có chạy trong synchronized không? Có gọi I/O chặn không?". Nếu có cả hai, đó là địa điểm pin virtual thread.
`,
  rubric: [
    'Chỉ ra đúng: virtual thread bị pin bởi synchronized chứa I/O, carrier thread cạn (3 carrier trên 4 vCPU), virtual thread khác xếp hàng chờ carrier.',
    'Trích dẫn artifact: jstack có nhiều thread PINNED, stack chứa FileOutputStream.writeBytes trong synchronized; carrier ForkJoinPool.commonPool-worker-0..2 đều RUNNABLE ghi file, không rảnh.',
    'Giải thích cơ chế: virtual thread unmount khi chờ I/O thông thường, nhưng KHÔNG unmount khi trong synchronized/native call → pin → carrier không nhường cho virtual thread khác.',
    'Đề xuất sửa: thay synchronized bằng ReentrantLock (không pin), hoặc đẩy I/O ra executor riêng; bật -Djdk.tracePinnedThreads để phát hiện pin.',
    'Phòng ngừa: code review cấm synchronized bao quanh I/O trên virtual thread, JVM flag trace pinned, load test đo pinned count.'
  ],
  tags: ['virtual-thread', 'pinning', 'synchronized', 'carrier-thread', 'java21', 'fiber', 'throughput']
},
{
  id: 'lab-thread-058',
  category: 'thread',
  title: 'ReentrantReadWriteLock viết đói do storm read lock — writer chờ vĩnh viễn, giá cũ hiển thị',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN Catalog** (Spring Boot 3.4, Java 21, 3 pod, Tomcat 200 thread) quản lý danh mục sản phẩm. Đọc sản phẩm xảy ra nhiều gấp trăm lần so với viết (cập nhật giá, tồn kho). Team dùng {{ReentrantReadWriteLock}} để cho nhiều thread đọc song song, chỉ một thread viết:

~~~java
private final ReadWriteLock rwLock = new ReentrantReadWriteLock();
private final Lock readLock = rwLock.readLock();
private final Lock writeLock = rwLock.writeLock();

public Product getProduct(String id) {
    readLock.lock();
    try { return products.get(id); }
    finally { readLock.unlock(); }
}

public void updatePrice(String id, BigDecimal price) {
    writeLock.lock();   // BUG: viết đói vì read lock storm
    try { products.put(id, newProduct(price)); }
    finally { writeLock.unlock(); }
}
~~~

Lúc **14:30 ngày 10/12/2026** flash sale, hàng trăm khách đọc trang sản phẩm liên tục. Thread dump cho thấy **writer thread {{catalog-writer-1}} WAITING (parking) chờ write lock** hơn 30 giây, trong khi hàng chục reader thread giữ read lock xoay vòng (mỗi reader nhả rồi reader mới lại lấy). Giá sản phẩm không cập nhật kịp, khách mua bằng giá cũ, doanh nghiệp bị lỗ. CPU pod ~12%, không deadlock, DB rảnh.

**Dữ liệu thu thập:** jstack lúc sự cố, log ứng dụng (writer waiting), metric read/write lock wait time.

**Tóm tắt:** {{ReentrantReadWriteLock}} default **không công bằng** (non-fair): khi write lock đang chờ, các read lock mới đến **vẫn được phép lấy read lock** (vì read lock có thể chia sẻ). Điều này khiến write lock bị đói vĩnh viễn nếu luồng read liên tục. Writer chờ mãi, giá không cập nhật. Sửa bằng cách dùng {{ReentrantReadWriteLock(true)}} (fair mode) hoặc tách đường đọc/viết, dùng StampedLock, hoặc đẩy viết sang hàng đợi riêng.

### Nguyên nhân gốc

{{ReentrantReadWriteLock}} có hai chế độ:
- **Non-fair (mặc định):** Khi write lock được release, write lock có ưu tiên cao hơn read lock, **nhưng** các read lock đang chờ trong queue **không bị chặn** bởi write lock đang chờ. Nên nếu luôn có thread đọc mới đến và lấy read lock, write lock (đang chờ trong queue) có thể bị delay vô hạn.
- **Fair ({{new ReentrantReadWriteLock(true)}}):** Thread được cấp lock theo thứ tự đến. Write lock chờ sẽ chặn các read lock mới, nhưng throughput đọc giảm do phải xếp hàng.

Ở đây, flash sale tạo ra hàng trăm request đọc/giây. Mỗi reader lấy read lock, đọc xong nhả, reader mới lại lấy. Write lock (giá) đang chờ trong queue nhưng không bao giờ đủ điều kiện lấy vì luôn có reader khác cầm read lock. Chain: writeLock.lock() → WAITING (parking) trên AQS queue → không bao giờ được grant.

### Dẫn chứng

- Jstack: {{catalog-writer-1}} {{WAITING (parking)}} tại {{java.util.concurrent.locks.LockSupport.park}} ← {{AbstractQueuedSynchronizer.acquire}} ← {{ReentrantReadWriteLock$WriteLock.lock}} ← {{CatalogService.updatePrice}}. Không thread nào đang giữ write lock (write lock không tồn tại, writer đang chờ grant).
- Hàng chục reader thread {{catalog-reader-N}} ở các trạng thái khác nhau, số liệu log cho thấy read lock được lấy và nhả liên tục (mỗi vài ms một lượt).
- Log: dòng WARN từ {{CatalogService}} ghi {{updatePrice waiting for write lock 30000ms}} — writer đã chờ 30 giây chưa lấy được lock.
- Metric: write lock wait time tăng từ <1ms lên >30s, read lock acquire count cao (~500/s), write lock acquire count = 0 trong khoảng sự cố.
- CPU 12%: thread chờ lock không tiêu CPU; không phải CPU bottleneck.

### Cách sửa

**Ngắn hạn (hotfix):**
- Khởi tạo lock ở chế độ công bằng: {{new ReentrantReadWriteLock(true)}} — write lock chờ sẽ chặn reader mới, writer cuối cùng lấy được lock. Trade-off: throughput đọc giảm một chút do reader cũng phải xếp hàng.
- Hoặc giới hạn thời gian giữ read lock, đọc nhanh, tránh xử lý nặng trong read lock.

**Dài hạn (root cause fix):**
1. **StampedLock** (Java 8+): hỗ trợ optimistic read, không chặn writer nhiều như read lock storm. Code phức tạp hơn nhưng hiệu năng tốt hơn cho read-mostly.
2. **Tách đường đọc/viết:** Viết ghi vào hàng đợi (Kafka/queue), consumer xử lý viết tuần tự. Đọc từ cache (Caffeine/Redis) không qua lock.
3. **CopyOnWriteArrayList / ConcurrentHashMap:** Nếu danh sách sản phẩm không quá lớn, dùng cấu trúc không cần lock rõ ràng.
4. **Versioning / optimistic concurrency:** Đọc không lock, viết dùng CAS hoặc DB version, xử lý conflict khi xảy ra.

| Cách | Writer đói? | Throughput đọc? | Phức tạp |
|------|-------------|-----------------|----------|
| ReentrantReadWriteLock non-fair (hiện tại) | Có (đói) | Cao | Thấp |
| ReentrantReadWriteLock fair | Không | Trung bình | Thấp |
| StampedLock optimistic read | Không | Cao nhất | Cao |
| Hàng đợi viết + cache đọc | Không | Cao nhất | Cao (thêm hạ tầng) |

### Phòng ngừa

- **Code review:** Khi dùng {{ReentrantReadWriteLock}}, phải quyết định fair vs non-fair và ghi nhận lý do. Nếu có writer và read volume cao, cân nhắc fair mode hoặc StampedLock.
- **Monitoring:** Metric {{read_lock_wait_time}}, {{write_lock_wait_time}}, {{write_lock_acquire_count}}. Alert khi write lock wait > 1s hoặc write acquire = 0 trong khi read acquire > 0.
- **Load test:** Mô phỏng read-heavy burst đồng thời với write, đo thời gian writer chờ read lock.
- **Thay thế:** Nếu chỉ cần đọc/viết cấu trúc dữ liệu, ưu tiên {{ConcurrentHashMap}}, {{CopyOnWriteArrayList}} thay vì tự quản lý lock.

> Senior tip: ReadWriteLock non-fair là "thủ phạm âm thầm" trong hệ thống đọc nhiều viết ít: write lock có thể đói vĩnh viễn vì read lock liên tục được cấp. Luôn đo thời gian chờ của viết, không chỉ đọc. Nếu viết quan trọng (giá, tồn kho), hãy dùng fair mode hoặc tốt hơn là tách đường viết sang hàng đợi riêng, đọc từ cache không qua lock.
`,
  artifacts: [
    {
      name: 'jstack-rwlock-starve.txt',
      lang: 'text',
      content: `2026-12-10 14:35:00
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"catalog-writer-1" #51 daemon prio=5 os_prio=0 cpu=120.45ms elapsed=3600.50s tid=0x00007fb0a91e4000 nid=30241 waiting on condition  [0x00007fb03affc000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for <0x00000007b3a01c88> (a java.util.concurrent.locks.ReentrantReadWriteLock$NonfairSync)
        at java.util.concurrent.locks.LockSupport.park(java.base@21.0.4/LockSupport.java:221)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer.acquire(java.base@21.0.4/AbstractQueuedSynchronizer.java:754)
        at java.util.concurrent.locks.ReentrantReadWriteLock$WriteLock.lock(java.base@21.0.4/ReentrantReadWriteLock.java:959)
        at vn.pay.catalog.CatalogService.updatePrice(CatalogService.java:51)

"catalog-reader-7" #52 daemon prio=5 os_prio=0 cpu=312.44ms elapsed=3600.50s tid=0x00007fb0a9372000 nid=30242 runnable  [0x00007fb0372fc000]
   java.lang.Thread.State: RUNNABLE
        at vn.pay.catalog.CatalogService.getProduct(CatalogService.java:41)

... (hang chuc catalog-reader-N lay/nha read lock lien ket, moi it it ms mot luot)

# Ghi chu on-call:
#   Chi co 1 thread catalog-writer-1 WAITING cho write lock, khong thread nao GHI write lock (writer dang cho grant)
#   Hang chuc reader catalog-reader-N o cac trang thai khac nhau, read lock duoc lay va nha lien ket (moi it it ms mot luot)
#   Khong co deadlock, chi la write lock bi do i boi read storm`
    },
    {
      name: 'catalog-writer-starve.log',
      lang: 'text',
      content: `2026-12-10 14:30:00.112  INFO 1 --- [catalog-writer-1] vn.pay.catalog.CatalogService : updatePrice start product=P-999 newPrice=125000
2026-12-10 14:30:30.003  WARN 1 --- [catalog-writer-1] vn.pay.catalog.CatalogService : updatePrice waiting for write lock 30000ms
2026-12-10 14:31:00.000  WARN 1 --- [catalog-reader-12] vn.pay.catalog.CatalogService : getProduct read lock acquired count=450/s`
    }
  ],
  questions: [
    'Tai sao writer catalog-writer-1 cho write lock vin vi nhien reader lien ket lay/nha read lock?',
    'Phan biet ReentrantReadWriteLock non-fair (mac dinh) va fair mode trong truong hop nay.',
    'Sua the nao (fair mode, StampedLock, tach duong viet/doc) va trade-off cua moi cach?'
  ],
  hints: [
    'Non-fair mode: write lock dang cho khong chan read lock moi -> read storm lam write doi vin vi nhien.',
    'Fair mode: write lock cho se chan reader moi, nhung throughput doc giam.',
    'StampedLock ho tro optimistic read, khong chan writer nhieu nhu read lock storm.'
  ],
  answer: `**Tóm tắt:** {{ReentrantReadWriteLock}} mặc định **không công bằng** (non-fair): khi write lock đang chờ, các read lock mới đến vẫn được phép lấy read lock (vì read lock có thể chia sẻ). Điều này khiến write lock bị đói vĩnh viễn nếu luồng read liên tục. Writer {{catalog-writer-1}} chờ write lock hơn 30 giây, giá sản phẩm không cập nhật kịp, khách mua bằng giá cũ. Sửa: dùng {{ReentrantReadWriteLock(true)}} (fair mode) hoặc tách đường đọc/viết, dùng StampedLock, hoặc đẩy viết sang hàng đợi riêng.

### Nguyên nhân gốc

**ReentrantReadWriteLock là gì và hai chế độ:** Là khóa cho phép nhiều thread đọc song song nhưng chỉ một thread viết độc quyền. Có hai chế độ:
- **Non-fair (mặc định):** Khi write lock được release, write lock có ưu tiên cao hơn read lock, nhưng các read lock đang chờ trong queue không bị chặn bởi write lock đang chờ. Nên nếu luôn có thread đọc mới đến và lấy read lock, write lock (đang chờ trong queue) có thể bị delay vô hạn.
- **Fair ({{new ReentrantReadWriteLock(true)}}):** Thread được cấp lock theo thứ tự đến. Write lock chờ sẽ chặn các read lock mới, nhưng throughput đọc giảm do reader cũng phải xếp hàng.

**Ở đây:** Flash sale tạo ra hàng trăm request đọc/giây. Mỗi reader lấy read lock, đọc xong nhả, reader mới lại lấy. Write lock (giá) đang chờ trong queue nhưng không bao giờ đủ điều kiện lấy vì luôn có reader khác cầm read lock. Chain: writeLock.lock() → WAITING (parking) trên AQS queue → không bao giờ được grant. Đây là **write starvation** do read lock storm, không phải deadlock.

### Dẫn chứng

- Jstack: {{catalog-writer-1}} {{WAITING (parking)}} tại {{ReentrantReadWriteLock$WriteLock.lock}} ← {{CatalogService.updatePrice(CatalogService.java:51)}}. Không thread nào đang giữ write lock (writer đang chờ grant).
- Hàng chục reader thread {{catalog-reader-N}} lấy/nhả read lock liên tục (mỗi vài ms một lượt).
- Log: dòng WARN ghi {{updatePrice waiting for write lock 30000ms}} — writer đã chờ 30 giây chưa lấy được lock.
- Metric: write lock wait time tăng từ <1ms lên >30s, read lock acquire count cao (~500/s), write lock acquire count = 0 trong khoảng sự cố.
- CPU 12%: thread chờ lock không tiêu CPU; không phải CPU bottleneck.

### Cách sửa

**Ngắn hạn (hotfix):**
- Khởi tạo lock ở chế độ công bằng: {{new ReentrantReadWriteLock(true)}} — write lock chờ sẽ chặn reader mới, writer cuối cùng lấy được lock. Trade-off: throughput đọc giảm một chút do reader cũng phải xếp hàng.
- Hoặc giới hạn thời gian giữ read lock, đọc nhanh, tránh xử lý nặng trong read lock.

**Dài hạn (root cause fix):**
1. **StampedLock** (Java 8+): hỗ trợ optimistic read, không chặn writer nhiều như read lock storm. Code phức tạp hơn nhưng hiệu năng tốt hơn cho read-mostly.
2. **Tách đường đọc/viết:** Viết ghi vào hàng đợi (Kafka/queue), consumer xử lý viết tuần tự. Đọc từ cache (Caffeine/Redis) không qua lock.
3. **CopyOnWriteArrayList / ConcurrentHashMap:** Nếu danh sách sản phẩm không quá lớn, dùng cấu trúc không cần lock rõ ràng.
4. **Versioning / optimistic concurrency:** Đọc không lock, viết dùng CAS hoặc DB version, xử lý conflict khi xảy ra.

| Cách | Writer đói? | Throughput đọc? | Phức tạp |
|------|-------------|-----------------|----------|
| ReentrantReadWriteLock non-fair (hiện tại) | Có (đói) | Cao | Thấp |
| ReentrantReadWriteLock fair | Không | Trung bình | Thấp |
| StampedLock optimistic read | Không | Cao nhất | Cao |
| Hàng đợi viết + cache đọc | Không | Cao nhất | Cao (thêm hạ tầng) |

### Phòng ngừa

- Code review: Khi dùng {{ReentrantReadWriteLock}}, phải quyết định fair vs non-fair và ghi nhận lý do. Nếu có writer và read volume cao, cân nhắc fair mode hoặc StampedLock.
- Monitoring: Metric {{read_lock_wait_time}}, {{write_lock_wait_time}}, {{write_lock_acquire_count}}. Alert khi write lock wait > 1s hoặc write acquire = 0 trong khi read acquire > 0.
- Load test: Mô phỏng read-heavy burst đồng thời với write, đo thời gian writer chờ read lock.
- Thay thế: Nếu chỉ cần đọc/viết cấu trúc dữ liệu, ưu tiên {{ConcurrentHashMap}}, {{CopyOnWriteArrayList}} thay vì tự quản lý lock.

> Senior tip: ReadWriteLock non-fair là "thủ phạm âm thầm" trong hệ thống đọc nhiều viết ít: write lock có thể đói vĩnh viễn vì read lock liên tục được cấp. Luôn đo thời gian chờ của viết, không chỉ đọc. Nếu viết quan trọng (giá, tồn kho), hãy dùng fair mode hoặc tốt hơn là tách đường viết sang hàng đợi riêng, đọc từ cache không qua lock.
`,
  rubric: [
    'Chỉ ra đúng: ReentrantReadWriteLock non-fair, write lock đói vì read liên tục được cấp, writer WAITING chờ write lock >30s, không deadlock.',
    'Trích dẫn artifact: catalog-writer-1 WAITING tại ReentrantReadWriteLock$WriteLock.lock; hàng chục reader lấy/nhả read lock liên tục; log updatePrice waiting 30s; write acquire = 0, read acquire cao.',
    'Giải thích cơ chế non-fair: write lock đang chờ không chặn read lock mới → read storm làm write đói vĩnh viễn; fair mode chặn reader mới khi write đang chờ.',
    'Đề xuất sửa: fair mode (new ReentrantReadWriteLock(true)), StampedLock, hoặc hàng đợi viết + cache đọc; nêu trade-off bảng.',
    'Phòng ngừa: code review quyết định fair/non-fair, metric write_lock_wait_time, load test read-heavy burst + write.'
  ],
  tags: ['readwritelock', 'write-starvation', 'read-storm', 'fair-mode', 'stampedlock', 'concurrency']
},
{
  id: 'lab-thread-059',
  category: 'thread',
  title: 'Batch job treo mãi vì CountDownLatch chưa countDown khi task con lỗi',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN Reconcile** (Java 21, Spring Boot 3.4) chạy đối soát cuối ngày. Job chia 5 000 giao dịch thành 50 partition, gửi 50 task đến ExecutorService cố định 10 thread. Mỗi task xử lý xong gọi {{countDown()}} trên một {{CountDownLatch(50)}}; luồng chính gọi {{await()}} chờ tất cả xong rồi xuất báo cáo.

{{CountDownLatch}} là bộ đồng bộ hóa Java đóng vai trò "cổng": khởi tạo với số N, mỗi {{countDown()}} giảm bộ đếm 1, thread gọi {{await()}} treo cho tới khi bộ đếm về 0 thì mới được tiếp tục.

**Triệu chứng:** Lúc **02:00 ngày 10/12/2026**, job bắt đầu; 49 partition hoàn thành, nhưng partition thứ 31 lỗi timeout khi gọi API đối soát. Task đó ném exception và kết thúc **không gọi countDown**. Luồng chính gọi {{await()}} và chờ mãi: job hiển thị "đang chạy" vĩnh viễn, không xuất báo cáo, không exception mới sau đó. CPU pod ~5%, heap ổn định, executor threads đều rảnh, không deadlock.

**Dữ liệu thu thập:** {{jcmd 1 Thread.print}} lúc 02:15, log ứng dụng, metric executor.`,
  artifacts: [
    {
      name: 'jstack-batch-hang.txt',
      lang: 'text',
      content: `2026-12-10 02:15:00
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"main" #1 [4097] prio=5 os_prio=0 cpu=1880.11ms elapsed=212.40s tid=0x00007f58ac028000 nid=4097 waiting on condition  [0x00007f58b33fe000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x0000000714a0f010> (a java.util.concurrent.locks.AbstractQueuedSynchronizer$ConditionObject)
        at java.util.concurrent.locks.LockSupport.park(java.base@21.0.4/LockSupport.java:221)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer.acquireSharedInterruptibly(AbstractQueuedSynchronizer.java:2153)
        at java.util.concurrent.CountDownLatch.await(CountDownLatch.java:213)
        at vn.pay.reconcile.BatchJob.run(BatchJob.java:44)

"reconcile-pool-1" #41 [4112] prio=5 os_prio=0 cpu=312.44ms elapsed=205.10s tid=0x00007f58ac11a000 nid=4112 waiting on condition  [0x00007f5865bfd000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.4/Native Method)
        - parking to wait for  <0x0000000714a10028> (a java.util.concurrent.LinkedBlockingQueue)
        at java.util.concurrent.LinkedBlockingQueue.take(LinkedBlockingQueue.java:443)
        at java.util.concurrent.ThreadPoolExecutor.getTask(ThreadPoolExecutor.java:1070)
        at java.util.concurrent.ThreadPoolExecutor.runWorker(ThreadPoolExecutor.java:1144)
        at java.util.concurrent.ThreadPoolExecutor$Worker.run(ThreadPoolExecutor.java:642)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

... (reconcile-pool-2 den reconcile-pool-10 cung WAITING tai LinkedBlockingQueue.take, khong task nao dang chay)

# Ghi chu on-call:
#   executor threads het tat ca task (activeTaskCount = 0) nhung main van WAITING o CountDownLatch.await
#   bo dem con lai 1 (can 50, da countDown 49)`
    },
    {
      name: 'batch-hang.log',
      lang: 'text',
      content: `2026-12-10 02:00:15.118  INFO 1 --- [reconcile-pool-7] vn.pay.reconcile.PartitionTask : partition=31 start 50 giao dich
2026-12-10 02:00:45.200  WARN 1 --- [reconcile-pool-7] vn.pay.reconcile.PartitionTask : partition=31 loi API doi soat timeout 30000ms
2026-12-10 02:00:45.205 ERROR 1 --- [reconcile-pool-7] vn.pay.reconcile.PartitionTask : partition=31 exception java.sql.SQLException: Connection timeout (task ket thuc, KHONG goi countDown)
2026-12-10 02:01:00.000  WARN 1 --- [main] vn.pay.reconcile.BatchJob : job van dang cho CountDownLatch, bo dem con lai 1 (can 50, da countDown 49)
2026-12-10 02:15:00.000  WARN 1 --- [main] vn.pay.reconcile.BatchJob : van chua xoa sau 15 phut, activeTaskCount=0`
    }
  ],
  questions: [
    'Tai sao main thread WAITING ma tai CountDownLatch.await trong khi executor threads deu rang va khong co exception moi?',
    'Vay sao khong co deadlock nhung job van treo? Dieu kien nao cua CountDownLatch bi vi pham?',
    'Ban sua the nao (countDown trong finally, await co timeout) va cach test tai hien loi?'
  ],
  hints: [
    'Nhìn jstack: main thread WAITING tai CountDownLatch.await, executor threads WAITING tai LinkedBlockingQueue.take (da xu ly xong task, khong con task moi).',
    'Task partition 31 nem exception va ket thuc truoc khi countDown -> bo dem dung o 49/50, await() khong bao gia tra ve.',
    'CountDownLatch khong duoc reset; mot task quên countDown = cho vinh vien. Sua bang countDown() trong finally hoac await(timeout).'
  ],
  answer: `**Tóm tắt:** Job đối soát chia 50 partition; mỗi task phải gọi {{countDown()}} khi xong. Partition 31 lỗi API đối soát, ném exception và kết thúc **không gọi countDown**, nên bộ đếm CountDownLatch dừng vĩnh viễn ở 49. Luồng chính gọi {{await()}} và WAITING mãi vì điều kiện "bộ đếm = 0" không bao giờ thành. Đây **không phải deadlock** (không có thread nào giữ lock để chờ), chỉ là chờ điều kiện không bao giờ xảy ra. Sửa: gọi {{countDown()}} trong {{finally}} và dùng {{await()}} có timeout.

### Nguyên nhân gốc

**CountDownLatch là gì và vì sao cần:** Là bộ đồng bộ hóa Java như một "cổng kéo". Khởi tạo với số N (ở đây 50). Mọi thread gọi {{countDown()}} giảm bộ đếm 1; thread gọi {{await()}} sẽ treo ở trạng thái WAITING cho tới khi bộ đếm về 0, lúc đó tất cả thread chờ được đánh thức lại. Main thread dùng nó làm điểm hẹn (rendezvous): chờ 50 partition xử lý xong mới tổng hợp và xuất báo cáo.

**Hoạt động thế nào, bước một:**

1. Main tạo {{CountDownLatch(50)}} và submit 50 task PartitionTask lên executor (10 thread).
2. Mỗi task chạy xử lý một partition, xong gọi {{latch.countDown()}}. Bộ đếm giảm dần 50 -> 49 -> ... -> 0.
3. Khi bộ đếm = 0, JVM đánh thức main thread đang {{await()}}, main tiếp tục xuất báo cáo.

**Lỗi tại sao xảy ra:** Partition 31 gọi API đối soát bị timeout 30 giây, task ném {{java.sql.SQLException}} và kết thúc bất thường. Do code **không có {{finally}}**, dòng {{latch.countDown()}} sau xử lý không bao giờ chạy cho task này. Bộ đếm dừng vĩnh viễn ở 49 (chỉ thiếu 1), main thread WAITING mãi tại {{CountDownLatch.await}}. Executor threads xử lý xong các task còn lại rồi về hàng đợi {{LinkedBlockingQueue.take}}, nên CPU thấp, không deadlock, không exception mới — chỉ chờ mãi.

### Dẫn chứng

- Jstack: main thread {{WAITING (parking)}} tại {{CountDownLatch.await(CountDownLatch.java:213)}} ← {{BatchJob.run(BatchJob.java:44)}}.
- Executor threads {{reconcile-pool-1..10}} đều {{WAITING}} tại {{LinkedBlockingQueue.take}} — đã rảnh, không task nào đang chạy.
- Log: partition=31 ném exception SQLException, sau đó **không có dòng countDown**; dòng log cuối ghi "bo dem con lai 1 (can 50, da countDown 49)".
- Metric: activeTaskCount = 0 nhưng job chưa xong — xác nhận chờ latch chứ không phải chờ task.

### Cách sửa

**Sửa gốc: countDown() luôn chạy trong {{finally}}:**

~~~java
public void run() {
    try {
        processPartition();           // co the loi
    } catch (Exception e) {
        log.error("Partition loi", e); // ghi loi, khong bo qua im lat
    } finally {
        latch.countDown();            // LUON giam bo dem, neu task co loi hay khong
    }
}
~~~

Với cách này, ngay cả khi partition lỗi, bộ đếm vẫn giảm về 0 và main thread được đánh thức.

**Bảo vệ thêm: await có timeout.** Không bao giờ dùng {{await()}} không timeout trên production:

~~~java
boolean ok = latch.await(30, TimeUnit.SECONDS);
if (!ok) {
    log.error("CountDownLatch het han, con {} task chua xong", latch.getCount());
    // xoa bao cao tam thoi, alert duy tri
}
~~~

**Cách thay thế hiện đại:** Dùng {{CompletableFuture.allOf(futures).join()}} hoặc {{ExecutorService.invokeAll()}} với timeout — tránh quản lý bộ đếm tay.

### Phòng ngừa

- Code review: mọi {{CountDownLatch.countDown()}} phải nằm trong {{finally}} (hoặc trong tất cả nhánh {{catch}}).
- Không swallow exception im lẽm: bắt exception phải ghi log và vẫn gọi {{countDown()}}.
- Giám sát: alert khi {{await()}} không trả về trong ngưỡng (ví dụ > 2 chu kỳ).
- Test tái hiện: viết test gửi task ném exception, assert job không treo vĩnh viễn (dùng {{assertTimeoutPreemptively}}).

> Senior tip: CountDownLatch là "cổng một chiều" — một task quên countDown làm cổng khóa vĩnh viễn, không tự mở lại. Luôn đặt countDown trong finally và đừng bao giờ await() không timeout trên luồng production. Nếu cần khởi động lạiCountdown, hãy dùng {{CyclicBarrier}} hoặc {{Phaser}} thay vì cố reset CountDownLatch (lớp này không có phương thức reset).`,
  rubric: [
    'Chỉ ra main WAITING tai CountDownLatch.await, executor threads deu rang, khong co deadlock (khong co vong cho lock).',
    'Trich dan jstack (main o CountDownLatch.await) va log (partition 31 loi SQLException, bo dem dung 49/50, khong co dong countDown sau loi).',
    'De xua: countDown() trong finally, await(co timeout), hoac CompletableFuture.allOf / invokeAll thay quan ly bo dem tay.',
    'Phong ngua: code review countDown o finally, ghi log exception, giiam sat await khong tra ve, test tai hien task loi.'
  ],
  tags: ['countdownlatch', 'await', 'batch', 'exception-handling', 'finally', 'thread-starvation', 'jstack']
},
{
  id: 'lab-thread-060',
  category: 'thread',
  title: 'Consumer cho mai hoac doc hang trong khi sai wait() - notify() (if thay vi while, notify thay vi notifyAll)',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN Routing** (Java 17, Spring Boot 3.2) tự triển khai hàng đợi task nội bộ dùng {{wait()}} / {{notify()}} trên monitor của hàng đợi:

~~~java
public synchronized Task take() {
    if (queue.isEmpty()) {        // BUG: phai dung while
        wait();
    }
    return queue.remove();
}

public synchronized void put(Task t) {
    queue.add(t);
    notify();                     // BUG: phai dung notifyAll()
}
~~~

{{wait()}} / {{notify()}} / {{notifyAll()}} là phương thức của {{Object}} dùng đồng bộ hóa luồng qua monitor: {{wait()}} treo luồng hien tai va nhả monitor; {{notify()}} đánh thức một luồng đang {{wait()}} trên monitor đó; {{notifyAll()}} đánh thức tất cả luồng đang chờ.

**Triệu chứng:** Lúc cao điểm, có 3 consumer thread và 1 producer. Producer put 3 item rồi gọi {{notify()}} lần cuối **trước khi** bất kỳ consumer nào gọi {{wait()}} → tín hiệu bị mất (lost wakeup). Consumer sau đó gọi {{take()}}, thấy hàng rỗng, gọi {{wait()}} và chờ mãi dù hàng đợi vẫn còn item. Còn trường hợp khác: consumer thức dậy do "spurious wakeup" (thức dậy mà không có {{notify()}}) trong khi hàng vẫn rỗng → {{queue.remove()}} ném {{NoSuchElementException}}. Kết quả: p99 API treo, một số task không bao giờ được xử lý, có exception lẻ tẻ.

**Dữ liệu thu thập:** {{jcmd 1 Thread.print}} lúc sự cảnh, log ứng dụng.`,
  artifacts: [
    {
      name: 'jstack-wait-notify.txt',
      lang: 'text',
      content: `2026-12-10 11:00:00
Full thread dump OpenJDK 64-Bit Server VM (17.0.11+9-LTS-166 mixed mode, sharing):

"consumer-1" #51 [5021] daemon prio=5 os_prio=0 cpu=2211.30ms elapsed=95101.92s tid=0x00007fb0a91e4000 nid=5021 waiting on condition  [0x00007fb03affd000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@17.0.11/Native Method)
        at java.lang.Object.wait(java.base@17.0.11/Object.java:366)
        at vn.pay.routing.TaskQueue.take(TaskQueue.java:22)

"consumer-2" #52 [5022] daemon prio=5 os_prio=0 cpu=1987.04ms elapsed=95101.80s tid=0x00007fb0a9372000 nid=5022 waiting on condition  [0x00007fb0372fc000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@17.0.11/Native Method)
        at java.lang.Object.wait(java.base@17.0.11/Object.java:366)
        at vn.pay.routing.TaskQueue.take(TaskQueue.java:22)

"producer-1" #53 [5023] daemon prio=5 os_prio=0 cpu=120.40ms elapsed=95100.10s tid=0x00007fb0a94a4000 nid=5023 runnable  [0x00007fb03bffc000]
   java.lang.Thread.State: RUNNABLE
        at vn.pay.routing.Producer.run(Producer.java:30)

# Ghi chu on-call:
#   3 consumer thread deu WAITING o Object.wait (TaskQueue.take hang 22)
#   log co NoSuchElementException o TaskQueue.take (remove khoi hang rong) va item con lai nhung consumer dang wait`
    },
    {
      name: 'routing-waitnotify.log',
      lang: 'text',
      content: `2026-12-10 10:58:00.112  INFO 1 --- [producer-1] vn.pay.routing.Producer : put task=T-1001
2026-12-10 10:58:00.115  INFO 1 --- [producer-1] vn.pay.routing.Producer : put task=T-1002
2026-12-10 10:58:00.118  INFO 1 --- [producer-1] vn.pay.routing.Producer : put task=T-1003 va goi notify()
2026-12-10 10:58:01.003  WARN 1 --- [consumer-1] vn.pay.routing.TaskQueue : NoSuchElementException at TaskQueue.take (hang rong, remove that bai)
2026-12-10 10:58:05.000  WARN 1 --- [consumer-2] vn.pay.routing.TaskQueue : con lai 1 task trong hang nhung consumer-2 dang wait o TaskQueue.take`
    }
  ],
  questions: [
    'Tai sao consumer cho ma tai Object.wait nhung hang/doi con item? Va tai sao take() lai nem NoSuchElementException tren hang rong?',
    'Phan biet wait() o if va while; notify() va notifyAll(); spurious wakeup la gi?',
    'Sua the nao va tai sao khong nen tu trien khai wait()/notify()?'
  ],
  hints: [
    'wait() phai nam trong while (queue.isEmpty()) de kiem tra lai dieu kien sau khi thuc day.',
    'notify() chi thuc day mot luong; notifyAll() thuc day tat ca consumer, moi luong kiem tra lai dieu kien trong while.',
    'Spurious wakeup: luong thuc day ma khong co notify() — phai kiem tra lai dieu kien, khong duoc tuong tu thuc day la du lieu da sang.'
  ],
  answer: `**Tóm tắt:** Hàng đợi tự triển khai có hai lỗi cùng lúc: (1) {{wait()}} nằm trong {{if}} thay vì {{while}} → consumer thức dậy do "spurious wakeup" khi hàng vẫn rỗng, {{queue.remove()}} ném {{NoSuchElementException}}; (2) {{notify()}} thay vì {{notifyAll()}} → chỉ đánh thức một consumer, và trường hợp producer gọi {{notify()}} trước khi consumer gọi {{wait()}} thì tín hiệu bị mất (lost wakeup), consumer chờ mãi dù hàng còn item. Sửa: dùng {{while (queue.isEmpty()) wait()}} và {{notifyAll()}}, hoặc tốt hơn là dùng {{ArrayBlockingQueue}} đã xử lý đúng.

### Nguyên stammen gốc

**wait()/notify()/notifyAll() là gì và vì sao cần:** Là phương thức của {{Object}} để các luồng trao đổi tín hiệu qua "monitor" (ổ khóa gắn với mỗi object). {{wait()}} treo luồng hiện tại, nhả monitor, và đợi tín hiệu; {{notify()}} đánh thức **một** luồng đang chờ trên monitor đó; {{notifyAll()}} đánh thức **tất cả** luồng đang chờ. Ví dụ đời thường: phòng họp có một chiếc chìa khóa (monitor). {{wait()}} = bạn rời phòng, để chìa khóa ở bàn, ngồi chờ ngoài hành lang. {{notify()}} = chỉ gọi một người ngoài hành lang vào lấy chìa khóa. {{notifyAll()}} = gọi mọi người vào, mỗi người kiểm tra xem còn chìa khóa hay không.

**Lỗi 1: wait() trong if (spurious wakeup).** Luồng consumer gọi {{take()}}, thấy {{queue.isEmpty()}} là true, gọi {{wait()}}. Sau đó consumer thức dậy mà **không** có producer nào gọi {{notify()}} — gọi là "spurious wakeup" (thức dậy giả), do JVM hoặc hệ điều hành có thể đánh thức luồng bất cứ lúc nào. Nếu code dùng {{if}}, consumer bỏ qua kiểm tra, tiếp tục chạy {{queue.remove()}} trên hàng rỗng → ném {{NoSuchElementException}}. Phải dùng {{while (queue.isEmpty()) wait()}} để mỗi lần thức dậy kiểm tra lại điều kiện.

**Lỗi 2: notify() thay vì notifyAll() (lost wakeup).** {{notify()}} chỉ đánh thức một luồng ngẫu nhiên đang chờ. Trường hợp điển hình: producer put item và gọi {{notify()}} lúc **chưa có consumer nào gọi {{wait()}}** → tín hiệu bị mất hoàn toàn. Consumer sau đó gọi {{take()}}, thấy rỗng, gọi {{wait()}} và chờ mãi, dù hàng đợi vẫn có item. Nếu dùng {{notifyAll()}}, tất cả consumer thức dậy, mỗi kiểm tra lại trong {{while}}, thread nào thấy hàng không rỗng sẽ lấy item.

**Ví dụ cụ thể:** Producer put T-1001, T-1002, T-1003 rồi notify() khi chưa có consumer wait → 3 tín hiệu bị mất thành 1 (hoặc 0). Consumer-1 và consumer-2 sau đó đều wait() → chỉ một được thức, kia chờ mãi.

### Dẫn chứng

- Jstack: consumer-1 và consumer-2 đều {{WAITING (parking)}} tại {{Object.wait(Object.java:366)}} ← {{TaskQueue.take(TaskQueue.java:22)}}.
- Log: dòng {{NoSuchElementException at TaskQueue.take}} (xóa từ hàng rỗng) và dòng "con lai 1 task trong hang nhung consumer-2 dang wait" — hàng còn item nhưng consumer chờ.
- Producer-1 đã chạy xong (RUNNABLE hoặc kết thúc), không còn gọi notify → không ai đánh thức consumer-2.

### Cách sửa

**Sửa code tự triển khai:**

~~~java
public synchronized Task take() {
    while (queue.isEmpty()) {        // while, khong if
        wait();
    }
    return queue.remove();
}

public synchronized void put(Task t) {
    queue.add(t);
    notifyAll();                     // thuc day tat ca consumer
}
~~~

**Cách tốt hơn (khuyên dùng):** Không tự triển khai wait()/notify(). Dùng cấu trúc sẵn có của {{java.util.concurrent}}:
- {{ArrayBlockingQueue}}: {{put()}} chặn khi đầy, {{take()}} chặn khi rỗng, đã xử lý đúng wait/notify bên trong.
- {{ConcurrentLinkedQueue}}: không chặn, dùng khi không cần chờ.

~~~java
private final BlockingQueue<Task> queue = new ArrayBlockingQueue<>(1000);

public void put(Task t) throws InterruptedException {
    queue.put(t);
}

public Task take() throws InterruptedException {
    return queue.take();
}
~~~

### Phòng ngừa

- Code review: cấm viết wait()/notify() tay trên hot path; nếu bắt buộc, wait() phải trong {{while}} và dùng {{notifyAll()}} (không phải {{notify()}}).
- Ưu tiên {{java.util.concurrent}} (BlockingQueue, ConcurrentLinkedQueue, Semaphore, CountDownLatch) đã được kiểm định.
- Test tải cao: giả lập nhiều consumer và producer cùng lúc để bịt lỗi lost wakeup và spurious wakeup.
- Giám sát: số thread WAITING tại Object.wait bất thường là dấu hiệu hàng đợi tự triển khai bị lỗi.

> Senior tip: wait()/notify() là công cụ thấp cấp và rất dễ sai (spurious wakeup, lost wakeup, quên kiểm tra điều kiện, notify sai luông). Quy tắc vàng: **không bao giờ tự viết wait()/notify() trên code nghiệp vụ** — dùng {{java.util.concurrent}}. Nếu phỏng vấn hỏi "sai lầm phổ biến nhất với wait()/notify()", hãy trả lời: dùng {{if}} thay vì {{while}} quanh {{wait()}}, và dùng {{notify()}} thay vì {{notifyAll()}} khiến một luồng có thể chờ mãi.`,
  rubric: [
    'Chỉ ra hai loi: wait() o if (spurious wakeup, remove hang rong -> NoSuchElementException) va notify() thay vi notifyAll() (lost wakeup, consumer cho ma hang con item).',
    'Trich dan jstack (consumer WAITING o Object.wait tai TaskQueue.take) va log (NoSuchElementException, con lai task nhung consumer dang wait).',
    'Giai explain wait()/notify()/notifyAll() qua monitor, spurious wakeup, tai sao while + notifyAll chuan.',
    'De xua: while (queue.isEmpty()) wait(), notifyAll(), hoac dung ArrayBlockingQueue/ConcurrentLinkedQueue thay tu trien khai.'
  ],
  tags: ['wait-notify', 'notifyall', 'spurious-wakeup', 'monitor', 'concurrency', 'jstack', 'blockingqueue']
}
,
{
  id: 'lab-thread-061',
  category: 'thread',
  title: 'parallelStream cho I/O làm nghẽn cả service',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN Report** service Spring Boot 3.4 (Java 21). Endpoint /reports/daily gọi list.parallelStream().map(this::fetchBankStatus) cho 200 giao dịch, mỗi fetch là HTTP call ~11s. ForkJoinPool.commonPool parallelism = 7 (pod 8 vCPU). Health check endpoint /actuator/health cũng dùng CompletableFuture.supplyAsync() (mặc định commonPool) để kiểm tra downstream.

**Triệu chứng:** 23:15 ngày 23/10/2026, CPU ~15% (I/O bound), throughput giảm 80%, health check timeout sau 10s, liveness probe failed, pod restart. Log **không có RejectedExecutionException** (commonPool không ném exception này), chỉ thấy task xếp hàng vô tận.

**Dữ liệu:** Thread dump và log pod.`,
  artifacts: [
    { name: 'jstack-parallelstream.txt', lang: 'text', content: `ForkJoinPool.commonPool-worker-1 ... RUNNABLE at vn.pay.report.BankClient.fetchStatus (socket read)
ForkJoinPool.commonPool-worker-2 ... RUNNABLE at BankClient.fetchStatus
...
ForkJoinPool.commonPool-worker-7 ... RUNNABLE at BankClient.fetchStatus
http-nio-8080-exec-12 ... WAITING at ForkJoinPool.awaitQuiescence
http-nio-8080-exec-13 ... RUNNABLE at ForkJoinPool.commonPool.registerWorker (health check queued)` },
    { name: 'report-pod.log', lang: 'text', content: `23:15:01 daily report start, 200 tx
23:15:01 parallelStream fetchStatus on commonPool
23:15:05 [WARN] HTTP call to bank-api latency p99=8.2s
23:15:11 [ERROR] Health check timeout after 10s (downstream check queued)
23:15:11 [WARN] Liveness probe failing, endpoint /actuator/health not responding
23:15:20 [INFO] 45/200 bank status fetched, 7 workers saturated
23:15:35 [INFO] 156/200 bank status fetched
23:15:42 daily report complete, 200/200 OK
23:15:43 [ERROR] Liveness probe failed 3x, kubelet restarting pod
23:15:45 [INFO] Pod restarted, commonPool recovered` },
  ],
  questions: [
    'Vì sao parallelStream làm nghẽn cả service? Chỉ ra thread nào bận và bằng chứng.',
    'ForkJoinPool.commonPool dành cho CPU-bound hay I/O-bound? Vì sao dùng cho HTTP call là sai?',
    'Tại sao health check timeout dù CPU thấp? Thiết kế lại để endpoint không block health check.'
  ],
  hints: [
    'commonPool là pool chung cho toàn JVM, parallelism = CPU-1. Nếu tất cả worker bận I/O thì mọi caller của parallelStream/CompletableFuture mặc định đều bị đói (starvation).',
    'jstack cho thấy worker-1..worker-7 RUNNABLE tại socket read (Net.poll); http-nio thread awaitQuiescence chờ parallelStream xong; health check thread queued/registerWorker.',
    'commonPool dùng unbounded work-stealing queue, KHÔNG ném RejectedExecutionException. Starvation biểu hiện là task xếp hàng chờ vô tận. Sửa: executor riêng cho I/O (ThreadPoolExecutor bounded), giữ commonPool cho CPU-bound; timeout + circuit breaker cho HTTP.'
  ],
  answer: `**Tóm tắt:** parallelStream mặc định dùng ForkJoinPool.commonPool (shared, thiết kế cho CPU-bound). Khi endpoint báo cáo gọi HTTP blocking cho 200 giao dịch qua parallelStream, 7 worker bị kẹt ở socket read ~11s. Health check dùng CompletableFuture (mặc định commonPool) bị xếp hàng chờ, timeout 10s → pod restart. CPU thấp (~15%) vì thread chủ yếu đợi I/O.

### Nguyên nhân gốc

ForkJoinPool.commonPool thiết kế cho CPU-bound task ngắn, parallelism = availableProcessors - 1. Dùng cho I/O blocking làm worker park trong socket read và không trả về pool. Với 7 worker, sau vài giây tất cả bận; submission mới (health check, request khác) xếp hàng trong queue unbounded và không bao giờ được chạy.

Code lỗi:

~~~java
public Report daily() {
    List<Tx> list = repo.findAllToday();
    return list.parallelStream()           // dùng commonPool
               .map(this::fetchBankStatus) // HTTP blocking ~11s
               .collect(Collectors.toList());
}

// Health check cũng dùng commonPool mặc định
@Component
class HealthIndicator implements org.springframework.boot.actuate.health.HealthIndicator {
    public Health health() {
        return CompletableFuture.supplyAsync(this::checkDownstream) // commonPool!
            .get(10, TimeUnit.SECONDS);
    }
}
~~~

### Dẫn chứng

- jstack: worker-1..worker-7 RUNNABLE tại BankClient.fetchStatus (sun.nio.ch.Net.poll).
- http-nio-8080-exec-12 WAITING tại ForkJoinPool.awaitQuiescence (chờ daily report xong).
- http-nio-8080-exec-13 RUNNABLE tại ForkJoinPool.commonPool.registerWorker (health check đang thử đăng ký worker mới vì pool bận).
- Log: health check timeout 10s; liveness probe failed; **không có RejectedExecutionException**.
- CPU ~15% xác nhận đây là I/O bound, không phải CPU saturation.

### Cách sửa

Executor riêng cho I/O, bounded queue, timeout rõ ràng:

~~~java
private final ExecutorService ioPool = new ThreadPoolExecutor(
    20, 20, 60L, TimeUnit.SECONDS,
    new ArrayBlockingQueue<>(500),
    new ThreadPoolExecutor.CallerRunsPolicy());

public Report daily() {
    List<CompletableFuture<Status>> fs = list.stream()
        .map(tx -> CompletableFuture.supplyAsync(() -> fetchBankStatus(tx), ioPool))
        .toList();
    // join với timeout tổng, handle exception từng task
    return fs.stream()
        .map(f -> { try { return f.get(15, TimeUnit.SECONDS); } catch (Exception e) { return Status.ERROR; } })
        .collect(Collectors.toList());
}

// Health check dùng executor riêng hoặc synchronous
@Component
class HealthIndicator implements org.springframework.boot.actuate.health.HealthIndicator {
    private final ExecutorService healthPool = Executors.newSingleThreadExecutor();
    public Health health() {
        try {
            return CompletableFuture.supplyAsync(this::checkDownstream, healthPool)
                .get(5, TimeUnit.SECONDS);
        } catch (Exception e) { return Health.down(e).build(); }
    }
}
~~~

Giữ parallelStream/commonPool chỉ cho CPU-bound. Bật monitoring số active worker commonPool (MBean java.util.concurrent.ForkJoinPool); alert > 80% capacity.

### Phòng ngừa

- Code review: cấm parallelStream/CompletableFuture.supplyAsync() mặc định cho I/O.
- Tách thread pool theo workload: cpuPool (commonPool), ioPool (bounded), scheduler.
- Test tải endpoint báo cáo **kèm** health check đồng thời.
- Timeout + circuit breaker (Resilience4j) cho HTTP ra ngoài.

> Senior tip: parallelStream trông "miễn phí" nhưng mượn commonPool — tài nguyên dùng chung của cả JVM. Một endpoint I/O chậm có thể làm chết cả pod vì health check cũng dùng chung pool. Quy tắc: I/O thì executor riêng bounded; commonPool chỉ cho CPU-bound ngắn. ForkJoinPool.commonPool **không ném RejectedExecutionException** (unbounded queue) — starvation biểu hiện là task chờ vô tận, không phải exception.`,
  rubric: [
    'Chỉ ra parallelStream dùng ForkJoinPool.commonPool (shared) và các worker đều bận I/O HTTP (socket read).',
    'Giải thích starvation: commonPool parallelism = CPU-1, I/O blocking làm worker không trả về pool, health check dùng CompletableFuture mặc định cũng bị đói.',
    'Sửa đúng: commonPool KHÔNG ném RejectedExecutionException (unbounded queue); biểu hiện là task chờ vô tận. Đề xuất executor riêng cho I/O (ThreadPoolExecutor bounded) và tách health check pool.',
    'Nêu phòng ngừa: code review, tách pool theo workload, test tải kèm health check, timeout + circuit breaker.'
  ],
  tags: ['parallelStream', 'ForkJoinPool', 'commonPool', 'starvation', 'thread-pool', 'jstack']
}

,
{
  id: 'lab-thread-062',
  category: 'thread',
  title: 'Deadlock giữa transaction DB và lock JVM khi huỷ đơn',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN Order** service Spring Boot 3.4 (Java 21, PostgreSQL 15, Hibernate 6). Hai luồng tương tác cùng một đơn hàng:

- **Luồng huỷ (cancel):** Nhận request huỷ đơn 42. Spring {{@Transactional}} mở transaction DB **trước**, rồi code vào {{synchronized(order)}} để cập nhật cache in-memory, cuối cùng commit DB.
- **Luồng thanh toán (pay):** Nhận request thanh toán đơn 42. Repository dùng {{LockModeType.PESSIMISTIC_WRITE}} ({{SELECT ... FOR UPDATE}}) khoá row DB **trước**, thành công rồi gọi {{OrderService.updateCache()}} (có {{synchronized}}) để cập nhật cache.

**Triệu chứng:** 10:22 ngày 24/10/2026, API huỷ và thanh toán đơn 42 treo. jstack: thread cancel BLOCKED chờ monitor JVM trong khi transaction DB đang mở; thread pay RUNNABLE (socket read chờ DB lock) nhưng thực chất đang chờ row lock. PostgreSQL {{pg_stat_activity}}: 2 transaction {{idle in transaction}} (cancel giữ row 42, pay chờ row 42). CPU thấp (~5%).

**Dữ liệu:** Thread dump và pg_stat_activity.`,
  artifacts: [
    { name: 'jstack-crosslock.txt', lang: 'text', content: `"cancel-42" #42 prio=5 os_prio=0 tid=0x... nid=0x... waiting for monitor entry [0x...]
   java.lang.Thread.State: BLOCKED (on object monitor)
    at vn.pay.order.OrderService.cancel(OrderService.java:38)
    - waiting to lock <0x000000076b8f8a0> (a vn.pay.order.Order)
    - locked <0x000000076b8f8b0> (a java.util.concurrent.ConcurrentHashMap)

"pay-42" #43 prio=5 os_prio=0 tid=0x... nid=0x... runnable [0x...]
   java.lang.Thread.State: RUNNABLE
    at java.net.SocketInputStream.socketRead0(Native Method)
    at java.net.SocketInputStream.socketRead(SocketInputStream.java:115)
    at org.postgresql.core.VisibleBufferedInputStream.readMore(VisibleBufferedInputStream.java:160)
    at org.postgresql.core.PGStream.receiveChar(PGStream.java:320)
    ... (chờ DB lock row 42)
    - locked <0x000000076b8f8a0> (a vn.pay.order.Order)

Found one Java-level deadlock:
=============================
"cancel-42":
  waiting to lock monitor 0x000000076b8f8a0 (object 0x000000076b8f8a0, a vn.pay.order.Order),
  which is held by "pay-42"
"pay-42":
  waiting for monitor 0x000000076b8f8a0 (object 0x000000076b8f8a0, a vn.pay.order.Order),
  which is held by "cancel-42"

Java stack information for the threads listed above:
===================================================
"cancel-42":
    at vn.pay.order.OrderService.cancel(OrderService.java:38)
    - waiting to lock <0x000000076b8f8a0> (a vn.pay.order.Order)
    - locked <0x000000076b8f8b0> (a java.util.concurrent.ConcurrentHashMap)
"pay-42":
    at vn.pay.order.OrderService.updateCache(OrderService.java:62)
    - waiting to lock <0x000000076b8f8a0> (a vn.pay.order.Order)
    - locked <0x000000076b8f8a0> (a vn.pay.order.Order)` },
    { name: 'pg_stat_activity.txt', lang: 'text', content: ` pid  | usename | state              | wait_event_type | wait_event | query
-----|---------|--------------------|-----------------|------------|----------------------------------------------------------
 101 | app     | idle in transaction|                 |            | BEGIN; UPDATE orders SET status='CANCELLED' WHERE id=42; (cancel-42)
 102 | app     | active             | Lock            | tuple      | SELECT * FROM orders WHERE id=42 FOR UPDATE; (pay-42 waiting)
 103 | app     | idle in transaction|                 |            | BEGIN; UPDATE orders SET status='PAID' WHERE id=42; (pay-42 - queued behind cancel)
 104 | app     | active             | Lock            | tuple      | SELECT * FROM orders WHERE id=42 FOR UPDATE; (cancel-42 retry waiting)` }
  ],
  questions: [
    'Đây có phải deadlock JVM thuần túy không? Vì sao jstack báo "Found one Java-level deadlock" nhưng thực chất là deadlock cross-resource?',
    'Tại sao CPU thấp, connection pool còn rảnh nhưng API timeout? Phân biệt deadlock JVM vs deadlock cross-resource (JVM monitor + DB row lock).',
    'Thiết kế lại để không bao giờ giữ lock JVM qua DB transaction và ngược lại. Thứ tự khoá tài nguyên phải như thế nào?'
  ],
  hints: [
    'cancel-42: transaction DB đã mở (giữ row 42) → vào {{synchronized(Order)}} chờ monitor. pay-42: {{SELECT FOR UPDATE}} chờ row 42 (cancel giữ) → sau đó vào {{synchronized(Order)}} nhưng monitor đã bị cancel chờ. JVM deadlock detector chỉ thấy monitor (cancel chờ monitor, pay giữ monitor), KHÔNG thấy DB lock.',
    'JVM deadlock detector chỉ thấy monitor, không thấy DB lock. {{pg_stat_activity}} thấy DB lock ({{wait_event=Lock}}, tuple), không thấy JVM monitor. Phải ghép cả hai mới thấy chu trình đầy đủ: cancel giữ row DB → chờ monitor JVM; pay giữ monitor JVM → chờ row DB.',
    'Sửa: không giữ {{synchronized}} qua {{@Transactional}} (transaction mở TRƯỚC method body). Chọn một nguồn lock chân lý duy nhất: đa pod phải dùng DB lock ({{SELECT FOR UPDATE}} theo thứ tự id nhất quán), cache chỉ đọc. Hoặc: luồng nào cũng lấy DB lock trước, xong mới lock JVM (thứ tự toàn cục).'
  ],
  answer: `**Tóm tắt:** Đây là deadlock cross-resource: JVM monitor + DB row lock tạo chu trình. cancel-42 transaction DB giữ row 42 → chờ monitor Order; pay-42 {{SELECT FOR UPDATE}} chờ row 42 → giữ monitor Order (để update cache) → cancel chờ monitor đó. JVM deadlock detector chỉ thấy nửa chu trình (monitor), DB chỉ thấy nửa còn lại (row lock). CPU thấp vì cả hai đều đang chờ.

### Nguyên nhân gốc

Hai luồng khoá hai tài nguyên theo thứ tự ngược nhau do **thứ tự mở transaction vs synchronized**:

- **cancel:** {{@Transactional}} mở transaction DB (giữ row 42) → {{synchronized(order)}} chờ monitor.
- **pay:** {{SELECT ... FOR UPDATE}} chờ row 42 (bị cancel giữ) → sau khi lấy được row lock, vào {{synchronized(order)}} update cache (giữ monitor).

Khi cùng lúc: cancel đã mở transaction (giữ row 42) và đang chờ monitor; pay chờ row 42 ở DB, nhưng pay **đã giữ monitor Order** (do updateCache được gọi từ ngữ cảnh khác hoặc pay retry logic). Tạo thành chu trình: cancel giữ row DB → chờ monitor JVM; pay giữ monitor JVM → chờ row DB.

Code lỗi (thứ tự thực tế do Spring proxy):

~~~java
// cancel: transaction MỞ TRƯỚC, synchronized SAU
@Transactional
public void cancel(long orderId) {
    Order order = orderRepo.findById(orderId).orElseThrow(); // DB read trong transaction
    synchronized (order) {                                   // chờ monitor
        order.setStatus(CANCELLED);
        orderRepo.save(order);                               // UPDATE row 42 (đã giữ từ đầu transaction)
        cache.put(orderId, order);                           // cập nhật cache
    }
}

// pay: DB lock TRƯỚC (SELECT FOR UPDATE), synchronized SAU
@Transactional
public void pay(long orderId) {
    Order order = orderRepo.findByIdWithLock(orderId);       // {{SELECT ... FOR UPDATE}} -> chờ row lock
    synchronized (order) {                                   // sau khi có row lock, lấy monitor
        order.setStatus(PAID);
        orderRepo.save(order);
        cache.put(orderId, order);
    }
}
~~~

**Lưu ý quan trọng:** {{@Transactional}} của Spring mở transaction **khi vào method** (qua proxy), **trước** khi code {{synchronized}} chạy. Vì vậy cancel **luôn** giữ DB transaction/row lock trước khi vào {{synchronized}}.

### Dẫn chứng

- jstack: cancel-42 BLOCKED waiting monitor 0x...8a0 (Order), locked 0x...8b0 (ConcurrentHashMap); pay-42 RUNNABLE tại SocketInputStream.socketRead0 (chờ DB lock), locked 0x...8a0 (Order).
- "Found one Java-level deadlock" chỉ liệt kê cancel-42 ↔ pay-42 qua **monitor** (cancel chờ monitor, pay giữ monitor), **không đề cập DB lock**.
- {{pg_stat_activity}}: cancel-42 {{idle in transaction}} giữ row 42; pay-42 {{active}} {{wait_event=Lock}}/tuple chờ row 42.
- CPU ~5%: thread cancel BLOCKED, thread pay RUNNABLE nhưng thực chất blocked trên socket read chờ DB.

### Cách sửa

1. **Không giữ {{synchronized}} qua {{@Transactional}}.** Transaction mở trước method body → synchronized luôn nằm **trong** transaction. Đảo ngược: lock JVM trước, commit DB, mới lock JVM (khó với Spring declarative transaction). Hoặc tách: lock JVM → làm việc cache → commit DB (cần programmatic transaction).
2. **Chọn một nguồn lock chân lý duy nhất:** Hệ thống đa pod **bắt buộc** dùng DB lock ({{SELECT ... FOR UPDATE}} theo thứ tự {{id}} nhất quán). Bỏ lock JVM cho cache write; cache chỉ đọc (read-through) hoặc dùng versioning (optimistic lock).
3. **Nếu cần cả hai:** Thứ tự tài nguyên toàn cục: **luôn lấy DB lock trước, xong mới lock JVM** (hoặc ngược lại nhưng phải thống nhất mọi luồng). Với Spring, dùng {{@Lock(PESSIMISTIC_WRITE)}} + không synchronized.
4. **Thêm timeout:** DB {{lock_timeout}} (PostgreSQL: {{SET lock_timeout = '5s'}}), JVM {{ReentrantLock.tryLock(timeout)}} thay vì {{synchronized}}.

### Phòng ngừa

- Code review: cấm {{@Transactional}} bao ngoài {{synchronized}} (hoặc ngược lại) nếu không có comment rõ thứ tự và lý do.
- Alert: {{pg_stat_activity}} {{idle in transaction}} > 30s + thread BLOCKED > 0 cùng lúc.
- Test tải CI: chạy luồng cancel và pay đồng thời trên **cùng một đơn** để bắt cross-resource deadlock.
- Monitoring: theo dõi {{wait_event=Lock}} trong {{pg_stat_activity}} và thread state BLOCKED/{{RUNNABLE(socket read)}} JVM cùng lúc.

> Senior tip: Deadlock cross-resource là loại khó phát hiện nhất vì mỗi công cụ chỉ thấy một nửa. Khi thấy CPU thấp + transaction {{idle in transaction}} + thread BLOCKED/{{RUNNABLE(socket read)}} đồng thời, hãy ghép jstack và {{pg_stat_activity}} lại — đó thường là cùng một chu trình. Quy tắc vàng: **chỉ một nguồn lock** (DB lock cho đa pod), không bao giờ mix JVM monitor với DB transaction.`,
  rubric: [
    'Phân biệt deadlock JVM thuần vs deadlock cross-resource (JVM monitor + DB row lock).',
    'Trích dẫn jstack (monitor: cancel chờ, pay giữ) và pg_stat_activity (row lock: cancel giữ, pay chờ) để chứng minh chu trình cross-resource.',
    'Giải thích vì sao JVM deadlock detector chỉ thấy một nửa (monitor) và DB thấy nửa còn lại (row lock); @Transactional mở transaction TRƯỚC synchronized.',
    'Đề xuất sửa: không giữ synchronized qua transaction; chọn DB lock là nguồn chân lý duy nhất (đa pod); hoặc thứ tự tài nguyên toàn cục + timeout.'
  ],
  tags: ['deadlock', 'cross-resource', 'jstack', 'postgres', 'lock', 'transaction', 'monitor']
},
{
  id: 'lab-thread-063',
  category: 'thread',
  title: 'CompletableFuture.get() trên thread web làm cạn kiệt Tomcat thread pool',
  level: 'senior',
  scenario: `**Bối cảnh:** Service **Order API** (Spring Boot 3.4, Java 21) gọi dịch vụ định giá bên dưới để tính tổng đơn. Dev viết {{OrderController.getPrice()}} gọi {{pricingClient.fetchAsync()}} trả về {{CompletableFuture<Price>}}, rồi gọi {{.get()}} trên thread xử lý request Tomcat để chờ kết quả trước khi trả về khách hàng.

**Triệu chứng:** Lúc cao điểm, khách hàng thấy lỗi 503 / connection refused, p99 tăng từ 200ms lên >10s. CPU thấp (~20%), không có exception rõ ràng. Actuator: Tomcat thread pool active=200/200, queue đang tăng. Restart là hết nhưng peak lại tái diễn.

**Dữ liệu:** Thread dump lúc 14:02:10 và log truy cập.`,
  artifacts: [
    {
      name: 'jstack-order-tomcat.txt',
      lang: 'text',
      content: `2026-11-10 14:02:10
Full thread dump OpenJDK 64-Bit Server VM (21.0.5+11-LTS mixed mode, sharing):

"http-nio-8080-exec-45" #78 daemon prio=5 os_prio=0 cpu=12.40ms elapsed=120.10s tid=0x00007f3c8c1a1000 nid=78 waiting on condition  [0x00007f3c3d7f6000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.5/Native Method)
        - parking to wait for  <0x000000078c123400> (a java.util.concurrent.CompletableFuture$Signaller)
        at java.util.concurrent.locks.LockSupport.park(java.base@21.0.5/LockSupport.java:371)
        at java.util.concurrent.CompletableFuture$Signaller.block(java.base@21.0.5/CompletableFuture.java:1898)
        at java.util.concurrent.ForkJoinPool.unmanagedBlock(java.base@21.0.5/ForkJoinPool.java:3780)
        at java.util.concurrent.ForkJoinPool.managedBlock(java.base@21.0.5/ForkJoinPool.java:3725)
        at java.util.concurrent.CompletableFuture.waitingGet(java.base@21.0.5/CompletableFuture.java:1932)
        at java.util.concurrent.CompletableFuture.get(java.base@21.0.5/CompletableFuture.java:2106)
        at vn.pay.order.OrderController.getPrice(OrderController.java:42)
        at org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerAdapter.invokeHandlerMethod(RequestMappingHandlerAdapter.java:930)
        at org.apache.catalina.core.StandardEngineValve.invoke(StandardEngineValve.java:74)
        at org.apache.catalina.connector.CoyoteAdapter.service(CoyoteAdapter.java:344)
        at org.apache.coyote.http11.Http11Processor.service(Http11Processor.java:407)
        at org.apache.tomcat.util.net.NioEndpoint$SocketProcessor.doRun(NioEndpoint.java:1759)
        at org.apache.tomcat.util.net.NioEndpoint$SocketProcessor.run(NioEndpoint.java:1715)
        at org.apache.tomcat.util.threads.ThreadPoolExecutor$Worker.run(ThreadPoolExecutor.java:1190)
        at java.lang.Thread.runWith(java.base@21.0.5/Thread.java:1596)
        at java.lang.Thread.run(java.base@21.0.5/Thread.java:1583)

"http-nio-8080-exec-46" #79 daemon prio=5 os_prio=0 cpu=11.90ms elapsed=120.08s tid=0x00007f3c8c1a2000 nid=79 waiting on condition  [0x00007f3c3d8f7000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.5/Native Method)
        - parking to wait for  <0x000000078c123520> (a java.util.concurrent.CompletableFuture$Signaller)
        at java.util.concurrent.locks.LockSupport.park(java.base@21.0.5/LockSupport.java:371)
        at java.util.concurrent.CompletableFuture$Signaller.block(java.base@21.0.5/CompletableFuture.java:1898)
        at java.util.concurrent.ForkJoinPool.unmanagedBlock(java.base@21.0.5/ForkJoinPool.java:3780)
        at java.util.concurrent.ForkJoinPool.managedBlock(java.base@21.0.5/ForkJoinPool.java:3725)
        at java.util.concurrent.CompletableFuture.waitingGet(java.base@21.0.5/CompletableFuture.java:1932)
        at java.util.concurrent.CompletableFuture.get(java.base@21.0.5/CompletableFuture.java:2106)
        at vn.pay.order.OrderController.getPrice(OrderController.java:42)

"http-nio-8080-exec-47" #80 daemon prio=5 os_prio=0 cpu=11.50ms elapsed=120.05s tid=0x00007f3c8c1a3000 nid=80 waiting on condition  [0x00007f3c3d9f8000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.5/Native Method)
        - parking to wait for  <0x000000078c123640> (a java.util.concurrent.CompletableFuture$Signaller)
        at java.util.concurrent.locks.LockSupport.park(java.base@21.0.5/LockSupport.java:371)
        at java.util.concurrent.CompletableFuture$Signaller.block(java.base@21.0.5/CompletableFuture.java:1898)
        at java.util.concurrent.ForkJoinPool.unmanagedBlock(java.base@21.0.5/ForkJoinPool.java:3780)
        at java.util.concurrent.ForkJoinPool.managedBlock(java.base@21.0.5/ForkJoinPool.java:3725)
        at java.util.concurrent.CompletableFuture.waitingGet(java.base@21.0.5/CompletableFuture.java:1932)
        at java.util.concurrent.CompletableFuture.get(java.base@21.0.5/CompletableFuture.java:2106)
        at vn.pay.order.OrderController.getPrice(OrderController.java:42)

"ForkJoinPool.commonPool-worker-2" #55 daemon prio=5 os_prio=0 cpu=912.04ms elapsed=120.20s tid=0x00007f3c8c1b1000 nid=55 runnable  [0x00007f3c3da19000]
   java.lang.Thread.State: RUNNABLE
        at sun.nio.ch.Net.poll(java.base@21.0.5/Native Method)
        at sun.nio.ch.NioSocketImpl.timedRead(java.base@21.0.5/NioSocketImpl.java:280)
        at vn.pay.pricing.PricingClient.fetch(PricingClient.java:30)
        at vn.pay.pricing.PricingClient.lambda$fetchAsync$0(PricingClient.java:22)
        at java.util.concurrent.CompletableFuture$AsyncSupply.run(java.base@21.0.5/CompletableFuture.java:1768)
        at java.util.concurrent.CompletableFuture$AsyncSupply.exec(java.base@21.0.5/CompletableFuture.java:1760)
        at java.util.concurrent.ForkJoinTask.doExec(java.base@21.0.5/ForkJoinTask.java:373)
        at java.util.concurrent.ForkJoinPool$WorkQueue.topLevelExec(java.base@21.0.5/ForkJoinPool.java:1312)
        at java.util.concurrent.ForkJoinPool.scan(java.base@21.0.5/ForkJoinPool.java:1843)
        at java.util.concurrent.ForkJoinPool.runWorker(java.base@21.0.5/ForkJoinPool.java:1808)
        at java.util.concurrent.ForkJoinWorkerThread.run(java.base@21.0.5/ForkJoinWorkerThread.java:188)`
    },
    {
      name: 'order-access.log',
      lang: 'text',
      content: `2026-11-10 14:01:50.123 [http-nio-8080-exec-40] INFO  vn.pay.order.OrderController - request id=ORD-1001 /price started product=ABC-123
2026-11-10 14:02:08.450 [scheduling-1] WARN  vn.pay.order.ops.TomcatPoolReporter - tomcat threads busy: active=200/200, pendingConnections=63`
    }
  ],
  questions: [
    'Vì sao thread pool Tomcat bị cạn kiệt (active=200/200) trong khi CPU thấp và không có exception rõ ràng?',
    'Tại sao gọi {{.get()}} trên thread web để chờ CompletableFuture là nguyên nhân dẫn đến 503/connection refused?',
    'Sửa thế nào để request web không bị treo chờ async, và xử lý trường hợp dịch vụ dưới định giá chậm hoặc lỗi?'
  ],
  hints: [
    'CompletableFuture.get() không có timeout sẽ block vô thời hạn thread gọi nó cho đến khi future hoàn tất.',
    'Thread Tomcat gọi .get() thì NGỪNG xử lý request mới; 200 thread đều .get() thì pool cạn kiệt, request mới xếp hàng chờ rồi bị từ chối/timeout (client thấy 503/connection refused qua gateway/proxy).',
    'Không nên block thread web để chờ async; hãy trả về CompletableFuture từ controller hoặc dùng .get(timeout, unit) với fallback.'
  ],
  answer: `**Tóm tắt:** Lỗi không phải CPU hay DB. {{OrderController.getPrice()}} gọi {{CompletableFuture.get()}} trên thread xử lý request Tomcat, block thread đó cho đến khi dịch vụ định giá trả về. Khi peak, toàn bộ 200 thread Tomcat đều đang WAITING (parking) tại {{CompletableFuture.get}} (qua {{CompletableFuture$Signaller}}); pool cạn kiệt, request mới xếp hàng chờ accept rồi bị từ chối/timeout (client/gateway phía trước thấy 503 hoặc connection refused). Sửa gốc là **không block thread web để chờ async**: trả về {{CompletableFuture}} từ controller, dùng {{.orTimeout()}} + {{handle()}} fallback, và cho async task chạy trên executor riêng.

### Nguyên nhân gốc

Trong {{OrderController}}:

~~~java
// OrderController.java — phiên bản lỗi
@GetMapping("/price")
public PriceResponse getPrice(@RequestParam String productId) {
    CompletableFuture<Price> future = pricingClient.fetchAsync(productId); // chạy trên commonPool/executor
    Price price = future.get(); // <-- BLOCK thread Tomcat vô thời hạn
    return new PriceResponse(price);
}
~~~

{{CompletableFuture.get()}} không có timeout sẽ block thread gọi cho đến khi future hoàn tất hoặc khi future bị exception. Thread Tomcat phụng vụ request hiện tại bị treo; không thể nhận request mới. Khi tất cả 200 thread Tomcat đều block trên {{.get()}}, pool cạn kiệt: request mới phải xếp hàng chờ có thread rảnh (hàng đợi accept/backlog của Tomcat), và khi hàng đợi đầy hoặc gateway/proxy phía trước hết kiên nhẫn chờ thì kết nối bị từ chối/timeout — client thấy 503/connection refused chứ không phải Tomcat tự trả 503. CPU thấp vì thread đang chờ, không tính toán. Dịch vụ định giá chậm (hoặc bị treo) làm mọi request cùng block, lan tỏa toàn bộ service.

### Dẫn chứng

- 3 thread {{http-nio-8080-exec-45/46/47}} WAITING (parking) tại {{jdk.internal.misc.Unsafe.park}} ← {{LockSupport.park}} ← {{CompletableFuture$Signaller.block}} ← {{ForkJoinPool.managedBlock}} ← {{CompletableFuture.waitingGet}} ← {{CompletableFuture.get}} ← {{OrderController.getPrice}} (mỗi thread chờ trên một {{Signaller}} riêng).
- Thread {{ForkJoinPool.commonPool-worker-2}} RUNNABLE trong socket read đến dịch vụ định giá (chậm), nên future chưa xong → thread Tomcat tiếp tục chờ.
- Log/metric: {{active=200/200, pendingConnections=63}}; các request đang chờ nên chưa có exception nào xuất hiện.

### Cách sửa

**Ngắn hạn:** thêm timeout cho {{.get()}} hoặc tốt hơn là không block thread web.

**Dài hạn:**

~~~java
// OrderController.java — phiên bản sửa
@GetMapping("/price")
public CompletableFuture<PriceResponse> getPrice(@RequestParam String productId) {
    return orderService.getPrice(productId); // trả về CompletableFuture, thread Tomcat không bị treo
}

// OrderService.java
public CompletableFuture<PriceResponse> getPrice(String productId) {
    return pricingClient.fetchAsync(productId)       // CompletableFuture trên executor riêng
        .orTimeout(2, java.util.concurrent.TimeUnit.SECONDS) // timeout nếu đối tác chậm
        .handle((price, ex) -> {
            if (ex != null) {
                return PriceResponse.fallback(productId); // fallback khi timeout/lỗi
            }
            return new PriceResponse(price);
        });
}
~~~

- Trả về {{CompletableFuture}} từ controller (Spring MVC hỗ trợ xử lý không đồng bộ); thread Tomcat giải phóng ngay, không chờ async.
- Dùng {{.orTimeout()}} để không chờ vô thời hạn, và {{handle()}} để trả fallback khi timeout hoặc lỗi.
- {{pricingClient.fetchAsync()}} nên chạy trên executor riêng có bound (không dùng commonPool cho I/O).

### Phòng ngừa

- Quy tắc: **không bao giờ** gọi {{.get()}}/{{.join()}} không timeout trên thread xử lý request web; trả về {{CompletableFuture}} hoặc dùng {{.get(timeout, unit)}} với fallback.
- Giám sát Tomcat thread pool active/queue; alert khi active gần max.
- Test tải peak với dịch vụ dưới bị delay (WireMock) trong CI.
- Review code: grep {{.get()}} và {{.join()}} trong class Controller/Service xử lý request web.`,
  rubric: [
    'Nhận diện Tomcat thread pool cạn kiệt do .get() block thread web; trích jstack thread WAITING (parking) tại CompletableFuture.get/waitingGet qua CompletableFuture$Signaller.',
    'Giải thích CompletableFuture.get() block thread gọi vô thời hạn; khi hết thread Tomcat thì request mới xếp hàng chờ accept rồi bị từ chối/timeout (gateway/client thấy 503), CPU thấp.',
    'Đề xuất sửa: trả về CompletableFuture từ controller, dùng orTimeout + handle fallback, async task trên executor riêng.',
    'Nêu phòng ngừa: quy tắc không block thread web, timeout, giám sát pool, review code .get()/.join().'
  ],
  tags: ['completablefuture', 'tomcat', 'thread-starvation', 'blocking-get', 'async']
},
{
  id: 'lab-thread-064',
  category: 'thread',
  title: 'ReentrantLock không unlock trong finally khiến lock bị giữ mãi',
  level: 'senior',
  scenario: `**Bối cảnh:** Service **Catalog** dùng {{ReentrantLock}} để bảo vệ bộ nhớ đệm trong cùng (in-memory cache) khi nhiều thread cập nhật giá sản phẩm đồng thời. Dev khóa lock ở đầu method nhưng chỉ gọi {{unlock()}} trong đường đi thành công; khi có exception (ví dụ phân tích giá lỗi), lock không được giải phóng.

**Triệu chứng:** Sau vài giờ vận hành, API /catalog treo hoàn toàn. jstack cho thấy hàng trăm thread WAITING (parking) tại {{ReentrantLock.lock}} chờ cùng một khoá (AQS queue); thread giữ lock đầu tiên đã rời khỏi {{CacheService.get()}} sau exception nên không còn nằm trong critical section. CPU thấp, không deadlock theo detector JVM.

**Dữ liệu:** Thread dump và log exception.`,
  artifacts: [
    {
      name: 'jstack-catalog-lock.txt',
      lang: 'text',
      content: `2026-11-12 09:15:30
Full thread dump OpenJDK 64-Bit Server VM (21.0.5+11-LTS mixed mode, sharing):

"http-nio-8080-exec-102" #162 daemon prio=5 os_prio=0 cpu=3.20ms elapsed=300.10s tid=0x00007f3c8c1b1000 nid=162 waiting on condition  [0x00007f3c3e0f9000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.5/Native Method)
        - parking to wait for  <0x000000078d45a600> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)
        at java.util.concurrent.locks.LockSupport.park(java.base@21.0.5/LockSupport.java:371)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer.parkAndCheckInterrupt(java.base@21.0.5/AbstractQueuedSynchronizer.java:2264)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer.acquireQueued(java.base@21.0.5/AbstractQueuedSynchronizer.java:2440)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer.acquire(java.base@21.0.5/AbstractQueuedSynchronizer.java:2705)
        at java.util.concurrent.locks.ReentrantLock.lock(java.base@21.0.5/ReentrantLock.java:325)
        at vn.pay.catalog.CacheService.get(CacheService.java:31)
        at vn.pay.catalog.ProductCatalog.getPrice(ProductCatalog.java:19)
        at vn.pay.catalog.CatalogController.getPrice(CatalogController.java:33)
        at org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerAdapter.invokeHandlerMethod(RequestMappingHandlerAdapter.java:930)
        at org.apache.catalina.core.StandardEngineValve.invoke(StandardEngineValve.java:74)
        at org.apache.coyote.http11.Http11Processor.service(Http11Processor.java:407)
        at org.apache.tomcat.util.net.NioEndpoint$SocketProcessor.doRun(NioEndpoint.java:1759)
        at org.apache.tomcat.util.net.NioEndpoint$SocketProcessor.run(NioEndpoint.java:1715)
        at org.apache.tomcat.util.threads.ThreadPoolExecutor$Worker.run(ThreadPoolExecutor.java:1190)
        at java.lang.Thread.runWith(java.base@21.0.5/Thread.java:1596)
        at java.lang.Thread.run(java.base@21.0.5/Thread.java:1583)

"http-nio-8080-exec-103" #163 daemon prio=5 os_prio=0 cpu=3.10ms elapsed=300.08s tid=0x00007f3c8c1b2000 nid=163 waiting on condition  [0x00007f3c3e1fa000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.5/Native Method)
        - parking to wait for  <0x000000078d45a600> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)
        at java.util.concurrent.locks.LockSupport.park(java.base@21.0.5/LockSupport.java:371)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer.parkAndCheckInterrupt(java.base@21.0.5/AbstractQueuedSynchronizer.java:2264)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer.acquireQueued(java.base@21.0.5/AbstractQueuedSynchronizer.java:2440)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer.acquire(java.base@21.0.5/AbstractQueuedSynchronizer.java:2705)
        at java.util.concurrent.locks.ReentrantLock.lock(java.base@21.0.5/ReentrantLock.java:325)
        at vn.pay.catalog.CacheService.get(CacheService.java:31)
        at vn.pay.catalog.ProductCatalog.getPrice(ProductCatalog.java:19)
        at vn.pay.catalog.CatalogController.getPrice(CatalogController.java:33)

"http-nio-8080-exec-104" #164 daemon prio=5 os_prio=0 cpu=3.05ms elapsed=300.05s tid=0x00007f3c8c1b3000 nid=164 waiting on condition  [0x00007f3c3e2fb000]
   java.lang.Thread.State: WAITING (parking)
        at jdk.internal.misc.Unsafe.park(java.base@21.0.5/Native Method)
        - parking to wait for  <0x000000078d45a600> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)
        at java.util.concurrent.locks.LockSupport.park(java.base@21.0.5/LockSupport.java:371)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer.parkAndCheckInterrupt(java.base@21.0.5/AbstractQueuedSynchronizer.java:2264)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer.acquireQueued(java.base@21.0.5/AbstractQueuedSynchronizer.java:2440)
        at java.util.concurrent.locks.AbstractQueuedSynchronizer.acquire(java.base@21.0.5/AbstractQueuedSynchronizer.java:2705)
        at java.util.concurrent.locks.ReentrantLock.lock(java.base@21.0.5/ReentrantLock.java:325)
        at vn.pay.catalog.CacheService.get(CacheService.java:31)
        at vn.pay.catalog.ProductCatalog.getPrice(ProductCatalog.java:19)
        at vn.pay.catalog.CatalogController.getPrice(CatalogController.java:33)

... (hơn 190 thread WAITING (parking) tương tự tại ReentrantLock.lock, cùng chờ khoá <0x000000078d45a600>)

Lưu ý: thread http-nio-8080-exec-05 giữ lock đầu tiên đã ném NumberFormatException và rời khỏi CacheService.get (thread Tomcat được trả về pool, không còn nằm trong critical section để gọi unlock), nên lock không bao giờ được giải phóng cho các thread khác.`,
    },
    {
      name: 'catalog-exception.log',
      lang: 'text',
      content: `2026-11-12 09:14:45.112 [http-nio-8080-exec-05] ERROR vn.pay.catalog.CacheService - lỗi phân tích giá: java.lang.NumberFormatException: For input string: "abc"
        at vn.pay.catalog.CacheService.get(CacheService.java:35)
2026-11-12 09:15:30.001 [scheduling-1] WARN  vn.pay.catalog.ops.CatalogWatchdog - /catalog chờ > 30s, thread pool active=200/200`
    }
  ],
  questions: [
    'Vì sao hàng trăm thread WAITING (parking) tại ReentrantLock.lock nhưng JVM deadlock detector không báo deadlock?',
    'Tại sao lock bị giữ mãi sau khi có exception, và sao synchronized không gặp vấn đề này?',
    'Sửa thế nào để lock luôn được giải phóng, kể cả khi có exception?'
  ],
  hints: [
    'ReentrantLock không tự giải phóng khi thread kết thúc hoặc ném exception; phải gọi unlock() trong finally.',
    'synchronized tự giải phóng monitor khi thread rời khối (dù có exception), nên không bị giữ mãi.',
    'Luôn viết khóa lock rồi khối try/finally gọi unlock để đảm bảo giải phóng dù có exception.'
  ],
  answer: `**Tóm tắt:** {{ReentrantLock}} được khóa ở đầu method nhưng không gọi {{unlock()}} trong {{finally}}. Khi có exception (ví dụ {{NumberFormatException}} phân tích giá), đoạn sau lock không chạy nên lock bị giữ mãi. Các thread khác gọi {{lock.lock()}} thì WAITING (parking) vô thời hạn trên cùng một AQS queue ({{BLOCKED}} là trạng thái chờ intrinsic monitor của {{synchronized}}, không phải của {{ReentrantLock}}). Không giống {{synchronized}} (tự giải phóng khi thread thoát khối), {{ReentrantLock}} phải tự unlock. Sửa bằng cách luôn gọi unlock trong finally.

### Nguyên nhân gốc

Trong {{CacheService}}:

~~~java
// CacheService.java — phiên bản lỗi
public Price get(String key) {
    lock.lock();                                   // khóa lock
    Price price;
    try {
        price = cache.get(key);                     // có thể ném exception
    } catch (Exception ex) {
        throw new CacheException("lỗi đọc cache", ex);
    }
    lock.unlock();                                  // chỉ chạy khi không có exception; exception ở trên nhảy thẳng ra ngoài
    return price;
}
~~~

Khi {{cache.get(key)}} ném exception, khối {{catch}} ném lại {{CacheException}} ra ngoài method và lệnh {{lock.unlock()}} ở dưới không bao giờ chạy. Lock giữ nguyên, và vì đây là {{ReentrantLock}} (JVM không tự giải phóng khi thread giữ lock rời khỏi method hay kết thúc), lock bị giữ mãi. Các thread sau gọi {{lock.lock()}} xếp vào AQS queue và WAITING (parking) mãi — trạng thái này khác {{BLOCKED}} ("waiting for monitor entry") của {{synchronized}}. CPU thấp vì thread đang chờ, không tính toán. JVM deadlock detector không báo deadlock vì không có chu trình chờ: không thread nào đang giữ khoá này lại đồng thời chờ một khoá khác (thread giữ lock đầu tiên đã rời khỏi method); đây là lock rò rỉ (lock leak), không phải deadlock.

### Dẫn chứng

- Hàng trăm thread {{http-nio-8080-exec-102/103/104...}} WAITING (parking) cùng chờ khoá {{<0x000000078d45a600>}} ({{ReentrantLock$NonfairSync}}): {{jdk.internal.misc.Unsafe.park}} ← {{LockSupport.park}} ← {{AbstractQueuedSynchronizer.acquire}} ← {{ReentrantLock.lock}} ← {{CacheService.get}}.
- Thread giữ lock đầu tiên ({{http-nio-8080-exec-05}}) đã ném {{NumberFormatException}} và rời khỏi {{CacheService.get}} (được trả về pool), nên không còn thread nào đang chạy trong critical section để gọi {{unlock()}}.
- Log: exception phân tích giá lúc 09:14:45, sau đó thread pool active=200/200 và request chờ >30s.

### Cách sửa

~~~java
// CacheService.java — phiên bản sửa
public Price get(String key) {
    lock.lock();
    try {
        return cache.get(key);
    } finally {
        lock.unlock();                              // LUÔN giải phóng, dù có exception
    }
}
~~~

- Luôn đặt {{lock.unlock()}} trong {{finally}} để đảm bảo chạy dù có exception.
- Hoặc dùng helper đóng gói lock (giống try-with-resources) để tránh quên unlock.
- Nếu có thể, ưu tiên {{synchronized}} hoặc {{ConcurrentHashMap}} thay cho {{ReentrantLock}} thủ công.

### Phòng ngừa

- Quy tắc: {{lock.lock()}} phải luôn đi kèm {{unlock()}} trong {{finally}} cùng phương thức.
- Review code: grep {{lock.lock()}} không kèm {{finally}}/{{unlock()}}.
- Ưu tiên các lớp đồng bộ hóa cao cấp ({{ConcurrentHashMap}}, {{Atomic*}}) và {{synchronized}} khi đủ, hạn chế dùng {{ReentrantLock}} thủ công.
- Test tải kéo dài (soak test) để phát hiện lock rò rỉ sau vài giờ vận hành.`,
  rubric: [
    'Nhận diện ReentrantLock không unlock khi có exception (không có finally), khác synchronized tự giải phóng.',
    'Trích jstack: nhiều thread WAITING (parking) tại ReentrantLock.lock cùng chờ một khoá NonfairSync; thread giữ lock đầu tiên đã rời khỏi CacheService.get sau exception.',
    'Đề xuất sửa: khóa lock rồi khối try/finally gọi unlock, hoặc helper try-with-resources.',
    'Nêu phòng ngừa: quy tắc unlock trong finally, review code, ưu tiên synchronized/ConcurrentHashMap, test soak.'
  ],
  tags: ['reentrantlock', 'concurrency', 'lock-leak', 'waiting-parking', 'finally']
},
{
  id: 'lab-thread-065',
  category: 'thread',
  title: 'ShedLock hết hạn giữa chừng: job 20 phút chạy trùng trên 2 pod, khách bị trừ phí hai lần',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN Settlement** (Spring Boot 3.4, Java 21, PostgreSQL 15) chạy **3 pod** trên Kubernetes (tên pod trong log viết tắt là {{settlement-0}}, {{settlement-1}}, {{settlement-2}}). Mỗi pod có một job định kỳ {{@Scheduled(fixedRate = 300000)}} — cứ 5 phút gọi {{SettlementJob.processPending()}} một lần — để quét các đơn ở trạng thái {{PENDING}} từ 5 phút trước, gọi ngân hàng đối tác trừ phí {{15 000 đồng/đơn}}, ghi bản ghi quyết toán rồi đặt trạng thái thành {{SETTLED}}. Job được bọc bằng **ShedLock** để chỉ một pod chạy tại một thời điểm: {{@SchedulerLock(name = "settlement-batch", lockAtMostFor = "PT10M", lockAtLeastFor = "PT1M")}}.

**Tiền sử:** Tháng 1/2026, lưu lượng thấp, job chạy khoảng **2 phút** nên cấu hình khóa 10 phút dư sức. Đến tháng 11/2026, lưu lượng tăng gấp 8 lần, job phình lên khoảng **20 phút**, nhưng không ai sửa cấu hình khóa.

**Triệu chứng:** Sáng 18/11/2026, đội đối soát phát hiện **7 010 đơn bị trừ phí hai lần** (tổng khoảng 105 triệu đồng), trong khi hệ thống không báo lỗi nào: không exception, không deadlock, CPU và DB chỉ nhỉnh hơn bình thường. Thread dump lấy lúc 02:14 trên hai pod đều thấy thread {{scheduling-1}} đang {{RUNNABLE}} tại đúng dòng gọi ngân hàng — trông hoàn toàn khỏe mạnh.

**Dữ liệu thu thập:** Thread dump của pod-0 và pod-1 lúc 02:14:30–31, log của cả hai pod và bảng {{shedlock}} trong PostgreSQL.`,
  artifacts: [
    {
      name: 'jstack-pod0-0214.txt',
      lang: 'text',
      content: `2026-11-18 02:14:30
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):
Hostname: settlement-0 (pod-0)

"scheduling-1" #41 [18455] prio=5 os_prio=0 cpu=812340.18ms elapsed=902.44s tid=0x00007f9c1b04a000 nid=18455 runnable  [0x00007f9c19e11000]
   java.lang.Thread.State: RUNNABLE
        at java.net.SocketInputStream.socketRead0(java.base@21.0.4/Native Method)
        at java.net.SocketInputStream.socketRead(java.base@21.0.4/SocketInputStream.java:171)
        at java.net.SocketInputStream.read(java.base@21.0.4/SocketInputStream.java:140)
        at java.io.BufferedInputStream.fill(java.base@21.0.4/BufferedInputStream.java:244)
        at java.io.BufferedInputStream.read1(java.base@21.0.4/BufferedInputStream.java:286)
        at java.io.BufferedInputStream.read(java.base@21.0.4/BufferedInputStream.java:351)
        at sun.security.ssl.SSLSocketImpl.readApplicationData(java.base@21.0.4/SSLSocketImpl.java:1000)
        at sun.security.ssl.SSLSocketImpl$AppInputStream.read(java.base@21.0.4/SSLSocketImpl.java:1210)
        at java.io.InputStream.read(java.base@21.0.4/InputStream.java:218)
        at org.apache.http.impl.io.SessionInputBufferImpl.streamRead(SessionInputBufferImpl.java:137)
        at org.apache.http.impl.io.SessionInputBufferImpl.fillBuffer(SessionInputBufferImpl.java:153)
        at org.apache.http.impl.conn.DefaultHttpResponseParser.parseHeadLine(DefaultHttpResponseParser.java:138)
        at org.apache.http.impl.DefaultBHttpClientConnection.receiveResponseHeader(DefaultBHttpClientConnection.java:163)
        at org.apache.http.impl.execchain.RedirectExec.execute(RedirectExec.java:108)
        at org.apache.http.impl.client.InternalHttpClient.doExecute(InternalHttpClient.java:184)
        at vn.pay.settlement.bank.BankHttpClient.chargeFee(BankHttpClient.java:142)
        at vn.pay.settlement.SettlementJob.processPending(SettlementJob.java:87)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

... (không có thread nào BLOCKED chờ khóa JVM; các thread còn lại của pod-0 đều RUNNABLE hoặc WAITING trong pool chờ việc)`
    },
    {
      name: 'jstack-pod1-0214.txt',
      lang: 'text',
      content: `2026-11-18 02:14:31
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):
Hostname: settlement-1 (pod-1)

"scheduling-1" #42 [19201] prio=5 os_prio=0 cpu=271508.62ms elapsed=264.81s tid=0x00007f9c2c118000 nid=19201 runnable  [0x00007f9c2a8d7000]
   java.lang.Thread.State: RUNNABLE
        at java.net.SocketInputStream.socketRead0(java.base@21.0.4/Native Method)
        at java.net.SocketInputStream.socketRead(java.base@21.0.4/SocketInputStream.java:171)
        at java.net.SocketInputStream.read(java.base@21.0.4/SocketInputStream.java:140)
        at java.io.BufferedInputStream.fill(java.base@21.0.4/BufferedInputStream.java:244)
        at java.io.BufferedInputStream.read1(java.base@21.0.4/BufferedInputStream.java:286)
        at java.io.BufferedInputStream.read(java.base@21.0.4/BufferedInputStream.java:351)
        at sun.security.ssl.SSLSocketImpl.readApplicationData(java.base@21.0.4/SSLSocketImpl.java:1000)
        at sun.security.ssl.SSLSocketImpl$AppInputStream.read(java.base@21.0.4/SSLSocketImpl.java:1210)
        at java.io.InputStream.read(java.base@21.0.4/InputStream.java:218)
        at org.apache.http.impl.io.SessionInputBufferImpl.streamRead(SessionInputBufferImpl.java:137)
        at org.apache.http.impl.io.SessionInputBufferImpl.fillBuffer(SessionInputBufferImpl.java:153)
        at org.apache.http.impl.conn.DefaultHttpResponseParser.parseHeadLine(DefaultHttpResponseParser.java:138)
        at org.apache.http.impl.DefaultBHttpClientConnection.receiveResponseHeader(DefaultBHttpClientConnection.java:163)
        at org.apache.http.impl.execchain.RedirectExec.execute(RedirectExec.java:108)
        at org.apache.http.impl.client.InternalHttpClient.doExecute(InternalHttpClient.java:184)
        at vn.pay.settlement.bank.BankHttpClient.chargeFee(BankHttpClient.java:142)
        at vn.pay.settlement.SettlementJob.processPending(SettlementJob.java:87)
        at java.lang.Thread.run(java.base@21.0.4/Thread.java:1583)

... (tương tự pod-0: không thread nào BLOCKED; hai JVM khác nhau, hai hostname khác nhau, cùng một mã nguồn đang chạy)`
    },
    {
      name: 'settlement-pods-incident.log',
      lang: 'text',
      content: `{"@timestamp":"2026-11-18T02:00:00.041+07:00","host":"settlement-0","level":"INFO","logger":"vn.pay.settlement.SettlementJob","thread":"scheduling-1","message":"shedlock acquired name=settlement-batch lock_until=2026-11-18T02:10:00+07:00"}
{"@timestamp":"2026-11-18T02:00:00.120+07:00","host":"settlement-0","level":"INFO","logger":"vn.pay.settlement.SettlementJob","thread":"scheduling-1","message":"batch start snapshot=14210 pending orders"}
{"@timestamp":"2026-11-18T02:00:01.233+07:00","host":"settlement-1","level":"INFO","logger":"net.javacrumbs.shedlock.core.AbstractTaskLocker","thread":"scheduling-1","message":"lock present on db, skipping name=settlement-batch"}
{"@timestamp":"2026-11-18T02:05:01.410+07:00","host":"settlement-1","level":"INFO","logger":"net.javacrumbs.shedlock.core.AbstractTaskLocker","thread":"scheduling-1","message":"lock present on db, skipping name=settlement-batch"}
{"@timestamp":"2026-11-18T02:10:00.512+07:00","host":"settlement-0","level":"INFO","logger":"vn.pay.settlement.SettlementJob","thread":"scheduling-1","message":"batch progress processed=7200 of 14210"}
{"@timestamp":"2026-11-18T02:10:07.905+07:00","host":"settlement-1","level":"INFO","logger":"vn.pay.settlement.SettlementJob","thread":"scheduling-1","message":"shedlock acquired name=settlement-batch lock_until=2026-11-18T02:20:07+07:00 (previous lock expired)"}
{"@timestamp":"2026-11-18T02:10:08.140+07:00","host":"settlement-1","level":"INFO","logger":"vn.pay.settlement.SettlementJob","thread":"scheduling-1","message":"batch start snapshot=7010 pending orders"}
{"@timestamp":"2026-11-18T02:19:42.318+07:00","host":"settlement-0","level":"INFO","logger":"vn.pay.settlement.SettlementJob","thread":"scheduling-1","message":"batch done processed=14210 elapsed=19m42s"}
{"@timestamp":"2026-11-18T02:29:31.770+07:00","host":"settlement-1","level":"INFO","logger":"vn.pay.settlement.SettlementJob","thread":"scheduling-1","message":"batch done processed=7010 elapsed=19m24s"}

-- shedlock table (PostgreSQL, truy vấn lúc 02:15 từ pod-1):
 name             | lock_until                    | locked_at                  | locked_by
------------------+-------------------------------+----------------------------+--------------
 settlement-batch | 2026-11-18 02:20:07+07        | 2026-11-18 02:10:07+07     | settlement-1

-- Kết quả đối soát sáng 18/11 (truy vấn trên settlement_record):
 order_id co 2 ban ghi ghi phi khac nhau: 7010 don
 tong phi bi tru trung: 7010 x 15000 = 105150000 VND
 transaction_id mau bi trung: ST-20261118-0007312 (pod-0 luc 02:11:03, pod-1 luc 02:11:05)`
    }
  ],
  questions: [
    'Cả hai thread dump đều khỏe mạnh, không BLOCKED, không deadlock. Vì sao khách vẫn bị trừ phí hai lần? Hãy nối các mốc thời gian 02:00, 02:10:07 và 02:19:42 lại với nhau.',
    'ShedLock là gì và hai tham số {{lockAtMostFor}} với {{lockAtLeastFor}} khác nhau thế nào? Vì sao cấu hình {{PT10M}} từng an toàn vào tháng 1 nay lại là nguyên nhân?',
    'Ngoài lỗi đa pod, {{fixedRate = 300000}} trong khi job chạy 20 phút còn gây hệ quả gì ngay trong một pod?',
    'Bạn sửa cả ngắn hạn (để không trừ trùng tối nay) và dài hạn (job phình tiếp vẫn an toàn) thế nào?'
  ],
  hints: [
    'Nhìn artifact 3: pod-1 lấy được khóa lúc 02:10:07 với ghi chú previous lock expired — tức khóa của pod-0 đã tự hết hạn khi pod-0 mới chạy được một nửa.',
    'Mở đầu cần hiểu: mỗi pod là một JVM riêng có đồng hồ scheduler riêng, nên cả 3 pod đều hẹn giờ chạy job; ShedLock là khóa dùng chung trong DB để chỉ một pod được chạy.',
    'Hãy tính: job của pod-0 đã xử lý 7 200/14 210 đơn lúc 02:10:00, còn pod-1 chụp danh sách 7 010 đơn PENDING còn lại rồi cũng chạy từ đầu danh sách đó — hai pod cùng gọi ngân hàng cho cùng các đơn.'
  ],
  answer: `**Tóm tắt:** Đây không phải sự cố treo thread mà là sự cố **chạy trùng**. ShedLock được đặt {{lockAtMostFor = "PT10M"}} tức khóa tự hết hạn sau 10 phút dù job chưa xong; đến khi job phình lên 20 phút, khóa hết hạn giữa chừng, pod-1 tưởng pod-0 đã chết nên lấy khóa và chạy cùng một lô, trừ phí trùng 7 010 đơn. Thread dump khỏe mạnh vì cả hai pod đều đang làm việc thật, chỉ là làm **hai lần cùng một việc**.

### Hiểu từ gốc: ba khái niệm cần nắm trước

**1. {{@Scheduled}} là một đồng hồ báo thức nằm trong từng JVM.** Spring Boot tự tạo một bộ lập lịch chạy nền; mặc định nó chỉ có **một thread** tên là {{scheduling-1}}. Mỗi pod trên Kubernetes là một JVM độc lập, có đồng hồ của riêng mình. Vì vậy 3 pod đều hẹn cùng một job: lúc 02:00 cả ba đồng hồ cùng reo.

**2. {{fixedRate}} tính giờ từ lúc lần chạy trước *bắt đầu*.** Đặt {{fixedRate = 300000}} nghĩa là cứ 5 phút tính từ mốc bắt đầu lần trước. Nếu job chạy 20 phút thì các mốc 5, 10, 15 phút đều đã qua: scheduler không chạy song song hai bản cùng một job trên một thread, mà lần chạy tiếp theo bắt đầu **ngay khi lần trước kết thúc** (bắt kịp lịch) — tức job chạy liên tục không nghỉ và các mốc giờ bị trễ dần. Khác với {{fixedDelay}} là "xong rồi mới đếm ngược tiếp 5 phút".

**3. ShedLock là khóa tủ đồ dùng chung, chìa nằm trong DB.** Vì 3 pod không nhìn thấy nhau, ShedLock dùng một bảng PostgreSQL tên là {{shedlock}} gồm một dòng duy nhất cho mỗi tên job: {{name}}, {{lock_until}} (khóa có hiệu lực đến lúc nào), {{locked_at}}, {{locked_by}} (pod nào đang giữ). Pod nào muốn chạy thì thử ghi dòng này; ghi được là thắng, ghi không được là thua và bỏ qua lượt đó. Có hai núm quan trọng:

| Tham số | Ý nghĩa đời thường |
|---|---|
| {{lockAtMostFor}} | Chiếc khóa tự mở ra sau tối đa bấy nhiêu phút, **kể cả khi người giữ vẫn đang làm** — cơ chế an toàn phòng khi pod bị chết giữa chừng thì pod khác còn giành chạy bù được |
| {{lockAtLeastFor}} | Khóa giữ tối thiểu bấy lâu, tránh việc job vừa xong đã có pod khác chạy lại ngay trong cùng một cửa sổ |

Điểm mấu chốt mà nhiều người nhầm: {{lockAtMostFor}} **không phải** là "cho phép job chạy tối đa bấy nhiêu phút". Nó là thời hạn của khóa. Nếu job chạy lâu hơn thời hạn đó, pod khác sẽ cướp khóa và chạy **song song** với pod đang chạy dở.

### Nguyên nhân gốc

Chuỗi nhân quả gồm ba mắt xích:

1. **Job phình vượt cả chu kỳ lẫn thời hạn khóa.** Tháng 1 job chạy 2 phút: chu kỳ 5 phút và khóa 10 phút đều dư. Tháng 11 job chạy khoảng 20 phút (19m42s và 19m24s trong log): vượt chu kỳ 5 phút và vượt khóa 10 phút.
2. **Khóa hết hạn giữa chừng.** Pod-0 lấy khóa lúc 02:00:00 với {{lock_until = 02:10:00}}. Lúc 02:10:00 pod-0 mới xử lý được 7 200/14 210 đơn. Pod-1 thử lấy khóa ở các lượt 02:00 và 02:05 đều thất bại (đúng thiết kế), nhưng ở lượt 02:10:07 thì dòng trong DB đã hết hạn nên pod-1 chiếm được khóa — ShedLock hiểu nhầm rằng pod-0 đã chết.
3. **Code không tự phòng vệ khi chạy trùng.** Pod-1 chụp danh sách 7 010 đơn {{PENDING}} còn lại rồi lặp từ đầu danh sách: với mỗi đơn, **gọi ngân hàng trừ phí trước**, ghi bản ghi, rồi mới đặt {{SETTLED}}. Vì danh sách đã chụp sẵn trong bộ nhớ và vòng lặp không kiểm tra lại trạng thái đơn, pod-1 trừ phí các đơn mà pod-0 cũng đang (hoặc sắp) trừ phí. Ngân hàng không chặn trùng (mỗi lần gọi là một lệnh trừ phí hợp lệ), nên 7 010 đơn bị trừ hai lần.

~~~text
02:00:00  pod-0 lấy khóa (hết hạn 02:10:00), chạy, chụp 14 210 đơn
02:00/02:05  pod-1 thử khóa -> còn hạn -> bỏ qua (đúng)
02:10:00  pod-0 mới xong 7 200/14 210 đơn, khóa hết hạn
02:10:07  pod-1 lấy khóa, chụp 7 010 đơn còn lại, chạy song song
02:19:42  pod-0 xong 14 210 đơn; pod-1 vẫn đang trừ phí trùng các đơn đó
02:29:31  pod-1 xong 7 010 đơn -> 7 010 đơn bị trừ phí 2 lần
~~~

Hệ quả thứ hai của {{fixedRate}}: ngay trong pod-0, lần chạy kế tiếp lẽ ra ở mốc 02:05 bị dồn đến 02:19:42 mới bắt đầu (thread scheduler duy nhất đang bận). Đây là chuyện trễ lịch, thứ yếu so với chuyện trùng lặp đa pod ở trên — và là lý do {{fixedRate}} phù hợp cho job ngắn, còn job dài thường nên dùng {{fixedDelay}} hoặc lịch cron theo cửa sổ thời gian đóng băng.

### Dẫn chứng

- Thread dump pod-0 lúc 02:14:30 và pod-1 lúc 02:14:31: {{scheduling-1}} đều {{RUNNABLE}} tại {{BankHttpClient.chargeFee(BankHttpClient.java:142)}} ← {{SettlementJob.processPending(SettlementJob.java:87)}}. Hai JVM, hai hostname khác nhau cùng chạy một job — bằng chứng trực tiếp của chạy trùng, không phải deadlock (không thread nào chờ khóa JVM).
- Log pod-1 lúc 02:10:07: {{shedlock acquired ... (previous lock expired)}} và bảng {{shedlock}} cho thấy {{locked_by = settlement-1}}, {{lock_until = 02:20:07}} — khóa có hiệu lực 10 phút tính từ 02:10:07, trong khi pod-0 lúc đó vẫn đang chạy đến 02:19:42.
- Số học khớp nhau: 14 210 đơn trừ 7 200 đơn đã xong lúc 02:10:00 bằng **7 010** — đúng bằng số đơn trong ảnh chụp của pod-1 và đúng bằng số đơn bị trừ trùng khi đối soát. Đơn mẫu {{ST-20261118-0007312}} bị trừ ở pod-0 lúc 02:11:03 và pod-1 lúc 02:11:05.
- Dấu vết cấu hình: khóa 10 phút chỉ vừa với job 2 phút của tháng 1; log lượt chạy tháng 11 dài 19–20 phút đã vượt nó từ lâu mà không ai để ý vì không có cảnh báo nào.

### Cách sửa

**Ngăn trừ trùng tối nay (ngắn hạn):**

~~~java
// 1) lockAtMostFor phải LỚN HƠN thời gian chạy dài nhất đã đo được,
//    cộng biên độ dự phòng (job 20 phút -> đặt 30-45 phút)
@Scheduled(fixedRate = 300000)
@SchedulerLock(name = "settlement-batch",
               lockAtMostFor = "PT30M",   // trước đây: PT10M (nguyên nhân)
               lockAtLeastFor = "PT2M")
public void processPending() { /* ... */ }
~~~

~~~properties
# Bật metric của ShedLock (nếu dùng bản hỗ trợ Micrometer) để thấy
# số lần bị skip và thời gian giữ khóa; tối thiểu hãy log duration mỗi lần chạy
~~~

**Sửa bền vững (dài hạn) — đừng chỉ dựa vào khóa:**

1. **Đặt {{lockAtMostFor}} theo số đo, có cảnh báo.** Đo thời gian chạy p99 của job; đặt khóa bằng khoảng 1,5 lần p99 đó. Thêm cảnh báo khi thời gian chạy vượt 80% thời hạn khóa — đó là dấu hiệu khóa sắp hết hạn giữa chừng. Nhược điểm cần biết: nếu pod chết giữa chừng, khóa bị giữ đến hết {{lockAtMostFor}} nên job bù sẽ trễ theo; đặt càng dài thì thời gian chết chờ càng lâu. Đây là đánh đổi cố hữu của ShedLock, không có cách đặt vừa dài vừa ngắn cùng lúc.
2. **Nhận việc theo nguyên tử (claim-first) trong DB.** Trước khi gọi ngân hàng, hãy giành quyền xử lý đơn bằng một lệnh UPDATE có điều kiện; chỉ pod thắng mới được trừ phí. Như vậy dù khóa ShedLock có hết hạn và hai pod cùng chạy, mỗi đơn vẫn chỉ được trừ một lần:

~~~java
// Claim trước: UPDATE ... WHERE status='PENDING' là nguyên tử theo dòng.
// Chỉ đúng 1 pod cập nhật được 1 dòng; các pod còn lại nhận kết quả 0 và bỏ qua.
int claimed = jdbcTemplate.update(
    "UPDATE settlement_order SET status='PROCESSING', claimed_by=?, claimed_at=now() "
  + "WHERE id=? AND status='PENDING'", hostName, orderId);
if (claimed == 0) {
    continue; // pod khác đã claim đơn này -> tuyệt đối không gọi ngân hàng
}
bankClient.chargeFee(order);          // chỉ người thắng mới trừ phí
jdbcTemplate.update(
    "UPDATE settlement_order SET status='SETTLED' WHERE id=?", orderId);
~~~

Lưu ý của cách claim: nếu pod thắng chết sau bước claim mà trước bước trừ phí, đơn sẽ nằm ở {{PROCESSING}} mãi. Cần một cơ chế thu hồi: đơn ở {{PROCESSING}} quá 10 phút ({{claimed_at < now() - interval '10 minutes'}}) thì được phép claim lại. Đây là chi phí phải trả, nhưng đổi lại tính đúng đắn không còn phụ thuộc vào độ dài của khóa.
3. **Đóng băng cửa sổ xử lý.** Với job chạy 20 phút mà chu kỳ chỉ 5 phút, hãy đổi sang lịch theo cửa sổ: mỗi lần chạy chỉ xử lý các đơn thuộc khoảng [mốc-5phút, mốc) đã đóng, không quét lại các đơn mới phát sinh. Khi đó dù một lần chạy bị lặp, nó lặp đúng cửa sổ cũ và bước claim ở trên chặn trùng.
4. **Thu hồi thiệt hại và đối soát:** hoàn lại 7 010 khoản phí trùng (105 150 000 đồng) cho ngân hàng đối tác xử lý, và thêm truy vấn đối soát định kỳ đếm {{order_id}} có hai bản ghi phí để phát hiện sớm nếu tái diễn.

### Phòng ngừa

- Quy tắc đặt khóa: {{lockAtMostFor}} phải có con số đo lường đi kèm (ví dụ ghi trong tài liệu vận hành: "job p99 22 phút, khóa 30 phút, xem lại khi lưu lượng tăng gấp đôi").
- Cảnh báo vận hành: thời gian chạy của job so với thời hạn khóa; số lần log "previous lock expired" khi pod gốc vẫn còn chạy.
- Khi thêm pod hoặc tăng lưu lượng, rà soát lại mọi job có {{@SchedulerLock}}: thời gian chạy tăng theo tải, cấu hình khóa thì không tự tăng theo.
- Test đa instance: chạy 2 JVM cùng lúc với job giả lập 12 phút và khóa 10 phút, xác minh không có đơn nào bị xử lý hai lần; test này sẽ đỏ ngay với cấu hình cũ.

### Trả lời mẫu khi phỏng vấn

"Sự cố này không phải deadlock. Cả hai thread dump đều RUNNABLE tại dòng gọi ngân hàng, chỉ khác hostname — tức hai pod đang cùng chạy một job. ShedLock đặt lockAtMostFor mười phút trong khi job đã phình lên hai mươi phút, nên khóa tự hết hạn giữa chừng và pod thứ hai cướp được khóa, chụp cùng danh sách đơn còn lại rồi trừ phí trùng. Tôi xử lý theo hai lớp: trước mắt nới lockAtMostFor lên trên thời gian chạy đã đo và thêm cảnh báo khi job vượt tám mươi phần trăm thời hạn khóa; lâu dài chuyển sang claim từng đơn bằng UPDATE nguyên tử trạng thái PENDING trước khi gọi ngân hàng, để dù khóa có hết hạn, mỗi đơn cũng chỉ được trừ một lần, kèm cơ chế thu hồi đơn PROCESSING bị treo khi pod chết."

> Senior tip: ShedLock chỉ bảo vệ ở mức "một pod được chạy", nó không bảo vệ dữ liệu ở mức "mỗi đơn chỉ được xử lý một lần". Khi hành động nghiệp vụ có tiền thật (trừ phí, ghi nợ), lớp bảo vệ cuối cùng phải nằm ở chính dòng dữ liệu — UPDATE có điều kiện trạng thái hoặc ràng buộc duy nhất — chứ không nằm ở một chiếc khóa có thời hạn. Và một thói quen rẻ tiền nhưng cứu nhiều lần: mỗi khi lưu lượng tăng gấp đôi, mở danh sách mọi {{lockAtMostFor}} ra xem lại, vì job sẽ dài ra mà khóa thì đứng yên.`,
  rubric: [
    'Chẩn đoán đúng là chạy trùng đa pod chứ không phải deadlock: trích hai thread dump RUNNABLE tại SettlementJob.processPending:87 trên hai hostname khác nhau và log shedlock acquired (previous lock expired) lúc 02:10:07.',
    'Giải thích đúng ShedLock và phân biệt lockAtMostFor (thời hạn khóa tự hết hạn kể cả khi job chưa xong) với lockAtLeastFor; chỉ ra khóa PT10M vừa với job 2 phút tháng 1 nhưng job 20 phút tháng 11 vượt qua.',
    'Nối được chuỗi số liệu: 14 210 đơn trừ 7 200 đơn xong lúc 02:10:00 bằng 7 010 đơn bị trừ trùng (105 150 000 đồng), và nêu hệ quả fixedRate trễ lịch trong một pod do scheduler 1 thread.',
    'Đề xuất sửa hai lớp: nới lockAtMostFor theo thời gian chạy đã đo kèm cảnh báo, và claim nguyên tử từng đơn (UPDATE WHERE status=PENDING trước khi gọi ngân hàng) kèm thu hồi PROCESSING treo; nêu phòng ngừa bằng rà soát khi tăng tải và test đa instance.'
  ],
  tags: ['shedlock', 'scheduled', 'fixedRate', 'kubernetes', 'multi-instance', 'duplicate-processing']
},
{
  id: 'lab-thread-066',
  category: 'thread',
  title: 'Log ghi đồng bộ: cứ 3 phút rưỡi request lại khựng 25 giây vì rollover nén gzip giữ khóa appender',
  level: 'senior',
  scenario: `**Bối cảnh:** **PayVN API** (Spring Boot 3.4, Java 21, Logback 1.5) chạy 4 pod trên Kubernetes, mỗi pod khoảng **850 req/s**. Log ghi ra file **đồng bộ** (không qua AsyncAppender) bằng {{RollingFileAppender}}: file đang ghi là {{/var/log/app/payvn.log}}, đầy **200 MB** thì cuốn sang file mới và **nén file cũ thành .gz ngay trong JVM**. Root level INFO, trung bình mỗi request sinh khoảng 7 dòng log.

**Triệu chứng:** Từ 10:00 ngày 05/12/2026, cứ khoảng **3 phút rưỡi**, p99 của toàn bộ API vọt từ khoảng **50 ms lên 2,4–3,1 giây** trong khoảng 25 giây rồi tự trở về bình thường; throughput tụt từ 850 xuống khoảng 310 req/s trong các cửa sổ đó, ingress ghi nhận một số 502. CPU pod chỉ cao khoảng 35% (tính trên 4 nhân), heap bình thường, DB và các downstream không có dấu hiệu bất thường. Team trực nghi ngờ một job nền chạy theo chu kỳ nhưng chưa tìm ra.

**Dữ liệu thu thập:** Thread dump {{jcmd}} lấy đúng lúc p99 vọt (10:07), cấu hình {{logback-spring.xml}}, danh sách file log kèm thời gian sửa, và bảng p99 theo phút.`,
  artifacts: [
    {
      name: 'jstack-rollover-1007.txt',
      lang: 'text',
      content: `2026-12-05 10:07:12
Full thread dump OpenJDK 64-Bit Server VM (21.0.4+7-LTS-151 mixed mode, sharing):

"http-nio-8080-exec-23" #85 [22140] prio=5 os_prio=0 cpu=24180.55ms elapsed=1905.30s tid=0x00007fb3c41b2000 nid=22140 runnable  [0x00007fb3c33f6000]
   java.lang.Thread.State: RUNNABLE
        at java.util.zip.Deflater.def(java.base@21.0.4/Native Method)
        at java.util.zip.DeflaterOutputStream.write(java.base@21.0.4/DeflaterOutputStream.java:166)
        at java.util.zip.GZIPOutputStream.write(java.base@21.0.4/GZIPOutputStream.java:108)
        at ch.qos.logback.core.rolling.helper.GzipCompressor... (nén file cũ)
        at ch.qos.logback.core.rolling.RollingFileAppender.rollOver(RollingFileAppender.java:194)
        at ch.qos.logback.core.rolling.RollingFileAppender.subAppend(RollingFileAppender.java:237)
        - locked <0x00000007a41c3d08> (a ch.qos.logback.core.rolling.RollingFileAppender)
        at ch.qos.logback.core.OutputStreamAppender.subAppend(OutputStreamAppender.java:228)
        at ch.qos.logback.core.OutputStreamAppender.append(OutputStreamAppender.java:102)
        at ch.qos.logback.core.UnsynchronizedAppenderBase.doAppend(UnsynchronizedAppenderBase.java:84)
        at ch.qos.logback.core.spi.AppenderAttachableImpl.appendLoopOnAppenders(AppenderAttachableImpl.java:51)
        at ch.qos.logback.classic.Logger.callAppenders(Logger.java:259)
        at ch.qos.logback.classic.Logger.info(Logger.java:889)
        at vn.pay.api.PaymentController.createOrder(PaymentController.java:74)

"http-nio-8080-exec-41" #103 [22198] prio=5 os_prio=0 cpu=910.22ms elapsed=1902.11s tid=0x00007fb3c41e8000 nid=22198 waiting for monitor entry  [0x00007fb3c2f9d000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at ch.qos.logback.core.rolling.RollingFileAppender.subAppend(RollingFileAppender.java:237)
        - waiting to lock <0x00000007a41c3d08> (a ch.qos.logback.core.rolling.RollingFileAppender)
        at ch.qos.logback.core.OutputStreamAppender.subAppend(OutputStreamAppender.java:228)
        at ch.qos.logback.core.OutputStreamAppender.append(OutputStreamAppender.java:102)
        at ch.qos.logback.core.UnsynchronizedAppenderBase.doAppend(UnsynchronizedAppenderBase.java:84)
        at vn.pay.api.PaymentController.createOrder(PaymentController.java:74)

"http-nio-8080-exec-77" #139 [22244] prio=5 os_prio=0 cpu=885.47ms elapsed=1901.88s tid=0x00007fb3c41f9000 nid=22244 waiting for monitor entry  [0x00007fb3c2f7b000]
   java.lang.Thread.State: BLOCKED (on object monitor)
        at ch.qos.logback.core.rolling.RollingFileAppender.subAppend(RollingFileAppender.java:237)
        - waiting to lock <0x00000007a41c3d08> (a ch.qos.logback.core.rolling.RollingFileAppender)
        at ch.qos.logback.core.OutputStreamAppender.subAppend(OutputStreamAppender.java:228)
        at ch.qos.logback.core.OutputStreamAppender.append(OutputStreamAppender.java:102)
        at ch.qos.logback.core.UnsynchronizedAppenderBase.doAppend(UnsynchronizedAppenderBase.java:84)
        at vn.pay.api.PaymentController.getOrder(PaymentController.java:118)

... (đếm trên toàn bộ dump: 186/200 thread http-nio BLOCKED chờ cùng monitor <0x00000007a41c3d08>; thread giữ khóa duy nhất là exec-23)
... (lấy thêm dump lúc 10:07:17 và 10:07:22: exec-23 vẫn RUNNABLE tại Deflater.def, các thread BLOCKED không đổi)`
    },
    {
      name: 'logback-config-metrics.txt',
      lang: 'text',
      content: `<!-- logback-spring.xml (trích) -->
<appender name="FILE" class="ch.qos.logback.core.rolling.RollingFileAppender">
  <file>/var/log/app/payvn.log</file>
  <rollingPolicy class="ch.qos.logback.core.rolling.SizeAndTimeBasedRollingPolicy">
    <fileNamePattern>/var/log/app/payvn.%d{yyyy-MM-dd}.%i.log.gz</fileNamePattern>
    <maxFileSize>200MB</maxFileSize>
    <maxHistory>7</maxHistory>
    <totalSizeCap>3GB</totalSizeCap>
  </rollingPolicy>
  <encoder><pattern>%date %level [%thread] %logger - %msg%n</pattern></encoder>
  <!-- immediateFlush không khai báo => mặc định true; KHÔNG có AsyncAppender -->
</appender>
<root level="INFO"><appender-ref ref="FILE"/></root>

$ ls -lt /var/log/app | head -8
-rw-r--r-- 1 app app 200M Dec  5 10:10 payvn.log
-rw-r--r-- 1 app app  18M Dec  5 10:10 payvn.2026-12-05.3.log.gz
-rw-r--r-- 1 app app  18M Dec  5 10:06 payvn.2026-12-05.2.log.gz
-rw-r--r-- 1 app app  18M Dec  5 10:03 payvn.2026-12-05.1.log.gz
-rw-r--r-- 1 app app  18M Dec  5 09:59 payvn.2026-12-05.0.log.gz

# Luu luong log do tai pod (metrics): ~850 req/s x 7 dong/request x ~170 byte/dong
#   ≈ 1,0 MB/s  ->  day 200 MB sau ~200 giay (3 phut 20 giay)
# Thoi gian nen 200 MB thanh .gz do truck tiep (dung dong nguon goc o nhung luc khac):
#   24,6 s / 26,1 s / 25,3 s o 3 lan cuon gan nhat

# p99 theo phut (chi so cua pod nay):
#   10:00  52 ms    10:04  48 ms    10:08  55 ms    10:12  51 ms
#   10:01  49 ms    10:05  54 ms    10:09  47 ms    10:13  50 ms
#   10:02  51 ms    10:06  49 ms    10:10 2900 ms  10:14  53 ms
#   10:03 2400 ms   10:07 3100 ms  10:11  52 ms`
    },
    {
      name: 'latency-watchdog.log',
      lang: 'text',
      content: `2026-12-05 10:03:12.410 [scheduling-1] WARN  vn.pay.api.ops.LatencyReporter - p99=2400ms throughput=318rps baseline=850rps
2026-12-05 10:03:38.120 [scheduling-1] INFO  vn.pay.api.ops.LatencyReporter - p99=55ms throughput=846rps (da hoi phuc)
2026-12-05 10:06:38.905 [scheduling-1] WARN  vn.pay.api.ops.LatencyReporter - p99=2600ms throughput=335rps baseline=850rps
2026-12-05 10:07:05.530 [scheduling-1] INFO  vn.pay.api.ops.LatencyReporter - p99=51ms throughput=851rps (da hoi phuc)
2026-12-05 10:10:02.317 [scheduling-1] WARN  vn.pay.api.ops.LatencyReporter - p99=2900ms throughput=302rps baseline=850rps
2026-12-05 10:10:28.940 [scheduling-1] INFO  vn.pay.api.ops.LatencyReporter - p99=53ms throughput=849rps (da hoi phuc)`
    }
  ],
  questions: [
    'Vì sao p99 chỉ vọt thành chu kỳ khoảng 3 phút rưỡi rồi tự tốt trở lại, trong khi CPU, heap và DB đều bình thường? Khoảng thời gian giữa các lần vọt có liên quan gì tới con số trong cấu hình log?',
    'Thread {{http-nio-8080-exec-23}} đang làm gì, vì sao một request thường lại giữ khóa khiến 186 thread còn lại {{BLOCKED}}? Khóa ở đây là khóa nào?',
    'Sửa thế nào trong đêm nay và lâu dài? Đặc biệt: nếu chỉ bọc AsyncAppender quanh appender hiện tại thì có đủ không?'
  ],
  hints: [
    'Tính thời gian làm đầy file: log sinh khoảng 1,0 MB/s, file đầy 200 MB sau khoảng 200 giây — trùng với chu kỳ vọt p99 trong artifact 2 và 3.',
    'Đừng nhìn các thread đang chờ; hãy nhìn thread đang giữ khóa {{- locked <0x00000007a41c3d08>}}: nó RUNNABLE tại {{Deflater.def}}, tức đang nén dữ liệu chứ không phải đang xử lý nghiệp vụ.',
    'Cân nhắc chuyện bọc AsyncAppender: trong 25 giây cuốn file, app vẫn sinh khoảng 5 950 log event mỗi giây — hàng đợi phải chứa bao nhiêu event mới không tràn trong lúc worker bị giữ ở bước nén?'
  ],
  answer: `**Tóm tắt:** Thủ phạm là **rollover kèm nén gzip chạy đồng bộ trên thread request**. File log đầy 200 MB sau khoảng 200 giây; thread request xui xẻo chạm ngưỡng phải nén file cũ (khoảng 25 giây) trong khi vẫn giữ khóa của {{RollingFileAppender}}, khiến gần như mọi thread Tomcat xếp hàng chờ ghi log. Sửa gốc là đưa việc nén ra ngoài đường đi của request thread — không nén trong JVM, hoặc để AsyncAppender hứng với đánh đổi rõ ràng.

### Hiểu từ gốc: appender và rollover là gì

**Appender** là bộ phận ghi log cuối cùng, kiểu như "người thư ký duy nhất" của cả ứng dụng: mọi thread nghiệp vụ đều phải đưa dòng log cho cùng một thư ký này để sắp chữ vào file. Để hai dòng log không bao giờ ghi chồng lên nhau giữa chừng, Logback cho thư ký làm việc trong một **khóa (monitor)**: mỗi lần ghi phải lấy khóa, ghi xong mới nhả. Bình thường việc này chỉ tốn vài chục micro giây nên không ai cảm thấy.

**Rollover** là lúc file đang ghi đầy đến giới hạn {{maxFileSize = 200MB}}: thư ký đóng cuộn cũ lại, đổi sang cuộn mới và — trong cấu hình này vì mẫu tên kết thúc bằng {{.gz}} — **nén cuộn cũ thành file .gz** để tiết kiệm đĩa (200 MB chữ nén còn khoảng 18 MB). Tai hại nằm ở chỗ: việc cuốn + nén này được thực hiện bởi **thread vừa gọi log và chạm ngưỡng** — có thể là một thread request đang phục vụ khách — và trong toàn bộ thời gian nén, thread đó **vẫn giữ khóa** của appender. Thư ký bị khóa vào việc nén, các thread khác muốn ghi log đều phải đứng xếp hàng sau khóa, trong khi request của khách chưa trả lời được cho tới khi ghi log xong.

### Nguyên nhân gốc

~~~text
Log sinh ~1,0 MB/s (850 req/s x 7 dong x ~170 byte)
File 200 MB day sau ~200 s -> cuon file + nen .gz mat ~25 s
Trong 25 s do: 1 thread giu khoa nen file, ~186 thread BLOCKED cho khoa
-> p99 vot 2,4-3,1 s, throughput tut xuong ~310 req/s, roi tu hoi phuc
~~~

Vì sao CPU tổng chỉ khoảng 35%? Nén gzip là đơn luồng trên **một** nhân; pod có 4 nhân nên 1 nhân chạy 100% nén cộng phần còn lại nhàn rỗi cho ra khoảng 35%. Vì sao tự khỏi? Nén xong thì khóa được nhả, hàng đợi thread BLOCKED xả hết trong vài giây. Vì sao đúng chu kỳ 3 phút rưỡi? Đó chính là thời gian làm đầy 200 MB ở tốc độ log ~1,0 MB/s — lịch trình sự cố do **tốc độ sinh log** quyết định, không phải do một job nền nào.

Đây là biến thể khác của bệnh "log đồng bộ chặn request": ở các sự cố thường gặp, khóa appender bị giữ trong lúc ghi đĩa xuống từng dòng, nên hệ thống chậm **liên tục**. Ở đây khóa chỉ bị giữ có chu kỳ, trong sự kiện rollover — vì vậy biểu đồ p99 răng cưa theo chu kỳ là manh mối chẩn đoán quan trọng nhất.

### Dẫn chứng

- Thread dump lúc 10:07:12: {{http-nio-8080-exec-23}} {{RUNNABLE}} tại {{Deflater.def}} ← {{GZIPOutputStream.write}} ← {{RollingFileAppender.rollOver(RollingFileAppender.java:194)}} và dòng {{- locked <0x00000007a41c3d08>}} cho thấy nó đang giữ monitor của appender. Ba dump liên tiếp trong 10 giây đều thấy nó ở {{Deflater.def}}.
- 186/200 thread http-nio {{BLOCKED (on object monitor)}} cùng chờ một khóa {{<0x00000007a41c3d08>}} tại {{RollingFileAppender.subAppend}} ← {{OutputStreamAppender.append}} ← {{Logger.info}} — tức họ đều kẹt ở bước ghi log, không phải ở DB hay downstream.
- Cấu hình: {{SizeAndTimeBasedRollingPolicy}}, {{maxFileSize=200MB}}, mẫu tên kết thúc {{.log.gz}} (nén đồng bộ), {{immediateFlush}} mặc định true, **không có AsyncAppender**.
- Số học khớp nhau: các bản .gz 18 MB xuất hiện lúc 09:59, 10:03, 10:06, 10:10 — cách nhau khoảng 3 phút rưỡi; phép tính 200 MB / 1,0 MB/s ≈ 200 giây cho cùng một chu kỳ; ba lần nén đo được 24,6 s / 26,1 s / 25,3 s khớp độ rộng các cửa sổ p99 vọt trong log watchdog (10:03:12–10:03:38, 10:06:38–10:07:05, 10:10:02–10:10:28).

### Cách sửa

**Đêm nay (ngăn các đợt khựng lặp lại):**

1. **Bỏ nén trong JVM:** đổi mẫu tên từ {{.log.gz}} thành {{.log}} thuần. Rollover khi đó chỉ là đổi tên file (công việc gần như tức thì tính bằng mili giây), việc nén để ngoài JVM làm sau bằng cron/systemd-tmpfiles/logrotate hoặc shipper log. Đây là thay đổi một dòng cấu hình và loại bỏ đúng nguyên nhân.
2. **Giảm tạm thời khối lượng log** trên các đường nóng nếu cần thêm dư địa (ví dụ chuyển bớt log INFO chi tiết xuống DEBUG có điều kiện), nhưng nhớ đây chỉ là giảm đau: chu kỳ sẽ dài ra chứ gốc bệnh vẫn còn.

**Lâu dài:**

~~~xml
<!-- Lua chon ben vung: ghi ra stdout, de nen/xoay nam ngoai JVM -->
<appender name="STDOUT" class="ch.qos.logback.core.ConsoleAppender">
  <encoder><pattern>%date %level [%thread] %logger - %msg%n</pattern></encoder>
</appender>
<root level="INFO"><appender-ref ref="STDOUT"/></root>
~~~

1. **Ghi log ra stdout, để nền tảng nén và xoay ngoài JVM.** Đây là cách làm chuẩn trên Kubernetes: ứng dụng chỉ viết ra stdout, Fluent Bit/CloudWatch agent thu thập, nén và vận chuyển đi. App không còn tốn CPU nén, không còn rollover trong đường request, và pod chết cũng không mất đĩa log của node.
2. **Nếu vẫn phải ghi file trong JVM:** chuyển rollover sang {{TimeBasedRollingPolicy}} theo ngày để việc cuốn + nén rơi vào giờ thấp điểm, đặt {{maxHistory}} kèm {{totalSizeCap}} đủ chặt, và cân nhắc không nén mà để shipper nén.
3. **Bọc AsyncAppender — và hiểu rõ giới hạn của nó ở sự cố này.** AsyncAppender giúp thread request chỉ việc bỏ event vào hàng đợi rồi đi tiếp, việc cuốn + nén do worker duy nhất gánh. Nhưng hãy tính hàng đợi: trong 25 giây nén, app sinh khoảng 850 × 7 ≈ 5 950 event/giây, tức khoảng 150 000 event. Hàng đợi mặc định 256 chỗ sẽ tràn ngay; với cấu hình mặc định ({{neverBlock=false}}) thread request lại bị chặn như cũ, chỉ là chặn ở hàng đợi thay vì ở khóa file. Muốn async gánh được rollover phải hoặc đặt hàng đợi rất lớn (tốn RAM, vẫn không chịu được file lớn hơn), hoặc chấp nhận mất log trong cửa sổ nén bằng {{neverBlock=true}} kèm giám sát số event bị bỏ. Vì thế async là lớp giảm đau tốt, còn **bỏ nén đồng bộ trong JVM mới là sửa tận gốc**.
4. **Bật {{immediateFlush=false}}** cho appender file nếu còn dùng file: giảm số lần ép ghi xuống đĩa ở nhịp thường. Lưu ý cách này không chữa rollover — nén vẫn giữ khóa như cũ — nên đừng nhầm là thuốc đặc trị.

| Cách | Còn khựng khi rollover? | Đánh đổi |
|---|---|---|
| Bỏ .gz, nén ngoài JVM | Không (chỉ đổi tên file) | Đĩa tốn hơn tới khi job nén ngoài chạy |
| Tăng maxFileSize lên 1 GB | Có, nhưng thưa gấp 5 lần và lâu hơn mỗi lần | Chỉ giảm tần suất, không chữa gốc |
| AsyncAppender + neverBlock=true | Không chặn request | Mất log trong cửa sổ rollover nếu hàng đợi đầy |
| Stdout + Fluent Bit nén ngoài | Không | Phụ thuộc hạ tầng nền tảng, đổi cách xem log |

### Phòng ngừa

- Quy tắc review cấu hình log: **cấm nén đồng bộ trong JVM trên đường request**; mọi thao tác nặng định kỳ của appender (cuốn, nén, xóa lịch sử) phải nằm ngoài request thread hoặc ngoài JVM.
- Đo và cảnh báo **khối lượng log MB/s** cùng **thời gian còn lại tới lần rollover tiếp theo** (dung lượng file hiện tại chia tốc độ sinh); p99 răng cưa theo chu kỳ đều đặn là dấu hiệu kinh điển của rollover.
- Bổ sung thời lượng rollover vào quan sát vận hành (log lại khi cuốn xong kèm thời gian nén); khi thời gian nén vượt vài giây là đã cần xử lý trước khi thành sự cố.
- Khi kiểm thử tải, chạy đủ lâu để chạm ít nhất một lần rollover ở mức tải đỉnh — nhiều hệ thống chỉ lộ bệnh này ở production vì môi trường test không bao giờ ghi đủ 200 MB.

### Trả lời mẫu khi phỏng vấn

"Tôi nhìn biểu đồ p99 răng cưa đều đặn vài phút một lần, CPU thấp, nên không nghĩ tới downstream. Dump đúng lúc vọt cho thấy một thread request RUNNABLE tại Deflater.def trong RollingFileAppender.rollOver và giữ monitor của appender, còn khoảng 186 thread BLOCKED chờ cùng khóa đó tại subAppend. File log 200 MB đầy sau khoảng 200 giây vì tốc độ sinh khoảng một megabyte mỗi giây, và mỗi lần cuốn phải nén gzip mất khoảng 25 giây trên chính thread request. Hướng sửa của tôi là bỏ nén trong JVM trước, nén ngoài bằng job riêng hoặc chuyển sang stdout để Fluent Bit xử lý; nếu bọc AsyncAppender thì phải tính hàng đợi theo tốc độ sinh nhân thời gian rollover, nếu không hàng đợi lại thành điểm chặn mới."

> Senior tip: Khi p99 vọt theo chu kỳ đều như nhịp đồng hồ, hãy chia dung lượng cho tốc độ sinh — rất nhiều "job nền bí ẩn" thực ra là rollover của log, cache hết hạn hàng loạt, hoặc khóa API hết hạn. Và một nguyên tắc chung: bất cứ việc IO nặng nào chạy định kỳ trên thread request (nén file, ghi DB theo lô, flush chỉ số) đều nên bị chất vấn "việc này có đổi tên thành chạy ở worker riêng được không" ngay từ lúc review cấu hình.`,
  rubric: [
    'Nhận diện rollover + nén gzip đồng bộ là nguyên nhân: trích thread exec-23 RUNNABLE tại Deflater.def/RollingFileAppender.rollOver và giữ khóa <0x00000007a41c3d08>, 186 thread BLOCKED chờ cùng monitor tại subAppend.',
    'Giải thích được chu kỳ sự cố bằng số học: tốc độ sinh log khoảng 1,0 MB/s làm đầy 200 MB sau khoảng 200 giây, thời gian nén khoảng 25 giây khớp các cửa sổ p99 vọt 2,4-3,1 s và lý do CPU tổng thấp (nén đơn luồng trên 1/4 nhân).',
    'Đề xuất sửa có phân tầng: bỏ nén trong JVM/log ra stdout để nén ngoài là sửa gốc; chỉ tăng maxFileSize là giảm tần suất; phân tích vì sao AsyncAppender một mình có thể chưa đủ (hàng đợi phải chứa khoảng 150 000 event trong 25 giây rollover, hoặc chấp nhận mất log bằng neverBlock=true).',
    'Nêu phòng ngừa: cấm nén đồng bộ trên request thread khi review cấu hình log, cảnh báo khối lượng log và thời gian tới rollover, kiểm thử tải chạm ngưỡng rollover.'
  ],
  tags: ['logback', 'logging', 'rollover', 'gzip', 'appender-lock', 'blocked']
}
);
