// Màn chơi thật (AGENTS.md mục 19): steps cho track concurrency. Chỉ THÊM object vào push(...); id step-concurrency-NNN tăng dần.
(window.LESSON_STEPS = window.LESSON_STEPS || []).push(
{
  id: 'step-concurrency-001',
  lesson: 'lesson-concurrency-001',
  heading: 'Double-checked locking và vì sao cần volatile',
  type: 'blank',
  prompt: 'Điền từ khóa còn thiếu để double-checked locking đúng.',
  code: 'class ConfigStore {\n    private ___ ConfigStore instance;\n\n    static ConfigStore get() {\n        if (instance == null) {\n            synchronized (ConfigStore.class) {\n                if (instance == null) {\n                    instance = new ConfigStore();\n                }\n            }\n        }\n        return instance;\n    }\n}',
  blanks: [['volatile', 'Volatile']],
  explain: 'Chỉ volatile mới làm đường nhanh (không vào khoá) thấy object đã khởi tạo đủ. Không volatile, JMM cho phép thread thấy reference khác null nhưng các field bên trong chưa được ghi: object nửa vời. Lần kiểm tra thứ hai trong khoá vẫn cần để chỉ một khởi tạo; volatile không thay thế được việc đó. Đọc volatile một lần vào biến local rồi kiểm tra sẽ nhanh hơn và tránh đọc hai lần.'
},
{
  id: 'step-concurrency-002',
  lesson: 'lesson-concurrency-001',
  heading: 'Các quy tắc happens-before cần thuộc',
  type: 'order',
  prompt: 'Sắp xếp lại chuỗi happens-before cho ví dụ piggyback.',
  lines: [
    'Thread A ghi data = 42 (biến thường)',
    'Thread A ghi ready = true (volatile)',
    'Thread B đọc ready và thấy true',
    'Thread B in data ra 42',
    'Kết luận: volatile bắc cầu cho data nhờ tính bắc cầu'
  ],
  explain: 'Chuỗi: program order của A (1) happens-before (2); volatile write/read (2) happens-before (3); bắc cầu (transitivity) cho (1) happens-before (4) nên B thấy 42. Quy tắc monitor lock, start/join, interrupt, final field cũng là các cạnh bắc cầu; không có cạnh nào thì mọi kết quả đều hợp lệ.'
},
{
  id: 'step-concurrency-003',
  lesson: 'lesson-concurrency-001',
  heading: 'Lỗi production hay gặp',
  type: 'tapline',
  prompt: 'Tìm dòng(s) gây lỗi trong đoạn cờ dừng thread.',
  code: 'class Poller {\n    private boolean running = true;\n    void loop() { while (running) { poll(); } }\n    void stop() { running = false; }\n}',
  bad: [2, 3],
  explain: 'running không volatile, nên JIT có thể hoist đọc ra khỏi vòng lặp hoặc CPU ghi nằm trong store buffer: stop() có thể không bao giờ thấy. Line 2 là nguồn gốc (thiếu volatile), line 3 là vòng lặp bị ảnh hưởng. Sửa: volatile boolean running (hoặc AtomicBoolean); nếu cần dừng ngay khi đang chặn thì dùng interrupt. Thread.sleep hay print không tạo happens-before.'
},
{
  id: 'step-concurrency-004',
  lesson: 'lesson-concurrency-002',
  heading: 'synchronized: khoá gắn sẵn trong mọi object',
  type: 'tapline',
  prompt: 'Tìm dòng gây lỗi trong producer-consumer bằng wait/notify.',
  code: 'class BoundedQueue {\n    private final String[] slots = new String[2];\n    private int head, tail, size;\n\n    void put(String s) {\n        synchronized (this) {\n            while (size == slots.length) wait();\n            slots[tail] = s;\n            tail = (tail + 1) % slots.length;\n            size++;\n            notifyAll();\n        }\n    }\n\n    String take() {\n        synchronized (this) {\n            if (size == 0) wait();\n            return slots[head];\n        }\n    }\n}',
  bad: [17],
  explain: 'wait() có thể bị wake-up giả (spurious wakeup) hoặc một thread khác lấy phần tử trước; nếu chỉ dùng if, thread có thể rời khối khi vẫn rỗng và trả slots[head] cũ. Phải lặp trong while: while (size == 0) wait();. Ngoài ra put đã dùng while để chỗ trống và notifyAll để không đánh thức sai; synchronized là reentrant và tự nhả khoá khi ném exception.'
},
{
  id: 'step-concurrency-005',
  lesson: 'lesson-concurrency-002',
  heading: 'Bài toán: chuyển tiền giữa hai tài khoản',
  type: 'order',
  prompt: 'Sắp xếp lại các điều kiện/cách làm để chuyển tiền an toàn.',
  lines: [
    'Điều kiện tiên đề: amount > 0 và đủ số dư tại nguồn, kiểm tra trong cùng khoá',
    'Hai thao tác trừ nguồn và cộng đích phải đi cùng nhau (atomic nhóm)',
    'Bảo toàn tiền: tổng hai tài khoản không đổi giữa các lần chuyển thành công',
    'Không cho số dư âm; nếu thiếu thì trả false và không đổi gì',
    'Khoá theo thứ tự id để tránh deadlock, nhả khoá trong finally',
    'Nếu dùng DB: cùng một transaction và isolation phù hợp, không chia hai lệnh độc lập'
  ],
  explain: 'Bài toán không chỉ là khoá: cần xác định invariant (tổng tiền không đổi, không âm) và atomicity của cặp thao tác. Kiểm tra số dư phải trong cùng khoá với trừ/cộng. Hai AtomicLong riêng không bảo vệ cặp; cần khoá hoặc một ô gộp. Với DB, một transaction + isolation (hoặc SELECT ... FOR UPDATE) tránh đọc/ghi chen nhau; deadlock vẫn có thể xảy ra nếu khoá nhiều bảng theo thứ tự khác nhau.'
},
{
  id: 'step-concurrency-006',
  lesson: 'lesson-concurrency-002',
  heading: 'Atomic và CAS: không khoá, nhưng chỉ cho một biến',
  type: 'predict',
  prompt: 'Đoán output của đoạn CAS.',
  code: 'import java.util.concurrent.atomic.AtomicReference;\n\npublic class Main {\n    public static void main(String[] args) {\n        AtomicReference<String> ref = new AtomicReference<>("a");\n        System.out.println(ref.compareAndSet("a", "b") + " " + ref.get());\n        System.out.println(ref.compareAndSet("a", "c") + " " + ref.get());\n    }\n}',
  options: ['true b rồi false b', 'false b rồi false c', 'true b rồi false c', 'true c rồi false c'],
  answer: 0,
  explain: 'CAS chỉ ghi khi giá trị hiện tại vẫn là "a"; lần 1 thành công, ref = b; lần 2 so với "a" thất bại vì hiện là b, nên không đổi và trả false. Output: true b rồi false b. CAS là primitive nguyên tử cho một ô; không có khoá, nhưng nếu cần nhiều ô cùng đổi thì vẫn cần khoá hoặc thiết kế một ô gộp.'
},
{
  id: 'step-concurrency-007',
  lesson: 'lesson-concurrency-003',
  heading: 'Exception, invokeAll và shutdown',
  type: 'predict',
  prompt: 'Đoán output của đoạn shutdown/awaitTermination.',
  code: 'import java.util.concurrent.*;\n\npublic class Main {\n    public static void main(String[] args) throws Exception {\n        ExecutorService pool = Executors.newSingleThreadExecutor();\n        pool.submit(() -> System.out.print("a"));\n        pool.shutdown();\n        boolean done = pool.awaitTermination(1, TimeUnit.SECONDS);\n        System.out.print(done ? " done" : " timeout");\n    }\n}',
  options: ['a timeout', 'a done', 'done a', 'timeout a'],
  answer: 1,
  explain: 'shutdown() chỉ chặn task mới, task đã submit vẫn chạy; awaitTermination(1s) chờ pool thoát. Task a in xong rồi pool terminated nên in "a done". Nếu quá 1 giây mới in " timeout" (chỗ này rất nhanh nên không xảy ra). shutdownNow() sẽ interrupt và trả task chưa chạy; khác shutdown() ở chỗ không chờ nốt.'
},
{
  id: 'step-concurrency-008',
  lesson: 'lesson-concurrency-003',
  heading: 'Sizing: bao nhiêu thread là đủ',
  type: 'order',
  prompt: 'Sắp xếp lại các bước sizing một thread pool.',
  lines: [
    'Xác định workload: CPU-bound hay IO-bound, và tỉ lệ thời gian chờ/tính',
    'CPU-bound: bắt đầu quanh số core (availableProcessors()), thêm thread không tăng tốc',
    'IO-bound: threads = cores x (1 + thời gian chờ / thời gian tính), ví dụ 8 x (1 + 90/10) = 80',
    'Kiểm tra bằng định luật Little: đồng thời = throughput x latency; 400 req/s x 100 ms ≈ 40',
    'Giới hạn bởi tài nguyên phía sau: pool 80 nhưng connection pool chỉ 10 thì 70 đứng chờ',
    'Bắt đầu nhỏ, đo throughput/p99 và queue depth, tăng dần; tránh tạo pool mỗi request'
  ],
  explain: 'Công thức Goetz là ước lượng đầu, không thần ký: CPU-bound chạy trên ít thread, IO-bound cần nhiều thread hơn để che chờ. Little law kiểm tra chéo. Ràng buộc thật thường là tài nguyên phía sau (DB, connection pool, rate limit) nên pool lớn hơn tài nguyên chỉ tạo hàng đợi. Đo bằng p99/throughput, không tin một phép tính trên giấy.'
},
{
  id: 'step-concurrency-009',
  lesson: 'lesson-concurrency-003',
  heading: 'Sáu tham số của ThreadPoolExecutor',
  type: 'tapline',
  prompt: 'Tìm dòng gây lỗi khi tạo pool.',
  code: 'ThreadPoolExecutor pool = new ThreadPoolExecutor(\n    8,\n    4,\n    60, TimeUnit.SECONDS,\n    new ArrayBlockingQueue<>(100),\n    new ThreadPoolExecutor.CallerRunsPolicy());',
  bad: [3],
  explain: 'corePoolSize 8 nhưng maximumPoolSize 4: ThreadPoolExecutor ném IllegalArgumentException ngay khi tạo vì max phải >= core. Thêm nữa, chỉ nên vượt core khi hàng đợi đầy; với ArrayBlockingQueue có giới hạn, max mới có tác dụng. Thứ tự tham số là core, max, keepAlive, unit, queue, handler (và threadFactory); đừng đổi chỗ. Hàng đợi có giới hạn 100 giúp thấy áp lực thay vì chất task vô hạn.'
},
{
  id: 'step-concurrency-010',
  lesson: 'lesson-concurrency-003',
  heading: 'Rejection policy',
  type: 'blank',
  prompt: 'Điền tên exception mà AbortPolicy ném khi queue đầy.',
  code: 'public class Main {\n    public static void main(String[] args) {\n        ThreadPoolExecutor pool = new ThreadPoolExecutor(\n            1, 1, 0, TimeUnit.MILLISECONDS,\n            new ArrayBlockingQueue<>(1),\n            new ThreadPoolExecutor.AbortPolicy());\n        try {\n            for (int i = 0; i < 10; i++) {\n                pool.execute(() -> { });\n            }\n        } catch (___ e) {\n            System.out.println("da tu choi");\n        }\n    }\n}',
  blanks: [['RejectedExecutionException', 'RejectedExecutionException']],
  explain: 'AbortPolicy (mặc định) ném RejectedExecutionException khi queue đầy và đã đạt max. Các policy khác: CallerRunsPolicy (thread gọi tự chạy, tạo backpressure), DiscardPolicy (bỏ im lặng), DiscardOldestPolicy (bỏ task cũ nhất). Chọn theo nghiệp vụ; với web request nên fail-fast nhanh và trả 429/503 thay vì treo. Nếu dùng CallerRunsPolicy trên thread HTTP thì thread đó bị chiếm, chậm cả nhận request.'
},
{
  id: 'step-concurrency-011',
  lesson: 'lesson-concurrency-004',
  heading: 'Từ Future sang CompletableFuture',
  type: 'predict',
  prompt: 'Đoán output của hộp CompletableFuture.',
  code: 'import java.util.concurrent.CompletableFuture;\n\npublic class Main {\n    public static void main(String[] args) {\n        CompletableFuture<Integer> box = new CompletableFuture<>();\n        System.out.print(box.isDone() + " ");\n        box.complete(95);\n        System.out.print(box.isDone() + " " + box.join());\n        box.complete(99);\n    }\n}',
  options: ['true false 99', 'false false 99', 'false true 95', 'false true 99'],
  answer: 2,
  explain: 'Hộp mới chưa done. complete(95) điền giá trị và kích hoạt stage; isDone thành true, join trả 95. complete(99) sau đó bị bỏ qua vì hộp chỉ điền một lần, không lỗi. Nếu dùng completeExceptionally thì isDone cũng true nhưng join ném CompletionException; cancel(true) cũng làm done và join ném CancellationException.'
},
{
  id: 'step-concurrency-012',
  lesson: 'lesson-concurrency-004',
  heading: 'Xử lý lỗi: exception đi theo chuỗi',
  type: 'order',
  prompt: 'Sắp xếp lại luồng xử lý lỗi trong chuỗi CompletableFuture.',
  lines: [
    'Một stage ném exception: CompletableFuture hoàn thành bằng lỗi',
    'Mọi stage phụ thuộc bỏ qua hàm của chúng và kế thừa lỗi đó',
    'Lỗi được bọc trong CompletionException (cause là exception gốc)',
    'exceptionally chỉ chạy khi có lỗi và trả giá trị thay thế',
    'handle luôn chạy, nhận cả giá trị và lỗi, trả kết quả mới',
    'whenComplete luôn chạy để log/metric nhưng không đổi kết quả'
  ],
  explain: 'Điểm quan trọng: handler ở stage trước không chữa cho stage sau nếu lỗi lan; lỗi đi theo chuỗi đến terminal. join ném CompletionException, get ném ExecutionException, cả hai có getCause. Nếu muốn fail-fast toàn request, đừng gắn fallback từng nhánh; nếu muốn một phần lỗi thì chuẩn hoá từng nguồn thành null trước khi gộp.'
},
{
  id: 'step-concurrency-013',
  lesson: 'lesson-concurrency-004',
  heading: 'Lỗi production hay gặp',
  type: 'tapline',
  prompt: 'Tìm dòng gây lỗi trong đoạn nối bước.',
  code: 'CompletableFuture<String> f = CompletableFuture.supplyAsync(() -> callApi());\nf.thenApply(s -> s.toUpperCase());\nSystem.out.println("xong");',
  bad: [2],
  explain: 'thenApply trả về một CompletableFuture mới nhưng đoạn code bỏ nó đi; exception trong callApi hoặc toUpperCase không ai join/handle nên biến mất. Cần gắn một terminal (join/thenAccept) hoặc exceptionally/handle, và giữ reference để debug. Ngoài ra gọi join trong callback của cùng pool có thể gây starvation deadlock; timeout của future cũng không dừng công việc bên dưới.'
},
{
  id: 'step-concurrency-014',
  lesson: 'lesson-concurrency-004',
  heading: 'Ba cách nối: map, flatMap, zip',
  type: 'blank',
  prompt: 'Điền method dùng để gộp hai future độc lập.',
  code: 'CompletableFuture<Integer> a = CompletableFuture.completedFuture(2);\nCompletableFuture<Integer> b = CompletableFuture.completedFuture(3);\nCompletableFuture<Integer> sum = a.___(b, (x, y) -> x + y);\nSystem.out.println(sum.join());',
  blanks: [['thenCombine', 'thenCombine']],
  explain: 'thenCombine gộp hai future độc lập bằng hàm (x, y) -> ... và trả CompletableFuture<Integer>. thenApply chỉ nhận một giá trị và không có b; thenCompose nhận hàm trả về future, không phù hợp khi đã có sẵn b. allOf thì chờ nhiều future nhưng trả Void, không cho gộp giá trị.'
},
{
  id: 'step-concurrency-015',
  lesson: 'lesson-concurrency-005',
  heading: 'Mount và unmount',
  type: 'order',
  prompt: 'Sắp xếp lại vòng đời mount/unmount của virtual thread.',
  lines: [
    'Tạo virtual thread: object trên heap, chưa chạy',
    'Scheduler (ForkJoinPool FIFO) đưa virtual thread vào hàng đợi và chọn một carrier',
    'Mount: virtual thread chạy trên stack của carrier, các frame Java của nó',
    'Gặp thao tác chặn đã JDK viết lại (socket, sleep, BlockingQueue.take, ReentrantLock)',
    'Unmount: copy frame cần thiết sang heap, trả carrier cho virtual thread khác',
    'Khi dữ liệu sẵn sàng, virtual thread quay lại hàng đợi và mount carrier khác'
  ],
  explain: 'Mount/unmount là cơ chế cho nhiều virtual thread chạy trên ít carrier (mặc định số core). Stack cấp phát trên heap, co giãn, nên chờ tốn vài trăm byte tới vài KB. Pinning là ngoại lệ: khi giữ monitor synchronized hoặc native frame, JDK 21-23 không unmount; JDK 24 (JEP 491) sửa synchronized. Không pool virtual thread; giới hạn đồng thời bằng Semaphore/connection pool.'
},
{
  id: 'step-concurrency-016',
  lesson: 'lesson-concurrency-005',
  heading: 'Vấn đề mà virtual thread giải quyết',
  type: 'tapline',
  prompt: 'Tìm dòng gây vấn đề khi tải tăng.',
  code: 'for (Request r : requests) {\n    new Thread(() -> handle(r)).start();\n}',
  bad: [2],
  explain: 'Tạo một platform thread cho mỗi request: mỗi thread tốn stack (khoảng 1 MB ảo) và tạo/huỷ tốn system call, số thread tăng không giới hạn tới hết bộ nhớ hay quá tải context switch. Pool giới hạn số việc đồng thời và tái sử dụng thread; virtual thread cho mô hình code chặn mà không cần pool khi phần lớn thời gian là chờ IO. CPU-bound vẫn nên giới hạn theo số core.'
},
{
  id: 'step-concurrency-017',
  lesson: 'lesson-concurrency-005',
  heading: 'Lỗi production hay gặp',
  type: 'tapline',
  prompt: 'Tìm dòng gây lỗi khi dùng virtual thread.',
  code: 'ExecutorService ex = Executors.newVirtualThreadPerTaskExecutor();\nfor (int i = 0; i < 100_000; i++) {\n    ex.submit(() -> partnerApi.call());\n}',
  bad: [2],
  explain: 'Virtual thread rẻ nhưng không giới hạn tài nguyên phía sau: 100k request đồng thời tới API/DB mà không có Semaphore/connection pool/rate limit, nên phía sau đứt hay connection pool đầy. Cách đúng: giới hạn đồng thời bằng Semaphore (hoặc bulkhead), đặt timeout, và dùng try-with-resources (ExecutorService là AutoCloseable từ Java 19) để close chờ task xong. Với CPU-bound, virtual thread không nhanh hơn vì số carrier vẫn bằng số core.'
},
{
  id: 'step-concurrency-018',
  lesson: 'lesson-concurrency-006',
  heading: 'CompletableFuture là một cái hộp',
  type: 'predict',
  prompt: 'Đoán output của hộp chưa hoàn thành.',
  code: 'import java.util.concurrent.CompletableFuture;\n\npublic class Main {\n    public static void main(String[] args) {\n        CompletableFuture<Integer> box = new CompletableFuture<>();\n        System.out.print(box.isDone() + " ");\n        box.complete(42);\n        System.out.print(box.isDone() + " " + box.join());\n        System.out.print(" " + box.isCompletedExceptionally());\n    }\n}',
  options: ['true false 42 true', 'false false 42 false', 'false true 42 true', 'false true 42 false'],
  answer: 3,
  explain: 'Hộp rỗng: isDone false. complete(42) điền và kích hoạt stage; isDone true, join 42. isCompletedExceptionally false vì thành công. completeExceptionally hoặc cancel sẽ làm isCompletedExceptionally true (cancel ném CancellationException khi join). Hộp chỉ nhận một lần hoàn thành; lần sau bị bỏ qua.'
},
{
  id: 'step-concurrency-019',
  lesson: 'lesson-concurrency-006',
  heading: 'thenCompose: khi bước tiếp theo cũng phải chờ (flatMap)',
  type: 'order',
  prompt: 'Sắp xếp lại luồng dùng thenCompose.',
  lines: [
    'Bước trước trả CompletableFuture<User>',
    'Bước sau cũng là việc bất đồng bộ và trả CompletableFuture<List<Order>>',
    'Dùng thenCompose với hàm nhận User và trả CompletableFuture<List<Order>>',
    'thenCompose làm phẳng: không tạo CompletableFuture<CompletableFuture<...>>',
    'Chuỗi hoàn toàn khi bước cuối xong; lỗi của bước nào lan tới cuối',
    'Dùng join/get ở terminal, hoặc nối thêm stage nếu cần biến đổi tiếp'
  ],
  explain: 'Quy tắc chọn: hàm trả giá trị thường -> thenApply; hàm trả CompletableFuture -> thenCompose. thenApply khi đó lồng hộp, phải join thêm lần nữa và khó đọc. thenCompose cũng tự lan lỗi và giữ kiểu phẳng. Dùng thenCombine để gộp hai việc độc lập, không thay thế thenCompose khi phụ thuộc dữ liệu bước trước.'
},
{
  id: 'step-concurrency-020',
  lesson: 'lesson-concurrency-006',
  heading: 'Timeout: tương lai xong không có nghĩa là việc đã dừng',
  type: 'tapline',
  prompt: 'Tìm dòng cho rằng timeout đã dừng công việc.',
  code: 'CompletableFuture<String> f = CompletableFuture.supplyAsync(() -> http.get(url));\nf.orTimeout(1, TimeUnit.SECONDS);\nf.join();   // nghĩ là sau 1 giây HTTP đã dừng',
  bad: [3],
  explain: 'orTimeout chỉ hoàn thành future bằng TimeoutException, không dừng HTTP; join ném TimeoutException nhưng lời gọi vẫn chạy và chiếm thread. Phải đặt connect/read timeout ở client (và query timeout của JDBC) và đóng connection/pool khi xong. cancel(true) trên CompletableFuture cũng không interrupt việc đang chạy, vì tham số mayInterruptIfRunning không có tác dụng.'
},
{
  id: 'step-concurrency-021',
  lesson: 'lesson-concurrency-006',
  heading: 'Executor: đừng dùng cái mặc định',
  type: 'blank',
  prompt: 'Điền executor phải truyền vào supplyAsync.',
  code: 'import java.util.concurrent.CompletableFuture;\nimport java.util.concurrent.ExecutorService;\nimport java.util.concurrent.Executors;\n\npublic class Main {\n    static ExecutorService pool = Executors.newFixedThreadPool(4);\n\n    static int heavy(int x) { return x * 2; }\n\n    public static void main(String[] args) {\n        CompletableFuture<Integer> f = CompletableFuture.supplyAsync(() -> heavy(21), ___);\n        System.out.println(f.join());\n    }\n}',
  blanks: [['pool', 'pool']],
  explain: 'Không truyền executor thì supplyAsync chạy trên ForkJoinPool.commonPool(), pool dùng chung cho JVM (parallel stream và thư viện khác cũng dùng). Đưa IO hoặc việc nặng vào commonPool có thể nghẽn mọi việc khác trong cùng JVM. Truyền pool riêng (hoặc virtual thread executor) để cô lập; với việc chặn IO nên dùng pool cỡ theo tài nguyên phía sau, không dùng commonPool.'
},
{
  id: 'step-concurrency-022',
  lesson: 'lesson-concurrency-007',
  heading: 'Hai thứ hay bị gọi chung là "giới hạn tải"',
  type: 'predict',
  prompt: 'Đoán output của đoạn tính tốc độ.',
  code: 'public class Main {\n    public static void main(String[] args) {\n        int concurrency = 3;\n        int latencyMs = 2000;\n        double throughput = 1000.0 / latencyMs * concurrency;\n        System.out.println(throughput);\n    }\n}',
  options: ['1.5', '3', '600', '2000'],
  answer: 0,
  explain: '3 việc đồng thời, mỗi cái chờ 2 giây: trong 1 giây mỗi luồng hoàn thành 0.5 công, 3 luồng cho 1.5 request/giây. Đó là tốc độ, không phải độ đồng thời. Nếu latency 10 ms thì cùng 3 luồng cho khoảng 300 req/s. Định luật Little: đồng thời = throughput x latency. Semaphore giới hạn đồng thời, rate limiter giới hạn tốc độ; hai cái bổ sung, không thay thế.'
},
{
  id: 'step-concurrency-023',
  lesson: 'lesson-concurrency-007',
  heading: 'Sliding window: đếm đúng trong "1 giây gần nhất"',
  type: 'order',
  prompt: 'Sắp xếp lại các bước của sliding window.',
  lines: [
    'Ghi nhận thời điểm mỗi request được chấp nhận (khi đó đồng hồ là now)',
    'Bỏ các timestamp cũ: now - ts >= window so chúng không còn trong cửa sổ',
    'Kiểm tra số request còn lại trong cửa sổ so với max',
    'Vẫn dưới max thì chấp nhận và thêm timestamp cuối danh sách',
    'Đủ hoặc vượt max thì từ chối, không thêm timestamp',
    'Dùng Deque có đồng bộ (hoặc khoá) để nhiều thread không mất cập nhật'
  ],
  explain: 'Sliding window đếm đúng trong "window vừa rồi", tránh cú sốc biên của fixed window (6 request trong 150 ms ở ví dụ bài). Nhược điểm bộ nhớ tỉ lệ với số request trong cửa sổ; với tải cao dùng sliding window counter (nhiều ô nhỏ) hoặc token bucket khi chấp nhận xấp xỉ. Test nên tiêm đồng hồ và dùng latch để nhiều thread cùng lao vào, không dùng Thread.sleep.'
},
{
  id: 'step-concurrency-024',
  lesson: 'lesson-concurrency-007',
  heading: 'Test sao cho không flaky',
  type: 'tapline',
  prompt: 'Tìm dòng làm test flaky.',
  code: 'CompletableFuture<Integer> f = CompletableFuture.supplyAsync(() -> 42);\nThread.sleep(100);\nSystem.out.println(f.join());',
  bad: [2],
  explain: 'Thread.sleep(100) là chờ mù: máy chậm có thể chưa xong, máy nhanh thì test chậm vô ích; kết quả flaky. Dùng f.join() (hoặc get với timeout) hoặc latch/CountDownLatch để chờ đúng sự kiện; với async test có framework assert tiềm ẩn. Nếu cần đồng hồ thì tiêm LongSupplier clock. Đừng dùng sleep để "đủ thời gian" cho race: test đa luồng nên dùng latch/barrier và lặp nhiều lần, không ngủ.'
},
{
  id: 'step-concurrency-025',
  lesson: 'lesson-concurrency-008',
  heading: 'Ý tưởng: đặt một cái thùng giữa người làm và người ăn',
  type: 'predict',
  prompt: 'Đoán output của queue bounded.',
  code: 'import java.util.concurrent.BlockingQueue;\nimport java.util.concurrent.ArrayBlockingQueue;\n\npublic class Main {\n    public static void main(String[] args) throws Exception {\n        BlockingQueue<Integer> q = new ArrayBlockingQueue<>(2);\n        q.put(1);\n        q.put(2);\n        System.out.println(q.size() + " " + q.peek());\n    }\n}',
  options: ['2 1', '1 2', '2 2', '3 1'],
  answer: 1,
  explain: 'Queue bounded 2, put 1 và put 2 thành công; size 2, peek lấy phần tử đầu (1) mà không loại. Nếu thêm put thứ ba sẽ block vì đầy (hoặc offer trả false). Đây là ý tưởng khay bounded: producer chậm lại khi consumer không lấy, tạo backpressure.'
},
{
  id: 'step-concurrency-026',
  lesson: 'lesson-concurrency-008',
  heading: 'Vì sao bounded (có giới hạn) mới an toàn',
  type: 'tapline',
  prompt: 'Tìm dòng gây nguy hiểm khi producer chạy mãi.',
  code: 'BlockingQueue<Integer> q = new LinkedBlockingQueue<>();\nnew Thread(() -> {\n    while (true) {\n        q.put(generate());\n    }\n}).start();',
  bad: [1],
  explain: 'LinkedBlockingQueue không truyền sức chứa có capacity Integer.MAX_VALUE, gần như vô hạn; producer chạy while(true) nên queue phình theo tốc độ producer, heap tăng tới OOM. Bounded queue (ArrayBlockingQueue(n), LinkedBlockingQueue(n)) khiến put block khi đầy, producer chạy đúng tốc độ consumer và áp lực hiện ngay. Capacity là số việc bạn chấp nhận để treo trong RAM; quá nhỏ làm tụt throughput, quá lớn mất tác dụng backpressure.'
},
{
  id: 'step-concurrency-027',
  lesson: 'lesson-concurrency-008',
  heading: 'Dừng pipeline một cách sạch: poison pill',
  type: 'blank',
  prompt: 'Điền giá trị mà poll(timeout) trả khi hết hạn.',
  code: 'String item = queue.poll(1, TimeUnit.SECONDS);\nif (item == ___) {\n    break;\n}',
  blanks: [['null', 'null']],
  explain: 'poll(timeout, unit) trả null khi hết hạn mà không có hàng, nên dùng null làm tín hiệu hết vòng lặp; put/take chặn vô hạn thì không có null an toàn. Poison pill là cách khác: một phần tử sentinel riêng (ArrayBlockingQueue không cho null) mỗi consumer lấy một viên rồi break; interrupt cũng dừng take/put bằng InterruptedException. Đừng dùng poll() không timeout trong vòng lặp dừng vì nó block vô hạn và không phản ứng cờ.'
},
{
  id: 'step-concurrency-028',
  lesson: 'lesson-concurrency-009',
  heading: 'ConcurrentHashMap: chặn theo bucket, không chặn cả bảng',
  type: 'order',
  prompt: 'Sắp xếp lại đúng thứ tự của một computeIfAbsent miss để thấy vì sao single-flight hoạt động.',
  lines: ['Thread 1 và Thread 2 cùng gọi computeIfAbsent(key, loader) với key chưa có trong map', 'Thread thắng CAS giữ khoá bucket và chạy loader(loadFromDb(key))', 'Thread kia bị chặn ở cùng bucket cho đến khi loader xong', 'Loader xong, key được ghi vào map, khoá bucket nhả', 'Thread kia chạy lại, thấy key đã có nên trả kết quả mà không nạp', 'Kết luận: mỗi key đúng một lần nạp bất kể lịch đan xen'],
  explain: 'computeIfAbsent không phải get rồi put: nó khoá bucket (không khoá cả bảng) và chỉ thread thắng CAS chạy loader; các thread cùng key chờ ở bucket, sau đó thấy key đã có. Đây là lý do test thundering herd xác định: 16 thread cùng key vẫn chỉ 1 lần nạp. Muốn loader chạy nhiều key song song thì dùng key khác; nếu loader chậm thì mọi key cùng bucket cũng chờ, nên với loader đắt phải tách single-flight bằng CompletableFuture thay vì giữ khoá bucket suốt lúc gọi DB.'
},
{
  id: 'step-concurrency-029',
  lesson: 'lesson-concurrency-009',
  heading: 'Lỗi production hay gặp',
  type: 'tapline',
  prompt: 'Tìm cặp dòng làm mất tính single-flight trong lớp cache.',
  code: 'class SlowCache {\n    private final ConcurrentHashMap<String, String> map = new ConcurrentHashMap<>();\n\n    String get(String key) {\n        String v = map.get(key);\n        if (v == null) {\n            v = load(key);\n            map.put(key, v);\n        }\n        return v;\n    }\n\n    String load(String key) { return "v-" + key; }\n}',
  bad: [7, 8],
  explain: 'Đã dùng ConcurrentHashMap nhưng vẫn viết get rồi put: hai thread cùng thấy v == null, cùng load và cùng put. CHM bảo vệ từng put/get nhưng không gộp cả ba bước; nên dùng computeIfAbsent(key, k -> load(k)) để gộp thành một phép nguyên tử theo key. Đây là lỗi rất hay gặp khi người mới thấy CHM là thread-safe nên nghĩ mọi thao tác đều an toàn.'
},
{
  id: 'step-concurrency-030',
  lesson: 'lesson-concurrency-009',
  heading: 'Liên hệ phỏng vấn',
  type: 'blank',
  prompt: 'Điền method của ConcurrentHashMap để chỉ một thread lưu hộp mới, các thread khác lấy hộp đã có.',
  code: 'import java.util.concurrent.CompletableFuture;\nimport java.util.concurrent.ConcurrentHashMap;\n\npublic class Main {\n    static ConcurrentHashMap<String, CompletableFuture<String>> flights = new ConcurrentHashMap<>();\n\n    static CompletableFuture<String> start(String key) {\n        CompletableFuture<String> nf = new CompletableFuture<>();\n        CompletableFuture<String> prev = flights.___(key, nf);\n        if (prev != null) return prev;\n        return nf;\n    }\n}',
  blanks: [['putIfAbsent', 'putIfAbsent']],
  explain: 'putIfAbsent trả null nếu thread này đã lưu (mình là người thắng), ngược lại trả giá trị đang có. Người thắng điền hộp sau khi nạp (nf.complete(...)); các thread khác nhận hộp của người thắng và join. Cách này là single-flight bằng future: khoá bucket chỉ giữ trong khoảng thời gian putIfAbsent, không giữ suốt lúc loader chạy (khác computeIfAbsent). Nếu prev == null mà nf không bao giờ được complete thì các thread khác sẽ treo ở join, nên người thắng phải có nhánh nạp/điền hoặc completeExceptionally.'
},
{
  id: 'step-concurrency-031',
  lesson: 'lesson-concurrency-010',
  heading: 'Cái gì: Lock là gì và vì sao cần tự hiểu cơ chế bên trong?',
  type: 'predict',
  prompt: 'Hai thread cùng gọi increment() trên một object không có khoá, mỗi thread 1.000.000 lần. Chạy 1.000 lần thử, đâu là kết quả đúng nhất?',
  options: ['Luôn đúng 2.000.000 vì ++ là một phép toán', 'Luôn thấp hơn 2.000.000 vì luôn mất một cập nhật', 'Có thể thấp hơn 2.000.000 (cập nhật mất) và có thể đúng trong một số lần chạy, tuỳ lịch', 'Luôn cao hơn 2.000.000 vì hai thread cộng dồn'],
  answer: 2,
  explain: 'count++ là đọc, tăng, ghi ba bước; hai thread có thể đọc cùng giá trị 41 rồi cùng ghi 42, mất một lần tăng. Kết quả là không xác định: có lần đúng, có lần thấp. Vì vậy không thể chạy thử thấy đúng để kết luận an toàn; cần AtomicInteger (CAS/loop), synchronized hoặc khoá. Lock không làm ++ nhanh hơn cho một biến; nó làm đúng.'
},
{
  id: 'step-concurrency-032',
  lesson: 'lesson-concurrency-010',
  heading: 'Bản mô phỏng MiniLock: đơn giản hoá ở đâu?',
  type: 'tapline',
  prompt: 'Tìm dòng làm mất khả năng loại trừ tương hỗ trong MiniLock.',
  code: 'import java.util.concurrent.atomic.AtomicInteger;\nimport java.util.concurrent.atomic.AtomicReference;\n\nclass MiniLock {\n    private final AtomicInteger state = new AtomicInteger(0);\n    private final AtomicReference<Thread> owner = new AtomicReference<>(null);\n\n    void lock() {\n        Thread me = Thread.currentThread();\n        while (true) {\n            if (owner.get() == me) { state.incrementAndGet(); return; }\n            if (state.compareAndSet(0, 1)) { owner.set(me); return; }\n            Thread.onSpinWait();\n        }\n    }\n\n    void unlock() {\n        state.decrementAndGet();\n        if (state.get() == 0) owner.set(null);\n    }\n}',
  bad: [18],
  explain: 'unlock() không kiểm tra caller có phải owner nên thread khác có thể decrement và xoá owner khi thread thật vẫn giữ lock; state về 0 sớm, thread thứ ba giành được và hai thread cùng vào critical section. Sửa: kiểm tra owner.get() == Thread.currentThread(), nếu không thì ném IllegalMonitorStateException; chỉ owner mới decrement và chỉ xoá owner khi state về 0. Đây là lý do API JDK kiểm tra chủ thể; tự viết lock phải mô phỏng đúng cả ba: owner, đếm reentrant, nhả chỉ bởi owner.'
},
{
  id: 'step-concurrency-033',
  lesson: 'lesson-concurrency-010',
  heading: 'Pitfall thực tế trên production',
  type: 'order',
  prompt: 'Sắp xếp lại quy trình dùng ReentrantLock an toàn trong production.',
  lines: ['Tạo ReentrantLock một lần ở cấp field, không tạo trong mỗi lệnh gọi', 'Gọi lock() ở đầu critical section', 'Thực hiện thao tác chia sẻ dữ liệu bên trong', 'Gọi unlock() trong finally, kể cả khi có lỗi', 'Chờ có timeout hoặc tryLock() khi không được chờ lâu', 'Giải thích nhanh: lock là chỉ thị một thread tại một thời điểm, không phải khóa file hay khóa dòng DB'],
  explain: 'Thứ tự này tránh hai lỗi lớn: tạo lock mỗi lần gọi (mất tính chung) và quên unlock (treo toàn bộ). finally đảm bảo nhả dù return/ném. tryLock(timeout) phù hợp khi chờ lâu có thể gây deadlock/phễu; lock() vô hạn chỉ dùng khi chờ là chấp nhận được. Fair lock là tuỳ chọn, mặc định unfair. Luôn dùng API JDK thay vì tự viết spin lock cho production.'
},
{
  id: 'step-concurrency-034',
  lesson: 'lesson-concurrency-010',
  heading: 'Liên hệ phỏng vấn',
  type: 'blank',
  prompt: 'Điền hai method khoá vào đúng chỗ để critical section luôn được nhả.',
  code: 'class Account {\n    private final Lock lock = new ReentrantLock();\n    private long balance = 100;\n\n    boolean withdraw(long amount) {\n        lock.___();\n        try {\n            if (balance < amount) return false;\n            balance -= amount;\n            return true;\n        } finally {\n            lock.___();\n        }\n    }\n}',
  blanks: [['lock', 'lock'], ['unlock', 'unlock']],
  explain: 'lock() trước khi đọc/ghi balance và unlock() trong finally: nếu không nhả khi có lỗi, thread khác treo vĩnh viễn. synchronized cũng tự nhả khi ra khối, nhưng ReentrantLock cần gọi tay; vì vậy finally là bắt buộc. tryLock(timeout) là lựa chọn khác khi cần từ chối thay vì chờ; không gọi unlock nếu chưa lock thành công (dùng tryLock trả boolean).'
},
{
  id: 'step-concurrency-035',
  lesson: 'lesson-concurrency-011',
  heading: 'Cái gì: Lock-free và Treiber stack',
  type: 'predict',
  prompt: 'Ba thread cùng push lên một Treiber stack. Mỗi thread CAS thất bại hai lần trước khi thành công. Điều gì đúng?',
  options: ['Hệ thống vẫn tiến: ít nhất một thread CAS thành công và hoàn tất push; không có lock để giữ ai lại', 'Tất cả thread chờ nhau cho đến khi một thread chặn, rồi mới đẩy', 'Stack luôn rỗng vì CAS thất bại không ghi gì', 'Không thể push khi có ba thread cùng lúc'],
  answer: 3,
  explain: 'Lock-free nghĩa là hệ thống luôn có ít nhất một thread tiến, không phải không ai chặn. CAS thất bại chỉ làm thread đó thử lại; khi một thread CAS thành công, head mới và push xong. Nếu tất cả thử lại vô hạn và không ai tiến thì là livelock, không phải lock-free an toàn; do đó cần backoff hoặc cấu trúc tốt. Điều này khác mutex: mutex có thể khiến thread chờ, lock-free đảm bảo tiến nhưng khó đúng hơn.'
},
{
  id: 'step-concurrency-036',
  lesson: 'lesson-concurrency-011',
  heading: 'Hoạt động thế nào: push/pop bằng CAS',
  type: 'order',
  prompt: 'Sắp xếp lại các bước của push bằng CAS trên Treiber stack.',
  lines: ['Đọc head hiện tại vào old', 'Tạo node mới với next trỏ old', 'CAS head: old -> node; nếu thành công là xong', 'Nếu thất bại: head đã đổi, quay lại đọc head mới', 'Lặp đến khi CAS thành công'],
  explain: 'Push là vòng lặp lạc quan: đọc trạng thái, chuẩn bị thay đổi, CAS; thất bại nghĩa là trạng thái đã thay đổi vì thread khác, nên đọc lại và thử lại. Không có khoá, nhưng nếu CAS thành công thì head đúng và mọi thread thấy node mới. Pop tương tự với next; cả hai đều phụ thuộc việc node không bị tái sử dụng trong lúc chờ — đó là lý do ABA nguy hiểm (bài sau).'
},
{
  id: 'step-concurrency-037',
  lesson: 'lesson-concurrency-011',
  heading: 'Bản mô phỏng trong bài tập: đơn giản hoá ở đâu?',
  type: 'blank',
  prompt: 'Điền method 4 tham số của AtomicStampedReference để CAS cả reference và stamp.',
  code: 'import java.util.concurrent.atomic.AtomicStampedReference;\n\npublic class Main {\n    public static void main(String[] args) {\n        AtomicStampedReference<String> head = new AtomicStampedReference<>("A", 0);\n        int[] stamp = new int[1];\n        head.get(stamp);\n        boolean old = head.___("A", "B", stamp[0], stamp[0] + 1);\n        stamp[0] = head.getStamp();\n        boolean again = head.compareAndSet("A", "A2", stamp[0], stamp[0] + 1);\n        System.out.println(old + " " + again + " " + head.getReference() + " " + stamp[0]);\n    }\n}',
  blanks: [['compareAndSet', 'compareAndSet']],
  explain: 'compareAndSet(expectedReference, newReference, expectedStamp, newStamp) chỉ ghi khi cả hai khớp. Nếu chỉ so reference (AtomicReference), A->B->A sẽ lọt; stamp là phiên bản phát hiện chuỗi thay đổi rồi quay về. Sau CAS thành công, stamp tăng; nên luôn đọc lại stamp sau khi ghi nếu cần dùng cho lần CAS sau. Trong bài tập, kịch bản A->B->A được ép tuần tự để chứng minh CAS theo stamp cũ thất bại, không cần phụ thuộc scheduler.'
},
{
  id: 'step-concurrency-038',
  lesson: 'lesson-concurrency-011',
  heading: 'Pitfall thực tế',
  type: 'tapline',
  prompt: 'Tìm dòng làm mất khả năng phát hiện ABA trong pop.',
  code: 'import java.util.concurrent.atomic.AtomicStampedReference;\n\nclass Node {\n    Node next;\n}\n\nclass Stack {\n    AtomicStampedReference<Node> head = new AtomicStampedReference<>(null, 0);\n\n    Node pop() {\n        while (true) {\n            Node old = head.getReference();\n            if (old == null) return null;\n            int stamp = head.getStamp();\n            Node next = old.next;\n            if (head.compareAndSet(old, next, stamp, 0)) return old;\n        }\n    }\n}',
  bad: [16],
  explain: 'Tham số thứ tư là stamp mới; nếu đặt 0 thay vì stamp + 1 thì stamp có thể lặp lại, và một CAS cũ có thể khớp lại khi reference quay về A. Sửa: compareAndSet(old, next, stamp, stamp + 1). Đây là chỗ nhiều bản sót: quên tăng stamp là vô hiệu hóa toàn bộ cơ chế chống ABA. Lưu ý ngay cả có stamp, lock-free vẫn khó đúng; production ưu tiên cấu trúc của JDK (ConcurrentLinkedDeque, ConcurrentLinkedQueue) và chỉ tự viết khi có lý do rõ.'
},
{
  id: 'step-concurrency-039',
  lesson: 'lesson-concurrency-012',
  heading: 'Tóm tắt',
  type: 'predict',
  prompt: 'Trong constructor, một class gán this vào một static field và start một thread dùng this ngay. Thread đó đọc field final trong object. Điều gì có thể xảy ra?',
  options: ['Luôn thấy đúng giá trị field final vì constructor đã chạy', 'Có thể thấy field final còn giá trị mặc định (0/null) vì không có happens-before khi this bị lộ', 'Luôn deadlock vì constructor chưa xong', 'Luôn NullPointerException vì object chưa khởi tạo xong'],
  answer: 2,
  explain: 'final field chỉ bảo đảm sau constructor kết thúc và reference được publish an toàn. Nếu this escape trong constructor, thread khác có thể lấy object khi field final chưa được ghi theo JMM; kết quả hợp lệ là thấy default. Sửa: không start thread/đăng ký trong constructor, dùng factory method hoặc publish sau khi khởi tạo (volatile/AtomicReference), và nhớ final không bảo vệ nội dung mutable.'
},
{
  id: 'step-concurrency-040',
  lesson: 'lesson-concurrency-012',
  heading: 'Vấn đề: object "nửa vời" bị thread khác nhìn thấy',
  type: 'order',
  prompt: 'Sắp xếp lại các mắt xích khiến thread B nhìn thấy object nửa vời.',
  lines: ['Thread A tạo object và ghi các field bên trong', 'Thread A gán reference cho biến public hoặc static', 'Thread B đọc reference và thấy không null', 'JIT/CPU có thể đã ghi reference trước khi ghi field bên trong', 'Thread B đọc field và thấy giá trị cũ, 0 hoặc null', 'Kết luận: cần cạnh happens-before (volatile, final, synchronized, queue/AtomicReference) trước khi publish'],
  explain: 'Ba vấn đề riêng: reordering (reference trước field), visibility (cache/store buffer) và this escape. Chỉ gán reference không tạo edge hb từ các ghi trong constructor tới đọc của B. Final field có ngoại lệ khi không escape this và constructor xong; với field non-final hoặc this escape, cần publish an toàn. Hiểu ba mắt xích này giúp không sửa bằng một volatile ở chỗ sai.'
},
{
  id: 'step-concurrency-041',
  lesson: 'lesson-concurrency-012',
  heading: 'Lỗi production hay gặp',
  type: 'tapline',
  prompt: 'Tìm dòng làm publish không an toàn trong Registry.',
  code: 'class Holder {\n    int value;\n}\n\nclass Registry {\n    static Holder holder;\n\n    static void publish(Holder h) {\n        holder = h;\n    }\n\n    static Holder get() {\n        return holder;\n    }\n}',
  bad: [6],
  explain: 'holder là field thường: thread B có thể thấy null hoặc thấy reference nhưng chưa thấy value bên trong, và reordering có thể làm ghi reference trước ghi value. Sửa: volatile Holder holder (publish/read cùng field) hoặc AtomicReference, hoặc khoá; với nhiều field phải cùng một cơ chế bảo toàn toàn bộ object, không chỉ một. Đây là lỗi production hay gặp khi cache/registry dùng static field và đọc từ nhiều thread.'
},
{
  id: 'step-concurrency-042',
  lesson: 'lesson-concurrency-013',
  heading: 'Lỗi production hay gặp',
  type: 'tapline',
  prompt: 'Tìm dòng khiến lịch chạy định kỳ dừng im lặng sau lỗi đầu tiên.',
  code: 'import java.util.concurrent.Executors;\nimport java.util.concurrent.ScheduledExecutorService;\nimport java.util.concurrent.TimeUnit;\n\npublic class Main {\n    public static void main(String[] args) {\n        ScheduledExecutorService ses = Executors.newSingleThreadScheduledExecutor();\n        ses.scheduleAtFixedRate(() -> {\n            collectMetrics();\n        }, 0, 100, TimeUnit.MILLISECONDS);\n    }\n    static void collectMetrics() { throw new RuntimeException("db down"); }\n}',
  bad: [9],
  explain: 'Task không bọc try-catch: một RuntimeException từ collectMetrics làm lịch bị huỷ, không retry tự động; không có log nào nếu không ai lắng nghe. Sửa: bọc toàn bộ thân task trong try-catch (log và tiếp tục), hoặc dùng scheduleWithFixedDelay cho downstream chậm; luôn kiểm tra scheduled task còn sống bằng metric/health. Lỗi này chết im lặng nên khó thấy mà SLA vẫn ghi.'
},
{
  id: 'step-concurrency-043',
  lesson: 'lesson-concurrency-013',
  heading: 'Liên hệ phỏng vấn',
  type: 'order',
  prompt: 'Sắp xếp lại trình tự graceful shutdown của một ExecutorService.',
  lines: ['Gọi shutdown() để không nhận task mới, task đã submit vẫn chạy', 'Gọi awaitTermination(timeout) và chờ pool rỗng', 'Nếu false: gọi shutdownNow() để interrupt task còn lại và nhận task chưa chạy', 'Nếu awaitTermination bị InterruptedException: gọi shutdownNow() rồi khôi phục cờ interrupt', 'Đóng connection pool/resources sau executor đã dừng', 'Log số task chưa chạy và kết quả dừng để điều tra nếu cần'],
  explain: 'Ba bước chuẩn: shutdown -> awaitTermination -> shutdownNow khi timeout. Bắt InterruptedException mà không khôi phục cờ là lỗi: caller mất dấu hiệu bị ngắt, logic retry/shutdown sai. shutdownNow không đảm bảo task dừng ngay; task phải tự kiểm tra interrupt hoặc dùng thời gian giới hạn. Đóng resource phía sau sau executor rảnh để không đứt dữ liệu giữa chừng.'
},
{
  id: 'step-concurrency-044',
  lesson: 'lesson-concurrency-014',
  heading: 'Vì sao luồng B có thể không thấy ghi của luồng A',
  type: 'tapline',
  prompt: 'Tìm dòng làm luồng B có thể đọc trạng thái cũ/giá trị không khớp.',
  code: 'class Stats {\n    private int total;\n    private boolean ready;\n\n    void publish(int v) {\n        total = v;\n        ready = true;\n    }\n\n    int get() {\n        if (ready) {\n            return total;\n        }\n        return 0;\n    }\n}',
  bad: [3, 12],
  explain: 'ready không volatile nên B có thể thấy false hoặc true cũ; even khi thấy true, total được đọc không có edge happens-before nên có thể là giá trị cũ. Sửa: volatile boolean ready (và giữ thứ tự ghi total trước ready=true trong publish), hoặc AtomicInteger/volatile total, hoặc khoá cả hai. Volatile không làm count++ nguyên tử; nếu có nhiều biến cùng invariant thì khoá hoặc một ô gộp là cần thiết. Đừng sửa bằng Thread.sleep.'
},
{
  id: 'step-concurrency-045',
  lesson: 'lesson-concurrency-014',
  heading: 'Lỗi production hay gặp',
  type: 'tapline',
  prompt: 'Tìm dòng cho rằng chờ bằng sleep đủ để tránh race.',
  code: 'class Counter {\n    private int count;\n\n    void increment() {\n        count++;\n    }\n\n    void waitAndCheck() throws Exception {\n        Thread.sleep(1000);\n        System.out.println(count);\n    }\n}',
  bad: [9],
  explain: 'Thread.sleep chỉ chờ thời gian, không tạo happens-before và không đồng bộ count++; increment() còn là read-modify-write không nguyên tử. Nhiều thread có thể đang chạy khi 1 giây hết, hoặc đã xong nhưng giá trị vẫn sai do mất cập nhật. Sửa: AtomicInteger/AtomicLong hoặc synchronized, đồng bộ với CountDownLatch/join để chờ đúng sự kiện, và tiêm clock nếu cần thời gian. Test flaky do sleep là dấu hiệu code không có đồng bộ đúng.'
},
{
  id: 'step-concurrency-046',
  lesson: 'lesson-concurrency-014',
  heading: 'Liên hệ phỏng vấn',
  type: 'order',
  prompt: 'Sắp xếp lại cách chọn công cụ đồng bộ cho một tình huống Java.',
  lines: ['Xác định dữ liệu chia sẻ: một biến, hay nhiều biến/cặp trạng thái', 'Nếu chỉ một biến và chỉ cần visibility/ordering: volatile là đủ', 'Nếu cần cập nhật nguyên tử (read-modify-write): AtomicInteger/AtomicLong hoặc synchronized', 'Nếu nhiều biến đổi cùng nhau có invariant: khoá (synchronized/ReentrantLock) hoặc một ô gộp', 'Nếu phải chờ/notify theo điều kiện: wait/notify hoặc Condition, không dùng volatile', 'Luôn chứng minh bằng chuỗi happens-before, không dùng Thread.sleep để chắc'],
  explain: 'volatile giải quyết visibility/ordering cho một biến, không biến thành công gộp thành nguyên tử. Atomic cho read-modify-write một biến. Khoá cho nhiều biến/khối không nhất quán. wait/notify/Condition cho chờ điều kiện, không phải lock thông thường. Quyết định dựa trên invariant và dữ liệu chia sẻ; nếu không chỉ ra được chuỗi hb thì code sai dù test pass.'
},
{
  id: 'step-concurrency-047',
  lesson: 'lesson-concurrency-015',
  heading: 'Rejection policy',
  type: 'predict',
  prompt: 'Pool 2 thread, queue đầy và đã đạt max, dùng CallerRunsPolicy. Task thứ 4 được gọi từ thread HTTP thì điều gì đúng?',
  options: ['Task được thread HTTP (caller) tự chạy, nên request chậm lại nhưng không bị từ chối', 'Bị ném RejectedExecutionException ngay', 'Task cũ nhất trong queue bị bỏ rồi chạy task mới', 'Pool tự tạo thêm thread ngoài max'],
  answer: 0,
  explain: 'CallerRunsPolicy chạy task trên thread gọi execute khi từ chối, tạo backpressure tự nhiên: caller bị chậm/block chứ không mất task. Nó không tạo thread ngoài max và không bỏ task. Không phù hợp cho request thread web vì nó chiếm thread nhận request; với API nên AbortPolicy rồi trả 429/503, hoặc tách producer riêng. DiscardPolicy bỏ im lặng, DiscardOldestPolicy bỏ task cũ.'
},
{
  id: 'step-concurrency-048',
  lesson: 'lesson-concurrency-015',
  heading: 'Đường luồng: bao nhiêu luồng là đủ',
  type: 'predict',
  prompt: 'Đoán số thread theo công thức Goetz: 8 core, mỗi request chờ DB 90 ms và tính 10 ms.',
  options: ['8', '80', '89', '800'],
  answer: 1,
  explain: 'Công thức IO-bound gần đúng là core x (1 + thời gian chờ / thời gian tính) = 8 x (1 + 90/10) = 80. Đây là ước lượng để bắt đầu, không thần ký: phải đo throughput/p99 và ràng buộc phía sau (connection pool, rate limit). Nếu chờ 90ms và tính 10ms thì tỉ lệ chờ/tính là 9; nếu tính 100ms thì kết quả khác. CPU-bound thì quanh số core, thêm thread chỉ tăng context switch.'
},
{
  id: 'step-concurrency-049',
  lesson: 'lesson-concurrency-015',
  heading: 'Graceful shutdown: ba bước, không bỏ sót',
  type: 'blank',
  prompt: 'Điền ba method vào finally của graceful shutdown: khi timeout, khi bị interrupt, và khôi phục cờ.',
  code: 'import java.util.List;\nimport java.util.concurrent.ExecutorService;\nimport java.util.concurrent.Executors;\nimport java.util.concurrent.TimeUnit;\n\npublic class Main {\n    public static void main(String[] args) {\n        ExecutorService pool = Executors.newFixedThreadPool(4);\n        try {\n            // submit task...\n        } finally {\n            pool.shutdown();\n            try {\n                if (!pool.awaitTermination(30, TimeUnit.SECONDS)) {\n                    List<Runnable> never = pool.___();\n                    System.out.println("chua chay: " + never.size());\n                }\n            } catch (InterruptedException e) {\n                pool.___();\n                Thread.currentThread().___();\n            }\n        }\n    }\n}',
  blanks: [['shutdownNow', 'shutdownNow'], ['shutdownNow', 'shutdownNow'], ['interrupt', 'interrupt']],
  explain: 'awaitTermination false nghĩa là hết 30 giây pool chưa rỗng nên shutdownNow() interrupt task đang chạy và trả list task chưa chạy. Nếu chính awaitTermination bị InterruptedException, cũng nên shutdownNow và gọi Thread.currentThread().interrupt() để giữ cờ cho caller; không khôi phục là mất dấu hiệu ngắt. shutdown() chỉ chặn task mới, không dừng task đang chạy; vì vậy thứ tự shutdown -> await -> shutdownNow là bắt buộc. try-with-resources (Java 19+) tự gọi shutdown rồi chờ, nhưng vẫn nên có timeout/log.'
},
{
  id: 'step-concurrency-050',
  lesson: 'lesson-concurrency-015',
  heading: 'Liên hệ phỏng vấn',
  type: 'predict',
  prompt: 'Với core 4, max 8, queue 100, 4 core đang chạy và queue đầy: task thứ 105 được xử lý thế nào?',
  options: ['Tạo luồng mới để chạy ngay task này (số luồng 4 < max 8)', 'Vào hàng đợi chờ', 'Bị từ chối theo rejection policy', 'Interrupt task cũ nhất rồi chạy'],
  answer: 0,
  explain: 'Executor chỉ tạo luồng vượt core khi hàng đợi đã đầy; khi queue đầy và số luồng < max thì tạo luồng mới chạy task này; chỉ khi đã đủ max mới gọi rejection policy. Vì vậy task 105 chạy trên luồng thứ 5 (vượt core), không vào queue (đầy) và không bị từ chối. Task thứ 108 (khi đã có 8 luồng) mới bị từ chối. Lưu ý task vượt core chạy trước task trong queue nên thứ tự không tuyệt đối FIFO.'
},
{
  id: 'step-concurrency-051',
  lesson: 'lesson-concurrency-016',
  heading: 'CF là cái hộp ba trạng thái',
  type: 'predict',
  prompt: 'Đoán output của đoạn hộp CompletableFuture.',
  code: 'import java.util.concurrent.CompletableFuture;\n\npublic class Main {\n    public static void main(String[] args) {\n        CompletableFuture<Integer> box = new CompletableFuture<>();\n        System.out.print(box.isDone() + " ");\n        box.complete(1);\n        System.out.print(box.isDone() + " " + box.join() + " ");\n        box.complete(2);\n        System.out.println(box.join());\n    }\n}',
  options: ['false true 1 1', 'false true 2 2', 'true false 1 1', 'false false 1 2'],
  answer: 0,
  explain: 'Hộp rỗng: isDone false. complete(1) điền, isDone true, join trả 1. complete(2) sau đó bị bỏ qua im lặng vì hộp đã điền, không lỗi; join vẫn 1. Output đúng: false true 1 1. Hộp chỉ nhận một lần hoàn thành; completeExceptionally hoặc cancel cũng là lần điền và các lần sau bị bỏ qua. join ném CompletionException nếu hộp lỗi, get ném ExecutionException.'
},
{
  id: 'step-concurrency-052',
  lesson: 'lesson-concurrency-016',
  heading: 'thenApply: biến đổi kết quả (map)',
  type: 'order',
  prompt: 'Sắp xếp lại chuỗi thenApply trong một luồng xử lý giá.',
  lines: ['Call supplyAsync lấy body JSON trên io pool', 'thenApply parse JSON ra price (String -> Integer)', 'thenApply thêm thuế (Integer -> Integer)', 'orTimeout(500, MILLISECONDS): hết giờ hoàn thành với TimeoutException', 'join (hoặc get) lấy giá trị cuối hoặc ném lỗi'],
  explain: 'Thứ tự là theo dữ liệu đi: lấy body, parse, thêm thuế, đặt giới hạn thời gian, đọc kết quả. thenApply nhận giá trị hiện tại và trả giá trị mới, nên nối tiếp nhau; mỗi bước tạo một CF mới. Đặt orTimeout ở cuối (hoặc bất kỳ đâu sau bước có thể chậm) để hộp hoàn thành theo thời gian; nó không dừng công việc bên dưới. join là terminal và chặn; nếu gọi trong callback cùng pool có thể gây starvation deadlock.'
},
{
  id: 'step-concurrency-053',
  lesson: 'lesson-concurrency-016',
  heading: 'thenCombine / allOf / anyOf: gộp nhiều việc',
  type: 'blank',
  prompt: 'Điền method để callback biến đổi chắc chắn chạy trên executor io (không chạy trên thread điền hộp).',
  code: 'import java.util.concurrent.CompletableFuture;\nimport java.util.concurrent.ExecutorService;\nimport java.util.concurrent.Executors;\n\npublic class Main {\n    static int heavy(int x) { return x * 2; }\n\n    public static void main(String[] args) {\n        ExecutorService io = Executors.newFixedThreadPool(4);\n        CompletableFuture<Integer> f = CompletableFuture.supplyAsync(() -> heavy(21), io)\n                .___(p -> p + 1, io);\n        System.out.println(f.join());\n        io.shutdown();\n    }\n}',
  blanks: [['thenApplyAsync', 'thenApplyAsync']],
  explain: 'thenApplyAsync(f, executor) luôn đẩy việc sang executor; thenApply(f) chạy trên thread đã điền hộp (hoặc thread gọi nếu hộp đã điền sẵn), nên có thể vô tình biến thread IO thành thread tính toán. Biến thể Async có executor thứ hai; nếu không có executor, dùng commonPool. Với IO chặn, luôn truyền pool riêng và đặt timeout ở tầng client, vì orTimeout chỉ điền hộp.'
},
{
  id: 'step-concurrency-054',
  lesson: 'lesson-concurrency-016',
  heading: 'Lỗi production hay gặp',
  type: 'tapline',
  prompt: 'Tìm dòng gây starvation deadlock khi hai task đều join task con trong cùng pool.',
  code: 'import java.util.concurrent.CompletableFuture;\nimport java.util.concurrent.ExecutorService;\nimport java.util.concurrent.Executors;\n\npublic class Main {\n    public static void main(String[] args) {\n        ExecutorService pool = Executors.newFixedThreadPool(2);\n        CompletableFuture<Integer> a = CompletableFuture.supplyAsync(() -> {\n            return CompletableFuture.supplyAsync(() -> 1, pool).join();\n        }, pool);\n        CompletableFuture<Integer> b = CompletableFuture.supplyAsync(() -> {\n            return CompletableFuture.supplyAsync(() -> 2, pool).join();\n        }, pool);\n        a.join();\n        b.join();\n    }\n}',
  bad: [9, 12],
  explain: 'Hai task cha chiếm cả 2 luồng của pool rồi mỗi cái join một task con đang xếp hàng; không luồng nào còn để chạy task con nên treo. Sửa: dùng pool riêng cho task con, hoặc không join trong task mà nối bằng thenApplyAsync/thenCompose, hoặc dùng virtual thread (JDK 21) để không chiếm platform thread khi chờ. Nguyên tắc: một thread không được chờ việc cùng pool có thể không chạy; join không có timeout, get(timeout) có nhưng cũng không hủy công việc.'
},
{
  id: 'step-concurrency-055',
  lesson: 'lesson-concurrency-017',
  heading: 'Platform thread: vì sao "mỗi request một thread" bị chặn trần',
  type: 'predict',
  prompt: 'Platform thread mặc định chiếm khoảng bao nhiêu bộ nhớ cho stack?',
  code: 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("default platform thread stack ~1MB");\n    }\n}',
  options: ['Vài trăm byte', 'Khoảng 1 MB', 'Khoảng 100 MB', 'Không cấp phát cho tới khi chạy'],
  answer: 1,
  explain: 'Stack của platform thread mặc định khoảng 1 MB (tham số -Xss), nên tạo hàng nghìn platform thread rất tốn bộ nhớ. Virtual thread có stack trên heap co giãn vài trăm byte tới vài KB. Các option còn lại sai: vài trăm byte là virtual thread, 100 MB quá lớn, và platform thread cấp phát stack ngay khi tạo.'
},
{
  id: 'step-concurrency-056',
  lesson: 'lesson-concurrency-017',
  heading: 'Virtual thread: thread rẻ của JVM',
  type: 'order',
  prompt: 'Sắp xếp đúng thứ tự virtual thread xử lý một request IO-bound.',
  lines: [
    'Request tạo một virtual thread mới',
    'Virtual thread mount lên carrier thread',
    'Gặp thao tác chờ IO được JDK hỗ trợ',
    'Virtual thread unmount, trả carrier cho virtual thread khác',
    'Khi có dữ liệu, virtual thread mount lại và hoàn thành'
  ],
  explain: 'Virtual thread giữ nguyên mô hình code chặn nhưng rất rẻ: mount lên carrier khi chạy, unmount khi chờ IO để carrier phục vụ việc khác, mount lại khi có dữ liệu. Số carrier bằng số core nên CPU-bound không nhanh hơn.'
},
{
  id: 'step-concurrency-057',
  lesson: 'lesson-concurrency-017',
  heading: 'Pinning: khi virtual thread không nhường được carrier',
  type: 'tapline',
  prompt: 'Tìm dòng gây pinning trên JDK 21 khi virtual thread gọi JDBC bên trong synchronized.',
  code: 'public class Main {\n    private final Object lock = new Object();\n\n    public void handle() throws Exception {\n        synchronized (lock) {            // dòng 6\n            Thread.sleep(100);          // dòng 7: chờ IO trong synchronized\n        }\n    }\n\n    public static void main(String[] args) {\n        System.out.println("pinning demo");\n    }\n}',
  bad: [6, 7],
  explain: 'Trên JDK 21-23, chặn trong synchronized làm virtual thread bị pin: carrier bị giữ suốt thời gian chờ. Sửa bằng ReentrantLock quanh IO hoặc nâng cấp JDK 24+ (JEP 491). JVM không ném exception và không tự đổi synchronized thành ReentrantLock.'
},
{
  id: 'step-concurrency-058',
  lesson: 'lesson-concurrency-018',
  heading: 'Semaphore hoạt động thế nào',
  type: 'blank',
  prompt: 'Điền method để chờ tối đa 200 ms lấy giấy phép, trả false nếu hết hạn.',
  code: 'import java.util.concurrent.Semaphore;\nimport java.util.concurrent.TimeUnit;\n\npublic class Main {\n    public static void main(String[] args) throws Exception {\n        Semaphore s = new Semaphore(50);\n        boolean entered = s.___(200, TimeUnit.MILLISECONDS);\n        System.out.println(entered);\n    }\n}',
  blanks: [['tryAcquire', 'tryAcquire']],
  explain: 'tryAcquire(timeout, unit) chờ tối đa timeout rồi trả false, cho phép fail fast thay vì treo vô hạn. acquire() thì block vô hạn, không phù hợp khi downstream có thể chết.'
},
{
  id: 'step-concurrency-059',
  lesson: 'lesson-concurrency-018',
  heading: 'Semaphore khác gì thread pool và rate limiter',
  type: 'predict',
  prompt: 'Semaphore khác ReentrantLock ở điểm nào?',
  options: ['Semaphore nhanh hơn lock trong mọi trường hợp', 'Semaphore đếm giấy phép và không gắn với thread sở hữu, nên thread khác có thể release', 'Semaphore chỉ dùng được cho một thread', 'ReentrantLock cho phép lấy nhiều phép hơn Semaphore'],
  answer: 1,
  explain: 'Semaphore là bộ đếm giấy phép, không có khái niệm chủ sở hữu: thread A lấy phép thì thread B có thể trả. ReentrantLock gắn với thread đang giữ khoá và chỉ thread đó mới unlock được. Semaphore không nhanh hơn mọi trường hợp; cả hai đều dựa trên AQS.'
},
{
  id: 'step-concurrency-060',
  lesson: 'lesson-concurrency-018',
  heading: 'Test concurrency tất định: CountDownLatch thay cho sleep',
  type: 'order',
  prompt: 'Sắp xếp đúng các bước test bulkhead bằng CountDownLatch.',
  lines: [
    'Tạo CountDownLatch start làm cổng xuất phát',
    'Tạo CountDownLatch done làm cổng kết thúc',
    'Mỗi thread chờ start.await() rồi làm việc',
    'Test gọi start.countDown() để tất cả lao vào cùng lúc',
    'Test gọi done.await(timeout) và kiểm tra số việc đồng thời tối đa'
  ],
  explain: 'Latch làm cổng xuất phát và cổng kết thúc có timeout, cho kết quả xác định trên mọi máy. sleep chỉ là hy vọng thread khác kịp chạy; latch bắt được code thiếu giới hạn một cách ổn định.'
},
{
  id: 'step-concurrency-061',
  lesson: 'lesson-concurrency-019',
  heading: 'CAS và vòng lặp retry: tại sao bắt buộc',
  type: 'predict',
  prompt: 'AtomicLong.incrementAndGet() dùng cơ chế gì bên dưới?',
  options: ['synchronized', 'CAS (compare-and-set) với vòng lặp retry', 'ReentrantLock', 'volatile write + read'],
  answer: 1,
  explain: 'AtomicLong dùng CAS phần cứng: đọc giá trị cũ, tính mới, CAS(old, new). Nếu CAS thất bại (thread khác đã đổi) thì retry. Không dùng lock, không park thread.'
},
{
  id: 'step-concurrency-062',
  lesson: 'lesson-concurrency-019',
  heading: 'LongAdder vs AtomicLong: tranh chấp cao',
  type: 'blank',
  prompt: 'Điền method để đọc tổng tất cả cell của LongAdder.',
  code: 'import java.util.concurrent.atomic.LongAdder;\n\npublic class Main {\n    public static void main(String[] args) {\n        LongAdder a = new LongAdder();\n        a.increment();\n        long total = a.___();\n        System.out.println(total);\n    }\n}',
  blanks: [['sum', 'sum']],
  explain: 'sum() duyệt mảng cell và cộng lại, O(number of cells). Dùng LongAdder cho metric ghi nhiều đọc ít; AtomicLong cho sequence ID hoặc check ngưỡng cần độ chính xác tức thì.'
},
{
  id: 'step-concurrency-063',
  lesson: 'lesson-concurrency-019',
  heading: 'False sharing: cache line ping-pong ẩn danh',
  type: 'tapline',
  prompt: 'Tìm hai dòng gây false sharing vì hai biến long liền kề chung cache line 64 byte.',
  code: 'class Metrics {\n    long requestCount;      // offset 0\n    long errorCount;        // offset 8\n    long latencySum;        // offset 16\n\n    public static void main(String[] args) {\n        System.out.println("false sharing demo");\n    }\n}',
  bad: [2, 3],
  explain: 'requestCount và errorCount liền kề trong cùng cache line 64 byte; ghi xen kẽ làm cache line ping-pong giữa core, hiệu năng sụt giảm như tranh chấp thật. Khắc phục bằng padding hoặc @Contended, nhưng tốn RAM và cache line size khác nhau giữa CPU.'
},
{
  id: 'step-concurrency-064',
  lesson: 'lesson-concurrency-020',
  heading: 'Bốn phương thức thêm/lấy của BlockingQueue',
  type: 'predict',
  prompt: 'Khi queue đầy và producer gọi put(), điều gì xảy ra?',
  options: ['Ném IllegalStateException', 'Trả về false ngay', 'Block cho đến khi có chỗ trống', 'Tự động resize queue'],
  answer: 2,
  explain: 'put() block vô hạn cho đến khi queue có chỗ. Đây là backpressure tự nhiên: consumer chậm thì producer chậm theo, hệ thống tự điều tiết không bị OOM.'
},
{
  id: 'step-concurrency-065',
  lesson: 'lesson-concurrency-020',
  heading: 'Bài toán producer-consumer',
  type: 'order',
  prompt: 'Sắp xếp đúng luồng producer-consumer với backpressure.',
  lines: [
    'Producer gọi put() để thêm task vào queue',
    'Nếu queue đầy, producer bị block',
    'Consumer take() lấy task ra xử lý',
    'take() giải phóng chỗ và đánh thức producer',
    'Shutdown bằng shutdown() + awaitTermination()'
  ],
  explain: 'Queue đầy thì producer block cho tới khi consumer lấy bớt; đây là backpressure tự nhiên. Shutdown đúng thứ tự tránh mất task và treo JVM vì thread không-daemon.'
},
{
  id: 'step-concurrency-066',
  lesson: 'lesson-concurrency-020',
  heading: 'Bốn phương thức thêm/lấy của BlockingQueue',
  type: 'blank',
  prompt: 'Điền method để thêm phần tử với timeout tối đa 100 ms, trả false nếu đầy.',
  code: 'import java.util.concurrent.ArrayBlockingQueue;\nimport java.util.concurrent.TimeUnit;\n\npublic class Main {\n    public static void main(String[] args) throws Exception {\n        ArrayBlockingQueue<Integer> q = new ArrayBlockingQueue<>(1);\n        q.put(1);\n        boolean ok = q.___(2, 100, TimeUnit.MILLISECONDS);\n        System.out.println(ok);\n    }\n}',
  blanks: [['offer', 'offer']],
  explain: 'offer(e, time, unit) block tối đa time rồi trả false nếu vẫn đầy, cho phép reject hoặc drop task thay vì block vô hạn khi nhận HTTP request.'
},
{
  id: 'step-concurrency-067',
  lesson: 'lesson-concurrency-021',
  heading: 'Ba kiểu backoff',
  type: 'predict',
  prompt: 'Exponential backoff với jitter dùng để giải quyết vấn đề gì?',
  options: ['Tăng tốc độ retry', 'Tránh thundering herd khi nhiều worker retry cùng lúc', 'Giảm số lần retry', 'Đảm bảo idempotency'],
  answer: 1,
  explain: 'Jitter làm các worker retry rải ra theo thời gian, tránh dồn tải đồng thời lên service đang gặp sự cố. Idempotency là điều kiện tiên quyết riêng, không phải do backoff đảm bảo.'
},
{
  id: 'step-concurrency-068',
  lesson: 'lesson-concurrency-021',
  heading: 'Dead Letter Queue (DLQ)',
  type: 'tapline',
  prompt: 'Tìm dòng sai: retry lỗi permanent (400/validation) là lãng phí và có thể gây hại.',
  code: 'public class Main {\n    static boolean isTransient(int status) {\n        return status == 400;   // dòng 3: sai phân loại\n    }\n\n    public static void main(String[] args) {\n        System.out.println(isTransient(400));\n    }\n}',
  bad: [3],
  explain: 'Lỗi 400/validation là permanent, không nên retry. Chỉ retry lỗi transient (timeout, 503, connection reset). Dùng exception type hoặc HTTP status code để phân loại đúng, rồi chuyển task thất bại sau N lần retry vào DLQ.'
},
{
  id: 'step-concurrency-069',
  lesson: 'lesson-concurrency-021',
  heading: 'Vì sao retry ngay lập tức là sai',
  type: 'predict',
  prompt: 'Task thất bại sau N lần retry nên làm gì?',
  options: ['Retry vô hạn với backoff lớn hơn', 'Bỏ qua và log warning', 'Chuyển vào Dead Letter Queue để xử lý thủ công', 'Throw exception làm crash worker'],
  answer: 2,
  explain: 'DLQ giữ task lỗi để operator kiểm tra và replay. Retry vô hạn lãng phí tài nguyên; nếu lỗi là bug logic thì retry bao nhiêu cũng thất bại. Monitoring DLQ size là metric quan trọng.'
},
{
  id: 'step-concurrency-070',
  lesson: 'lesson-concurrency-022',
  heading: 'Ví dụ: giới hạn 20 request song song',
  type: 'blank',
  prompt: 'Điền method để lấy permit trước khi gọi đối tác.',
  code: 'import java.util.concurrent.Semaphore;\n\nclass PartnerClient {\n    private final Semaphore sem = new Semaphore(20);\n\n    void call() throws InterruptedException {\n        sem.___();\n        try { System.out.println("call partner"); }\n        finally { sem.release(); }\n    }\n\n    public static void main(String[] args) throws Exception {\n        new PartnerClient().call();\n    }\n}',
  blanks: [['acquire', 'acquire']],
  explain: 'acquire() chờ đến khi còn permit thì giảm permit đi 1 và vào. release() phải nằm trong finally để permit được nhả kể cả khi task ném exception, tránh rò permit.'
},
{
  id: 'step-concurrency-071',
  lesson: 'lesson-concurrency-022',
  heading: 'Lỗi production hay gặp',
  type: 'predict',
  prompt: 'Semaphore khác lock ở điểm nào?',
  options: ['Semaphore nhanh hơn', 'Semaphore không gắn với thread: thread A acquire, thread B có thể release', 'Semaphore đảm bảo mutual exclusion', 'Semaphore không block'],
  answer: 1,
  explain: 'Semaphore là bộ đếm permits, không gắn với thread đang giữ. Lock/monitor gắn với thread. Vì vậy Semaphore phù hợp điều tiết lưu lượng, không phù hợp bảo vệ dữ liệu.'
},
{
  id: 'step-concurrency-072',
  lesson: 'lesson-concurrency-022',
  heading: 'Fair và unfair',
  type: 'order',
  prompt: 'Sắp xếp đúng từ throughput cao đến starvation thấp khi chọn fair mode.',
  lines: [
    'Mặc định Semaphore là unfair: thread mới có thể chen ngang',
    'Unfair cho throughput cao hơn',
    'Fair (new Semaphore(n, true)) phục vụ FIFO',
    'Fair tránh starvation cho thread chờ lâu',
    'Fair có throughput thấp hơn unfair'
  ],
  explain: 'Unfair cho throughput cao nhưng có thể có thread chờ lâu (starvation) khi tranh chấp mạnh. Fair FIFO tránh starvation nhưng throughput thấp hơn. Chọn theo yêu cầu fairness vs throughput.'
},
{
  id: 'step-concurrency-073',
  lesson: 'lesson-concurrency-025',
  heading: 'Bulkhead',
  type: 'predict',
  prompt: 'Doan ket qua in ra.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    java.util.concurrent.Semaphore s = new java.util.concurrent.Semaphore(1);\n    try { s.acquire(); System.out.println("got"); }\n    catch (Exception e) { System.out.println("err"); }\n    finally { s.release(); }\n    System.out.println("permits=" + s.availablePermits());\n  }\n}',
  options: ['got\\npermits=0', 'got\\npermits=1', 'err\\npermits=1', 'khong in gi'],
  answer: 1,
  explain: 'acquire lay permit, release tra permit, availablePermits ve 1.'
},
{
  id: 'step-concurrency-074',
  lesson: 'lesson-concurrency-025',
  heading: 'Load shedding vs queue',
  type: 'order',
  prompt: 'Sap xep tu yeu cau den phan hoi khi load shedding.',
  lines: [
    'Request den',
    'tryAcquire timeout',
    'Neu het permit tra 503',
    'Neu con permit chay downstream',
    'release trong finally'
  ],
  explain: 'Load shedding tu choi som thay vi xep hang; release trong finally tranh ro permit.'
},
{
  id: 'step-concurrency-075',
  lesson: 'lesson-concurrency-025',
  heading: 'Lỗi hay gặp',
  type: 'tapline',
  prompt: 'Chon cac dong sai.',
  code: 'Semaphore sem = new Semaphore(20);\nsem.acquire();\ntry {\n  return partnerClient.call();\n} catch (Exception e) {\n  throw e;\n}',
  bad: [1, 4],
  explain: 'Dong 2 (1-based) thieu try/finally release; dong 5 thieu release. Sua: release() trong finally.'
},
{
  id: 'step-concurrency-076',
  lesson: 'lesson-concurrency-025',
  heading: 'Giám sát permit',
  type: 'blank',
  prompt: 'Dien tu khoa.',
  code: 'if (!sem.tryAcquire(100, TimeUnit.___)) throw new ServiceUnavailable("busy");',
  blanks: [['MILLISECONDS', 'milliseconds']],
  explain: 'tryAcquire timeout dung MILLISECONDS.'
},
{
  id: 'step-concurrency-077',
  lesson: 'lesson-concurrency-026',
  heading: 'Fan-out với timeout và hủy',
  type: 'predict',
  prompt: 'Doan ket qua.',
  code: 'public class Main {\n  public static void main(String[] args) throws Exception {\n    java.util.concurrent.ExecutorService ex = java.util.concurrent.Executors.newSingleThreadExecutor();\n    java.util.concurrent.Future<Integer> f = ex.submit(() -> 42);\n    System.out.println(f.get(1, java.util.concurrent.TimeUnit.SECONDS));\n    ex.shutdownNow();\n  }\n}',
  options: ['42', 'TimeoutException', 'ExecutionException', 'khong in gi'],
  answer: 0,
  explain: 'Task tra 42 va get timeout 1s nhan duoc 42.'
},
{
  id: 'step-concurrency-078',
  lesson: 'lesson-concurrency-026',
  heading: 'Hủy khi một con lỗi',
  type: 'order',
  prompt: 'Sap xep xu ly fan-out khi mot con loi.',
  lines: [
    'Submit tat ca Future',
    'get(timeout) tung Future',
    'Mot Future nem exception',
    'cancel(true) cac Future con lai',
    'shutdownNow pool'
  ],
  explain: 'Huy cac con con lai de tranh thread ro.'
},
{
  id: 'step-concurrency-079',
  lesson: 'lesson-concurrency-026',
  heading: 'Lỗi hay gặp',
  type: 'blank',
  prompt: 'Dien phuong thuc huy.',
  code: 'for (Future<String> f : futures) f.___(true);',
  blanks: [['cancel']],
  explain: 'cancel(true) ngat thread dang chay.'
},
{
  id: 'step-concurrency-080',
  lesson: 'lesson-concurrency-027',
  heading: 'Semaphore: giới hạn số tác vụ chạy đồng thời',
  type: 'predict',
  prompt: 'Doan ket qua.',
  code: 'public class Main {\n  public static void main(String[] args) throws Exception {\n    java.util.concurrent.Semaphore s = new java.util.concurrent.Semaphore(1);\n    s.acquire();\n    boolean ok = s.tryAcquire();\n    System.out.println(ok);\n    s.release();\n  }\n}',
  options: ['true', 'false', 'null', 'Exception'],
  answer: 1,
  explain: 'Permit da het, tryAcquire tra false.'
},
{
  id: 'step-concurrency-081',
  lesson: 'lesson-concurrency-027',
  heading: 'Rate limiter: giới hạn số request mỗi giây',
  type: 'tapline',
  prompt: 'Chon dong sai.',
  code: 'Semaphore sem = new Semaphore(20);\nsem.acquire();\nsem.acquire();\nsem.release();',
  bad: [2],
  explain: 'Dong 3 (1-based) acquire lan hai tren cung luong khong release giua hai lan -> deadlock vi Semaphore khong reentrant.'
},
{
  id: 'step-concurrency-082',
  lesson: 'lesson-concurrency-027',
  heading: 'Lỗi production hay gặp',
  type: 'order',
  prompt: 'Sap xep bao ve doi tac.',
  lines: [
    'Semaphore rieng cho tung downstream',
    'acquire/release trong finally',
    'tryAcquire timeout de load shedding',
    'theo doi availablePermits',
    'ket hop circuit breaker'
  ],
  explain: 'Bulkhead + load shedding + giam sat.'
},
{
  id: 'step-concurrency-083',
  lesson: 'lesson-concurrency-028',
  heading: 'Structured concurrency bằng ExecutorService + Future',
  type: 'predict',
  prompt: 'Doan ket qua.',
  code: 'public class Main {\n  public static void main(String[] args) throws Exception {\n    java.util.concurrent.ExecutorService p = java.util.concurrent.Executors.newFixedThreadPool(2);\n    java.util.concurrent.Future<String> f = p.submit(() -> "hi");\n    System.out.println(f.get());\n    p.shutdownNow();\n  }\n}',
  options: ['hi', 'null', 'ExecutionException', 'InterruptedException'],
  answer: 0,
  explain: 'submit tra ket qua "hi", get nhan duoc.'
},
{
  id: 'step-concurrency-084',
  lesson: 'lesson-concurrency-028',
  heading: 'Sai lầm production hay gặp',
  type: 'blank',
  prompt: 'Dien phuong thuc dong pool.',
  code: 'pool.___();',
  blanks: [['shutdownNow']],
  explain: 'shutdownNow huy task dang chay.'
},
{
  id: 'step-concurrency-085',
  lesson: 'lesson-concurrency-028',
  heading: 'Ví dụ đời thực',
  type: 'order',
  prompt: 'Sap xep structured concurrency.',
  lines: [
    'Submit tat ca task con',
    'get(timeout) tung Future',
    'Mot con loi/timeout',
    'cancel(true) con con lai',
    'shutdownNow pool trong finally'
  ],
  explain: 'Rang buoc vong doi con voi cha.'
},
{
  id: 'step-concurrency-086',
  lesson: 'lesson-concurrency-029',
  heading: 'Cách hoạt động',
  type: 'predict',
  prompt: 'Doan ket qua.',
  code: 'public class Main {\n  public static void main(String[] args) throws Exception {\n    java.util.concurrent.Semaphore s = new java.util.concurrent.Semaphore(2);\n    s.acquire(); s.acquire();\n    System.out.println(s.availablePermits());\n    s.release(); s.release();\n  }\n}',
  options: ['0', '1', '2', '-1'],
  answer: 0,
  explain: 'Hai acquire giam 2 permit xuong 0.'
},
{
  id: 'step-concurrency-087',
  lesson: 'lesson-concurrency-029',
  heading: 'Lỗi hay gặp',
  type: 'blank',
  prompt: 'Dien phuong thuc lay permit co timeout.',
  code: 'sem.___(100, TimeUnit.MILLISECONDS);',
  blanks: [['tryAcquire']],
  explain: 'tryAcquire timeout tra false neu het permit.'
},
{
  id: 'step-concurrency-088',
  lesson: 'lesson-concurrency-029',
  heading: 'So sánh với các giải pháp khác',
  type: 'tapline',
  prompt: 'Chon dong sai.',
  code: 'Semaphore sem = new Semaphore(1);\nsem.acquire();\n// bao ve bien dung chung accountBalance\naccountBalance++;\nsem.release();',
  bad: [2],
  explain: 'Dong 4 (1-based) dung Semaphore bao ve bien dung chung la sai cong cu; nen dung lock/Atomic.'
},
{
  id: 'step-concurrency-089',
  lesson: 'lesson-concurrency-030',
  heading: 'Cách làm',
  type: 'predict',
  prompt: 'Doan ket qua.',
  code: 'public class Main {\n  public static void main(String[] args) throws Exception {\n    java.util.concurrent.ExecutorService p = java.util.concurrent.Executors.newSingleThreadExecutor();\n    java.util.concurrent.Future<String> f = p.submit(() -> { throw new IllegalStateException("boom"); });\n    try { f.get(); } catch (java.util.concurrent.ExecutionException e) { System.out.println(e.getCause().getClass().getSimpleName()); }\n    p.shutdownNow();\n  }\n}',
  options: ['IllegalStateException', 'ExecutionException', 'boom', 'null'],
  answer: 0,
  explain: 'ExecutionException boc IllegalStateException; getCause la IllegalStateException.'
},
{
  id: 'step-concurrency-090',
  lesson: 'lesson-concurrency-030',
  heading: 'Lỗi hay gặp',
  type: 'order',
  prompt: 'Sap xep fan-out co deadline.',
  lines: [
    'Tinh deadline tong',
    'Submit cac Future',
    'get(timeout con lai)',
    'Khi loi cancel(true) cac Future',
    'shutdownNow trong finally'
  ],
  explain: 'Deadline tong gioi han tong thoi gian fan-out.'
},
{
  id: 'step-concurrency-091',
  lesson: 'lesson-concurrency-030',
  heading: 'So sánh deadline tổng vs timeout từng con',
  type: 'blank',
  prompt: 'Dien phuong thuc cho.',
  code: 'A a = fa.get(deadlineMs, TimeUnit.___);',
  blanks: [['MILLISECONDS', 'milliseconds']],
  explain: 'get(timeout, unit) tranh cho mai.'
}
);
