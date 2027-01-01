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
}
);
